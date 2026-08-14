# Pi / DSH → YunChou：三家交叉讨论

编排日期：2026-08-13。对象：提案 [`../pi-dsh-yunchou.zh.md`](../pi-dsh-yunchou.zh.md)（海报纠错与两平面接法）。权威树：dsh 本仓、Pi `/Users/zihan/Projects/pi`（评审时未 `git pull`）、YunChou `/Users/zihan/Projects/YunChouAI`。

独立评审：[`pi-dsh-yunchou-fable5.md`](pi-dsh-yunchou-fable5.md)（Claude Fable 5）、[`pi-dsh-yunchou-gpt56-sol.md`](pi-dsh-yunchou-gpt56-sol.md)（GPT 5.6 Sol）、[`pi-dsh-yunchou-kimi-k3.md`](pi-dsh-yunchou-kimi-k3.md)（Kimi K3）。交叉评审：[`cross-pi-dsh-yunchou-fable5.md`](cross-pi-dsh-yunchou-fable5.md)、[`cross-pi-dsh-yunchou-gpt56-sol.md`](cross-pi-dsh-yunchou-gpt56-sol.md)、[`cross-pi-dsh-yunchou-kimi-k3.md`](cross-pi-dsh-yunchou-kimi-k3.md)。

本文只记他们实际写下的分数与交叉后对齐的主张。不发明折中分。未提交。未把 dsh 写成论文案例。禁止双 harness 同进程。

---

## 1. 分数表：正确性 / 企业可行性

两套分数必须拆开。8 不是「可以按字面开工」；6 不是「方向错」。方向对、近端身份错、时态写早。

| 维度 | Fable 独立 | Fable 交叉后 | Sol 独立 | Sol 交叉后 | Kimi 独立 | Kimi 交叉后 |
| --- | --- | --- | --- | --- | --- | --- |
| **提案正确性** | 8 | **8** | 8 | **8** | 8 | **8** |
| **对企业可行性** | 6 | **6** | **7** | **6** | 6 | **6** |

独立三家正确性都是 **8**。交叉后无人改口：四张海报的主错误都能落到 Pi / dsh 源码；扣分仍在 §2 表把方向 / hop1 实验 / 车商 saga 焊成「现网」、`/reload` 写得比 Pi 源码干净、运行平面品牌化成 Pi。漏项（OpenClaw 模板洞、`skill-boundary`、sunset ADR）主要吃可行性，正确性已因「现网/方向不分」扣过，三家都不二次降到 7，也不升到 9。

可行性独立时 **Fable 6 / Sol 7 / Kimi 6**。交叉后 **Sol 7→6**，与另外两家对齐。Sol 原稿把「禁令立刻能当纪律用」抬到整轴；核对模板 exec 洞、Plan 030 仍 `BLOCKED_ON_GATE`、`EffectLedger` 非生产面之后，承认禁令不能把「下一季度可实施」抬到 7。Fable / Kimi 交叉后明确拒绝跟到 7：负向清单是 6 分里的全部分；升 7 需要 Plan 030 解冻 **或** 正文写明 strangler 完成前进化平面只停供、不准热加载，**且** 运行平面只叫 RuntimeAdapter、写路径不再混称。升 8 还要生产账本与唯一写口。低于 5 不成立：禁令本身降低爆炸半径。

编排者不发明 6.5。交叉后三家整数已经对齐。

---

## 2. 对齐的共识

下列条目交叉后三家同向，且都能落到同一段源码或已裁文书。只记他们实际同意的。

**海报纠错**

- 四张图是营销对比，不是架构事实。海报 1 把 boot 可换 Loader 行说成活进程里模型换脊柱——错。开发者 / 运维在 boot 换 `agent-loop` 行是真能力（`docs/architecture.md`：*every part is replaceable from configuration*）；模型在活会话换脊柱是假。对企业，连 boot 替换经营 loop 也不该进 `erp-service`。
- 海报 2 两边都夸大。Pi 不是「必须重启」：`/reload` 在命令表；`pi.registerTool()` 在 `session_start` 或命令里立刻对 LLM 可见，**不需要** `/reload`（`docs/extensions.md`）；`reload-runtime.ts` 给模型 `reload_runtime` 工具，排队跑 `ctx.reload()`。DSH 默认产品不是运行时自写插件：`cordis_define` 只记账、不 apply；`node:vm` 自承 *is not containment*；`dsh-tool-cordis` *Not in any shipped tree*；web / headless 的 `id: hmr` 为 `disabled: true`。论文生产案例是 Koishi；§1.2.2 / §8 是 future validation。
- Pi 比海报热、比企业盾薄。根 README：*Pi does not include a built-in permission system*。`docs/packages.md`：*Extensions execute arbitrary code*；skills 可教模型跑可执行文件。`/reload` 无签名、无 grant。企业该借「工具表由开发者拥有」的纪律，不该借 `/reload` / `registerTool` / `ctx.reload()`。钉死的是默认四工具 + 扩展作者克制，不是内核锁。
- 海报 3 整张作废：DSH 不是区块链 / 价值互联网，没有区块、共识、代币。
- 海报 4 方向对，脊柱被画没了；Pi 列「终身学习」与海报 2「悲伤静态」自相矛盾，提案原文没点——三家后补一致。底部「减法核心 + 加法生态」可留；加法不是 Cordis fiber 进 `erp-service`。
- HMR 要切三层：`dsh-base` 插入插件且 `root: ['.']`；web / headless 关掉同一行；CLI 留下的是 `root: []` 的配置监视。不要把模块 HMR 搬进 Frappe 事务。`/trust` 仍要重启；海报「全静态」错，提案若读成「Pi 几乎都能热」也不完整。

**两平面、两进程**

- 原则成立：企业运行平面一条治理 loop；进化只发生在产物平面；不要双 harness 同进程。禁止 `@deepseek-ai/dsh-*` npm 进 `erp-service`；禁止 CLI / ACP / `cordis_run` / `node:vm` 当 ERP brain。禁令必须写成「同进程 **且** 同租户单一工具目录」——现网已是 `erp-service` + OpenClaw 两进程，再开一份技能目录会先双加载。Pi `--mode rpc` 与 CLI/ACP 同家族，提案只点了后者。
- 必须拆「现在」与「030 解冻后」两套接法。提案只有一张终态图；Canvas 把 RuntimeAdapter 画成当前箱，与正文 BLOCKED 时态打架。解冻前：进化平面只停供 + 本仓草稿，写口仍是车商 saga，不准把 `/reload` 当热加载原语，也不要把 OpenClaw workspace 热挂当成过渡进化平面（sunset ADR：新功能不要建在 OpenClaw API 上）。解冻后：RuntimeAdapter 读 **同一份** 已签名目录，loop 换已拍 SDK，不换目录、不换过账。
- 进化平面四句问答（文件是什么 / 谁 grant / 写口唯一 / ¬relied 才真拆）是思想。仓库里没有生产签名目录、没有引用计数、没有 grant 实现位置。`skill-boundary.md` 必须进 grant 门：Skill 只做编排；审批 / 计价 / 库存规则不准进 prompt。签名解决供应链，不解决把 SoR 规则搬进 markdown。论文 ¬relied / L-Leave 不该成为实现词。
- capability seam 可借「三角色要齐」，不要借成 RuntimeAdapter / LedgerAdapter / 工具 Consumer 的包映射。

**不要叫 Pi 薄核**

- 提案标题「企业运行平面（Pi 式薄核）」会抢身份。ADR `2026-05-23-runtime-adapter-architecture.md`：治理接缝自己 build（`RuntimeAdapter`）；agent loop **拿 SDK**、藏在 adapter 后面。Plan 030 G3 ✅ OpenAI Agents SDK；状态仍是 **NOT_STARTED · BLOCKED_ON_GATE**；G6：user 已显式暂停。延期卡 `2026-07-21`：*agent 循环本身永远外包*；Pi 的循环被写成商品，近端 **不自建 agent runtime**。OpenClaw sunset ADR（2026-07-03）：OpenClaw 是临时遗留依赖，不是 north-star。现网大脑是 `ai_proxy.py` 强制 `AGENT_ID = "erp-assistant"`、`ChatRequest` 无 `model` 字段、payload `"model": f"openclaw:{AGENT_ID}"`。说「我们已经有 RuntimeAdapter」是超售。学 Pi 的 fail-closed **姿态**；不要学 Pi 的产品身份（`/model`、`/login`、`~/.pi`、任意 Extension、`registerTool`）。G3 在 Phase 2 前可推翻（ADR 原文），推翻后老师仍是 RuntimeAdapter 后面的一条 SDK loop，Pi 不会因此变成第三条合法候选。

**不要把 ActionDraft 写成现网**

- hop1 `ActionDraft` / `EffectLedger` 在 `experiments/hop1-ontology-runtime/`；该目录 README 第一句：*EXPERIMENTAL CODE — not a production surface*，内存、不碰客户站点。`erp-service` 生产代码里没有 `EffectLedger` 类。车商生产写路径是 `prepare_car_dealer_write_draft` → `POST /car-dealer/write-draft` → `/write-confirm`。`erp-service` 里 AI 员工挂的是 `SuggestedAction`，不是 hop1 引擎。`preview_only` 不得被 grant 变成 applicable 是 Hop1′ / Plan 045 纪律，不是车商 saga 的运行时不变量。`AGENTS.md` 把 Ontology 链写成产品方向 = 已裁方向 ≠ 现网时钟。提案 §2 表头「现网 / 已裁事实」混称。企业要的是收敛到一条写口，提案写成已经收敛。

**OpenClaw exec 洞**

- 提案 §5.4 五格（双 loop、双权限、HMR × 事务、卸载收不回、vm）都成立，而且是否决项。没说全的是 **今天已经在服役的运行面**：`openclaw-config/openclaw.json.template` 为 erp-assistant 设 `"profile": "full"`，deny **不含** `group:runtime` / `group:web`，`"exec": { "security": "full", "ask": "off" }`。延期卡 §8 标 Critical/P0。模板层这个洞比「将来有人把 dsh npm 进 erp-service」更近。运筹业务工具全只读挡不住 gateway 层无审批 `exec`；提案 4.1「开发者拥有工具白名单」若不把 OpenClaw `profile/deny/exec` 算进同一张表，白名单是假的。交叉后三家同意：先核 / 修模板（至少加 `group:runtime` / `group:web`），再谈受控进化。修 deny 与拒绝「现在立 Pi 环」是两件都要做的事，不是二选一。
- 现网是 **一条 OpenClaw loop + 一个 Python BFF 代理**（`ai_proxy` 不跑 turn/tool 环；`agents/base.py` 已把 LLM 调用移至 OpenClaw Skill 层），不是今天就在服役的双提案窗口。双 adapter 并存是 Plan 030 Phase 1–2 解冻窗口的风险。Kimi 独立稿「现网已经是双 loop」交叉后被 Fable / Sol 收成上述读法；「再立 Pi 环会变成第三条治理 loop」三家仍同意。
- `ToolPolicy` 未知意图降级为 `GENERAL_TOOLS`、静默截断 8 个，是 `agents/` 遗留选组面，不是 `ai_proxy` → OpenClaw 的聊天闸门。形状是 fail-open 反例；该改的近端闸门是模板。预算门现网默认 OFF（`llm_cost_guard_enabled=False`），提案「未声明 abort 不得接长链」是 Plan 031 目标，不是现网。

**dsh sidecar**

- dsh 只做可选内部 coding sidecar：改本仓、写技能草稿、跑检查。禁止当 ERP brain。真实攻击路径不是 npm 进 SoR，而是创始人用 sidecar 写出未签名 skill，被 `/reload` 或 OpenClaw workspace 同步进生产。运行平面不读模型刚写出的磁盘文件——提案写了纪律，没点名这条边。`@deepseek-ai/dsh-llm-pi-ai` 是 **pi-ai 多厂适配器**，不是把 coding-agent 焊进 ERP；「名字里有 pi 所以已经接上」是社会工程风险，不能与 OpenClaw gateway 混称成现网第三条 loop。

---

## 3. 仍未决

需要实机、约定或提案改稿。交叉评审不能用现有文件判死。不要把同向倾向写成已解决。

1. **线上渲染后的 `openclaw.json` 是否仍是模板那组 deny/exec。** 模板足够给仓库默认定罪。延期卡原文：*线上渲染配置需实机核，代码阅读不能下线上结论。* 实机已 deny `group:runtime`/`group:web` 且 `exec.security:"deny"`，则主张对 **生产实例** 减弱，对 **仓库模板** 仍在。本轮无实机核。
2. **erp-assistant 是否走到 `runExecProcess`。** 模板幸存工具含 `exec`。若网关或 workspace 另有一层把 exec 摘掉，P0 降为「模板与运行时不一致」。未跟网关进程。Kimi 对延期卡「`security:deny` 可能是 no-op」本轮未打开 OpenClaw 默认链源码，不签字。
3. **车商 workbench 是否仍有直写例外。** Fable 标出 2026-07-24 需求图：L09 写操作一律 saga，但库存库位 / 指导价 override、销售大全 inline 曾走 `db.set_value`。若例外仍在生产热路径，「车商写口已经是一条 saga」也过满。未逐条审计 2026-08 的 `set_value` 热路径。
4. **三本账何时收敛；confirm 日志能否冒充 EffectLedger。** 车商 saga、hop1 实验引擎、AI 员工 `SuggestedAction` → `/action/*`。¬relied 要问哪一本。类不在 `erp-service` 已坐实；语义上把 Frappe 审计 / confirm 记录定义为「已经有账本」是产品约定，源码判不死。
5. **签名 / PKI / 租户作用域的 owner。** 谁签、签哪个租户、过期怎么撤、erp-service 如何只读已签产物、与 OpenClaw workspace 如何隔离——仓库里没有这份实现。没有 owner 之前，可行性加不到 7。这不是源码争议。
6. **进行中 SSE turn 的工具表时钟。** 提案写「下一会话才进工具表」。OpenClaw 长会话 / 多副本 worker 中途技能变更时，拒 in-flight 还是允许旧 schema 跑完，现网没有统一时钟。
7. **Plan 030 解冻窗口是否允许双 adapter 并存。** ADR 设计就是 `OpenClawAdapter` 包住现状再切 `SDKAgentAdapter`。Fable 要求必须单写者切换。这是过渡策略争议，不是海报对错。
8. **G3 在 Phase 2 启动前会不会被推翻。** ADR 留口。未推翻之前 Pi 仍不是 loop 候选；推翻之后老师仍是 RuntimeAdapter 后面的 SDK loop。若真推翻，运行平面老师要重写，可行性另算。
9. **OpenAI Agents SDK 运行时挂工具，fail-closed 落在哪一层。** Sol 指出 SDK 同样能动态挂工具。`SDKAgentAdapter` 尚未实施，无法核对是否在 `propose_tool_call` 之前被 RuntimeProfile 截住。设计债，不是当前源码事实。
10. **Hermes job 会不会变成第三条写口。** Sol 坚持接法图漏画员工消息面、热技能若接到 Hermes job 会开写口。Fable / Kimi 交叉后反对把它写成 **现网已有** 的 SoR 写口：skill 锁死的写端点仍是 `write-draft` / `write-confirm`；Hermes 是提醒 / 待办投影；ADR 否决的 Nous Hermes Agent 与车商员工消息不是同一个 Hermes。假言风险成立；「今天已经第三条写口」未对齐。

---

## 4. 给用户直接读的总结

把两个 harness 的优点接到 YunChou，三家认为方向对，但不能按海报或「Pi 薄核」去接。企业要同一条写路径、改账有证据、批错能停。运行平面学 fail-closed：一条治理 loop、工具白名单、换厂不换过账；老师是 RuntimeAdapter 后已拍的 SDK，现网仍是 OpenClaw。再叫 Pi 会抢身份，也会带进无权限内核、会话内 registerTool、无签名 /reload。进化平面学「产物须签名、未 grant 不能跑、有人用就不能真拆」；落地接到现有车商 write-draft → write-confirm，不要把 hop1 实验账本当现网，也不要把 fiber 或 vm 放进 erp-service。dsh 只做内部 sidecar。海报第三张作废。禁令立刻可执行；正向两平面要等 Plan 030 解冻、先修 OpenClaw exec 洞。
