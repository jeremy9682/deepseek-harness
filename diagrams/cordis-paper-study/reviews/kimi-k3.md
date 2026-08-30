# Kimi K3 独立评审

审稿对象：Shi, Zhang, Cui，《A Programming Paradigm for Spatiotemporal Composability》，2026-08-13 草稿，88 页。权威文本：`/tmp/cordis-research/paper.pdf` 与 `paper.txt`（4478 行）。未读其他模型的评审文件。未把 dsh 写成论文的生产案例。`waterfall` 不是论文核心词（全文 0 处）。

---

## 阅读覆盖

**论文。** 通读摘要、目录、§1（含 1.1–1.3 与 VSCode 脚注数据）、§2 预备、§3.1–§3.3 全文、§4.1–§4.4 全文（含 Table 1 与十条规则）、§5.1–§5.3（含 Algorithm 1–10 与 Table 2）、§6.1–§6.7、§7.1–§7.4、§8、参考文献主题地图。§1.2.2 与 §8 对照读过两遍。

**定理/引理。** 读了陈述；证明按可判定严谨性的粒度读完，没有在 15% 处停。具体：

- 短计算证明通读：Theorem 4, 5, 7, 10, 11, 13–16；Lemma 18。
- 独立性与观察等价：Definition 19/33–42；Lemma 35, 38；Theorem 20, Corollary 21, Theorem 40, 42（42 的归纳策略读完，未逐步展开每个 continuation 分支）。
- 演算元理论：Lemma 54–57；Theorem 59；Definition 60；Theorem 61 / Corollary 62；Theorem 63, 64；Theorem 66（无死锁构造 + 终止界）；Lemma 68, 70–72；Theorem 73（canonical form 删除闭 episode + 线性化 + 合流）。73 的 Lemma 71/72 链条最重，策略清楚，逐行代数未手算第二遍。
- 未机械化、也未逐符号核对每个交换图节点标签（`pdftotext` 会挤扁图）。以陈述式为准。

**我们的学习包。** README、`wait-what.md`、`wait-what.zh.md`、`analysis.zh.md` 通读。`translation.zh.md` 对照原文抽查：摘要、§1.2.2、Definition 8/46/51、Theorem 7/15/61/63/73、§5.3 脚注、§6.1、§8、参考文献地图。六张 `01–06-*.mmd` 读完。可选层混淆对照：`docs/architecture.md`、`vendor/README.md`（确认 dsh 是 vendored Cordis 产品，论文未点名）。

---

## 对论文本身的评价

### 问题

问题真实：进程内动态加载/卸载缺少细粒度形式基础；VSCode 的 `activate`/`deactivate` 分离、OS/容器的粒度错配，都站得住。两轴划分（temporal = 卸下时恢复共享环境；spatial = 声明并反应式管理依赖）比「又一个 DI 框架」更清楚。

弱处：§1.2.1 的证据是 Marketplace 一次快照（2026-06-09，前 100 扩展里 87 含代码、7 声明非内置 `extensionDependencies`）。这能说明 VSCode 的 API 形态，推到「插件系统一般如此」偏薄。§1.2.2 是假想未来 harness，不是已有系统上的测量。

### 贡献

实质贡献是三件套，而不是「发明了 effect/coeffect」：

1. **Revertible effects**：effect 为 `Γ → Γ × (Γ → Γ)`，inverse 是左逆、按状态见证（`g(δ)=γ` 只在应用点），`track`/`recover`/`⋄`/`effect_Γ` 把跟踪做成幺半群同态。Theorem 15 诚实：提升后 accumulator 精确恢复当且仅当 `g∘f = id`，否则只保 soundness invariant。这比「每个 effect 都可逆」更准。
2. **Reactive coeffects**：`σ ⊨ d`、`notify_d`、以及 isolation/interception 的 **derived realization**（不写共享表、无 inverse 可跟踪）。`set` 本身是 `𝔈_Σ*`，两轴在这里咬合。
3. **Component 演算**：`(d,p,e)`、fiber、十条规则（O-Insert/Retire/Remove；L-Begin/Iter/Finish；L-Divert/Raise；L-Leave/Unload）、`relied` guard、inertia、failure 经 Unloading。元理论把局部保证抬到交错系统：Preservation 59、Recovery 61/62、Ordering 63、Coherence 64、Progress 66、Confluence 73。

「编程范式」一词偏满。§3.3.3 把它放在显式 state threading 与隐式 mutation 之间，相关工作又对比 COP/AOP。更精确的说法是：**语言无关的运行时 overlay，把 effect/coeffect 从编译期注解改成可操作的 context 对象。** 作为库级纪律成立；作为与 OOP/FP 并列的范式，论证不足。

### 形式化是否站得住

**站得住的部分。**

- 左逆而非双侧逆，避免对 emission/生成名要求过多。
- 见证是点上的 `g(δ)=γ`，不是全局 `g∘f=id`。Theorem 16（LIFO、无独立性）与 Corollary 21（任意序、要独立性）分得干净。
- `≃` 由各 key 的操作装配（Definition 33–35），把「堆布局恢复不了」从 bug 变成设计。Lemma 38 把 §3.1 的 `=` 改读 `≃`，策略正当。
- Table 1 + confinement（Definition 48）让元理论变成对写入清单的分情况，这是操作语义该有的写法。Theorem 59 的 guard 真正承载 committed view 不指向已移除 fiber。
- Theorem 63 的三款（先提供再 Begin；provider episode 包含 consumer episode；binding 在 consumer episode 内常值）是空间轴的硬核。Theorem 64 的析取（整段对着同一 `ω`，或 Divert/Raise 后整段撤回）正确处理了 inertia：飞行中的 iteration 仍可能对着已过期 resolution 落地，但会被 accumulator 吃掉。
- Theorem 73 明确排除 failed fiber，并写明失败是真正分歧源。Confluence 保证的是状态，不是 emission。论文自己划了这条线（§6.1）。

**负载性假设，不是定理送的免费午餐。**

- **Pairwise independence（Definition 19/60）。** 全局时间可组合性（61/62/73）都靠它。§3.3.2 的放电路径是：每个共享位置都是一个 coeffect key，且两 effect 共用的 key 都 commutative（Theorem 42）。论文自己说这是 **paradigm 的纪律，不是构造的性质**。有序 middleware 链、地址相等的 allocator，都不 commutative；此时只能靠组件内 LIFO 与组件间声明的 coeffect 顺序。这不是漏洞，但「交错卸载仍精确恢复」不能当无条件定理卖。
- **≺ 无环、名字有限、`len(e_n)≤K`（Theorem 66）。** 自注册无界的组件被明文排除。
- **Provision 上全（Definition 69）。** Support set `A` 用 `p`（可提供）而 target 用 `dom(σ)`（已安装）。Lemma 70 / Theorem 73 要 totality 才能让静默态的 Active 集等于 `A`。少装 key 的组件会让「最终配置决定静默态」变松。
- **演算不带 realm。** §4.1 明文：isolation 会放松「provision 不相交」为「同一 realm 内不相交」；演算读成单一共享 realm。实现有 realm（Algorithm 7 delimiter）。定理不能直接证明 HMR 事务性或跨 realm 搬迁。
- **`Γ_∞ = μΓ. Γ × (Γ→Γ) × Σ` 是口号型递归。** 第一分量还是 `Γ`，作为归纳类型不标准，更像余归纳/无限塔。演算真正用的状态是「带 registry 的 `Γ`」，registry 与 `σ_γ`（只并 Active 的表）是另加结构。统一 context 类型与演算状态之间有缝。
- **运行时不检查见证。** §5.1.1 写明 `ctx.effect` 接受作者给的 inverse，不证明它。元理论假设 `𝔈*`。形式保证停在「若 inverse 真是见证左逆，则…」。这与 RAII/saga 的差距是结构配对，不是机器证明。

**证明风格。** 短定理是真计算。长定理（66、73）是「查表 + 归纳 + 一条辅助引理」，在草稿里可接受，未机械化。Theorem 42 对 iterator 的搬运靠「Definition 41 已经按 outcome 选 continuation」，一步跨得大，但方向对。不认为存在明显的陈述级错误；认为 73 的假设清单比结论句子更容易被宣传时丢掉。

### Koishi 证据

§5.3 是论文**唯一点名的生产案例**。主张三件事：元框架一般（server bot + 浏览器 console 两套独立 Cordis 应用）；context 介导的 effect 不必手写 uninstall；开放生态靠 coeffect key 连接不同作者。脚注 4：**Koishi 生产跑 Cordis v3，论文写的是 v4**（effect/coeffect 语义细化、loader 重设计），「核心组合模型共用」。

这是存在性与采用证据，不是验证演算。4000+ 社区 plugin 说明生态规模，不说明有多少路径真正做热卸载、HMR、provider 热替换，更不说明 v4 的十条规则在生产里被跑过。论文自己写了效度威胁：单生态、单语言、观察性、无对照、无开销/生产力数字。同意这个自我评价。给经验部分 **5/10**：有真实系统，但与 §4 元理论之间隔着 v3/v4 与「未测」。

### §1.2.2 / §8 动机是否被写成已验证

**没有。** §1.2.2 用 “A future harness may…”；§8 用 “a compelling direction for **future validation**”、“Applying Cordis in such a setting **would** validate”。这是反事实。PDF 未出现 DeepSeek Harness、capability seam、session log、`waterfall`。作者单位含 DeepSeek-AI，读者可以联想；那是读者外推。论文正文没有把动机写成已完成案例。这一点论文比许多系统稿更克制。

### 局限（论文已写 + 我额外坚持的）

论文已写：边界外不恢复；相互依赖停在 Inactive；key 按名字链接（版本/结构是开放问题）；语言级访问控制不是不可信代码沙箱；Koishi 观察性；confluence 不含失败调度；compensation 的更粗等价不能直接继承交换证明。

我额外坚持：独立性是纪律；演算无 realm；`Γ_∞` 与 registry 状态有缝；v3 案例不能当作 v4 演算的证明。

### 分数

| 面 | 分 | 理由 |
| --- | --- | --- |
| 问题与动机诚实 | 8 | 两轴清楚；§1.2.2/§8 未伪装成已验证；VSCode 数据偏窄 |
| 形式化 | 7 | 演算完整、假设写明；未机械化；独立性/totality/无 realm 是负载；`Γ_∞` 偏口号 |
| 实现对应 | 7 | Table 2 与 Algorithm 1–5 和规则对得上；HMR/realm 在演算外 |
| 经验（Koishi） | 5 | 存在性成立；v3≠v4；无定量 |
| **总体** | **7 / 10** | 强草稿、可投稿的系统+语义混合稿；「范式」与「生产验证了演算」两句都过满 |

---

## 对我们总结 / 译文 / wait-what / 图的审核

总体：学习包的分层纪律是对的，而且比论文宣传句更谨慎。最大优点是反复写「论文 ≠ Cordis ≠ dsh」以及「Theorem 73 排除失败、不管 emission」。下面是具体偏差。

### 错误（应改）

1. **`wait-what.md` / `wait-what.zh.md` 生命周期第 2 步。** 英文：*If the target view is not empty*；中文：*若 target view 非空*。论文 Definition 46：`target_n(γ) = ⊥` 当且仅当退役或 `γ ⊭ d_n`，否则是 **全函数** `d_n → 𝔑`。`d=∅` 时满足性空真，target 是空映射，**空映射 ≠ `⊥`**，L-Begin 仍可开火。应写成 **target ≠ `⊥`**（「应该运行」），不要写成「非空」。这是本包里最清楚的陈述错误。
2. **`analysis.zh.md` 末句「下方参考文献地图」。** 该文件没有地图；地图在 `translation.zh.md` 文末。悬空指针。
3. **`05-implementation-map.mmd`：`use --> loader`。** Loader 调用 `ctx.use`，不是 `ctx.use` 流向 loader。箭头应反过来，或改成 loader 发出 O-Insert。

### 过满 / 易误读

1. **wait-what 把 inertia 写成演算一律「宿主不中止飞行中的 iteration」。** §4.3.2 的 L-Divert 有中止分支；§4.3.3 才用 inertia **限制**宿主只能走落地分支。对实现（Algorithm 5）这句话对；对「十条规则」不完全。`analysis.zh.md` 更准。
2. **wait-what 定理清单虽附带假设，仍可能被当口号。** 「可把 Cordis 应用当作一次性按依赖顺序组装」是论文 §4.4.5 自己的许可句。学习包有 Hypothesis（无失败、totality、两两独立、≺ 无环），但最短入口仍偏像无条件许可。建议在那句旁加半行：纪律是「共享位置都是 key + commutative 或靠声明顺序」。
3. **`01-layers.mmd`：`loader --> koishi` 实线。** 论文分层是 core / loader / 应用框架。生产 Koishi 跑 v3，论文 loader 是 v4。实线容易读成「Koishi 跑的就是 §5.2 这套 loader」。应虚线，并标 v3/v4。
4. **`04-spatial-coeffects.mmd`：`sat --> resolve`。** isolation/interception 不是 satisfaction 的下游，而是并行的派生 context。`get/set` 与 `isolate`/`intercept` 不应画成前者指向后者。

### 漏读（包里偏薄，不是论文没有）

1. **`≈` vs `≃`。** 元理论同时用两种关系：`≃` 保留控制字段与 coeffect 观察；`≈` 比较表与环境、忘记哪条 fiber 装的。wait-what 只提 observational equivalence。Theorem 61 的结论是 `≈`。分析里提了，最短入口没有。
2. **Base calculus（五规则、原子 L-Reload）vs 带进行中转移的十规则。** wait-what 直接讲十规则，合理；但没提 §4.3.1 说「没有 Unloading 间隔就没有 Theorem 63 的可读性」。这是空间轴最反直觉的一点，值得在 wait-what 留一句。
3. **Definition 69 totality。** analysis 的 Theorem 73 行写了「provision 完全」；ubiquitous language 没有。少装 `p` 的组件会让「静默态 = 最终配置」失败。
4. **相关工作。** analysis 几乎不综述 §7；翻译里有压缩版。作为「论文分析」缺一块：OSGi/iPOJO 是空间轴最近先例，Nooks/shadow drivers 是时间轴最近系统先例。不是错误，是分析文件不完整。
5. **`fiber.inject` / `provide`。** Table 2 的实现名在 wait-what 里几乎不出现（只有 committed/target/dispose）。可以，但 05 图与 wait-what 用词不完全对齐。

### 层混淆

**学习包主文本没有把 dsh 写成论文案例。** README、wait-what、analysis、06 图都把 §1.2.2/§8 标成动机与未来验证。`waterfall` 被正确标为非论文词。

仍须小心的外推（包里已警告、读者仍可能做）：

- dsh 的 `vendor/` 钉的是 Cordis **4.0.0-rc.7**，比 Koishi 的 v3 更接近论文实现层。这不能反过来说论文验证了 dsh。
- `docs/architecture.md` 的 capability seams、session log、agent-loop，以及 vendored 补丁里的 `internal/update` waterfall，都是产品/实现层。演算角色是 `d`/`p`/fiber 生命周期，不是 Service Definition / Provider / Consumer 三元组。
- 不要用 Theorem 73 证明 dsh 热改 plugin 安全：还要独立性纪律、totality、失败调度、以及 dsh 自己的边界（session 持久化、模型 I/O 都是 emission）。

### 译文保真（抽查，不重译）

压缩证明的声明与原文一致；Definition 8 的点上见证、Theorem 15 的 iff、Theorem 73 排除失败、§8 的 future validation，都没有被加成「已验证」。脚注 v3/v4 保留。小疵：§1 译文残留英文 *defer*；「干净石板」对应 clean slate，可接受。`pdftotext` 缺陷说明在 analysis 里，正确。

未发现把 dsh 写进译文正文。未发现把 `waterfall` 写进演算。

---

## 我坚持的主张（可供反驳）

1. **总体 7/10。** 这是完整的动态组合演算草稿，不是「又一篇 DI 随笔」；也不是已经靠 Koishi 证实的范式。把贡献读成「把 effect/coeffect 做成运行时 overlay + 带 guard 的 fiber 状态机」，比读成「新编程范式」更诚实。
2. **Theorem 61/73 的时间保证以独立性纪律为条件。** 不是 track/recover 自动给出的。commutative key（路由表、监听器）上成立；有序链上不成立，必须靠 LIFO 与 coeffect 顺序。任何「卸插件一定把共享状态精确复原」的句子，若删掉这句条件，都过满。
3. **Koishi 不能为 §4 的十条规则背书。** 生产在 v3；论文写 v4。4000+ plugin 是采用，不是对 Preservation/Confluence 的测试。唯一诚实的经验结论是：至少有一个大型 TS 生态能用 context 介导的 effect/coeffect 活下来。
4. **§1.2.2 / §8 不是已验证，dsh 不是论文案例。** 论文用语已经是未来式。学习包这点是对的，应保持。
5. **wait-what 把 `target ≠ ⊥` 写成「非空」是错的；空 specification 仍会激活。** 这会教错「没有依赖的组件要不要跑」。

---

## 不确定、希望互审争论的点

1. **`Γ_∞` 的递归是否有一个严格的域论/余归纳读法，还是仅启发式？** 我倾向后者。若有人能从论文读出「第一分量是底层状态、后两分量是 accumulator 与 `Σ`」的非循环解释，我愿意下调这条批评。
2. **Theorem 42 从 effect 函数到 iterator 的一步是否过跳？** Definition 41 的 stage 已按 outcome 选后续，看起来同构于 iterator。是否所有 `𝔈^{iter*}` 都落在 coeffect-mediated 集里？论文没写反方向。
3. **L-Divert 的中止分支在实现里是否真的还存在？** Algorithm 1 的 `guard` 会停 iteration；Algorithm 5 的 inertia 在 fiber 级不中止。形式与实现的「中止粒度」是否被学习包说圆，可以争。
4. **观察等价 `≃` 是否真的让 malloc/生成名「恢复」在工程上可接受？** 对路由表可以；对「必须拿回同一 fd 号」的代码不行。论文把后者放边界外或放进 key 的操作。这条线画在哪，工程上比定理更敏感。
5. **把「编程范式」降级为「overlay 纪律」是否过严？** 论文 §3.3.3 的对照（State monad vs React `useEffect` / Spring locator）有教学价值。若审稿人接受「范式 = 一种组织副作用与依赖的纪律」，7 分里的「过满」可以减一档。

---

## 分数与分歧（给编排者）

论文总体 **7/10**（形式 7，Koishi 5，动机诚实 8）。学习包分层正确，未把 dsh 写成案例。顶部分歧：**(a)** `target ≠ ⊥` 被写成「非空」；**(b)** 时间轴全局定理依赖独立性纪律，不能当无条件恢复；**(c)** Koishi/v3 不能验证 v4 演算；**(d)** `Γ_∞` 与带 registry 的演算状态有缝。
