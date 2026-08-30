# dsh 源码 vs Cordis 论文：三家交叉讨论

编排日期：2026-08-13。对象：Shi, Zhang, Cui，《A Programming Paradigm for Spatiotemporal Composability》对照 DeepSeek Harness 源码。权威：`/tmp/cordis-research/paper.txt` 与仓库 `vendor/`、`packages/`。

独立评审：[`dsh-vs-paper-fable5.md`](dsh-vs-paper-fable5.md)（Claude Fable 5）、[`dsh-vs-paper-gpt56-sol.md`](dsh-vs-paper-gpt56-sol.md)（GPT 5.6 Sol）、[`dsh-vs-paper-kimi-k3.md`](dsh-vs-paper-kimi-k3.md)（Kimi K3）。交叉评审：[`cross-dsh-vs-paper-fable5.md`](cross-dsh-vs-paper-fable5.md)、[`cross-dsh-vs-paper-gpt56-sol.md`](cross-dsh-vs-paper-gpt56-sol.md)、[`cross-dsh-vs-paper-kimi-k3.md`](cross-dsh-vs-paper-kimi-k3.md)。

本文只记他们实际写下的分数与交叉后对齐的主张。不改写论文-only 的 [`discussion.md`](discussion.md)。未提交。未把 dsh 写成论文案例。

---

## 1. 分数表：实现质量 / 论文符合度

两套分数必须拆开。8 不是「很符合论文」；6 / 5.5 不是「实现差」。

| 维度 | Fable 独立 | Fable 交叉后 | Sol 独立 | Sol 交叉后 | Kimi 独立 | Kimi 交叉后 |
| --- | --- | --- | --- | --- | --- | --- |
| **实现质量** | 8 | **8** | 8 | **8** | 8 | **8** |
| **论文符合度** | 6 | **6** | 6 | **5.5** | 6 | **6** |

独立三家都是 **8 / 6**。交叉后实现质量无人改口。符合度只有 Sol 下调到 **5.5**：认为「论文已承认并发 dispose」不能给符合度开脱，真正打到论文自己写下的约束的是 Algorithm 5 Line 25 的 wait 位置，以及 `get` 不实现 Definition 31；vendor 核心切片 7.5→6.5，综合从 6 落到 5.5。Fable 同样把硬缺口从「并发本身」改记为 wait 位置，整数仍留 6：升 7 需要纤维边界上的顺序 LIFO，或 wait 真的在 recovery 之前。Kimi 也采纳 wait 位置为更硬缺口，整数仍留 6；写明若把 Algorithm 5 L25 与「HMR 是一等公民」做成硬否决，5 可辩，本稿不降。

切片（交叉后他们各自写下的；未合成新分）：

| 切片 | Fable | Sol | Kimi |
| --- | --- | --- | --- |
| vendor ↔ §5 核心库 | 7 | **6.5** | 7 |
| vendor ↔ §5.2 loader/HMR | 7 | **6.5** | **6.5** |
| dsh ↔ 「一切皆 component」 | 8 | 8 | 8 |
| dsh ↔ 形式假设 | 4 | 4 | 4 |
| dsh ↔ §1.2.2 / §8 | 3 | 3 | 3 |

三家切片同向：loop 也是插件（8）；independence / inverse / 顺序 ∘ / 失败不重试仍是作者义务（4）；自演化是 opt-in 原型（3）。Sol 在 vendor 两刀上比另外两家更紧。

---

## 2. 对齐的共识

下列条目交叉后三家同向，且都能落到同一段源码或论文原文。只记他们实际同意的，不把倾向写成已解决。

**三层与案例归属**

- 论文形式模型 ≠ vendor Cordis ≠ dsh 产品。Koishi 是 §5.3 唯一点名生产案例。§1.2.2 原文 *“A future harness may generate and deploy modifications to its own components while continuously serving requests.”*；§8 *“a compelling direction for future validation”* / *“Applying Cordis in such a setting would validate…”*。没有人把 dsh 写成论文案例。

**真用了 effect / inject / fiber**

- Table 2 主干在 vendor 里，dsh 真用，没有另写一套插件生命周期。注册纪律写在 `AGENTS.md`。抽样落到 `ctx.effect`：`tools.register` → `ScopedLayers.effect`；`AgentLoop` 两个 `ctx.effect`；动态包 `group.ctx.plugin`。依赖走 `inject`，服务走 `provide`，preset 用 `isolate` 做每会话 realm。不是空壳 DI。
- 单次 `ctx.effect` 内部是 LIFO（`disposables.splice(0).reverse()` 后串行 await），对齐 Theorem 16 与正文「prepending ⇒ LIFO」。Algorithm 1 字面 `f ∘ g` =「先跑 g 再跑 f」按作者自己的定义是 FIFO——这是论文内部裂缝，不是 dsh 私自改的。交叉后三家都接受这一读法。
- `Fiber._unload` 是 `Promise.all`（`fiber.ts` 约 675–686）。`DisposableList.clear()` 虽 `reverse()`，只定启动序。`FactoryOwnership.dispose` 再 `Promise.all` 一层 live agents。并发是 **上游 Cordis v4 就有的**；本地修改 #6 没有改回顺序 ∘。论文 §5.1.3 已写 *“fiber.dispose initiates a fiber’s effects concurrently”*。交叉后三家同意：不要把账记成「dsh 背叛 Theorem 16」。

**wait 位置，不是并发本身**

- 交叉后三家把更硬的形式缺口改记为：论文正因为并发，才要求 wait 在整段 recovery **之前**（Algorithm 5 Line 25 / §5.1.3）。实现把 `fiber.await()` 放进 `ctx.provide` 的 inverse（`reflect.ts` 约 297–303），非 provide sibling 与这段 wait 一起被 `_unload` 的 `Promise.all` 拉起。这才是 L-Unload 被打破的方式。Kimi 独立写得太轻，交叉后改口采纳 Sol。

**不是 §1.2.2 案例**

- `cordis_define` 只记账、不 `apply`。`cordis_run` 挂在编程创建的 `cordis-dynamic` group 下；`startHostHalf` 失败则 `await fiber.dispose()`，不留 FAILED 纤维。`node:vm` 自承 *“is not containment”*。不能替换 `agent-loop` / Loader 脊柱；撞名时教模型先停**先前的动态包**。活的受限实验床，不是持续、少监督的自演化。

**HMR：产品面关掉模块热替换**

- `dsh-base` 插入 `@deepseek-ai/cordis-plugin-hmr`，`root: ['.']`。web-app / headless 把同一行 `disabled: true`（注释写明模块 reload 未测 / 保持关掉）。CLI `profile-boot.ts` 在 `ctx.get('hmr') === undefined` 时补 `root: []` 的 **watch-only** 实例，盯用户 patch，不监视模块根。Kimi 独立写成「HMR 活的」，交叉后收回。精确说法：引擎在；模块热替换不是 web/headless 默认故事；配置层监视靠 fallback 活着。`client-hmr` 不计这条。

**`cordis_*` 范围**

- `dsh-tool-cordis` **不在**随产品发布的 bundle 树里（`docs/tool-catalog.md`：*“Not in any shipped tree (a deliberate opt-in)”*）。它出现在 `apps/cli/config/agent-presets/cordis/agent.cordis.yml`（以及示例 / 测试）。web-app 挂 `cordis-host-runner` + client-runner / ui-cordis，**没有**工具面。交叉后对齐：默认 base / web / headless / standard 进程里模型看不见这五个工具；**opt-in 的 `cordis` preset 会装**；装了也不是 §1.2.2。「未默认启用」≠「未实现」≠「死代码」。

**形式假设与产品层**

- inverse 见证是作者义务（§5.1.1）；independence / `≃` 无运行时检查。HMR-safety 只证明「dispose 后注册消失」。
- session log / waterfall / capability seam / turn·step / dsh-scope 是产品词。论文 `waterfall` 全文 0 处。日志是 §6.1 emission（append-only，卸载不删已写入的 `tool/call`）。不要用论文定理给它们背书。
- vendor 18 处本地修改没有拆掉 effect 跟踪或 provide→notify。构建面不碰语义。真偏离在 #6/#8/#11/#12/#15/#18，方向几乎都是失败 / 重入 / overlay 下仍能停稳。并发 `_unload` 是上游的。
- 演算无 realm，实现有 realm。preset 强制 `isolate:`。Theorem 59–73 不能直接读到带 realm 的产品树。
- intercept：`reflect.get` 走 isolate→store，**不**把 intercept 表喂给 provider。消费点是加载期 Config merge（`Service[symbols.resolveConfig]`）。Table 2 对名字；Definition 31 的 get 型没对上。dsh 几乎不当它做 §6.3 跨切访问控制。isolate 才是产品空间轴的活证据。
- 同步 generator 的 `_execute` 不查 `runner.epoch`；只有 async iterator 在 `next()` 前查。Algorithm 1 的 `while guard()` 对同步 `𝔈_Γiter` 缺了。实践上多数插件是 `() => disposer` 或短 generator，三家不因此抬综合扣分，但对比 Algorithm 1 必须写上。
- `Fiber.update()` 可清 `_error` 再 `_refresh`，失败纤维可从同一环境再 L-Begin。动态路径失败即 dispose，比论文更狠；主树 Loader 行仍可停在 FAILED 再被拉起。

---

## 3. 仍未决

需要复现、约定或论文修订。交叉评审不能用现有源码判死。不要把同向倾向写成已解决。

1. **实践中顶层 sibling 的完成序是否仍近似 LIFO。** `clear().reverse()` 只定启动序；同步 disposer 可能看起来像 LIFO。缺：两个无声明依赖、异步 disposer、卸载后共享可变状态损坏的复现。有复现则符合度再下；无复现则「默认走 Corollary 21」仍是理论指控。
2. **「own components」包不包括 `dsh-agent-loop` / `dsh-session` / Loader。** 若包，则 `cordis_run` 明确不是 §1.2.2。若只含会话私有动态包，Host-only + `fiber.dispose` 是机制级演示；符合度的 §1.2.2 切片三家都停在 3，即便抬到 ~4，综合分仍到不了 7。论文没定义这个名词的外延。
3. **论文 intercept：以 Definition 31 为准，还是以 Algorithm 2 + Config merge 为准。** 论文自己 get 的形式定义与伪代码不一致。实现对齐 Algorithm 2。在论文改稿前，不能把 Config merge 判成「已实现 Definition 31」。
4. **session log 算不算 Γ。** 三家都倾向 §6.1 emission。若把「模型上下文」划进环境，卸载后 log 里仍能看见已删工具就变成时间维失败。这是产品边界选择，不是漏了 `φ`。
5. **`disabled: !!js` 相对 Theorem 73 有多硬。** Kimi 独立标成 18 条里最硬的一刀；Fable 交叉后认为过重（随产品发布的多是平台旗）。Sol 交叉后升权，承认静默态不再纯是配置树的函数。定性成立；有多少生产行真正读会变的 inject 服务，未逐条审计。
6. **#6 UNLOADING 拒登记：符合度加分还是惯性语义变化。** 源码只拒 `UNLOADING`，PENDING 仍可登记。Kimi 倾向加分；Fable 主张它改了调度语义，且没有把 wait 挪到 L25。Sol：既不是加分王牌，也不是引入并发的元凶。取决于「论文漏写的重入洞」算不算规范。
7. **符合度该不该从 6 降到 5.5。** 这是权重之争，不是事实之争。Sol 因 wait 位置 + intercept get 型下调；Fable / Kimi 把同一缺口记进扣分清单，整数仍留 6。编排者不发明折中分。
8. **同步 generator 缺 guard 在产品里有没有长实例。** 未穷尽 `packages/` 的 generator effect。
9. **provide inverse 先 `delete this.store[key]` 再 `notify`。** 仅 Kimi 交叉时升为独立缺口（论文 §5.1.3 要求 dependents 开始拆卸时 bindings 仍在）。另外两家交叉稿打的是 wait 位置，未对「先删 store」单独改口。是否另记一刀，未决。

---

## 4. 给用户直接读的总结

dsh 把 vendored Cordis 用成了真实插件宿主，不是贴标签的 DI：session、llm、agent-loop、tools 都是 Loader 行，注册走 `ctx.effect`，依赖走 `inject`，preset 用 `isolate` 做每会话缝。三家把实现质量钉在 8/10——预发布基础扎实；纤维并发卸载、第二所有权平面、vm 非隔离、模块 HMR 默认关掉，撑不到 9。对照论文，符合度独立都是 6；交叉后 Sol 降到 5.5，Fable 与 Kimi 留 6。主干（Table 2 的 effect / inject / fiber / notify）在，形式保证没有落地：independence 与 inverse 见证不检查；L-Unload 的 wait 在 `provide` 的 inverse 里，不在整段 recovery 之前；FAILED 纤维可被 `update` 拉起。`cordis_define` / `run` 是 `cordis` preset 上的受限实验床，默认 bundle 树里模型看不见这五个工具，更不能替换 agent-loop。Koishi 才是论文案例；§1.2.2 仍是未来验证。
