# Pi / DSH / YunChou 接法：Fable 5 独立评审

日期：2026-08-13。评审人：Claude Fable 5。对象：`diagrams/cordis-paper-study/pi-dsh-yunchou.zh.md`。未 commit。未读其他模型对本提案的评审。未把 dsh 写成论文点名案例。Koishi 才是论文 §5.3 生产案例；§1.2.2 / §8 仍是未来验证。

---

## 1. 阅读覆盖

一手读过、本评审据此下判断：

- 提案全文 `diagrams/cordis-paper-study/pi-dsh-yunchou.zh.md`；Canvas `pi-dsh-yunchou.canvas.tsx` 只作提案可视化，不另当权威。
- 四张海报：`image-01eb1a76-…`（控制权）、`image-c1f036ee-…`（进化路径）、`image-6ea47ce7-…`（前景/区块）、`image-59710d36-…`（哲学对垒）。
- Pi（未 `git pull`）：根 `README.md`（无内建权限）、`packages/coding-agent/README.md`（Philosophy、`/reload`、默认四工具、`/login`）、`packages/agent/src/agent.ts`（`Agent.streamFunction`）、`examples/extensions/dynamic-tools.ts`、`reload-runtime.ts`、`docs/packages.md`（Extensions execute arbitrary code）。
- DSH：`docs/architecture.md`、`packages/core/agent-loop/README.md`、`packages/extensions/tool-cordis/src/index.ts` + `prompt.ts`、`cordis-host-runner/src/sandbox.ts` + `lifecycle.ts`、`packages/bundle/{web-app,headless}/cordis.patch.yml`、`docs/tool-catalog.md`、`reviews/dsh-vs-paper-discussion.md`（只取已对齐的源码事实，不当成本次分数来源）。
- YunChou：`AGENTS.md`、`erp-service/routers/ai_proxy.py`、`erp-service/agents/tool_policy.py`、`openclaw-config/openclaw.json.template`、`docs/plans/active/030-runtime-adapter-implementation.md`、`docs/strategy/2026-05-23-runtime-adapter-architecture.md`、`docs/strategy/2026-07-21-deferred-pattern-agent-harness-borrowing.md`、`docs/strategy/2026-08-04-deferred-pattern-qm-borrowing.md`、`docs/principles/skill-boundary.md`、`experiments/hop1-ontology-runtime/`（`EffectLedger` 所在处）。
- 车商：skills `car-dealer-ai-erp-context`、`car-dealer-erp-core`；`YunChouAI-carDealer` 的 `/car-dealer/write-draft` → `/write-confirm`。

未用：`/tmp/dsh-harness-multimodel-compare.md`；未对 Pi / YunChou 做 `git pull`。

---

## 2. 海报纠错：同意 / 反对提案的哪些条

海报是营销对比，不是架构事实。提案 §1 的大方向我对：四张图都在把「开发者钉死工具表」画成企业盾，把「boot 时可换插件行」画成活进程自进化。下面按条对齐源码，标出我同意、部分同意、反对的点。

### 2.1 海报 1「控制权之争」——同意提案的纠错，补一条更硬的

**同意。** 「DSH 运行时掌控、Agent Loop 可替换」把 *boot 组合* 说成 *活进程里模型换脊柱*。源码相反：

- `docs/architecture.md`：session / system-prompt / tools / agent / agent-loop 都是 Loader 行；新行为挂扩展点，改 loop 必须改该文档。
- `packages/core/agent-loop/README.md`：*This is the only package in the harness that contains concrete loop logic.*
- `cordis_define` 原文：*Define only validates parameters and syntax and records source: it does not request approval, execute apply, or change currentPackageId.*（`tool-cordis/src/index.ts` 156–158）
- 撞名时 `lifecycle.ts` 36–40 教的是 `cordis_stop` **先前的动态包**，不是卸 `agent-loop` / Loader。
- `docs/tool-catalog.md`：`dsh-tool-cordis` *Not in any shipped tree (a deliberate opt-in)*。
- web-app / headless 的 `cordis.patch.yml` 均 `- id: hmr` / `disabled: true`。

Pi 侧控制权在开发者：`Agent` 构造函数吃调用方给的 `streamFunction`（`packages/agent/src/agent.ts` 178、213）；coding-agent 默认四工具 `read` / `write` / `edit` / `bash`。

**部分反对提案的语气。** 「学的是 Pi 的开发者钉死 loop」容易读成「把 Pi 的 loop 搬进 ERP」。Pi 钉死的是 *coding-agent 工具表*，不是 *propose → grant → 落账*。企业确定性来自 `ai_proxy.py` 的 `AGENT_ID = "erp-assistant"` 与 `ChatRequest` 无 `model` 字段（123–126、287–291 行），不是来自 `@earendil-works/pi-agent-core`。

### 2.2 海报 2「静态扩展 vs 动态自进化」——同意两边都夸大；提案对 Pi 仍偏软

**同意 DSH 侧。** 默认产品不是运行时自写插件。`sandbox.ts` 6–7 自承 vm *is not containment*；`prompt.ts` 8：*it is not a security boundary for malicious code*。失败走 `await fiber.dispose()`（`lifecycle.ts` 31–32）。论文 §1.2.2 原文是 *future harness may generate and deploy modifications*；生产案例是 Koishi，不是 dsh。先前交叉：`dsh ↔ §1.2.2` 切片 3。

**同意 Pi 不是「必须重启」。** `/reload` 在命令表里（coding-agent README 196 行）；`dynamic-tools.ts` 在 `session_start` 和命令里 `pi.registerTool()`。

**反对提案把 `/reload` 写成企业该借的热加载原语。** 同一份 Pi 文档更硬：

- `docs/packages.md` / README Security：*Extensions execute arbitrary code*；packages *run with full system access*。
- `docs/extensions.md`：`pi.registerTool()` 在 `session_start` 或命令处理里立刻对 LLM 可见，**不需要** `/reload`。
- 示例 `reload-runtime.ts` 甚至给模型一个 `reload_runtime` 工具，排队去跑 `ctx.reload()`。

所以海报把 Pi 画成「悲伤静态」是错的；提案纠正了「必须重启」，但没把纠正推到底：Pi 的运行时扩展面 **比海报说的更宽、对企业更危险**，不是「有 `/reload` 所以半截可用」。企业该借的是「启动时钉死工具表」，不是 `/reload`，更不是 `registerTool`。

**同意「Pi 不是企业权限内核」。** 根 README 原文：*Pi does not include a built-in permission system for restricting filesystem, process, network, or credential access. By default, it runs with the permissions of the user and process that launched it.* 海报盾牌是 YunChou 的 SoR 权限，不是 Pi 送的。

### 2.3 海报 3「区块 / 价值互联网」——整张同意作废

**同意。** DSH 是 vendored Cordis 上的插件宿主 + turn/step 驱动 + capability seam。没有区块、共识、代币。把「插件可装可卸」说成「区块自我进化」是用错词。风险栏是投资话术。

不把 dsh 当成论文的命名案例，也不把 Cordis 论文当成价值互联网协议。

### 2.4 海报 4「减法克制 vs 加法拆碎」——同意方向，反对「Pi 薄核已经闭环治理」

**同意哲学方向。** Pi Philosophy 节明确不做内建 MCP / sub-agent / permission popup / plan mode / todo。DSH 把产品能力做成插件，但有脊柱：turn/step、session log（模型可见 ⟺ 已记录）、waterfall 必须 `next()`。拆的是能力包，不是经营过账。

**反对海报自己打自己。** 海报 4 的 Pi 列写了「终身学习、持续进化」，海报 2 把同一产品画成静态人工插件。提案没点这处自相矛盾。

**部分同意底部口号。** 「减法核心 + 加法生态」适合 YunChou。加法生态 **不是** Cordis fiber 进 `erp-service`。提案落到 `ActionDraft` → grant → `EffectLedger` 的 **名词** 对；把这条链写成「现网 / 已裁事实」过满，见 §4。

---

## 3. 对「Pi 薄核 + 受控进化平面」接法的评价

原则句我对：**两进程、两平面，不要双 harness 同进程。** 禁止把 `@deepseek-ai/dsh-*` npm 进 `erp-service`；禁止 CLI / ACP / `cordis_run` 当 ERP brain；`RuntimeAdapter` 是 YunChou IP；Plan 030 仍 `NOT_STARTED · BLOCKED_ON_GATE`（G6：user 已显式暂停）。这些约束与现仓已裁方向同向，企业应当遵守。

对企业是否合适，拆成三层：

### 3.1 姿态合适，身份不合适

「运行平面学薄核、进化平面学可撤销产物」作为 **纪律** 对企业合适：一条治理 loop、写路径白名单、未声明 = false、新能力先当版本化文件、未 grant 不能进下一会话工具表、热加载不得另开写口、禁止 `node:vm` / 模型生成 JS/Python 进 SoR。

把运行平面 **命名/锚** 成「Pi 式薄核」对企业不合适。YunChou 已经裁过另一套身份：

- ADR `2026-05-23-runtime-adapter-architecture.md`：治理接缝自己 build（`RuntimeAdapter`）；agent loop **拿 SDK**；G3 已拍 **OpenAI Agents SDK**。
- 延期卡 `2026-07-21-deferred-pattern-agent-harness-borrowing.md` §1：*agent 循环本身永远外包*；近端 **不自建 agent runtime**。Pi 的循环被该卡明确写成「商品」（约 791 行），要抄的是工具面边界和交付壳，不是再立一个「Pi 薄核」产品面。
- Pi coding-agent README 自己把 [openclaw/openclaw](https://github.com/openclaw/openclaw) 标成 SDK 嵌入范例。现网大脑正是进程外 OpenClaw gateway（`ai_proxy.py` 强制 `openclaw:erp-assistant`）。再把运行平面叫 Pi，等于给 **已经在过渡的那层** 再贴一个同源品牌。

正确读法：学 Pi 的 *fail-closed 姿态*（未声明当没有、工具表由开发者拥有、换模型不换治理入口）。不要学 Pi 的 *产品身份*（`/model`、`/login`、`~/.pi`、任意 Extension、`registerTool`）。Plan 030 解冻后，loop 商品是已拍的 OpenAI Agents SDK，藏在 `RuntimeAdapter` 后面，不当产品名。

### 3.2 进化平面的目标形态对企业合适，机制来源说重了

「自进化只发生在产物平面，且必须能回答四句」（是什么文件 / 谁 grant / 写入是否仍走唯一漏斗 / ¬relied 才能真删）——这四句是企业该要的。禁止进程内热写任意插件、禁止论文 §1.2.2 那种边服务边改 component，也对。

机制不要从 Cordis fiber 直译。`ctx.effect` 的 inverse 撤的是 **进程内登记**；`fiber.dispose` 撤不掉已确认的销售/库存行。YunChou 自己已经有更贴业务的句子：聊天 / AI context 可扔，经营证据不能压。把 L-Leave / L-Unload 再映射一层，会在 Ontology 名词、Frappe 事务、车商 saga 之外引入第三套词，评审和实现都会漂。

`skill-boundary.md` 已有铁律：Skill 只做编排，不做决策；审批 / 计价 / 库存规则不准进 prompt。进化平面若以「Skill markdown 进目录」落地，必须把这条铁律写进 grant 门，否则「版本化技能」会把业务规则搬进模型可见文本。提案没写。

### 3.3 运行风险：同进程碰撞说全了，现网风险没说全

提案 §5.4 五条同进程事故（双 loop、双权限、HMR × Frappe 事务、卸载收不回、vm 进 SoR）我同意，而且应当视为否决项，不是权衡项。不要双 harness 同进程。不要把 dsh session log 当 EffectLedger。

没说全的是 **今天已经在服役的运行面**：

1. **OpenClaw 工具洞（模板层闭合）。** `openclaw-config/openclaw.json.template`：`profile: "full"` + deny 未含 `group:runtime` / `group:web`，且 `exec.security: "full"`、`ask: "off"`。延期卡 §8 已把这条标成 Critical/P0（线上渲染配置需实机核；模板本身足够定罪）。这比「将来有人把 dsh npm 进 erp-service」更近。提案风险表写的是未来拼装事故。
2. **Plan 030 解冻窗口本身就是双 runtime。** ADR 落地是 `OpenClawAdapter`（包住现状）再切 `SDKAgentAdapter`。在 Phase 1–2，产品里会同时存在 OpenClaw loop 与 SDK loop——即便不在同一 OS 进程。提案只禁「dsh + Pi 同进程」，没把「OpenClaw 过渡 + 新 SDK」写成必须单写者切换。
3. **`ToolPolicy` 不是 fail-closed RuntimeProfile。** `erp-service/agents/tool_policy.py`：未知意图降级为 `GENERAL_TOOLS`；`deduped[:MAX_TOOLS_PER_GROUP]`（8）静默截断。提案 4.1 把「RuntimeProfile 未声明 = false」写成可借落地，现网实现是反的。
4. **进化平面没有时钟和签名人。** 「评审 + 签名 + grant 后下一会话才进工具表」没有指定谁签、签什么、目录在哪、erp-service 如何只读已签产物、与 OpenClaw workspace / Skill 文件如何隔离。没有这些，进化平面只是愿望。
5. **dsh sidecar 的真实攻击路径** 不是 npm 进 SoR，而是创始人用 sidecar 写出未签名 skill，被 `/reload` 或 OpenClaw workspace 同步进生产。提案写了「运行平面不读模型刚写出的磁盘文件」，但没点名这条路径。

对企业：接法作为 **禁令清单** 合适；作为 **下一季度实施方案** 不合适——Plan 030 仍 BLOCKED，运行平面仍是 OpenClaw，进化平面还没有 grant 实现。先修现网 exec 洞和写路径单一漏斗，再谈「受控进化」。

---

## 4. 提案漏掉或说错的点

1. **G3 与「循环外包」已裁，提案未对齐。** 运行平面不该再叫 Pi 薄核。qm 借鉴卡负向条款：不搬 `HarnessTurnInput`；adapter profile 现在不实现，等 Plan 030 解冻；本卡不构成解冻理由。提案的接法若被读成「现在开始按 Pi 立 RuntimeAdapter」，直接撞 G6。
2. **把三条写路径焊成一条「现网事实」。** 车商生产写路径是 `/car-dealer/write-draft` → `/write-confirm`（saga，skill `car-dealer-erp-core`）。Ontology `ActionDraft` / `ContractChangeDraft` 是 AGENTS.md 的产品方向。`EffectLedger` 的实现类在 `experiments/hop1-ontology-runtime/runtime/ledger.py`，该目录 README 第一句：*EXPERIMENTAL CODE — not a production surface*，内存、不碰客户站点。Plan 020 的 AI 员工 `ActionDraft` 是风险闭环建议动作，不是车商库存过账。提案表「现网 / 已裁事实」把方向、实验、车商 saga 混称。
3. **`RuntimeAdapter` 超售风险提案写了，但「Pi 薄核」会制造同构超售。** 「我们已经有 RuntimeAdapter」是超售——对。紧接着推荐「企业运行平面（Pi 式薄核）」会让读者以为薄核已经有一个可挂的进程。没有。现网是 `ai_proxy` → OpenClaw。
4. **漏了 `skill-boundary.md`。** 进化平面的 Skill 产物若承载审批/计价/库存规则，就是把不可测规则放进 prompt。grant 必须拒这种文件，不只拒「未签名 JS」。
5. **漏了延期卡 §3.B：窄工具 ≠ 安全。** 运筹 `tool_catalog.py` 业务工具全只读，挡不住 OpenClaw 层的无审批 `exec`。提案 4.1「开发者拥有工具白名单」若不把 OpenClaw `profile/deny/exec` 算进同一张表，白名单是假的。
6. **capability seam 三角色硬对齐 RuntimeAdapter / LedgerAdapter / 工具 Consumer 过满。** DSH 的 Definition / Provider / Consumer 是同一能力的三角色。YunChou 的 `RuntimeAdapter`（治理 loop）与 `LedgerAdapter`（SoR 写）不是同一 seam 的两个角色。可借的是「三角色要齐」，不要借成包映射。
7. **Pi `/model` 与 YunChou「客户端不可选 model」同向，只在「开发者是唯一操作者」时成立。** 把 `/model` 的 UX 抄进浏览器就直接违反 `ChatRequest` 无 `model` 字段。提案 4.1 写了不要给 ChatRequest 加 model，但把「换模型不换 agent」列为 Pi 可借项，仍可能被抄成 UI。
8. **海报 4 Pi 列「终身学习」与海报 2「静态」矛盾，未纠。**
9. **dsh 默认关模块 HMR、opt-in `cordis` preset、session log 在 Γ 外：提案写对了。** 经营账本必须相反——同意；但请写清：相反的账本今天主要是车商 confirm 记录 + 审计，不是已经上线的 `EffectLedger` 类。

---

## 5. 分数

| 维度 | 分 | 口径 |
| --- | --- | --- |
| **提案正确性** | **8** | 海报四张的事实纠错高；dsh / Pi 源码引用可复核；同进程禁令对。扣在：YunChou「现网事实」混称实验与生产；把 `/reload` 当可借热加载；运行平面锚在 Pi 而非已裁的 RuntimeAdapter + OpenAI Agents SDK。不到 9：第 4 节有多条会改变实施身份的漏项。 |
| **对企业可行性** | **6** | 作为禁令与目标形态可执行（两进程、签名产物、唯一写漏斗、禁止 vm 进 SoR）。作为近端方案不可行：Plan 030 BLOCKED；运行平面仍是带模板级 exec 洞的 OpenClaw；`EffectLedger` 非生产面；进化平面无签名人与时钟；「Pi 薄核」会与 G3 / 「循环外包」打架。升到 7 需要：先修 OpenClaw deny、写路径不混称、运行平面只叫 RuntimeAdapter、进化平面指定 grant 实现位置。 |

两套分必须拆开。8 不是「可以按字面开工」；6 不是「方向错」。方向对、近端身份错。

---

## 6. 可被反驳的主张

下列句子是我愿意签字的判断，也欢迎用源码推翻。推翻其中一条应改 §5 的对应分，而不是只改措辞。

1. **企业运行平面不该叫「Pi 薄核」，该叫 `RuntimeAdapter` 后面的一条治理 loop；loop 商品已拍 OpenAI Agents SDK，近端继续外包给现网 OpenClaw。** 反驳路径：指出 ADR / G3 已废，或证明 Pi `Agent` 将被选为 SDKAgentAdapter 实现。
2. **`ActionDraft` → grant → `EffectLedger` 今天不是车商生产写路径；生产是 `/car-dealer/write-draft` → `/write-confirm`，`EffectLedger` 类在 hop1 实验包。** 反驳路径：指出 `erp-service` 生产代码里已有与 hop1 同类的 `EffectLedger` 且车商 confirm 写入它。
3. **现网最大 agent 运行风险是 OpenClaw 模板 `profile:"full"` + 漏 deny `group:runtime` + `exec.ask:"off"`，不是双 harness 同进程。** 反驳路径：实机 `openclaw.json` 已 deny runtime/web 且 `exec.security:"deny"`；或证明 erp-assistant 从未走到 `runExecProcess`。
4. **Pi 可借的是「启动时钉死工具表」，不可借 `/reload` / `registerTool` / `ctx.reload()`。** 反驳路径：给出 Pi 在生产 ERP 中按签名目录热加载、且模型无法 `registerTool` 写路径的现成机制。
5. **Cordis 的 ¬relied / L-Leave 不该成为 YunChou 进化平面的实现词；该用 grant 引用计数 + 目录停供 + 账本不删。** 反驳路径：证明不引入这套词就无法表达「有人用就不能拆」，或证明 fiber inverse 能回滚已 confirm 的 SoR 行。

---

## 给编排者的一句

不要双 harness 同进程；不要 npm dsh；不要 CLI/ACP 当 ERP brain。海报第三张整张作废。提案作为纠错稿是 8；作为企业接法，把运行平面从「Pi 薄核」改回「RuntimeAdapter + 已拍 SDK + 现网 OpenClaw 单写者过渡」之后，可行性才能从 6 往上走。
