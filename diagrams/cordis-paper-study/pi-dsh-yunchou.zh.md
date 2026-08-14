# Pi / DSH / YunChou：海报纠错与两平面接法

日期：2026-08-13。对象：四张 Pi vs DSH 营销海报，对照本机源码后给 YunChouAI / 车商 ERP 的接法。未 commit。未把 dsh npm 进 YunChou。海报是营销对比，不是架构事实。

权威树：dsh = `/Users/zihan/Projects/deepseek-harness`；Pi = `/Users/zihan/Projects/pi`（未 `git pull`）；YunChou = `/Users/zihan/Projects/YunChouAI`。论文对照见 [reviews/dsh-vs-paper-discussion.md](reviews/dsh-vs-paper-discussion.md)；人话入口见 [plain.zh.md](plain.zh.md)。

---

## 1. 海报哪里对、哪里错

### 1.1 控制权之争：开发者掌控 vs 运行时下放

**海报主张。** Pi = 开发者掌控、固定 Agent Loop、静态扩展、企业合规。DSH = 运行时下放、Agent Loop 可替换、运行时扩展、探索场景。

**对的部分。** Pi 的控制权确实在开发者手里：`@earendil-works/pi-agent-core` 的 `Agent` 吃固定的 `streamFunction` + 工具表；coding-agent 默认只给模型 `read` / `write` / `edit` / `bash`，其余靠开发者写 Extension / Skill / Package（`packages/coding-agent/README.md`）。DSH 的组合权在 boot 配置：profile + bundle + `cordis.patch.yml` 决定装哪些插件；`docs/architecture.md` 写明 session、system-prompt、tools、agent-loop 都是 Loader 行。

**错的部分。** 「DSH 运行时掌控、Agent Loop 可替换」把 *boot 时可换插件行* 说成 *活进程里模型可换脊柱*。产品纪律相反：新行为挂在 `agent/*` / `tools/*` 扩展点；改 `agent-loop` 必须改 `docs/architecture.md`（根 `AGENTS.md`）。`dsh-agent-loop` README 写明它是「唯一含具体 loop 逻辑的包」；其余插件听事件，不换驱动。`cordis_define` 只记账、不 `apply`；`cordis_run` 挂在编程创建的 `cordis-dynamic` group，撞名时教模型先停**先前的动态包**，不能替换 `agent-loop` / `dsh-session` / Loader（`reviews/dsh-vs-paper-discussion.md`）。随产品发布的 web / headless / standard 树默认不把 `dsh-tool-cordis` 交给模型；`cordis` preset 是 opt-in。web / headless 把模块 HMR `disabled: true`；CLI 只补 `root: []` 的配置监视。session log 是论文 §6.1 emission，不在 Γ 里，卸载插件不会收回已写入的 `tool/call`。

**对企业的读法。** 要确定性，学的是 Pi 的「开发者钉死 loop 和工具表」，不是海报里的「DSH 把 loop 交给运行时」。DSH 真有的弹性是 *配置层换 Provider / Consumer*，不是 *ERP 进程里换经营内核*。

### 1.2 进化路径：静态扩展 vs 动态自进化

**海报主张。** Pi = 人工写插件 → 手动集成 → 重启才生效 → 悲伤静态。DSH = AI 规划 → 运行时自写插件 → 热加载即刻生效 → 持续自进化。

**对的部分。** DSH 的 `cordis_*` 工具和 Host runner 证明：模型可以在 *opt-in preset* 里定义并挂一个会话级动态包；Cordis 的 effect / inverse 让这次挂载理论上可拆。Pi 的默认路径确实是开发者写 TypeScript Extension，放进 `~/.pi/agent/extensions/` 或 `--extension`。

**错的部分（两边都夸大）。**

- **Pi 不是「每个插件必须重启进程」。** 交互模式有 `/reload`：重载 keybindings、extensions、skills、prompts、themes、context files（`packages/coding-agent/README.md` 命令表）。主题文件改完立刻生效。示例 `dynamic-tools.ts` 可在 `session_start` 或命令里再登记工具；`reload-runtime.ts` 走 `ctx.reload()`。海报把「开发者拥有扩展」画成「 Sad 静态」，是情绪，不是源码。
- **DSH 默认产品不是运行时自写插件。** `cordis_define` 不 apply。`cordis_run` 用 `node:vm`，源码自承 *is not containment*。失败则 `fiber.dispose()`，不留 FAILED 纤维当长期自进化。论文 §1.2.2 原文是 *future harness may generate and deploy modifications*；§8 是 *future validation*。生产案例是 Koishi，不是 dsh。三家交叉：实现质量 8，论文符合度约 6；`dsh ↔ §1.2.2` 切片 3。模块热替换在 web / headless 默认关掉。
- **Pi 也没有企业级权限内核。** 根 README：*Pi does not include a built-in permission system*；默认跟启动它的用户同权。Package 文档写 *Extensions execute arbitrary code*。海报把 Pi 画成「企业合规盾牌」，把「开发者克制」和「已有 SoR 权限」焊在一起了。

**对企业的读法。** 「自进化」若等于进程内热写任意插件，车商 ERP 不能要。若等于 *技能/工具以版本化产物进目录，审批后再被薄核加载*，两边源码都只提供半截：Pi 有 `/reload` 和 Skill 目录，没有 grant；DSH 有可撤销 effect，默认不把自写工具交给生产模型。

### 1.3 前景展望：社区天花板 vs 无限想象（区块 / 价值互联网）

**海报主张。** Pi = 已验证社区应用，天花板清晰。DSH = 区块自我进化的价值互联网底层协议，无天花板，下一代基石。

**对的部分。** Pi 是已发布的 MIT coding-agent + 多厂 `pi-ai` 库，社区扩展（pi package）是真的。DSH 仍是预发布 harness，组合面比 Pi 宽（capability seam、session log、preset isolate）。

**整张图的框架是错的。** DSH 不是区块链，不是价值互联网协议，没有区块、没有共识、没有代币层。它是 vendored Cordis 上的插件宿主 + 一条 turn/step 驱动 + 若干 capability seam。把「插件可装可卸」说成「区块自我进化」是用错词。风险栏把 Pi 写成「低风险社区收益」、DSH 写成「高风险高回报协议」，是投资话术，不是工程比较。

### 1.4 哲学对垒：减法克制 vs 加法拆碎

**海报主张。** Pi = 薄核闭环。DSH = 分层解耦、Harness 编排。结论：减法核心 + 加法生态。

**对的部分。** 哲学方向大致对。Pi 明确不做内建 MCP / sub-agent / permission popup / plan mode / todo（Philosophy 节）；这些用 Extension 补。DSH 把几乎每件产品能力做成插件，包括 loop 自己，靠 `ctx.effect` / `inject` / `isolate` 组合。

**错的部分。** 「加法拆碎」暗示 DSH 没有脊柱。它有：turn/step 时钟、session log（模型可见 ⟺ 已记录）、waterfall 必须 `next()`。拆的是 *能力包*，不是 *经营过账*。海报底部「减法核心 + 加法生态」适合 YunChou，但加法生态不是 Cordis fiber 进 `erp-service`，而是技能/工具目录 + `ActionDraft` → grant → `EffectLedger` → `LedgerAdapter`。

---

## 2. 企业 YunChou 真正要的 harness

车商 ERP / SoR / 合规要的不是「更会写插件的 coding agent」。要的是：

| 企业要求 | 现网 / 已裁事实 | 对应 Pi 的真实优点 | 不该从海报推断的东西 |
| --- | --- | --- | --- |
| 确定性：同一类任务走同一条写路径 | `ai_proxy.py` 强制 `AGENT_ID = "erp-assistant"`，payload `model` = `openclaw:erp-assistant`；`ChatRequest` **没有** `model` 字段 | 薄核：一条 `Agent` loop，换模型不换内核 | 「运行时自己选 loop」 |
| 可审计：改账有证据，聊天不是账 | Ontology OS：`ActionDraft` / `ContractChangeDraft` → 权限 → 预览 → 确认 → 审计 → `LedgerAdapter`；车商写路径是 `/car-dealer/write-draft` → `/write-confirm` | 开发者拥有工具表；工具是显式登记，不是模型发明 | 把 dsh session log 当 ERP 审计 |
| 可撤回：批错能停，依赖还在就不能拆 | `EffectLedger` 记实际 effect；grant 带 case / payload / expiry / 单次消费；`preview_only` 不得被 grant 变成 applicable | 无（Pi 无业务 inverse） | 把 Cordis `fiber.dispose` 当 Frappe 事务回滚 |
| 权限：租户 × DocType × 角色，不是本机用户 | 服务端注入 `X-Auth-User`；ERP cookie 不得进 prompt；业务凭据不进 SDK | 无。Pi 根 README 承认无 FS/进程/凭据权限系统 | 把 Pi 画成合规盾 |
| 身份不是开发者本机 CLI | 已裁：禁止 `~/.codex` / `~/.claude` 当客户身份；禁止 spawn CLI 当 ERP brain | Pi 的 `/login` 与 `~/.pi` 是**开发者**身份，形状不能当租户 | 把 pi package / OAuth 订阅当客户 BYOK |

`RuntimeAdapter` 是 YunChou IP（ADR `2026-05-23-runtime-adapter-architecture.md`）。Plan 030 现状态仍是 **NOT_STARTED · BLOCKED_ON_GATE**（G6：user 已显式暂停）。现网大脑是进程外 OpenClaw gateway，不是已落地的 adapter。说「我们已经有 RuntimeAdapter」是超售。

Pi 真正该借的，是 *姿态*：loop 薄、工具白名单、provider 显式、能力未声明当没有。不是把 `@earendil-works/pi-coding-agent` 嵌进 Frappe 事务。

---

## 3. 「自进化」对企业 agent 安全的含义

不是进程内热写任意插件。也不是论文 §1.2.2 的「边服务边改自己的 component」。

对企业 agent，自进化只允许发生在 **产物平面**，并且必须能回答四句：

1. 新能力是什么文件（Skill 文本、工具 schema、目录项），版本是谁签的。
2. 谁 grant 它进入下一会话的工具表；未 grant 的代码不能跑。
3. 它若造成 SoR 写入，写入是否仍走 `ActionDraft` → grant → `EffectLedger` → `LedgerAdapter`；热加载不得另开写口。
4. 别人还在用旧版本时，旧版本能不能卸。对应论文 / Cordis 的可借思想：effect 必须带 inverse；**¬relied** 之前只 L-Leave（停供），不能 L-Unload（真拆）。映射到 YunChou：一条技能还被未关会话或未完成 grant 引用，目录不得删；一条 ledger 行还被下游单据指着，不得当没发生过。

DSH / 论文可借的是这套 **可撤销 + 有人用就不能拆**，不是把 Cordis fiber、`node:vm`、模块 HMR 放进 ERP 进程。session log 在卸载后仍能看见已删工具——三家已写明它在 Γ 外。经营账本必须相反：EffectLedger 永不压；AI context 可扔。

热加载若要做：只加载签名过的 skill 文本 / 配置 / 工具白名单增量。禁止 `node:vm`（或任何「模型生成的 JS/Python」）进入 SoR 进程。dsh 自己都承认 vm 不是 containment；企业更不能比它松。

---

## 4. 提取清单（可借 / 不可借）

### 4.1 从 Pi 可借

| 借什么 | 怎么落到 YunChou | 不要借成什么 |
| --- | --- | --- |
| 薄 loop：`Agent` + `streamFunction` + 工具表 | `RuntimeAdapter.chat` / `propose_tool_call` / `resume` 后面只藏一条治理 loop；换厂不换 `propose→grant→落账` | 把 pi-agent-core npm/嵌进 `erp-service` |
| 开发者拥有工具 | 工具白名单在 RuntimeProfile / ToolPolicy；模型不能自扩写路径工具 | Pi 的 `read`/`write`/`edit`/`bash` 进 SoR |
| 显式 provider | `pi-ai` 的 `Provider`/`Models` 是形状；YunChou 用自己的 adapter + 凭据引用 | 30 厂 catalog 当产品表面；`/login` 当客户身份 |
| fail-closed 能力 | RuntimeProfile 未声明 = false；未声明 abort 的 adapter 不得接长链烧预算 | 把 DeepSeek catalog「未列出仍透传」学过来 |
| `/reload` 只重载扩展与技能，不换 loop | 进化平面发版后，运行平面重载 **已签名目录**，loop 进程不换 | 把 `/reload` 理解成「可以热替换经营内核」 |
| 换模型不换 agent | 与现网「客户端不可选 model」同向；策略层以后才出 `(provider, model)` | `ChatRequest` 加 `model` 字段给浏览器 |

Pi 的缺口必须由 YunChou 自己补：权限、租户、grant、ledger、幂等。海报里的「企业盾牌」是 YunChou 已有的，不是 Pi 送的。

### 4.2 从 DSH / Cordis 可借

| 借什么 | 怎么落到 YunChou | 不要借成什么 |
| --- | --- | --- |
| 注册是 effect，必须能 inverse | grant / 技能启用 / 工具挂载都要有撤法；撤的时候后装先拆 | `ctx.effect` 进 Python SoR |
| ¬relied 才能真卸 | 技能/adapter 还有会话或未完成单据在用，只停供，不删目录、不回滚他人的 ledger | `fiber.dispose` 当 Frappe rollback |
| plugin = 贡献单位 | 一个技能或一个工具包 = 一份可评审产物，不跟 loop 焊死 | 把「一切皆插件」做成 ERP 里也能换 agent-loop |
| 模型可见 ⟺ 已记录 | 进模型的业务事实必须能从治理记录重建；新模型可见输入要有事件 | 用 dsh `SessionEventMap` 当 EffectLedger schema |
| capability seam 三角色 | Service Definition / Provider / Consumer 对齐 RuntimeAdapter / LedgerAdapter / 工具 Consumer | npm 一整棵 `@deepseek-ai/dsh-*` |
| 凭据只存引用 | 已有方向：`credential_delivery=none`；ERP 凭据永不进 SDK | 把 `~/.pi` / `apiKeyEnv` 文件布局抄进租户盘 |

### 4.3 从 DSH 海报必须拒绝

- 可替换 loop 进 ERP。
- 无监督 codegen 热加载进 SoR。
- 区块链 / 价值互联网 / 区块自我进化 的框架。
- 「默认产品已经在自演化」。源码：opt-in、不能换脊柱、web/headless 关模块 HMR、§1.2.2 是未来验证。
- 把 session log 或 Cordis Γ 当成经营账本。

---

## 5. 推荐接法（避免框架冲突和运行问题）

原则：**两进程、两平面，不要双 harness 同进程。** 企业运行平面学 Pi 的薄核姿态；进化平面学 DSH/论文的「可撤销 + 有人用就不能拆」，用 YunChou 已有名词落地。dsh 只做可选 sidecar。

```text
[浏览器 / 飞书] --ChatRequest(无 model)--> erp-service.ai_proxy
                                              |
                    企业运行平面（Pi 式薄核，固定 loop）
                    RuntimeAdapter（IP；Plan 030 仍 BLOCKED，现网是 OpenClaw）
                    工具白名单 · RuntimeProfile 未声明=false
                    写入只走 ActionDraft → grant → EffectLedger → LedgerAdapter
                                              |
                    进化平面（受控产物，不是 dsh 默认自演化）
                    新技能 / 新工具 = 目录里的版本化文件
                    评审 + 签名 + grant 后，下一会话才进工具表
                    热加载若做：只加载签名过的 skill 文本/配置
                    禁止 node:vm / 模型生成代码进入 SoR
                                              |
                    dsh sidecar（可选，开发者 coding agent）
                    改 YunChou 源码、写技能草稿、跑本机检查
                    禁止当 ERP brain；禁止 npm 进 erp-service
```

### 5.1 企业运行平面

- 一条治理 loop。`chat()` 内部可以换 SDK/模型；`propose_tool_call` / ApprovalDraft / ActionBridge 只有一份。
- 工具白名单。写路径工具不能由模型在会话里 `register`。
- RuntimeProfile 启动时登记只读画像；未声明 = false。
- 现网纪律保持：`ai_proxy` 忽略客户端 model/agent；身份是 `X-Auth-User`，不是 `~/.pi`。
- Plan 030 解冻前，不把「临时 httpx 调某厂」写成已支持多模型；也不把 OpenClaw 伪装成 RuntimeAdapter。

### 5.2 进化平面

- 新能力先当产物：Skill markdown、工具 schema、评测夹具、版本号。
- 人审（或 scoped grant）之后进目录；运行平面只读目录，不读模型刚写出的磁盘文件。
- 卸下：先停供（新会话看不见），等 ¬relied，再从目录移除。已入 EffectLedger 的行不随技能卸载消失。
- 这不是 dsh `cordis_run`。不要为了「热」把 vm 搬过来。

### 5.3 dsh 的位置

可选 sidecar：创始人/内部工程用的 coding agent，改本仓、写技能草稿、跑检查。产品身份仍是 Ontology OS + 受治理过账。禁止：npm 依赖、CLI/ACP 当 ERP brain、把 `cordis` preset 的自改工具指到生产 SoR。

### 5.4 若同进程硬拼，会出的运行问题

| 风险 | 为什么会炸 |
| --- | --- |
| 双 loop | OpenClaw / 未来 SDK loop 与 dsh `agent-loop` 各跑一轮工具；同一用户意图可能双提案、双计量 |
| 双权限 | Pi 无内核权限 + Cordis 插件权限 + Frappe 角色 + ToolPolicy，四套「谁说了算」 |
| HMR × Frappe 事务 | 模块热替换与 DocType / `frappe.db` 事务不是同一时钟；卸一半会留下半写入 |
| 卸载收不回 | session log 与 EffectLedger 语义相反；fiber inverse 撤的是进程内登记，撤不掉已确认的销售/库存行 |
| vm / 动态包 | dsh 自己说不是 containment；进 SoR 等于把模型当成部署系统 |

---

## 6. 明确不要做的 5 件事

1. **不要把 dsh / Cordis npm 进 `erp-service`，也不要双 harness 同进程。** 抄形状，不抄身份。
2. **不要在 ERP 里做可替换 agent-loop，也不要用 CLI / ACP / `cordis_run` 当经营内核。** 现网已经有 OpenClaw 过渡；再加一条可换 loop 是第二次过渡，不是架构。
3. **不要无监督 codegen 热加载进 SoR。** 包括 `node:vm`、模型当场 `registerTool` 写路径、未签名 skill 文件被 `/reload` 进生产。
4. **不要用 `~/.pi` / `~/.claude` / `~/.codex` 当客户身份，也不要在 `ChatRequest` 上开放 `model`。** 身份是租户与 ERP 用户；模型选择是服务端策略。
5. **不要把 DSH 当成区块链 / 价值互联网协议，也不要把 session log 或聊天轨迹当成 EffectLedger。** 海报第三张整张框架作废；账本是 `ActionDraft` → grant → ledger，聊天可扔。

---

## 证据索引

- dsh 组合与扩展点：`docs/architecture.md`；loop 纪律：根 `AGENTS.md`、`packages/core/agent-loop/README.md`。
- `cordis_*` / HMR / session 在 Γ 外 / 分数：`diagrams/cordis-paper-study/reviews/dsh-vs-paper-discussion.md`。
- 论文案例是 Koishi、§1.2.2 是未来验证：`plain.zh.md`、论文 §1.2.2 / §8。
- Pi 薄核、无权限、`/reload`、Philosophy：`/Users/zihan/Projects/pi/README.md`、`packages/coding-agent/README.md`。
- YunChou 现网：`erp-service/routers/ai_proxy.py`（`AGENT_ID`、`ChatRequest`、强制 `openclaw:erp-assistant`）。
- Plan 030：`docs/plans/active/030-runtime-adapter-implementation.md`（NOT_STARTED · BLOCKED_ON_GATE）。
- 过账链：`YunChouAI/AGENTS.md`；车商写路径：`car-dealer-erp-core` skill。
- 多模型对照（只读）：`/tmp/dsh-harness-multimodel-compare.md`。
