# 三家交叉评审讨论

编排日期：2026-08-13。对象：Shi, Zhang, Cui，《A Programming Paradigm for Spatiotemporal Composability》，88 页草稿。

独立评审：[`fable5.md`](fable5.md)（Claude Fable 5）、[`gpt56-sol.md`](gpt56-sol.md)（GPT 5.6 Sol）、[`kimi-k3.md`](kimi-k3.md)（Kimi K3）。交叉评审：[`cross-fable5.md`](cross-fable5.md)、[`cross-gpt56-sol.md`](cross-gpt56-sol.md)、[`cross-kimi-k3.md`](cross-kimi-k3.md)。权威文本：`/tmp/cordis-research/paper.pdf` / `paper.txt`。下文分数与主张只记他们实际写下的；未读 Cordis 源码的条目标为未决。dsh 与论文逐条对照是后续工作流，本文不混入。

---

## 1. 三家对论文的评价

三家独立总分都是 **7/10**，交叉后仍是 **7/10**。没有人投 8，也没有人投 6。Sol 交叉时自问「7 是否偏慷慨」，自己的答案仍是留 7：打掉的应是摘要用词，不是仍站得住的定理。Fable 写过「若互审认范式则 7 可能偏低」，交叉后并未上调。Kimi 动机诚实 8→7，总分不动。

下表只列用户指定的四栏。各家原始栏目并不完全同名：Fable 独立评审把「问题与动机」合为 8，交叉后才把诚实度拆成 7；Sol 独立就有单独的「动机诚实度」7；Kimi 独立把「问题与动机诚实」合为 8，交叉后改为 7。

| 维度 | Fable 独立 | Fable 交叉后 | Sol 独立 | Sol 交叉后 | Kimi 独立 | Kimi 交叉后 |
| --- | --- | --- | --- | --- | --- | --- |
| **总体** | 7 | **7** | 7 | **7** | 7 | **7** |
| **形式化** | 7 | **7** | 7 | **7** | 7 | **7** |
| **Koishi** | 5 | **5** | 5 | **5** | 5 | **5** |
| **动机诚实** | 未单列（「问题与动机」8） | 问题仍 8；诚实度 **7** | **7** | **7** | **8** | **7** |

其它实际改口、但不在上表四栏里的分数：

- Sol **实现对应 8→7**（承认 Algorithm 1 的 `∘`、`notify_d`≠target、realm/HMR）。Fable 与 Kimi 独立就是 7，交叉时明确拒绝 8。交叉后三家这一栏对齐为 7。
- Fable 元理论力度独立 7、交叉后仍 7，但改口把 Theorem 63/66 的 guarded withdrawal 写成相对 OSGi 的主推进，而不是「accumulator 管内、coeffect 管间」那句纪律。

一句话口径（三家交叉后同向，不是投票发明）：强草稿 / 中上会议投稿的系统×PL 混合稿。可依赖的是单侧见证 + LIFO accumulator、L-Leave / `¬relied` / committed view（63/66）、以及在独立性与 totality 下把静默态看成最终配置（73）。摘要 “completely revert” 必须读成 `≃`/`≈` 上的观察恢复，且只覆盖边界内的 acquisition。

---

## 2. 已对齐的共识

下列条目独立评审就同向，或交叉时对方改口后对齐。论文事实已回 `paper.txt`。

**论文主张与证据**

- **总分 7，Koishi 5。** 不是无条件基础定理，也不是「又一篇 DI 随笔」。
- **dsh 不是论文案例。** PDF 零处 `DeepSeek Harness` / `capability seam` / `session log` / `waterfall`。作者单位含 DeepSeek-AI 不是正文主张。三家在这一点上没有争论。
- **§1.2.2 / §8 不是已完成 harness 案例。** §1.2.2：「A future harness may generate and deploy modifications…」。§8：「a compelling direction for future validation」；「Applying Cordis in such a setting would validate…」。情态是将来时。
- **摘要开篇会诱使误读。** Abstract：「Modern software—from plugin systems to self-evolving agent harnesses—increasingly requires…」。正文情态仍挡得住「已验证」；包装层把未来场景写成现代软件的现成需求。Sol 独立就写了；Fable / Kimi 交叉后改口承认诱因在摘要并列，不只在 §1.2.2 段落。Kimi 因此把动机诚实 8→7。
- **Koishi = v3 观察性存在证明，不能为 v4 演算背书。** §5.3 是唯一点名生产案例。脚注 4：「Koishi currently uses Cordis v3. This paper presents Cordis v4」。论文自己写 threats：单生态、单语言、observational rather than a controlled comparison、existence-and-adoption。§8「The Koishi case study validates the design of Cordis」比 §5.3 更满。
- **Theorem 61/73 不是免费定理。** 需要 pairwise independence、provision 上全（Definition 69）、`≺` 无环、无 failed fiber、作者 inverse 为真。独立性是纪律（Theorem 42：commutative key + coeffect-mediated），运行时不检查见证（§5.1.1）。Confluence 保证状态，不保证 emission（§6.1）。
- **演算无 realm，实现有 realm。** §4.1 单共享 realm。Algorithm 7 / HMR 不在 Theorem 73 许可内。
- **`Γ_∞ ≔ μΓ. Γ × (Γ→Γ) × Σ` 是口号型递归。** 无域论解。后文实际用带 dispose 的 context + `Σ` / registry。
- **「编程范式」偏满。** 交付是带跟踪的 context 对象加生命周期 SOS / 运行时 overlay。§6.7 把语言共设计写成下一步。三家都不因标题加分（见 §3 用词之争）。
- **空间轴相对 OSGi 的硬核是 guarded withdrawal，不是「effect 带 inverse」。** Sol 独立主张 5；Fable / Kimi 交叉后改口：Inverse+LIFO 是 RAII/`useEffect`/saga 的亲戚；L-Leave / `¬relied` / committed view + Theorem 63/66 才是实质推进。

**交叉后共同改口的实现/演算缝（独立时并非三家都写成主张）**

- **`target ≠ ⊥`，不是「非空」。** 三家独立都抓到。Definition 46：`target_n(γ) = ⊥` 当且仅当 `τ_n ∨ ¬(γ ⊨ d_n)`，否则是全函数 `d_n → 𝔑`。`d=∅` 且未退休时 `γ ⊨ ∅` 空真，target 是空映射，**空映射 ≠ ⊥**，L-Begin 仍开火。wait-what 英文 “not empty” / 中文「非空」是学习包最清楚的陈述错误。
- **生命周期驱动量是 target / provider 身份，不是 `notify_d`。** Fable 独立坚持；Sol 独立写成「`notify_d` / target view」一套分类；Kimi 独立把 `notify_d` 列进空间轴三件套。交叉后 Sol / Kimi 改口。Definition 26 按满足性三分（activating / deactivating / **neutral**）。§4.2：「a transition is initiated whenever the target view changes」。同一 key 换 provider：两边 `σ ⊨ d`，故 `notify_d` 为 neutral，但 target 变了，L-Leave / reload 仍发生。§5.1.2「refresh’s idempotence renders a neutral change harmless」与 §5.1.3「a fiber reloads precisely when … provided by a different fiber」并置会误导。局部空间贡献（§3.2.2）比全局演算弱一档。
- **Algorithm 1 的 `∘` 按作者自己的定义是 FIFO，演算主张 LIFO。** Fable 独立抓到；Sol / Kimi 独立按意图写 LIFO、未查伪代码。交叉后两家改口。§5.1.1：「We write 𝑓 ∘ 𝑔 for the disposer that runs 𝑓 after 𝑔 … prepending each new inverse therefore yields LIFO recovery。」Algorithm 1 第 6 行：`inverse ← value ∘ inverse`。按该定义，新 inverse 后于旧 inverse 跑，是 FIFO。Definition 52 / Theorem 16 是 LIFO。意图显然是 LIFO；**伪代码公式不可当作证明对象**。三家都未读 TypeScript 源码，故笔误 vs 运行时真 FIFO 仍未决（见 §3）。
- **`fiber.dispose` 并发是真缝。** Sol 独立提出；Fable / Kimi 交叉后改口。§5.1.3：「fiber.dispose initiates a fiber’s effects concurrently」。演算 L-Unload 的 `Ψ` 是单个 `g`；Theorem 16 要每个 inverse 碰到自己当初的状态。论文没补调度假设。这句话指同一 fiber 的 inverse 链并发，还是只指 child unload / sibling notify，仍未决。
- **provider 原地覆盖自己的 binding 不触发 reload。** Sol 独立；Fable / Kimi 交叉后改口。§5.1.3 原句。
- **父子卸载弱于 provider/consumer。** Fable + Sol 独立；Kimi 交叉后改口。§4.3.1：`relied` 只看 committed view，parent 可在 child 仍 Unloading 时跑 inverse。
- **Theorem 61 的结论是 `≈`，不是入口说的 observational equivalence。** Kimi 独立；Fable / Sol 交叉后改口。§4.4：「The relation ≈ is not the ≃ of Definition 33, and neither refines the other。」
- **Theorem 15 是否定结果，wait-what 跳过。** Fable + Sol 独立；Kimi 交叉后承认自己论文评价写了 15、入口漏读没标。
- **wait-what 的 Theorem 73 句漏 pairwise independence。** Sol 独立；Kimi 交叉后承认把 61 与 73 的前提看串了（失败排除与 totality 在 L87，independence 只在 61）；Fable 交叉后承认自己把火力打在「从未卸载」上、打偏了限制句。
- **`waterfall` 不是论文词（全文 0 处），但属于 Cordis 实现事件语义，不是「只属于 dsh」。** Fable 独立；Sol / Kimi 交叉后改口。正确禁令：不要读进 §3–§4。
- **学习包层分离纪律是对的。** 论文形式模型 ≠ Cordis ≠ dsh。没有把 dsh 写成论文案例。

---

## 3. 仍未决的争论

不要把同向的倾向写成已解决。下列是交叉后仍分开的主张。

**Algorithm 1 的 `∘`：笔误还是运行时 FIFO？** 三家都承认纸面公式按 “`f` after `g`” 是 FIFO，意图是 LIFO，都没读 Cordis 源码。Fable 把它列为形式化「站不稳」第 6 条，维持形式化 7 时仍计入减分。Sol / Kimi 把缝放在实现层：形式化仍 7，因为 Definition 52 没算错；若运行时真是 FIFO，实现对应还应再降。这条不能靠论文内解决。

**`notify_d` 降级降多少？** 交叉后三家都承认操作语义源是 target（Definition 46 / §4.2 / Algorithm 5），不是 Definition 26。Fable 把它当作形式化站不稳第 7 条，权重高于另外两家。Sol 明确：**不因此把形式化从 7 降到 6**——§4 才是源，而且写明了。Kimi 同 Sol：局部贡献比演算弱一档，笔记应并排写明；形式化仍 7。Definition 26 是该降为教学脚手架，还是论文 §3.2.2 本来就比 §4 弱一档，用词未对齐。

**inertia 谁讲得更完整？** 三家都接受要分三级：iteration 边界可 abort（§4.3.2 L-Divert 第一支）；飞行中必须落地（§4.3.3）；转移完成后按新 target 链式 L-Begin / unload（Algorithm 5）。Sol 主张 wait-what 第 6 步对飞行中是对的，analysis「一旦开始必须跑完」混了转移级。Kimi 反对「更准」：wait-what「宿主不会中止它」对十条规则过满；两边都要改。Fable 独立只问第 4 步有没有写链回，交叉后改口接受两级分裂是更重缺口。权威句未对齐。

**wait-what 对 Theorem 73 的「当作从未卸载」是不是过满？** Fable 认为 canonical form 仍保留编排步，入口把许可句读成「从未卸载」过满。Sol 反对：§4.4.5 开篇原句就是 “loaded once, in dependency order, and none ever unloaded”；wait-what 的 “as if” 是论文自己的非正式读法，真正缺口是漏 independence。Kimi 同意 Sol：Fable 把 73 的限制句记错了（失败排除与 totality 入口有）。「从未卸载」比喻该不该留在 STE100 入口，未决。

**`01-layers.mmd` 的 `paperLayer -.-> dshLayer`。** Fable：虚线比不画更容易被扫图的人读成产品连接。Sol：本仓库读者默认会把作者单位连到 dsh，标了「动机与未来验证」的虚线比省略更安全。Kimi 未把它升为错误。边留不留，未决。

**「程序持有一个 context」严重程度。** Sol 列为与若干压缩错误同级的应改（统一的是类型，不是全局单例）。Kimi 反对升格：同节已写 isolation/interception 派生孩子，是入口压缩，不应与「空 specification 不会激活」并列。Fable 交叉后承认是不精确、自己漏抓。应改用词，严重级别未决。

**范式命名焊死算不算错误。** Fable：性质叫 spatiotemporal composability，范式叫 context paradigm（§3.3），入口焊死是错。Sol 改口同意入口焊死是错。Kimi 反对升格为错误：论文标题就是 *A Programming Paradigm for Spatiotemporal Composability*，这是过满，标题本身在焊。三家都同意入口应拆开两个名字；是否算「错误」未决。

**`waterfall` 画在 dsh 层算不算错误。** Fable 列为学习包错误第 4 条。Kimi 同意 refinement，反对与 `target ≠ ⊥`、`use → loader` 同级：方向对（不在论文主张内），标注不够细。Sol 改口接受归属改成 Cordis 实现层。禁令（不要读进演算）已对齐；错误级别未决。

**「编程范式」能不能靠改定义救标题。** Sol：接受「范式 = 库级纪律」是改定义来救标题，不是上调分数的理由。Fable：若审稿人认 Γ 作一等对象 + 自动拆卸够格，7 可能偏低——交叉后未加分。Kimi：若审稿人接受宽定义，7 分里的「过满」可以减一档——交叉后也未加分。三家总分都留 7；用词是否够格未决。

**Theorem 42 从 effect 函数到 iterator 是否过跳。** 只有 Kimi 列为希望互审争论：Definition 41 已按 outcome 选 continuation，一步大，论文没写反方向（是否所有 `𝔈^{iter*}` 都在 coeffect-mediated 集）。Fable 只说 42 的归纳是纸笔策略。Sol 关心的是生产里有多少 commutative key，不是这一步代数。

**Theorem 73 对 loader 调和有多宽。** Sol + Fable 同问：entry `config` 自行 keyed diff、isolate 走 Algorithm 7、非 total 时 loaded 集还依赖配置值——还算同一编排输入下的 lifecycle confluence，还是已离开定理、进入工程惯例？Kimi 同意 totality 是负载、缝存在，未单独展开 loader 字段。宽度未决。

**`fiber.dispose` concurrently 的指称。** 三家都承认这是真缝，都没定：(a) 同一 fiber 的 inverse 链并发（与 LIFO 见证冲突），还是 (b) 只指 child unload 与 sibling notify，composite disposer 在 await 意义上仍 LIFO。不定这条，就不能说 Table 2「对得上」撑得住实现 8 分——而 8 分本身交叉后已经没人再投。

**观察等价 `≃` 画在哪。** 三家同方向、线没画死。Fable：摘要 “completely revert” 与 `≃` 有落差；session / tool id 算不算必须进观察，论文无答，也不是 dsh 的论文义务。Sol：有序 handler 链被排除后，全局时间定理适用面可能很窄。Kimi：路由表可接受，「必须拿回同一 fd」不行；线由 key 的操作决定，工程上比定理敏感。没有生产数据。

**`Γ_∞` 有无严格解。** 三家同向（口号型 / 启发式），无人给出非循环域论读法，也无人因此改形式化分数。Kimi 说若有人读出「第一分量是底层状态」的非循环解释，愿下调批评——交叉中没人给出。

**§2 是否负担证明。** Sol 独立：monad / handler / graded comonad 几乎不进入后面证明，「提升」主要是词汇。Fable 部分反对：graded 代数确实不进 Table 1 / 59–73，但 §2.3「静态词法作用域不够」是 §3 论题的前提句，不接受「§2 可删」。Kimi 独立没压 §2，交叉后倾向 Sol，还没看到不可删除的 graded 使用。

---

## 4. 对学习包必须改的清单

层分离（论文 ≠ Cordis ≠ dsh；Koishi 是唯一点名案例；§1.2.2/§8 是动机与未来验证）三家认为合格，且比论文宣传句更谨慎。应改清单交叉后变长，不是变短。下列是至少两家对齐为「应改」的条目；错误级别有争议的标出。

### wait-what.md / wait-what.zh.md

1. **生命周期第 2 步：写成 `target ≠ ⊥` / 「target 不是 `⊥`」，删掉 “not empty” / 「非空」。** 空 specification 仍会激活。三家独立共识，最优先。
2. **定理清单补 Theorem 15。** 提升一般不把 `𝔈_Γ*` 送进 `𝔈_{∂Γ}*`，除非 `g∘f=id`。只读入口会以为提升总保持见证。
3. **Theorem 73 句补 pairwise independence。** 现有 “no failures and total provisions” 不够。失败排除与 totality 入口已有，不要再当成缺口（Kimi 反对 Fable 这条记错）。
4. **拆开两个名字。** 范式：context paradigm（§3.3）。性质：spatiotemporal composability。不要焊成「范式名叫 spatiotemporal composability」。是否算「错误」Kimi 不同意升格，但同意改用词。
5. **inertia 拆三句，不要焊成「宿主一律不中止」。** iteration 边界可 abort（§4.3.2）；飞行中必须落地（§4.3.3）；转移完成后按新 target 链回 L-Begin（Algorithm 5）。第 4 步不要停在 Unloading→Inactive。
6. **补父子不对称。** parent 可在 child 仍 Unloading 时跑 inverse；`relied` 只看 committed view。不要只写「卸父级联到孩子」。
7. **Theorem 64 写成析取。** 整段对着同一 `ω` 跑完，或 Divert/Raise 后整段撤回；飞行中 iteration 仍落地。不要只写「否则整段撤销」。
8. **`≈` 与 `≃` 分开。** Theorem 61 结论是 `≈`（忘记哪条 fiber 装的，比到表与环境）。不要入口只用 observational equivalence，把 Theorem 7 的 `≃` 读进 61。Kimi 仍坚持这是入口偏薄、另外两家交叉后承认。
9. **旁注 Algorithm 1 公式风险。** 按意图写 LIFO 时，标明伪代码 `value ∘ inverse` 在作者自己的 ∘ 定义下是 FIFO，不能当证明对象。
10. **「A program holds one context」改为「一个 context 类型 / 一棵派生树」。** Sol 列为应改；Kimi 认为与「非空」不同级。仍应改用词。
11. **§5.3 / wait-what「validates Cordis」加降级。** 复制了 §8 过满句。并读时以 analysis 的存在性读法为准。Kimi 交叉后点名入口 L21。
12. **补：没有 Unloading 间隔就没有 Theorem 63 的可读性。** Kimi 仍坚持、认为另外两家没写进错误清单。建议入口留一句。

### 图

1. **`05-implementation-map.mmd`：`use → loader` 反向。** Loader 调用 `ctx.use`。三家独立共识。
2. **`04-spatial-coeffects.mmd`：**
   - 断开 `notify_d` → L-Begin / L-Leave。换 provider 标为 `notify_d` 的 **neutral**，target 仍变，仍走 L-Leave。
   - isolate / intercept 与 get/set **并行**（Definition 27 derived realization），断开 `getset --> iso` 与 `sat --> resolve`。
3. **`01-layers.mmd`：**
   - `loader --> koishi` 改虚线，并标生产 Koishi 跑 v3、论文 loader 是 v4。
   - `waterfall` 标「Cordis/dsh 实现词，非论文核心词」，不要只放在 dsh 层。错误级别 Kimi 不同意与「非空」并列，仍应改标注。
   - `paperLayer -.-> dshLayer` 留不留：Fable 倾向不画，Sol 倾向保留虚线并维持「非已完成案例」标注。未决，不要假装已定。
4. **`03-temporal-effects.mmd`：** LIFO recover 与「独立性允许非 LIFO」不要画成总是任意序。标前提 Definition 19/60。Sol 独立提出；交叉未反对。

### analysis.zh.md

1. **inertia 拆两级（实为三级，与 wait-what 对齐）。** 「reload/unload 一旦开始必须跑完」只对 Algorithm 5 转移级互链成立，对演算 iteration 边界不成立。
2. **删掉末句「下方参考文献地图」悬空指针**，或把地图从 `translation.zh.md` 移过来。Kimi 独立；另外两家承认。
3. **补 provider 原地覆盖不传播**（§5.1.3）。译文有，analysis / wait-what 几乎没有。
4. **「Definition 1–74」标明 Definition 74 是 §5.2.1 的 entry**，实现配置对象，在元理论之后，不是演算定义。
5. **补 §7 最近先例主叙事。** 空间轴：OSGi DS / iPOJO。时间轴：Nooks / shadow drivers。VSCode 是反例，不是最近竞争者。analysis 几乎不综述相关工作。
6. **局部空间判据不要停在 `notify_d`。** 把 §4.2 “whenever the target view changes” 抬到与 Definition 26 平级。

### 不要改错的

- 不要把 dsh 写成论文案例；不要删掉「§1.2.2/§8 是未来验证」。
- 不要用 Theorem 73 证明 dsh 热改 plugin 安全。
- 不要把 capability seam 读进 `(d,p,e)`。
- translation 抽查三家认为陈述忠实；`validates` 与原文同级，并读时以 analysis 为准，不必为降级而改译文命题。

---

## 5. 他们怎么看这篇论文

三家独立评审、交叉评审之后，对这篇 88 页草稿的总分仍然钉在 7/10，没有人升到 8，也没有人打到 6。这是强的系统×PL 混合稿，可投稿，但不是无条件的基础定理，也不是已被生产验证的编程范式。真正可依赖的是三块：单侧、按状态的 inverse 加 LIFO accumulator；把拆除窗口和供给窗口拆开的 L-Leave / `¬relied`（Theorem 63/66，交叉后三家都把它写成相对 OSGi 的硬核，而不是「effect 带 inverse」）；以及在独立性、totality、无失败前提下把静默态看成最终配置（Theorem 73）。摘要的 “completely revert” 必须读成观察等价上的恢复，而且只覆盖边界内的 acquisition。Koishi 是唯一点名生产案例，但生产跑 Cordis v3、正文写 v4；4000+ plugin 是采用，不是对演算的测试。§1.2.2 / §8 用 “may” 和 “future validation”，PDF 没有 DeepSeek Harness。交叉后对齐的实现缝是：Algorithm 1 按作者自己的 `∘` 定义是 FIFO，演算主张 LIFO；`notify_d` 是满足性分类，生命周期由 target / provider 身份驱动。没人读 Cordis 源码，所以 FIFO 是笔误还是运行时，仍未决。
