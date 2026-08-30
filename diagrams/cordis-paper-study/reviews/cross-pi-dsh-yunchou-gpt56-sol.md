# 交叉评审：GPT 5.6 Sol 对 Fable 5 / Kimi K3 的 Pi/DSH→YunChou 稿

日期：2026-08-13。席位：GPT 5.6 Sol。对照：`pi-dsh-yunchou-gpt56-sol.md`（本席原稿）、`pi-dsh-yunchou-fable5.md`、`pi-dsh-yunchou-kimi-k3.md`。提案：`diagrams/cordis-paper-study/pi-dsh-yunchou.zh.md`。争议句回 YunChou / Pi / dsh / OpenClaw 源码，不接受转述。未 commit。未 `git pull` Pi。未把 dsh 写成论文点名案例。

---

## 1. 共识

三条独立报告同向，且都能落到同一处源码。这些不再争。

1. **海报是营销对比，不是架构事实。** 四张图的主错误成立：boot 可换 Loader 行 ≠ 活进程里模型换 `agent-loop`；Pi 不是「必须重启」的悲伤静态；DSH 不是区块链 / 价值互联网；Pi 无内建权限内核（根 `README.md` L39）。海报 3 整张作废。海报 4 Pi 列「终身学习」与海报 2「静态」自相矛盾，提案没点——三家后补一致。
2. **dsh 默认产品不是 §1.2.2 自演化。** `dsh-agent-loop` README：*This is the only package in the harness that contains concrete loop logic.* `cordis_define` 原文只记账、不 apply（`tool-cordis/src/index.ts` 156–158）。`node:vm` 自承 *is not containment*（`cordis-host-runner/src/sandbox.ts` 6–7）。`dsh-tool-cordis` *Not in any shipped tree*。web / headless 的 `id: hmr` 为 `disabled: true`。生产案例是 Koishi，不是 dsh。
3. **Pi 比提案写的更热、对企业更危险。** `docs/extensions.md`：`pi.registerTool()` 在 `session_start` 或命令里立刻对 LLM 可见，**不需要** `/reload`。示例 `dynamic-tools.ts`、`reload-runtime.ts`（模型工具 `reload_runtime` 排队 `/reload-runtime` → `ctx.reload()`）。`docs/packages.md`：*Extensions execute arbitrary code*；skills 可教模型跑可执行文件。`/reload` 无签名、无 grant。企业该借「启动时钉死工具表」，不该借 `/reload` / `registerTool`。
4. **两进程、两平面、禁止双 harness 同进程、禁止 npm dsh 进 `erp-service`、禁止 CLI/ACP/`cordis_run`/`node:vm` 当 ERP brain。** 负向清单立刻可执行。
5. **运行平面不该叫「Pi 薄核」。** Plan 030 状态 `NOT_STARTED · BLOCKED_ON_GATE`；G3 ✅ 已拍 OpenAI Agents SDK；G6 user 已显式暂停。ADR：治理接缝自己 build，agent loop **拿 SDK**、藏在 adapter 后面。现网是 `ai_proxy.py`：`AGENT_ID = "erp-assistant"`，`ChatRequest` 只有 `messages`，payload 写死 `"model": f"openclaw:{AGENT_ID}"`。说「我们已经有 RuntimeAdapter」是超售。
6. **`ActionDraft` → grant → `EffectLedger` 今天不是车商生产写时钟。** hop1 README 第一句：*EXPERIMENTAL CODE — not a production surface*，内存、不碰客户站点。车商写路径是 skill 锁死的 `/car-dealer/write-draft` → `/write-confirm`；`YunChouAI-carDealer` 的 `prepare_car_dealer_write_draft`（`api.py`）与 `PROXY_ALLOWED_PATHS` 含 `"write-draft"` / `"write-confirm"`。`erp-service` 生产里 AI 员工挂的是 `SuggestedAction`（`services/ai_employee/models.py`），不是 hop1 的 `ActionDraft` 引擎。`AGENTS.md` 把 Ontology 链写成 **2026-07-09 产品方向**，表列「已裁」成立，「现网」不成立。
7. **capability seam 三角色硬对齐 RuntimeAdapter / LedgerAdapter / 工具 Consumer 过满。** 可借「三角色要齐」，不要借成包映射。
8. **论文 ¬relied / L-Leave 是思想，不是可执行卸载器。** YunChou 没有 fiber rely 图；没有生产签名目录，也没有「未关会话 / 未完成 grant 仍引用该技能」的计数器。

---

## 2. 反对他们的点

反对的是过读、平面混称或排序，不是他们指出的文件位置。

### 2.1 Fable：把 `ToolPolicy` 写成现网聊天运行面的反面教材

Fable §3.3.3：

> `ToolPolicy` 不是 fail-closed RuntimeProfile。……未知意图降级为 `GENERAL_TOOLS`；`deduped[:MAX_TOOLS_PER_GROUP]`（8）静默截断。

**源码事实同意，归属不同意。** `tool_policy.py` 确有 `"unknown": "general"`、空意图回 `"general"`、未知意图走 `GENERAL_TOOLS`、`return deduped[:MAX_TOOLS_PER_GROUP]`。但这是 `erp-service/agents/` 里 **BaseAgent** 的意图选组，不是 `ai_proxy` → OpenClaw 的工具闸门。`agents/base.py` 文件头写明：*LLM 调用已移至 OpenClaw Skill 层，本模块仅保留：通过 httpx 调用 erp-service API 工具收集数据*。现网聊天工具面是 `openclaw.json.template` 的 `profile` / `deny` / `exec`，不是 `ToolPolicy.select_tools`。

qm 借鉴卡把 RuntimeProfile 写成 Plan 030 解冻后的 adapter 画像，且 **画像不授写权**——写权仍由 ToolPolicy + 审批重放决定。把「BaseAgent 选组 fail-open」直接焊成「聊天 RuntimeProfile 现网是反的」，会让人去改错闸门。该改的近端闸门是 OpenClaw 模板；`ToolPolicy` 是另一条遗留选组面。

### 2.2 Kimi：把现网写成「已经是双 loop」

Kimi §3 表：

> 现网已经是双 loop。`ai_proxy` 在 erp-service；工具环在进程外 OpenClaw gateway。……再「学 Pi 薄核」而不先 strangler 掉 OpenClaw，是第三条环。

**两进程是真的，双 loop 用词过满。** `ai_proxy` 是强制路由的 SSE 代理，自己不跑 turn/tool 环。今天的 agent loop 在进程外 OpenClaw gateway（payload `openclaw:erp-assistant`）。再引入 Pi / dsh 才是第二条 loop。Plan 030 Phase 1–2 的 `OpenClawAdapter` + `SDKAgentAdapter` 双跑，是 **解冻后的过渡风险**，不是当前时钟。

「禁止双 harness 同进程」仍不够——本席原稿的「同租户单一工具目录」仍成立。但不要把「代理 + 一个 gateway loop」叫成已经在服役的双提案窗口。双提案要等第二条 loop 真的 `propose`。

### 2.3 Fable 可反驳主张 3：模板洞成立，「现网最大」未在本轮坐实

Fable：

> 现网最大 agent 运行风险是 OpenClaw 模板 `profile:"full"` + 漏 deny `group:runtime` + `exec.ask:"off"`，不是双 harness 同进程。

**模板与 OpenClaw 源码我核对过，洞是真的。** `openclaw-config/openclaw.json.template`：`profile: "full"`，deny 无 `group:runtime` / `group:web`，`exec.security: "full"`、`ask: "off"`。`/Users/zihan/openclaw/src/agents/tool-catalog.ts`：`CORE_TOOL_PROFILES.full = {}`；`resolveCoreToolProfilePolicy` 在无 `allow`/`deny` 时返回 `undefined`（等于不做 profile 过滤）。`exec` / `process` 的 `sectionId` 是 `"runtime"`；`web_search` / `web_fetch` 是 `"web"`；`agents_list` 是 `"agents"`（模板也没 deny `group:agents`）。延期卡 §8 据此写出幸存工具集，与源码一致。

**反对的是「最大」和「线上已炸」。** 延期卡原文自己写：*线上渲染配置需实机核，代码阅读不能下线上结论。* 本轮没有读到渲染后的 `openclaw.json`，也没有证明 `erp-assistant` 走到 `runExecProcess`。模板级 P0 比「将来有人 npm dsh」更近——同意，所以可行性要下调。把它写成已经坐实的生产最大事故，证据差一跳。反驳路径仍是 Fable 自己给的：实机 deny 已补，或 exec 从未跑到。

### 2.4 两家把 G3 写成不可推翻的 loop 商品锁

结论我同意：Pi 的 `Agent` + `streamFunction` 不该当 SDKAgentAdapter。ADR §9.1 仍留口：*user 在 Plan 030 立项启动 Phase 2 之前可正式确认或推翻。* Plan 030 门表把 G3 标成 ✅，与「Phase 2 前可推翻」同时存在。用 G3 否决「现在立 Pi 环」足够；写成「loop 商品已锁死到开箱即用」会超售，和「RuntimeAdapter 已落地」是同构错误。

### 2.5 Kimi 把 `/model` ≠ `ChatRequest.model` 说成提案类比错误——对，但提案 4.1 末列已经禁了浏览器字段

演员不同：Pi `/model` 的操作者是开发者；YunChou 禁的是浏览器客户端。这一点 Kimi 对。提案 4.1 已写「不要 `ChatRequest` 加 `model`」。过读风险在，写成「提案说错了 `/model`」过重。该钉的是标题「换模型不换 agent」不要被抄成 UI，不是这条借项事实为假。

---

## 3. 改口

相对本席原稿 `pi-dsh-yunchou-gpt56-sol.md`。

1. **企业可行性 7 → 6。** 我把「禁令立刻能用」抬到了整轴。Fable / Kimi 把正向接法被 G6、实验账本、现网 OpenClaw 挡住，打成 6。核对模板 exec 洞之后，6 更诚实。禁令仍然值钱，但它不能把「下一季度可实施」抬到 7。
2. **漏了 `skill-boundary.md`。** 铁律：Skill 只做编排，不做决策；审批 / 计价 / 库存规则不准进 prompt。进化平面四句问答只谈签名与 grant，不谈这条红线。签名解决供应链，不解决 prompt 里的 SoR 规则。两家补得对，本席漏。
3. **漏了延期卡 `2026-07-21-deferred-pattern-agent-harness-borrowing.md`。** 原文：*agent 循环本身永远外包*；pi 的循环被写成商品（约 791 行）。近端 **不自建 agent runtime**。本席从 ADR G3 推到同一结论，但没引用这张已裁负向卡。Fable 用它否「Pi 薄核」产品身份，比我的「老师写错」更硬。
4. **OpenClaw 模板 exec 洞比「未来双 harness 同进程」更近。** 本席风险表写了双目录、Pi RPC、`dsh-llm-pi-ai`、语言运行时拼车、SDK 动态工具、签名计数、Hermes 第三写口——都还成立。但没把仓库里已经存在的 `profile:"full"` + 漏 deny runtime/web + `ask:"off"` 放进第一排。这是近端缺口，不是远景拼装事故。
5. **解冻前「进化产物进 OpenClaw 技能目录」与 sunset ADR 打架。** `2026-07-03-openclaw-sunset-adr.md`：新功能不要建在 OpenClaw API 上；adapter 只做删除预备。本席原稿写「030 解冻前进化产物只能进 OpenClaw / 本仓技能目录」。Kimi 的「strangler 完成前进化平面只允许停供、不允许热加载」更贴已裁政策。改口：解冻前只停供 + 本仓草稿；不要把 OpenClaw workspace 热挂当成过渡进化平面。
6. **dsh sidecar 的真实攻击路径。** Fable：创始人用 sidecar 写出未签名 skill，被 `/reload` 或 OpenClaw workspace 同步进生产。比本席「双目录同租户」更具体。提案写了「运行平面不读模型刚写出的磁盘文件」，没点名这条路径。接受。
7. **`/trust` 仍要重启。** Kimi 对。Pi README 命令表 L188：`/trust` *restart required*；L306：当前会话不重载。本席说「Pi 不是必须重启」时，把「几乎都能热」说满了。主题与 extension 可热；信任决策不行。
8. **预算门现网默认 OFF。** `ai_proxy.py` 204–207：`llm_cost_guard_enabled=False` 时 preflight 立即放行；用量电表注释 fail-open。提案「未声明 abort 不得接长链」是目标，不是现网。Kimi 补得对。
9. **连 boot 替换经营 loop 也不该进 `erp-service`。** 本席纠海报时强调「开发者/运维 boot 换行 = 真，模型热换 = 假」。Kimi 补：对企业，连 boot 换经营 loop 也不该进 SoR。接受。`architecture.md` 的 *replaceable from configuration* 是 dsh 产品能力，不是 ERP 许可。
10. **`reload_runtime` 可交给模型。** 本席写了 `ctx.reload()` 与 `registerTool`，没把示例里「LLM-callable tool → follow-up 命令」写成独立风险。Kimi / Fable 推到底：企业若抄 `/reload` 而不锁触发者，会从「人审后下一会话」滑成「模型当场刷新工具表」。

不改口、仍坚持的本席独有项（两家没写或写轻，源码仍在）：

- `@deepseek-ai/dsh-llm-pi-ai` 已存在，是 **pi-ai 多厂适配器**，不是把 coding-agent 焊进 ERP；但有人会把「已经接上」当成 compose 捷径。
- Pi `--mode rpc`（`docs/rpc.md`）与 dsh ACP 同属「CLI/ACP 当 brain」家族，提案只点了 CLI/ACP。
- 车商 skill 分面含 Hermes；接法图没有员工消息 / `write-confirm` saga。进化平面若接到 Hermes job，会开第三条写口。
- 签名与 ¬relied 引用计数今天都不存在；没有这两样，`/reload` 签名目录是空话。

---

## 4. 仍未决

源码读不到、或本轮故意不猜的。

1. **线上渲染后的 `openclaw.json` 是否仍是模板那组 deny/exec。** 模板 P0 已坐实；生产是否已补 `group:runtime` / `group:web`，本轮无实机核。这决定「先修 exec 洞」是紧急运维还是文档债。
2. **G3 在 Phase 2 启动前会不会被推翻。** ADR 留口。未推翻之前，Pi 仍不是 loop 候选；推翻之后老师仍是 RuntimeAdapter 后面的一条 SDK loop，不是 `@earendil-works/pi-agent-core`。
3. **签名目录 / grant / ¬relied 计数的主人还没有。** 三家都要求指定谁签、签哪个租户、erp-service 如何只读已签产物、与 OpenClaw workspace 如何隔离。仓库里没有这份实现。
4. **三本账何时收敛。** 车商 saga（`write-draft` → `write-confirm`）、hop1 `EffectLedger`（实验）、AI 员工 `SuggestedAction` → `/action/*`。¬relied 要问哪一本。提案写成已经收敛；收敛计划不在这三份评审的源码范围里。
5. **进行中 turn 的工具表时钟。** 提案写「下一会话才进工具表」。OpenClaw 长会话 / SSE 中途技能变更时，拒 in-flight 还是允许旧 schema 跑完，没有实现。
6. **Plan 030 解冻窗口是否允许双 adapter 并存。** ADR 设计就是 `OpenClawAdapter` 包住现状再切 `SDKAgentAdapter`。Fable 要求「必须单写者切换」。这是过渡策略争议，不是海报对错。

---

## 5. 修订分数

对象仍是 **提案** `pi-dsh-yunchou.zh.md`，不是他席稿。

| 维度 | 原稿 | 修订 | 理由 |
| --- | --- | --- | --- |
| **提案正确性** | **8** | **8** | 海报 vs Pi/dsh 源码仍高。扣分仍是：§2 表现网与方向不分；`/reload` 写得比源码干净；运行平面锚在 Pi；seam 硬对齐。两家新补的 OpenClaw 模板洞、`skill-boundary`、sunset ADR，主要是 **漏项**，不把海报纠错打穿。不到 9：漏项会改实施身份。不降到 7：主错误都能落到源码。 |
| **对企业可行性** | **7** | **6** | 负向清单仍立刻可执行。正向「两平面」被同一组闸门挡住：Plan 030 `BLOCKED_ON_GATE`；现网大脑是 OpenClaw 且模板留 exec 洞；`EffectLedger` 非生产面；进化平面无签名人与时钟；「Pi 薄核」与 G3 / 「循环外包」 / sunset ADR 打架。升到 7 需要：实机修 OpenClaw deny（或证明已修）、写路径不混称、运行平面只叫 RuntimeAdapter、进化平面在 strangler 完成前只停供。升到 8 需要生产账本与唯一写口。低于 5 不成立：禁令降低爆炸半径。 |

与他席对齐：正确性三家都是 8；可行性本席从 7 降到与 Fable / Kimi 相同的 6。

给编排者：不要双 harness 同进程；不要 npm dsh；不要 CLI/ACP/RPC 当 ERP brain；海报第三张整张作废。运行平面改回「RuntimeAdapter + 已拍 OpenAI Agents SDK + 现网 OpenClaw 单写者过渡」。进化平面先停供，不要抄 `/reload`。先核线上 `openclaw.json`，再谈受控热加载。
