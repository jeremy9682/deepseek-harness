# 交叉评审：GPT 5.6 Sol 对三份 dsh-vs-paper 独立报告

作者：GPT 5.6 Sol。对照：`dsh-vs-paper-fable5.md`、`dsh-vs-paper-gpt56-sol.md`（本席原稿）、`dsh-vs-paper-kimi-k3.md`。权威：`/tmp/cordis-research/paper.txt` 与 `/Users/zihan/Projects/deepseek-harness` 源码。争议句回原文，不接受转述。未提交。

三层仍分开：**论文形式模型 ≠ vendor Cordis ≠ dsh 产品**。Koishi 是论文点名生产案例（§5.3）；§1.2.2 / §8 是动机与 future validation，不是声称 dsh 已是案例。

**修订分数。** 实现质量 **8 / 10**（不改）。论文符合度 **5.5 / 10**（从本席原稿 6 下调）：三份都把「`Promise.all` vs Algorithm 1」当成最锐错位，但论文自己已经承认并发 dispose；更硬的裂缝是 Algorithm 5 Line 25 / §5.1.3 把 dependent wait **放在整段 recovery 之前**，实现却塞进 `ctx.provide` 的 inverse，且 `get` 不把 intercept 喂给 provider。

---

## 1. 共识

三条独立报告同向，且都能落到同一处源码或论文句。

1. **两套分数都是 8 与 6，且都要求分开读。** 8 不是「很符合论文」；6 不是「实现差」。dsh 是 Cordis 上的产品，不是 §3–§5 的 reference implementation，也不是 §1.2.2 的验证实验。
2. **Koishi 才是案例；dsh 不是。** §5.3 / §8：「The Koishi case study validates the design of Cordis」；「a compelling direction for **future validation** is self-evolving agent harnesses (Section 1.2.2)」；「Applying Cordis in such a setting **would** validate…」。
3. **注册走 `ctx.effect`，依赖走 `inject`，服务走 `provide`，preset 用 `isolate`。** 抽样：`AgentLoop` 两个 `ctx.effect`；`tools.register` → `ScopedLayers.effect` → `ctx.effect`；`startHostHalf` → `group.ctx.plugin`。不是空壳 DI。
4. **单次 `Fiber.effect` 内部是 LIFO；纤维级 `_unload` 是 `Promise.all`。** `fiber.ts:431` `splice(0).reverse()` 串行；`fiber.ts:676` `await Promise.all(this._disposables.clear().map(...))`；`utils.ts:27-30` `clear()` 先 `reverse()` 再交出数组。dsh 的 `FactoryOwnership.dispose` 再 `Promise.all` 一层（`agent-loop/src/index.ts:85-88`）。
5. **independence / inverse witness / 观察等价 `≃` 运行时不检查。** 论文 §5.1.1 自己把见证写成作者义务。HMR-safety 只证明「dispose 后注册消失」。
6. **`cordis_define` 不 apply；`cordis_run` 是会话级沙箱挂载，不是持续少监督地换宿主脊柱。** `define` 只记账；`run` 进 `cordis-dynamic` group；`startHostHalf` 失败则 `await fiber.dispose()`；`node:vm` 自承「is not containment」（`sandbox.ts` 文件头）。
7. **session log / waterfall / capability seam / turn·step / dsh-scope 是产品词。** 论文全文 0 处 `waterfall`。日志是 §6.1 emission，卸载插件不收回已写入的 `tool/call`。
8. **vendor 18 处本地修改没有拆掉 effect 跟踪或 provide→notify。** 真偏离集中在 #6 重入硬化、#8 事务回滚、#11 overlay 索引、#12 串行化、#15 惰性 config、#18 `disabled: !!js`。并发 `_unload` 是上游就有的。
9. **演算无 realm，实现有 realm。** preset 强制 `isolate:`（`standard` / `code` / `cordis` 的 `agent.cordis.yml`）。Theorem 59–73 不能直接读到带 realm 的产品树。

---

## 2. 我反对他们的点

每条先引他们的主张，再引源码或论文。反对的是过读或权重，不是他们指出的文件位置。

### 2.1 Kimi：把产品面 HMR 写成「活的」

Kimi 对照表：

> HMR Algorithm 10 | `vendor/hmr`；base bundle 默认挂 `@deepseek-ai/cordis-plugin-hmr` `root: ['.']` | **活的。**

**反驳。** base 插入是真的（`packages/bundle/base/cordis.patch.yml:19-22`）。产品面关掉也是真的：

- web：`packages/bundle/web-app/cordis.patch.yml:21-23`，注释「TODO: Re-enable shared HMR for Web after its reload lifecycle is tested」，`- id: hmr` / `disabled: true`。
- headless：`packages/bundle/headless/cordis.patch.yml:12-15`，「The shared module-reload HMR row stays off」。

web 另挂的 `client-hmr`（同文件 `:142-143`）是浏览器客户端包重载链，不是论文 §5.2.2 的模块图 HMR。Kimi 在 §6 又写「HMR 对配置文件是活的（base bundle 默认挂 HMR）」——把 **base 插入** 和 **产品默认开启** 焊在一起。论文把 HMR 当 loader 一等能力；dsh 产品默认走的是「关模块根 + 启动器补 config-only」，见 2.2。

### 2.2 Fable：把 config-only HMR 说成「web 面改挂」

Fable 覆盖表：

> `apps/cli/src/profile-boot.ts` | web 面关掉模块 HMR 后仍挂 config-only HMR

**半对，归属错。** 补挂不在 web bundle，在 CLI 启动器对**任何** `ctx.get('hmr') === undefined` 的 composition：

```279:283:apps/cli/src/profile-boot.ts
      if (ctx.get('hmr') === undefined) {
        if (ctx.get('timer') === undefined) {
          await ctx.loader.create({ name: '@deepseek-ai/cordis-plugin-timer' })
        }
        await ctx.loader.create({ name: '@deepseek-ai/cordis-plugin-hmr', config: { root: [] } })
      }
```

`root: []` 是 watch-only、无模块根。web 与 headless 都走这条路。这兑现的是「用户 `cordis.patch.yml` 可热更」，不是论文 Algorithm 10 的模块 reload。本席原稿把「产品面关掉模块 HMR」说对了，但若读成「没有 HMR」则过绝对——见 §3.3。

### 2.3 三份都把「`Promise.all` vs Algorithm 1」当成最锐错位；Kimi / Fable 还把它写成对 Theorem 16 的直接违反

Kimi：

> 最锐的错位：论文 Algorithm 1 把 inverse 折成顺序 LIFO 复合；实现里单次 `ctx.effect` 是 LIFO，fiber `_unload` 是并发。

Fable 可反驳主张 1：

> `Fiber._unload` 的 `Promise.all` 使 dsh 默认走 Corollary 21（需 independence），而非常用路径 Theorem 16（无条件 LIFO）。

**反驳权重，不反驳事实。** `_unload` 确是 `Promise.all`。但论文 §5.1.3 **已经选择并发**，并以此为理由规定 wait 的位置：

> The wait sits ahead of the whole recovery rather than inside one of the inverses being waited on, since fiber.dispose initiates a fiber’s effects concurrently and a wait placed within one of them would leave the rest unordered.

Algorithm 5 Line 25：

> `await all(notify(fiber.ctx, provided(fiber)).map(f ↦ f.await()))` ▷ drain dependents

然后才 `await fiber.dispose()`。

实现把 wait 放进 **`ctx.provide` 的 inverse 内部**：

```297:303:vendor/cordis/src/reflect.ts
      return async () => {
        delete this.store[key]
        const fibers = this.notify([name])
        await Promise.allSettled(fibers.map(fiber => fiber.await()))
        // ensure self access before dependencies cleanup
        delete this.ctx.fiber.store![name]
      }
```

离开 ACTIVE 时 `_updateState` 已 `notify`（`fiber.ts:588-594`），依赖方可能已经开始 unload；非 provide 的 sibling 与这段 wait **并行**（`_unload` 的 `Promise.all`）。这正是论文说「不要把 wait 放进正在被等待的 inverse」的那种布局。

所以：并发 sibling dispose 是 **§5 实现叙述 vs Algorithm 1 伪代码** 的裂缝，上游就有，本地修改 #6 没引入。真正打到论文自己写下的约束的，是 **L-Unload wait 的位置**。本席原稿 §3.4 写过这条；Fable §3.4 也写了「塞进 provide 的 inverse」。Kimi 几乎只打 Algorithm 1 / `Promise.all`，把更硬的那刀放轻了。符合度不该因为「论文承认并发」上调；该因为「论文承认并发 *并因此要求 wait 在 recovery 前*，实现反着做」下调。

Corollary 21 仍然适用：无 independence 时，并发顶层 disposer 没有 Theorem 16 的无条件保证。但把整条故事收成「实现选了 Corollary 21」会漏掉 Algorithm 5 已经写好、实现没做的那半。

### 2.4 把 `cordis_define` / `cordis_run` 读成接近 §1.2.2（Kimi 反驳路径 4；任何「Host 半无审批即自演化」）

Kimi 可反驳主张 4：

> 反驳路径：把「人审批的动态包」算作 self-evolution 的弱形式，则 §8 的「future validation」已经开始。

论文 §1.2.2 原句：

> A future harness may generate and deploy modifications to its own components while continuously serving requests. … Because these modifications occur continuously and with limited or no human oversight, dynamic composability becomes indispensable.

§8：*future validation*；*would validate*。

**反驳。** 源码不是这个对象。

- `cordis_define`：语法预检 + 不可变 Package，**不** `apply`（`tool-cordis` README；host-runner README「`define` only records」）。
- `dsh-tool-cordis`：**不在任何随产品发布的树里**（`docs/tool-catalog.md` 原文 “Not in any shipped tree (a deliberate opt-in)”）。它出现在 `apps/cli/config/agent-presets/cordis/agent.cordis.yml:245-246`、`examples/headless-agent/advanced.cordis.yml`、测试脚手架。Kimi 写「cordis preset 挂 tool-cordis」是真的，但不能从 preset 行推出「默认 dsh 进程能被模型 `cordis_*`」。
- web-app 挂 `cordis-host-runner`（`web-app/cordis.patch.yml:102-103`），没有工具面；Client 半要人按允许（`cordis/request-run`）。
- `startHostHalf` 撞 `already registered` 时教模型先 `cordis_stop` **先前的动态包**，不是停 `dsh-agent-loop`（`lifecycle.ts:36-40`）。
- 定义在进程内存；「DSH 重启即丢失」（host-runner README Storage stance）。

「own components」若包含 loop / session / Loader，这条路径没碰到。若只包含会话私有动态包，时间轴上 fiber.dispose 是真的——这是机制演示，不是 §1.2.2 的持续少监督自演化。本席原稿「活的但不是默认产品」成立；Fable「不是活的 §1.2.2」成立。Kimi 的弱形式反驳把 §8 的反事实提前兑现，不接受。

### 2.5 Fable：论文 intercept ≠ `ctx.intercept` 的可反驳路径，把 Config merge 当成 metadata 幺半群就够了

Fable 可反驳主张 3：

> Table 2 把 `intercept(k,ν)` 映射到 `ctx.intercept`；Config merge 可视为 metadata 幺半群的一种。需要：指出 get 路径是否把 intercept 表喂给 provider 函数。

**反驳「视为一种就够」。** 论文 Definition 31：

> `get = (k, μ) ↦ (ι, σ) ↦ σ(k)(μ ⊕_k ι(k))`

`σ(k)` 是 **metadata → value 的 provider 函数**。§5.1.2：

> @@intercept is consulted only when a binding is accessed, adjusting how it is used rather than what it resolves to.

实现 `ReflectService.get` / `_getImpl`（`reflect.ts:233-243`）走 `@@isolate` → `@@store`，返回已存的 value，**不**把 intercept 传入 provider。`ctx.intercept`（`context.ts:141-144`）派生 child context，把表项当 **插件 Config**；真正消费在 `Service[symbols.resolveConfig]`（`service.ts:86-101`）和 logger 的同构合并。这是加载期配置拦截，不是读时 `σ(k)(μ ⊕ ι(k))`。Table 2 对上了名字；Definition 31 的 get 型没对上。dsh 产品几乎不用这条当 cross-cutting 访问控制（§6.3 那种）。Fable 自己已经写出 get 路径的探针——那个探针否决了「Config merge 就算实现了 intercept」。

### 2.6 Kimi：#8「往论文承诺靠」说满了

Kimi：

> #8/#15 是往论文承诺靠，不是离开。

**反驳 #8。** 论文 Theorem 73 假设编排步成功、failure 排除在合流之外。#8 让失败候选回滚、O-Insert 可逆。这是工程上更稳，不是更像演算：演算的编排步一旦插入就在 trace 里。#15（inject 激活后再解析 config）对齐空间轴，我同意「往空间承诺靠」。#8 是「比演算更能 quiesce」，与本席原稿、Fable 同向；Kimi 把事务回滚读成符合度加分，过了。

---

## 3. 我改口的点

相对本席原稿 `dsh-vs-paper-gpt56-sol.md`。

### 3.1 Algorithm 1 字面 ∘ 是 FIFO，正文说 LIFO——论文内部先打架

原稿把 Algorithm 1 当成「顺序 LIFO」。Fable / Kimi 指出：论文写 `f ∘ g` 为「先跑 g 再跑 f」，赋值 `inverse ← value ∘ inverse` 按该定义是 **FIFO**，同时又说「prepending ⇒ LIFO」。实现 `push` + `reverse()` 对齐 Theorem 16 与正文，不对齐字面 ∘。

**改口。** 接受。这是论文内部裂缝，不是 dsh 私自改的。符合度不因「实现选了 LIFO」加分——实现选的是 Theorem 16，不是 Algorithm 1 的字面赋值。

### 3.2 #18 `disabled: !!js` 是对 Theorem 73「静默态 = 最终配置」最硬的本地刀

原稿把 #18 写成「disabled 变成对 loader context 的 coeffect」。Kimi 把它升成 18 条里最硬的一刀。

**改口，升权。** `vendor/README.md` #18：表达式在每次 mount 决策对 loader ctx 求值；只有这一个元数据字段可插值。论文 `disabled` 是记录字段。静默态因此不只是配置树的函数。#6 未改的并发 `_unload` 是上游的；#18 是 dsh 自己加的、会碰 Theorem 73 读法的偏离。

### 3.3 模块 HMR 关了，不等于「没有 HMR」

原稿可反驳主张 4 的主句过硬，容易读成热更新死了。Fable 指出 profile-boot 的 fallback。

**改口。** 精确说法：web / headless **关掉模块根 HMR**；启动器在没有 `hmr` 服务时补 `root: []` 的 config-only 实例；用户 patch 层仍可热更（Include + 本地修改 9/12）。论文当作一等公民的 **模块** 热替换仍不是产品默认。`client-hmr` 不计入这条。

### 3.4 `cordis` preset 是一等 opt-in，不是「用户自己打一行 patch」

原稿：「用户/示例 patch 一行就能打开工具」。Kimi：cordis preset 挂 `dsh-tool-cordis`。

**改口，软化。** opt-in 包括受支持的 agent preset（`apps/cli/config/agent-presets/cordis/agent.cordis.yml`），不是只有裸 overlay。结论不变：随产品发布的 **进程树**（base / web-app / headless）仍没有 `dsh-tool-cordis`；没有工具面，模型不能 `cordis_define` / `cordis_run`。web 有 runner + UI，没有工具。

### 3.5 FAILED 重入：`Fiber.update()` 清 `_error` 比「notify 再 `_reload`」更具体

原稿写 epoch 打成 `INACTIVE` 后，依赖 notify 可再 `_reload`。Fable：`Fiber.update()` **清 `_error` 再 restart**。

**改口，采用 Fable 的更窄路径。** `fiber.ts:739-745`：非 ACTIVE 时 `this._error = undefined`，再 `_setEpoch(INACTIVE)` + `_refresh()`。论文 §4.3.4 / L-Raise：失败纤维不从同一环境 L-Begin。实现允许从 FAILED 被 `update()` 拉起来。`startHostHalf` 失败则 dispose，比论文更狠，也因此没有「FAILED 挡在那里」的演算对象。

### 3.6 同步 generator 不看 Algorithm 1 的 guard——原稿这条成立，他们没打

`fiber.ts:378-382` 同步 iterator：`while (true) { const result = iter.next(); safeCollect(result.value); if (result.done) return }`，**不**查 `runner.epoch`。只有 async iterator 在 `next()` 前查（`:390`）。Algorithm 1：`while guard()`。L-Divert / 迭代边界中断对同步 `𝔈_Γiter` 缺了。Fable / Kimi 未把这写成独立缺口。不改口；补进交叉结论，作为本席保留、他们漏看的一条。

---

## 4. 仍未决

需要复现、约定或论文修订，交叉评审不能判死。

1. **实践中并发 unload 是否仍近似 LIFO。** `clear().reverse()` 只定启动序；同步 disposer 可能看起来像 LIFO。缺一个：两插件、异步 disposer、无声明依赖、卸载后共享可变状态损坏的复现（Fable 主张 1）。有复现则符合度再下；无复现则工程风险低于形式缺口。
2. **§1.2.2「own components」的外延。** 若只含动态包，Host-only `cordis_run` + `fiber.dispose` 已是机制级演示。若含 `dsh-agent-loop` / `dsh-session` / Loader，则明确未兑现。论文没定义这个名词的外延。
3. **session log 是否算进 Γ。** 三份都依 §6.1 划到 emission。若有人把「模型上下文」算进环境，卸载后 log 里仍能看见已删工具的调用，就违反「completely revert the shared environment」。这是环境定义，不是漏了 φ。
4. **#6 UNLOADING 拒登记：符合度加分还是惯性语义变化。** 论文 Algorithm 1 用 `armed` 停迭代，没有禁止 UNLOADING 期注册。Kimi 主张加分；Fable 主张 5 说它改了「PENDING/LOADING 仍可登记」的故事。源码：`fiber.ts:420-421` 只拒 `UNLOADING`；PENDING 仍可登记。加分还是偏离取决于「论文漏写的重入洞」算不算规范。
5. **Config-merge intercept 能否算 Definition 31 的合法实现。** Table 2 对名字；get 型不对。若作者把「metadata 幺半群」收成「Config merge」，论文要改 Definition 31 的 `σ(k)(μ ⊕ ι(k))`。在改之前，按现稿判：未实现读时 interception。
6. **同步 generator 缺 guard 在产品里有没有实例。** 抽样插件多为 `() => disposer` 或短 `function*`。若 apply 几乎从不用长同步 iterator，这是退化缺口；若有插件 yield 之间做重活，就是活缺口。未穷尽 `packages/` 的 generator effect。

---

## 5. 修订后的分数

| 轴 | 三份原稿 | 本交叉 | 含义 |
| --- | --- | --- | --- |
| **实现质量** | 8 / 8 / 8 | **8 / 10** | 作为插件化 agent 产品：纪律、Loader、seam、session log、生命周期硬化 |
| **论文符合度** | 6 / 6 / 6 | **5.5 / 10** | 作为 §3–§5 模型的实现 / 验证：假设与保证有没有落地 |

### 实现质量 8（不改）

加分不变：everything-is-a-plugin 是真的；注册经 `ctx.effect`；Consumer 等 `inject`；preset `isolate`；#6/#8/#12 让失败和重入能停稳；动态失败不留 FAILED 纤维；HMR-safety / invariant 是工程上对 inverse 的替代。

扣分不变：纤维级并发 unload；`FactoryOwnership` 第二所有权平面；vm 不是 isolation；模块 HMR 产品面关掉；自演化是 opt-in 侧舱。config-only fallback 避免「热更新死了」，但不够把 8 推到 9——9 需要宿主脊柱可在线替换，而不是侧舱 + 重启核心包。

不因「论文承认并发」给实现加分；也不因 L-Unload wait 位置给实现减分——那是符合度，产品仍然能卸干净注册。

### 论文符合度 5.5（从 6 下调）

切片修订（相对本席原稿 §7）：

| 切片 | 原稿 | 修订 | 原因 |
| --- | --- | --- | --- |
| vendor 对 §5 核心库 | 7.5 | **6.5** | Table 2 主干仍在。下调：L-Unload wait 在 provide inverse 内，与 §5.1.3 自己写的「ahead of the whole recovery」相反；`get` 不实现 Definition 31；同步 `_execute` 不看 guard |
| vendor 对 §5.2 loader/HMR | 7 | **6.5** | 调和 / realm 在；产品默认关模块 HMR，只留 config-only。#18 让静默态依赖运行时 ctx |
| dsh 对「一切皆 component」 | 8 | **8** | 不改。loop 也是插件 |
| 形式假设 | 4 | **4** | 不改。作者义务 + 测试抽检 |
| dsh 对 §1.2.2 / §8 | 3 | **3** | 不改。活的 opt-in 原型；cordis preset 是一等入口，仍不是已交付自演化 |

综合从 6 落到 **5.5**：不是「贴了 Cordis 标签的普通 DI」（时间轴撤注册、空间轴 inject+isolate 是真的），也不能维持「vendor 核心 7.5、综合 6」——那一档把论文已承认的并发 dispose 当成开脱，漏算了论文紧接着写下的 wait 位置约束。

拒绝 7：independence / 见证 / 顺序 ∘ / no-fail / 无 realm 演算，五条形式假设仍软；§1.2.2 未兑现。拒绝 5：Table 2 符号层和 dsh 对原语的真实使用还在。

**不要把 8 读成「很符合论文」，也不要把 5.5 读成「实现差」。**

---

## 给编排者的摘要

三份都给了实现质量 8、论文符合度 6，三层分离和「dsh 不是论文案例」同向。交叉后：**8 / 5.5**。仍在打的架：① L-Unload 的 `fiber.await()` 在 `reflect.ts` provide inverse 里，不在 Algorithm 5 Line 25 的 recovery 之前——这比 `Promise.all` vs Theorem 16 更硬；② 产品面模块 HMR 是关的，config-only 由 `profile-boot.ts` 补挂，Kimi「HMR 活的」过满；③ `cordis_*` 是 preset/示例 opt-in，不是 §1.2.2；④ 论文 intercept 的 get 型（`σ(k)(μ ⊕ ι(k))`）实现里没有。未决：并发 unload 的实践损坏复现、「own components」外延、log 是否进 Γ、#6 算加分还是改语义。
