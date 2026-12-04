# CLAUDE.md

本仓库（`bingjiang0611/scry-turn-recorder`）是 `scry` 独立记录器 CLI 的唯一源码与发布源。改动代码、测试或发布流程前遵守以下规则。

## 版本与发布

- **不重发已发布版本**：任何已经发布过的版本号都不得重发。
- **绝不以 `0.2.98` 发布**：独立拆仓后包内布局已从 `dist/main`、`dist/shared` 变为 `dist/core/turn-recorder/common`。`packages/turn-recorder-cli/package.json` 的版本必须在第一次产品改动时升至 `0.2.99`（或更高未发布版本）。
- **唯一发布入口**：发布只走 `scripts/publish-cli-internal.mjs`（`npm run publish:cli:internal`），内部源地址由发布者在本机通过环境变量 `SCRY_INTERNAL_REGISTRY` 提供，仓库内不得写入具体内部地址。脚本默认 dry-run；实际 `--publish` 或 `--promote` 必须先由维护者确认并核对精确 tarball SHA-256。禁止直接向公开 npm 执行 `npm publish`，也不得在未获维护者明确同意时发版或移动 dist-tag。

## Git 与协作

- **不强推**：禁止对 `main` 或共享分支执行 `git push --force` / `--force-with-lease`。
- **走 PR 交付**：常规改动使用任务分支和 PR，不直接推 `main`。
- **提交身份**：所有提交的 author 与 committer 必须是 `bingjiang0611 <307659028+bingjiang0611@users.noreply.github.com>`，不得带入内部邮箱。

## 测试与质量边界

- **测试只能收紧**：不得为了迁就失败而删除、跳过或放宽断言、超时阈值或性能预算。修复不稳定测试时应消除竞态或无关开销，而不是调大阈值。
- **源码注释规则**：`src/cli/` 和 `src/core/turn-recorder/` 禁止新增或改写说明性注释，由 `npm run check:source-comments` 守门；持久决策写入文档。
- **测试隔离 `HOME`**：所有测试必须经 `src/core/turn-recorder/test-support/`（`vitest.recorder.config.ts` 的 `globalSetup` / `setupFiles`）隔离到临时 `HOME`，不得读写用户真实的 `~/.scry`。
- **导入边界**：生产代码不得依赖外部 npm 包，仅允许仓库内路径与 Node 内置模块；测试与夹具额外只允许 `vitest` 和 `esbuild`，由 `npm run check:recorder-boundary` 守门。

## 常用检查

```bash
npm run typecheck
npm run check:recorder-boundary
npm run check:source-comments -- --base origin/main
npm run check:cli-runtime
```
