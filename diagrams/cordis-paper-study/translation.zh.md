# 时空可组合性的编程范式

**原文：** Yifan Shi（北京大学 / DeepSeek-AI）、Wei Zhang（北京大学）、Tianyi Cui（DeepSeek-AI），《A Programming Paradigm for Spatiotemporal Composability》，Typst 草稿 2026-08-13，88 页。

**译注：** 标识符、规则名、定理号保持英文。证明为忠实压缩；每个 Definition / Theorem / Lemma / Corollary 的**命题**均译出。软连字符与页码噪声已按 PDF 语义修复。

## 摘要

现代软件——从插件系统到自演进的 agent harness——越来越需要动态组合，但其形式基础仍不充分。我们把问题分成两个正交维：**时间可组合性**（卸下组件时能完全撤销其副作用）与**空间可组合性**（声明并反应式管理组件间依赖）。我们把经典 effect 与 coeffect 提升为运行时机制。具体地，我们形式化 **revertible effects**：每次 context 变换都带一个由运行时跟踪的 inverse。我们形式化 **reactive coeffects**：每次 context 变化都按组件的 coeffect specification 通知该组件。我们把 effect context 与 coeffect context 合成单一 **context 类型**，这构成一种编程范式。随后把这些机制收成 **component**，并给出动态组合演算；其元理论把时空可组合性从单个组件带到交错的整系统。我们在 **Cordis** 中实现这些想法：Cordis 是时空可组合性的元框架，提供带 effect 跟踪与 coeffect 解析的核心库，以及带配置调和与热模块替换的声明式 component loader。

## 目录（对应原文页码）

1. Introduction（p.4）— 1.1 可组合性的两维；1.2 动机（插件 / 自演进 harness / 粗粒度权宜）；1.3 贡献
2. Preliminaries（p.7）— effects；coeffects；与动态可组合性的关系
3. Revertible Effects and Reactive Coeffects（p.9）
4. A Calculus of Dynamic Composition（p.28）
5. Implementation and Case Study（p.54）— 含 Koishi（p.66）
6. Discussion（p.67）
7. Related Work（p.74）
8. Conclusion（p.79）
9. References（p.80）

---

## 1. 引言

组合——用较简单的部分装配复杂系统——是软件工程的基本原则 [1]。传统上组合是静态的：函数调用、模块导入、类继承在编译期解析，执行期间固定。但现代软件越来越要求**动态组合**：组件在运行时加载、卸载、再配置。插件架构 [2] 与自演进 agent harness 都需要能安全地即时增删功能；当前实践却 defer 给粗粒度机制 [3]，只能靠重启来再配置，从而丢掉运行时状态。动态组合的实践重要性在增长，其理论基础相对静态组合仍不充分。

### 1.1 可组合性的两维

在代数层面的组合之外，我们识别两个正交维：

- **时间可组合性**针对时间：卸下组件时，它在共享环境上做的修改必须被完整、安全地反转。这要求跟踪该组件的每项资源分配、事件注册、状态变异，并保证卸下时有序回收。
- **空间可组合性**针对空间：组件必须能以结构化、可验证的方式声明、发现、解析彼此依赖。这要求管理依赖拓扑，并在依赖变化时协调生命周期。

在静态设定里，时间可组合性退化成词法作用域（如 RAII [4]、bracket [5]），空间可组合性退化成模块导入解析 [6]。在动态设定里，组件在运行时到达与离开，两维都显著变难：时间维必须处理作用域不被词法界定的长寿命有状态 effect；空间维必须处理执行中出现、消失或更换身份的依赖。

### 1.2 动机例子

#### 1.2.1 插件系统

插件系统是动态组合的典范。我们以 VSCode 为代表。

**时间限制。** VSCode 把所有扩展跑在共享的 extension host 进程里。扩展可以动态安装，但该 host 无法在运行时卸载单个扩展的代码。一旦 `activate` 执行过，禁用或卸载需要重启整个 host，波及所有已加载扩展。纯声明式扩展（主题、键位、snippet）没有代码，可以自由移除。按安装量前 100 的扩展中，87 个含可执行代码，移除时因此需要重启。`deactivate` 只是 host 进程终止时的优雅关机回调，并不能实现热移除。而且它把 effect 的处置与 `activate` 里的创建分开，违反关注点局部性，完整清理难以验证。

**空间限制。** VSCode 提供 `extensionDependencies`，但很少被用：前 100 里只有 7 个对非内置扩展声明该字段。稀少反映了扩展 API 的形态：它暴露固定、表层的扩展点（命令、视图、语言功能）。扩展通过这些点向 host 贡献，而不是彼此依赖。跨扩展交互也没有结构契约：`vscode.extensions.getExtension(...).exports` 默认是 `any`。总之 VSCode 把扩展推向 host 提供的固定扩展点，没有安全、结构化的彼此依赖方式。

这两类限制不是 VSCode 独有，在插件系统里普遍存在 [2, 7]，只是程度不同。

#### 1.2.2 自演进的 agent harness

现代 AI agent 依赖运行时 agent harness [8–10]。这些系统可能组合多样工具套件 [11] 与执行环境，治理权限与沙箱，维持 session 状态与持久化，提供 context 管理与记忆 [12]，编排 subagent 与多 agent 工作流 [13]，并向用户与自动化暴露接口。**未来的 harness 可能在持续服务请求的同时生成并部署对自己组件的修改。** 模型合成的可复用工具是组件级自修改的较窄前驱 [14]。每一次这样的修改本身就是动态组合的实例。

因为这些修改持续发生且几乎没有人监督，动态可组合性变得不可或缺。没有时间可组合性，每次自修改都强制全重启，丢掉所有进程内累积状态；如此频率下累计不可用会很大，in-flight 任务被反复打断；更糟的是，错误的自修改可能毁掉用来恢复的那个进程。没有空间可组合性，每个模块必须自己检测并适应它所依赖模块的出现、消失或换身份，且只能用 ad hoc 手段；更糟的是，朴素代码替换可能静默弄坏 dependents，或引入只在 reload 时才暴露的循环依赖。

#### 1.2.3 粗粒度权宜之计

动态可组合性较少被形式关注，原因之一是操作系统与容器编排器已经提供粗粒度替代。操作系统在**进程**粒度给时间可组合性；容器编排器 [3] 在**服务**粒度给空间可组合性。实践中多数软件靠这些机制忍受细粒度可组合性的缺失：行为不良的模块靠重启进程处理，服务依赖靠编排器管理。

但权宜代价很大。时间上，每次重启丢掉进程内状态（缓存、连接、部分计算），重建要数秒到数分钟 [15]；过渡期保可用需要冗余副本。空间上，容器级编排无法表达同地址空间组件间的依赖，并把本可以是本地函数调用的交互变成网络开销。两套机制都作用在进程/容器边界，而现代系统越来越在更细的层次组合。粒度错配要求一种与组件同层管理 effect 与依赖的组合抽象。

### 1.3 贡献

动态可组合性的两维分别是：计算如何修改环境，以及如何依赖环境。这正是 effect 系统 [16, 17] 与 coeffect 系统 [18, 19] 所形式化的。但现有表述把推理限制在词法固定作用域的编译期分析，不能延伸到组件运行时到达与离开的动态场景。把 effect 提升为可撤销的运行时模型、把 coeffect 提升为反应式依赖解析，我们就得到动态可组合性的统一形式基础——语言无关，适用于任何需要动态组合的软件架构。贡献如下：

1. 形式化 revertible effects（§3.1）：每次 context 变换带显式 inverse，运行时跟踪；跟踪与恢复保持复合，卸下组件时恢复 context。此为局部时间可组合性。
2. 形式化 reactive coeffects（§3.2）：组件把所需 coeffect 声明为 specification；每次 context 变化按该 specification 通知为 activating、deactivating 或 neutral。此为局部空间可组合性。
3. 把 effect context 与 coeffect context 合成单一 context 类型（§3.3）；余效应上的观察等价给效应提供独立性，构成时空可组合性的编程范式。
4. 给出动态组合演算（§4）：把两机制收成 component，并给生命周期配操作语义。元理论把时空可组合性从单个组件带到交错的整系统。
5. 在 Cordis 中实现（§5）：元框架提供实现形式模型的核心库（effect 跟踪与 coeffect 解析），以及带配置调和与 HMR 的声明式 component loader。

---

## 2. 预备知识

本节固定 effect / coeffect 系统的记号。假定熟悉基本类型论与范畴论。目标是引入 §3 将操作化为运行时机制的关键抽象。

### 2.1 Effects

在简单类型 λ 演算（STLC）[20, 21] 中，判断 `Γ ⊢ t : T` 表示项 `t` 在 context `Γ` 下有类型 `T`。Effect 系统给结果类型加注解，描述计算可能产生的副作用：`Γ ⊢ t : T_effect`（式 1）。注解取自一个 effect 代数。该路线始于 Lucassen 与 Gifford [22] 的 kinded 类型系统（类型、effect、region），用于发现并行程序的调度约束。

**Monadic effects。** Moggi [16] 用 monad 给计算效应做范畴建模；Wadler [23] 在 Haskell 中推广。Monad `(T, η, μ)` 把有效应计算封装为 `T(A)`。经典实例：Maybe、State、IO。

**Algebraic effects。** Plotkin 与 Power [17, 24] 表明代数运算决定 monad，使 effect 接口与实现解耦。签名 `Σ` 声明运算（如 state 的 `get`/`put`）；程序自由调用运算，不承诺解释。Plotkin 与 Pretnar [25] 引入 effect handler：`handle e with { op(v, κ) ↦ … }`（式 2）。Handler 收到参数 `v` 与定界续 `κ`，可调用零次、一次或多次，从而在统一框架中得到异常、协程、非确定性 [26]。Koka [27, 28]、Eff [29]、OCaml 5 [30] 以不同权衡采纳了代数效应。

### 2.2 Coeffects

对偶地，coeffect 系统 [18, 31] 丰富的是 context 而非结果类型：`Γ_coeffect ⊢ t : T`（式 3）。Context 注解取自 coeffect 代数，描述计算对环境的需求：要访问的资源、要持有的权限、要依赖的服务。Effect 建模程序对世界的冲击；coeffect 建模世界对程序的约束。

**Comonadic coeffects。** Uustalu 与 Vene [32] 用（半）幺半 comonad 作为 Moggi 框架的对偶，捕捉 dataflow 与属性求值。Petricek 等 [18] 在此基础上把 coeffect 做成对 context-dependence 的统一静态分析。Comonad `(D, ε, δ)`：`ε` 从 context 取出当前值，`δ` 为嵌套访问复制 context。Environment comonad `D(X)=E×X`；Stream comonad `D(X)=ℕ→X`。

**Graded coeffects。** 更细的跟踪用预序半环作为 coeffect 代数 [33]，后由 Gaboardi 等 [19] 与 graded effects 统一。半环元素注解变量绑定的用量：0 未用、1 线性、n 有界、∞ 无限制。`×` 顺序复合，`+` 并行复合，用于资源跟踪、敏感性分析 [34]、信息流 [35, 36] [37]。

### 2.3 与动态可组合性的关系

Effect 描述计算如何修改环境；coeffect 描述如何依赖环境。这对应 §1 的两维：

- 时间可组合性要求卸载时修改可撤销。相关 effect 是有状态的、持久变换环境的；撤销要求承认 inverse。
- 空间可组合性要求声明并反应式管理组件间依赖。这类依赖正是 coeffect 所捕捉的；管理它们等于对照环境供给做解析。

然而经典系统是静态工具：effect 在词法固定作用域内跟踪、由编译期 handler 卸除；coeffect 注解对照执行前就确定的 context 验证。动态组合要求这些保证对运行时到达与离开的组件成立，对照连续演化的 context。没有固定词法作用域能界定部署后才加载的插件；没有编译期 context 能预知运行时配置里才出现的依赖。

这促使视角转换：不是给静态类型系统加更多注解，而是把 effect/coeffect 的概念结构具体化，让运行时直接操作它们，从而把这些系统静态提供的保证动态地建立起来。

---

## 3. 可撤销效应与反应式余效应

本节把 §2 的概念提升为运行时机制。中心想法是把承载 effect/coeffect 的 typing context 变成 **context 类型**，即把 context 具体化为一等实体。对 effect，建模为带 inverse 的 context 变换，得到局部时间可组合性。对 coeffect context，建模为携带依赖信息的类型，得到局部空间可组合性。余效应上的观察等价再给效应提供独立性。同时承载两者的统一 context 本身构成一种编程范式。

### 3.1 可撤销效应（Revertible Effects）

时间可组合性是：运行时加载/卸载组件，卸载后共享环境恢复到组合前状态。每个修改必须既可跟踪又可恢复。因此把 effect 建模为类型 `Γ → Γ × (Γ → Γ)`：作用在当前 context 上，得到修改后的 context 与显式 inverse。提供 inverse 使 effect 可撤销；把 inverse 交还运行时使 effect 可跟踪。通过在执行中跟踪并复合这些 inverse，完整环境恢复成为结构保证。

#### 3.1.1 Effect context

任给不纯函数 `f_impure : X → Y`，可变成纯形式 `f : Γ × X → Γ × Y`，所有副作用表示为 `Γ` 上的变换。对固定输入 `x`，映射 `γ ↦ pr1(f(γ,x))` 独立于返回值地捕捉副作用。因此 `Γ` 上的 effect 生活在变换幺半群 `(Γ → Γ, ∘)` 中：封闭、结合、单位为 `id_Γ`。

为建模可撤销，把变换 `f` 与撤销它的 `g` 配对，称 `g` 为 `f` 的**左 inverse**（全文简称 inverse）。撤销是单侧的：要求的是 `g ∘ f`，从不要求 `f ∘ g`。

**Definition 1（扭曲复合）。** `(f1, g1) ∘ (f2, g2) ≔ (f1 ∘ f2, g2 ∘ g1)`。左操作数后作用；inverse 以相反顺序累积。这使得 `(Γ→Γ)×(Γ→Γ)` 成为以 `(id,id)` 为单位的幺半群，称为 `Γ` 上的扭曲复合幺半群 `𝔗_Γ`。

**Definition 2（effect context）。** `∂Γ ≔ Γ × (Γ → Γ)`。一对 `(γ, φ)`：`γ` 是当前状态；`φ` 是 accumulator，即已执行 effect 的 inverse 之复合，也是把 context 恢复到初态的函数。初值 `(γ0, id_Γ)`。也写 `∂²Γ = ∂Γ × (∂Γ → ∂Γ)`，并沿塔上升。

**Definition 3（track）。** `track_Γ : (Γ→Γ)×(Γ→Γ) → ∂Γ → ∂Γ`，`track_Γ(f,g) = (γ,φ) ↦ (f(γ), φ ∘ g)`。把前向 `f` 与候选 inverse `g` 变成 effect context 上的变换：用 `f` 变 `γ`，把 `g` 复合进 `φ`。

**Theorem 4。** 对每个 `(f,g)`，图交换：`pr1 ∘ track_Γ(f,g) = f ∘ pr1`。

*证明（压缩）。* 对任意 `(γ,φ)`，左边是 `pr1(f(γ), φ∘g) = f(γ)`，即右边。□

**Theorem 5。** `track_Γ` 是从 `𝔗_Γ` 到 `∂Γ → ∂Γ` 的幺半群同态：单位映到单位；`track((f1,g1)∘(f2,g2)) = track(f1,g1) ∘ track(f2,g2)`。

*证明（压缩）。* 单位：`φ ∘ id = φ`。乘法：先 `track(f2,g2)` 得 `(f2(γ), φ∘g2)`，再 `track(f1,g1)` 得 `(f1(f2(γ)), φ∘g2∘g1)`，即扭曲复合的 track。□

**Definition 6（recover）。** `recover_Γ(γ,φ) = (φ(γ), id_Γ)`。把恢复函数作用到当前状态并重置 accumulator。

**Theorem 7。** 对每个 `(γ,φ)` 及满足 `g(f(γ))=γ` 的 `(f,g)`：`recover(track(f,g)(γ,φ)) = recover(γ,φ)`。

*证明（压缩）。* 左边 `recover(f(γ), φ∘g) = (φ(g(f(γ))), id) = (φ(γ), id)`。□

由 Theorem 5，一串 track 等于扭曲复合的一次 track；若每步 `gi(δi)=δ_{i-1}`，则整串满足 Theorem 7 的假设。从 `(γ0, id)` 出发，恢复把如此到达的每个状态带回 `(γ0, id)`。若 `g∘f = id_Γ`，假设在每个状态成立。我们称 `φ(γ)=γ0` 为 `∂Γ` 中状态的 **soundness invariant**。

#### 3.1.2 可撤销 effect 函数

上一节把 inverse 当作先验给定：一个 `g` 必须服务 effect 被应用的每个状态。实践中 inverse 必须在应用点由调用者提供。而且 recover 是全有或全无，不能选择性撤销一个 effect。因此在输入侧改为 `Γ → ∂Γ`（每步返回 inverse），在输出侧改为 `∂Γ → ∂²Γ`（可单独撤销一层）。

**Definition 8。** `𝔈_Γ ≔ Γ → Γ × (Γ→Γ)`。见证精化 `𝔈_Γ*` 还要求：对每个 `γ`，若 `e(γ)=(δ,g)` 则 `g(δ)=γ`。`𝔈_Γ*` 的元素按状态选择 inverse；约束只在应用处成立。单一满足 `g∘f=id` 的 `g` 在每个状态见证，并诱导同态（Theorem 11）。

因为 `𝔈_Γ` 不再是 `Γ` 上的自同态，需要新复合：

**Definition 9（effect 复合 ⋄）。** `(f ⋄ g)(γ)`：先 `g(γ)=(δ,s)`，再 `f(δ)=(ε,t)`，返回 `(ε, s∘t)`。

**Theorem 10。** `(𝔈_Γ, ⋄)` 是以 `η_Γ = γ ↦ (γ, id)` 为单位的幺半群；赋值 `(f,g) ↦ γ ↦ (f(γ),g)` 是 `𝔗_Γ → 𝔈_Γ` 的幺半群同态。

*证明（压缩）。* 结合律与单位由 `∘` 逐分量继承。同态：`(e1 ⋄ e2)(γ)=(f1(f2(γ)), g2∘g1)`。□

**Theorem 11。** 见证在 ⋄ 下保持；一致 inverse 在每个状态见证。即 `𝔈_Γ*` 是子幺半群；Theorem 10 的同态把每个 `g∘f=id` 的对送进 `𝔈_Γ*`。

*证明（压缩）。* 单位显然。封闭：`s(δ)=γ` 且 `t(ε)=δ` 则 `(s∘t)(ε)=γ`。一致 inverse 即对每个 `γ` 有 `g(f(γ))=γ`。□

**Definition 12（effect 提升）。** `effect_Γ(e)(γ,φ)`：设 `e(γ)=(δ,g)`，返回 `((δ, φ∘g), track_Γ(g, pr1∘e))`。提升后的 inverse 本身是把两个方向对调后再 track：撤销该 effect 是用 `g` 变状态，撤销这次撤销就是再做一次 effect（`pr1∘e`）。

**Theorem 13。** `effect_Γ(f) ⋄ effect_Γ(g) = effect_Γ(f ⋄ g)`。

*证明（压缩）。* 展开 Definition 12，用 Theorem 5 把两层 track 合成一层。□

**Theorem 14。** 设 `e∈𝔈_Γ`，`f=pr1∘e`，`e'=effect_Γ(e)`，`f'=pr1∘e'`。则 (1) `pr1∘f' = f∘pr1`；(2) 在每个 `(γ,φ)`，提升 inverse `g'` 与原 inverse `g` 满足 `pr1∘g' = g∘pr1`。

*证明（压缩）。* (1) 即 Definition 12 的状态分量。(2) 即 Theorem 4 用于 `g'=track(g,f)`。□

**Theorem 15。** 设 `e∈𝔈_Γ*`，`(δ,g)=e(γ)`，`(Δ,g')=effect_Γ(e)(γ,φ)`。则 `g'(Δ)=(γ, φ∘g∘f)`。**状态被精确恢复。** Accumulator 也恢复（即 `effect_Γ(e)∈𝔈_{∂Γ}*`）当且仅当 `g∘f=id_Γ`；但无论如何 `(φ∘g∘f)(γ)=φ(γ)`，soundness invariant 保持。

*证明（压缩）。* `Δ=(δ,φ∘g)`，`g'=track(g,f)`，故 `g'(Δ)=(g(δ), φ∘g∘f)=(γ, φ∘g∘f)`。对每个输入都等于 `(γ,φ)` 需要 `g∘f=id`。最后 `φ(g(δ))=φ(γ)`。□

因此下层三角形只在 inverse 于每个状态都撤销 `f` 时闭合；`effect_Γ` 并不把 `𝔈_Γ*` 送进 `𝔈_{∂Γ}*`。但在 `γ` 处总有 `recover(g'(Δ))=recover(γ,φ)`。

**Theorem 16。** 设 `e1,…,en∈𝔈_Γ*` 从 `(γ0,id)` 按序应用，再按相反顺序撤销。则 (1) 每次 revert 恢复到该次应用所针对的 context 状态；(2) 每个中间状态满足 soundness invariant。

*证明（压缩）。* 应用把 `(γ,φ)` 带到 `(δ,φ∘g)` 且 `g(δ)=γ`，由 Theorem 7 保持 `φ(γ)`。逆序撤销把每个 inverse 交还给它自己产生的状态，由 Theorem 15 精确恢复前态；两结论都不依赖 inverse 收到的 accumulator。□

#### 3.1.3 Effect 的独立性

Theorem 16 覆盖「在自己的应用状态上撤销」。从运行系统里撤一个组件、或若干组件的 effect 交错时，inverse 会碰到被外来 effect 移动过的状态。这要求一个 effect 能做的每个变换（前向与所产 inverse）与另一个的每个变换交换。单一 accumulator 解决不了：`φ` 按一种顺序一次性跑完所有 inverse。

**Definition 17。** `𝔐(e)` 是由 `e` 的前向映射与 `e` 在各状态产出的 inverse 生成的 `Γ→Γ` 子幺半群。

**Lemma 18。** (1) 交换可在生成元上判定：两生成集两两交换则两幺半群两两交换。(2) `⋄` 不扩大变换幺半群：`𝔐(e1 ⋄ e2) ⊆ ⟨𝔐(e1) ∪ 𝔐(e2)⟩`。

*证明（压缩）。* (1) 与给定映射交换的映射构成子幺半群。(2) `e1⋄e2` 的前向是两前向之复合，产出的 inverse 是各产出 inverse 之复合。□

**Definition 19（独立）。** `e1,e2` 独立当：(1) `∀f∈𝔐(e1), g∈𝔐(e2). f∘g=g∘f`；(2) 任一方的变换不扰乱另一方产出的 inverse：`pr2(e1(g(γ)))=pr2(e1(γ))`（对称）。家族两两独立按此定义。一个 effect 与自己独立等于要求 `𝔐(e)` 交换。

**Theorem 20。** 设两两独立的 `e1,…,en∈𝔈_Γ*` 从 `γ0` 按序应用。固定 `j`，写去掉 `ej` 后的状态为 `δ'`。则对每个 `u≥j`：(1) `δu = fj(δ'u)` 且 `gj(δu)=δ'u`；(2) 每个后续 `ei` 在去掉 `ej` 的状态上产出同一个 `gi`。

*证明（压缩）。* (1) 对 `u` 归纳；归纳步用独立的交换把 `fj` 穿过后续前向；`gj` 同样穿过，再用 `ej` 在 `δ_{j-1}` 的见证。(2) 由 (1) 该状态是 `fj` 作用的结果，再用独立的条款 (2)。□

**Corollary 21。** 在同样假设下，在 `δn` 上按 `{1,…,n}` 的**任意排列**应用这 n 个 inverse，都到达 `γ0`。

*证明（压缩）。* 对 `n` 向下归纳：排列以 `j` 开头时，Theorem 20 把状态送到去掉 `ej` 的序列，并保持剩余 inverse。空序列到达 `γ0`。□

LIFO 是其中一种排列，Theorem 16 对它无需独立性。独立性买到所有其他顺序，以及多组件交错的序列；§4.4.2 把它带到整系统的 trace。

局部时间可组合性的判据：对组件应用的每条 effect 序列，accumulator 恢复起点（Theorem 7），逆序撤销把每个 inverse 交还给自己的应用状态（Theorem 16）。加载即应用序列并累积 inverse；卸载即应用 `φ`。判据留下的两件事——非 accumulator 顺序的撤销、与他人交错——由独立性交付（Corollary 21）。独立性失败时，顺序必须由别处承担：组件内靠 accumulator 的 LIFO（§4.3.2），组件间靠声明的 coeffect（§4.3.1）。

### 3.2 反应式余效应（Reactive Coeffects）

空间可组合性是：组件声明彼此依赖，系统在运行时解析、提供、撤回这些依赖。依赖满足必须在共享 context 每次变化时重新求值，以便依赖可用时激活、撤回时停用。因此把依赖建模为 specification，并把每次 context 变化对照 specification 分类为 activating / deactivating / neutral。

#### 3.2.1 Coeffect context

传统 IoC 容器 [38] 把依赖做成键值映射。本节把 IoC 形式化为与 revertible effects 协同的 coeffect context。

**Definition 22。** 给定类型族 `𝒱 : K → Type`，`Σ ≔ (k:K) ⇀ 𝒱_k`，有限偏函数。写 `σ(k)`、`σ[k↦v]`、`σ∖k`、`k∈dom(σ)`。扩展要求 `k∉dom(σ)`，限制要求 `k∈dom(σ)`；违反前置条件报错、不产生转移。也可把每个 `Σ⇀Σ` 读成 `Σ→Maybe(Σ)`。

**Definition 23。** `get(k)(σ)=σ(k)`（需 `k∈dom`）。`set(k,v)(σ)=(σ[k↦v], λσ'. σ'∖k)`（需 `k∉dom`）。值得注意：`set(k,v)` 的类型恰是 `𝔈_Σ*`，因此可以直接套用 §3.1 的机器：`effect_Σ` 自动跟踪并恢复依赖注册。**Coeffect 操作就是 effect，而 effect 可撤销。**

**Definition 24。** key `k` 上的 coeffect 是三元组 `(𝒱_k, ≃_k, 𝒜_k)`：值类型、比较用等价、该值提供给持有组件的操作集。操作 `a` 作用在值上，前两分量构成 `𝒱_k` 上的见证 effect 函数，第三分量是 outcome。操作必须尊重 `≃_k`。提升到 `Σ` 的 `a_Σ` 只读写 `k` 的绑定。若启用 isolation，到达的绑定是 realm 解析到的那个（Definition 28）。操作若依赖另一 key，把该值读进参数；下一小节的反应式纪律在组件运行期间固定该值（Theorem 63）。

#### 3.2.2 Specification 与通知

访问缺失依赖是运行时失败。组件应仅在所声明依赖都在场时激活。对 `d ⊆ K` 定义满足谓词 `σ ⊨ d ≔ ∀k∈d. k∈dom(σ)`（式 24），可判定。对 `σ` 的所有变异都经过 effect 函数，因此满足性变化在每个 effect 边界可检测。这是反应性的代数基础。

**Definition 25。** `𝔇_Σ ≔ Set(K)`，组件向环境声明的依赖集。

**Definition 26。** `notify_d(σ,σ')` 为 activating（从不满足到满足）、deactivating（从满足到不满足）、否则 neutral。

反应式不变量：activating 触发执行组件 effect（全跟踪）；deactivating 触发用 accumulator 恢复。精确操作语义见 §4。

局部空间可组合性判据：组件只在满足 specification 的状态激活，因此从不读缺失绑定；每次 context 变化都被分类，满足性丧失在发生处被检测并驱动停用。判据覆盖 coeffect 顺序的一个方向：若 A 提供 `k`、B 声明 `k`，则 B 只能在 A 激活并提供之后激活。反方向失败：卸 A 会破坏 B 的满足，但一次通知本身不能在 B 拆卸期间保持 `k` 可读，也不能把 A 的恢复拖到 B 完成。把撤回排在它所引起的停用之后，是对其他组件的条件，属于全局形式，由 §4.3.1 提供。

#### 3.2.3 Isolation 与 Interception

基本 `Σ` 是扁平依赖表。实践中同一逻辑依赖可能对不同组件绑定不同值。

**Definition 27（两种实现）。** In-place：变异 context 并返回非平凡 inverse。Derived：留下输入、返回派生 context，inverse 为恒等；恢复即丢弃派生 context。纯函数设定下两者重合；命令式宿主可按操作选择。Isolation 与 interception 直接给 derived realization：不改变共享表，因而没有要跟踪的 inverse，Definition 12 无需提升。

**Definition 28（带 isolation 的 context）。** `Σ_iso ≔ (K ⇀ R) × ((r:R) ⇀ 𝒱_r)`，一对 `(ρ,σ)`：realm 表与按 realm 存的依赖表。键在 `dom(ρ)` 外解析到自身（`ρ(k)=k`）。

**Definition 29。** `get`/`set` 沿 `ρ` 运输 Definition 23 的前置条件。`isolate(k,r)(ρ,σ)=(ρ[k↦r], σ)`：给 `k` 指定 realm `r`，继承依赖表；已 isolation 的键被重指定而非拒绝。这实质上是运行时特设多态。`set` 仍是 effect 函数；`isolate` 不需要 inverse。

**Definition 30（带 interception）。** `Σ_inter ≔ ((k:K)→ℳ_k) × ((k:K) ⇀ (ℳ_k → 𝒱_k))`，`𝔇_inter ≔ (k:K) ⇀ ℳ_k`。Context 是 `(ι,σ)`：`ι` 为 context 携带的 metadata（默认空），`σ` 把 key 映到从 metadata 到值的 provider 函数。每个 key 的 metadata 带幺半群 `(ℳ_k, ⊕_k, ε_k)`。

**Definition 31。** `get(k,μ)` 计算 `σ(k)(μ ⊕_k ι(k))`。`set` 安装 provider 函数。`intercept(k,ν)` 把 `ν` 合并进 `ι(k)`。合并右偏，`ι(k)` 优先，使外围 context 能约束组件如何使用 coeffect 而不改组件（例如 §6.3）。

### 3.3 Context 范式

#### 3.3.1 统一 context

**Definition 32。** `Γ_∞ ≔ μΓ. Γ × (Γ→Γ) × Σ`。三分量：递归的当前状态、本层 accumulator、coeffect context。`effect` 把 `𝔈_{Γ_∞}` 映到自身，把 `∂`-塔收成自相似类型。`𝒱` 不受限，任何需跨组件共享的状态都可编码为依赖——`Σ` 涵盖所有共享可变状态，不只是组件间依赖。组件与环境的每次交互都经过这一个实体。

递归结构支持层次控制：父 context 聚合多层子 effect，形成树状控制。加载=执行 effect（插入）；卸载=恢复 effect（拔出，不影响其他运行组件）；不同层次可独立装卸。

#### 3.3.2 观察等价

§3.1 的恢复保证断言状态相等（Theorem 7），这是理想化：物理状态无法原样恢复。例如 `free` 不恢复 `malloc` 前的堆布局；生成名被丢弃后下次创建会拿到新名 [39]。因此 §3 的相等应读成等价 `≃`，且取观察等价：无观察者能区分时两状态相关。观察者得到的是 context 携带的 coeffects（Definition 24 各带自己的等价），context 上的关系由它们装配。商掉它，就买到 §3.1.3 要的独立性。

**Definition 33。** `σ ≃ σ'` 当定义域相同且每个 key 上值按 `≃_k` 相关；`γ ≃ γ'` 当其 coeffect 投影相关。未被任何 key 绑定的部分被遗忘——这才让 Theorem 7 能按 `≃` 读。相关状态有相同定义域，因此同意 `σ⊨d` 与 `notify_d`；反应性是 `Σ/≃` 的性质。

**Definition 34（不可区分）。** 值上的 test 是操作生成元上的有限字。`v ≈_𝒜 v'` 当每个 test 在两边同有定义且 outcome 相同。

**Lemma 35。** 不可区分是操作所尊重的最粗关系：每个操作尊重它；任何被所有操作尊重的等价都含于它。因此每个可接受的 `≃_k` 含于 `≈_{𝒜_k}`，且后者自身可接受。

*证明（压缩）。* 前缀一个字母仍是 test，故前向与 inverse 保持不可区分，单字母 test 给出 outcome 相等。反之，尊重把关系沿每个字母运送。□

**Definition 36。** 映射 `f` 尊重 `≃` 当相关输入给出相关输出。两映射相关当它们在每个状态同意（按 `≃`）。`∂Γ` 中的对按两分量相关。

**Definition 37。** 把 Definition 8 读到 `≃`：`e∈𝔈_Γ*` 当 `e` 作为 `Γ→∂Γ` 尊重 `≃`，且 `e(γ)=(δ,g)` 时 `g(δ)≃γ` 且 `g` 尊重 `≃`。`≃` 取相等即回到 Definition 8。

**Lemma 38。** 在此阅读下，§3.1 中每个状态相等把 `=` 换成 `≃` 仍成立；从 `(γ0,id)` 可达的每个状态的 accumulator 尊重 `≃`。

*证明（压缩）。* Accumulator 是尊重 `≃` 的 inverse 之复合。§3.1 的证明原样通过：从 `g2(δ2)≃δ1` 与 `g1(δ1)≃γ` 得 `(g1∘g2)(δ2)≃γ`。□

**Definition 39。** 操作 `a,a'` 独立当它们的提升作为 effect 函数独立，且任一方的变换不扰乱另一方的 outcome。Key `k` **commutative** 当 `𝒜_k` 中任两操作独立（含与自己）。

**Theorem 40。** 不同 key 上的操作独立。

*证明（压缩）。* 每个生成元只读写自己的 key；不同 key 的这类映射交换；Lemma 18 扩到幺半群。`a_Σ` 的 inverse 与 outcome 只由 `σ(k)` 决定，而另一方的生成元不动该分量。□

典型：独立加减的表（路由、监听器）是 commutative；有序链（middleware）不是。分配器是否 commutative 取决于接口是否按相等比较地址。

**Definition 41（coeffect-mediated effect）。** `𝔈_Σ^𝒜` 是含单位、并对「执行一个操作再按 outcome 选择续」封闭的最小集。参数可以依赖已得 outcome。

**Theorem 42。** 若 `e1,e2∈𝔈_Σ^𝒜` 且两者都出现操作的每个 key 都 commutative，则 `e1,e2` 独立。

*证明（压缩）。* 对 Definition 41 归纳，`𝔐(ei)` 落在所出现操作的生成元生成的子幺半群里。条款 (1) 归约到生成元交换：不同 key 用 Theorem 40，同一 key 用 commutative 假设。条款 (2) 对 `e1` 的构造归纳：独立保证在被 `g` 移动的状态上得到同一 inverse 与同一 outcome，因而选择同一续。□

每个共享位置绑到自己的 key，是范式的纪律而非构造的性质；不能具体化为 coeffect 的位置落在 §6.1 边界外。Key 是否 commutative 是该 key 发布的接口的性质，义务在提供方。

交换的部分由 effect 承担（Corollary 21 按系统方便的顺序撤销）。顺序敏感的部分由 coeffect 承担：组件内 accumulator 的 LIFO，组件间声明的 coeffect。可组合性因此在组件粒度而非单个 effect 粒度获得——这是 §4 的尺度。

#### 3.3.3 安置该范式

编程范式的根本差别在如何处理副作用。两极：

- **显式状态穿线（函数式）。** State monad 等带来强组合保证，但每个调用链函数都要接受并返回状态；effect 维增多时 monad 堆叠或 handler 样板膨胀。
- **隐式变异（命令式/OOP）。** React 的 `useEffect` 把持久副作用注册到内部 fiber，目标与机制都不作为显式参数。Java 的 service locator（如 Spring `getBean`）从进程级注册表取依赖，关系隐式、分散。理解 `f()` 如何修改或依赖系统需要传递地读实现；移动或删除调用可能静默破坏远处不变量。

Context 范式结合函数式的可追溯与命令式的工效：effect 与 coeffect 都通过显式 context 参数介导。每个操作可归因到被调用的那个 context，因而归因到该 context 所属的组件。开发者为每个原子操作提供 inverse，复合的 inverse 由复合得到（§3.1），组件的拆卸从加载导出而非另写一份。组件只声明所需依赖，运行时自动解析与重接（§3.2）。两个方向上，本会落在开发者纪律上的正确性变成范式的结构性质。

---

## 4. 动态组合演算

§3 只建立局部形式。带到整系统需要把系统分解为 component：每个把 coeffect specification 与见证 effect 函数配对，使与共享环境的每次交互可归因到其中一个。§4.1–4.2 给出最小演算（转移原子、立即、无失败）；§4.3 放弃这三条，得到真实运行时实现的演算；§4.4 建立 preservation、全局时空可组合性、progress、confluence。

### 4.1 Component 与 Fiber

**Definition 43。** `ℭ_Γ ≔ 𝔇_Γ × 𝔓_Γ × 𝔈_Γ*`，三元组 `(d,p,e)`：`d` 声明从环境读的依赖；`p=Set(K)` 声明可提供的 key，effect 函数不写 `p` 外的 key；`e` 是激活时贡献的 effect 及撤回它们的 inverse。同一 registry 中没有两个 fiber 的 `p` 相交。本章不引入 realm，每个 key 在一个共享 realm 上读，因此 provider 唯一。非空 provision 的组件同时只有一个 fiber；多次实例化常见于只消费或只注册他人的组件。

最简生命周期是两状态（Figure 1）：Inactive / Active，规则 L-Unload / L-Reload。

**Definition 44（fiber）。** 实例化 `(d,p,e)` 的 fiber 是 `⟨d,p,e,π,σ,τ,θ⟩`：parent `π∈𝔑∪{root}`；自己的 coeffect 表 `σ`（激活前空）；退休旗 `τ`；生命周期 `θ`。两状态模型中 `θ = Inactive | Active(g,ω)`，`g` 为 accumulator，`ω : d → 𝔑` 为 committed view（转移提交时每个声明 key 对应的 provider 名）。

**Definition 45（registry）。** 状态 `γ` 携带 `F_γ : 𝔑 ⇀ 𝔉_Γ`，parent 指针形成以 `root` 为根的树。Coeffect context 是导出的：`σ_γ ≔ ⋃{σ_m | θ_m = Active}`（式 40）。并有定义是因为 `dom(σ_n)⊆p_n` 且不同 fiber 的 provision 不相交。只并 Active 表，使 fiber 能在尚未撤回任何东西之前停止 provide——§4.3.1 把这变成顺序纪律。名字是原子 [39]：没有规则计算或检查名字结构。

### 4.2 基础演算

**Definition 46（target view）。** `target_n(γ)` 在 `τ_n` 或 `γ ⊭ d_n` 时为 `⊥`，否则把每个声明 key 映到其 provider。状态 **quiescent** 当每个 fiber 已到达其 target：Inactive 对应 `⊥`，Active 对应 committed view 等于 target。记录 provider 而非值，是为了让「另一个 fiber 提供相等值」比较为不等。实现把该映射放在 `fiber.committed`，其哈希在 `fiber.target`（§5.1.3）。

五条规则。编排规则（O-，`⇒`）是编排器可做的动作；生命周期规则（L-，`⟶`）在前提成立时系统主动走。

- **O-Insert：** 新鲜名、合法 parent、provision 与现有不相交 → 插入 Inactive fiber。
- **O-Retire：** 无条件把 `τ` 置 ⊤（请求停止存在）。
- **O-Remove：** 已退休、已 Inactive、无孩子 → 从 registry 删除。先退再删，以免丢掉仍 Active 的 accumulator。
- **L-Reload：** Inactive 且 target≠⊥ → 应用 `e_n`，进入 `Active(g,ω)`。
- **L-Unload：** Active 且 committed≠target → 应用 inverse，回到 Inactive。

**Definition 47（注册原语）。** 应用 `e_n`（或后文的一次 iteration）可以注册组件：代替状态映射，它取该组件、parent=`n` 的 O-Insert，产出的 inverse 是对该 fiber 的 O-Retire。Inverse 必须处处可应用，故退休而非删除（O-Remove 有前提）。留下的条目是 Lemma 57 的 vestigial entry。

**Definition 48（confinement）。** 映射 `f` 局限于 `n`：不改其他 fiber、对 `n` 只改 `σ`；读取只依赖 `σ_n`、各 provider 表在 `d_n` 上的限制、以及无 fiber 表命名的那部分状态。每个 fiber 的 effect 函数必须局限于此（或走 Definition 47 的注册）。组件因此能读所声明的值，但不能读 `d_n` 外的表或任何控制字段。

规则是非确定性的，且纯反应式：不提调度器。对所有序列证明的定理对运行时可能采用的每种调度都成立。

### 4.3 进行中的转移

放弃「整个转移是一步」。

**Definition 49。** `θ = Inactive(ζ) | Reloading(i,g,ω) | Active(g,ω) | Unloading(g,ω,ζ)`。`i` 为剩余 effect iterator；`ζ` 为 outcome（`⊥` 或错误集 `Ξ` 中的错误）。**Installed** 当处于带 accumulator 与 committed view 的三态之一；**failed** 当 `Inactive(ξ)`。`σ_γ` 仍只并 Active 表：进行中的转移通过自己持有的 `ω` 读 coeffect，不提供自己的。Quiescence 推广为：Inactive 要么已失败要么 target=⊥；Active 则 target=ω；否则不静默。Figure 2 画出这些边。

#### 4.3.1 撤回（Withdrawal）

§3.2 要求 dependents 在依赖之后激活，且依赖只在 dependents 停用之后撤回 provision。前一半基础演算已有。后一半必须让消费者在自己的拆卸期间仍能读 `k`（关闭连接池通常要把连接交还给提供者）。基础 L-Unload 把 provision 移除与跑 inverse 并成一步，没有间隔。

**Definition 50。** `relied_n(γ)` 当另一 installed fiber 把某 key 解析到 `n`。

- **L-Leave：** Active 且 target≠ω → 进入 Unloading，**停止 provide**，但 committed view 与他人的 view 仍在。
- **L-Unload：** Unloading 且 **¬relied_n** → 应用 accumulator，进入 Inactive(ζ)。这是演算中唯一应用 accumulator 的规则。

可见性一半由 committed view 承担（L-Unload 最后才丢弃）；顺序一半由 guard `¬relied` 承担。Guard 按绑定而非按 fiber：不声明 `n` 的 key 的 fiber 不构成障碍。通常这类 guard 会死锁；这里不会，因为 Unloading 已离开 `σ_γ` 的并，不再有 target 能指向 `n`，每个曾 commit 到 `n` 的消费者自己也在离开（Theorem 66）。Guard 沿 coeffect 排序停用，不沿 fiber 树：父可以在孩子仍 Unloading 时跑 inverse。

#### 4.3.2 迭代

**Definition 51。** Effect iterator `𝔈_Γ^{iter} ≔ μℑ. Γ → Γ × (Γ→Γ) × Maybe(ℑ)`，见证版要求每个产出的 `g` 满足 `g(δ)≃γ`。`Nothing` 结束；`Just(i)` 给出下一 iteration。这是被具体化的定界续，对应主流语言的 `yield` [43]。

**Definition 52。** `effect^{iter}_Γ` 递归：每步把 inverse 按应用序复合进 `φ`，accumulator 应用时自然 LIFO。Iterator 本身是 effect，可出现在 effect 能出现的任何地方。实现在每个变异点接受 iterator（§5.1.1）。

此后 `e_n` 读成 `𝔈_Γ^{iter*}`。L-Reload 拆成：

- **L-Begin：** Inactive(⊥) 且 target≠⊥ → Reloading(`e_n`, id, ω)
- **L-Iter：** Reloading 且 target 仍为 ω 且 iteration 给出 Just → 复合 inverse，留下下一 iterator
- **L-Finish：** 同上但 Nothing → Active
- **L-Divert：** Reloading 且 target≠ω → 经 Unloading 离开（可中止当前 iteration，或让它落地）。从未 Active 过的 fiber 的 guard 空虚。

普通 `𝔈_Γ` 是第一次 iteration 就 Nothing 的退化情形。

#### 4.3.3 异步

Iteration 可产出 `Future(A)`：提交与解析之间外部状态可变。一旦发射，iteration **必须落地**（inertia）；飞行中 target 翻转不能靠中止回答，只能走 L-Divert 的落地分支，然后停用。本层不加规则，只限制宿主可取 L-Divert 的哪一分支。停用也可直接链回激活：L-Unload 对 target 无前提，随后 L-Begin 可立即开始新转移。这就是实现里 reload 与 unload 的互链。

#### 4.3.4 失败

**Definition（failure iterator）。** Iteration 可以 `Left(ξ)` 代替三元组。见证只约束 Right。新增：

- **L-Raise：** Reloading 且 iterator 给出 Left(ξ) → Unloading(g, ω, ξ)

L-Raise 先恢复再记录。失败像每次停用一样路由，使每个 outcome 只经 L-Unload 可达——这是 Theorem 59 所依赖的单一事实。L-Begin 要求 Inactive(⊥)，故错误 outcome 不重新进入生命周期：对该环境已显示不健全的 effect 函数不再重试。失败记在 fiber 上，不传播给 parent；插件宿主希望兄弟继续跑。

### 4.4 元理论

十规则。以下每个性质都是关于步骤序列的。状态相等读成 Definition 33 的 `≃`（外加控制字段同意）。另有 `≈`：除控制字段外同意——恢复精确性比较表与环境状态，忘记哪条 fiber 安装了它们。

**Definition 53。** 步骤 `step^t = r(n)`。从空 registry 的 `γ^0` 开始。Fiber `n` 的 **episode** 是 `installed_n` 成立的极大指标区间。每步因式分解为 `γ^{t+1} = edit^t(Ψ^t(γ^t))`：`Ψ^t` 是 iterator 的前向或 Unload 时的 accumulator 或 id；`edit^t` 写命名的控制字段。Table 1 列出十规则对各字段的写。

**Lemma 54。** 结合 Table 1 与 confinement：(1) 表 `σ_m` 只在作用于 `m` 的步骤、且在 `Ψ` 内改变；(2) `ω_n` 只在 L-Begin 出现、只在 L-Unload 消失，故在 episode 内为常量；(3) 只有 L-Unload 应用 `g_n`；(4) installed 的升起/落下只由 L-Begin / L-Unload；(5) `π,d,p,e` 随条目出现后不再写，`τ` 单调只由 O-Retire 置 ⊤。

**Lemma 55（≃-不变性）。** 若 `γ≃γ'`，则规则在 `γ` 作用于 `n` 当且仅当在 `γ'` 同样作用，到达状态再次 `≃`。前提只读关系所保留的成分；`Ψ` 尊重 `≃`。

**Lemma 56（等变）。** 名字的双射重命名与规则交换。下文结果读到重命名。

**Lemma 57（vestigial entries）。** 称 `n` vestigial 当已退休、Inactive(⊥)、空表、无孩子；此时 `γ ≈ γ∖n`。作用于其他 fiber 的规则看不见它；O-Insert 抽到该名或宣称其 key 是例外。

去掉 §4.3.1 会失去 Definition 58 的 (3)(4) 与 Theorem 63；另外三小节可简化而不扰下文结果。

#### 4.4.1 Preservation

**Definition 58（良构 registry）。** (1) parent 落在 registry 或 root；(2) 不同 fiber 的 `p` 不相交；(3) installed 则 `ω` 在 `d` 上全定义且取值在 registry 内；(4) installed 且 `ω(k)=m` 则 `m` 也 installed。

**Theorem 59（Preservation）。** 良构在每步下保持。

*证明（压缩）。* (1) 只有 Insert/Remove 写 `π` 或定义域，前提保证树边。(2) Insert 的不相交前提；没有其他规则写 `p`。(3)(4) 由 Lemma 54：`ω` 只在 L-Begin 写入且取自当时的 providers；L-Unload 的 `¬relied` 保证没有 installed 的 `ω` 仍指向正被卸下的 fiber；O-Remove 的对象未 installed。失败也走 Unloading，不必为错误 outcome 重复论证。□

#### 4.4.2 时间可组合性（全局）

**Definition 60。** Iterator 的 `reach` 与 `𝔐` 沿 continuation 关闭。两 iterator 独立：变换幺半群交换，且一方移动状态不改变另一方产出的 inverse **与 continuation**。步骤序列两两独立指所出现的各 `e_n` 两两独立。

**Theorem 61（Recovery exactness）。** 序列两两独立。`n` 的 episode 在 `b` 打开，`u` 在其中。设 `[b,u)` 中作用于非 `n` 的步骤为 `t1..tl`。则 `g_n^u (γ^u) ≈ (Ψ^{t_l} ∘ ⋯ ∘ Ψ^{t_1})(γ^b)`。即：在 `γ^u` 应用 `n` 的 accumulator，得到（控制字段不计）从 `γ^b` 只跑那些外来步骤会到达的状态。

*证明（压缩）。* 对 `u` 归纳。作用于 `n` 时，见证给出本次 inverse 撤销本次前向，accumulator 更新为 `g∘h`，指标集不变（Theorem 7 逐步算）。作用于他人时，独立性让 `g_n` 穿过 `Ψ`，把该 `Ψ` 接到右边。□

**Corollary 62（Terminal recovery）。** Episode 关闭时，无论 outcome，`γ^{u+1}` 等于从未开始 `n` 时外来步骤单独产生的状态（`≈`）。O-Remove 的前提只允许 Inactive，也什么都不留下。

Coeffect 的 `set` 在不相交 key 上无需额外假设即独立（Definition 58(2)）。一般独立性由 §3.3.2 / Theorem 42 卸除。

#### 4.4.3 空间可组合性（全局）

**Theorem 63（Ordering）。** L-Begin 仅当 `γ ⊨ d`。进一步，若 `m` 的 episode 把 `k` 解析到 `n`，则在该 episode 内：(1) `ω_m(k)` 保持为 `n`；(2) `n` 的 episode 严格包围 `m` 的（若 `n` 关闭）；(3) `k` 在 `σ_n` 中且值等于 `m` 开始时的值。

*证明（压缩）。* L-Begin 的 target≠⊥。(1) Lemma 54(2)。(2) `m` 开始时 `n` 已 Active；若 `n` 先 Unload 则会在 `m` 仍 installed 时 `relied_n`，与 L-Unload 前提矛盾。(3) 该区间内 `n` 只能被 L-Leave 作用（Ψ=id），故 `σ_n` 不变。□

**Theorem 64（Resolution coherence）。** Episode 打开时带 `ω`。θ 在初始区间为 Reloading；该区间内每次 L-Iter/L-Finish 都针对同一 `ω`。离开该区间时恰居其一：(1) L-Finish 进入 Active；或 (2) L-Divert/L-Raise，随后 episode 按 Corollary 62 撤回。Inertia 使飞行中的 iteration 仍落地；保证因此是析取，第二支使第一支安全。

#### 4.4.4 Progress

**Definition 65。** 先行关系 `n ≺ m ≔ p_n ∩ d_m ≠ ∅`。假设 `≺` 无环（自依赖的组件会 `n≺n`）。

**Theorem 66（Progress）。** 假设 `≺` 无环、每个 `len(e_n)≤K`、名字集有限、每步都是生命周期规则。则：(1) 非静默则某生命周期规则可应用（无死锁）；(2) 作用于 `n` 的步数 `S(n) ≤ (K+4)(V(n)+1)`，`V(n)` 为 target 翻转次数，两者有限。因此生命周期步的极大序列止于静默态。

*证明（压缩）。* 非静默的 fiber 按 Table 1 落入 Begin/Iter-Finish-Raise/Divert/Leave 之一。若只剩 Unloading，则沿 `relied` 走 `≺` 升链；无环加有限 registry 使某点 `¬relied`，L-Unload 可应用。终止：target 不变的极大区间上至多 `K+4` 步；target 翻转要么消耗严格 `≺`-下方 fiber 的一步，要么是 `τ` 提供的唯一一次翻转。对无环 `≺` 递归有界。□

有限 `N` 是假设：排除无界自注册。实现带 isolation 时 view 仍记录 providing fiber（`fiber.committed`），定理在 scoped resolution 下仍有词汇。

#### 4.4.5 Confluence

动态历史不留痕迹：无论经历怎样的激活/停用序列，静默态等于「按依赖序各加载一次、从未卸载」的静态装配。这是动态组合版的「与从零求值一致」，对标增量计算的 change propagation [45]。只谈 `⟶`；编排步是输入。

**Definition 67（support）。** Fiber 受支持当未退休、注册它的 fiber 受支持、且所声明每个 key 由受支持 fiber 提供。`m ⊲ n ≔ m≺n ∨ π_n=m`。Support set `A` 是该递归的解。

**Lemma 68。** `≺` 无环且状态由步骤到达 ⇒ `⊲` 良基，`A` 是 `τ,π,d,p` 的函数。循环若混用 `≺` 与 parent，需要某 `m` 声明其子树才提供的 key；但 L-Begin 时该 key 已有 Active provider，第二条 provider 永不注册。

**Definition 69（provision 上全）。** 完成的激活安装了 `p` 的每个 key。

**Lemma 70。** 静默、无失败、每个组件 provision 上全 ⇒ `A` 恰为 Active 集合。

**Lemma 71（Transposition）。** 两两独立且良构。相邻两步作用于不同 fiber：若都是激活规则且后一步在前一状态也可应用，则交换后终点相同；激活规则与（不注册对方的）编排规则同理。

**Lemma 72（Deletion）。** 在 Theorem 73 的假设下，删除一个关闭的 episode 及其注册名上的步骤，留下 `≈` 等于原静默态、在那些名之外 `≃` 相等的序列。

**Theorem 73（Confluence）。** 到达无失败的静默 `γ^T`，步骤两两独立，组件 provision 上全，`A` 如 Definition 67。则：(1) **Canonical form：** 从 `γ^0` 可经「同样编排步 + 对 `A` 的 `⊲`-线性化各一个 episode」到达（被撤回的 vestigial 名不计）；(2) **Confluence：** 两段取同样编排步的序列，经 Lemma 56 重命名后，终点 `≃` 且 `≈`。加上 Theorem 66 的终止，生命周期关系有唯一正规形。

*证明（压缩）。* 先用 Lemma 72 按 `⊲`-极大删除所有关闭的 episode；`A` 外的 fiber 不再有生命周期步。编排步用 Lemma 71 挪到插入/注册之后的规范位置。再按 `⊲`-极小把 `A` 的 episode 交换成连续块。两序列约到同一 `A`（注册树由独立的第二条件固定，名字用双射匹配）。失败被排除，因为它是真正的分歧：是否 raise 依赖所跑状态；两静默态只在该 fiber 的 lifecycle 上不同，对状态的贡献仍为空（Corollary 62）。□

这允许把 Cordis 应用当作静态装配来推理。它界定保证：谈的是**状态**，不是沿途 emission（§6.1 的 acquisition vs emission）。

---

## 5. 实现与案例研究

Cordis 把 §3 实现为实践抽象。它是时空可组合性的**元框架**：不规定具体领域（路由、ORM、UI），只供给普遍的动态组合语义。三层：(1) 核心库（§5.1）；(2) component loader（§5.2）；(3) 如 Koishi（§5.3）的应用框架。

### 5.1 核心库

Table 2（理论 → 实现）要点：`Γ_∞`→`ctx`；`𝔈`→返回/yield inverse 的 Effect callback；`effect_Γ(e)`→`ctx.effect(callback)`；`Σ/Σ_iso/Σ_inter`→`ctx[@@store]/@@isolate/@@intercept`；`get/set/isolate/intercept`→同名方法；fiber 各字段→`fiber.uid/inject/apply/parent/ctx/state/dispose/committed/target/inertia`；O-Insert/O-Retire→`ctx.use` 及其 callback 的 inverse；L-* → Algorithm 1 与 5。`LOADING` 对应 Reloading，`FAILED` 对应 Inactive(ξ)。

#### 5.1.1 Effect 跟踪

Cordis 中每次 context 变异都流经 `ctx.effect`。它实现 `effect^{iter}_Γ`：接受 `𝔈` 或 `𝔈^{iter}`（特设多态）。**不检查** `𝔈*` 的见证：inverse 由 callback 提供，是否真恢复是组件作者的义务。Theorem 61 在演算里调用该义务；§6.1 划界。

Algorithm 1：`execute` 驱动 iterator，把每步 inverse 前置复合（LIFO）。每步前咨询 guard；guard 触发则停，只留已累积 inverse。`ctx.effect` 加上自处置（`armed` 使恢复至多一次——两次会把 inverse 用在并非该 effect 产生的状态上）以及父复合（`dispose` 前置到 `ctx.dispose`，即 `∂²Γ` 的递归）。组件层用同一 `execute`，guard 测 `fiber.target` 稳定性。

#### 5.1.2 Coeffect 操作

三槽：`@@store`、`@@isolate`、`@@intercept`。`get` 先 `ρ(k)` 再 `σ(ρ(k))`。

Algorithm 2：`set` 是 `ctx.effect`；callback 写入 store 并 `notify`；dispose 删除并再 `notify`。

Algorithm 3：对每个活 fiber，若变化的 key 在 `fiber.inject` 且 realm 相同，则 `refresh`。这是 Definition 26 的分类；refresh 幂等使 neutral 无害。Binding 仅在安装它的 fiber 为 ACTIVE 时对 dependent 可用——使撤回在发生前一步对 dependents 可见：provider 进入 UNLOADING 即停止 provide，dependents 在 binding 仍在时开始拆卸。

`isolate`/`intercept` 派生子 context，恢复即丢弃。默认 isolate 生成新鲜 symbol。

#### 5.1.3 组件生命周期

`ctx.use` 实例化 fiber（Algorithm 4）：callback 在父 fiber 上被跟踪；执行时 `refresh` 孩子；恢复时把孩子 target 置 ⊥ 并 `unload`。这是 Definition 47：实例化是父的普通跟踪 effect，卸父级联到孩子。

Algorithm 5（惯性状态机）：

- `refresh` 重算 target；若已在转移中则只记 target；否则启动 reload 或 unload 任务。进入 unload 时**先**把 state 标 UNLOADING（L-Leave）。
- `reload` 把当前解析写入 `committed`，用 target 稳定作 guard 执行 `apply`；完成后 target 仍匹配则 ACTIVE 并 notify；否则链入 unload。
- `unload` **先 await 所有被 notify 的 dependents**（L-Unload 的 guard），再 `fiber.dispose()`，丢弃 committed；target 仍为 ⊥ 则 INACTIVE，否则链入 reload。

`fiber.target` 是各声明 key 的 providing fiber 的 uid 元组。按 provider 而非值比较：uid 新鲜且不复用。原地覆盖自己的 binding 不被观察；想传播替换的组件应撤回再安装。

两级：转移级在完成时检查 target（§4.3.3 的互链）；iteration 级在边界检查（Theorem 64 的陈旧检查）。Theorem 63 的三行：Line 14 commit、unload 在 inverse 跑完后才丢弃 committed；Line 10 先标 UNLOADING；Line 25 等待 dependents。等待放在整个恢复之前，因为 `fiber.dispose` 并发启动 effects。终止随 Theorem 66。

#### 5.1.4 Context 访问

反射 API：`ctx.set`/`ctx.get`。其上再铺属性访问 `ctx[key]`（TypeScript Proxy）。Algorithm 6 沿 fiber 链向上：第一个 committed 绑定该 key 的 fiber 授权并返回；若走到声明了但未 commit 的 fiber，则尚未加载，抛 `INACTIVE_ACCESS`；若到根仍无声明，抛 `UNDECLARED_ACCESS`。与裸 `ctx.get` 不同：后者查 store、永不失败；proxy 对照访问 fiber 自己的 view，在使用点强制 `d`。读 view 而非 store，也是 Theorem 63 所依赖的（拆卸由该依赖离开触发时仍可读）。同一违规原则上可在编译期对照声明的 `d` 检测（§6.4）。

### 5.2 Component Loader

核心库给组件开发者命令式原语。Loader 给应用编排器声明式配置层：把期望组合写成持久数据结构，把变更翻译成 fiber 操作。

#### 5.2.1 声明式配置

**Definition 74（entry）。** 声明单条 fiber：`id`（调和键）、`url`（模块）、`isolate`、`intercept`、`config`（绑进 apply）、`disabled`。Support set 读 `τ,π,d,p`；entry 给出全部：disabled 给 `τ`，树中的 parent 给 `π`，url 选出声明 `d,p` 的组件。

配置树是权威记录。`@cordisjs/group` 把子 entry 列表当配置加载为子组；`@cordisjs/include` 加载外部 YAML/JSON 并嫁接。两者都是普通组件，落在 Definition 47 上。

增量调和的健全性来自元理论：Theorem 73（静默态只是最终配置的函数）、Theorem 66（会静默）、Corollary 62（离开的 fiber 对状态贡献为空）、Theorem 63（无需编排器安排加载顺序；模块可并发拉取）。按字段的最小扰乱：`id/url` 重建；`isolate` 再指定 realm（Algorithm 7）；`intercept` 原地更新；`config` 交给组件（group 对子 id 做 keyed diff）；`disabled` 卸或再加载。

托管 realm：`true` 要局部 realm（随 entry 的 id 走）；字符串要全局 realm（同名 entry 共享）。Algorithm 7 用每 key 一个 delimiter symbol `δ_k` 判断 binding 是否为该 entry 自己的，从而决定是否随 realm 一起搬迁，并只 notify 真正受影响的 dependents。

#### 5.2.2 热模块替换

HMR 把 revertible-effect 模式用在模块级。Fiber 已经界定组件的全部 effect/coeffect，故作为组件的模块只需 fiber 操作：dispose 旧 fiber，从重载模块 `ctx.use` 新 fiber。不需要 Webpack [46] / Vite [47] 那种开发者标注的 acceptance boundary。

`@cordisjs/hmr` 三阶段：

1. **模块分类（Algorithm 8）。** 输入 stashed（内容已变的 URL）与 externals（不能热替换、触发全重启）。不动点：一旦有 import 被 accepted 则 accepted；一旦全部 import 都 declined 则 declined；剩下的（含 import 环）默认 declined。
2. **陈旧 entry 检测（Algorithm 9）。** entry 的依赖树与 accepted 相交则为 stale，并把该树折入 accepted。
3. **事务性重载（Algorithm 10）。** 使 accepted 模块缓存失效并备份；对 stale entry dispose 再 `import(url)`+`ctx.use`；若任一 import 失败，恢复缓存并用备份模块重建所有已交换的 entry。系统从不进入半重载状态。

### 5.3 案例研究：Koishi

Koishi 是建在 Cordis 上的开源 chatbot 应用框架。四年开发，4000+ 社区贡献的 plugin（Koishi 用 plugin 称呼本文的 component）。规模与多样性使其成为 Cordis 动态可组合性在生产中的代表性验证。

脚注：Koishi 当前用 Cordis v3；本文呈现 v4，细化了 effect/coeffect 语义并重设计 loader；**核心组合模型两版共用**。

**元框架的表达力与一般性。** Koishi 作为服务端 bot，每一功能都是 §5.1 的 context 原语上的 plugin；Koishi 自身只贡献 chatbot 领域词汇。同一模型出现在完全不同的运行时：Web console 是第二套独立 Cordis 应用，组合的是浏览器与 UI 原语。这确立：(1) 有表达力——原语足以承载完整生产系统；(2) 一般——固定 effect/coeffect 如何组合，把含义留给各应用，既不预设领域也不预设运行时。

**几乎无认知负担的时间可组合性。** §1.2.1 所调查的插件系统无法在不重启 extension host 的情况下卸载单个扩展的 effect。Koishi 例行做这件事：编排器从 console 禁用 plugin，其 effect 就地撤回；开发时 HMR 在保存时重应用被编辑的 plugin，同时保留系统其余处的缓存与活连接。因为经 context 做的 effect 被自动跟踪、inverse 自动复合（§3.1），即使不熟练的作者也能为 context 介导的 effect 得到有序清理，而无需写 uninstall 路径。这实现了 §1.2.1 指出其缺失的关注点局部性。

**开放生态上的空间可组合性。** 与 §1.2.1 中跨扩展依赖基本缺席相反，Koishi 生态有真正的依赖拓扑：IM adapter 提供各消息平台，数据库驱动提供持久存储，功能插件把这些声明为 coeffect。运行时重配 provider（换存储后端、重连 adapter）只重新激活解析变了的 dependents；依赖不可用的 plugin 保持 inactive 直到出现，而不是报错。案例证实这种组合在独立作者的代码之间成立：plugin 与其依赖通常由不同作者编写，只协调连接它们的 coeffect。

**效度威胁。** 证据来自单一生态、单一宿主语言，无法把范式优点与 TypeScript 实现或 Koishi 领域分开；且是观察性而非对照实验。因此是存在性与采用结果，不是定量结果。测量抽象开销及其对开发者生产力相对基线的影响仍是未来工作。

---

## 6. 讨论

### 6.1 系统边界

每个 §3.1 的 effect 带 inverse；inverse 意味着什么由系统边界决定。(1) 位置在边界**内**：系统能独占修改并能恢复修改前状态，操作跟踪在 `Γ` 中。(2) 在**外**：两能力之一失败，操作充当 `id_Γ`，不跟踪、不恢复。

Coeffect 通过把外部位置具体化来移动边界：把对该位置的访问限制到它能提供 inverse 的操作集。边界按位置而非按介质划分。内存区域在仅本系统写入时在内，其他进程也写则在外；文件在仅本系统能到达（私有路径下的 scratch）时在内。移动边界是权衡：环境是否为该位置提供可撤销语义，以及每次访问供应这些语义的成本（§6.7）。

**Acquisition 与 emission。** 到达边界外的操作通常分两段。Acquisition：获得访问并在边界内安装记录（open 的描述符、malloc 的块、fork 的子进程）；记录本身是具体化该位置的 coeffect 的一部分，安装是 revertible effect。Emission：经该通道推出数据（write 的字节、send 的数据报），充当 `id_Γ`。Confluence 保证状态，不保证沿途 emission。

**Withholding 与 compensation。** 仍须从 emission 恢复时：推迟到产生它的状态确定会持久（rollback-recovery 的 output commit [48]）；或 compensation [49]——按应用提供的、比 Definition 33 更粗的等价恢复（删刚创建的文件、退款）。这类动作按与 inverse 相同的 LIFO 复合，§3.1 的复合可转移；元理论不能：Definition 60 的交换是对 `≃` 证的，必须对更粗等价重新建立。

### 6.2 服务多路复用

OSGi [50] 等围绕 service 组织组合。Cordis coeffect 与此呼应：service 对应 key 背后的接口。多重实现有两种：(1) **Exclusive binding**：同时至多绑定一个，切换会短暂扰动所有 consumer；(2) **Service broker**：中心服务被 provider 与 consumer 同时注入，多 provider 共存，broker 分发。Broker 吸收扰动：更新 backing provider 时 consumer 看不到依赖变化，不触发 reload。

Broker 支撑：负载均衡（provider 用 revertible effect 注册，卸载自动从路由集消失）；滚动更新（新 fiber 注册，权重切换，排空 in-flight 后卸旧——把基础设施级操作变成应用级组合模式 [51, 52]）；跨进程调用 [53]（各进程本地 context + 协调组件；接口须按异步契约设计，因跨进程调用有延迟且可能中途失败）。

### 6.3 访问控制与沙箱

(1) 约束组件可访问哪些依赖；(2) 把不可信代码与宿主隔离。Cordis 用声明与 interception 支持前者；后者需要外部沙箱。

能力式访问控制：§5.1.4 的 proxy 已构成控制——只能访问已声明依赖。结构上类似 capability [54–56]：`inject` 是能力请求，proxy 是中介。请求静态声明，编排器可在加载时审查。Interception 把策略 metadata 放到 context 或组件声明上（Definition 30），例如文件系统路径白名单。Interception 只影响如何调用、不影响是否满足，可在运行时安装/重配/移除而不触发 reload。

不可信组件：语言级检查不够，恶意代码可直接够到宿主对象。需要 SFI [57]、独立语言运行时、沙箱进程或容器 [58]。不可信组件跑在自己的沙箱 context，经 bridge 到达宿主依赖（推广 §6.2）；宿主侧 bridge 是普通 fiber，能力可被上述访问控制衰减。

### 6.4 语言无关性与选择

尽管 Cordis 用 TypeScript 实现，context 范式语言无关。

**时间维。** 最低需要闭包（inverse 必须作为值连同它恢复的状态被捕获）。此外，组件代码及其加载副作用必须能在运行时引入与撤回：托管运行时靠可编程模块注册表（Node.js）；原生靠 `dlopen`/`dlclose` [59]；Wasm 视嵌入器而定。Revertible effects 把加载当作 context 上的 effect。

**空间维。** 即 DI [38]。类型层：上下文类型必须记录每个 key 的 coeffect——Haskell typeclass [60]、Rust trait [61]、TypeScript 模块增强 [63]。运行时层：访问必须动态中介——JS Proxy [64]、Python descriptor [65]；若无，则反射 [66, 67]，代价是类型安全与体验。元编程（注解 [68]、Rust/Scala/Zig 宏）可同时发出类型声明与访问器。

### 6.5 相互依赖与组件粒度

依赖环使相关组件永久 Inactive；与并发死锁不同，这可从声明预测，运行时可在加载时报告。实践中多数表面相互依赖可拆成更细组件以消环。例子：server 与 access controller 双向交互，拆成 server-core、access-control-core、request-mediation、policy-management 四个，两 core 互不依赖。原则上总可能（双向交互可分解为独立单向绑定），但集成组件数量可随 n 二次增长。不影响正确性与运行时性能（组件很轻），更细粒度甚至提高可组合性；但增加配置、命名与认知负担。缓解是工程问题：包捆绑、基于约定的接线、从声明生成样板。这些保持无环模型的形式保证。

### 6.6 依赖类型与版本

形式模型只按 key 同一性建立链接。`𝒱_k` 保证单一编译单元内的类型同意；独立构建的组件生态会破。两个问题：**接口漂移**（同 key、不同版本接口）[70]；**key 碰撞**（无关接口同名）。Coeffect 模型只有名义链接，没有按接口兼容的版本化/结构链接 [71]。三条进路：key 命名空间（`K×P`，最耦包注册表）；peer dependencies（Cordis 当前做法，靠 npm 等在安装期抓版本，但依赖 semver 诚信且通常不能同应用加载多版本）；结构兼容（语言无关的子类型谓词 [73]，但对行为契约与有界量化会变复杂甚至不可判定 [74, 75]）。统一依赖模型仍是开放问题。

### 6.7 与语言及操作系统的共设计

语言若围绕该范式：可使 context 再次隐式同时保留 §3.3 语义（in-place vs derived 需要语言构造）；编译器可知 effect/coeffect（iterator 可编译成状态机；specification 进类型系统可在编译期报环，并用 row types [28] 支持结构兼容）。

OS 若共设计：用组件声明的 coeffect specification 作为它能到达的全部，并把 OS 资源作为 coeffect 提供；可提供 §6.3 推迟给语言外的沙箱（类比 Wasm 从 embedder 接收 imports [76]）；可把 isolation/interception 做成自己的能力；可一次性记录 acquisition（内存、fd [77, 78]）；甚至使 §6.1 只能 withhold/compensate 的某些操作可撤销（事务性持久写 [79]、CoW/不可变存储 [80, 81]）。

---

## 7. 相关工作

### 7.1 Effect 与 Coeffect 系统

**Monadic 库（ZIO [82]、Effect-TS [83]、fp-ts [84]）。** 与 Cordis 两点不同：跟踪靠把程序写进 effect 类型；需求靠解释卸除，服务撤回后其运算已做的事仍在。Cordis 作为覆盖在普通宿主代码上的 overlay 跟踪，并给每个 effect 配 inverse、在 provider 来去时重新解析。

**代数效应作为能力（Effekt [85, 86]）。** 都把 context 当能力中介。目的不同：代数效应为模块化解释；Cordis 为跟踪与撤销。设定不同：Effekt 静态、默认词法二类能力；Cordis 运行时、瞄准组件移除时的完全资源恢复。

**可逆 effect 语义（Heunen 等 dagger/inverse arrows [87]）。** 最接近 revertible effects。差别：他们在范畴设定里全局、双侧、从结构导出 inverse；Cordis 运行时跟踪、只需调用者在应用点提供的单侧 inverse，复合 inverse 由复合得到。

**Graded 类型统一 effect/coeffect（Granule [88] 及后续 [89–91]）。** 都在类型层、词法固定作用域。本文正交：提升到运行时以处理动态组合。

### 7.2 编程范式

**Context-oriented programming [92–94]。** 术语相似、对象不同。COP 的 context 是环境情境，激活改变方法分派，layer 不跟踪/撤销副作用，激活不由依赖满足驱动。Cordis 的 context 是 `Γ_∞`；激活跑 revertible effects，由 reactive 满足驱动。COP 改变跑什么行为；Cordis 组合并撤销组件安装的 effect 与依赖。Cordis 作为语言无关 overlay，只能表达 COP 的全局、值驱动片段，不能表达动态作用域激活。

**AOP [95, 96]。** 横切在 Cordis 中的类似物是 coeffect：许多组件声明依赖的共享中介点。(1) 声明 vs 无视：AOP pointcut 无视地量化任意 join point；Cordis 把横切限制在声明的 coeffect 表面，编排器可在配置层查看而不读源。(2) 生命周期：Cordis 的横切变化由组件 effect 携带，卸载时撤销、反应式传播；动态 AOP [97, 98] 可运行时织入/拆织，但是独立操作，既不绑组件生命周期，也不触发被建议代码之间的再解析。

### 7.3 时间可组合性

**有状态前向迁移（quiescence [51] / tranquility [52]、DSU [99–101]、Erlang `code_change` [15]、JS HMR [46, 47]）。** 把状态交给后继版本。Cordis 撤回旧组件的跟踪 effect 并从干净石板再应用新组件，组件自己的内存状态不在 reload 中存活，除非放进更长寿命的依赖。在 revertible effects 上叠 DSU 式前向迁移是未来工作。Cordis 更一般处：不需要手写迁移函数；支持完全卸载并回收，而不只是原地更新。

**开发者手写恢复（OSGi/Eclipse/VSCode 卸载回调、Command 的 undo [103]、saga [49]、effect handler finalizer [104]、event sourcing [105]）。** Inverse 是未强制的职责，与操作解耦；遗忘则静默泄漏。React `useEffect` [106] 结构上最接近配对，但不可在条件/循环/嵌套函数中调用，body 不接受 async/iterator，无法从其他 effect 装配。Cordis effect 是普通操作，自由复合，可异步；只对原子 effect 手写 inverse。

**静态作用域反转（STM [107–109]、可逆计算/Janus [110–112]、可逆进程演算 [113, 114]、线性类型/RAII/Rust ownership [4, 61, 115]）。** 反转范围事先固定。Cordis 不事先固定作用域，在组件生命周期上撤销任意 context 操作；词法资源管理是互补的，适合单组件内局部资源。因果一致性是 Cordis 恢复顺序的并发对应物（accumulator LIFO + Theorem 63 的 guard）。

**插入式回收（Nooks [77]、shadow drivers [78]、Akeso [116]）。** 最接近的系统级先例：运行时在接口上记录 acquisition。差别：平台固定能记录什么；Cordis 组件引入自己的 effect 并为每个原子 effect 提供 inverse。回收也受「一次请求提交」或「同一扩展重启」束缚；Cordis 在组件整个寿命上撤销并传播到 dependents。

### 7.4 空间可组合性

**初始化期接线（Spring/Guice/Angular、Vue provide/inject、React Context）。** 有的支持动态作用域，但都不反应式再解析，也没有本文这种组件状态机。

**可用性反应式组件模型（OSGi DS、iPOJO [118, 119]、R-OSGi [53]）。** 最接近 reactive coeffects 的先例。都经停用回调恢复：回调手写；且同步，异步拆卸没有等待协议。Cordis 用累积 effect 的撤销，并用惯性 Unloading 把异步拆卸跑完。

**值级反应式（FRP [120]、signals [121–123]）。** Cordis 在组件粒度，带异步生命周期；FRP 有 glitch freedom [124]（一轮内不读混新旧输入）。Cordis 没有「一轮」的对应物，只保证单次转移不跨两种 coeffect resolution（Theorem 64）。二者互补：coeffect 可以携带 reactive values。

---

## 8. 结论

我们通过把经典 effect 与 coeffect 提升为运行时机制，给出了动态可组合性的形式基础。Revertible effects 解决局部时间可组合性：每次 context 变换带运行时跟踪的 inverse，跟踪与恢复保持复合，卸下组件时恢复 context。Reactive coeffects 解决局部空间可组合性：组件对照其 specification 在每次 context 变化时被通知（activating / deactivating / neutral）；isolation 改变声明 key 解析到什么，interception 改变绑定如何被使用。我们把 effect context 与 coeffect context 合成单一 context 类型，余效应上的观察等价给效应提供独立性，构成时空可组合性的编程范式。把这些机制收成 component 则给出动态组合演算，其元理论把时空可组合性从单个组件带到交错的整系统。我们把该范式实现为 Cordis 元框架：核心库提供 effect 跟踪与 coeffect 解析，声明式 component loader 提供配置调和与 HMR。Koishi 案例在拥有 4000+ 社区插件的生产系统中验证了 Cordis 的设计。

在人类策展的插件生态之外，一个有吸引力的**未来验证方向**是自演进 agent harness（§1.2.2）：AI agent 持续、几乎无人监督地生成并替换自己的 harness 组件。在这种设定下应用 Cordis，将验证快速组件替换下的完全恢复这一时间保证，以及频繁拓扑变化下的依赖协调这一空间保证。这样的验证将表明该范式可作为 agent harness 及其他自治系统中可恢复、协调、持续自演进的基础。

---

## 参考文献地图

下列按主题聚类，便于对照正文引用，不是逐条翻译。编号与原文一致。

- **组合与插件：** [1] Parnas 模块分解；[2] Birsan 插件与可扩展架构；[7] Szyperski 组件软件。
- **编排与可靠性：** [3] Borg/Omega/Kubernetes；[15] Armstrong Erlang 论文。
- **词法资源：** [4] RAII / C++；[5] Haskell 异步异常；[61] Rust；[115] 线性类型。
- **模块链接：** [6] Cardelli program fragments。
- **Agent / harness 动机：** [8] OpenAI harness engineering；[9] Anthropic harness design；[10] LLM autonomous agents 综述；[11] tool learning；[12] MemGPT；[13] multi-agent 综述；[14] LLMs as tool makers。
- **Effect：** [16] Moggi；[17][24] Plotkin–Power；[22] Lucassen–Gifford；[23] Wadler monads；[25][26] handlers；[27][28] Koka；[29] Eff；[30] OCaml 5；[82–84] ZIO / Effect-TS / fp-ts；[85][86] Effekt capabilities；[87] reversible arrows；[104] handlers with finalization；[88–91] graded / Granule。
- **Coeffect：** [18][31] Petricek 等；[19] combining via grading；[32] Uustalu–Vene comonads；[33] quantitative coeffect；[34–37] 隐私 / 信息流 / 关系理论；[38] Fowler DI。
- **名字、观察等价、内存：** [39] Pitts–Stark；[40] Plotkin LCF；[41] observational equivalence；[42] CompCert 内存。
- **续、迹、增量：** [43] yield；[44] Mazurkiewicz traces；[45] adaptive FP。
- **HMR / 更新：** [46] webpack HMR；[47] Vite HMR；[51][52] quiescence / tranquility；[99–102] DSU / event-store 迁移。
- **恢复与补偿：** [48] rollback-recovery 综述；[49] sagas；[77][78] Nooks / shadow drivers；[116] recovery domains；[105] event sourcing；[103] Command；[106] React hooks 语义。
- **OSGi 与服务：** [50] OSGi Core 8；[53] R-OSGi；[118][119] iPOJO / Gravity。
- **能力与沙箱：** [54–56] capability；[57] SFI；[58] 浏览器扩展；[76] WebAssembly。
- **语言机制：** [59] dynamic linking；[60] typeclass；[62] modular type classes；[63] TS declaration merging；[64] Proxies；[65] Python descriptors；[66][67] reflection / mirrors；[68][69] 注解 / Scala macros。
- **版本与结构类型：** [70][71] semver；[72] dependency solving；[73] structural subtyping；[74] DbC；[75] bounded quantification 不可判定。
- **OS 共设计：** [79] OS transactions；[80] delimited continuations in OS；[81] NixOS。
- **COP / AOP：** [92–94] COP；[95–98] AOP / dynamic weaving。
- **STM / 可逆：** [107–109] STM / HTM；[110][111] Landauer / Bennett；[112] Janus；[113][114] 可逆进程演算。
- **FRP / signals：** [120–124]。
- **其他实现提及：** [117] Spring in Action。
