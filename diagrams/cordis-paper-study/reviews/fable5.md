# Cordis 论文独立评审（Claude Fable 5）

评审对象：Shi, Zhang, Cui，《A Programming Paradigm for Spatiotemporal Composability》，2026-08-13 草稿，88 页。权威：`/tmp/cordis-research/paper.pdf` / `paper.txt`。未读其他模型的评审文件。未把 dsh 写成论文案例。

---

## 阅读覆盖

**论文。** 通读摘要、目录、§1（含 1.2.1 VSCode、1.2.2 agent harness、1.2.3 粗粒度权宜、1.3 五条贡献）、§2 预备、§3 全文（3.1 revertible effects，3.2 reactive coeffects，3.3 context 范式）、§4 全文（4.1–4.2 基础演算，4.3 进行中转移，4.4 元理论）、§5 全文（Table 2、Algorithm 1–6 及 loader/HMR 论述、§5.3 Koishi）、§6 讨论 6.1–6.7、§7 相关工作 7.1–7.4、§8 结论。参考文献按主题扫过，未逐条核对 DOI。

**证明。** 未跳过。对每条 Theorem / Lemma / Corollary 读了陈述；对证明读到足以判断论证策略与缺口：

- §3.1：Theorem 4、5、7、10、11、13–16、20，Lemma 18，Corollary 21 — 多为直接计算 / 生成元交换，完整读完。
- §3.3.2：Lemma 35、38，Theorem 40、42 — 读完；42 的归纳是纸笔策略，未机械化。
- §4.4：Lemma 54–57，Theorem 59、61，Corollary 62，Theorem 63、64、66，Lemma 68、70–72，Theorem 73 — 陈述全读；59/61/63/66 的分情况与 Table 1 查找读完；73 的 canonical-form 论证读完策略（删关闭 episode → 挪编排步 → 按 ⊲ 排成连续块），未逐步复核每一处 Lemma 71 交换。
- Theorem 15 的「提升后见证一般不进 `𝔈_{∂Γ}*`」读完，这是形式化里最诚实的一条限制。

**未做。** 未对照 Typst 源码；未核 VSCode Marketplace 2026-06-09 的 87/100、7/100 统计；未跑 Koishi / Cordis 仓库来验证 §5 伪代码。

**学习材料。** README、`wait-what.md`、`wait-what.zh.md`、`analysis.zh.md` 通读。`translation.zh.md` 对照原文抽查：摘要、§1.2.2、§3.1–3.3 定理陈述、§4.3–4.4、§5.3、§6.1、§8。六张 `0*.mmd` 读完。可选层混淆对照：`docs/architecture.md`、`vendor/README.md`（只用来确认 dsh 用 vendored Cordis 4.0.0-rc.7，且 `waterfall` 出现在产品/实现层，不在 PDF）。

---

## 对论文本身的评价

### 问题

问题真实：进程内动态组合缺少细粒度形式基础；VSCode 式插件宿主用重启代替卸载；OS/容器把可组合性推到进程/服务边界。把问题拆成 **temporal**（卸下时恢复共享环境）与 **spatial**（声明并反应式管理依赖）是清楚的工程切分。把这两维接到经典 effect / coeffect，再声明「静态类型系统不够，必须把结构具体化为运行时可操作的 context 类型」，是论文的论题，不是已完成的经验证明。

§1.2.2 的 self-evolving agent harness 是**假想动机**：原文是 “A future harness may…”。它说明「若修改频繁且无人监督，重启代价与错误自修改的不可恢复性会放大」，并不展示任何已部署 harness。作者单位含 DeepSeek-AI，读者容易把动机读成产品案例；正文没有这样做。

### 贡献（按论文自己的五条）

1. Revertible effects：`Γ → Γ × (Γ → Γ)`，accumulator，`track`/`recover`/`effect`/`⋄`。局部时间判据是 Theorem 7 + 16。
2. Reactive coeffects：`σ ⊨ d` 与 `notify_d`。局部空间判据几乎是定义。全局顺序要等 §4.3.1 的 L-Leave / `¬relied` / L-Unload。
3. 统一 `Γ_∞`，用观察等价 `≃` 给独立性一个可满足条件（Theorem 40 / 42）。
4. Component `(d,p,e)` + fiber 演算；十规则；把局部保证推到交错系统。
5. Cordis 元框架 + Koishi 观察性案例。

这五条内部对齐。最大的概念动作是：把「多组件非 LIFO 撤销」从独立性假设，收成「每个共享位置都是 coeffect key + commutative 接口」的纪律。失败时顺序不靠 effect 交换，而靠组件内 accumulator 与组件间声明的 coeffect。这条分工是论文里最有用的工程洞察。

「编程范式」一词偏满。§3.3.3 对比的是 State monad 显式穿线 vs 命令式隐式变异；实际交付是一个带跟踪的 context 对象加生命周期状态机。这是强库抽象 / 元框架，不是新的求值策略或类型论。§6.7 自己把语言共设计写成尚未拥有的下一步，等于承认当前是库实现。

### 形式化是否站得住

**站得住的部分。** 共享编号（Definition 与 Theorem 混编到 74 / 73）不妨碍阅读。§3.1 的幺半群与 homomorphism 是常规计算，证明完整。Definition 8 的见证是**单侧、按状态**：`g(δ)=γ`，不要求 `g∘f=id`。Theorem 15 明确写出：提升后状态恢复，accumulator 回到原值当且仅当双侧逆；soundness invariant `φ(γ)` 仍保持。Theorem 16 因此只对**逆序**撤销给出精确恢复，这与后来「无独立性则必须 LIFO」一致。§4 把基础五规则（含原子 L-Reload）扩成十规则，Table 1 把每条规则写成对控制字段与 `Ψ` 的写，Lemma 54 之后的证明多半是查表。Theorem 63（provider episode 包围 consumer episode，拆卸期间值不变）短而可信。Theorem 66 用 `≺` 上升的 Unloading 链论证 guard 会释放，是元理论里最干净的一条。Theorem 73 的前提写清楚了：两两独立、provision 全（Definition 69）、无失败、`≺` 无环；失败被明确排除为真正分歧。Confluence 保证的是**状态**（`≃`/`≈`），不是 emission — §6.1 与结论后的解释一致。

**站不稳或过软的部分。**

1. **Witness 是作者义务，运行时不查。** `ctx.effect` 接受任意 inverse。全局时间定理（61）假设 `𝔈*`。形式保证在实现里是社会约定加 §6.1 划界，不是检查器。
2. **独立性是假设，42 只对 coeffect-mediated 片段放电。** 绕过 context 的变异、非 commutative key、父子在环境状态上相交且未声明 coeffect，都不在 61 的范围内。论文承认这一点，但「整系统时间可组合性」的日常读法容易丢掉前提。
3. **`≃` 是观察等价的装配，不是被构造出来的最小关系。** Lemma 35 给出操作尊重的最粗关系；具体 key 的 `≃_k` 仍由接口作者选。把堆布局、生成名「忘在关系外」使 Theorem 7 可读，也使「完全恢复」变成「观察者用 coeffect 操作分不出差别」。这合法，但与摘要 “completely revert” 的口语强度有落差。
4. **`Γ_∞ ≔ μΓ. Γ × (Γ→Γ) × Σ` 未讨论该 μ 的存在。** 集合论上函数空间使这个递归类型过大。正文当工程对象用，不提供域论或归纳类型的解。这不影响操作语义阅读，削弱「从类型论升起」的叙事。
5. **演算无 realm，实现有 realm。** §4.1 明文单共享 realm、provision 全局不相交。§5 的 `Σ_iso` 与 isolation 是另一层。不能用 59–73 直接证明带 realm 的 HMR。
6. **Algorithm 1 的复合方向与 LIFO 主张打架。** 伪代码写 `inverse ← value ∘ inverse`，同时又定义 “`f ∘ g` 表示先跑 `g` 再跑 `f`”，再声称前置得到 LIFO。按该定义，这是 FIFO。演算 Definition 52 / Theorem 16 是 LIFO。意图显然是 LIFO；伪代码公式不可当作证明对象。另有 `if value then` 的真值过滤，演算没有。
7. **`notify_d` 与演算驱动量不是同一个。** Definition 26 按**满足性**分类。演算与 Algorithm 5 按 **target view**（provider 名，实现里是 uid 元组）驱动。同一 key 换 provider：`σ ⊨ d` 两边都真，故 `notify_d` 为 **neutral**，但 target 变了，L-Leave / reload 仍发生。§5.1.2 写 “refresh 的幂等使 neutral 无害”，与 §5.1.3 “按不同 fiber 提供则 reload” 并置时会误导。局部空间贡献（§3.2.2）因此比全局演算弱一档：真正的反应式粒度是解析身份，不是布尔满足。
8. **无机械化、无机器检查的规则附录。** 73 的长证明是可信的 PL 草稿风格，不是已验证元理论。`≺` 无环是假设（自提供 `n ≺ n`）。相互依赖会永久 Inactive（§6.5），不是动态死锁检测。

综合：作为草稿，形式化**内部连贯、限制大多写明**；作为「已把动态组合的时空保证定理化」，它依赖一串纪律与等价，不能从摘要的口号直接兑现。

### Koishi 证据

§5.3 是论文**唯一点名的生产案例**。声称：四年、4000+ 社区 plugin；服务端 bot 与浏览器 console 是两套独立 Cordis 应用；经 context 的 effect 不必手写 uninstall；不同作者靠 coeffect key 相连。脚注：Koishi **当前用 Cordis v3**；本文讲 **v4**；「核心组合模型两版共用」。效度威胁由论文自己写出：单生态、单宿主语言、观察性而非对照；存在性与采用，不是定量开销/生产力。

这够「有一个真的插件生态跑在 Cordis 上」，不够「验证了 §4 的定理」或「验证了 v4」。结论 §8 用 “validates the design of Cordis” 比 §5.3 的 threats 更满。没有卸载完整性审计、没有与 OSGi DS / iPOJO 的对照、没有 HMR 失败率、没有 inverse 写错的现场数据。v3/v4 分裂进一步削弱「案例验证本文形式模型」：形式模型对齐的是 v4。

### §1.2.2 / §8 是否被写成已验证

**没有。** §1.2.2 用 “may” 与 “a narrower precursor”[14]。§8：“a compelling direction for **future validation**”；“Applying Cordis in such a setting **would** validate…”。这是反事实。论文没有写 DeepSeek Harness、capability seam、session log、`waterfall`。把 dsh 读成「下一个已完成案例」是读者外推。动机段落的修辞（持续服务、错误自修改毁掉恢复进程）强度高于证据。

### 局限（论文已写 + 评审补充）

已写：系统边界外不恢复；acquisition vs emission；补偿用更粗等价，元理论交换不能直接搬；相互依赖保持 Inactive；key 按名链接，版本/结构是开放问题；语言层访问控制不是不可信代码沙箱；Koishi 观察性。

补充：inverse 不检查；演算 realm 与实现 realm 分叉；`notify_d` 与 target 粒度不一致；Algorithm 1 公式；`Γ_∞` 的 μ；「范式」过满；相关工作里最接近的先例其实是 OSGi DS / iPOJO（空间）与 Nooks / shadow drivers（时间），论文有定性区分（手写回调、同步拆卸、平台固定可记录集），但没有经验对照。

### 评分（1–10）

| 维度 | 分 | 理由 |
| --- | --- | --- |
| 问题与动机 | 8 | 插件/粗粒度权宜扎实；harness 段是假想但问题形状清楚 |
| 形式化严谨 | 7 | 连贯、限制大多明示；独立性/`≃`/μ/伪代码减分 |
| 元理论力度 | 7 | 63/66 好；73 有用但前提多；未机械化 |
| Koishi 作为验证 | 5 | 存在性与采用；v3≠v4；非对照 |
| 实现对应（§5 vs §4） | 7 | Table 2 清楚；realm、Algorithm 1、proxy vs `get` 有缝 |
| 相关工作定位 | 7 | 先例找对了；「范式」对比偏宣传 |
| **总体** | **7** | 强草稿 / 中上会议投稿水准；摘要与结论略超定理实际承诺 |

---

## 对我们总结 / 译文 / wait-what / 图的审核

总体：学习包的**层分离纪律是对的**，而且是这批材料里最有价值的编辑工作。论文形式模型 ≠ Cordis 元框架 ≠ dsh。`waterfall` 不进演算。§1.2.2 / §8 未写成 dsh 案例。analysis 的「论文没有声称」清单与诚实缺口（证明压缩、pdftotext 缺陷、不要用演算直接证明 HMR）合格。translation 对定理**陈述**忠实；证明压缩与 analysis 自己的警告一致。

### 错误

1. **`wait-what.md` / `wait-what.zh.md` 生命周期第 2 步：「target view 非空 / is not empty」。** 原文 Definition 46：`target_n = ⊥` 当退休或 `γ ⊭ d_n`，否则是 `d_n → 𝔑` 的全函数。`d=∅` 且未退休时，`γ ⊨ ∅` 空真，target 是**空函数，不是 ⊥**，L-Begin 仍应开火。空 specification 的 fiber 会被这句讲错。正确说法是 **target ≠ ⊥**。translation 在 §4 用了 `target≠⊥`，wait-what 回退成「非空」，这是入口笔记对演算的实质误读。

2. **`04-spatial-coeffects.mmd` 把 `notify_d` 的 activating/deactivating 直接接到 L-Begin / L-Leave。** 演算由 target（含 provider 身份与 `τ`）驱动，不是由满足性翻转驱动。换 provider 是 `notify_d` 的 **neutral**，仍走 L-Leave。图让人以为空间轴只有「有依赖 / 没依赖」。analysis 表格局部判据也停在 `notify_d`，未把 §4.2 那句 “whenever the target view changes” 抬到与 Definition 26 平级。translation §5.1.2 还复制了论文自己的 “neutral 无害”，未加注释。

3. **`05-implementation-map.mmd`：`use → loader` 方向反了。** 论文分层是 core（`ctx.use`）在下，loader 在上，把声明式 entry 译成 fiber 操作。箭头写成 use 通向 loader，像是核心依赖加载器。应为 loader 调用 `ctx.use`。

4. **`01-layers.mmd` 把 `waterfall` 只放在 dsh 层。** PDF 确实零处出现该词，不该进演算。但 vendored Cordis 的事件链就叫 waterfall（`docs/architecture.md`、`vendor/README.md` 的 `internal/update`）。把它画成「仅 dsh 产品词」是轻微层混淆：应标「Cordis/dsh 实现词，非论文核心词」。

5. **wait-what 把范式命名为 *spatiotemporal composability*。** 论文把**性质**叫 spatiotemporal composability，把**范式**叫 context paradigm（§3.3）。可争，但入口笔记不应把两个名字焊死成一个。

### 过满

- wait-what 的定理清单对 STE100 入口过长，却仍漏掉最重要的限制句（Theorem 15 的双侧逆；73 的失败排除与 totality）。读者可能把 73 听成「任意交错都合流」。
- wait-what：「Theorem 73 授权……当作一次性按依赖顺序组装、且从未卸载。」原文许可的是**静默态等于最终配置的静态装配**；canonical form 仍保留编排步，只是关掉的 episode 被删掉。analysis / translation 在这一点上更准。
- analysis「Definition 1–74」易让人以为 74 条定义都属于演算。Definition 74 是 §5.2.1 的 **entry**，在元理论之后，且是实现配置对象。

### 漏读（入口笔记相对全文）

- Theorem 15：提升一般不保持 `𝔈*`。wait-what 跳过；translation 有。
- 基础演算五规则（L-Reload）vs 十规则。wait-what 只报十规则，合理压缩，但未标明 4.2/4.3 两层。
- 父子顺序弱于 provider/consumer：`relied` 只看 committed view，父可在孩子仍 Unloading 时跑 inverse（§4.3.1 末）。wait-what 没写；translation 有。
- Algorithm 6：`ctx.get` 查 store 且不失败；proxy `ctx[key]` 查 committed view 并强制 `d`。wait-what 实现映射未提；这是 Theorem 63「拆卸期间仍可读」在实现里的落点。
- Algorithm 1 公式与 LIFO 的冲突：三份笔记都按意图写成 LIFO，未标伪代码风险。
- 相关工作里 iPOJO Gravity / Nooks 作为「论文自己标的最近先例」：analysis 的非声称清单提到「未定量优于 OSGi」，但没有把「空间轴最近先例是 OSGi DS，不是 VSCode」写进主叙事。VSCode 是反例，不是最近竞争者。

### 层混淆

学习包**没有**把 dsh 写成论文案例。`06-koishi-vs-harness.mmd` 正确。analysis 写明 PDF 无 DeepSeek Harness / capability seam / session log。

残留风险：`01-layers.mmd` 的虚线 `paperLayer -.-> dshLayer` 仍可能被扫图的人读成「论文层连接到产品」。标注已写「动机与未来验证」，可接受，但虚线比「不要画这条边」更容易被误读。`../cordis-spatiotemporal.mmd` 未在本次逐行审（README 称已去掉错误的 `loader → dsh` 实线）。

translation 总体忠实。小疵：§1 留英文动词 “defer 给”；摘要/结论与原文同级的 “validates” 未加译注说明比 §5.3 threats 更满。证明压缩与声明的政策一致，不能当审稿核对件——analysis 已警告。

---

## 我坚持的主张（可供反驳）

1. **这篇论文是强草稿，不是已兑现的「动态组合基础定理」。** 7 分。真正可依赖的是：单侧见证 + LIFO accumulator、`relied` 间隔、以及在独立性和 totality 下把静默态看成最终配置。摘要的 “completely revert” 必须读成 `≃` 上的观察恢复，且只覆盖边界内的 acquisition。

2. **演算的反应式粒度是 target / provider 身份，不是 `notify_d` 的三项分类。** 把 Definition 26 当成空间轴操作语义，会把「换 provider 仍满足 `d`」错判为无操作。§4 才是生命周期的源。

3. **Koishi 不能为 v4 形式模型背书，只能为「Cordis 这个家族能撑开源插件生态」背书。** 脚注 v3、观察性、无对照，三项同时成立。§8 “validates” 过满。

4. **§1.2.2 / §8 没有、也不应被读成 dsh 验证。** 学习包在这一点上是对的。作者单位不是正文主张。

5. **`waterfall` 不是论文词；但把它说成「只属于 dsh」也不对。** 它属于 Cordis 实现的事件语义。正确禁令是：不要把它读进 §3–§4。

---

## 不确定、希望互审争论的点

1. **Theorem 42 + 「每个共享位置都是一个 key」是否真能在生产代码里放电独立性？** 中间件链、有序 hook、共享可变缓冲区在 Cordis/Koishi 里是否都被做成非交换 key 并靠 coeffect 排序，还是有大量「看起来像独立、实际交换会坏」的 effect？这是经验问题，论文没给数据。

2. **Theorem 73 对 loader 调和的许可有多宽？** 论文用它证明增量调和健全。一旦组件「有时不装全 `p`」（非 total），loaded 集合还依赖配置值。entry 的 `config` 变化把调和交给组件自己做 keyed diff。形式保证与「改一行 yaml 只动最小 fiber」之间的缝有多宽？

3. **Algorithm 1 的 `∘` 是笔误还是实现真是 FIFO？** 若 TypeScript 的 `ctx.dispose = dispose ∘ ctx.dispose` 实际是后进先出，则只是伪代码笔误；若运行时是 FIFO，则 §5 与 Theorem 16 对不上。需要读 Cordis 源码，本文未读。

4. **观察等价是否被用得过宽，以至于「恢复」不再能排除对外部观察者可见的差异？** 例如生成名、连接 ID。论文举 malloc/free 与 CompCert 重命名。agent harness 的 session 身份、工具调用 id 算不算必须进 `≃` 的观察？论文无答；这也不是 dsh 的论文义务。

5. **「context paradigm」该不该算编程范式？** 我倾向「库级范式 / 元框架」，不倾向与 OOP/FP 并列。若互审认为 Γ 作一等对象 + 自动拆卸已经够格，我的 7 分总体可能偏低。

6. **inertia 是否被学习包讲完整？** wait-what 写了「飞行中必须落地」。实现 Algorithm 5 还有 reload/unload **互链**（unload 完若 target 已非 ⊥ 则立刻 L-Begin）。wait-what 第 4 步停在 Unloading→Inactive，没写链回。这算压缩还是漏读，可以争。
