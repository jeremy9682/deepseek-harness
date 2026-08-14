# 论文分析与总结

来源：Shi, Zhang, Cui，《A Programming Paradigm for Spatiotemporal Composability》，预印本草稿 2026-08-13，88 页。PDF 与 `pdftotext` 全文（`/tmp/cordis-research/paper.txt`，4478 行）为唯一权威。GitHub README 只作次要摘要。

三层必须分开：**论文形式模型 ≠ Cordis 元框架 ≠ DeepSeek Harness（dsh）产品**。下文凡写「论文声称」，只指 PDF 正文。

## 这篇论文是什么

**问题。** 现代软件需要动态组合：组件在运行时加载、卸载、改配置。静态组合（函数调用、模块导入、继承）有成熟形式理论；动态组合没有。实践里常用粗粒度替代：操作系统以进程为单位给时间可组合性，容器编排以服务为单位给空间可组合性。代价是重启丢掉进程内状态、同地址空间依赖无法表达、交互被迫走网络。

**论题。** 动态组合有两个正交维：

- **时间可组合性（temporal composability）**：卸下一个组件时，它在共享环境上做的修改必须能被完整、安全地撤销。
- **空间可组合性（spatial composability）**：组件必须能声明、发现、解析彼此依赖，并在依赖变化时协调生命周期。

这两维分别对应经典 **effect**（计算如何改环境）与 **coeffect**（计算如何依赖环境）。现有 effect/coeffect 系统停在编译期、词法固定作用域。论文把它们提升为运行时机制：可撤销效应（revertible effects）与反应式余效应（reactive coeffects），再收成统一的 **context 类型**，并给出组件演算。

**贡献（§1.3，五条）。**

1. 形式化 revertible effects（§3.1）：每次 context 变换带显式 inverse，运行时跟踪；跟踪与恢复都保持复合，卸下组件时恢复 context。这是**局部**时间可组合性。
2. 形式化 reactive coeffects（§3.2）：组件声明 specification；每次 context 变化按该 specification 分类为 activating / deactivating / neutral。这是**局部**空间可组合性。
3. 把 effect context 与 coeffect context 合成单一 context 类型（§3.3）；余效应上的观察等价给效应提供独立性，构成编程范式。
4. 动态组合演算（§4）：把两机制收成 **component**，配生命周期操作语义；元理论把时空可组合性从单个组件带到交错的整系统。
5. 实现为 **Cordis**（§5）：核心库做 effect 跟踪与 coeffect 解析；声明式 component loader 做配置调和与 HMR。生产案例是 **Koishi**，不是 dsh。

## 时空可组合性：两轴

时间轴不是「按时间调度」，空间轴不是「按机器分布」。

| 轴 | 论文定义 | 运行时机制 | 局部判据 | 全局判据 |
| --- | --- | --- | --- | --- |
| 时间 | 卸下时完全恢复共享环境 | revertible effects：`Γ → Γ × (Γ → Γ)`，accumulator `φ` 按 LIFO 复合 inverse | Theorem 7 / 16：一条序列的 accumulator 回到起点；逆序撤销时每个 inverse 碰到自己当初作用的状态 | Theorem 61 / Corollary 62：在 pairwise independence 下，一条 fiber 的 accumulator 在别的 fiber 交错之后仍只撤回自己的贡献 |
| 空间 | 声明并反应式管理组件间依赖 | reactive coeffects：specification `d ⊆ K`，`σ ⊨ d`，`notify_d` | 只在满足 specification 时激活；每次变迁都被分类 | Theorem 63 / 64：provider 在 dependents 卸完之前不撤回；一次 transition 内 resolution 固定（或 divert/raise 后整段撤回） |

**独立性。** 多组件交错时，非 LIFO 撤销需要 effect 两两独立（Definition 19 / 60）。§3.3.2 用观察等价 `≃` 与「每个共享位置都是一个 coeffect key」的纪律，把独立性从假设变成可满足条件（Theorem 40：不同 key 的 operation 独立；Theorem 42：在 commutative key 上，coeffect-mediated effect 独立）。commutative 的典型是路由/监听器表；非 commutative 的典型是有序 middleware 链。非交换部分不靠 effect 交换，而靠：组件内 accumulator 的 LIFO，以及组件间声明的 coeffect 顺序。

**系统边界（§6.1）。** 不是所有副作用都能进 `Γ`。边界内：系统能独占修改并能恢复。边界外：当作 `id_Γ`，不跟踪。acquisition（open/malloc/fork 留下的记录）在边界内；emission（write/send 推出去的数据）穿过边界。论文的 confluence 保证的是**状态**，不是沿途 emission。补偿（compensation）可用更粗的等价，但元理论的交换是对 `≃` 证的，不能直接搬过去。

## 形式核心 vs 实现

形式核心（§3–§4）是语言无关的演算：

- Context 塔：`∂Γ = Γ × (Γ → Γ)`，再递归成 `Γ_∞ = μΓ. Γ × (Γ → Γ) × Σ`。
- Effect 函数 `𝔈_Γ` 与带见证的 `𝔈_Γ*`；iterator / failure 变体。
- Coeffect 表 `Σ`，以及 isolation、interception 的派生 context（derived realization，不写共享表，因此没有要跟踪的 inverse）。
- Component `(d, p, e)`；fiber 是带名字、parent、lifecycle 的实例；registry 导出 `σ_γ`（只并 **Active** fiber 的表）。
- 十规则：O-Insert / O-Retire / O-Remove；L-Begin / L-Iter / L-Finish；L-Divert / L-Raise；L-Leave / L-Unload。
- 元理论：Preservation（59），Recovery exactness（61），Ordering（63），Resolution coherence（64），Progress（66），Confluence（73）。

实现（§5）是 **Cordis v4** 元框架（Koishi 生产上仍跑 v3，论文说核心组合模型共用）。Table 2 给出符号到运行时名的对应。要点：

- 所有 context 变异走 `ctx.effect`。运行时**不检查** inverse 是否真能恢复；那是组件作者的义务（§6.1 划界）。
- `set` 是 effect，因此自动可撤销；`isolate` / `intercept` 是 derived realization。
- fiber 状态机有惯性（inertia）：reload/unload 一旦开始必须跑完，再链式进入下一步。这实现 §4.3.3，且 **paper 正文没有 waterfall 这个词**。
- loader 把声明式 entry（id, url, isolate, intercept, config, disabled）调和成 fiber 操作；HMR 是模块级的 revertible-effect 模式，不需要 Webpack/Vite 那种手工 acceptance boundary。
- 演算里 provision 在同一 realm 不相交；isolation 让不同 realm 可以同 key。实现带 realm，演算为简化读成单一共享 realm。

## Koishi 作为生产案例（§5.3）

论文**唯一命名的生产验证**是 Koishi：开源 chatbot 应用框架，建在 Cordis 上，四年、4000+ 社区 plugin（Koishi 把论文的 component 叫 plugin）。

论文用它说明三件事：

1. **表达力与一般性。** 服务端 bot 与浏览器 console 是两套独立 Cordis 应用；领域词由宿主提供，组合语义由元框架提供。
2. **时间可组合性几乎无认知负担。** 控制台禁用 plugin、开发时 HMR 替换，作者不必手写 uninstall；context 介导的 effect 自动跟踪。
3. **开放生态上的空间可组合性。** IM adapter、数据库驱动、功能插件由不同作者写，只靠 coeffect 相连；provider 运行时更换只唤醒解析变了的 dependents。

**效度威胁（论文自己写的）：** 单生态、单宿主语言（TypeScript）、观察性而非对照实验；是存在性与采用结果，不是定量开销/生产力对比。

## §1.2.2 自演进 agent harness：动机与未来验证，不是 dsh 案例

§1.2.2 把 self-evolving agent harness 列为动机：未来 harness 可能在持续服务请求的同时生成并部署对自己组件的修改。没有时间可组合性，每次自修改都要全重启，丢掉进程内状态，打断 in-flight 任务，错误修改还可能毁掉用来恢复的进程。没有空间可组合性，模块只能用 ad hoc 方式适应依赖的出现/消失/换身份，朴素代码替换会静默弄坏 dependents 或引入循环依赖。

§8 结论把同一场景写成 **future validation**：在 agent harness 上应用 Cordis，将验证快速替换下的完全恢复，以及频繁拓扑变化下的依赖协调。句子是「a compelling direction for future validation」，不是「我们已经在某某 harness 上验证」。

**dsh（本仓库）不是论文点名的案例。** 作者单位含 DeepSeek-AI，读者可以联想，但 PDF 没有写 DeepSeek Harness、没有写 capability seam、没有写 session log。把 dsh 当作论文的「下一个案例」是读者外推，不是论文主张。

## 论文没有声称的东西

- **waterfall。** 全文 88 页零处出现。那是 Cordis/dsh 实现里的监听链语义，不是论文核心词。论文的「链式」是 reload/unload 的惯性互链（§4.3.3 / Algorithm 5）。
- **dsh capability seams**（Service Definition / Provider / Consumer）。论文的角色是 component 的 `d`（读）与 `p`（写），外加 fiber 生命周期。不要把 seam 三元组读进演算。
- **Model-visible ⟺ logged。** 这是 dsh 产品不变量，论文未讨论模型请求或 session 事件。
- **Confluence 包含失败调度。** Theorem 73 排除 failed fiber；失败是真正的分歧源：同一 fiber 在一种调度下 raise、另一种下完成，静默态会在该 fiber 的 lifecycle 上不同，但 Corollary 62 说它对状态的贡献仍是空。
- **Emission 可恢复。** 只保证边界内的 acquisition；写出的字节、发出的包不在 `≃` 里。
- **运行时验证 inverse。** `ctx.effect` 接受作者给的 inverse，不证明它。
- **定量优于 OSGi / VSCode / DSU。** Koishi 是存在性证据。相关工作是定性对照。

## 诚实缺口（本笔记）

**证明。** 下列证明在译文里是忠实压缩，不是逐行翻译：Theorem 4, 5, 7, 10, 11, 13–16, 20；Lemma 18, 35, 38；Theorem 40, 42；Lemma 54–57；Theorem 59, 61, 63, 64, 66；Lemma 68, 70–72；Theorem 73。每个陈述都保留；归纳步骤、表格查找、交换图细节被收成「由定义/前一定理直接计算」或「对规则表做分情况」。若要以形式化审稿标准核对，必须回 PDF。

**PDF 抽取缺陷。** `pdftotext` 把断词软连字符留成 `compos­ability` 一类字符；页码与脚注插入正文；部分数学字母带 variation selector（`𝒱︀`）。语义以版式阅读为准，不依赖损坏字形。Theorem 4 的交换图在纯文本里节点标签挤在一起，陈述式 `pr1 ∘ track_Γ(f,g) = f ∘ pr1` 是清楚的。Definition 8 的依赖类型见证在纯文本里括号易乱，含义是：对每个 `γ`，若 `e(γ)=(δ,g)` 则 `g(δ)=γ`。

**未读进演算的实现细节。** Algorithm 7 的 delimiter / realm 再分配、Algorithm 8–10 的 HMR 分类，论文有伪代码；演算本身没有 realm 与模块缓存。分析时不要用演算定理直接「证明」HMR 事务性，除非走论文自己的论证（fiber dispose + 新 `ctx.use` + 失败回滚缓存）。

**参考文献。** 下方「参考文献地图」按主题聚类，不是逐条翻译题名页。
