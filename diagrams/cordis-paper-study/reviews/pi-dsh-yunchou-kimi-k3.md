# Pi / DSH / YunChou 接法（Kimi K3 独立评审）

日期：2026-08-13。未读其他模型对本提案的评审。未 `git pull` Pi。未 commit。未把 dsh 写成论文案例。禁止双 harness 同进程。

**摘要：** 正确性 **8 / 10**，企业可行性 **6 / 10**。海报纠错大体对；两平面拓扑也对。最锐的不同意：提案把 Hop1 实验里的 `ActionDraft → grant → EffectLedger` 写成「现网 / 已裁事实」，又让运行平面「学 Pi 薄核」，而 YunChou 已拍 loop 商品是 OpenAI Agents SDK、现网大脑仍是进程外 OpenClaw。Pi 不是第三条 loop 候选。

| 轴 | 分 | 一句话 |
| --- | --- | --- |
| 提案正确性 | **8 / 10** | 四张海报的源码纠错基本站得住；企业映射把目标架构写成了已落地账本。 |
| 对企业可行性 | **6 / 10** | 「不要双 harness」立刻可执行；「Pi 式薄核 + 签名目录进化」被 Plan 030 `BLOCKED_ON_GATE`、实验账本、现网 OpenClaw 双 loop 挡住。 |

---

## 1. 阅读覆盖

### 提案与海报

- `/Users/zihan/Projects/deepseek-harness/diagrams/cordis-paper-study/pi-dsh-yunchou.zh.md`（全文）。
- Canvas：`canvases/pi-dsh-yunchou.canvas.tsx`（与长文同构，未当独立证据）。
- 四张海报原图：`image-01eb1a76`（控制权）、`image-c1f036ee`（进化路径）、`image-6ea47ce7`（前景 / 区块）、`image-59710d36`（加减法哲学）。

### Pi（本机 `/Users/zihan/Projects/pi`，未 pull）

- 根 `README.md`（无内建权限系统）。
- `packages/coding-agent/README.md`（默认四工具、`/reload`、`/model`、`/login`、Philosophy）。
- `packages/coding-agent/docs/{packages,extensions}.md`（Extensions 任意代码；`ctx.reload()`）。
- `packages/coding-agent/examples/extensions/{dynamic-tools,reload-runtime}.ts`。
- `packages/agent/src/agent.ts`（`Agent` + `streamFunction` + 可变 `state.tools`）。

### DSH

- `docs/architecture.md`（boot 组合；loop 是 Loader 行；新行为挂扩展点）。
- `packages/core/agent-loop/README.md`（唯一含具体 loop 逻辑的包）。
- `packages/extensions/tool-cordis/README.md`、`cordis-host-runner/src/sandbox.ts`（`cordis_define` 不 apply；`node:vm` 非 containment）。
- `packages/bundle/{base,web-app,headless}/cordis.patch.yml`（HMR 行；web/headless `disabled: true`）。
- `diagrams/cordis-paper-study/reviews/dsh-vs-paper-discussion.md`（实现质量 8 / 符合度约 6；`dsh ↔ §1.2.2` 切片 3；案例是 Koishi）。不把 dsh 当论文点名案例。

### YunChou

- `YunChouAI/erp-service/routers/ai_proxy.py`（`AGENT_ID`、`ChatRequest`、强制 `openclaw:erp-assistant`、`X-Auth-User`）。
- `docs/plans/active/030-runtime-adapter-implementation.md`（`NOT_STARTED · BLOCKED_ON_GATE`；G6 user 已显式暂停；G3 已拍 OpenAI Agents SDK）。
- `docs/strategy/2026-05-23-runtime-adapter-architecture.md`、`2026-07-03-openclaw-sunset-adr.md`。
- `YunChouAI/AGENTS.md`（Ontology / `ActionDraft` / `LedgerAdapter` 方向）。
- `experiments/hop1-ontology-runtime/runtime/{drafts,ledger}.py`（`ActionDraft` / `EffectLedger` 引擎所在）。
- `YunChouAI-carDealer` 写路径：`prepare_car_dealer_write_draft` → `/car-dealer/write-draft` → `/write-confirm`。
- skills：`car-dealer-ai-erp-context`、`car-dealer-erp-core`；`docs/principles/skill-boundary.md`。

未读：其他模型的 `pi-dsh-yunchou-*.md`。未把 `/tmp/dsh-harness-multimodel-compare.md` 当权威。

---

## 2. 海报纠错：同意 / 反对提案的哪些条

提案把海报当营销对比、不当架构事实——同意。逐条：

### 2.1 控制权之争 — 大体同意

**同意。** Pi 的控制权在开发者：`Agent` 吃固定 `streamFunction` + 工具表（`packages/agent/src/agent.ts`）；coding-agent 默认只给 `read` / `write` / `edit` / `bash`（`packages/coding-agent/README.md` L91）。DSH 组合权在 boot：profile + bundle + `cordis.patch.yml`；`docs/architecture.md` 把 session / tools / agent-loop 都写成 Loader 行。把「boot 时可换插件行」说成「活进程里模型可换脊柱」是海报错。产品纪律相反：新行为挂 `agent/*` / `tools/*`；`dsh-agent-loop` README 写明它是「唯一含具体 loop 逻辑的包」。`cordis_define` 只记账；`cordis_run` 不能替换 `agent-loop` / `dsh-session` / Loader。web / headless 把 `id: hmr` 设 `disabled: true`（`web-app/cordis.patch.yml` L21–23，注释：reload lifecycle 未测）。

**局部反对 / 补刀。** 提案说「要确定性，学的是 Pi 钉死 loop 和工具表」。Pi **没有**钉死工具表：`dynamic-tools.ts` 在 `session_start` 和 `/add-echo-tool` 里 `pi.registerTool()`；`state.tools` 是可变数组。钉死的是 *默认四工具 + 扩展作者*，不是内核锁。DSH 侧，`architecture.md` 原文「every part is replaceable from configuration」——ops 在 boot 换掉 `agent-loop` 行是真能力。对企业，连 **boot 时可换经营 loop** 也不该进 `erp-service`，不只是「模型不能热换」。

### 2.2 进化路径 — 同意两边都夸大；Pi 比提案更「热」

**同意。** Pi 不是「每个插件必须重启」：`/reload` 重载 keybindings / extensions / skills / prompts / themes / context files（README 命令表 L196）。主题立刻生效。DSH 默认产品不是运行时自写插件：`cordis_define` 不 apply；`sandbox.ts` L7 自承 *is not containment*；失败 `fiber.dispose()`；§1.2.2 是 *future harness may…*，§8 是 *future validation*；生产案例是 Koishi。Pi 根 README L39：*does not include a built-in permission system*；`docs/packages.md`：*Extensions execute arbitrary code*。海报把 Pi 画成企业合规盾，是把「开发者克制」焊成「已有 SoR 权限」。

**反对提案的软化。** `reload-runtime.ts` 给模型一个 `reload_runtime` 工具，经 follow-up 命令触发 `ctx.reload()`。这比「开发者拥有扩展」更接近海报的热加载，只是载荷仍是磁盘上的 extension/skill，不是 `node:vm` 里当场 codegen。提案用 `/reload` 反驳「必须重启」是对的，但没写：Pi 可以把 reload **交给模型调用**。企业若抄 `/reload` 而不锁「谁能触发」，进化平面会从「人审后下一会话」滑成「模型当场刷新工具表」。另：`/trust` 仍要求 restart（README L189）——海报「全静态」错，提案「几乎都能热」也不完整。

### 2.3 前景展望 — 整张同意作废

**同意，无保留。** DSH 不是区块链、不是价值互联网协议，没有区块 / 共识 / 代币。它是 vendored Cordis 上的插件宿主 + turn/step 驱动 + capability seam。风险栏是投资话术。论文案例是 Koishi，不是 dsh。

### 2.4 哲学对垒 — 方向同意；Pi 列自相矛盾提案没点

**同意。** Pi Philosophy 明确不做内建 MCP / sub-agent / permission popup / plan mode / todo（README L491–505）。DSH 把产品能力做成插件，但仍有 turn/step 脊柱、session log、waterfall 必须 `next()`。加法生态不该是 Cordis fiber 进 `erp-service`。

**补。** 海报 Pi 列同时写「稳定性、可验证」和「终身学习与持续进化」——同一张图内部打架。提案没点这句。底部「减法核心 + 加法生态」适合 YunChou；加法必须是 *已签名产物目录*，不是 fiber。

---

## 3. 对「Pi 薄核 + 受控进化平面」接法的评价

拓扑对：**两进程、两平面，dsh 只做可选 sidecar，禁止 npm 进 `erp-service`。** 企业不该在 SoR 进程里跑第二套 harness。这一点我支持，且不建议任何「Pi + DSH 同进程折中」。

对企业是否合适，要拆成三句：

1. **禁令合适，而且是现在就能做的。** 不要 dsh/Cordis npm、不要 CLI/ACP 当 ERP brain、不要 `cordis_run` 指生产 SoR、不要 `ChatRequest.model`、不要 `~/.pi` 当租户。`ai_proxy.py` 已经强制 `AGENT_ID = "erp-assistant"`，`ChatRequest` 只有 `messages`，payload 写死 `"model": f"openclaw:{AGENT_ID}"`（约 L287–289）。身份走 `X-Auth-User`。这些与提案同向。

2. **「学 Pi 薄核」当作姿态可以，当作实现选型不合适。** Plan 030 G3 已拍 **OpenAI Agents SDK**；ADR 把 agent loop 定义为 *商品，藏在 RuntimeAdapter 后面*。Pi 的 `Agent` + `streamFunction` 是 TypeScript coding-agent 环，默认工具是 `read`/`write`/`edit`/`bash`。YunChou 要的是 Python 侧 `propose_tool_call` / ApprovalDraft / ActionBridge。抄姿态（一条治理 loop、工具白名单、未声明=false）对；把 `@earendil-works/pi-agent-core` 或 Pi 的工具哲学搬进 SoR 错。提案 §4.1 写了「不要嵌进 erp-service」，但 §5 标题「企业运行平面（Pi 式薄核）」仍容易被读成第三条 loop 候选。现网已经有 OpenClaw；目标是 SDKAgentAdapter；Pi 不该进这个序列。

3. **进化平面的定义对企业合适，运行机制没说全。** 「自进化 = 版本化产物 + grant，不是进程内热写插件」——对，且与 `skill-boundary.md`（Skill 只编排、不把审批/计价写进 prompt）同向。四句验收（文件是什么、谁 grant、写仍走过账链、¬relied 才真拆）是对的思想。运行风险提案 §5.4 列了双 loop / 四套权限 / HMR×事务 / 卸载收不回 / vm。还缺：

| 未写全的运行风险 | 为什么会炸 |
| --- | --- |
| **现网已经是双 loop** | `ai_proxy` 在 erp-service；工具环在进程外 OpenClaw gateway（默认 `host.docker.internal:18789`）。不引入 dsh 也已经双提案窗口。再「学 Pi 薄核」而不先 strangler 掉 OpenClaw，是第三条环。 |
| **目录热加载 ≠ `/reload`** | Pi `/reload` 是单进程 CLI。YunChou 是 FastAPI worker × Frappe × OpenClaw gateway。签名目录变更是分布式 cache invalidation：谁 reload、进行中 turn 用旧工具表还是新的、多副本何时一致，提案没有时钟。 |
| **技能目录已有三套重力** | `skills/erp-core/SKILL.md` + OpenClaw skills + 将来 Pi/DSH sidecar 草稿。进化平面若不指定 **唯一目录与唯一 grant 入口**，会变成三份白名单。 |
| **签名过的 markdown 仍能教模型跑可执行文件** | Pi `docs/packages.md`：skills can instruct the model to perform any action including running executables。签名解决供应链，不解决 prompt 里的业务规则外泄（`skill-boundary.md` 已禁）。进化平面必须继续禁「把计价/审批写进 skill」。 |
| **预算门现网 fail-open** | `ai_proxy.py` 用量电表注释 fail-open；成本护栏默认 OFF。提案「未声明 abort 不得接长链」是目标，不是现网。把 Pi 的 fail-closed 姿态写成很快能落地，会跳过 Plan 031。 |
| **签名 / PKI / 租户作用域未定义** | 「谁签、签哪个租户、过期怎么撤」没有 owner。多租户 ERP 里一份全局技能目录会串权限。 |
| **进行中 turn vs 下一会话** | 提案写「下一会话才进工具表」——对。没写：OpenClaw 长会话 / SSE 流式 turn 中间技能变更时，是拒绝 in-flight 工具还是允许旧 schema 跑完。 |

**RuntimeAdapter 超售：同意。** ADR 是 IP；Plan 030 仍 `NOT_STARTED · BLOCKED_ON_GATE`；G6「user 已显式暂停」。现网大脑是 OpenClaw，不是已落地 adapter。OpenClaw sunset ADR（2026-07-03）要求新功能不要建在 OpenClaw API 上，adapter 只做删除预备。提案这点正确。

对企业：**禁令立刻合适；正方案是北向图，不是可开工的实施计划。** Plan 030 不解冻，运行平面换不了薄核；Hop1 `EffectLedger` 不进生产，进化平面的「有人用就不能拆」没有经营账本可挂。车商现网写路径是 saga，不是那条 ontology 链。

---

## 4. 提案漏掉或说错的点

1. **说错：把目标过账链写成现网事实。** 提案 §2 表「现网 / 已裁事实」把 `ActionDraft → 权限 → 预览 → 确认 → 审计 → LedgerAdapter` 与车商 `/write-draft` → `/write-confirm` 焊成一条。源码上不是同一条：`ActionDraft` / `EffectLedger` 在 `YunChouAI/experiments/hop1-ontology-runtime/`；车商写在 `YunChouAI-carDealer` 的 `prepare_car_dealer_write_draft` → erp-service saga；AI 员工路径还有 RiskCase / ApprovalDraft。`preview_only` 不得被 grant 变成 applicable 是 Hop1′ / Plan 045 纪律，不是车商 saga 的运行时不变量。企业要的是 **收敛到一条写口**，提案写成已经收敛。

2. **说漏：loop SDK 已经选型。** G3 ✅ OpenAI Agents SDK。ADR：loop 是商品，RuntimeAdapter 是 IP。推荐接法应写「运行平面 = RuntimeAdapter 后藏 **已拍的 SDK loop**」，而不是「Pi 式薄核」。Pi 只提供对照姿态。

3. **说漏 / 说轻：Pi 工具表可在会话内膨胀。** `dynamic-tools.ts`、`reload-runtime.ts` 证明扩展（甚至模型）可登记工具、触发 reload。企业白名单必须在 `ToolPolicy` / `propose_tool_call` **执行点**强制，不能靠「我们学了 Pi 所以模型不能 register」。Pi 自己就允许 register。

4. **类比过满：`/model` ≠ 禁止 `ChatRequest.model`。** Pi 交互模式把 `/model` 交给操作者；`Agent` 换模型不换 loop。YunChou 禁止的是 **浏览器客户端**选模型。演员不同。现网纪律来自 `ai_proxy.py`，不是从 Pi 借来的。

5. **说漏：`skill-boundary.md` 与进化平面的冲突面。** 新技能若含审批阈值或计价，就是把 SoR 规则搬进 prompt。进化平面只谈签名与 grant，没把这条红线写进四句验收。

6. **说漏：双写时钟。** 即使禁止 HMR 进 Frappe，车商 saga 与 Hop1 ledger 并存期间，技能卸载的 ¬relied 要问哪一本账。「还有未完成 grant」在实验引擎里有定义，在 `/write-confirm` saga 里没有同构字段。

7. **小漏：** 海报 Pi 列「终身学习」自相矛盾；Pi `/trust` 仍要重启；`architecture.md` 允许 boot 替换 loop（对企业应连 boot 替换一并禁止进 SoR）；dsh sidecar 是 Node，erp-service 是 Python，技能草稿格式与生产目录的编译/校验链未说。

8. **没有说错、需要加硬的：** `node:vm` 进 SoR、双 harness 同进程、CLI/ACP 当 brain——这些拒绝成立。`cordis` preset 是 opt-in，不是默认产品自演化。session log 不是 EffectLedger：卸载后 log 仍能看见已删工具；经营账本相反，永不压。

---

## 5. 分数

| 轴 | 分 | 扣分理由 |
| --- | --- | --- |
| **提案正确性** | **8** | 海报 vs 源码 8.5。扣在：过账链焊成现网、Pi 工具表/reload 对模型的开口写轻、运行平面品牌化成 Pi。不是方向错。 |
| **对企业可行性** | **6** | 负向清单可执行（6 分里的全部分）。正向接法被 G6 暂停、实验账本、现网 OpenClaw、多技能目录、无签名 owner 挡住。给到 7 需要：Plan 030 解冻或明确「在 OpenClaw strangler 完成前进化平面只允许停供、不允许热加载」；给到 8 需要生产 EffectLedger 与唯一写口。低于 5 不成立：禁令本身降低爆炸半径。 |

不建议把可行性打到「能按 §5 开工」。能开工的是禁令 + sidecar 隔离 + 继续冻结 030。

---

## 6. 可被反驳的主张

下列主张我坚持；若反证成立，应改分数或改口。

1. **YunChou 生产写口今天不是一条 `ActionDraft → grant → EffectLedger`。** 反证：指出 `erp-service` 生产路径（非 `experiments/`）对车商写入与 AI 员工写入共用同一 `EffectLedger` 引擎，且 `preview_only` 在该路径被强制。若成立，§4.1 撤回，可行性可 +1。

2. **在 Plan 030 解冻前，把运行平面建成「Pi 式薄核」会变成第三条 agent loop。** 反证：给出不经过 OpenClaw gateway、也不引入 Pi/dsh、且不提前实施 SDKAgentAdapter 的单一 `propose→grant→落账` 环，并证明 `ai_proxy` 不再转发 `openclaw:erp-assistant`。若成立，可行性可 +1，且「学 Pi」不再危险。

3. **Pi 的 `/reload` 不能当多进程 ERP 的热加载原语。** 反证：现网有一个签名技能目录，变更后所有 worker / gateway / 进行中 turn 有统一时钟，且写路径工具不能因 reload 被模型 `register`。若成立，§3 表格该项删除。

4. **签名技能仍必须遵守 `skill-boundary.md`：审批与计价不得进 prompt。** 反证：生产允许 skill 文本成为业务规则源，并有测试证明模型改 skill 不能绕过 `write-confirm` / grant。我预期反证失败；若成功，进化平面的「只加载 markdown」比我想的更强。

5. **dsh 默认产品不是 §1.2.2 自演化 harness；论文案例是 Koishi。** 反证须同时满足：随产品发布的 base/web/headless 树默认把 `dsh-tool-cordis` 交给模型，且 `cordis_run` 能替换 `agent-loop`，且论文正文点名 dsh。任一不满足则本条仍成立。opt-in `cordis` preset 不够。

---

## 结论（给编排者）

海报三张半该扔（控制权的「可换 loop」、进化路径的悲喜脸、整张区块链、哲学里 Pi 的「终身学习」）。第四张底部「薄核 + 加法生态」可留，加法 = 技能/工具目录 + 唯一写口，不是 fiber。

接法只保留负向：禁止双 harness、禁止 vm、禁止 CLI 当 brain、禁止客户端选 model。正向应改口为：**RuntimeAdapter（IP，仍 BLOCKED）后面藏已拍的 OpenAI Agents SDK loop；进化平面是租户作用域的签名目录 + grant；现网继续 OpenClaw strangler，不新开 Pi 环；dsh 仅内部 coding sidecar。** 在 EffectLedger 进生产、写口收敛、030 解冻之前，不要实施热加载。
