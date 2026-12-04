import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '..')
const workflowSource = () => readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8')

function jobBlock(source: string, jobName: string): string {
  const lines = source.split('\n')
  const start = lines.findIndex((line) => line === `  ${jobName}:`)
  if (start < 0) throw new Error(`Missing workflow job: ${jobName}`)
  let end = lines.length
  for (let index = start + 1; index < lines.length; index++) {
    if (/^  [A-Za-z0-9_-]+:$/.test(lines[index]!)) {
      end = index
      break
    }
  }
  return lines.slice(start, end).join('\n')
}

interface ParsedStep {
  name?: string
  if?: string
  continueOnError?: string
  uses?: string
  run?: string
  with: Record<string, string>
}

function parseSteps(block: string): ParsedStep[] {
  const lines = block.split('\n')
  const stepsIndex = lines.findIndex((line) => line === '    steps:')
  if (stepsIndex < 0) throw new Error('Missing steps section')
  const steps: ParsedStep[] = []
  let index = stepsIndex + 1
  while (index < lines.length) {
    const line = lines[index]!
    if (!line.startsWith('      - ')) {
      index++
      continue
    }
    const step: ParsedStep = { with: {} }
    const entries: string[] = [line.slice('      - '.length)]
    index++
    while (index < lines.length && !lines[index]!.startsWith('      - ')) {
      entries.push(lines[index]!)
      index++
    }
    for (let cursor = 0; cursor < entries.length; cursor++) {
      const raw = entries[cursor]!
      const trimmed = raw.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      if (trimmed.startsWith('name:')) step.name = trimmed.slice('name:'.length).trim()
      else if (trimmed.startsWith('if:')) step.if = trimmed.slice('if:'.length).trim()
      else if (trimmed.startsWith('continue-on-error:')) step.continueOnError = trimmed.slice('continue-on-error:'.length).trim()
      else if (trimmed.startsWith('uses:')) step.uses = trimmed.slice('uses:'.length).trim()
      else if (trimmed === 'run: |') {
        const scriptLines: string[] = []
        cursor++
        while (cursor < entries.length && (entries[cursor]!.startsWith('          ') || entries[cursor] === '')) {
          scriptLines.push(entries[cursor]!.slice(10))
          cursor++
        }
        cursor--
        step.run = scriptLines.join('\n')
      } else if (trimmed.startsWith('run:')) {
        step.run = trimmed.slice('run:'.length).trim()
      } else if (trimmed === 'with:') {
        cursor++
        while (cursor < entries.length && entries[cursor]!.startsWith('          ')) {
          const entry = entries[cursor]!.trim()
          const sep = entry.indexOf(':')
          if (sep > 0) step.with[entry.slice(0, sep).trim()] = entry.slice(sep + 1).trim()
          cursor++
        }
        cursor--
      }
    }
    steps.push(step)
  }
  return steps
}

function stepByName(steps: ParsedStep[], name: string): ParsedStep {
  const found = steps.find((step) => step.name === name)
  if (!found) throw new Error(`Missing workflow step: ${name}`)
  return found
}

describe('CI workflow contracts', () => {
  it('retains an unpublished recorder with its exact source commit and archive digest', () => {
    const steps = parseSteps(jobBlock(workflowSource(), 'check'))
    const buildStep = stepByName(steps, 'Build recorder CLI')
    const pack = stepByName(steps, 'Package unpublished recorder with source provenance')
    const upload = stepByName(steps, 'Retain recorder for exact-commit validation without publishing')

    expect(buildStep.run).toBe('npm run build:cli')
    expect(steps.indexOf(pack)).toBeGreaterThan(steps.indexOf(buildStep))
    expect(steps.indexOf(upload)).toBeGreaterThan(steps.indexOf(pack))

    expect(pack.if).toBeUndefined()
    expect(pack.continueOnError).toBeUndefined()
    expect(pack.run).toContain('npm pack ./packages/turn-recorder-cli --ignore-scripts --json --pack-destination "$ARTIFACT_DIR"')
    expect(pack.run).toContain("['rev-parse', 'HEAD']")
    expect(pack.run).toContain("createHash('sha256')")
    expect(pack.run).toContain('JSON.stringify({ commit, filename, sha256 }')
    expect(pack.run).not.toMatch(/npm (publish|install|ci|rebuild)\b|electron-builder|chmod 4755/)
    expect(spawnSync('bash', ['-n'], { input: pack.run!, encoding: 'utf8' }).status).toBe(0)
    const moduleCode = pack.run!.split("node --input-type=module <<'NODE'\n")[1]!.split('\nNODE')[0]!
    expect(spawnSync(process.execPath, ['--check', '--input-type=module'], { input: moduleCode, encoding: 'utf8' }).status).toBe(0)

    expect(upload.uses).toBe('actions/upload-artifact@v4')
    expect(upload.if).toBeUndefined()
    expect(upload.continueOnError).toBeUndefined()
    expect(upload.with).toEqual({
      name: 'recorder-cli-${{ github.sha }}',
      path: '${{ runner.temp }}/recorder-artifact/',
      'if-no-files-found': 'error',
      'retention-days': '7'
    })
  })

  it('runs cli-compat-macos only on push to main and manual workflow_dispatch', () => {
    const source = workflowSource()
    expect(source).toContain('workflow_dispatch:')
    const macos = jobBlock(source, 'cli-compat-macos')
    expect(macos).toContain("if: ${{ (github.event_name == 'push' && github.ref == 'refs/heads/main') || github.event_name == 'workflow_dispatch' }}")
    expect(macos).toContain('runs-on: macos-latest')
    const steps = parseSteps(macos)
    expect(stepByName(steps, 'CLI tests and clean tarball smoke').run).toBe('npm run check:cli-runtime')
  })

  it('runs the internal domain guard on every check job', () => {
    const steps = parseSteps(jobBlock(workflowSource(), 'check'))
    const guard = stepByName(steps, 'Reject internal domains')
    expect(guard.run).toBe('npm run check:internal-domains')
    expect(guard.if).toBeUndefined()
    expect(guard.continueOnError).toBeUndefined()
  })
})
