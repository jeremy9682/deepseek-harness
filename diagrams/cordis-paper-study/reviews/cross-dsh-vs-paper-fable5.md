# 交叉评审：dsh 源码 vs Cordis 论文（Claude Fable 5）

对象：独立评审 `dsh-vs-paper-fable5.md`（本席）、`dsh-vs-paper-gpt56-sol.md`、`dsh-vs-paper-kimi-k3.md`。权威：`/tmp/cordis-research/paper.txt` 与 `/Users/zihan/Projects/deepseek-harness` 源码。争议句均回原文 / 源码，不接受转述。未提交。未把 dsh 写成论文案例。

**修订后分数。** 实现质量 **8 / 10**（不变）。论文符合度 **6 / 10**（不变；权重改了：并发 `_unload` 是论文自己承认的，真正硬缺口是 Algorithm 5 Line 25 的 wait 位置、intercept 读路径、§1.2.2 未兑现）。

---

## 共识

三份独立报告在下列条目上同向，且都能落到同一段源码或论文原文。

1. **分数同为 8 / 6。** 实现质量与论文符合度必须拆开。8 不是「很符合论文」，6 不是「实现差」。dsh 是 Cordis 上的 Koishi 类应用框架，外加一块未默认启用的自修改工具；不是演算的 reference implementation，也不是 §1.2.2 的验证实验。
2. **三层分开。** 论文形式模型 ≠ vendor Cordis ≠ dsh 产品。Koishi 是 §5.3 唯一点名生产案例。§1.2.2 原文 *“A future harness may generate and deploy modifications to its own components while continuously serving requests.”*；§8 原文 *“a compelling direction for future validation”* / *“Applying Cordis in such a setting would validate…”*。没有人把 dsh 写成论文案例。
3. **Table 2 主干在 vendor 里，dsh 真用。** `ctx.effect` / `provide` / `inject` / `fiber.state` / `isolate` / `notify` / inertia 互链 / Loader 条目都在。注册纪律写在 `AGENTS.md`，抽样插件落到 `ctx.effect`（`tools.register` → `ScopedLayers.effect`；`AgentLoop` 两个 `ctx.effect`）。没有另写一套插件生命周期。
4. **单次 `ctx.effect` 内部是 LIFO。** `fiber.ts` `disposables.splice(0).reverse()` 后串行 `then`。这对齐 Theorem 16 与 Algorithm 1 正文「prepending ⇒ LIFO」，不对齐 Algorithm 1 字面 `f ∘ g` =「先跑 g 再跑 f」的 FIFO 读法（Fable / Kimi 都指出这篇内部打架）。
5. **fiber `_unload` 是 `Promise.all`。** `fiber.ts:676`：`await Promise.all(this._disposables.clear().map(...))`。`DisposableList.clear()` 虽 `reverse()`（`utils.ts:27–30`），顶层 sibling 同时启动。dsh 本地修改 #6 **没有**把它改回顺序 ∘。`FactoryOwnership.dispose` 再 `Promise.all` 一层 live agents。
6. **形式假设运行时不检查。** inverse 见证是作者义务（§5.1.1）；independence 无检查器；`≃` 无运行时对象。HMR-safety 测试只证明「dispose 后注册消失」。
7. **`cordis_define` / `cordis_run` 不是 §1.2.2。** `define` 只记账、不 `apply`；`run` 挂在编程创建的 `cordis-dynamic` group 下；Client 半要人批；`sandbox.ts` 自承 *“is not containment: host-realm helper functions remain an escape route”*；不能替换 `agent-loop` / Loader 脊柱。活的受限实验床，不是持续、少监督的自演化。
8. **session log / waterfall / seam / turn·step 是产品层。** 论文 `waterfall` 全文 0 处。日志是 §6.1 emission（append-only，卸载不删已写入的 `tool/call`）。不要用论文定理给它们背书。
9. **vendor 18 处没有拆掉 effect 跟踪或 provide→notify。** 构建面（1–5、7、10、13、16、17）不碰语义。真偏离在 #6/#8/#11/#12/#15/#18，方向几乎都是失败/重入/overlay 下仍能停稳。
10. **`startHostHalf` 失败即 `await fiber.dispose()`**（`lifecycle.ts:29–32`），不留 FAILED 纤维。比论文 L-Raise 更狠，也因此没有「失败纤维挡到编排器退休」的演算对象。

---

## 我反对他们的点

每条先引对方主张，再引源码或论文。

### 1. Kimi 把产品面 HMR 写成「活的」，没切开模块热替换与配置监视

Kimi §2：「HMR Algorithm 10 … **活的**。本地修改 9/12 … 这是 Koishi 式时间可组合」。

源码分层是：

- `dsh-base` **插入** `@deepseek-ai/cordis-plugin-hmr`，`root: ['.']`（`packages/bundle/base/cordis.patch.yml:19–22`）。
- web-app：**关掉**同一行，注释写 *“TODO: Re-enable shared HMR for Web after its reload lifecycle is tested.”*（`packages/bundle/web-app/cordis.patch.yml:21–23`）。
- headless：同样 `disabled: true`，注释写 *“The shared module-reload HMR row stays off; the launcher's watch-only fallback still keeps the user patch layers live”*（`packages/bundle/headless/cordis.patch.yml:12–15`）。
- CLI `profile-boot.ts:272–283`：组合树里没有 `hmr` 服务时，再 `loader.create` 一个 `config: { root: [] }` 的 **watch-only** 实例，专门盯用户 patch，不监视模块根。

论文把 HMR 当 loader 一等能力（§5.2.2 / Algorithm 10）。dsh 产品默认路径是：**模块热替换关着；配置层监视靠 fallback 活着。** Sol 写对了。Kimi 的「活的」会让人以为 Koishi 式源码 HMR 是 web/headless 默认故事。

### 2. Kimi 把 `#18 disabled: !!js` 写成对 Theorem 73「最硬的一刀」——过重

Kimi 摘要：「**#18 `disabled: !!js`** 是对「静默态 = 最终配置」最硬的一刀。」

源码：`vendor/loader/src/config/entry.ts:101–107` 确实每次对 **loader context** 求值 `!!js`。论文 `disabled` 是布尔退休旗（§5.2 字段分派：*“disabled — unloads the fiber when set and reloads it when cleared.”*）。这是真偏离。

过重之处：随产品发布的用法是 `process.platform === 'win32'` 这类进程内常量（`dsh-base` 若干行），不是随 inject 服务抖动的 coeffect。Theorem 73 的「最终配置」若把表达式本身算进配置树，对平台旗求值仍是该进程上的纯函数。比它硬的是下面第 4 条：Algorithm 5 把 wait 放在 **整段 recovery 之前**，实现塞进 `provide` 的 inverse，且与非 provide sibling **并发**。#18 是配置求值时机问题，不是时间维顺序保证的缺口。

### 3. Sol 把 `ctx.intercept` 的 Config merge 当成 Definition 31 的可接受实现——太慈善

Sol 可反驳主张 3 的反驳点：「Table 2 把 `intercept(k,ν)` 映射到 `ctx.intercept`；Config merge 可视为 metadata 幺半群的一种。」

论文 Definition 31：`get(k, μ) = σ(k)(μ ⊕ₖ ι(k))`——**provider 是 metadata → value 的函数**，get 时把声明元数据与 context 元数据合并后再调用。§5.2 还写 intercept「*consulted at read time and needs no reload*」。

实现：

- `reflect.get`（`reflect.ts:233–235`）只做 isolate → store，**不读** `@@intercept`。这其实对齐论文 **Algorithm 2** 的 `get`（同样不碰 intercept），不对齐 Definition 31。
- `ctx.intercept`（`context.ts:141–144`）把 config 挂到派生 context 的 intercept 表。
- 真正消费它的是 `Service[symbols.resolveConfig]`（`service.ts:86–101`）：把祖先 intercept **merge 进插件 Config**，发生在 `_reload` 绑 config 时，不是 get 路径。

Config merge 确有幺半群味道，但论文的 intercept 是 **读时、作用于 provider 函数**；实现是 **加载时、作用于插件配置**。dsh 几乎不当它做 §6.3 那种跨切访问控制。Sol 的慈善读法会抹掉这条 Table 2 名义对齐、操作语义不对齐。本席原报告这条不改口。

### 4. Kimi 把「cordis preset 挂了 tool-cordis」写成模型平面已在产品里，漏了 shipped tree

Kimi §6：「模型平面：`cordis` preset 挂 `dsh-tool-cordis`；web-app bundle 挂 `dsh-cordis-host-runner`。」事实都对，合成图不对。

- `docs/tool-catalog.md` 明文：`dsh-tool-cordis` *“Not in any shipped tree (a deliberate opt-in)”*。
- web-app 只插入 `cordis-host-runner`（`web-app/cordis.patch.yml:102–103`）和 client-runner / ui-cordis；**没有** tool-cordis 行。没有模型工具，host-runner 不会把 `cordis_define`/`run` 交给会话模型。
- `apps/cli/config/agent-presets/cordis/agent.cordis.yml:245–246` 才挂 tool-cordis——这是**可选 preset**，不是 web/headless 默认树。

Sol 写对了：「未默认启用 ≠ 未实现」，也写对了「默认 dsh 进程不能被模型 `cordis_define`」。Kimi 的并列表会让人以为打开 web 就有自演化工具。

### 5. Kimi 把本地修改 #6 写成「符合度加分、不破坏假设」——只对了一半

Kimi 可反驳主张 2：「只是把 `armed`/inertial 守卫收得更紧……这是符合度加分，不是偏离。」

#6 堵住的重入洞论文 Algorithm 1 确实没写，UNLOADING 拒登记（`fiber.ts:420–422`）让 inverse 不在自己没产生的状态上跑——这是加固。

但 Algorithm 1 的守卫是 **`armed` 旗**，不是「UNLOADING 禁止新 effect」。PENDING 可登记、UNLOADING 拒绝、并发 teardown 可 join，都是相对算法的**额外调度语义**。它**没有**把 `_unload` 改回顺序 ∘，也**没有**把 wait 挪到 Algorithm 5 Line 25 的位置。把 #6 算符合度加分，会掩盖「加固的是工程重入，不是演算顺序」。本席原判：补洞，不补 LIFO；不改口。

---

## 我改口的点

### 1. 纤维级 `Promise.all` 不是 dsh / vendor 私自背叛 Theorem 16——论文 §5.1.3 已经承认并发

本席原稿把最锋利错位写成「`Promise.all` 不是 Theorem 16 / Algorithm 1 的顺序 LIFO」，语气像实现偷偷并行。

论文原文（§5.1.3，约 L3107–3108）：

> *“The wait sits ahead of the whole recovery rather than inside one of the inverses being waited on, since fiber.dispose initiates a fiber’s effects concurrently and a wait placed within one of them would leave the rest unordered.”*

同一节 Algorithm 5 正文仍写 *“unload recovers all tracked effects in LIFO order”*（L3034），Line 25 把 `await all(notify(...).map(f => f.await()))` 放在 `await fiber.dispose()` **之前**。所以：论文内部 Algorithm 1/5 的 LIFO 叙事 vs §5.1.3 的并发承认，**先打架**；vendor 站在后一句。Sol / Kimi 都点了这句。本席原稿权重偏了。

**改口后的硬缺口**不再是「并发本身」，而是：**论文正因为并发，才要求 wait 在整段 recovery 之前；实现把 wait 放进 `ctx.provide` 的 inverse 里**（`reflect.ts:297–302`），非 provide sibling 与这段 wait 一起被 `Promise.all` 拉起。这才是 Algorithm 5 Line 25 被打破的方式。Sol §3.4 比本席原稿更准；本席采纳。

### 2. `cordis_*` 的「活」要加上 shipped-tree 限定

本席原稿写「活的路径」时列了 `cordis_define`/`run`，没把「不在任何随产品发布的树里」写成一等事实。Sol 用 `docs/tool-catalog.md` 钉死 opt-in。改口：机制活着、preset `cordis` 能打开；**默认 web/headless/standard 进程里模型看不见这五个工具。** 这强化「不是 §1.2.2」，不削弱「不是死代码」。

### 3. 同步 generator 不咨询 Algorithm 1 的 `guard`

Sol 可反驳主张 5。源码：`_execute` 里 `Symbol.iterator` 回路（`fiber.ts:375–382`）**不看** `runner.epoch`；只有 `Symbol.asyncIterator` 在 `next()` 前查 `if (runner.epoch !== oldEpoch) return`（L390）。本席原稿只写了「epoch 变则 async iterator 停」，漏了同步退化。采纳：L-Divert 对同步 `𝔈_Γiter` 不成立。实践上多数 dsh 插件是 `() => disposer` 或短同步 generator，所以不抬符合度扣分，但对比 Algorithm 1 必须写上。

### 4. `Fiber.update()` 从 FAILED 重入——Sol 的「notify 后再 `_reload`」与本席「清 `_error` 再 restart」是同一缺口的两条入口

两条都对。`update()` 在 `state !== ACTIVE` 时清 `_error`、epoch=`INACTIVE`、再 `_refresh()`（`fiber.ts:739–745`）。失败纤维 uid 仍在（Kimi 对），可以从同一环境再 L-Begin。论文 §4.3.4 / Theorem 73 排除 failure 为真正分歧。本席不改结论，只承认 Sol 的 notify 路径是另一条重入，不是互斥叙事。

### 5. 本地修改让纤维「更并行」——这句话过重

原稿：「本地修改让 Loader 比论文更事务化，纤维 unload 比论文更并行——两个方向都离演算更远。」

#8/#12/#15 让 Loader 比论文更事务化：保留。纤维并发是 **上游 Cordis v4 就有的**，#6 把它硬化成可 join，不是 dsh 引入并行。改口：离演算更远的是 wait 位置 + 可 join 的并发 teardown，不是「dsh 把 LIFO 改成并行」。

---

## 仍未决

需要复现、约定或论文修订，三席现在打不成。

1. **实践中顶层 sibling 的完成序是否仍近似 LIFO。** `clear().reverse()` 只定启动序；同步 disposer 可能看起来像 LIFO。缺：两个无声明依赖、异步 disposer、卸载后共享可变状态损坏的复现。有了才能决定符合度该停在 6 还是上到 7 的「vendor §5 切片」。
2. **「own components」包不包括 `dsh-agent-loop` / `dsh-session`。** 若包，则 `cordis_run` 明确不是 §1.2.2。若不包（只要求「模型能挂可卸载的 Cordis 组件」），Sol 的弱形式成立，符合度的 §1.2.2 切片可以从 ~3 抬到 ~4，**综合分仍到不了 7**，因为不能换脊柱、不持久、要审批。
3. **论文 intercept：以 Definition 31 为准，还是以 Algorithm 2 + §5.2「read time」为准。** 论文自己 get 的形式定义与伪代码不一致。实现跟了 Algorithm 2。在论文改稿前，不能把 Config merge 判成「已实现 Definition 31」。
4. **session log 算不算 Γ。** 三席都倾向 §6.1 emission。若有人把「模型上下文」划进环境，卸载后 log 里仍能看见已删工具就变成时间维失败。这是产品边界选择，不是漏了 `φ`；要打，先改边界定义。
5. **`disabled: !!js` 能否读到会变的 inject 服务。** `evaluate(this.ctx, expr)` 理论上可以。随产品发布的表达式目前是平台旗。若有部署用它读服务键来开关行，Kimi 对 Theorem 73 的重判才成立。未逐条审计所有 `disabled: !!js`。

---

## 修订后的分数

| 轴 | 原（本席独立） | 修订 | 说明 |
| --- | --- | --- | --- |
| **实现质量** | 8 / 10 | **8 / 10** | 并发 unload 改记为上游+论文已承认，不再当 dsh 私有缺陷，但不够加到 9：`FactoryOwnership` 第二所有权、vm 非隔离、产品面关掉模块 HMR、自演化默认不装，仍在。 |
| **论文符合度** | 6 / 10 | **6 / 10** | 并发本身降权；**wait 位置**（Algorithm 5 L25 vs `provide` inverse）升权。intercept 读路径、同步 generator 无 guard、FAILED 可重入、§1.2.2 未兑现、形式假设无机械执行，仍把综合分钉在 6。不升 7：升 7 需要要么顺序 LIFO 在纤维边界上成立，要么 wait 真的在 recovery 之前。 |

切片（采纳 Sol 的拆法，数字是本席修订后的）：

| 切片 | 分 | 一句话 |
| --- | --- | --- |
| vendor ↔ §5 核心库 | 7 | Table 2 对得上；L-Unload wait 位置滑了；intercept 名对、get 语义不对 |
| vendor ↔ §5.2 loader/HMR | 7 | 调和/realm 在；产品默认关模块 HMR，配置监视靠 fallback |
| dsh ↔ 「一切皆 component」 | 8 | loop/session/tools 都是 Loader 行 |
| dsh ↔ 形式假设 | 4 | 作者义务 + 测试抽检 |
| dsh ↔ §1.2.2 / §8 | 3 | opt-in 原型；默认树里模型没有 `cordis_*` |

**不要把 8 读成符合度，也不要把 6 读成实现差。** 这句三席原共识，交叉后仍成立。
