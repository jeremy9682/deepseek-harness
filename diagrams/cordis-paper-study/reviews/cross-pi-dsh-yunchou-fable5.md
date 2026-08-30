# 交叉评审：Pi / DSH → YunChou（Claude Fable 5）

日期：2026-08-13。对象：独立评审 `pi-dsh-yunchou-fable5.md`（本席）、`pi-dsh-yunchou-gpt56-sol.md`、`pi-dsh-yunchou-kimi-k3.md`。提案：`diagrams/cordis-paper-study/pi-dsh-yunchou.zh.md`。争议句回 YunChou / Pi / dsh 源码，不接受转述。未 commit。未 `git pull` Pi。未把 dsh 写成论文案例。

**修订后分数。** 提案正确性 **8 / 10**（不变）。对企业可行性 **6 / 10**（不跟 Sol 升到 7）。

---

## 共识

三份独立报告在下列条目上同向，且都能落到同一段源码或文书。

1. **海报纠错大体对。** 四张图是营销对比，不是架构事实。海报 1 把 boot 组合说成活进程换脊柱；海报 2 两边都夸大；海报 3 整张作废（无区块 / 共识 / 代币）；海报 4 方向对，但 Pi 列「终身学习」与海报 2「悲伤静态」自相矛盾。论文生产案例是 Koishi；§1.2.2 / §8 是 future validation。
2. **dsh 默认不是自演化。** `cordis_define` 原文：*does not request approval, execute apply, or change currentPackageId*（`packages/extensions/tool-cordis/src/index.ts` 156–158）。`sandbox.ts` 自承 *is not containment*。失败走 `await fiber.dispose()`（`cordis-host-runner/src/lifecycle.ts` 31–32）。`docs/tool-catalog.md`：`dsh-tool-cordis` *Not in any shipped tree (a deliberate opt-in)*。web-app / headless 的 `id: hmr` 均为 `disabled: true`。
3. **Pi 比海报热、比企业盾薄。** `/reload` 在命令表（coding-agent README L196）。`pi.registerTool()` 在 `session_start` 或命令里立刻对 LLM 可见，**不需要** `/reload`（`docs/extensions.md`）。`reload-runtime.ts` 给模型 `reload_runtime` 工具，排队跑 `ctx.reload()`。根 README：*Pi does not include a built-in permission system*。`docs/packages.md`：*Extensions execute arbitrary code*。
4. **两进程、两平面、禁止双 harness 同进程。** 禁止 `@deepseek-ai/dsh-*` npm 进 `erp-service`；禁止 CLI / ACP / `cordis_run` 当 ERP brain；`node:vm` 进 SoR 是否决项。dsh 只做可选 sidecar。
5. **运行平面老师写错了。** 提案标题「Pi 式薄核」会抢身份。ADR `2026-05-23-runtime-adapter-architecture.md`：治理接缝自己 build（`RuntimeAdapter`）；agent loop **拿 SDK**。Plan 030 G3 ✅ **OpenAI Agents SDK**；状态仍是 **NOT_STARTED · BLOCKED_ON_GATE**；G6：user 已显式暂停。现网大脑是 `ai_proxy.py` 强制 `AGENT_ID = "erp-assistant"`、`ChatRequest` 无 `model` 字段、payload `"model": f"openclaw:{AGENT_ID}"`（约 L46、L123–126、L287–289）。
6. **过账链焊成「现网」过满。** hop1 `EffectLedger` / `ActionDraft` 在 `experiments/hop1-ontology-runtime/`；该目录 README 第一句：*EXPERIMENTAL CODE — not a production surface*，内存、不碰客户站点。`erp-service` 生产代码里 **没有** `EffectLedger` 类。车商生产写路径是 `prepare_car_dealer_write_draft` → `POST /car-dealer/write-draft` → `/write-confirm`（`YunChouAI-carDealer` + skill `car-dealer-erp-core`）。`AGENTS.md` 把 ActionDraft 链写成产品方向，这是已裁方向，不是车商 SoR 时钟。
7. **capability seam 硬对齐 RuntimeAdapter / LedgerAdapter / 工具 Consumer 过满。** 可借「三角色要齐」，不要借成包映射。
8. **进化平面纪律对，落地物没有主人。** 四句问答（文件是什么 / 谁 grant / 写口唯一 / ¬relied 才真拆）是思想。仓库里没有生产签名目录、没有引用计数、没有 grant 实现位置。`skill-boundary.md` 铁律：Skill 只做编排；审批 / 计价 / 库存规则不准进 prompt。
9. **分数必须拆开。** 8 不是「可以按字面开工」；6/7 不是「方向错」。方向对、近端身份错、时态写早。

---

## 我反对他们的点

每条先引对方主张，再引源码。

### 1. Sol 把企业可行性打到 7 —— 禁令可执行不等于接法可落地

Sol §5：禁令「可立刻当纪律用」→ 可行性 **7**；完整两平面要等 030。

禁令（不 npm、不双 harness 同进程、不 vm、不 CLI/ACP 当 brain、不开放 `ChatRequest.model`）在交叉前就是 YunChou 已裁纪律，不是本提案新交付的可执行面。提案正向接法仍被四件事挡住，源码未变：

- Plan 030 仍 `NOT_STARTED · BLOCKED_ON_GATE`，G6 user 已显式暂停。
- 现网大脑仍是 OpenClaw，不是 RuntimeAdapter。
- `EffectLedger` 类不在 `erp-service/`。
- 进化平面无签名人、无时钟、无唯一目录主人。

Kimi 的口径更准：负向清单是 6 分里的全部分；给到 7 需要 030 解冻，**或**写明「strangler 完成前进化平面只允许停供、不允许热加载」。Sol 把「已经能当纪律用的禁令」算进可行性，会把提案读成「下一季度可实施」。不跟到 7。

### 2. Kimi「现网已经是双 loop / 双提案窗口」—— 过满

Kimi §3 表：「`ai_proxy` 在 erp-service；工具环在进程外 OpenClaw gateway。……不引入 dsh 也已经双提案窗口。」

`erp-service/agents/base.py` 文件头原文：*LLM 调用已移至 OpenClaw Skill 层，本模块仅保留：通过 httpx 调用 erp-service API 工具收集数据 / 基于规则的降级分析。* `run()` 的 structured_output 是 `{"mode": "tools_only", ...}`。`ai_proxy.py` 是 BFF：钉死 agent id、剥 system、转发 `openclaw:erp-assistant`。它不跑第二套 LLM turn / 工具调度。

现网是 **一条 OpenClaw loop + 一个 Python 代理**，不是两条互相提案的 agent loop。双提案窗口要等 Plan 030 Phase 1–2 同时挂 `OpenClawAdapter` 与 `SDKAgentAdapter`——那是解冻窗口的风险，本席原稿写过，不是今天的拓扑。

「再学 Pi 薄核会变成第三条环」这句我仍同意：前提是有人把 `@earendil-works/pi-agent-core` 立成第三条 loop。那是提案标题的风险，不是「现网已经双 loop」。

### 3. Sol「Hermes job 是第三条写口」—— 把通知面说成 SoR 写口

Sol §3.2：`car-dealer-erp-core` 已是 erp-service / ERPNext / OpenClaw / Hermes 分面；进化平面若把热加载技能接到 Hermes job，会开第三条写口。

skill 原文把 Hermes 写成「库存车提醒默认走 Hermes 员工消息和工作台待办」；`pipeline/run` 的 `data.runtime` 含 `hermes_jobs`，与 `erpnext_drafts` / `openclaw_jobs` 并列。写动作表仍是 `write-draft` / `write-confirm` 上的 `sold_handoff` / `sales_ledger` 等。ADR §9.3 否决的是 **Nous Research Hermes Agent**（整体 runtime），与车商 skill 里的员工消息面不是同一个 Hermes。

接法图漏画员工消息面——同意，该补。把它升级成「第三条 SoR 写口」不成立，除非指出 Hermes job 能绕过 `/write-confirm` 落 DocType。目前没有这条路径。

### 4. Sol 把 `@deepseek-ai/dsh-llm-pi-ai` 写成「已经接上、再 compose 一层」—— 跳层

Sol §3.2：dsh 已有 pi-ai 提供方适配器；有人会觉得已经接上了，再 compose 一层成本低。

包存在，README 第一句：*Generic multi-provider adapter for the harness LLM seam backed by `@earendil-works/pi-ai`。* 它解析 `GenerateOptions.provider` / `model`，是 **模型目录适配器**，不是把 `pi-coding-agent` 的 `Agent` + `registerTool` + `/reload` 嵌进 `erp-service`。诱惑路径成立（「名字里有 pi」）；机制等同「已经 compose 了 coding-agent」不成立。企业禁的是 npm 整棵 `@deepseek-ai/dsh-*` 与 CLI/ACP 当 brain，不是「dsh 仓里有一个 pi-ai 适配器所以接法已经半落地」。

### 5. 两人共同写轻了现网第一风险：OpenClaw 模板 exec 洞

本席原稿主张 3：现网最大 agent 运行风险是模板 `profile:"full"` + 漏 deny `group:runtime` / `group:web` + `exec.ask:"off"`，不是双 harness 同进程。Sol 的漏项表写了「OpenClaw 已经是进程外 harness」和双目录，没点名这条。Kimi 写了现网双环和预算 fail-open，也没点名这条。

一手复核未改：

- `openclaw-config/openclaw.json.template` L30：`"profile": "full"`；deny 含 `group:fs` 等，**不含** `group:runtime` / `group:web`；L47–49：`"exec": { "security": "full", "ask": "off" }`。
- 延期卡 `2026-07-21-deferred-pattern-agent-harness-borrowing.md` §8：`CORE_TOOL_PROFILES.full = {}`，pipeline 跳过过滤；幸存工具 = `exec, process, web_search, web_fetch, agents_list`；`exec:{security:"full", ask:"off"}` = 无 allowlist、永不审批。定级 Critical/P0。原文：*线上渲染配置需实机核，代码阅读不能下线上结论。*

提案 §5.4 五格全是「将来有人把 dsh 拼进 SoR」。模板层这个洞比那五格更近。交叉后这条不撤。Sol / Kimi 把它降成「OpenClaw 是过渡 / 已经两进程」，会让编排者先画两平面、后修 exec。

---

## 改口

源码核对后，采纳下列补刀。不改两轴分数，改本席原稿的遗漏与过严读法。

### 1. HMR 要切三层，不能只写「web/headless 关了」

Sol（以及本席先前 dsh↔论文交叉）更准：

- `dsh-base` **插入** `@deepseek-ai/cordis-plugin-hmr`，`root: ['.']`（`packages/bundle/base/cordis.patch.yml` 19–22）。
- web-app / headless：**关掉**同一行。
- CLI `apps/cli/src/profile-boot.ts` 279–283：`ctx.get('hmr') === undefined` 时补 `config: { root: [] }` 的监视实例，盯用户 patch，不监视模块根。

原稿只写产品树关掉模块 HMR。改口：base 行是活的插入；随产品发布的 web/headless 关掉模块热替换；CLI 留下的是配置监视。对企业仍是「不要把模块 HMR 搬进 Frappe 事务」，不是「dsh 没有 HMR 插件」。

### 2. 「DSH 不能换 loop」若读成 boot 也不能换 —— 过严

Sol §2.1、Kimi §2.1：`docs/architecture.md` 原文 *every part is replaceable from configuration*。ops 在 boot 换掉 `agent-loop` 行是真能力。

原稿已写「学的是开发者钉死 loop，不是活进程里模型换脊柱」，但前半句若被读成「DSH 完全不能换 loop」会过严。改口：开发者 / 运维在 boot 换行 = 真；模型在活会话换 `dsh-agent-loop` = 假。对企业，连 **boot 时可换经营 loop** 也不该进 `erp-service`——Kimi 这句补刀采纳。

### 3. 禁止双 harness 必须写成「同进程 *且* 同租户单一工具目录」

Sol 主张 4、Kimi「三套技能重力」。原稿写了 sidecar 写出未签名 skill 被 `/reload` 或 OpenClaw workspace 同步进生产，但禁令只落在「同进程」。

现网已是 `erp-service` + OpenClaw 两进程。`openclaw.json.template` 给 erp-assistant 单独 `workspace` / `agentDir`。再加「进化平面」而不指定唯一已签名目录，会先出现 OpenClaw skills 与尚未落地的 RuntimeAdapter 白名单各加载一次。改口：禁止双 harness = 同进程 *且* 同租户单一工具目录。过渡期双源是代价，不是默认。

### 4. 应点名 OpenClaw sunset ADR，而不是只写「现网是 OpenClaw」

Kimi 读了 `docs/strategy/2026-07-03-openclaw-sunset-adr.md`。Status：Accepted direction。Decision：OpenClaw is a temporary legacy dependency, not a north-star runtime。新功能不要建在 OpenClaw API 上；adapter 只做删除预备。

这加强「不要把运行平面建成 Pi 薄核 / 不要在 OpenClaw 上长进化平面热加载」。原稿只写 Plan 030 BLOCKED + 现网是 OpenClaw，没把 sunset 政策钉上。改口：现网继续 strangler；进化平面的正向落地等 RuntimeAdapter，不在 gateway 上加 `/reload`。

### 5. 预算门现网 fail-open，fail-closed 是 Plan 031 目标

Kimi §3 表。`ai_proxy.py` L206–207、L278–283：成本护栏默认 OFF（`settings.llm_cost_guard_enabled=False`）→ preflight 立即放行；用量电表注释 fail-open。Plan 030 正文把 Plan 031（ProviderCostPolicy / TenantUsageMeter / BudgetGuard）写成 030 Phase 0 之后才启动。

提案 4.1「未声明 abort 不得接长链」是目标，不是现网。采纳。这与 ToolPolicy 未知意图降级为 `GENERAL_TOOLS`、`deduped[:MAX_TOOLS_PER_GROUP]` 静默截断（`erp-service/agents/tool_policy.py` L25、L51、L73）同型：现网选择器 fail-open，RuntimeProfile 未声明 = false 仍是 030 解冻后的契约。

补一句精度：`ToolPolicy` 走的是 `agents/` 工具收集路径，不是 `ai_proxy` 的 OpenClaw 工具表。现网写路径工具洞在 gateway 模板，不在这个 Python 类。原稿把 ToolPolicy 当「现网 RuntimeProfile 反例」形状对、挂载点要写清。

### 6. `preview_only` 不得被 grant 变成 applicable —— 是 Hop1′ / Plan 045，不是车商 saga

Kimi §4.1。`docs/strategy/2026-08-03-business-commit-product-strategy-amendment.md`、Plan 045、ADR v3 Amendment-01：grant 不得把 `preview_only` 变成 applicable；Frappe 平面 artifact 按构造不进 apply-set。车商 `/write-confirm` 没有同构字段。

原稿说三条写路径焊成一条，没把 `preview_only` 从车商时钟上拆下来。改口：企业要的是收敛到一条写口；`preview_only` 纪律属于 Hop1′ 实验引擎，不能当成 `/write-confirm` 的运行时不变量。

### 7. Pi `/trust` 仍要重启；`/reload` 不是「几乎都能热」

Kimi §2.2。coding-agent README L188：`/trust` *restart required*；L306：*the current session is not reloaded, so restart pi for changes to take effect*。

原稿用 `/reload` + `registerTool` 反驳海报「必须重启」，没写这个反例。改口：海报「全静态」仍错；提案若读成「Pi 几乎都能热」也不完整。企业更不该抄：能热的那部分（`registerTool` / `ctx.reload()` / 模型可触发的 `reload_runtime`）恰是不该借的。

### 8. 提案只画终态，应拆「现在」与「030 解冻后」两套接法

Sol §4.9。解冻前：进化产物只能进 OpenClaw / 本仓技能目录，写口仍是车商 saga；只允许停供，不允许热加载。解冻后：RuntimeAdapter 读 *同一份* 已签名目录，loop 换 SDK 不换目录、不换过账。

原稿写了「先修现网 exec 洞和写路径单一漏斗，再谈受控进化」，没画成两张可执行图。采纳。Canvas 把 RuntimeAdapter 画成当前箱（Sol §4.8）是同一时态错误的可视化面。

### 9. 同家族缺口：Pi `--mode rpc`、签名 markdown 仍能教模型跑可执行文件、多副本 reload 时钟

- Sol：Pi 有 `--mode rpc`（`packages/coding-agent/docs/rpc.md`、README L543）。与「禁止 CLI/ACP 当 ERP brain」同家族。原稿只点了 CLI/ACP。补。
- Kimi + `docs/packages.md`：*skills can instruct the model to perform any action including running executables*。签名解决供应链，不解决 prompt 里的业务规则外泄。与 `skill-boundary.md` 合取：进化平面四句验收必须加上「审批 / 计价 / 库存不得进 skill 文本」。
- Kimi：YunChou 是 FastAPI worker × Frappe × OpenClaw gateway。签名目录变更是分布式 cache invalidation：谁 reload、进行中 turn 用旧表还是新表、多副本何时一致。提案「下一会话才进工具表」没有这口钟。采纳。

### 10. G3「Phase 2 前可推翻」是 ADR 原文，不构成改挂 Pi

Sol 可反驳主张 1：ADR 仍写 user 可在 Phase 2 前推翻 G3。

`2026-05-23-runtime-adapter-architecture.md` L322：*user 在 Plan 030 立项启动 Phase 2 之前可正式确认或推翻。* 文本成立。推翻后仍是「Python 侧 SDK 商品，藏在 RuntimeAdapter 后面」——否决 Claude Agent SDK 的理由之一正是它经 CLI 子进程跑 loop，与现网 `openclaw` CLI 同类 anti-pattern（ADR §9.1）。Pi 的 `Agent` + `streamFunction` 是 TypeScript coding-agent 环，默认工具 `read`/`write`/`edit`/`bash`，不会因为 G3 可推翻就变成第三条合法候选。本席主张 1 不撤；只承认「已拍」在 Phase 2 前不是不可逆签字。

---

## 仍未决

需要实机、约定或提案改稿，三席现在打不成。

1. **线上 `openclaw.json` 是否已比模板收紧。** 延期卡自己写：*线上渲染配置需实机核*。模板足够定罪「仓库默认危险」；不能用模板给生产实例定罪，也不能用「也许线上已经 deny」给模板开脱。有人拿出已 deny `group:runtime`/`group:web` 且 `exec.security:"deny"` 的实机文件，本席主张 3 对**生产实例**减弱，对**仓库模板**仍在。
2. **erp-assistant 是否走到 `runExecProcess`。** 模板幸存工具含 `exec`。若网关或 workspace 另有一层把 exec 摘掉，P0 降为「模板与运行时不一致」。未在本交叉里跟网关进程。
3. **车商 workbench 是否仍有直写例外。** `YunChouAI-carDealer/docs/customer-confirmation/2026-07-24/cardealer-code-x-requirements-map-2026-07-24.md` L221：L09 写操作一律 saga，但「库存库位/指导价 override、销售大全 inline 走 `db.set_value`」。若这些例外仍在生产热路径，则「车商写口已经是一条 saga」也过满——比 ActionDraft 焊现网轻一档，但会挡住「唯一写漏斗已经落地」。未逐条审计 2026-08 的 `set_value` 热路径。
4. **OpenAI Agents SDK 运行时挂工具，fail-closed 落在哪一层。** Sol 写 SDK 同样能动态挂工具。ADR 的 `SDKAgentAdapter` 尚未实施，无法核对 `Runner.run` 是否在 `propose_tool_call` 之前被 RuntimeProfile 截住。解冻后的契约必须写在执行点，不能指望 SDK 姿态。这是设计债，不是当前源码事实。
5. **进化平面的签名人 / PKI / 租户作用域。** 三席都说没有 owner。在指定「谁签、签哪个租户、过期怎么撤、erp-service 如何只读已签产物」之前，可行性加不到 7。这不是源码争议，是提案未写的实施位。

---

## 修订后的分数

| 轴 | 原（本席独立） | Sol | Kimi | 修订 | 说明 |
| --- | --- | --- | --- | --- | --- |
| **提案正确性** | 8 | 8 | 8 | **8 / 10** | 海报四张的源码纠错三席一致，交叉后没有被打穿。扣分仍在：§2 表把方向 / hop1 实验 / 车商 saga 焊成「现网」；`/reload` 写得比 Pi 源码干净；运行平面品牌化成 Pi。HMR 分层、`preview_only` 归属、`/trust` 重启是精度补刀，不够把 8 降到 7。 |
| **对企业可行性** | 6 | **7** | 6 | **6 / 10** | 不跟 Sol。禁令可执行，正向接法被 G6、实验账本、模板 exec 洞、无签名 owner、无单一目录挡住。升 7 的门槛采纳 Kimi：Plan 030 解冻，**或**正文写明 strangler 完成前进化平面只停供、不热加载，**且**运行平面只叫 RuntimeAdapter + 已拍 SDK。升 8 还要生产 EffectLedger 与唯一写口。低于 5 不成立：禁令本身降低爆炸半径。 |

**不要把 8 读成可以按字面开工，也不要把 6 读成方向错。** 交叉后仍成立。Sol 的 7 把「已有纪律」算进提案可行性；本席与 Kimi 把可行性钉在「按 §5 正向图能否开工」。

给编排者：海报第三张整张作废。接法只保留负向。正向改口为——RuntimeAdapter（IP，仍 BLOCKED）后面藏已拍的 OpenAI Agents SDK；现网继续 OpenClaw strangler，先修模板 `group:runtime` / `group:web` / `exec`；进化平面是租户作用域的签名目录 + grant，接到 *现有* 车商 `write-draft` → `write-confirm`，不要假装 hop1 `EffectLedger` 已在；dsh 仅内部 coding sidecar。在 030 解冻、写口收敛、exec 洞闭合之前，不要实施热加载，也不要新开 Pi 环。
