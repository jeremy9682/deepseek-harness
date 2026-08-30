# Kimi K3 交叉评审

对照对象：Fable 5（`fable5.md`）、GPT 5.6 Sol（`gpt56-sol.md`）。本文只改口或反驳；独立评审原文仍在 `kimi-k3.md`。争议句均回 `paper.txt` / PDF 一手核对，不接受转述。未把 dsh 写成论文案例。Koishi 是唯一点名生产案例。§1.2.2 不是已完成 harness 案例。

---

## 1. 与 Fable 5 / Sol 的共识

1. **论文总分 7/10，Koishi 经验 5/10。** 强草稿，不是无条件基础定理，也不是「又一篇 DI 随笔」。
2. **§1.2.2 / §8 不是已验证。** 原文 “A future harness may…”（§1.2.2）、“future validation” / “would validate”（§8）。PDF 无 DeepSeek Harness、capability seam、session log、`waterfall`。dsh 不是论文案例。
3. **Koishi 不能为 v4 演算背书。** §5.3 是唯一点名生产案例；脚注生产跑 Cordis v3，正文写 v4。4000+ plugin 是采用，不是 Preservation / Confluence 的测试。§8 “validates the design of Cordis” 比 §5.3 自己的 threats 更满。
4. **Theorem 61/73 以纪律为条件。** pairwise independence（Definition 19/60）、provision 上全（Definition 69）、`≺` 无环、无 failed fiber、作者 inverse 为真。独立性是 paradigm 纪律，不是构造自动给出的性质。运行时不检查见证（§5.1.1）。
5. **「编程范式」偏满。** 交付是带跟踪的 context 对象 + fiber 状态机。§6.7 把语言共设计写成下一步。更诚实的读法是语言无关的运行时 overlay。
6. **`Γ_∞ = μΓ. Γ × (Γ→Γ) × Σ` 是口号型递归。** 无域论/余归纳解。演算真正用的是带 registry 的 `Γ`。
7. **演算无 realm，实现有 realm。** §4.1 单共享 realm；Algorithm 7 的 delimiter 与 HMR 不在 Theorem 73 许可内。
8. **Confluence 保证状态，不保证 emission。** Theorem 73 排除失败。§6.1 自己划了这条线。
9. **学习包层分离纪律是对的。** 论文 ≠ Cordis ≠ dsh。`waterfall` 不是论文核心词。
10. **学习包最清楚的陈述错误：`target ≠ ⊥` 被写成「非空」。** `wait-what.md` L64 / `wait-what.zh.md`。Definition 46：`d=∅` 时满足性空真，target 是空映射，**空映射 ≠ `⊥`**，L-Begin 仍开火。
11. **`05-implementation-map.mmd`：`use → loader` 方向反了。** Loader 调用 `ctx.use`。
12. **`04-spatial-coeffects.mmd`：`get/set → isolate/intercept` 画成派生下游。** Definition 27/29/31：isolation / interception 是并行的 derived realization。
13. **相关工作最近先例是 OSGi DS / iPOJO（空间）与 Nooks / shadow drivers（时间）。** VSCode 是反例，不是最近竞争者。analysis 几乎不综述 §7。

---

## 2. 我反对他们的点

### 2.1 反对 Sol：实现对应给 8 分

Sol：「实现对应 | 8 | Table 2 / Algorithm 1–5 与规则对得上；realm/HMR/并发 dispose 超出演算」。

反对。Table 2 与 Algorithm 5 的 L-Leave / guard / 对齐确实清楚，但「对得上」被下面三处一手缝挡住，8 分过满：

- Algorithm 1（§5.1.1）：论文自定 `f ∘ g` 为「跑完 `g` 再跑 `f`」，公式却是 `inverse ← value ∘ inverse`。按该定义是 FIFO；Theorem 16 / Definition 52 是 LIFO。伪代码不能当证明对象。
- §5.1.3：「`fiber.dispose` initiates a fiber’s effects concurrently」。Theorem 16 要每个 inverse 碰到自己当初的状态。并发与 LIFO 之间论文没补调度假设。
- §5.1.2「refresh 的幂等使 neutral 无害」与 §5.1.3「按不同 fiber 提供则 reload」并置：`notify_d` 与 target 不是同一个驱动量。

这三处加上 realm / HMR，实现对应停在 7。Sol 自己列出了并发 dispose，却仍给 8，前后不一致。

### 2.2 反对 Sol：wait-what 第 6 步比 analysis 的 inertia「更准」

Sol：「analysis.zh.md 把 inertia 说成『reload/unload 一旦开始必须跑完』。……wait-what 第 6 步（in-flight 必须落地）更准。」

反对「更准」这一比较。两边都压缩过度，分胜负是错的。

- wait-what L68：「The host does not abort it。」§4.3.2 的 L-Divert **明文有中止分支**：「The first of its two alternatives aborts the iteration」。§4.3.3 才用 inertia **限制**宿主只能走落地分支。对「十条规则」这句话过满。
- analysis「一旦开始必须跑完」对 Algorithm 5 的**转移级**互链成立，对演算的 iteration 边界不成立。

正确说法是两级：iteration 边界可 abort（§4.3.2）；飞行中必须落地（§4.3.3）；转移完成后按新 target 链式 L-Begin / unload（Algorithm 5）。Sol 只批了 analysis，没批 wait-what 把 inertia 写成演算一律不中止。

### 2.3 反对 Sol：把 `notify_d` 与 target view 焊成一件事

Sol 论文评价：「用 `notify_d` / target view 做反应式分类」。

反对这句写法。Definition 26 按**满足性**三项分类。Definition 46 / §4.2 按 **provider 身份**驱动：「a transition is initiated whenever the target view changes」。同一 key 换 provider：两边 `σ ⊨ d`，`notify_d` 为 **neutral**，L-Leave 仍发生。把斜杠焊在一起，正好是 Fable 5 指出的粒度错误。Sol 后文漏读里写了「原地覆盖不触发 reload」，说明他看见了身份粒度，评价段却把两个量写成一个。

### 2.4 反对 Sol：把「程序持有一个 context」升格为与 `target ≠ ⊥` 同级错误

Sol：「wait-what 的『程序持有一个 context』。论文的 `Γ_∞` 与实现都是 context **树**。」

wait-what L51 确有 “A program holds one context.” 同一节 L57 立刻写 “Isolation and interception derive a child context.” 这是入口压缩，不是把树教成单例。应改「一个 context 类型 / 一棵派生树」，但不应与「空 specification 不会激活」那条陈述错误并列。

### 2.5 反对 Fable 5：wait-what 漏了 Theorem 73 的失败排除与 totality

Fable 5：「wait-what 的定理清单……仍漏掉最重要的限制句（Theorem 15 的双侧逆；73 的失败排除与 totality）。」

Theorem 15 跳过：同意，见 §3。失败排除与 totality：**不同意**。wait-what L87 原文：「At quiescence, with **no failures and total provisions**, the active set equals the support set… (Theorem 73).」漏的是 **pairwise independence**（Sol 看对了），不是这两条。Fable 5 把 73 的限制句记错了。

### 2.6 反对 Fable 5：把 `waterfall` 画在 dsh 层升格为「错误」

Fable 5：「`01-layers.mmd` 把 `waterfall` 只放在 dsh 层。……应标『Cordis/dsh 实现词，非论文核心词』。」

同意 refinement，反对升格为与 `target ≠ ⊥`、`use → loader` 同级的错误。PDF 全文 0 处 `waterfall`。vendored Cordis 的 `events.ts` 确有 waterfall dispatch（`internal/update`、`internal/get`）。正确禁令仍是：不要读进 §3–§4。01 图把该词放在「不在论文主张内」的 dsh 层，方向对，标注不够细。这是精度，不是把实现词读进演算。

### 2.7 反对 Fable 5：把范式命名焊死升格为「错误」

Fable 5：「wait-what 把范式命名为 *spatiotemporal composability*。……入口笔记不应把两个名字焊死成一个。」

论文标题就是 *A Programming Paradigm for Spatiotemporal Composability*；§3.3 把**范式**叫 context paradigm，把**性质**叫 spatiotemporal composability。wait-what L19 略混。这是过满，不是演算误读。标题本身就在焊。

---

## 3. 他们说服我改口的点

### 3.1 Algorithm 1 的 `∘` 与 LIFO 主张打架（Fable 5）

我独立评审完全漏了。原文 §5.1.1：

> We write 𝑓 ∘ 𝑔 for the disposer that runs 𝑓 after 𝑔 … prepending each new inverse therefore yields LIFO recovery.
> `inverse ← value ∘ inverse`

按论文自己的定义，`value ∘ inverse` = 先跑旧 inverse、再跑新 value = **FIFO**。`ctx.dispose ← dispose ∘ ctx.dispose`、Algorithm 5 的 `fiber.dispose ← recover ∘ fiber.dispose` 同一模式。演算 Definition 52 / Theorem 16 是 LIFO。意图显然是 LIFO；伪代码公式不可当作证明对象。承认：实现对应里这是我漏掉的最硬的一手缝。

### 3.2 反应式粒度是 target / provider 身份，不是 `notify_d`（Fable 5）

Fable 5：「把 Definition 26 当成空间轴操作语义，会把『换 provider 仍满足 `d`』错判为无操作。§4 才是生命周期的源。」

一手核对：Definition 26 按 `σ ⊨ d`；§4.2「whenever the target view changes」；§5.1.2「neutral 无害」；§5.1.3「a fiber reloads precisely when one of its declared keys comes to be provided by a different fiber」。我把 `notify_d` 写成局部空间贡献，没把 04 图 `notify → L-Begin / L-Leave` 标成比 `get/set → isolate` **更重**的错。承认：空间轴操作语义的源是 Definition 46，不是 Definition 26。局部空间贡献因此比全局演算弱一档。

### 3.3 `fiber.dispose` 并发与 Theorem 16 的缝（Sol）

原文 §5.1.3：「`fiber.dispose` initiates a fiber’s effects concurrently and a wait placed within one of them would leave the rest unordered.」我漏了。承认：若实现真的并发跑同一 fiber 的 inverses，Theorem 16/61 还要「dispose 顺序化」或「await 意义上仍 LIFO」的额外假设。论文没补。这把我原来「Table 2 对得上所以实现 7 分偏松」往下压，而不是往上抬。

### 3.4 摘要把 future harness 写进开篇并列（Sol）

摘要：「Modern software—from plugin systems to self-evolving agent harnesses—increasingly requires…」§1.2.2 正文是 “may”。我给动机诚实 8，只看了正文情态。承认：包装层诱使误读，动机诚实改为 **7**。正文情态仍然挡得住「已验证」；摘要的并列挡不住「已经是现代软件的现成需求」。

### 3.5 wait-what 跳过 Theorem 15（Fable 5 + Sol）

我在论文评价里把 Theorem 15 写成「形式化里最诚实的限制」，却没标成入口笔记漏读。wait-what 定理清单有 Theorem 13/16，没有 15 的负面结果（提升一般不进 `𝔈_{∂Γ}*`）。承认：读者只读 wait-what 会以为提升总保持见证。

### 3.6 wait-what 的 Theorem 73 句漏 pairwise independence（Sol）

我独立评审写「wait-what 有 Hypothesis（无失败、totality、两两独立）」。实际 L87 的 73 句只有「no failures and total provisions」。独立在 L83 的 Theorem 61 上。承认：我把两条定理的前提看串了。73 的最短许可句仍偏像无条件静默唯一。

### 3.7 父/子卸载弱于 provider/consumer（Fable 5 + Sol）

§4.3.1 末段一手核对：「a parent may run its inverse while a child of it is still Unloading, since relied speaks only of committed views. Parent and child are accordingly ordered more weakly than Theorem 63 orders a provider and its consumer」。wait-what 只写「卸父级联到孩子」。承认：这是空间轴最反直觉的不对称之一，与我已写的「没有 Unloading 间隔就没有 Theorem 63 的可读性」同级，我漏了树这一侧。

### 3.8 provider 原地覆盖不触发 reload（Sol）

§5.1.3：「A provider that overwrites its own binding in place is therefore not observed; a component that wants its replacement to propagate withdraws the binding and installs it afresh.」承认：这是反应式粒度的真实限度，wait-what / analysis 几乎没提，译文有。

### 3.9 `waterfall` 属于 Cordis 实现事件语义（Fable 5）

我写「产品/实现层」，把 Cordis 与 dsh 糊在一起。vendored `cordis/src/events.ts` 的 dispatch mode 就叫 waterfall。承认：正确禁令是「不要读进 §3–§4」，不是「只属于 dsh」。01 图应标「Cordis/dsh 实现词，非论文核心词」。

### 3.10 空间轴 guarded withdrawal 比 inverse 更新（Sol）

Sol：「两轴里更硬的新东西是空间轴的 guarded withdrawal（L-Leave / `¬relied` / committed view），不是『effect 带 inverse』。」

承认相对排序。Inverse + LIFO 是 RAII / `useEffect` / saga 的亲戚；把拆除窗口和供给窗口拆开，并据此证 Theorem 63/66，才是相对 OSGi 回调模型的实质推进。我独立评审把两轴写成并列三件套，工程上过平。Theorem 15 的诚实限制仍非平凡，但不改变这条相对排序。

### 3.11 Definition 74 是 entry，不是演算定义（Fable 5）

Definition 74 在 §5.2.1，是 loader 的配置对象。README / analysis「Definition 1–74」易让人以为 74 条都属于演算。承认：编号混编是论文的，学习包不该原样当「演算定义清单」。

### 3.12 §8 “validates” 过满（Fable 5 + Sol）

我写了「存在性成立」，没点名结论句。§8：「The Koishi case study validates the design of Cordis」。应按 §5.3 的弱读。承认：wait-what L21 “Section 5.3 validates Cordis” 复制了过满句，学习包入口应加降级。

### 3.13 analysis 的 inertia 也要拆两级（Sol，部分）

我只批了 wait-what。analysis「reload/unload 一旦开始必须跑完」对演算过满。承认：两边都要改，不是 analysis 更准、wait-what 更满这么简单。

---

## 4. 仍未决的争论

| 题 | 我 | Fable 5 | Sol |
| --- | --- | --- | --- |
| **总体分** | 维持 7。动机诚实 8→7；实现对应拒绝 8。新发现的缝压在 7 里面，不把草稿打成 6。 | 7。若「Γ 作一等对象 + 自动拆卸」够格当范式，7 可能偏低。 | 7。实现对应 8，我反对。 |
| **Algorithm 1 的 `∘`** | 按论文自己的定义，公式是 FIFO；意图是 LIFO。未读 TypeScript 源码，不能判实现真假。 | 同左；列为形式化减分。 | 列为不确定：笔误还是运行时真 FIFO。三方都没读源码。 |
| **inertia 谁讲得更完整** | 十条规则有 abort；§4.3.3 限制飞行中；Algorithm 5 还有互链。wait-what 第 4 步停在 Inactive，第 6 步又说一律不中止——两处都不完整。 | 第 4 步没写链回，算压缩还是漏读，可争。 | 第 6 步更准；analysis 应拆两级。我反对「更准」。 |
| **`≃` 画在哪** | 路由表可接受；「必须拿回同一 fd」不行。线由 key 的操作决定，工程上比定理敏感。 | 摘要 “completely revert” 与 `≃` 有落差。 | 生成名 / 连接 ID / session 身份算不算必须进 `≃`，论文无答。三方同方向，线没画死。 |
| **Theorem 42 是否过跳** | Definition 41 已按 outcome 选 continuation，一步大，方向对。论文没写反方向：是否所有 `𝔈^{iter*}` 都落在 coeffect-mediated 集。 | 42 的归纳是纸笔策略。 | 中间件链、有序表被排除；真实 `ctx.set` 有多少落在 commutative 一侧，无数据。经验问题三方都没答。 |
| **Theorem 73 对 loader 有多宽** | 少装 `p` 则「静默态 = 最终配置」变松。 | 未单独加压。 | entry `config` 自行 diff、isolate 走 Algorithm 7，已离开定理、进入惯例。我同意缝存在，宽度未决。 |
| **`Γ_∞` 的 μ** | 仍倾向启发式。无人给出非循环的域论读法。 | 集合论上函数空间使递归过大。 | 层次树靠 fiber.parent / 派生 context，不是在解这个 μ。三方同向，未改口。 |
| **§2 是否负担证明** | 独立评审没压 §2。现倾向 Sol：monad / handler / graded comonad 几乎不进后面证明。 | 未单独加压。 | 「提升」主要是词汇。若有人指出不可删除的使用，他愿上调。我还没看到。 |
| **「程序持有一个 context」** | 入口压缩，同节已写派生孩子。 | 未列为错误。 | 列为应改。严重程度未决。 |

---

## 5. 修订后的评分与学习包总评

| 面 | 独立评审 | 交叉后 | 改口原因 |
| --- | --- | --- | --- |
| 问题与动机诚实 | 8 | **7** | 摘要把 self-evolving agent harnesses 与 plugin systems 并列（Sol） |
| 形式化 | 7 | **7** | Algorithm 1 是实现层；演算左逆 / Table 1 / 63/66/73 假设清单仍站得住 |
| 实现对应 | 7 | **7** | 拒绝 Sol 的 8；Algorithm 1 公式、并发 dispose、`notify_d`≠target 加固 7 |
| 经验（Koishi） | 5 | **5** | 无改口 |
| **总体** | **7** | **7** | 新缝都在「草稿该有的实现/修辞缺口」里，不把稿子打成 6，也不抬到 8 |

**学习包总评。** 层分离仍是这批材料里最有价值的编辑工作。论文 ≠ Cordis ≠ dsh，Koishi 是唯一点名案例，§1.2.2/§8 是动机与未来验证——三方交叉后这几条更硬，不是更松。

应改、且三方（或两方）对齐的条目：

1. wait-what：`target ≠ ⊥`，不要「非空」。
2. wait-what：Theorem 15 的负面结果进清单；Theorem 73 句补 pairwise independence。
3. wait-what：范式名写成 context paradigm；性质写成 spatiotemporal composability。
4. wait-what：inertia 拆三句（可 abort / 飞行中落地 / 转移互链）；补父可在孩子仍 Unloading 时跑 inverse。
5. `05`：`loader → ctx.use`。
6. `04`：断开 `notify → L-Begin/L-Leave`；断开 `get/set → isolate`；换 provider 标为 `notify_d` 的 neutral、target 仍变。
7. `01`：`loader → koishi` 改虚线并标 v3/v4；`waterfall` 标「Cordis/dsh 实现词，非论文词」。
8. analysis：删「下方参考文献地图」悬空指针；inertia 拆两级；「Definition 1–74」标明 74 是 entry。

我仍坚持、他们没写进错误清单的：`≈` vs `≃`（Theorem 61 结论是 `≈`）；没有 Unloading 间隔就没有 Theorem 63 的可读性。这两条入口仍偏薄。

不要用 Theorem 73 证明 dsh 热改 plugin 安全。不要把 capability seam 读进 `(d,p,e)`。

---

## 6. 给互审讨论用的 3 个尖锐问题

1. **Algorithm 1 的 `value ∘ inverse` 在论文自己的「`f ∘ g` = `f` after `g`」定义下是 FIFO。** TypeScript 的 `ctx.dispose = dispose ∘ ctx.dispose` 究竟是后进先出，还是伪代码笔误？若运行时是 FIFO，§5 与 Theorem 16 对不上，实现对应应从 7 再往下；若只是笔误，Fable 5 把这列为「形式化减分」是否过重？三方都还没读源码。

2. **`notify_d` 还能不能当空间轴的「局部判据」？** 换 provider 时 Definition 26 给出 neutral，Definition 46 / §4.2 / Algorithm 5 仍走 L-Leave。学习包现在 04 图走满足性，wait-what 走 target，analysis 表格停在 `notify_d`。是该把 Definition 26 降为教学脚手架，还是论文 §3.2.2 的局部贡献本来就比 §4 弱一档、笔记应并排写明？

3. **`fiber.dispose`「并发启动 effects」（§5.1.3）与 Theorem 16「每个 inverse 碰到自己当初的状态」如何同时成立？** 是 composite disposer 在 await 意义上仍 LIFO、那句 concurrently 只指 child unload 与 sibling 通知，还是元理论必须加「dispose 顺序化」假设？这个问题不先定，就不能说 Table 2「与规则对得上」撑得住 8 分。
