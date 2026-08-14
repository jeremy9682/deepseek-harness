# GPT 5.6 Sol 独立评审

评审对象：Cordis 论文 PDF / `/tmp/cordis-research/paper.txt`（Shi, Zhang, Cui，《A Programming Paradigm for Spatiotemporal Composability》，2026-08-13 草稿，88 页），以及本目录学习笔记。未读其他模型的评审文件。未把 dsh 当作论文点名的生产案例。`waterfall` 未在 PDF 中出现，下文不当作论文核心词。

## 阅读覆盖

原文按节读完，不是只读摘要或前 15%。

| 范围 | 读法 |
| --- | --- |
| 摘要、目录、§1（含 1.2.1 VSCode、1.2.2 harness、1.2.3 粗粒度权宜、1.3 贡献） | 全文 |
| §2 Preliminaries（effects / coeffects / 与动态组合的关系） | 全文 |
| §3.1 revertible effects（Def 1–19，Thm 4–16、20，Cor 21，Lemma 18） | 陈述全文；证明逐步核对到可判断是否只是计算，不是跳过 |
| §3.2 reactive coeffects（Def 22–31，含 isolation / interception） | 全文 |
| §3.3 统一 context、观察等价、Thm 40/42、范式定位 | 全文；Lemma 35/38 证明读完 |
| §4.1–4.3 component / fiber / 十规则 / withdrawal / iteration / asynchrony / failure | 全文，含 Table 1 与 Figure 1–2 的文字对应 |
| §4.4 元理论（Lemma 54–57、Thm 59、61、63、64、66、73，Lemma 68、70–72，Cor 62） | 陈述全文。证明：59/61/63/64 的归纳与 Table 1 查找核对过；66 的无死锁升链与终止界核对过；72/73 的删除–规范化策略读完，未对每个交换情形做独立重证 |
| §5.1–5.2（Table 2，Algorithm 1–10） | 全文 |
| §5.3 Koishi（含 v3/v4 脚注与 threats to validity） | 全文 |
| §6 讨论、§7 相关工作、§8 结论、参考文献地图 | 全文；参考文献条目未逐条核对 DOI |

证明方面：**没有整节跳过。** 轻量定理（4、5、7、10、11、13、14、15、16、20、40）按公式展开核对过。重量定理（59、61、63、64、66、72、73）核对了策略、假设与关键引理依赖；73 的「两套线性化只差不可比 episode 的转置」未逐步重算。这足以判断严谨度，不足以当机械化证明检查。

可选对照：`docs/architecture.md`、`vendor/README.md` 只用来确认 dsh 是 vendored Cordis 上的产品层，**不是**论文案例。

## 对论文本身的评价

### 问题与贡献

问题是真的：进程内动态加载/卸载缺少细粒度形式基础；OS 进程与容器编排是粗粒度替代；VSCode 一类宿主把卸载做成重启。两轴划分有用：

- 时间：卸下时恢复共享环境（revertible effects）
- 空间：声明依赖并在供给变化时驱动生命周期（reactive coeffects）

五条贡献与正文结构对齐：局部时间、局部空间、统一 context、组件演算、Cordis 实现。这不是空目录。

真正的技术核不是「把 monad/comonad 再写一遍」，而是下面几件事叠在一起：

1. 每个原子 effect 在应用点交还**单侧、按状态**的 inverse；accumulator 按 LIFO 复合。
2. coeffect 的 `set` 本身是 effect，因此供给可跟踪、可撤回。
3. 用 `notify_d` / target view 做反应式分类；用 L-Leave + `¬relied` 把「停止 provide」和「跑 inverse」拆开，让 dependent 在拆除期间仍可读 committed binding。
4. 用观察等价 `≃` 与「共享位置必须绑成 key」的纪律，把交错撤销所需的独立性从口号变成可陈述条件（Thm 40/42）。
5. 十规则 + Table 1 把实现里的 inertia、divert、failure 收进同一状态机，再读 preservation / recovery / ordering / progress / confluence。

### 形式化站不站得住

**站得住的部分。** §3.1 的 track/recover/⋄ 是干净的幺半群计算。Thm 15 主动写出负面结果：`effect_Γ` **并不**把 `𝔈_Γ*` 送进 `𝔈_{∂Γ}*`，除非 inverse 是全局左逆 `g∘f=id`；点态见证只保证状态恢复与 soundness invariant。这比假装「提升总保持见证」诚实。§4 的 confinement、vestigial entries、`≃` 与 `≈` 分工、episode 上 `ω` 固定，都是为后面定理服务的，不是装饰。Thm 63 的 guard 论证和 Thm 66 的 `≺`-升链解除 `relied`，是全文最有工程含量的形式结果。

**站不稳或被修辞撑大的部分。**

- **「结构保证」是有条件的。** 全局时间可组合性（Thm 61）和 confluence（Thm 73）需要：pairwise independence、provision 上全（Def 69）、`≺` 无环、iterator 长度有界、名字集有限、无 failed fiber。Independence 不是构造自动给出的性质，而是 provider 接口是否 commutative、以及系统是否把共享位置全部 reify 成 key（§3.3.2 自己写了这两条限度）。运行时还不检查 inverse 见证（§5.1.1）。因此「卸下就完整恢复」在论文内部的准确说法是：若作者给对了 inverse，且外来 effect 与之独立，则 accumulator 只撤回本 fiber。这仍有价值，但不是无假设的不变量。
- **「把 effect/coeffect 提升为运行时机制」主要是词汇。** §2 的 monad、handler、graded comonad 几乎不进入后面的证明。演算是带 inverse 的状态变换幺半群 + 依赖表 + 生命周期 SOS。与 Effekt、ZIO、OSGi DS 的差别在相关工作里写清楚了；与经典类型系统的保守扩展关系没有定理。
- **`Γ_∞ = μΓ. Γ × (Γ→Γ) × Σ` 是口号型递归类型。** 函数空间出现在递归里，没有域论或 presheaf 处理。后文实际用的是「带 dispose 的 context 对象 + 一张 Σ」。层次树靠 fiber.parent / 派生 context，不是真的在解这个 μ 方程。
- **演算砍掉了 isolation realm**（§4.1 明确单共享 realm、provision 不相交）。实现的 Algorithm 7（delimiter / realm 再分配）和 HMR 事务协议**不在** Thm 73 的许可范围内。论文用 73 给 loader 调和「健全性」背书时，对 realm 移动与模块缓存是类推，不是定理实例。
- **实现与演算有一处并发缝。** §5.1.3 写 `fiber.dispose` 会并发启动该 fiber 的 effects，所以 wait 必须放在整段恢复之前。演算里 L-Unload 的 `Ψ` 是一个函数 `g`。若实现真的并发跑 inverse，LIFO 复合与 Thm 16 的「每个 inverse 碰到自己当初的状态」需要额外的调度假设。论文没补这一步。
- **失败被诚实排除，却仍写进「元理论把保证带到整系统」。** Thm 73 排除 failed fiber，因为 raise 依赖所跑状态，调度可以让同一 fiber 失败或成功。Cor 62 只保证失败 fiber 对状态贡献为空。这够用，但不能说任意交错都有唯一静默态。

证明风格：轻量定理是可核对的等式推理；重量定理是 Table 1 分情况 + 归纳，策略清楚，长度配得上草稿，但 72/73 的「删除 closing episode 后 surviving steps 仍有前提」是最容易藏洞的地方。没有机械化。作为 PL 会议草稿可审；作为「保证已经证完」不可信。

### Koishi 证据

§5.3 是论文**唯一命名的生产案例**。主张三件事：原语够承载生产系统（服务端 bot + 浏览器 console 两套独立 Cordis 应用）；经 `ctx` 的 effect 让作者不必手写 uninstall；开放生态里不同作者只靠 coeffect 相连。

这是存在性与采用叙事，不是验证：

- 论文自己写了 threats：单生态、单语言（TypeScript）、观察性、无对照、无开销/生产力数据。
- Koishi **当前用 Cordis v3**；正文写的是 v4。脚注说核心组合模型共用。评审只能接受「v3 上有大规模 plugin 生态」，不能把 v4 的 isolation delimiter、新 loader、Table 2 的惯性状态机当成已被 4000 plugin 跑过的对象。
- 「4000+ 社区 plugin」是作者陈述，脚注在 pdftotext 里残缺，正文没有抽样、没有卸载成功率、没有「作者未写 uninstall」的度量。
- 「几乎无认知负担」与「即使不熟练的作者也能得到有序清理」超出观察数据。最多支持：框架提供了这条路径，且生态在用热禁用 / HMR。

§8 写 “The Koishi case study validates the design” 比 §5.3 自己的效度段更满。应按 §5.3 的弱读：存在性，不是验证完备。

### §1.2.2 / §8 动机有没有被写成已验证

**论文正文没有把 agent harness 写成已完成案例。** §1.2.2 是动机（未来 harness 可能自修改）。§8 原句是 “a compelling direction for **future validation**”，并写 “Applying Cordis in such a setting **would** validate…”。情态是将来时。

过满出现在包装层，不是定理层：

- 摘要第一句就把 “self-evolving agent harnesses” 与 plugin systems 并列，作为现代软件已经提出的需求。
- 作者单位含 DeepSeek-AI，读者会把 §1.2.2 读成「已有内部 harness」。PDF **没有**写 DeepSeek Harness、capability seam、session log。
- VSCode 前 100 扩展的 87/7 统计（2026-06-09 Marketplace）是薄实证，方法附录没有；它支持「重启很常见 / 跨扩展依赖很少」，不能支持「细粒度模型已经在 IDE 里必要且充分」。

结论：动机合法，未来工作合法；若有人把 §1.2.2/§8 读成「已在 agent harness 上验证」，那是误读。论文自己的情态词挡得住这次误读，摘要的并列会诱使误读。

### 其他局限（论文已写或应视为已写）

- 边界外 emission 不在 `≃` 里；compensation 不能直接继承 Thm 61/73。
- 相互依赖 → 永久 Inactive；拆分可导致集成组件二次增长。
- key 名义链接；接口漂移与碰撞是开放问题；Cordis 现状靠 npm peer。
- 语言层 proxy 不是不可信代码的沙箱。
- 无定量对比 OSGi / iPOJO / DSU / React。
- 「编程范式」相对于 COP/AOP 的对照是概念性的；证据仍是一个 TypeScript 元框架。

### 分数

| 项 | 分 | 理由 |
| --- | --- | --- |
| 问题设定 | 8 | 细粒度动态组合的缺口真实，两轴清楚 |
| 形式化 | 7 | SOS 与局部代数认真；全局定理假设重，「提升」「范式」偏修辞 |
| 实现对应 | 8 | Table 2 / Algorithm 1–5 与规则对得上；realm/HMR/并发 dispose 超出演算 |
| Koishi 证据 | 5 | 观察性存在证明；v3≠v4；§8 的 validates 过满 |
| 动机诚实度（§1.2.2/§8） | 7 | 正文情态正确；摘要把未来场景写进开篇 |
| **总分** | **7 / 10** | 强的系统×PL 草稿；还不是无条件的基础理论论文 |

## 对我们总结 / 译文 / wait-what / 图的审核

总评：学习笔记的**层分离是对的**，而且反复执行。论文形式模型 ≠ Cordis ≠ dsh，Koishi 是唯一点名案例，§1.2.2/§8 是动机与未来验证，`waterfall` 不是论文词——这些与 PDF 一致。主要问题是几处术语压缩、图箭头、以及 wait-what 为了短而丢掉的负面定理。

### 错误或应改的不精确

1. **`target ≠ ⊥` 被写成「非空」。** `wait-what.md` L64：“If the target view is not empty”；`wait-what.zh.md`：「若 target view 非空」。论文 Definition 46：`target_n(γ)=⊥` 当且仅当已退休或 `γ ⊭ d`。空 specification `d=∅` 的 target 是空映射，**不是** `⊥`，L-Begin 仍应开火。应写 “target is not `⊥`” / 「target 不是 `⊥`」。
2. **wait-what 的「程序持有一个 context」。** 论文的 `Γ_∞` 与实现都是 context **树**（派生 isolation/interception、fiber.ctx）。统一的是类型/中介，不是全局单例。
3. **`04-spatial-coeffects.mmd`：** `get/set → isolate` 与 `get/set → intercept` 画成派生关系。论文 Def 27：isolate/intercept 是 **derived realization**，不写共享表，与 get/set 并行，不是 get/set 的下游。
4. **`05-implementation-map.mmd`：** `ctx.use → loader`。Loader 调用 `ctx.use`，箭头应反向或改成「loader 使用 core」。
5. **`01-layers.mmd`：** `loader → koishi` 实线像「loader 的下一层就是 Koishi」。论文是 core + loader 之上的应用框架；Koishi 同时用两层，不是 loader 的子模块。
6. **analysis.zh.md 把 inertia 说成「reload/unload 一旦开始必须跑完」。** 这对 Algorithm 5 的**转移级**互链成立。演算在 iteration 边界仍有 **aborting** L-Divert（飞行中才禁止 abort）。wait-what 第 6 步（in-flight 必须落地）更准。分析应分开两级。
7. **wait-what 的定理清单跳过 Thm 15。** 译文有。入口笔记若只读 wait-what，会以为提升总保持见证。Thm 15 是否定结果，应当进「What the theorems claim」。
8. **wait-what 对 Thm 73 的句子**漏了 pairwise independence（前一条时间定理有，本条没有）。读者会以为静默唯一只依赖「无失败 + provision 全」。

### 过满

- README「覆盖 Definition 1–74、定理至 73」对**陈述**成立，对**证明**不成立；analysis 的「诚实缺口」已经承认压缩。入口不要让人以为证明已逐行进笔记。
- `translation.zh.md` §8「Koishi 案例……验证了 Cordis 的设计」是忠实翻译论文结论，不是笔记自己加戏。但 analysis 已正确降为存在性；两份并读时要以 analysis 为准。
- `03-temporal-effects.mmd` 把 LIFO recover 与「独立性允许非 LIFO」画在同一条链上，容易读成「总是任意序」。应标明任意序的前提是 Def 19/60。

### 漏读（笔记相对论文）

- Parent/child 的卸载顺序**弱于** provider/consumer（§4.3.1 末段）：parent 可在 child 仍 Unloading 时跑 inverse；`relied` 只看 committed view。wait-what 只写「卸父级联到孩子」，没写这条不对称。
- Provider **原地覆盖**自己的 binding 不会触发 reload（§5.1.3）；要传播必须撤回再安装。译文有，analysis / wait-what 几乎没提，而这是反应式粒度的真实限度。
- Thm 64 的保证是**析取**（整段对着同一 `ω` 跑完，或 divert/raise 后整段撤回），且飞行中 iteration 仍落地。wait-what 写成「否则整段 episode 撤销」，略掉 inertia 支。
- 演算单 realm vs 实现多 realm：analysis 写了「不要用演算直接证明 HMR」。wait-what 的 HMR 段没把这条限度带上。
- §6.2 exclusive binding vs service broker：摘要级笔记未提。对「换 provider 会不会惊动全体 consumer」是论文自己给的空间轴补丁。

### 层混淆

**没有把 dsh 写成论文案例。** `01` / `06` 用虚线标「读者可联想，论文未声称」，正确。

仍有的轻混：

- 学习包为了防混，把 dsh 画进 `01` 和 `06`。防混成功，但图上 dsh 出现的面积大于它在论文里的面积（零）。这是教学需要，不是主张错误；标题已标明「不在论文主张内」。
- analysis 写 capability seams / session log 不是论文对象——正确。不要让读者以为论文「拒绝」了这些概念；论文只是没讨论。
- `vendor/` 里的 Cordis 是 **4.0.0-rc.7** 加大量本地补丁（fiber 生命周期、事务调和、lazy config）。论文 §5 描述的是上游 Cordis v4 模型。笔记没声称 dsh vendoring = 论文实现，这点保持住了。若有人用本仓库行为反推定理，那是下一层错误，笔记目前没犯。

### 译文忠实度（抽查，未重译）

抽查了摘要、§1.2.2、Def 8/15、十规则、Thm 61/63/66/73、§5.3、§6.1、§8。命题与情态大体忠实。压缩证明与 analysis 声明一致。

小疵：

- §1 留了英文 “defer”，中文里突兀，但不改义。
- Def 8 的依赖类型见证在译文里改成散文，含义对（`g(δ)=γ`），丢掉了「`g` 在别处无约束」。
- 「左 inverse」处理正确，且强调从不要求 `f∘g`。
- 没有把 `waterfall` 译进正文。

## 我坚持的主张（可供其他模型反驳）

1. **论文总分 7，不是 9。** 局部代数与生命周期 SOS 值得认真对待；把整篇读成「时空可组合性已有无条件元理论」是论文修辞成功、评审失败。
2. **Thm 61/73 不是实现的免费定理。** 它们证明的是：在独立性、全 provision、无环、无失败、作者 inverse 为真的前提下，静默态像静态装配。`ctx.effect` 不检查见证，非交换 key、emission、realm 再分配、HMR 缓存都不在结论里。
3. **Koishi 不能承担「生产验证了 v4 设计」。** 它承担「Cordis 家族在 chatbot 生态里被大规模当 plugin 主机来用」。v3 脚注、观察性、无度量，把分数钉在存在性。
4. **§1.2.2 / §8 不是已验证的 agent-harness 案例。** 正文情态是 future validation。dsh 出现在作者单位与本仓库，不出现在 PDF 主张里。
5. **两轴里更硬的新东西是空间轴的 guarded withdrawal（L-Leave / `¬relied` / committed view），不是「effect 带 inverse」。** Inverse+LIFO 是 RAII/useEffect/saga 的亲戚；把拆除窗口和供给窗口拆开，并据此证 Thm 63/66，才是这篇相对 OSGi 回调模型的实质推进。

## 不确定、希望互审争论的点

1. **`fiber.dispose` 并发与 LIFO 见证是否冲突。** 若实现真的并发跑同一 fiber 的 inverses，Thm 16/61 还要不要加「dispose 顺序化」假设？还是 composite disposer 在 await 意义上仍是 LIFO，论文那句 “initiates … concurrently” 只指 child unload 与 sibling 通知？
2. **观察等价 `≃` 是否真的「买到」独立性。** Thm 42 在 commutative key + coeffect-mediated 构造上证明独立。中间件链、有序表、地址相等的分配器被明确排除。有多少真实 Cordis/Koishi 的 `ctx.set` 值落在 commutative 一侧？若大多数服务是有序 handler 链，则全局时间定理的适用面可能很窄，空间轴的声明顺序才是实际负担。
3. **Thm 73 对 loader 调和的许可该有多宽。** 论文用它为增量调和与「无需编排加载序」背书。entry 的 `config` 由组件自行 diff、`isolate` 走 Algorithm 7。这些还算「同一编排输入下的生命周期 confluence」，还是已经离开定理、进入工程惯例？
4. **「编程范式」这一声称该不该保留。** 相关工作对 COP/AOP 的区分清楚，但证据仍是库。是应该降成「带跟踪 DI 的组件运行时」，还是作者有理由坚持范式级？
5. **§2 与正文的关系。** 我主张 §2 基本不负担证明。若有人能指出 graded coeffect 或 handler 语义在 Def 32–42 或 Table 1 中的不可删除使用，我愿意上调「提升」一说的分数。

---

评分摘要：论文 7/10；Koishi 证据 5/10；学习笔记层分离高、有若干应修的压缩错误（尤其 `target≠⊥`≠非空）。
