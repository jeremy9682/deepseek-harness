# 交叉评审（Claude Fable 5 → Sol / Kimi）

对象：独立评审 `reviews/gpt56-sol.md`、`reviews/kimi-k3.md`。对照我的 `reviews/fable5.md`。权威仍是 `/tmp/cordis-research/paper.pdf` / `paper.txt`；下列反驳均回原文，不接受转述。未把 dsh 写成论文案例。Koishi 是唯一点名生产案例。§1.2.2 不是已完成 harness 案例。

---

## 1. 与 Sol / Kimi 的共识

三份独立评审在下列条目上对齐，且都能从 PDF 直接读出。

1. **论文总分 7/10，Koishi 经验 5/10。** 强草稿 / 可投稿的系统×PL 混合稿，不是无条件的基础定理，也不是已被生产验证的「范式」。
2. **§1.2.2 / §8 不是已完成案例。** 原文 “A future harness may…”（§1.2.2）、“future validation” / “would validate”（§8）。PDF 无 DeepSeek Harness、capability seam、session log。作者单位不是正文主张。
3. **Koishi 不能为 v4 演算背书。** §5.3 脚注：生产跑 Cordis v3，正文写 v4。4000+ plugin 是采用与存在性；论文自己写了单生态、单语言、观察性、无对照。§8 “validates the design” 比 §5.3 threats 更满。
4. **全局时间定理有负载。** Theorem 61 / 73 需要 pairwise independence、provision 上全（Definition 69）、`≺` 无环、无 failed fiber；独立性是纪律（Theorem 42：commutative key + coeffect-mediated），不是构造自动给出的性质。运行时不检查 inverse 见证（§5.1.1）。
5. **演算无 realm，实现有 realm。** §4.1 单共享 realm、provision 不相交。Algorithm 7 / HMR 不在 Theorem 73 的许可范围内。
6. **`Γ_∞ ≔ μΓ. Γ × (Γ→Γ) × Σ` 是口号型递归。** 函数空间进 μ，无域论处理。后文实际用的是带 dispose 的 context 对象 + `Σ`。
7. **「编程范式」偏满。** 交付是跟踪过的 context 对象加生命周期状态机 / 运行时 overlay，不是新的求值策略。
8. **`waterfall` 不是论文词**（全文 0 处）。不要读进 §3–§4。
9. **学习包层分离纪律是对的。** 论文形式模型 ≠ Cordis ≠ dsh。没有把 dsh 写成论文案例。`06-koishi-vs-harness.mmd` 正确。
10. **wait-what 把 `target ≠ ⊥` 写成「非空」是错的。** Definition 46：`d=∅` 且未退休时 target 是空函数，不是 `⊥`，L-Begin 仍开火。这是学习包最清楚的陈述错误。三份独立评审都抓到了。
11. **`05-implementation-map.mmd` 的 `use → loader` 方向反了。** Loader 调用 `ctx.use`。
12. **Theorem 15 是否定结果**，wait-what 跳过；提升一般不把 `𝔈_Γ*` 送进 `𝔈_{∂Γ}*`。
13. **父子卸载弱于 provider/consumer。** §4.3.1：`relied` 只看 committed view，parent 可在 child 仍 Unloading 时跑 inverse。wait-what 没写。
14. **Confluence 保证状态不是 emission**（§6.1）。失败被 Theorem 73 明确排除。

---

## 2. 我反对他们的点

### 2.1 Sol 把 `notify_d` 与 target view 写成同一套「反应式分类」

Sol 原文：「用 `notify_d` / target view 做反应式分类」。贡献清单把两者用斜线并置，后文学习包错误里抓了 isolate 箭头、没抓 `04-spatial-coeffects.mmd` 把 activating/deactivating 接到 L-Begin / L-Leave。

**反驳。** Definition 26 按**满足性**三分（activating / deactivating / neutral）。§4.2 明文：「a transition is initiated whenever the target view changes」。Definition 46 的 target 记录的是 **provider 名**，不是布尔满足。同一 key 换 provider：两边都 `σ ⊨ d`，故 `notify_d` 为 **neutral**，但 target 变了，L-Leave / reload 仍发生。§5.1.2：「refresh’s idempotence renders a **neutral** change harmless」。§5.1.3：「a fiber reloads precisely when one of its declared keys comes to be provided by a **different fiber**」。两句并置时，局部空间贡献（§3.2.2）比全局演算弱一档。把 Definition 26 当成空间轴操作语义，会把「换 provider 仍满足 `d`」错判为无操作。

Kimi 在贡献里同样把 `notify_d` 列为空间轴三件套之一，未把「驱动量是 target / provider 身份」写成主张。这不是他们说错定理，是把两个粒度焊在一起。

### 2.2 两人未标 Algorithm 1 的 `∘` 与 LIFO 主张打架

我的独立评审把这列为形式化站不稳的第 6 条。Sol / Kimi 的实现对应段都按意图写成 LIFO，未把伪代码当证明对象来查。

**反驳。** §5.1.1：「We write `f ∘ g` for the disposer that runs **`f` after `g`** … prepending each new inverse therefore yields **LIFO** recovery。」Algorithm 1 第 6 行：`inverse ← value ∘ inverse`。按他们自己的定义，这是新 inverse **后于** 旧 inverse 跑，即 **FIFO**。第 17 行 `ctx.dispose ← dispose ∘ ctx.dispose` 同一方向。演算 Definition 52 / Theorem 16 / §4.3.2「`g ∘ h` … last-in-first-out」才是 LIFO。意图显然是 LIFO；**伪代码公式不可当作证明对象**。三份学习笔记都按意图写 LIFO，未标这个风险——Sol / Kimi 的学习包审核因此漏了一处应改。

### 2.3 Sol 把实现对应打到 8，偏高

Sol 原文：「实现对应 | 8 | Table 2 / Algorithm 1–5 与规则对得上；realm/HMR/并发 dispose 超出演算」。

**反驳。** 他自己紧接着写了三条超出：realm、HMR、以及 `fiber.dispose` 并发。再加上 Algorithm 1 公式、§5.1.2 “neutral 无害” 与 §5.1.3 换 fiber 即 reload 的并置、proxy `ctx[key]` vs `ctx.get`（Theorem 63 在实现里的落点）。Table 2 清楚不能单独把这一栏抬到 8。Kimi 与我都给 7，我维持 7。

### 2.4 Kimi 对 `waterfall` 的禁令停在「不是论文词」，过窄

Kimi 原文：「`waterfall` 被正确标为非论文词。」Sol：「未在 PDF 中出现，下文不当作论文核心词。」

**反驳。** 禁令的正确落点是：**不要读进 §3–§4**；不是「它只属于 dsh」。`01-layers.mmd` 把 `waterfall` 画进 `dshLayer` 的 `capability seams / waterfall / session log`。Vendored Cordis 的事件链就叫 waterfall。analysis.zh.md 其实已经写「Cordis/dsh 实现里的监听链语义」——正文比图准。把图上的 dsh-only 当成「正确」，是过校正。

### 2.5 wait-what 的范式命名：Kimi 未抓，我仍认为入口笔记焊错了两个名字

wait-what：「The paper names the paradigm *spatiotemporal composability*。」论文把**性质**叫 spatiotemporal composability，把**范式**叫 context paradigm（§3.3；摘要 “unify … into a single context type, which constitutes a programming paradigm”）。Kimi 抓了 inertia / 非空 / loader 箭头，没抓这一条。可争，但 STE100 入口不应把两个名字焊死成一个。

### 2.6 Sol 的「§2 几乎不进入后面的证明」——方向对，但「几乎」过绝对

Sol 原文：「§2 的 monad、handler、graded comonad 几乎不进入后面的证明。演算是带 inverse 的状态变换幺半群 + 依赖表 + 生命周期 SOS。」并希望有人指出 graded coeffect 在 Def 32–42 或 Table 1 中的不可删除使用。

**部分反对。** 第一手核对：graded / handler / monad 出现在 §2 与 §7，以及 §3.3.3 的 State monad 对照；Table 1 与 Theorem 59–73 的证明查找不依赖 graded semiring 或 handler 的 `κ`。**这一点我同意。** 但 §2.3「静态、词法固定作用域不够」是 §3 论题的前提句；Maybe 在失败变体（§3.1 末）被点名。不可删除的是「必须变成运行时可操作的 context」，不是 graded 代数。把 §2 整节说成不负担证明，会把论题句一并删掉。我接受「提升主要是词汇」，不接受「§2 可删」。

---

## 3. 他们说服我改口的点

明确承认：下列条目我独立评审里没有写到、或写得不够准；核对原文后改口。

### 3.1 空间轴更硬的新东西是 guarded withdrawal，不是「effect 带 inverse」（Sol 主张 5）

Sol 原文：「两轴里更硬的新东西是空间轴的 guarded withdrawal（L-Leave / `¬relied` / committed view），不是「effect 带 inverse」。Inverse+LIFO 是 RAII/useEffect/saga 的亲戚；把拆除窗口和供给窗口拆开，并据此证 Thm 63/66，才是这篇相对 OSGi 回调模型的实质推进。」

我原先把「最有用的工程洞察」写成：失败时顺序不靠 effect 交换，而靠组件内 accumulator 与组件间声明的 coeffect。这个分工对，但**没有把定理钉在 63/66**。§4.3.1 的 Unloading 间隔 + `σ_γ` 只并 Active，加上 Theorem 63 三款与 Theorem 66 的 `≺`-升链，确实比单侧 inverse 更不像已有工作。**改口：同意这条优先级。** 我仍保留「accumulator 管内、coeffect 管间」作为纪律表述，但「相对 OSGi 的推进」应点名 L-Leave / `¬relied`，而不是 revertible effects 本身。

### 3.2 `fiber.dispose` 并发是真缝，我漏了（Sol）

Sol 原文：「§5.1.3 写 `fiber.dispose` 会并发启动该 fiber 的 effects，所以 wait 必须放在整段恢复之前。演算里 L-Unload 的 `Ψ` 是一个函数 `g`。」

原文（Algorithm 5 评注，约 p.60）：「`fiber.dispose` initiates a fiber’s effects **concurrently** and a wait placed within one of them would leave the rest unordered。」演算 L-Unload 的 `Ψ` 是单个 `g`；Theorem 16 要每个 inverse 碰到自己当初的状态。实现若真并发跑同一 fiber 的 inverses，需要额外调度假设。**改口：这是实现↔演算的并发缝，应与 realm、Algorithm 1 公式并列。** 我原先的实现对应 7 分理由里没有这一条，现在补上。

### 3.3 wait-what「A program holds one context」把树写成单例（Sol）

Sol 原文：「论文的 `Γ_∞` 与实现都是 context **树**（派生 isolation/interception、fiber.ctx）。统一的是类型/中介，不是全局单例。」

Definition 27 的 derived realization、§3.2.3 isolation/interception、fiber.ctx / parent 都是树。wait-what L51：「A program holds one context。」**改口：这是入口笔记的不精确，我漏抓。**

### 3.4 Provider 原地覆盖自己的 binding 不触发 reload（Sol）

原文 §5.1.3：「A provider that **overwrites its own binding in place** is therefore not observed; a component that wants its replacement to propagate withdraws the binding and installs it afresh。」

这是反应式粒度的真实限度，与我坚持的「驱动量是 provider 身份」同方向，但我只写了换 fiber，没写**同一 fiber 原地 set 无传播**。analysis / wait-what 几乎没提。**改口：学习包漏读清单应加上这一条。**

### 3.5 inertia 要分两级；我把「互链」当唯一缺口，不准（Sol + Kimi）

- Sol：analysis「reload/unload 一旦开始必须跑完」只对 Algorithm 5 **转移级**互链成立；演算在 iteration 边界仍有 **aborting** L-Divert（§4.3.2）；飞行中才禁止 abort（§4.3.3）。wait-what 第 6 步更准。
- Kimi：wait-what 把 inertia 写成演算一律「宿主不中止飞行中的 iteration」；对实现对，对十条规则不完全。

原文：§4.3.2 L-Divert 有中止与落地两支；§4.3.3「adds no rule… restriction on which alternative of L-Divert a host may take」；Algorithm 5 再在转移级做 reload/unload 互链。

我原先只问 wait-what 第 4 步有没有写链回 Inactive→Begin。**改口：更严重的是分析把两级焊成一句，以及 wait-what 把 §4.3.3 的宿主限制说成十条规则的一律行为。** 互链仍应写，但是第三缺口，不是第一。

### 3.6 `≈` 与 `≃` 是两个关系；Theorem 61 的结论是 `≈`（Kimi）

Kimi 原文：「元理论同时用两种关系：`≃` 保留控制字段与 coeffect 观察；`≈` 比较表与环境、忘记哪条 fiber 装的。wait-what 只提 observational equivalence。Theorem 61 的结论是 `≈`。」

原文（§4.4 开篇）：「The relation `≈` is not the `≃` of Definition 33, and neither refines the other。」Theorem 61 公式 (56) 写的是 `≈`。我写了 `≃` 与 emission 的落差，没把两条关系的分工标成学习包漏读。**改口。**

### 3.7 `04` 的 isolate 箭头、`01` 的 `loader → koishi` 实线、analysis 悬空指针（Sol / Kimi）

- Definition 27：isolate/intercept 是 **derived realization**，与 get/set **并行**，不是 get/set 的下游。`04-spatial-coeffects.mmd` 的 `getset --> iso` 与 `sat --> resolve` 画错。我只抓了 notify→L-Begin，漏了这条。
- `01-layers.mmd`：`loader --> koishi` 实线。生产 Koishi 跑 v3，论文 loader 是 v4。应虚线并标 v3/v4。我只抓了 waterfall 的层。
- analysis.zh.md 末句「下方参考文献地图」：该文件没有地图，地图在 `translation.zh.md`。**改口：这是真的悬空指针。**

### 3.8 摘要开篇把 future harness 与 plugin 并列，是包装层过满（Sol）

Sol 原文：「摘要第一句就把 “self-evolving agent harnesses” 与 plugin systems 并列，作为现代软件已经提出的需求。」「论文自己的情态词挡得住这次误读，摘要的并列会诱使误读。」

我写了 §1.2.2 修辞强于证据，没点名摘要第一句。原文 Abstract：「Modern software—from plugin systems to self-evolving agent harnesses—increasingly requires…」。正文情态仍挡得住「已验证」；**改口：诱使误读的主因在摘要并列，不只在 §1.2.2 段落。** 动机诚实度我原给 8，现与 Sol 的 7 更接近（问题本身仍 8）。

### 3.9 Theorem 73 的 wait-what 条目漏了 pairwise independence（Sol）

wait-what L88：「At quiescence, with no failures and total provisions」——前一条时间定理有 independence，本条没有。我抓了「静默态 = 最终配置」vs「从未卸载」的许可句过满，没抓 73 条目本身缺 independence。**改口：两条都应改。**

### 3.10 Theorem 64 是析取，wait-what 略掉 inertia 支（Sol）

Sol：wait-what 写成「否则整段 episode 撤销」，略掉「飞行中 iteration 仍落地」。Kimi 对论文里 64 的析取读得准。**改口：入口笔记压缩掉了 inertia 支。**

---

## 4. 仍未决的争论

| 题 | 我 | Sol | Kimi |
| --- | --- | --- | --- |
| 空间轴操作语义的驱动量 | **target / provider 身份**（§4.2、Algorithm 5）；`notify_d` 只是局部满足性分类 | 写成 `notify_d` / target 一套分类；未把换 provider 的 neutral≠无操作当成主张 | 贡献里列 `notify_d`；未反对也未接受我的粒度拆分 |
| Algorithm 1 的 `∘` | **伪代码按作者自己的 “f after g” 是 FIFO**，与 Theorem 16 的 LIFO 冲突；需读 Cordis 源码才能判笔误还是实现 | 未讨论 | 未讨论 |
| `waterfall` 的层 | Cordis **实现**词，禁止读进演算，禁止画成仅 dsh | 只说不是论文核心词 | 认为学习包「正确标为非论文词」已足够 |
| 实现对应分 | **7**（realm + Alg.1 公式 + 并发 dispose + notify/target 缝） | **8** | **7** |
| 动机诚实度 | 问题 8；摘要并列诱使误读后，诚实度接近 7 | 问题设定 8，动机诚实度 7 | 问题与动机诚实 8（VSCode 数据偏窄） |
| 「编程范式」是否够格 | 倾向库级 overlay；若审稿人接受「范式 = 组织副作用与依赖的纪律」，7 分里的「过满」可减一档 | 证据仍是库；相关工作对 COP/AOP 的区分清楚 | overlay 纪律；§3.3.3 对照有教学价值，降级可能过严 |
| Theorem 42 的 iterator 一步 | 未在独立评审里打「过跳」 | 未打过跳；关心生产里有多少 commutative key | **怀疑** Definition 41→iterator 一步跨得大；是否所有 `𝔈^{iter*}` 都在 coeffect-mediated 集里，论文没写反方向 |
| `Γ_∞` 有无严格解 | 集合论过大，当工程对象用 | 口号型；层次树靠 parent，不是解 μ | 倾向启发式/余归纳；若能读成「第一分量是底层状态」的非循环解释，愿下调批评 |
| Theorem 73 对 loader 的许可有多宽 | 非 total、`config` keyed diff、isolate/Algorithm 7 已离开定理 | 同问：同一编排输入下的 lifecycle confluence，还是工程惯例？ | 未作为主主张，但 totality（Definition 69）写进了漏读 |
| L-Divert 中止支在实现里是否还在 | 现接受 Sol/Kimi：Alg.1 `guard` 停 iteration，Alg.5 fiber 级不中止；粒度是否被学习包说圆，仍可争 | 分析应分开两级 | 明确列为希望互审争论的点 |
| 观察等价是否买得太宽 | session 身份 / 工具调用 id 算不算必须进 `≃` 的观察，论文无答 | 中间件链、有序表被排除后，全局时间定理适用面可能很窄 | 路由表可接受；「必须拿回同一 fd」不行；线画在哪比定理更敏感 |

三方**没有**在「dsh 是不是论文案例」上争论：都不是。

---

## 5. 修订后的论文评分与学习包总评

### 论文

| 维度 | 原分 | 修订 | 说明 |
| --- | --- | --- | --- |
| 问题与动机 | 8 | **8 / 诚实度 7** | 两轴仍扎实。改口后：摘要第一句的并列会诱使误读；正文情态仍挡得住「已验证」 |
| 形式化严谨 | 7 | **7** | 未改口独立性/`≃`/μ。补上 Algorithm 1 公式（他们未抓，我仍坚持） |
| 元理论力度 | 7 | **7** | **改口**：63/66 是相对 OSGi 的实质推进，应写进主叙事。73 前提多、未机械化，总体仍 7 |
| Koishi 作为验证 | 5 | **5** | 三方共识 |
| 实现对应 | 7 | **7** | **拒绝 Sol 的 8**。改口补上并发 dispose，实现分更不该上调 |
| 相关工作定位 | 7 | **7** | 未改口 |
| **总体** | **7** | **7 / 10** | 改口提高了对 63/66 的评价，也增加了实现缝；两相抵消。不升到 8，不降到 6 |

一句话：仍是强草稿。真正可依赖的是：单侧见证 + LIFO accumulator、L-Leave / `¬relied` / committed view（63/66）、以及在独立性与 totality 下把静默态看成最终配置（73）。摘要 “completely revert” 必须读成 `≈`/`≃` 上的观察恢复，且只覆盖边界内的 acquisition。

### 学习包

层分离仍是这批材料里最有价值的编辑工作。论文 ≠ Cordis ≠ dsh；Koishi 是案例；§1.2.2/§8 是动机与未来验证。交叉评审之后，**应改清单变长**，不是变短：

**必须改（三方共识 + 我仍坚持）：**

1. wait-what：`target ≠ ⊥`，不要「非空」。
2. `05`：`use → loader` 箭头反向。
3. `04`：断开 `notify_d`→L-Begin/L-Leave；isolate/intercept 与 get/set 并行，不要 `getset --> iso`。补一句：换 provider 是 `notify_d` 的 neutral，仍走 L-Leave。
4. `01`：`loader --> koishi` 改虚线并标 v3/v4；`waterfall` 标「Cordis/dsh 实现词，非论文核心词」，不要只放在 dsh 层。
5. wait-what：context 是树；Thm 15；Thm 73 补 independence / 失败排除；Thm 64 写析取；范式名用 context paradigm；inertia 分 iteration 边界 / 飞行中 / 转移级互链。
6. analysis：inertia 两级分开；删掉悬空「下方参考文献地图」或把地图移过来；补 provider 原地覆盖不传播。

**总评：** 作为防层混淆的入口，合格且比论文宣传句更谨慎。作为演算入口，有一处教错空 specification（非空），以及空间轴图把满足性分类画成了生命周期驱动。这两处比「dsh 虚线会不会被误读」更优先。

---

## 6. 给互审讨论用的 3 个尖锐问题

1. **Algorithm 1 第 6 行 `inverse ← value ∘ inverse`，在作者自己写的 “`f ∘ g` runs `f` after `g`” 之下，为什么不是 FIFO？** 若 TypeScript 运行时其实是 LIFO，这只是伪代码笔误；若运行时是 FIFO，则 §5 与 Theorem 16 对不上。Sol / Kimi 的实现对应段默认 LIFO——请用 Cordis 源码或论文另一处定义把这个公式救回来，否则应标为草稿缺陷。

2. **空间轴的操作语义，到底听 Definition 26 还是听 target view？** 换 provider、`σ ⊨ d` 两边为真：`notify_d` 报 neutral，§5.1.2 说 refresh 幂等使 neutral 无害；§4.2 / §5.1.3 说 target 变了就要 L-Leave / reload。若你们仍把 `notify_d` / target 写成一套「反应式分类」，请指出换 provider 时哪一条规则**不**开火。若开火，`04-spatial-coeffects.mmd` 必须改，局部空间判据不能停在 Definition 26。

3. **`fiber.dispose` initiates a fiber’s effects concurrently（§5.1.3 评注）之后，Theorem 16 / 61 还要不要加「dispose 顺序化」假设？** Sol 提出、我改口承认这是真缝。请判定这句话指的是：(a) 同一 fiber 的 inverse 链并发（与 LIFO 见证冲突）；还是 (b) 只指 child unload 与 sibling notify，composite disposer 在 await 意义上仍是 LIFO。不能停在「Table 2 对得上所以实现 8 分」。
