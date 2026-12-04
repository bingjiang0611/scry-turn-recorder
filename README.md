# scry-turn-recorder

`scry` 命令行工具与记录器的源码仓库。它在本地记录 AI 编码代理每一轮对话（turn）的事件、工具调用、改动和用量。`packages/turn-recorder-cli/` 里的包名是 `scry-turn-recorder`，目前未发布到公开 npm；实际发布仅通过 `npm run publish:cli:internal`（`scripts/publish-cli-internal.mjs`）发布到内部源（`@ali/scry-turn-recorder`，需维护者确认并在本机设置环境变量 `SCRY_INTERNAL_REGISTRY`，仓库不内置具体地址），本地也可通过 `npm run pack:cli` 生成 tarball。包的说明见 [packages/turn-recorder-cli/README.md](packages/turn-recorder-cli/README.md)。

## 来源

这些代码原来在 [scry](https://github.com/bingjiang0611/scry) 仓库里，用 `git filter-repo --no-ff` 带着提交历史搬过来，来源提交是 scry 的 `4a1c1309`。搬家的设计和逐文件来源见：

- [docs/plans/remote-runtime-v2/P11-recorder-standalone.md](docs/plans/remote-runtime-v2/P11-recorder-standalone.md)
- [docs/plans/remote-runtime-v2/recorder-standalone-provenance.md](docs/plans/remote-runtime-v2/recorder-standalone-provenance.md)

这两份文档是在 scry 仓库里写的，文中的路径和命令以 scry 仓库为准。

## 目录

| 路径 | 内容 |
| --- | --- |
| `src/cli/` | `scry` 命令的入口和子命令 |
| `src/core/turn-recorder/` | 记录器、守护进程、存储 |
| `src/core/turn-recorder/common/` | 从 scry App 复制来的共用代码（归一化、轮次记录格式等） |
| `src/core/turn-recorder/test-support/` | 测试隔离：临时 HOME，防止测试碰到真实的 `~/.scry` |
| `packages/turn-recorder-cli/` | 发布的包。`dist/` 由构建生成，不提交 |
| `fixtures/recorder/` | 测试用的样例数据 |
| `scripts/` | 打包冒烟、消费方契约、边界检查、性能测量脚本 |

## 常用命令

需要 Node 20 或更高版本。

```bash
npm ci
```

```bash
npm run typecheck
```

```bash
npm test
```

```bash
npm run check:cli-runtime
```

```bash
npm run check:recorder-boundary
```

- `npm test`：运行全部测试。
- `npm run check:cli-runtime`：运行 CLI 和记录器的测试，再构建、打包，并在临时目录里安装这个包做冒烟和消费方契约检查。CI 在 PR/push 上跑 Ubuntu（Node 20/22/24），在 `push main` 和手动 `workflow_dispatch` 上额外跑 macOS（Node 22）。
- `npm run check:recorder-boundary`：确认生产代码不 import 任何 npm 包，测试只用 `vitest`、`esbuild`。
- `npm run build:cli`：构建到 `packages/turn-recorder-cli/dist`。
- `npm run pack:cli`：构建并打出 tgz 包。
- `npm run test:shell`：在临时目录里跑 `scripts/setup-scry-workspace.test.sh`，验证工作区初始化脚本的参数与退出码透传。

## 工作区初始化脚本

`scripts/setup-scry-workspace.sh [工作区]` 安装（或复用）`scry-turn-recorder` 包，并在目标工作区执行 `scry init`。查找顺序依次是 `SCRY_CLI_PATH`、`PATH` 里的 `scry`、`~/.local/bin/scry`，都没有时才用 `npm install -g --prefix "$HOME/.local" scry-turn-recorder@latest` 装到用户目录。`SCRY_PROVIDERS` 会透传为 `init --providers`。这个脚本原本是 scry 仓库的安装入口，现在随记录器一起搬过来。
