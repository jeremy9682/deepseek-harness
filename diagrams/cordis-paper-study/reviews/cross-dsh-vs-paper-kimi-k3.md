# dsh vs 论文：Kimi K3 交叉评审

对照：Fable 5（`dsh-vs-paper-fable5.md`）、GPT 5.6 Sol（`dsh-vs-paper-gpt56-sol.md`）、本稿原文（`dsh-vs-paper-kimi-k3.md`）。争议句回 `vendor/` 与 `/tmp/cordis-research/paper.txt` 一手核对，不接受转述。未提交。

**修订分数。** 实现质量 **8 / 10**（维持）。论文符合度 **6 / 10**（维持；若把 Algorithm 5 L25 的 wait 位置 + 产品关掉模块 HMR 当作硬否决，5 可辩，本稿不降）。

---

## 1. 共识

三份独立报告在下列事实上没有实质分歧，且源码 / 论文原文支持。

1. **三层分开。** 论文形式模型 ≠ vendored Cordis ≠ dsh 产品。Koishi 是 §5.3 点名生产案例。§1.2.2 / §8 是动机与 *future validation*，不是声称 dsh 已是案例。原文：*“A future harness may generate and deploy modifications to its own components while continuously serving requests.”*（§1.2.2）；*“a compelling direction for future validation”* / *“Applying Cordis in such a setting would validate…”*（§8）。
2. **分数同桶。** 三家原文都是实现质量 8、论文符合度 6。不要把 8 读成「很符合论文」。
3. **Table 2 主干在 vendor 里，dsh 真用。** `ctx.effect`、`inject` / `provide`、fiber 六态、`isolate`、`notify` → `_refresh`、Loader 条目、子 fiber 挂在父 `effect` 上。注册纪律写在 `AGENTS.md`，抽样插件落到 `ctx.effect`。
4. **单次 `ctx.effect` 内部是 LIFO；fiber `_unload` 是并发。** `disposables.splice(0).reverse()` 后串行 await（`fiber.ts` 431–441）。`_unload` 对 `this._disposables.clear()` 做 `Promise.all`（675–686）。`DisposableList.clear()` 先 `reverse()` 再返回（`utils.ts` 27–30），只影响谁先被调度，不保证谁先结束。
5. **inverse witness / independence 运行时不检查。** 论文 §5.1.1 自己把见证交给作者。HMR-safety 测试只证明「dispose 后注册消失」。
6. **`cordis_define` 不 apply。** 工具描述原文：*“Define only validates parameters and syntax and records source: it does not request approval, execute apply, or change currentPackageId.”*（`tool-cordis/src/index.ts` 156–158）。`cordis_run` 才 `group.ctx.plugin(guardedPlugin)`；失败走 `startHostHalf` 的 `await fiber.dispose()`（`lifecycle.ts` 31–32）。`node:vm` 注释自承 *“is not containment”*（`sandbox.ts` 6–7）。
7. **session log / waterfall / seam / turn·step 是产品词。** 论文全文 0 处 `waterfall`。日志是 append-only emission（`dsh-session`），卸载插件不删已写入的 `tool/call`。§6.1 会把这类跨边界动作划出 Γ。
8. **vendor 18 处本地修改没有拆掉 effect 跟踪。** 语义偏离集中在失败 / 重入 / overlay / `disabled: !!js`。fiber 级 `Promise.all` 是上游就有的，本地修改 6 加固重入，没有改成顺序 ∘。
9. **不能原地替换宿主脊柱。** 同名 `provide` 抛 `already registered`；`startHostHalf` 教模型先 `cordis_stop` **先前的动态包**，不是停 `dsh-agent-loop`。

---

## 2. 我反对他们的点

均附源码或论文原文。反对的是过满或焊错，不是整段作废。

### 2.1 反对 Fable 5：把 `_unload` 的 `Promise.all` 写成「实现违背 Theorem 16 / Algorithm 1」，却不先引用论文自己承认并发

Fable 5 摘要把最锋利错位写成 *「fiber 级卸载是 `Promise.all` 并行启动，不是论文 Theorem 16 / Algorithm 1 的顺序 LIFO」*。

一手：论文 **同时** 写了三句，不能只引前两句。

- Algorithm 1 正文：*“prepending each new inverse therefore yields LIFO recovery.”*（paper.txt 2875–2876）
- Algorithm 5 正文：*“unload recovers all tracked effects in LIFO order”*（3034）
- **同节后文：** *“fiber.dispose initiates a fiber’s effects concurrently and a wait placed within one of them would leave the rest unordered.”*（3107–3109）

实现站在第三句：`Promise.all` + 把 dependents wait 塞进某一个 inverse。这是 **§5 实现叙述 vs Algorithm 1 / Algorithm 5 伪代码** 的裂缝，Cordis v4 上游就有，不是 dsh 私自改的。Fable 5 第 8 节自己列出了这条反驳，但摘要仍把账记在 dsh 头上，过满。

Corollary 21 需要 independence 才能保证任意交错——这一点三家都对。缺的是：论文已经选择并发，并因此把 L-Unload 的 wait 放在 **整段 recovery 之前**（Algorithm 5 L25）。真正的实现缺口是 wait **没有** 停在那个位置（见 §3.1），不是「dsh 拒绝了 Theorem 16」。

### 2.2 反对 Sol：把 Algorithm 1 的 ∘ 直接当成「顺序 LIFO」

Sol 3.3：*「Algorithm 1：`inverse ← value ∘ inverse`，再 `ctx.dispose ← dispose ∘ ctx.dispose`。顺序、LIFO、单链。」*

论文自己定义：*“We write 𝑓 ∘ 𝑔 for the disposer that runs 𝑓 after 𝑔”*（2875–2876），紧接着 `inverse ← value ∘ inverse`。按该定义，新 `value` 在旧 `inverse` **之后**跑，是 **FIFO**。同句又说 prepending ⇒ LIFO。这是伪代码内部矛盾，Fable 5 与本稿原文都标过。Sol 把 Algorithm 1 读成干净的 LIFO 单链，再拿它去量 `_unload`，量尺本身歪了。

单次 `Fiber.effect` 的 `.reverse()` 串行 await 对齐的是 **Theorem 16 / 正文 LIFO**，不是 Algorithm 1 字面 ∘。fiber 级并发对齐的是 §5.1.3 第三句。两层不要焊成「Algorithm 1 = 实现规范」。

### 2.3 反对 Sol：「随产品发布的树不包含 `dsh-tool-cordis`，因此默认 dsh 进程不能被模型 `cordis_define`/`run`」——后半句过满

前半句成立。`docs/tool-catalog.md` 原文：*“Not in any shipped tree (a deliberate opt-in)”*。`packages/bundle/{base,web-app,headless}/cordis.patch.yml` 无 `tool-cordis` 行。headless / standard 默认进程确实没有这五个模型工具。

后半句不成立。`apps/cli/config/agent-presets/cordis/agent.cordis.yml` L245–246 **挂了** `@deepseek-ai/dsh-tool-cordis`。`cordis` 是随部署走的 shipped preset（同目录技能写明 roster 含 `standard` / `code` / `minimal` / `cordis`）。用户选这个 preset，模型就能 `cordis_define` / `cordis_run`。web-app bundle 另有 `cordis-host-runner` 行（`web-app/cordis.patch.yml` L102–103），基础设施在，工具靠 preset 打开。

正确说法：默认 bundle 树不装模型工具；**opt-in preset 会装**；即便装了也不是 §1.2.2（见共识 6、9）。「未默认启用」≠「进程里没有这条路径」。

### 2.4 反对 Fable 5：把 intercept 的偏离写成「dsh 几乎不用」，而不标明论文 Algorithm 2 自己就没把 ι 喂给 get

Fable 5 对照表：*「论文 intercept 是 get 时的 metadata 幺半群；实现是配置拦截。」* 第 8 节反驳点写对了 get 路径。

一手分两层：

- **Definition 31**（paper.txt 1072–1073）：`get(k, μ) = σ(k)(μ ⊕k ι(k))`，provider 是 **metadata → value** 的函数。
- **Algorithm 2**（2938–2940）：`get` 只做 `@@isolate` → `@@store`，**不读** `@@intercept`。§5.1.2 又写 *“@@intercept is consulted only when a binding is accessed”*（2927–2928），与 Algorithm 2 并列。

实现：`reflect.get` / `_getImpl` 走 isolate → store（`reflect.ts` 233–242），**不**把 intercept 表传入值。`ctx.intercept` 的 JSDoc 写的是 *“merged into the service's resolved config”*（`context.ts` 128–132）；消费点是 `Service[symbols.resolveConfig]`（`service.ts` 86–101）和 logger 的同构合并。

所以：实现对齐的是 **Algorithm 2 + 配置幺半群**，不是 Definition 31 的「get 时把 metadata 交给 provider 函数」。这是论文内部 Definition vs Algorithm 的缝，再叠加 dsh 几乎不用 intercept 做 §6.3 那种跨切访问控制。Fable 5 的产品判断对，账不能只记在 dsh。

### 2.5 反对两家把本地修改 6 焊成单一方向

Sol：#6 *「最贴近演算、也最偏离 Algorithm 1 理想化」*。Fable 5：#6 *「不把 `_unload` 改回顺序 LIFO」*。本稿原文：#6 *「加强 inverse 不得在自己没产生的状态上跑」*。

一手：`fiber.ts` 420–422，`UNLOADING` 时 `effect()` 抛 `INACTIVE_EFFECT`；517–520 在 `execute()` 之前把 wrapper 推进 `_disposables`。这是重入守卫，论文 Algorithm 1 只有 `armed`，没有「UNLOADING 禁登记」。并发 `Promise.all` 仍在 675 行。

不要焊成一条：「贴近」的是重入 / 失败回滚；「偏离」的是单链 ∘（那是上游原样）。#6 既不是符合度加分王牌，也不是引入并发卸载的元凶。

---

## 3. 我改口的点

相对 `dsh-vs-paper-kimi-k3.md`。改口不等于改分数。

### 3.1 HMR：原文把「base 默认挂」写成产品时间轴仍活着——过满

原文对照表：*「HMR……活的。base bundle 默认挂。」*

一手更细，Sol / Fable 5 对：

- `dsh-base` **插入** `@deepseek-ai/cordis-plugin-hmr`，`root: ['.']`（`base/cordis.patch.yml` 19–22）。
- **web-app** 注释 *“TODO: Re-enable shared HMR for Web after its reload lifecycle is tested.”* 后 `id: hmr` / `disabled: true`（`web-app/cordis.patch.yml` 21–23）。
- **headless** 同样 `disabled: true`，注释写明 *“The shared module-reload HMR row stays off; the launcher's watch-only fallback still keeps the user patch layers live”*（`headless/cordis.patch.yml` 12–15）。
- 回退在 `apps/cli/src/profile-boot.ts` 271–283：若 `ctx.get('hmr') === undefined`，则 `loader.create({ name: '@deepseek-ai/cordis-plugin-hmr', config: { root: [] } })`——**空 root，配置监视，不重载模块**。

论文把 HMR 当 Loader 一等能力（§5.2 / Algorithm 10）。dsh 产品面默认 **关掉模块热替换**；活着的是用户 patch 的 Include 监视。原文用「活的」覆盖了这一层，收回。引擎在 vendor 里、config-only 回退在 CLI 里，这两句仍成立。

### 3.2 L-Unload 的 wait 位置：原文写得太轻，Sol 3.4 是对的

原文只写 provide 的 inverse 会 await dependents。Sol 指出这违反 Algorithm 5 L25 的「wait 在整段 recovery **之前**」。

一手确认。论文 3107–3109：wait 必须在全部 recovery 之前，**因为** `fiber.dispose` 并发发起；wait 若放进其中一个 inverse，其余 unordered。

实现恰好是论文警告的那种：

```297:303:vendor/cordis/src/reflect.ts
      return async () => {
        delete this.store[key]
        const fibers = this.notify([name])
        await Promise.allSettled(fibers.map(fiber => fiber.await()))
        // ensure self access before dependencies cleanup
        delete this.ctx.fiber.store![name]
      }
```

这段是 `ctx.provide` 的 inverse，本身是 fiber `_disposables` 里的一条，与兄弟 effect 一起被 `_unload` 的 `Promise.all` 启动。非 provide 的 sibling（定时器、listener、`FactoryOwnership`）与这段 wait **并行**。L-Leave（进 UNLOADING 后 `get(..., strict)` 跳过非 ACTIVE）大致在；L-Unload 的「先排干再回收」不在。这是形式规则在工程上最大的缺口，比「`Promise.all` 算不算 LIFO」更硬。原文权重不够，改口采纳 Sol。

另：该 inverse **先** `delete this.store[key]` 再 `notify`。论文 §5.1.3（2973–2975）要求 dependents 开始拆卸时 *“bindings are all still in place”*。store 键被提前删掉，比「wait 放错地方」更进一步。

### 3.3 同步 generator 不看 guard：原文没写，Sol 3.3 末段是对的

`fiber.ts` `_execute`：`Symbol.iterator` 分支 378–382 是 `while (true) { iter.next(); ... }`，**不**查 `runner.epoch`。只有 `Symbol.asyncIterator` 在 `next()` 前查 `if (runner.epoch !== oldEpoch) return`（390）。Algorithm 1 的 `while guard()` 对同步 𝔈Γiter 缺了。dsh 插件多数是 `() => disposer` 或短同步 generator，实践上少踩；作为实现缺口仍成立。补进原文。

### 3.4 intercept：原文「真用」指的是 isolate，intercept 本身被说满了

原文把 isolate / intercept 放在同一行「真用，不是装饰」，例子却全是 preset 的 `isolate:`。isolate 在 agent preset 里确实是活的空间轴。intercept 在 dsh 几乎不当 §6.3 跨切访问控制来用——Fable 5 这句对。空间轴的产品证据是 `isolate:` + `inject` 刷新，不是 `ctx.intercept`。

### 3.5 `Fiber.update()` / FAILED 可重入：原文只写动态路径 dispose，主树缺口写轻了

Fable 5 / Sol 都写了失败纤维可再 L-Begin。一手：`update()` 在非 ACTIVE 时 `this._error = undefined` 再 `_refresh()`（`fiber.ts` 739–744）；ACTIVE 路径同样清 `_error` 后 `restart()`（748–751）。`_setEpoch` **不看** `_error`：FAILED 且 epoch 已是 `INACTIVE` 时，inject 再次满足会走 `_reload`，成功则 L657 清 `_error`。论文 L-Raise → `Inactive(ξ)` 后不得从同一错误环境 L-Begin。动态 `startHostHalf` 失败即 `dispose()`，比论文更狠，也因此没有「FAILED 挡在那里」的演算对象；**主树 Loader 行**仍可停在 FAILED 再被 `update` / notify 拉起。原文把两条路径焊在「动态更干净」上，主树 no-fail 偏离要单独记。

### 3.6 `cordis_*` 的装载面：原文只写 preset，漏了 catalog 的「不在 shipped tree」

与 §2.3 对称。原文 *「cordis preset 挂 tool-cordis；web-app 挂 host-runner」* 都对，但没写 `docs/tool-catalog.md` 的 deliberate opt-in。读者会以为默认产品就能被模型改运行时。补上：工具在 shipped **preset**，不在 shipped **bundle 树**；Host-only 无审批（`index.ts` 270–274），Client 半 `awaiting-approval`（278–303）。

---

## 4. 仍未决

需要约定或复现，交叉评审不能用现有源码判死。

1. **`clear().reverse()` + `Promise.all` 对同步 disposer 是否「实践上仍是 LIFO」。** 启动序是登记逆序；完成序是任意交错。若所有顶层 inverse 都是同步函数，事件循环上可能仍表现为 LIFO。缺少：两个无声明依赖、异步 disposer、共享可变状态在交错卸载后损坏的复现。有复现则符合度应向下；没有则「默认走 Corollary 21」仍是理论指控。
2. **「own components」是否包含 `dsh-agent-loop` / `dsh-session`。** 若包含，`cordis_run` 明确不是 §1.2.2。若只含动态包，Host-only 无审批路径是弱形式的自修改，§8 的 future validation「已经开始」——仍不是正文案例，也不能替换 Koishi。三家结论方向一致，强度取决于这一定义。
3. **Config merge 是否算 Definition 31 的 metadata 幺半群。** Table 2 把 `intercept(k,ν)` 映射到 `ctx.intercept`。实现是插件 Config 的 `⊕`。若接受「幺半群不必是 get 时的 provider 函数」，intercept 符合度上调一档；若不接受，论文 Algorithm 2 与 Definition 31 先自相矛盾。
4. **session log 算不算 Γ。** 三家都按 §6.1 emission 划出去。若有人把「模型上下文」算进共享环境，卸载后 log 里仍有已删工具的 `tool/call`，就是时间维失败。dsh 明确选择 append-only。这是产品边界，不是漏了 φ。
5. **#18 `disabled: !!js` 相对 Theorem 73「静默态 = 最终配置」有多硬。** 本稿原文把它标成 18 条里最硬的一刀。Sol / Fable 5 记为行为变化，未排第一。表达式每次 mount 对 loader ctx 求值，静默态不再纯是配置树的函数——定性成立，定量（有多少生产行真正用运行时 ctx 而不只是 `process.platform`）未测。

---

## 5. 修订后的分数

| 轴 | 三家原文 | 本稿修订 | 含义 |
| --- | --- | --- | --- |
| 实现质量 | 8 / 8 / 8 | **8 / 10** | 作为 Cordis 上的预发布产品 |
| 论文符合度 | 6 / 6 / 6 | **6 / 10** | 作为 §3–§5 的实现 / 验证 |

### 实现质量 8（维持）

加分不变：everything-is-a-plugin 落到 Loader 行；注册经 `ctx.effect`；Consumer 用 `inject`；preset `isolate` 是真空间轴；Loader 事务回滚 / Include 串行化 / UNLOADING 拒登记是生产级生命周期；动态失败不留纤维；HMR-safety 与 package invariant 是工程上对 inverse 的替代。

扣分清单修订后仍撑不住降到 7：

- 纤维级 `Promise.all` + `FactoryOwnership.dispose` 再 `Promise.all`（`agent-loop/src/index.ts` 85–88）
- 产品面关掉模块 HMR（改口 3.1）；config-only 回退还在，所以不是「热更新死了」
- `node:vm` 自承不是 isolation
- 自演化工具链完整但默认不进 bundle 树

8 = 强的预发布基础，不是无缺陷形式实现。HMR 改口吃掉的是「模块热替换是默认运行时故事」，不是整棵插件树的可卸载性。

### 论文符合度 6（维持）

切片（修订）：

| 切片 | 约分 | 相对原文 |
| --- | --- | --- |
| vendor 对 §5 核心库 | 7 | 下调 0.5：L-Unload wait 在 provide inverse 内（改口 3.2），比「并发 vs LIFO」更硬 |
| vendor 对 §5.2 loader/HMR | 6.5 | 下调：调和 / overlay 是超集；模块 HMR 引擎在、产品默认关 |
| dsh 对「一切皆 component」 | 8 | 不变 |
| 形式假设（independence / inverse / 顺序 ∘ / 失败不重试） | 4 | 不变；补上同步 generator 无 guard、FAILED 可 `update`/`_refresh` 重入 |
| dsh 对 §1.2.2 / §8 | 3 | 不变；装载面改口后仍是 opt-in 实验床 |

综合仍是 6。不降到 5 的理由：论文自己 §5.1.3 已写并发 dispose；Algorithm 2 get 本来就不喂 intercept；inverse 不检查是 §5.1.1 的明文选择。这些不能当 dsh 私刑。时间轴（卸载撤注册）和空间轴（inject + isolate realm）在产品里是真的，不是贴了 Cordis 标签的普通 DI。

若把 Algorithm 5 L25 与「HMR 是一等公民」做成硬否决条款，5 可辩。本稿把这两条记进扣分清单，仍留在 6 的桶里：诚实说法还是 *「dsh 是 Cordis 上的 Koishi 类应用框架，外加一块未默认启用的自修改工具」*，不是演算的 reference implementation，也不是 §1.2.2 的验证实验。

---

## 给编排者的摘要

三家原文分数相同，交叉后 **实现质量 8、论文符合度 6，都不改整数**。共识：fiber `_unload` 是 `Promise.all`；`cordis_define` 只记账；session log 是 emission；18 处本地修改没拆 effect 跟踪。反对 Fable 5：并发卸载是论文 §5.1.3 自己承认的，不是 dsh 私自违背 Theorem 16。反对 Sol：Algorithm 1 的 ∘ 按论文自定是 FIFO；「默认进程不能 `cordis_*`」忽略了 shipped `cordis` preset。改口：产品面关掉模块 HMR（只留 `root: []` 配置监视）；L-Unload 的 wait 在 `ctx.provide` inverse 里，这是比 LIFO 更硬的形式缺口；同步 generator 不看 guard；intercept 是 Config merge，不是 Definition 31 的 get-time provider。仍未决：异步交错卸载的复现、「own components」是否含宿主脊柱、Config merge 能否冒充 metadata 幺半群。
