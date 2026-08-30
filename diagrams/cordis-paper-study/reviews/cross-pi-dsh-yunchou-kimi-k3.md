# Pi / DSH → YunChou：Kimi K3 交叉评审

日期：2026-08-13。对照：本稿原文 `pi-dsh-yunchou-kimi-k3.md`、Fable 5 `pi-dsh-yunchou-fable5.md`、GPT 5.6 Sol `pi-dsh-yunchou-gpt56-sol.md`、提案 `pi-dsh-yunchou.zh.md`。争议句回 YunChou / Pi / dsh 源码一手核对，不接受转述。未 commit。未 `git pull` Pi。未把 dsh 写成论文案例。禁止双 harness 同进程。

**修订分数。** 提案正确性 **8 / 10**（维持）。企业可行性 **6 / 10**（维持；拒绝 Sol 的 7）。

---

## 1. 共识

三份独立报告在下列事实上没有实质分歧，且源码支持。

1. **海报是营销对比，不是架构事实。** 第三张（区块 / 价值互联网）整张作废。控制权图把 boot 可换 Loader 行说成活进程里模型换脊柱——错。进化路径两边都夸大。哲学底部「减法核心 + 加法生态」可留，加法不是 Cordis fiber 进 `erp-service`。海报 4 的 Pi 列「终身学习」与海报 2「悲伤静态」自相矛盾，三家都补了这一刀（提案原文没点）。
2. **两进程、两平面、禁止双 harness 同进程。** 不要 `@deepseek-ai/dsh-*` npm 进 `erp-service`；不要 CLI / ACP / `cordis_run` 当 ERP brain；不要 `node:vm` 进 SoR。dsh 只做可选 coding sidecar。
3. **`RuntimeAdapter` 超售。** Plan 030 原文：`NOT_STARTED · BLOCKED_ON_GATE`；G6「user 已显式暂停」。ADR 状态：*SDK 已决 = OpenAI Agents SDK; Plan 030 立项 user 显式 pause*。现网大脑是 `ai_proxy.py` 强制 `AGENT_ID = "erp-assistant"`、payload `"model": f"openclaw:{AGENT_ID}"`（约 L287–289）；`ChatRequest` 只有 `messages`，无 `model` 字段（L123–126）。
4. **G3 已拍 OpenAI Agents SDK，loop 是商品。** Plan 030 门表 G3 ✅。ADR §9.1 否决 Claude Agent SDK 的理由之一：Python 内部 spawn CLI 子进程，与现网 `openclaw` CLI 同型 anti-pattern。延期卡 `2026-07-21-deferred-pattern-agent-harness-borrowing.md` §1：*agent 循环本身永远外包*。运行平面不该再叫「Pi 式薄核」。
5. **生产写口不是 Hop1 `ActionDraft → grant → EffectLedger`。** `experiments/hop1-ontology-runtime/README.md` 第一句：*EXPERIMENTAL CODE — not a production surface*；内存、不碰客户站点。`erp-service/` 内 **零处** `class EffectLedger` / `ActionDraftEngine`。车商现网：`prepare_car_dealer_write_draft` → `POST /car-dealer/write-draft`（`YunChouAI-carDealer/.../api.py` L2840–2846），再 `write-confirm`。`preview_only` 不得被 grant 覆盖是 hop1 测试不变量（`test_grant_bindings_amendment01.py`），不是车商 saga 运行时字段。`AGENTS.md` 把该链写成产品方向 = 已裁方向 ≠ 现网时钟。提案 §2 表头「现网 / 已裁事实」混称。
6. **Pi 比提案写的更热。** `docs/extensions.md` 原文：*`pi.registerTool()` … New tools are refreshed immediately in the same session … without `/reload`。*`dynamic-tools.ts` 在 `session_start` 与 `/add-echo-tool` 里登记。`reload-runtime.ts` 给模型 `reload_runtime` 工具，经 follow-up 跑 `ctx.reload()`。根 README：*Pi does not include a built-in permission system*。`/trust` 仍要重启（coding-agent README L188；`docs/usage.md`：*the current session is not reloaded, so restart pi*）。
7. **dsh 默认产品不是 §1.2.2 自演化。** `cordis_define` 原文：*does not request approval, execute apply, or change currentPackageId*（`tool-cordis/src/index.ts` 156–158）。`sandbox.ts` L7：*is not containment*。`docs/tool-catalog.md`：*Not in any shipped tree (a deliberate opt-in)*。`agent-loop/README.md`：*the only package in the harness that contains concrete loop logic*。web-app / headless `id: hmr` / `disabled: true`。论文案例是 Koishi。
8. **`skill-boundary.md` 必须进进化平面。** 铁律：Skill 只做编排；审批 / 计价 / 库存规则不准进 prompt。签名解决供应链，不解决把 SoR 规则搬进 markdown。
9. **禁令立刻可执行；正向两平面不是可开工实施计划。** 030 不解冻，运行平面换不了薄核；Hop1 账本不进生产，¬relied 没有经营计数器可挂。

---

## 2. 我反对他们的点

均附源码。反对的是过满或焊错，不是整段作废。

### 2.1 反对 Sol：企业可行性打 7

Sol：禁令可立刻当纪律，所以可行性 7。轴是「对企业可行性」——读的是整份接法（禁令 **加** 「Pi 式薄核 + 签名目录热加载」），不是只读负向清单。

一手挡住正向的事实仍在：Plan 030 `BLOCKED_ON_GATE`；现网仍转发 `openclaw:erp-assistant`；`EffectLedger` 类只在 hop1；模板层 `exec.ask: "off"`（见 2.2 / 3.1）；`ToolPolicy` 未知意图降级为 `GENERAL_TOOLS`（见 3.2）；没有生产签名目录与 grant 入口。禁令值 6 分里的全部分；再加 1 分需要 030 解冻 **或** 明文「strangler 完成前进化平面只停供、不准热加载」，外加写口不再混称。Sol 的 7 把「不要做的事能立刻执行」当成「接法能近端落地」。不采纳。低于 5 也不成立：禁令本身降低爆炸半径。

### 2.2 反对 Sol：Hermes 已是「第三条写口」

Sol 风险表：车商三服务面，进化平面若把热加载技能接到 Hermes job 会开第三条写口。后半句是假言；前半句容易读成 Hermes 今天已经写 SoR。

一手：`car-dealer-erp-core` 允许的写端点只有 `write-draft` / `write-confirm` / `write-confirm-bundle`。Operating Rules §6：*库存车提醒默认走 Hermes 员工消息和工作台待办*。`pipeline/run` 的 `data.runtime` 含 `hermes_jobs`，与 `erpnext_drafts` / `openclaw_jobs` 并列——这是提醒/待办投影，不是库存/销售落账。Locked #12 把业务写锁在 saga。假言风险成立（热技能不要接到 Hermes job）；「现网已有第三条写口」过满。

### 2.3 反对 Sol：`@deepseek-ai/dsh-llm-pi-ai` 会让人「已经接上了，再 compose 一层」

包存在：`packages/llm/llm-pi-ai/package.json` name `@deepseek-ai/dsh-llm-pi-ai`；`dsh-base` 依赖它。它是 **LLM 提供方适配器**（`pi-ai` catalog / 流式转换），不是 `@earendil-works/pi-agent-core` 的 `Agent` + `streamFunction`，也不是 YunChou `erp-service` 的 import。把「dsh 里有 pi-ai 适配器」读成「企业运行平面已经焊上 Pi 循环」，正好是提案把运行平面品牌化成 Pi 的同构错误。社会工程风险可记一笔；不能与 OpenClaw gateway 或 Hop1 混称成现网第三条 loop。

### 2.4 反对 Fable：把「现网最大 agent 风险」焊成 OpenClaw 洞，用来压过「不要现在立 Pi 薄核」

Fable 可反驳主张 3：现网最大风险是模板 `profile:"full"` + 漏 deny `group:runtime` + `exec.ask:"off"`，不是双 harness 同进程。

两句回答的是不同问题。**今天服役面**：模板层 exec 洞更近（3.1 改口采纳）。**提案正向接法若现在开工**：再立一条「Pi 式」环，在 OpenClaw strangler 完成前是第三条治理 loop——这是我原文主张 2，源码仍支持（`ai_proxy` 仍强制 `openclaw:erp-assistant`；030 仍 BLOCKED）。Fable 自己也写「不要双 harness 同进程」是否决项。不要用「最近的洞」取消「不要新开环」。修 deny 与拒绝 Pi 身份是两件都要做的事，不是二选一。

### 2.5 反对 Fable：「可借的是启动时钉死工具表」——借的是纪律，不是 Pi 实现

Fable §2.2 / 主张 4：企业该借「启动时钉死工具表」，不是 `/reload` / `registerTool`。纪律对。Pi **没有**钉死：`registerTool` 在 `session_start` 或命令里立刻对 LLM 可见，不需要 `/reload`（`docs/extensions.md` L1339）。钉死的是默认四工具 + 扩展作者克制。若读者按字面去抄 Pi 的启动语义，抄到的仍是可膨胀工具表。正确借法：白名单在 `propose_tool_call` / 写路径执行点强制；不要指望「学了 Pi 所以模型不能 register」。这一点我原文已写；Fable 的「启动时钉死」容易被读成 Pi 已实现该不变量。

### 2.6 轻反对两家：capability seam 硬对齐「过满」——对，但不是正确性主扣分

Fable / Sol 都反对提案把 Definition / Provider / Consumer 一一对到 RuntimeAdapter / LedgerAdapter / 工具 Consumer。形状可借（三角色要齐）；一一对应牵强。RuntimeAdapter 是整段治理接缝；LedgerAdapter 是 SoR 写；工具 Consumer 在 SDK 或 OpenClaw 一侧。同意。这不改变海报纠错的 8，也不单独把可行性打到 5。记为提案 §4.2 应改口，不是另开一条否决。

---

## 3. 我改口的点

相对 `pi-dsh-yunchou-kimi-k3.md`。改口不等于改分数。

### 3.1 现网最近风险：OpenClaw 模板 exec 洞，原文风险表写轻了

Fable 点名、延期卡 §8 已标 Critical/P0。一手只核模板，不核线上渲染文件（卡自己也写 *线上渲染配置需实机核*）。

`openclaw-config/openclaw.json.template` erp-assistant：

- `"profile": "full"`
- `deny` 含 `group:fs` / `ui` / `automation` / `messaging` / `nodes` / `sessions` / `memory` 等，**不含** `group:runtime`、`group:web`
- `"exec": { "security": "full", "ask": "off" }`

延期卡进一步声称：`CORE_TOOL_PROFILES.full = {}` 等于不做过滤；`exec.host` 未写则隐式 sandbox、sandbox 默认关，改 `security:"deny"` 可能是 no-op。**后半句本轮未打开 OpenClaw 源码，不签字**（见 §4.1）。模板字段本身足够定罪：提案 §5.4 写的是未来同进程拼装事故，没写今天模板已经给了无审批 `exec`。窄工具目录挡不住这一层——延期卡 §6.2 / §3.B：运筹 `tool_catalog.py` 业务工具全是 `GET`（一手：所有 `endpoint=` 均为 `GET /…`），`agent_write_guard_enabled` 默认 False。提案 4.1「开发者拥有工具白名单」若不把 OpenClaw `profile/deny/exec` 算进同一张表，白名单是假的。原文漏了这条，补上。

### 3.2 `ToolPolicy` 不是 fail-closed RuntimeProfile

Fable §3.3.3。一手：`erp-service/agents/tool_policy.py`：`unknown` 别名到 `general`（L25）；空意图返回 `"general"`（L57–58）；未知键 `_groups.get(..., GENERAL_TOOLS)`（L51）；`deduped[:MAX_TOOLS_PER_GROUP]` 静默截断，上限 8（L14、L73）。qm 借鉴卡把 fail-closed `RuntimeProfile` 写成 **Plan 030 解冻后 Day-one 契约**，不是现网开关。提案 4.1 / 5.1 写得像已有。原文只写了用量电表 fail-open（`ai_proxy.py` L278、L282 成本护栏默认 OFF），没写工具选择侧的降级。补上。

### 3.3 延期卡比 G3 门表更能打掉「Pi 薄核」身份

原文用 Plan 030 G3 + ADR「loop 是商品」。Fable 引用的延期卡更硬：§1 把 pi 的循环明确写成 **商品**（约 791 行），要抄的是工具面边界和交付壳，**近端不自建 agent runtime**。Pi coding-agent README 自己把 openclaw 标成 SDK 嵌入范例——现网大脑正是进程外 OpenClaw，再把运行平面叫 Pi，是给正在 sunset 的那层贴同源品牌。OpenClaw sunset ADR（2026-07-03）：新功能不要建在 OpenClaw API 上。原文方向对，证据链改口：先延期卡「循环外包」+ sunset，再 G3 SDK 名。

### 3.4 禁令必须写成「同进程 *且* 同租户单一工具目录」；并点名 Pi RPC

Sol。现网已是 `erp-service` + OpenClaw gateway 两进程。禁止双 harness **同进程**不够；进化产物若另开一份技能目录，会在 030 落地前双加载。Pi 有 `--mode rpc`（`docs/rpc.md`、README 命令表）；延期卡 §4 写 OpenClaw `acpx` 已把 pi 映成 ACP agent。提案 6.2 点了 CLI/ACP，没点 Pi RPC。同一家族，补上。不采纳「dsh-llm-pi-ai 已接上」的过满读法（见 2.3）。

### 3.5 必须拆「现在」与「030 解冻后」两套接法

Sol §4.9。提案只有一张终态图。解冻前：进化产物只能进 **现有** OpenClaw / 本仓技能目录，写口仍是车商 saga；只允许停供，不允许把 `/reload` 当热加载原语。解冻后：RuntimeAdapter 读 **同一份** 已签名目录，loop 换已拍 SDK，不换目录、不换过账。Canvas 把 RuntimeAdapter 画成当前箱，与正文 BLOCKED 时态打架——Sol 对。原文写了「正方案是北向图」，没把两套食谱拆开。

### 3.6 sidecar 攻击路径要点名

Fable：真实路径不是 npm 进 SoR，而是创始人用 dsh sidecar 写出未签名 skill，被 `/reload` 或 OpenClaw workspace 同步进生产。提案写了「运行平面不读模型刚写出的磁盘文件」，没点这条。原文风险表有「技能目录三套重力」，没把 sidecar → 生产目录写成攻击边。补上。

### 3.7 `skill-boundary` 应进 grant 门，不只进四句验收的注释

三家都标了漏。原文 §4.5 写了冲突面，强度不够。Fable：grant **必须拒** 含审批/计价/库存规则的文件，不只拒未签名 JS。改口：四句验收应加第五句或把第 1 句扩成「文件是什么 **且** 不含 SoR 规则」。

---

## 4. 仍未决

需要实机、约定或尚未打开的源码，交叉评审不能用现有文件判死。

1. **线上渲染的 `openclaw.json` 是否仍是模板那套 deny/exec。** 模板足够给模板层定罪。延期卡声明 *代码阅读不能下线上结论*。反证路径仍是 Fable 主张 3：实机已 deny `group:runtime`/`group:web` 且 `exec` 永不走到 `runExecProcess`。本轮未读运行中配置，也未打开 OpenClaw 的 `CORE_TOOL_PROFILES` / `exec.host` 默认链源码，故「`security:deny` 是 no-op」不签字。
2. **G3 在 Phase 2 前可否被 user 推翻。** ADR L322：*user 在 Plan 030 立项启动 Phase 2 之前可正式确认或推翻*。Sol 用这句软化「已拍 SDK」。当前门表仍是 ✅ OpenAI Agents SDK；推翻权不等于 Pi 成为第三条候选。若 user 真推翻 G3，运行平面老师要重写——那时可行性另算，不是现在把标题改回 Pi。
3. **车商 confirm 记录能否在语义上冒充 EffectLedger。** 三家同意类不在 `erp-service`。若有人把 Frappe 审计 / confirm 日志定义为「已经有账本」，¬relied 仍没有与 hop1 grant 引用计数同构的字段。需要产品约定，不是源码能判死。
4. **进行中 SSE turn 遇到技能目录变更时的时钟。** 提案写「下一会话才进工具表」。OpenClaw 长会话中间是拒绝 in-flight 工具还是允许旧 schema 跑完——三家都标了缺口，现网没有统一时钟实现。
5. **签名 / PKI / 租户作用域的 owner。** 进化平面四句问答要求这些；仓库里没有生产签名目录。没有 owner 之前，「受控进化」只是愿望。

---

## 5. 修订后的分数

| 轴 | 三家原文 | 本稿修订 | 含义 |
| --- | --- | --- | --- |
| 提案正确性 | 8 / 8 / 8 | **8 / 10** | 海报纠错 + 源码引用 |
| 对企业可行性 | 6 / 6 / **7** | **6 / 10** | 整份接法，不是只读禁令 |

### 正确性 8（维持）

加分不变：四张海报的主错误都能落到 Pi / dsh 源码；同进程禁令对；`cordis_*` / HMR / Koishi 案例 / Pi 无权限内核引用可复核。

扣分清单修订后仍撑不住 9，也不降到 7：

- §2 表把 Hop1 链焊成「现网」（三家一致；源码确认）
- 运行平面锚在「Pi 式薄核」而非已裁 RuntimeAdapter + OpenAI Agents SDK
- `/reload` 被写得比 `registerTool` / `ctx.reload()` / `reload_runtime` 干净
- 漏 OpenClaw 模板 exec 洞、漏 `ToolPolicy` 降级——这是提案对 **现网风险** 的漏项，主要吃可行性，正确性已因「现网/方向不分」扣过，不再二次降档

不到 9：第 4 节漏项会改变实施身份。不是方向错。

### 企业可行性 6（维持；拒绝 Sol 的 7）

负向清单可执行（6 分里的全部分）。正向被这些挡住，改口 3.1–3.5 之后挡得更清楚，不是更松：

- Plan 030 `BLOCKED_ON_GATE` + G6 暂停
- 现网 OpenClaw + 模板层无审批 `exec`（改口 3.1）
- `ToolPolicy` 未知 → `GENERAL_TOOLS`，不是 RuntimeProfile fail-closed（改口 3.2）
- `EffectLedger` 非生产面；车商 saga 无 hop1 同构 ¬relied
- 进化平面无签名人、无单一目录主人、无热加载时钟
- 「Pi 薄核」与 G3 / 「循环外包」/ sunset ADR 打架

升到 7 需要（与 Fable 对齐，略严于 Sol）：先修模板 deny（至少加 `group:runtime` / `group:web`）、写路径不再混称、运行平面只叫 RuntimeAdapter、进化平面指定 grant 实现位置、并明文 strangler 完成前不准热加载。升到 8 需要生产 EffectLedger 与唯一写口。Sol 的 7 提前把禁令完备当成接法可落地。

---

## 给编排者的摘要

三家正确性都是 8，交叉后不改。可行性 Kimi / Fable 6、Sol 7——本稿维持 6，拒绝把「禁令能立刻执行」加成「两平面能开工」。共识：海报三张半该扔；写口是车商 saga 不是 hop1；030 仍 BLOCKED；Pi 可 `registerTool` 且无权限内核。反对 Sol：Hermes 不是现网第三条 SoR 写口；`dsh-llm-pi-ai` 是 LLM 适配器不是企业 loop。反对 Fable：OpenClaw 洞是今天最近风险，不能用来取消「不要现在立 Pi 环」；「启动时钉死」是纪律不是 Pi 实现。改口：补上模板 `profile:full` + `exec.ask:off`、`ToolPolicy` 降级、Pi RPC、现在/解冻后两套食谱、sidecar→生产目录攻击边。仍未决：线上 `openclaw.json`、G3 推翻权、confirm 日志能否冒充账本。
