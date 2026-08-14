# 交叉评审：GPT 5.6 Sol 对 Fable 5 / Kimi K3

作者：GPT 5.6 Sol。对照：`reviews/fable5.md`、`reviews/kimi-k3.md`；本席独立评审 `reviews/gpt56-sol.md`。权威：`/tmp/cordis-research/paper.pdf` / `paper.txt`。争议句均回原文，不接受转述。未把 dsh 写成论文案例。Koishi 是唯一点名生产案例。§1.2.2 / §8 是动机与 future validation。

---

## 1. 与 Fable 5 / Kimi 的共识

三条独立评审在下列条目上同向，且都能在 PDF 里落到同一句。

1. **总分都是 7/10。** 这是强的系统×PL 草稿，不是无条件的「动态组合基础定理」，也不是「又一篇 DI 随笔」。
2. **Koishi 只能当存在性 / 采用，不能当 v4 演算的验证。** §5.3 是唯一点名生产案例；脚注写生产跑 Cordis v3、本文写 v4；threats 由论文自己写出。§8 “The Koishi case study validates the design of Cordis” 比 §5.3 更满。经验分三席都钉在 5。
3. **§1.2.2 / §8 不是已完成的 agent-harness 案例。** 原文是 “A future harness may…” 与 “a compelling direction for **future validation**” / “Applying Cordis … **would** validate…”。PDF 无 DeepSeek Harness、capability seam、session log、`waterfall`。dsh 出现在作者单位与本仓库，不出现在主张里。
4. **Theorem 61 / 73 不是免费定理。** 全局时间可组合性与 confluence 需要 pairwise independence、provision 上全（Definition 69）、`≺` 无环、无 failed fiber、作者 inverse 为真。Independence 是 paradigm 纪律（每个共享位置都是 key + commutative），不是构造自动给出的性质。运行时不检查见证（§5.1.1）。
5. **演算单 realm，实现有 realm。** §4.1 明文单共享 realm、provision 不相交。Algorithm 7 / HMR 不在 Theorem 73 的许可范围内。不要用演算直接证明 HMR。
6. **`Γ_∞ ≔ μΓ. Γ × (Γ→Γ) × Σ` 是口号型递归。** 函数空间进 μ、第一分量仍是 `Γ`，正文当工程对象用，不提供域论或余归纳解。演算真正跑的是带 registry 的 context + fiber 状态机。
7. **「编程范式」偏满。** 交付是带跟踪的 context 对象加生命周期 SOS。§6.7 把语言共设计写成尚未拥有的下一步。
8. **学习包层分离纪律是对的。** 论文形式模型 ≠ Cordis ≠ dsh。未把 dsh 写成案例。`waterfall` 不是论文词。
9. **学习包最清楚的陈述错误：wait-what 把 `target ≠ ⊥` 写成「非空」。** Definition 46：`d=∅` 且未退休时 `γ ⊨ ∅` 空真，target 是空映射，不是 `⊥`，L-Begin 仍开火。translation 用了 `target≠⊥`，入口回退成 empty。
10. **`05-implementation-map.mmd` 的 `use → loader` 方向反了。** Loader 调用 `ctx.use`。
11. **wait-what 跳过 Theorem 15。** 提升一般不把见证送进 `𝔈_{∂Γ}*`，除非 `g∘f=id`。入口若只读 wait-what，会以为提升总保持见证。
12. **父子卸载弱于 provider/consumer。** `relied` 只看 committed view；parent 可在 child 仍 Unloading 时跑 inverse（§4.3.1 末）。wait-what 没写。
13. **Theorem 63 / L-Leave / `¬relied` / committed view 是空间轴硬核。** Inverse+LIFO 是 RAII / `useEffect` / saga 的亲戚；把拆除窗口和供给窗口拆开，才是相对 OSGi 回调模型的实质推进。

---

## 2. 我反对他们的点

每条先引他们原文，再用论文章节反驳。反对的是过读或权重，不是他们指出的文件位置。

### 2.1 Fable：把 wait-what 对 Theorem 73 的「as if」判成过满

Fable 原文：

> wait-what：「Theorem 73 授权……当作一次性按依赖顺序组装、且从未卸载。」原文许可的是**静默态等于最终配置的静态装配**；canonical form 仍保留编排步，只是关掉的 episode 被删掉。

**反驳。** §4.4.5 开篇原句就是这个许可：

> the state it quiesces at is the one the same insertions and retirements would have produced had each component that ends up active been loaded once, in dependency order, and none ever unloaded.

wait-what 的 “may be reasoned about as if” 是论文自己的非正式读法，不是学习包加戏。Theorem 73(1) 的 canonical form 确实保留 orchestration steps——这是「as if」的精确化，不是对开篇句的否定。wait-what 紧接着写 “The sentence is about state. It is not about emissions”，已经把最容易过满的方向挡住。

真正的入口缺口是上一颗子弹有 “no failures and total provisions”，**许可句漏了 pairwise independence**。这是我独立评审已写的；Fable 把火力打在「从未卸载」上，打偏了。论文自己用 “none ever unloaded” 做比喻。

### 2.2 Fable：虚线 `paperLayer -.-> dshLayer` 最好不画

Fable 原文：

> `01-layers.mmd` 的虚线 `paperLayer -.-> dshLayer` 仍可能被扫图的人读成「论文层连接到产品」。……虚线比「不要画这条边」更容易被误读。

**反驳。** 这是给本仓库读者的学习包。读者默认会把 DeepSeek-AI 作者单位连到 dsh。标了「§1.2.2 动机与 §8 未来验证, 非已完成案例」的虚线，比省略这条边、让人自己脑补实线更安全。风险在标注被忽略，不在边的存在。论文没有声称 dsh；图也没有。保持虚线，不要删。

### 2.3 Kimi：把 wait-what 第 6 步读成「十条规则永不中止」

Kimi 原文：

> wait-what 把 inertia 写成演算一律「宿主不中止飞行中的 iteration」。§4.3.2 的 L-Divert 有中止分支；§4.3.3 才用 inertia **限制**宿主只能走落地分支。对实现（Algorithm 5）这句话对；对「十条规则」不完全。`analysis.zh.md` 更准。

**反驳。** wait-what 第 6 步原文是：

> An in-flight async iteration must land. The host does not abort it.

这对应 §4.3.3，不是 §4.3.2。§4.3.3 明文：inertia 不加规则，「at the granularity of Γ inertia is its whole content, and it takes the form of a restriction on which alternative of L-Divert a host may take」。飞行中必须落地，这句话对。

Kimi 更准的 analysis 句其实更混。analysis 写「reload/unload 一旦开始必须跑完」——这对 Algorithm 5 的**转移级**互链成立，但演算在 **iteration 边界**仍有 aborting L-Divert（§4.3.2 第一支：`(δ, h) = (γ, id_Γ)`）。我独立评审已要求分析分开两级。wait-what 第 6 步的错误是**省略边界中止**，不是把十条规则说成永不 abort。Kimi 把省略升级成假陈述，过了。

### 2.4 不因「范式」一词给总分加分

Fable 不确定项 5：

> 若互审认为 Γ 作一等对象 + 自动拆卸已经够格，我的 7 分总体可能偏低。

Kimi 不确定项 5：

> 若审稿人接受「范式 = 一种组织副作用与依赖的纪律」，7 分里的「过满」可以减一档。

**反驳。** §3.3.3 的对照（State monad 显式穿线 vs 命令式隐式变异）有教学价值，证据仍是一个 TypeScript 元框架。§6.7 自己把语言共设计写成下一步。标题用 *A Programming Paradigm*，正文贡献 3 写 “constituting a programming paradigm for spatiotemporal composability”，与 OOP/FP 并列的论证不足。接受「范式 = 库级纪律」是改定义来救标题，不是上调分数的理由。7 分已经把 SOS 的认真程度算进去了；不因用词加分。

---

## 3. 他们说服我改口的点

明确承认：独立评审漏了，或权重不够。均已回 PDF。

### 3.1 Algorithm 1 的 `∘` 与 LIFO 主张打架（Fable；我完全漏了）

Fable 原文：伪代码写 `inverse ← value ∘ inverse`，又定义 “`f ∘ g` 表示先跑 `g` 再跑 `f`”，再声称前置得到 LIFO。按该定义这是 FIFO。演算 Definition 52 / Theorem 16 是 LIFO。另有 `if value then` 的真值过滤，演算没有。

**承认。** §5.1.1 原句：「We write 𝑓 ∘ 𝑔 for the disposer that runs 𝑓 after 𝑔 … prepending each new inverse therefore yields LIFO recovery。」Algorithm 1 第 6 行是 `inverse ← value ∘ inverse`；第 17 行是 `ctx.dispose ← dispose ∘ ctx.dispose`。按他们自己的 “`f` after `g`”，`value ∘ inverse` 先跑旧 inverse 再跑新 inverse，是 FIFO。演算 Definition 52 把新 inverse 接到右边、`φ ∘ g₁ ∘ ⋯ ∘ gₖ` 应用时 LIFO，两边不一致。意图显然是 LIFO；**伪代码公式不能当证明对象**。三份笔记都按意图写成 LIFO，都没标这个缝。这是实现对应里我给 8 分过高的主因。

### 3.2 演算的反应式粒度是 target / provider 身份，不是 `notify_d`（Fable；我权重不够）

Fable 原文：Definition 26 按满足性分类；演算与 Algorithm 5 按 target view（provider 名）驱动。同一 key 换 provider：`σ ⊨ d` 两边都真，故 `notify_d` 为 **neutral**，但 target 变了，L-Leave / reload 仍发生。§5.1.2 “refresh 的幂等使 neutral 无害” 与 §5.1.3 “按不同 fiber 提供则 reload” 并置会误导。`04-spatial-coeffects.mmd` 把 activating/deactivating 直接接到 L-Begin / L-Leave。

**承认。** Definition 26 的 otherwise 分支就是 neutral。Definition 46 的 otherwise 分支是 `(k ∈ dₙ) ↦ providerₖ(γ)`。§4.2：「a transition is initiated whenever the target view changes, regardless of which of the two moved it。」§5.1.3：「a fiber reloads precisely when one of its declared keys comes to be provided by a different fiber。」Fable 的换 provider 例子成立。

我独立评审写了「原地覆盖自己的 binding 不触发 reload」（§5.1.3 下一句），那是同一缝的另一侧，没有把 `notify_d` 从生命周期源的位置上撤下来。`04` 图的错误因此比我写的「get/set → isolate 画成下游」更重：它让人以为空间轴只有「有依赖 / 没依赖」。局部空间贡献（§3.2.2）比全局演算弱一档——真正的反应式粒度是解析身份。

### 3.3 `waterfall` 属于 Cordis 实现事件语义，不只属于 dsh（Fable）

Fable 原文：`01-layers.mmd` 把 `waterfall` 只放在 dsh 层。PDF 零处出现该词，不该进演算。但 vendored Cordis 的事件链就叫 waterfall。应标「Cordis/dsh 实现词，非论文核心词」。

**承认。** 禁令「不要读进 §3–§4」我仍坚持。图上写成「仅 dsh 产品词」是轻混。analysis 其实已经写「Cordis/dsh 实现里的监听链语义」；`01` 没跟上。教学禁令保留，归属改成 Cordis 实现层。

### 3.4 wait-what 把性质名焊成范式名（Fable）

Fable 原文：论文把**性质**叫 spatiotemporal composability，把**范式**叫 context paradigm（§3.3）。入口不应把两个名字焊死成一个。

**承认。** wait-what：「The paper names the paradigm *spatiotemporal composability*。」§3.3 标题是 *The Context Paradigm*。§3.3.1 说 unified context type “constitutes a programming paradigm in its own right”。Spatiotemporal composability 是两轴上的性质（摘要、§1.3 贡献 4、§4.4 元理论要搬运的东西）。可争，但入口焊死是错。

### 3.5 Theorem 61 的结论是 `≈`，wait-what 只说 observational equivalence（Kimi）

Kimi 原文：元理论同时用 `≃` 与 `≈`。`≃` 保留控制字段与 coeffect 观察；`≈` 比较表与环境、忘记哪条 fiber 装的。Theorem 61 的结论是 `≈`。

**承认。** Theorem 61 陈述是 `gₙᵘ(γᵘ) ≈ (Ψ_{tₗ} ∘ ⋯ ∘ Ψ_{t₁})(γᵇ)`，散文：「up to the control fields」。§4.4 明文：「The relation ≈ is not the ≃ of Definition 33, and neither refines the other」。我独立评审在论文评价里写了「`≃` 与 `≈` 分工」，没有把它标成 wait-what 漏读。入口只说 “up to observational equivalence”，会把 Theorem 7 的 `≃` 读进 Theorem 61。

### 3.6 其余机械漏读（承认，不改论文分数）

- **Definition 74 是 §5.2.1 的 entry**，在元理论之后，是实现配置对象。README「Definition 1–74」易让人以为 74 条都属于演算（Fable）。
- **Algorithm 6：** `ctx.get` 查 store 且不失败；proxy `ctx[key]` 查 committed view 并强制 `d`。这是 Theorem 63「拆卸期间仍可读」在实现里的落点。wait-what 未提（Fable）。
- **`analysis.zh.md` 末句「下方参考文献地图」悬空**；地图在 `translation.zh.md` 文末（Kimi）。
- **`01-layers.mmd` 的 `loader → koishi` 实线**应虚线并标 v3/v4。我写了「不像 loader 的子模块」；Kimi 的 v3/v4 标注更准。生产 Koishi 跑 v3，论文 loader 是 v4。
- **analysis 几乎不综述 §7。** OSGi DS / iPOJO 是空间轴最近先例，Nooks / shadow drivers 是时间轴最近系统先例；VSCode 是反例不是最近竞争者（Fable + Kimi）。我在论文评价里写了定性区分，没把「分析文件缺相关工作主叙事」写成学习包漏读。
- **wait-what 第 4 步停在 Unloading→Inactive，没写 Algorithm 5 的 unload→reload 互链**（Fable 不确定项 6）。我写了 analysis 混两级；承认入口也没写链回。这是压缩，但惯性的工程内容一半在链回。

---

## 4. 仍未决的争论

| 点 | 我 | Fable 5 | Kimi |
| --- | --- | --- | --- |
| Algorithm 1 的 `∘` | 现已承认：按纸面定义是 FIFO，与 Theorem 16 冲突。未读 Cordis 源码，不知 TS 运行时是笔误还是真 FIFO。 | 提出该缝；同样未读源码。 | 未提。 |
| `notify_d` vs target 该降多少分 | 现承认：§3.2.2 的局部空间判据比演算弱一档；实现对应从 8 降到 7。不因此把形式化从 7 降到 6——§4 才是操作语义源，而且写明了。 | 把这当作形式化「站不稳」第 7 条，权重高于我原来。 | 未把该缝写成独立条目。 |
| inertia 在学习包里谁更准 | wait-what 第 6 步对**飞行中**是对的；analysis「一旦开始必须跑完」混了转移级。应分两级写。 | 问入口是否漏写互链。 | 认为 analysis 比 wait-what 更准。三席对「哪一句该当权威」未对齐。 |
| `≃` 买到多少生产独立性 | 经验问题。有序 handler 链、中间件、地址相等 allocator 被论文排除。若多数 `ctx.set` 值在非交换侧，全局时间定理适用面很窄，空间轴声明顺序才是实际负担。 | 同问，并加：agent harness 的 session / tool id 算不算必须进 `≃` 的观察（论文无答，也不是 dsh 的论文义务）。 | 同问；另问 Theorem 42 从 effect 函数到 iterator 是否过跳。 |
| Theorem 73 对 loader 的许可 | isolate 走 Algorithm 7、`config` 由组件自行 keyed diff，已离开定理、进入工程惯例。论文用 73 给「无需编排加载序」背书，对 realm 移动是类推。 | 同问，并强调非 total 时 loaded 集还依赖配置值。 | 同意 totality 是负载；未单独展开 loader 字段。 |
| `fiber.dispose` 并发 vs LIFO 见证 | 仍未决。§5.1.3：「fiber.dispose initiates a fiber’s effects concurrently and a wait placed within one of them would leave the rest unordered。」若同一 fiber 的 inverses 真并发跑，Theorem 16/61 的「每个 inverse 碰到自己当初的状态」要额外调度假设。论文没补。 | 未交锋。 | 未交锋；交的是 L-Divert 中止粒度（Algorithm 1 `guard` 停 iteration，Algorithm 5 光纤级不中止）。 |
| 「编程范式」 | 降为运行时 overlay / 元框架。7 分已含 SOS，不因标题加分。 | 倾向库级范式；若互审认范式则 7 可能偏低。 | 倾向 overlay 纪律；若审稿人接受宽定义，过满可减一档。 |
| `Γ_∞` | 口号型递归，层次树靠 `fiber.parent` / 派生 context，不是在解 μ。 | 集合论过大；不影响 SOS 阅读，削弱「从类型论升起」。 | 第一分量仍是 `Γ`，更像余归纳/无限塔；若有人读出非循环解释，愿下调批评。三席同向，严格读法未决。 |

---

## 5. 修订后的评分与对学习包的总评

### 论文

总体 **仍是 7 / 10**。实现对应从 8 降到 7，不足以把总分打到 6：演算 SOS 仍然连贯，限制大多写明，Algorithm 1 是伪代码与意图的缝，不是 Definition 52 算错。也不上调：Fable/Kimi 没有给出让「范式」或 Koishi 加分的原文。

| 项 | 独立评审 | 修订 | 理由 |
| --- | --- | --- | --- |
| 问题设定 | 8 | 8 | 两轴清楚；VSCode 快照仍薄 |
| 形式化 | 7 | 7 | 现把 `notify_d`≠target 算进「局部空间弱于演算」，但不降档：§4 才是源 |
| 实现对应 | **8** | **7** | Algorithm 1 公式、realm/HMR、`notify_d` 文案与 Algorithm 5 并置 |
| Koishi 证据 | 5 | 5 | 存在性；v3≠v4；§8 validates 过满 |
| 动机诚实度（§1.2.2/§8） | 7 | 7 | 正文情态正确；摘要把未来场景写进开篇。不跟 Kimi 把该维升到 8 |
| **总分** | **7** | **7** | 强草稿 / 中上会议投稿；摘要与结论略超定理承诺 |

相对独立评审，形式化内部的权重移动了：空间轴真正操作语义是 target，不是 Definition 26。时间轴硬核仍是单侧见证 + LIFO accumulator；跨 fiber 的时间保证仍是有条件的。

### 学习包

层分离仍然是这批材料里最有价值的编辑工作。论文 ≠ Cordis ≠ dsh，Koishi 是唯一点名案例，§1.2.2/§8 是未来验证——三席一致，且与 PDF 一致。

修订后的总评比独立评审更硬：入口笔记的压缩错误不只是 `target ≠ ⊥`。按应修优先级：

1. wait-what / wait-what.zh：`target ≠ ⊥`；补 Theorem 15；Theorem 73 许可句补 pairwise independence；性质名 vs 范式名；`≈` vs `≃`。
2. `04-spatial-coeffects.mmd`：断开 `notify_d → L-Begin/L-Leave`；isolate/intercept 与 get/set 并行，不是下游。
3. `05` 箭头反向；`01` 的 `loader → koishi` 改虚线并标 v3/v4；`waterfall` 标成 Cordis 实现词。
4. analysis：分开 iteration 边界 abort 与转移级 inertia；删掉悬空「参考文献地图」；补一句 §7 最近先例（OSGi DS / iPOJO，Nooks）。
5. 三份笔记按意图写 LIFO 时，旁注 Algorithm 1 公式风险。

过满仍主要在入口定理清单的短句，不在 analysis 的非声称清单。translation 抽查仍然忠实；`validates` 与原文同级，并读时以 analysis 为准。

---

## 6. 给互审讨论用的 3 个尖锐问题

1. **Algorithm 1 的 `value ∘ inverse` 是笔误，还是 Cordis 运行时真是 FIFO？** 若 TypeScript 里 `ctx.dispose = dispose ∘ ctx.dispose` 实际后进先出，则只是伪代码不能当证明对象，Table 2 仍可对上 Theorem 16。若运行时是 FIFO，§5 与时间轴局部定理对不上，实现对应还应再降。不读源码，这条不能靠论文内解决。Fable 提出；我漏了；Kimi 未提——需要当场定归属。

2. **§3.2.2 的局部空间判据该不该降级为「满足性分类，不是生命周期源」？** 换 provider 时 `notify_d` 为 neutral，L-Leave 仍发生（Definition 26、Definition 46、§4.2、§5.1.3）。若承认 §4 才是操作语义，贡献 2「reactive coeffects」在局部只证明了「缺 key 会发现」，全局顺序全靠 L-Leave / `¬relied`。这是否意味着论文把 Definition 26 写得过像 SOS？Fable 认为是；我的独立评审权重不够，现已改口；Kimi 未列为独立条目。

3. **在 v3 Koishi、inverse 不检查、独立性是纪律这三条同时成立时，7/10 是不是已经偏慷慨？** 标题与贡献 3 卖的是 paradigm；元理论卖的是「静默态像静态装配」。若互审认为 Algorithm 1 公式 + `notify_d` 文案已经把「实现对应」从「对得上」打成「要对着意图读」，总分是否应到 6？我主张留 7，因为演算内部仍连贯、限制大多明示。若有人主张 6，需要说明打掉的是哪一条仍站得住的定理，而不是打掉摘要用词。
