# Pi / DSH / YunChou 接法：GPT 5.6 Sol 独立评审

日期：2026-08-13。席位：GPT 5.6 Sol。未读其他模型对本提案的评审。未 commit。未打印密钥。未把 dsh 写成 Cordis 论文点名案例（论文生产案例是 Koishi；§1.2.2 / §8 是 future validation）。不建议双 harness 同进 `erp-service`。

---

## 1. 阅读覆盖

一手读过，未依赖他席转述。

| 对象 | 路径 | 读到什么 |
| --- | --- | --- |
| 提案 | `diagrams/cordis-paper-study/pi-dsh-yunchou.zh.md` | 全文 |
| Canvas | `canvases/pi-dsh-yunchou.canvas.tsx` | Recommend / posters / borrow 三页骨架 |
| 海报 | `assets/image-01eb1a76-…`、`image-c1f036ee-…`、`image-6ea47ce7-…`、`image-59710d36-…` | 四张全文对照 |
| Pi | `/Users/zihan/Projects/pi`（未 `git pull`） | 根 `README.md`；`packages/{agent,coding-agent}/README.md`；`docs/extensions.md`（`registerTool` / `/reload`）；`docs/packages.md` |
| DSH | `docs/architecture.md`；`packages/core/agent-loop/README.md`；`packages/extensions/{tool-cordis,cordis-host-runner}`；`packages/bundle/{base,web-app,headless}/cordis.patch.yml`；`apps/cli/src/profile-boot.ts`；`docs/tool-catalog.md`；`packages/llm/llm-pi-ai/README.md` | 组合、loop 纪律、`cordis_*`、HMR、pi-ai adapter |
| 论文对照（允许） | `reviews/dsh-vs-paper-discussion.md` | 分数与 §1.2.2 切片；不把 dsh 当论文案例 |
| YunChou | `YunChouAI/AGENTS.md`；`erp-service/routers/ai_proxy.py`；`docs/plans/active/030-runtime-adapter-implementation.md`；`docs/strategy/2026-05-23-runtime-adapter-architecture.md`；`docs/strategy/2026-08-04-deferred-pattern-qm-borrowing.md`；`experiments/hop1-ontology-runtime/runtime/{ledger,drafts}.py` | 现网代理、Plan 030、ADR、hop1 实验账本 |
| 车商 | skills `car-dealer-ai-erp-context`、`car-dealer-erp-core` | 写路径 `/car-dealer/write-draft` → `/write-confirm`；三服务边界 |

未读：`reviews/pi-dsh-yunchou-*.md` 他席稿；未 `git pull` Pi。

---

## 2. 海报纠错：同意 / 反对提案的哪些条

海报是营销对比，不是架构事实。这一点同意。下面按四张图逐条。

### 2.1 控制权之争（海报 1）

**同意提案。** 「DSH = 运行时掌控、Agent Loop 可替换」把 *boot 配置可换 Loader 行* 说成 *活进程里模型可换脊柱*。源码相反。

- `docs/architecture.md`：session / system-prompt / tools / agent / agent-loop 都是 Loader 行；「every part is replaceable **from configuration**」。这是启动组合，不是会话内换驱动。
- 根 `AGENTS.md`：新行为挂扩展点；改 `agent-loop` 必须改 `docs/architecture.md`。
- `packages/core/agent-loop/README.md`：*“This is the only package in the harness that contains concrete loop logic.”* 其余插件听 `agent/*` / `tools/*`，不换驱动。
- `cordis_define` 只记账：`tool-cordis/src/index.ts` 原文 *“does not request approval, execute apply, or change currentPackageId.”*
- `cordis_run` 的 `node:vm` 自承 *“is not containment”*（`cordis-host-runner/src/sandbox.ts`）。
- `docs/tool-catalog.md`：`dsh-tool-cordis` *“Not in any shipped tree (a deliberate opt-in)”*。web / headless 默认模型看不见这五个工具。
- 模块 HMR：`dsh-base` 插入 `@deepseek-ai/cordis-plugin-hmr` 且 `root: ['.']`；`web-app` / `headless` 的 `hmr` 行 `disabled: true`。CLI 在 `ctx.get('hmr') === undefined` 时补 `root: []` 的监视实例（`apps/cli/src/profile-boot.ts` 约 279–283），盯 `cordis.patch.yml`，不监视模块根。

**同意提案。** Pi 控制权在开发者：`pi-agent-core` 的 `Agent` 吃固定 `streamFunction` + 工具表；coding-agent 默认四工具 `read` / `write` / `edit` / `bash`（`packages/coding-agent/README.md`）。

**反对提案的收口力度（轻）。** 海报写「可替换」并非全假，只是把 *配置期* 说成 *运行时下放给模型*。`architecture.md` 自己就写 loop 可从配置替换。纠错应钉死「谁在何时替换」：开发者 / 运维在 boot 换行 = 真；模型在活会话换 `dsh-agent-loop` = 假。提案后半句对，前半句若读成「DSH 完全不能换 loop」会过严。

**同意提案对企业的读法。** 要确定性，学的是「开发者钉死 loop 和工具表」，不是「把 loop 交给运行时」。

### 2.2 进化路径（海报 2）

**同意提案：两边都夸大。**

- Pi 不是「每个插件必须重启」。`/reload` 重载 keybindings / extensions / skills / prompts / themes / context files（coding-agent README 命令表）。主题改完立刻生效。`pi.registerTool()` 在 `session_start` 或命令里登记后，**同一会话**即可被模型调用，不必 `/reload`（`docs/extensions.md`）。
- DSH 默认产品不是运行时自写插件。`cordis_define` 不 apply；`cordis_run` 失败则 `fiber.dispose()`；§1.2.2 原文是 *future harness may generate and deploy modifications*；§8 是 *future validation*。生产案例是 Koishi，不是 dsh。`dsh ↔ §1.2.2` 切片三家停在 3。
- Pi **没有**企业权限内核。根 README：*“Pi does not include a built-in permission system…”*；Package 文档：*“Extensions execute arbitrary code”*。海报把「开发者克制」焊成「企业合规盾」是错的。

**反对提案把 Pi `/reload` 写成进化平面的干净模板（中）。** 提案 4.1 说「`/reload` 只重载扩展与技能，不换 loop」——loop 不换是对的；「只」字不对。Pi 还有 `ctx.reload()`（`reload-runtime.ts`）、会话内 `registerTool` / `registerProvider` / `unregisterProvider`、以及 `pi install` 装任意 npm/git 包。`/reload` **没有**签名或 grant。若企业把 `/reload` 当「受控进化」抄过来，抄到的是无审批热挂，不是提案第三节的四句问答。

### 2.3 前景展望（海报 3）

**整张同意提案：框架作废。** DSH 不是区块链、不是价值互联网协议、没有区块 / 共识 / 代币。它是 vendored Cordis 上的插件宿主 + turn/step 驱动 + capability seam。风险栏是投资话术。

**同意提案对的部分。** Pi 是已发布 MIT coding-agent + `pi-ai`；dsh 仍预发布，组合面更宽。不要把「组合面宽」读成「无天花板协议」。

### 2.4 哲学对垒（海报 4）

**同意提案：方向大致对，脊柱被画没了。** Pi Philosophy 节明确不做内建 MCP / sub-agent / permission popup / plan mode / todo。DSH 把产品能力做成插件，但有 turn/step 时钟、session log（模型可见 ⟺ 已记录）、waterfall 必须 `next()`。拆的是能力包，不是经营过账。

**提案漏标的海报自相矛盾。** 海报 4 给 Pi 写了「终身学习与持续进化」，海报 2 把 Pi 画成悲伤静态。同一套营销稿内部打架。提案只攻「加法拆碎暗示无脊柱」，没点这处。

**同意提案底部口号的落点。** 「减法核心 + 加法生态」适合 YunChou；加法生态不是 Cordis fiber 进 `erp-service`，而是技能/工具目录 + `ActionDraft` → grant → `EffectLedger` → `LedgerAdapter`。**但见 §4：这条链今天多半是方向 / hop1 实验，不是车商现网时钟。**

---

## 3. 对「Pi 薄核 + 受控进化平面」接法的评价

### 3.1 对企业是否合适

**两进程、两平面、禁止双 harness 同进程——合适，且应坚持。** 车商 ERP / SoR 要的是同一类任务走同一条写路径、改账有证据、批错能停、租户 × DocType × 角色。这不是 coding-agent 的问题。

**运行平面的身份写错了老师。** 提案把企业运行平面标成「Pi 式薄核」。YunChou 已裁的身份是：

- `RuntimeAdapter` 自己 build，贴着 `erp-service`（ADR `2026-05-23-runtime-adapter-architecture.md`）。
- Agent loop **拿 SDK**，藏在 adapter 后面，不当产品身份。G3 已拍 **OpenAI Agents SDK**（Plan 030 门表；ADR §9.1）。否决 Claude Agent SDK 的理由之一，正是它经 CLI 子进程跑 loop——与现网 `openclaw` CLI 同类 anti-pattern。
- 现网大脑是进程外 OpenClaw gateway：`ai_proxy.py` 固定 `AGENT_ID = "erp-assistant"`，payload `model = openclaw:erp-assistant`；`ChatRequest` **没有** `model` 字段。
- Plan 030 仍是 **NOT_STARTED · BLOCKED_ON_GATE**；G6：user 已显式暂停。说「我们已经有 RuntimeAdapter」是超售——提案自己写对了，Canvas / 接法图却仍把 RuntimeAdapter 画成当前运行平面。

因此：学 Pi 的 *姿态*（一条 loop、工具白名单、未声明 = 没有、换厂不换过账）可以。把 `@earendil-works/pi-agent-core` 的 `Agent` + `streamFunction` 写成运行平面模板，会和已拍的 Python SDK 抢身份，并引入 Node 运行时。提案 4.1「不要 npm 进 `erp-service`」写对了；标题「Pi 薄核」仍会把人带偏。

**进化平面的纪律合适，落地物还没有主人。** 「新能力是版本化产物；未 grant 不能跑；SoR 写入仍走草稿→批准→账本；有人用就不能真拆」——对企业 agent 这是对的安全含义，也是从 Cordis / 论文能借的 *思想*（effect 带 inverse；¬relied 之前只停供）。它不是 dsh `cordis_run`，也不是论文 §1.2.2 的边服务边改 component。dsh 只做可选 sidecar：改本仓、写技能草稿、跑检查。禁止当 ERP brain。这条同意。

### 3.2 运行风险是否说全

提案 5.4 的五格（双 loop、双权限、HMR × Frappe 事务、卸载收不回、vm / 动态包）都成立，而且够致命。**没说全。**

| 漏掉的运行风险 | 为什么会炸 |
| --- | --- |
| **OpenClaw 已经是进程外 harness** | 现网已是 `erp-service` + gateway 两进程。再加一条「进化平面」若不停在 *同一份* 技能/工具目录上，会先出现双目录：OpenClaw skills 与尚未落地的 RuntimeAdapter 白名单各加载一次。禁止双 harness **同进程**不够；还要禁止双目录 **同租户**。 |
| **Pi RPC / dsh ACP / OpenClaw acpx** | Pi 有 `--mode rpc`；dsh 有 ACP；OpenClaw 生态已有把 pi 映成 ACP agent 的扩展。这和「禁止 CLI/ACP 当 ERP brain」是同一家族，提案只点了 CLI/ACP，没点 Pi RPC。 |
| **`@deepseek-ai/dsh-llm-pi-ai` 已存在** | dsh 已有 pi-ai 提供方适配器。有人会觉得「已经接上了，再 compose 一层」成本低。那是把 coding-agent 提供方目录焊进企业运行平面的捷径，不是接法。 |
| **语言运行时拼车** | Pi / dsh 是 Node；`erp-service` 是 Python FastAPI。即便不 npm，也会有人加「只做 /reload 的 Node sidecar」。热加载时钟仍会和 `frappe.db` / 车商 saga 错位。 |
| **SDK 自己的动态工具** | OpenAI Agents SDK 同样能运行时挂工具。fail-closed 必须落在 `ToolPolicy` / RuntimeProfile，不能指望 SDK 或 Pi 姿态。`registerTool` 洞与 `cordis_run` 洞同型，只是更短。 |
| **签名与 ¬relied 引用计数不存在** | 进化平面四句问答要求：版本谁签、谁 grant、写口唯一、旧版能否卸。仓库里没有生产签名目录，也没有「未关会话 / 未完成 grant 仍引用该技能」的计数器。没有这两样，`/reload` 签名目录是空话。 |
| **车商三服务面** | `car-dealer-erp-core` 已是 erp-service / ERPNext / OpenClaw / Hermes 分面。接法图只有浏览器→`ai_proxy`→两平面。Hermes 员工消息与 `write-confirm` saga 不在图上，进化平面若把「热加载技能」接到 Hermes job，会开第三条写口。 |

对企业：接法作为 *禁令清单* 可行；作为 *马上可实施的运行平面* 不可行——Plan 030 仍 BLOCKED，现网只能把进化产物接到 OpenClaw 已有技能面，并且继续走车商 `write-draft` → `write-confirm`，不能假装 RuntimeAdapter 已在。

---

## 4. 提案漏掉或说错的点

1. **§2 表把目标架构写成「现网 / 已裁事实」。** `ActionDraft` / `EffectLedger` 的类在 `experiments/hop1-ontology-runtime/`。`erp-service` 里 AI 员工 scanner 带 `suggested_actions`，不是 hop1 那本账。车商现网写路径是 `/car-dealer/write-draft` → `/write-confirm`（skill 锁死）。`AGENTS.md` 把 ActionDraft 链写成产品方向，这是已裁方向，不是车商 SoR 时钟。提案后文自己说「聊天可扔、账本永不压」——同意；但表头「现网」过满。

2. **运行平面老师应是已拍的 SDK，不是 Pi。** 见 §3.1。Pi 根 README 承认无 FS/进程/凭据权限；默认与启动用户同权。企业盾牌是 YunChou 自己的（Frappe 角色、`X-Auth-User`、ToolPolicy、grant）。提案 4.1 末句写对了「海报里的企业盾牌是 YunChou 已有的」；标题仍把盾挂在 Pi 上。

3. **Pi 比「薄核静态」更活。** 会话内 `registerTool`、`/model` 换模型、`pi install` 任意包、`/login` 与 `~/.pi` 是开发者身份。提案禁止 `ChatRequest.model` 与 `~/.pi` 当客户身份——对。但 4.1「换模型不换 agent」若被读成「抄 Pi 的 `/model` UX」会直接打穿现网 `ai_proxy` 纪律。

4. **capability seam 三角色硬对齐 RuntimeAdapter / LedgerAdapter / 工具 Consumer。** 形状可借：定义 / 提供 / 消费要齐。一一对应是牵强的。RuntimeAdapter 是整段治理接缝（chat / propose / resume / 审计）；LedgerAdapter 是 SoR 写适配；工具 Consumer 在 SDK 或 OpenClaw 一侧。不要为了「借 DSH 词」重画已有 ADR。

5. **RuntimeProfile fail-closed 仍是 Plan 030 解冻后的契约，不是现网。** 出处是 qm 借鉴卡 `2026-08-04-deferred-pattern-qm-borrowing.md`。提案 4.1 / 5.1 写得像已有开关。现网只有 `ai_proxy` 钉死 agent id。

6. **DSH catalog「未列出仍透传」作为反面教材过窄。** `dsh-llm` README：catalog 是发现，不是路由白名单；适配器可接受未出现在 `listModels()` 的 id。这是 LLM 路由发现，不是业务写权。企业不该学「未列出仍透传」——对；把它写成 DSH 产品默认「随便跑模型」——过满。DeepSeek 适配器与 `dsh-llm` 服务合同不是同一层。

7. **论文词 ¬relied / L-Leave / L-Unload 直接映射到技能目录。** 思想对：有人用就不能真拆；ledger 行不随卸载消失。实现上 YunChou 没有 fiber rely 图。在没有引用计数之前，这只是运维纪律，不是可执行卸载器。

8. **Canvas 与提案正文的时态不一致。** 正文写 Plan 030 BLOCKED、现网是 OpenClaw；Canvas 警告条仍写「企业运行平面学 Pi 的薄核姿态」并把 RuntimeAdapter 画成当前箱。读者会以为 adapter 已落地。

9. **未处理「现在」与「030 解冻后」两套接法。** 解冻前：进化产物只能进 OpenClaw / 本仓技能目录，写口仍是车商 saga + 已有审批。解冻后：RuntimeAdapter 读 *同一份* 已签名目录，loop 换 SDK 不换目录、不换过账。提案只有一张终态图。

---

## 5. 分数

| 维度 | 分 | 理由 |
| --- | --- | --- |
| **提案正确性** | **8** | 四张海报的主错误（可换 loop、默认自演化、区块链框架、Pi 企业盾）都能落到源码。DSH / Pi 引用扎实。扣分在：§2 表现网与方向不分；`/reload` 被写得比源码干净；seam 硬对齐。 |
| **对企业可行性** | **7** | 禁令（不 npm、不双 harness 同进程、不 vm 进 SoR、不 CLI/ACP 当 brain、不开放 `ChatRequest.model`）可立刻当纪律用。完整「两平面」要等：Plan 030 解冻、单一技能目录主人、签名 + grant + ¬relied 计数、以及运行平面改挂已拍 SDK 而不是 Pi。030 仍 BLOCKED，终态图现在落地会变成第三套过渡。 |

不是「想法错」，是「老师写错、时态写早」。

---

## 6. 可被反驳的主张

下列句子我认账，可用源码或现网打穿。

1. **企业运行平面的正确老师是已拍的 `RuntimeAdapter` + OpenAI Agents SDK，不是 Pi 的 `Agent` + `streamFunction`。** 反驳点：ADR 仍写 user 可在 Phase 2 前推翻 G3；「薄核姿态」与 SDK 商品化兼容，不必点名 Pi。

2. **`ActionDraft` → grant → `EffectLedger` 今天不是车商现网写时钟；现网是 `/car-dealer/write-draft` → `/write-confirm`，EffectLedger 类在 hop1 实验。** 反驳点：`AGENTS.md` 已把该链裁成产品方向，表列「已裁」成立，「现网」不成立——若提案只承认「已裁」，本条减弱。

3. **把 Pi `/reload` 当进化平面机制，等于把无签名、可 `registerTool` 的热挂带进生产，除非 YunChou 自建 grant + 签名且禁止会话内登记写路径工具。** 反驳点：进化平面可以只抄「不换 loop」这一条，不抄 `/reload` 实现。

4. **现网已是 `erp-service` + OpenClaw 两进程；进化平面若不绑同一目录，会在 RuntimeAdapter 落地前先双加载。禁止双 harness 必须写成「同进程 *且* 同租户单一工具目录」。** 反驳点：OpenClaw 只是过渡，目录可以等 030 再统一——代价是过渡期双源。

5. **dsh 不是论文 §1.2.2 案例，也不是区块链；它给企业能借的只有「注册可撤 + 有人用就不能拆」的思想，外加一台可选 coding sidecar。** 反驳点：若把「own components」收窄到会话私有动态包，`cordis_run` + `fiber.dispose` 已是机制级演示——切片仍到不了「默认产品自演化」，也不能进 SoR。

---

## 摘要

正确性 **8**，企业可行性 **7**。海报主错误同意；两平面禁令同意。最尖锐的反对：运行平面不要写成「Pi 薄核」——YunChou 已拍 `RuntimeAdapter`（IP）+ OpenAI Agents SDK，现网仍是 OpenClaw；Pi 无权限内核且允许会话内 `registerTool`。进化只允许发生在已签名产物目录，且必须接到 *现有* 写口（车商 saga / 未来 grant 链），禁止 dsh / Cordis / `node:vm` 进 `erp-service`。
