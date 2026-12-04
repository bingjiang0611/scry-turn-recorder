# Architecture decision records

本目录保存记录器 CLI 的架构决策记录。这些 ADR 在拆分仓库之前写在 scry 仓库里，随记录器源码一起迁出，正文原样保留；每个文件开头注明了来源提交与原文链接。

只收录与记录器 CLI 及其发布流程相关的决策。App 侧的决策留在 scry 仓库的 `docs/adr/`。

- [004: Queue recorder hooks on unknown delivery](004-recorder-hook-delivery.md)
- [007: Separate recorder diagnostics from claims about capture and delivery](007-recorder-diagnostic-contract.md)
- [013: Keep missing evidence and negative evidence distinct in turn records](013-turn-record-evidence-contract.md)
- [023: Capture Git evidence without mutating the repository](023-recorder-git-capture-isolation.md)
- [024: Close a recorder turn on its own evidence](024-recorder-terminal-evidence.md)
- [025: Index recovery candidates without making the index authoritative](025-recorder-recovery-attention-index.md)
- [026: Keep canonical records and sequence allocation independent of projections](026-recorder-record-store-durability.md)
- [027: Advance notification ACK only across proven delivery or recorded absence](027-recorder-notification-ack.md)
- [028: Retain hooks before applying them and replay at least once](028-recorder-inbox-replay.md)
- [029: Keep daemon acknowledgements and capture boundaries explicit](029-recorder-daemon-and-capture-boundaries.md)
- [030: Reuse transcript reads without reusing unproven evidence](030-recorder-transcript-windows.md)
- [031: Preserve full content before budgeting its preview](031-recorder-content-custody.md)
- [032: Recover managed turns from durable handoff evidence](032-recorder-managed-handoff.md)
- [033: Keep recorder durability, authorization and observation separate](033-recorder-io-and-configuration.md)
- [034: Test recorder optimizations against independent evidence](034-recorder-regression-oracles.md)
- [041: Honour a stop that arrives before the recorder daemon listens](041-recorder-startup-stop.md)
- [042: Bound every wait a recorder shutdown performs](042-recorder-shutdown-deadline.md)

## Source comment ratchet

`npm run check:source-comments` checks JS and TS under `src/cli/` and `src/core/turn-recorder/`, including tests. A comment is grandfathered only if the same text already occurs in the same file. Moving it within a file is fine; copying it, rewriting it, or moving it to another file is not. Git is the baseline: CI uses the PR merge commit's first parent and local runs use the merge base with `origin/main` (fetch it first). Once a deletion reaches main, it cannot grow back.

Compiler and bundler directives, source-map directives, and license notices are not prose. The ratchet does not inspect comment-like strings, embedded scripts, or languages other than JS/TS.