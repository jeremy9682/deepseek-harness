# @deepseek-ai/dsh-subagent-command-code

[English](README.md) | 中文

本包（package）注册固定的 `command-code` subagent 提供方。每次接受运行请求后，它都会在发起委托的会话工作区中通过 [`dsh-subprocess`](../../subprocess/subprocess/README.md) 拉起产品自己的 headless 模式（`cmd -p --output-format json`），流式读取 NDJSON 事件帧，并只把终端 `result` 帧中的答案按共享的 [`dsh-subagent`](../subagent/README.md) 结果约定返回。

## 启动与所有权

`start(request)` 只接受非空的文本块序列，并根据父会话确定子级 cwd。它从 `PATH` 解析 `cmd` 二进制（原生 Windows 上使用 `cmdc` 别名），以固定的无人值守 argv 拉起进程，并在子进程进入共享进程树责任方后发布此次运行。若在发布前发生失败或取消，它会拆除子进程并拒绝 `start()`。

已发布的 `run.result` 只等待恰好一帧终端结果。带非空 `finalText` 的 `success` 帧结算为 `completed`；其余帧、非 JSON 的 stdout，或没有结果帧的进程退出（产品文档中的退出码会映射为可操作诊断，退出码 3 会点名 `cmd login`）结算为 `error`，并保留最近一次 `message_end` 助手文本作为部分输出快照。本地取消会在结果竞态中胜出、终止进程树，并映射为 `aborted`。`dispose()` 具有幂等性：它结算本地取消、关闭 stdout 读取器、调用一次共享的进程树逐级终止，并等待整棵进程树退出。

固定 argv 为 `-p <task> --output-format json --skip-onboarding --no-session --no-auto-update -t --permission-mode auto-accept`：本 seam 没有审批往返，因此使用产品自己的无人值守权限模式 `auto-accept`。Windows 上的 `.cmd`/`.bat` shim 经 `cmd.exe` 路由，并把带引号的可执行路径放在环境变量中，与兄弟产品提供方一致。

## 能力与上下文

本提供方不声明任何可选的启动时能力，并报告 `inheritsParentContext: false`。子进程会接收独立文本任务和父会话 cwd，但不会接收父会话的对话、角色设定、工具筛选器、深度策略或结构化输出约定。Headless 会话不持久化（`--no-session`），会话 id 仅对本次运行可见。

## 配置

| 配置键 | 默认值 | 含义 |
|---|---|---|
| `env` | `{}` | 显式指定的子进程环境，叠加在由子进程 seam 清除凭证后的父环境之上。 |
| `disposeGraceMs` | `3000` | 共享进程树责任方各终止层级之间的宽限期，单位为毫秒且须为正有限值，并不得大于 [`MAX_TIMER_DELAY_MS`](../../util/timeout/README.md)；随后资源释放会等待整棵进程树退出。 |

生产环境从 `PATH` 解析 `cmd`，并使用宿主机原生 Command Code 身份验证（`~/.commandcode/auth.json`，由 `cmd login` 写入）。本插件不安装 Command Code、不选择模型、不登录、也不探测版本；模型和偏好配置仍由产品自己的设置负责。具有凭证特征的环境变量会由子进程 seam 清除。

随附的 `web` / `headless` / API profile **不会**加载本提供方。完整 Agent Preset 携带下列工具行并设置 `disabled: true`，因此普通会话看不到 `subagent_command_code`，也不会启动 `cmd`。启用方式：（1）在宿主上插入该提供方（`dsh web --patch`，或 [`examples/acp-agent/product-subagent-command-code.cordis.yml`](../../../examples/acp-agent/product-subagent-command-code.cordis.yml) 这份 ACP overlay）；（2）复制一份 preset 并删掉该工具行的 `disabled`。加载提供方本身在工具被调用前不会启动 `cmd` 进程。

```yaml
- id: subagent-command-code
  name: '@deepseek-ai/dsh-subagent-command-code'

- id: tool-subagent-command-code
  name: '@deepseek-ai/dsh-tool-subagent'
  disabled: true
  config:
    provider: command-code
    toolName: subagent_command_code
    enableRunInBackground: false
    maxDepth: provider-managed
```

## 产品兼容性与证据

开发期证据钉在 `command-code@1.27.1`（`cmd -p --output-format json` 的 NDJSON：事件帧加上一帧终端 `{"type":"result"}`）；部署侧需在 `PATH` 上提供 `cmd`。

## Model Experience

### Child request

#### What the model sees

Command Code 子进程把独立文本任务当作一次 headless `cmd -p` 查询。其工作区是父会话 cwd，而模型、工具、权限与身份验证来自宿主机原生 Command Code 安装。

#### Token effect

子进程为独立的 Command Code 上下文和查询付费。子级 token 不会进入父级上下文。

#### KV Cache effect

与父请求缓存无关。复用只取决于 Command Code 自己的模型、指令、工具、原生设置和这次新查询。

### Parent tool result, indirectly

#### What the model sees

通过 `dsh-tool-subagent`，父级只看到严格的最终 Command Code 答案，或非 completed 结果时消费方给出的精确错误。Command Code 的推理、工具活动、中间消息、stderr、工作区 diff、用量和产品 id 都不会复制进父会话。

#### Token effect

父级输入只因工具结果中保留的最终答案或错误而增长。本提供方自身不向父级添加工具 schema。

#### KV Cache effect

只追加：新的工具结果跟在可复用的父请求前缀之后。

## Known Limitations and Deferred Work

- **每次运行都是全新进程和查询** — 没有续跑、恢复、池化、进度流或产品会话持久化。
- **产品安装与账户状态仍由宿主机管理** — 缺失或不兼容的 `cmd`、配置错误或身份验证失败会表现为启动或运行错误；本插件不提供安装器、登录流程或运行时版本门禁。
- **没有人工审批路径** — 固定 argv 使用产品的 `auto-accept` 权限模式，因为本 seam 没有审批往返。
- **只返回最终文本** — 推理、中间消息、工具流量、用量、stderr 和工作区 diff 仍留在产品本地。
- **没有可选的共享能力** — 输出 schema、子级角色设定、工具筛选和 harness 深度强制会由共享服务对本提供方拒绝。
- **没有墙钟超时或副作用回滚** — 长时间工作由调用方取消，取消前改过的文件或外部系统不会被恢复。
