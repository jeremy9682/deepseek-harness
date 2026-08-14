# dsh 源码 vs Cordis 论文（Kimi K3）

三层分开：**论文形式模型 ≠ vendored Cordis 元框架 ≠ dsh 产品**。本文对照的是源码，不是 architecture.md 的复述。未把 dsh 写成论文案例。未提交。

分数先给：

| 轴 | 分 | 一句话 |
| --- | --- | --- |
| 实现质量 | **8 / 10** | 生产级插件树：fiber 生命周期加固、事务性 Loader、HMR、作用域注册、不变量门；扣分在并发卸载、额外所有权平面、动态插件沙箱不是隔离。 |
| 论文符合度 | **6 / 10** | Table 2 符号层基本对齐；形式假设（independence / inverse witness / totality / 无失败合流）运行时不检查；fiber 级卸载是 `Promise.all` 不是 Algorithm 1 的顺序 ∘。 |

最锐的错位：**论文 Algorithm 1 把 inverse 折成顺序 LIFO 复合；实现里单次 `ctx.effect` 是 LIFO，fiber `_unload` 是并发。** 论文自己后文（§5.1.3 约 L3107）承认 `fiber.dispose` 并发发起，与 Algorithm 5 正文「LIFO」打架。dsh 没有把这个缝补上。

---

## 1. 阅读覆盖

### 论文

- `/tmp/cordis-research/paper.txt`：摘要；§1.2.1–1.2.3；§1.3 贡献；§3.1 revertible effects（inverse、∘、LIFO、independence、Theorem 16）；§3.2 reactive coeffects；§3.3 统一 context；§4 fiber / 五条生命周期规则；Definition 60 independence、Definition 69 totality、Theorem 73 confluence（排除 failure）；§5 全文（Table 2、Algorithm 1–5、Loader §5.2、HMR、§5.3 Koishi）；§6.1 系统边界（acquisition vs emission）；§6.2 service multiplexing；§8 结论（self-evolving harness = 未来验证）。
- 未把 PDF 图逐像素核对；陈述以 txt 为准。

### Vendor Cordis（pinned `56b3d4f7`，cordis 4.0.0-rc.7）

- `vendor/README.md`：清单 + **18 条本地修改**。
- 核心：`vendor/cordis/src/{fiber,context,reflect,registry,service,events,utils}.ts`。
- Loader：`vendor/loader/src/{index,config/entry,config/group,config/isolate,config/tree}.ts`。
- Include / HMR：`vendor/include/src/index.ts`、`vendor/hmr/src/index.ts`（抽样 + README 日志，未逐行 diff 上游）。

### dsh 产品

- `docs/architecture.md`（地图，不当证据）。
- 启动：`packages/boot/app-boot/src/{index,profile}.ts`；`packages/bundle/base/cordis.patch.yml`；`packages/bundle/web-app/cordis.patch.yml`。
- 环：`packages/core/agent-loop/src/{index,agent}.ts`（`FactoryOwnership`、`ctx.effect`、waterfall）。
- 注册：`packages/core/tools/src/index.ts`（`layers.effect` → `ctx.effect`）；`packages/core/session/src/index.ts`；`packages/core/scope/src/{index,store}.ts`；`packages/llm/llm/src/index.ts`。
- 抽样插件：`packages/shell/tool-bash/src/index.ts`（`inject` + `defineTool`）；`apps/cli/config/agent-presets/{code,cordis}/agent.cordis.yml`（`isolate:` 域）。
- 自演化：`packages/extensions/{tool-cordis,cordis-host-runner}/src/**`（`cordis_define` / `cordis_run`、`startHostHalf`、`node:vm` sandbox、`guard.ts`）。

---

## 2. 对照表：论文概念 → Cordis 符号 → dsh 是否使用 / 如何扭曲

| 论文 | Cordis 源码 | dsh |
| --- | --- | --- |
| Γ∞ / ctx | `Context` 代理；`ctx.extend` / `isolate` / `intercept` | 每个插件拿 `ctx`；agent 另有 `agent.ctx`（`dsh-scope` 打标签，论文无此层） |
| 𝔈Γ / `effectΓ(e)` | `ctx.effect(execute, label)` → `Fiber.effect` | 真用。Service 构造函数走 `ctx.reflect.provide`（内部 `fiber.effect`）；`tools.register` / `ScopedLayers.effect` / `ctx.on` 都是 effect。抽样：`agent-loop` 用两个 `ctx.effect` 挂 factory dispose 与 `setFactory` |
| Algorithm 1 `inverse ← value ∘ inverse` | 单次 effect：`disposables` 数组，dispose 时 `.reverse()` 顺序 await。fiber `_unload`：`DisposableList.clear()` 返回 reverse，然后 **`Promise.all`** | 继承 vendor。dsh 没有改成顺序 LIFO。`FactoryOwnership.dispose` 再次 `Promise.all` 并发拆 live agents |
| 组件 `(d,p,e)` | `inject` / `provide` / `apply` 或 `Service` 子类 | 真用。函数插件：`export const inject = [...]` + `apply`；类插件：`static inject` + `super(ctx, name)` 立刻 `provide`。`tool-bash`：`inject = ['tools','shell','systemPrompt','shellEnv']`，不直接 `provide` |
| fiber `(uid, parent, state, …)` | `Fiber`：`uid`、`parent`、`state`、`inertia`、`inject`、`dispose` | 真用。Loader 每个 `cordis.yml` 行一个 fiber。动态包挂在 `cordis-dynamic` group 下 |
| `fiber.state`：LOADING = Reloading；FAILED = Inactive(ξ) | 六态枚举：`PENDING, LOADING, ACTIVE, FAILED, DISPOSED, UNLOADING`。FAILED **独立**，uid 在 dispose 前仍在 | dsh 当运行时事实用（`INACTIVE_STATES` 含 FAILED/UNLOADING/DISPOSED）。`startHostHalf` **额外**：失败 fiber 立刻 `dispose()`，不让 FAILED 挂着 |
| `fiber.dispose` / accumulator φ | 父 fiber 上的 `parent.fiber.effect` 包装子 fiber；unload 清 `_disposables` | 真用。动态 Host 半：`fiber.dispose()` 即停。agent-loop **另建** `FactoryOwnership`：fiber 卸载不够，还要 abort 在途 create/resume |
| `ctx.set` / `get` | 实现名是 `ctx.provide` / `ctx.get` / 属性代理。`ReflectService.provide` 写入 `@@store`（realm symbol）并 `notify` | dsh 几乎只说 `provide`/`get`。论文 `ctx.set` 这个名字在产品层消失 |
| `ctx.use` | 实现名是 `ctx.plugin` / Loader `entry.update` | dsh 启动几乎不手写 `ctx.plugin`；走 Loader 行。动态包例外：`group.ctx.plugin(guardedPlugin(...))` |
| isolate / intercept | `ctx.isolate(name, label?)`；Loader 行 `isolate:` / `intercept:`（`LocalRealm` `#id` 与 `GlobalRealm` `@label`） | **真用，不是装饰。** agent preset 把 `planMode`、`compaction` 等放进 entry-local realm（`apps/cli/config/agent-presets/code/agent.cordis.yml`）。论文的「空间轴」在 preset 组合里是活的 |
| inject 反应式 | `_checkImpl` + `_refresh`：缺依赖 → epoch `INACTIVE` → unload；依赖 uid 变 → 重启 | 真用。`missingServices` 把 PENDING 当合法（等服务出现）。可选能力用 `ctx.get` 而不是 inject（`sessionPersistence`、code runtime）——这是 dsh 对「声明即硬依赖」的扭曲 |
| Loader 条目 Definition 74 | `EntryOptions`：`id, name, isolate, intercept, config, disabled`（论文 `url` → 实现 `name`） | 真用。profile/bundle 是 Include patch 叠在空根上（论文有 Include/Group，**没有** profile/bundle 这两级产品名） |
| HMR Algorithm 10 | `vendor/hmr`；base bundle 默认挂 `@deepseek-ai/cordis-plugin-hmr` `root: ['.']` | 活的。本地修改 9/12 把精确配置监视与 `ignoreInitial` 补上。这是 Koishi 式时间可组合，不是 agent 自改代码 |
| Koishi §5.3 | 论文唯一生产案例 | dsh **不是** Koishi。同元框架、不同域词汇（session/tools/llm vs IM/adapter） |
| independence Def 60 | 无运行时检查 | 无。工具名冲突抛错（排他绑定，近 §6.2 exclusive），不证明交换 |
| inverse witness | 论文明确：作者义务，运行时不验证（§5.1.1） | 同。HMR 测试要求 dispose 后注册消失，这是工程探针，不是 𝔤∘𝑓 = id 的证明 |
| totality Def 69 | `Service` 构造即 `provide`，接近「声明的 p 都会装上」；函数插件可不 provide | 多数 Definition 包是类 Service（会 provide）。Consumer 插件（`tool-bash`）p=∅，满足空提供 |

论文 `waterfall`：**全文 0 处**。Cordis `EventsService.waterfall` 是元框架事件模式，不是论文核心词。dsh 把它做成产品扩展点（`agent/pre-step`、`tools/*`、`llm/stream`）。

---

## 3. 论文有、实现弱或没有的

含形式假设。

### 3.1 Algorithm 1 的 ∘ vs 实现 LIFO / 并发

- 论文 Algorithm 1：`inverse ← value ∘ inverse`，并写「𝑓 ∘ 𝑔 表示先跑 𝑔 再跑 𝑓」，同时又说「prepending ⇒ LIFO」。若 ∘ 真是「左操作数后执行」，则该赋值是 **FIFO**，与「LIFO / Theorem 16」自相矛盾。
- 单次 `Fiber.effect`：收集后 `.reverse()` 再串行 await → **LIFO**，对齐 Theorem 16 与正文，不对齐 Algorithm 1 的字面 ∘（若按「f after g」读）。
- `Fiber._unload`：`clear()` 虽 reverse，但 `Promise.all` **并发**跑顶层 disposer。论文 Algorithm 5 正文写 LIFO，同节后又写「fiber.dispose initiates a fiber's effects concurrently」。实现站在后一句，不站在前一句。
- 本地修改 6 **没有**把 unload 改成顺序 ∘；它加固的是：setup 前登记 wrapper、UNLOADING 拒绝新 effect、异步 cleanup 对 owner 可见。

**结论：** 论文承诺的「卸载 = 顺序逆操作」在 **一个 generator effect 内部**成立；在 **一个 fiber 的兄弟 effect 之间**不成立。dsh 的 `FactoryOwnership.dispose` 同样 `Promise.all`。

### 3.2 independence（Def 60）

Theorem 61/73 的前提。实现从不检查两个插件的 forward/inverse 是否交换。共享 `ctx.tools` / `ctx.sessions` 的注册在名字不冲突时看起来可交换，冲突时直接 throw（`service already registered`）——这是失败，不是独立。跨 fiber 的 session append、LLM 流、在途 tool call **不是** Γ 上的可逆操作（见 §6.1 emission）。

### 3.3 inverse witness

§5.1.1：callback 给 inverse，运行时不验证。dsh 同样。错误的 disposer（漏 unregister、双 dispose、在 UNLOADING 里再 `ctx.effect`）靠本地修改 6 的拒绝 + 测试，不靠演算。

### 3.4 no-fail / totality

- Theorem 73 **排除** failure：「Failure is excluded… genuine source of divergence」。实现有 `FAILED`，错误记在 `_error`，logger 吞掉，fiber 可停在 FAILED。
- dsh 动态路径把这个缺口补了一截：`startHostHalf` 失败则 `await fiber.dispose()`，不留 FAILED 挂件。主树 Loader 行失败仍可 FAILED（事务性 reconcile 会 rollback **候选**，见本地修改 8）。
- Def 69 totality：声明了 `provide` 却因 config 分支没装上的组件，会让「support set = ACTIVE fibers」在静默点失败。实现不检查。

### 3.5 形式演算的其余缺口

- 无 `≈` / `≃` 观察等价的运行时对应物。
- `ctx.plugin` 不是论文名字 `ctx.use`；`provide` 不是 `set`。映射在 Table 2 里，产品代码用实现名。
- 属性代理 Algorithm 6（undeclared access 抛错）存在；dsh 规范却要求可选服务走 `ctx.get`，**绕过**「声明才可读」——这是对空间轴的有意放松。

---

## 4. 实现有、论文没有的

这些是 **dsh/Cordis 产品词**，除非论文用了（它没用）。

| 机制 | 在哪 | 相对论文 |
| --- | --- | --- |
| **waterfall** | `EventsService.waterfall`；dsh：`agent/pre-step`、`agent/request`、`llm/stream`、`tools/pre-execute|execute|post-execute`、`fs/*-intent` | 论文 0 处。是事件组合，不是 revertible effect。监听者必须 `next()`，否则短路——这是产品契约 |
| **Session log / Model-visible ⟺ logged** | `dsh-session` 追加 `SessionEvent`；`deriveMessages()` | 论文 Γ 不包含持久日志。日志是 §6.1 的 emission：append 不可逆（fork/resume 是投影，不是 inverse） |
| **turn / step** | `agent-loop` 状态机 | 论文无 agent 调度。turn 跨多个 fiber 生命周期，卸载插件不会回放已结束的 turn |
| **capability seam** | Service Definition / Provider / Consumer 三角 | 近 §6.2 broker/exclusive，但是 **设计规范**，不是形式对象。论文 coeffect 是「一个 key 一个 provider」；seam 允许换 provider 而不改 Consumer |
| **dsh-scope** | `agent.ctx` 作用域层 | 论文 isolate 按 **服务名/realm**；scope 按 **agent 身份** 过滤事件与工具表。两套空间轴叠在一起 |
| **profile / bundle / patch** | `app-boot` + Include `applyEntryPatches` | 论文有 Include/Group；没有「空根 + 多层 patch」产品装配。本地修改 11 让后插入的行可被后续 patch 命中——上游做不到 |
| **FactoryOwnership** | `agent-loop` | 在途 agent 不是 fiber 的 tracked effect。卸载 factory 要额外 abort。这是论文边界外的补偿，不是 φ |
| **`!!js` / `disabled` 插值** | Loader；本地修改 15、18 | 论文条目有 `disabled` 布尔；没有对 loader context 求值的表达式 |
| **invariants / 100% 覆盖门** | 每包 `./invariant` | 论文无 |

---

## 5. vendor 18 处本地修改相对论文 / 上游

分类：构建面（不改语义）vs 生命周期/Loader（可能碰假设）。

| # | 内容 | 相对论文 |
| --- | --- | --- |
| 1 | HMR 去掉 i18n YAML | 无关 |
| 2–5, 10, 13, 16, 17 | package.json / tsconfig / `.ts` specifiers / tsdown / Node TS / `writeTask` 类型 / 发布 `src` / `@deepseek-ai` rescope | 构建与发布。不改演算。rescope 不改 `Symbol.for('cordis.*')` |
| **6** | fiber 生命周期加固：setup 前登记 wrapper；同步 setup 失败回滚；UNLOADING 拒绝新 effect；child 在 `internal/plugin` 前登记；`Fiber.update()` 返回 waterfall | **加强**「inverse 不得在自己没产生的状态上跑」。论文 Algorithm 1 用 `armed` 停迭代，**没有**禁止 UNLOADING 期注册。此条不破坏假设，收紧实现 |
| **8** | Loader/Include **事务性** reconcile：先 import 再 dispose；失败恢复旧插件；Group 并发启动后统一成败 | 对齐论文 §5.2「增量 reconcile + Theorem 73 最终配置决定静默态」，且比上游更接近「失败不留半树」。论文 Algorithm 10 是模块 reload 事务；此条把事务扩到 **配置树** |
| **9** | HMR 精确配置监视、Windows 短名、失败广播 | 工程。不改 effect 语义 |
| **11** | `applyEntryPatches` 导出；insert 后立刻进索引 | 论文 Include 没有 dsh 这种「空根 + 兄弟 patch 列表」。行为相对上游是修复，相对论文是产品扩展 |
| **12** | Include 子树变异串行化；HMR `ignoreInitial` | 修上游死锁。论文假设静默，没写 reentrant Group.update |
| **14** | Include 持久化写入重试 / teardown drain | §6.1 文件在边界外；这是 emission 的补偿，不是 Γ inverse |
| **15** | Lazy `internal/config`（port cordiverse#41） | 论文 Algorithm 4 在 refresh 时绑 config。延迟到 inject 激活后 resolve，避免「读尚未提供的服务」。符合空间轴，细节论文没写 |
| **18** | `disabled: !!js` 每次挂载对 loader ctx 求值 | 论文 `disabled` 是记录字段。表达式使 𝜏 依赖运行时 ctx，**静默态不再纯是配置树的函数**——这是对 Theorem 73「最终配置」最硬的一处偏离（仅此元数据字段） |

**总判：** 18 条里没有「拆掉 revertible effect / 拆掉 inject 刷新」的。会碰论文假设的主要是 **#18（disabled 表达式）** 和 **#6 未改的并发 `_unload`**（那是上游就有的，本地只是加固）。#8/#15 是往论文承诺靠，不是离开。

---

## 6. §1.2.2 harness 动机 vs dsh 实际

论文 §1.2.2 / §8：**动机与未来验证**，不是案例。点名的生产案例是 **Koishi §5.3**。

dsh 活的自指路径：

1. **组合平面（人写配置）：** profile → bundle patch → `cordis.patch.yml` → `--patch`。这是 Loader 编排，不是模型生成组件。HMR 对配置文件是活的（base bundle 默认挂 HMR）。
2. **模型平面：** `cordis` preset 挂 `dsh-tool-cordis`；web-app bundle 挂 `dsh-cordis-host-runner`。`cordis_define` **只记账**（语法检查，不 apply）。`cordis_run` 在 `cordis-dynamic` group 下 `ctx.plugin`，Host 半进 `node:vm`，Client 半要 **人按允许**（`cordis/request-run`）。失败 fiber 被 dispose。`cordis_stop` / `undefine` 走普通 `fiber.dispose()`。

这是不是 §1.2.2 的「持续、少人或无人监管地生成并替换自己的 harness 组件」？

| §1.2.2 要求 | dsh |
| --- | --- |
| 连续自修改 | 否。一次 tool call + 审批 |
| 少/无人类监管 | 否。Client 半强制审批；Host 半仍在人可见的会话里 |
| 替换 **harness 组件**（loop、session、provider） | 否。动态包装在 sandbox façade 里，whitelist `ctx.get/on/provide/effect` + `harness.defineTool`。不能卸 `agent-loop` 换一个 |
| 无时间可组合则必须整进程重启 | 动态包卸载 **不必** 重启进程——这一点论文的 temporal 轴是兑现的 |
| 故障自修改弄死恢复路径 | sandbox README 自己写：**不是 containment**，host-realm 函数仍是逃逸通道。故障包会被 dispose，但不是形式恢复保证 |

**结论：** `cordis_define` / `cordis_run` 是活的、可卸载的 **受限插件实验床**，用来演示「模型写的组件可以走同一套 fiber.effect」。它 **不是** 论文声称的自演化 harness，论文也没声称 dsh 是。把 dsh 写成 §5.3 第二案例会读错论文。

---

## 7. 评价（两分必须分开）

### 实现质量 **8 / 10**

加分：everything-is-a-plugin 做到了（loop、session、tools、llm 都是行）；注册几乎都是 effect（抽样未发现「挂上不卸」的产品路径）；Loader 事务与 HMR 配置监视有测试；preset `isolate` 是真空间轴；失败动态包不留 FAILED；不变量 + dispose 测试是工程上对 inverse 的替代。

扣分：fiber 级并发 unload；agent-loop 第二所有权平面；`node:vm` 沙箱自承不是隔离；`ctx.get` 可选依赖削弱声明式空间轴；产品概念（waterfall、log、seam、turn）厚，插件作者要同时懂两套词汇。

8 不是 9：并发 unload + 额外 ownership 说明「只靠 φ」在 agent 这种长任务上不够，产品自己也知道。

### 论文符合度 **6 / 10**

加分：Table 2 的 ctx / effect / fiber / inject / isolate / intercept / Loader / HMR 在 vendor 里都在，dsh 真用而不是文档装饰；子 fiber 是父 effect（`ctx.plugin`）；provide 变更会 refresh 依赖。

扣分：形式假设全部是作者义务；Algorithm 1 ∘ 与实现 / 论文后文不一致；FAILED 与 Theorem 73 的无失败前提并存；`disabled: !!js` 让静默态依赖运行时；dsh 最大的正确性机制（session log、waterfall、seam）论文里没有，不能用论文定理给它们背书。

6 不是 4：不是「贴了 Cordis 标签的普通 DI」。时间轴（卸载撤注册）和空间轴（inject + isolate realm）是真的。6 不是 8：不能说「dsh 实现了论文的 metatheory」。

---

## 8. 可被其他模型反驳的主张

1. **fiber `_unload` 的 `Promise.all` 违反 Algorithm 1。** 反驳：Algorithm 1 只管一个 iterator；§5.1.3 已写并发；LIFO 只保证嵌套 generator 内部。若反驳成立，符合度应上调，实现质量不自动上调。
2. **本地修改 6 改变了论文语义。** 反驳：只是把 `armed`/inertial 守卫收得更紧，upstream 缺口（setup 中 unload）论文算法也没处理。主张：这是符合度加分，不是偏离。
3. **dsh 的 `isolate:` 预设证明空间轴已「生产验证」。** 反驳：这是同进程、同作者的 preset 装配，不是 Koishi 那种开放插件生态；realm 数量少、全是一等公民服务。§5.3 的「独立作者只协调 coeffect」在 dsh 不成立。
4. **`cordis_run` 已经是 §1.2.2 的实例。** 本文主张 **否**。反驳路径：把「人审批的动态包」算作 self-evolution 的弱形式，则 §8 的「future validation」已经开始。即便如此，仍不是论文正文的案例，也不能替换 Koishi。
5. **session log 应算进 Γ，因此 turn 卸载不可恢复是论文失败。** 反驳：§6.1 把跨边界 emission 标成 idΓ。日志是故意在边界外。若把日志划进 Γ，inverse 必须能删 append——dsh 明确拒绝（append-only）。这是产品选择，不是实现漏了 φ。

---

## 给编排者的摘要

dsh **用**了 Cordis 的 fiber / `ctx.effect` / inject / isolate / Loader，不是空壳；实现质量 **8**，论文符合度 **6**。最锐错位：① Algorithm 1 顺序 ∘ vs fiber `Promise.all` 并发卸载（论文内部也不自洽）；② independence / inverse / no-fail 从未变成运行时；③ `cordis_define`/`run` 是审批过的沙箱插件，不是 §1.2.2 无人监管自演化。vendor 18 改大多是构建或加固；**#18 `disabled: !!js`** 是对「静默态 = 最终配置」最硬的一刀。waterfall、session log、seam、turn/step 是 dsh 自己的层，不要用论文定理给它们担保。
