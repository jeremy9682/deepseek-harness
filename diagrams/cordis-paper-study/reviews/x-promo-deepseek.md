# X 宣传包独立审核（DeepSeek）

日期：2026-08-14。对象：研究包 + `diagrams/cordis-paper-study/x-promo/`。权威：上级笔记与 `/tmp/cordis-research/paper.txt`。未 commit。未把 dsh 写成论文案例。未复述 OpenClaw 模板 / Plan 030 细节。

本稿只审对外叙事是否诚实、是否可复制。不改论文，不重写长文。

---

## 1. 阅读覆盖

**研究包（一手）。** 已读 `plain.zh.md`、`wait-what.zh.md`、`analysis.zh.md`、`README.md`；`reviews/discussion.md`（论文交叉后 7/10，Koishi 5）；`reviews/dsh-vs-paper-discussion.md`（实现 8，符合度 6 / 一家 5.5）；`pi-dsh-yunchou.zh.md` 与 `reviews/pi-dsh-yunchou-discussion.md`（正确性 8，可行性交叉后 6）。抽查 `paper.txt`：摘要并列 plugin / self-evolving harness；§1.2.2「A future harness may…」；§5.3 脚注 4「Koishi currently uses Cordis v3」；§8「future validation」与「Koishi case study validates… 4000」。

**宣传包（落盘时）。** 已有：`x-promo/README.md`、`thread.zh.md`（12 条）、`article.zh.md`（上半人话 + 下半限度）、`layers-axes.mmd`。README 还点名 `article.html`：**磁盘上没有**。截图/打印页未齐。

口径纪律（案例是 Koishi、§1.2.2 将来时、agent-loop 模型不可热换、`cordis_*` opt-in、web/headless 关模块 HMR、不卖无监督热加载/区块链、企业借思想不借 npm）在 thread / article / README 三处都写了，没有把内部 exec 洞或 Plan 030 写成攻击文案。

---

## 2. 对外叙事：什么值得讲、什么必须删或改软

### 值得讲

1. **问题本身。** 插件难的不是装上，是卸掉、换成新的，共享运行时还要对。这是 1/12 和文章开篇，也是唯一不需要读者先信「范式」的钩子。
2. **两轴，用人话。** 时间轴：装上时记下怎么拆（inverse → accumulator，后装先拆）。空间轴：有人还指着你，只停供，不真拆（L-Leave / ¬relied / L-Unload）。驱动量是「对着谁跑」，不是「服务在不在」。
3. **运行时不验 inverse。** 写错了，拆就会拆错。这是论文自己的限度，也是反标题党。
4. **保证的是状态，不是已经发出去的消息。** 挡「完全恢复」误读。`paper.txt` 摘要写 *completely revert*；正文保证停在观察等价与边界内 acquisition。
5. **三层分开。** 论文 ≠ Cordis ≠ dsh。唯一点名生产案例是 Koishi。§1.2.2 / §8 是 future validation，情态是将来时。作者单位含 DeepSeek-AI 不是正文主张。
6. **已发货的 dsh 更硬、也更窄。** 模型不能热换 agent-loop；`cordis_*` 默认看不见；web/headless 关模块 HMR。实现质量 8 ≠ 演算落地（符合度约 6）。
7. **企业只收原则。** 写路径要单一；热加载不能进账本所在进程。借 fail-closed 与「有人用就不能真拆」，不借 npm / fiber / 动态执行进 SoR。

### 必须删或改软

| 现稿句子 | 问题 | 改法 |
| --- | --- | --- |
| 「交叉评审钉在 7/10」 | 三家 LLM 精读，不是会议审稿、不是录用分。Koishi 栏是 5。「钉在」像权威成绩单。 | 写成「三家独立精读，总分都停在 7；这是我们的读后分，不是期刊分。」 |
| Thread 8「4000+ 社区插件」不提 v3 | `paper.txt` 脚注 4：生产 Koishi 跑 Cordis v3，正文写 v4。§8「validates the design」比 §5.3 更满。学习包已降级为存在性/采用。 | 删数字，或加半句「生产跑 v3，观察性采用，不是对 v4 演算的测试」。 |
| Thread 6「静默之后，正在跑的集合应对得上最终配置」 | Theorem 73 要 pairwise independence、provision 全、无失败 fiber、依赖无环。7/12 只救了交错卸载，没救 73。 | 改成「在独立性、无失败、供给齐全时，静默态才对得上最终配置」；或删这句，把火力留在 63/66。 |
| Article「相对 OSGi 的硬核是 L-Leave…」写成定论 | 这是交叉后三家同向的**读法**，不是论文自证、也不是测量。 | 「我们读下来，相对 OSGi 更硬的是停供/真拆拆开，不是 effect 带 inverse。」 |
| Article 点名 `node:vm`、FAILED 纤维、wait 位置、`AGENTS.md` | 对内部读者诚实；对外接近实现清单。`node:vm` 自承不是 containment，不必写成可检索的攻击面标识。 | 折成「动态执行不是沙箱；形式假设没有变成运行时检查」。 |
| 「不当 ERP brain」「海报把…画成区块」 | 内部海报与车商语境。公开读者没有那四张图。 | 不提海报/ERP。说「有人把可装卸说成区块链，框架是错的」「dsh 若出现在企业图里，只做内部 coding sidecar」。 |
| 小图 `C --> K` 实线 | 扫图的人会读成「这篇的 Cordis v4 已经在 Koishi 生产里验证」。 | 改虚线，并标「生产跑 v3」。`P -.-> D` 保留「未来验证」标注即可。 |

**不要发（已守住，继续守）。** 无监督 codegen 热加载；区块链 / 价值互联网；「dsh 已验证 §1.2.2」；用 Theorem 73 证明热改安全；把 session log 当账本；OpenClaw exec / Plan 030 / 车商工单当攻击文案。

---

## 3. 逐文件审核

### `x-promo/README.md`

用途清楚：优先发 thread，文章当主页/长回复，不要置顶无限进化。对外口径六条与诚实约束对齐。点名 `article.html` 和「截两轴 / 人话定理表 / 诚实分数」——**html 未齐，这个发法现在做不到**。Skills 表是过程备注，对外可删，不影响发帖。

### `x-promo/thread.zh.md`

方向对，是这包里最该先发的东西。1 / 3 / 4 / 7 / 10 / 12 能独立成钩子。没有把 dsh 写成案例，没有卖币，没有把内部洞写出去。

过满与术语：

- 5/12 一次塞进 L-Leave、¬relied、L-Unload、fiber、accumulator。技术读者能读；时间线扫读会卡。¬relied 值得留（这是硬核），L-Unload 可省略。
- 8/12 该有的否定句都在，缺 v3≠v4。
- 9/12「实现质量大约 8/10」不交代是内部对照分，易被读成产品评分。
- 11/12「薄核 / SoR」跳进企业，没先说这是借思想。SoR 括注帮了一点；「薄核」不要让人听成某个开源产品的品牌。
- 12/12「交叉评审钉在」见上。末句「不要用 Theorem 73 证明热改一定安全」必须留。

双层：thread 是单层交错（人话 + 误读 + 分数），适合 X，不该再塞文章下半。

**X 是否可复制。** 按历史权重（CJK≈2，上限 280）实测：2/12=285、5/12=305、8/12=284、9/12=293，四条会在非 Premium 被截。2/12 是词表，独立转发弱。建议发之前在草稿箱看截断；要稳，先砍括注和 4000+，把 5/12 收成「先停供，¬relied 再真拆」。

### `x-promo/article.zh.md`

上半几乎是 `plain.zh.md` 的对外版，而且**比仍未改的 wait-what 更准**：写明启动条件是 `target ≠ ⊥`，空 specification 仍启动。定理表把独立性单列，73 补了「状态不是 emission」。这一层可以当 Newsletter / 长回复。

下半才是第二层：两轴不是调度/分布、independence 是假设、三层、dsh 对照、企业原则。分层意图成立。问题是下半其实塞了**三摊**（形式限度 / 产品对照 / 企业接法），读感不像「两层」而像「上半一份 plain，下半一份 discussion 缩写」。

过满：OSGi 硬核写成定论；`node:vm` / wait 位置 / FAILED / `AGENTS.md` 过细；「ERP brain」「海报」是内部指称。企业段原则两句够对外，四句问答和 sidecar 纪律留给对内笔记。

### `x-promo/layers-axes.mmd`（及文章内嵌同一张）

该有的虚线（论文 → dsh「未来验证」）在，标签对。不该有的实线是 Cordis → Koishi。不要再加 loader / HMR / waterfall，现预算刚好。

### `x-promo/article.html`

未落盘。README 的截图路径空转。未齐部分见 §4。

---

## 4. 未齐部分：建议的 thread 钩子（10 条）

现稿 12 条事实大体对，但 2/5/8/9 超重，11 跳企业。不要另写一篇长文。若重排或给 Premium 以外的人复制，用下面 10 条钩子（每条只留一个想法）：

1. 插件难的不是装上，是卸掉、换成新的，共享运行时还要对。
2. 四个词：component / fiber / effect+inverse / coeffect。插件不互相 import，只跟 context 说话。
3. A 提供服务，B 用它。卸 A 时 B 还指着它——不能立刻拆干净。
4. 时间轴：每改一刀就交 inverse，后记下的先拆。运行时不验 inverse 写得对不对。
5. 空间轴：先停供，等没有人还把服务解析到你（¬relied），再真拆。换供给者 ≠ 服务还在。
6. 定理是在挡坏事，不是另一套理论。保证的是静默后的状态，不是已经发出去的消息。
7. 交错卸载不免费：independence 是假设；作者 inverse 为真也是前提。
8. 论文案例是 Koishi（生产跑 v3，观察性采用）。§1.2.2 自演进 harness 是 future validation，不是 dsh。
9. 已发货的 dsh：模型不能热换 agent-loop；`cordis_*` 要显式打开；web/headless 关模块 HMR。实现好 ≠ 演算已落地。
10. 不卖无监督自进化，不卖区块链。企业借「写路径单一、有人用就不真拆」，不把热加载送进账本进程。不要用 Theorem 73 证明热改一定安全。

文章页若补 html：只截三块——两轴、人话定理表、诚实限度（案例 / 将来时 / 不验 inverse / 7 是读后分）。不要截企业段，不要做成币圈海报。

---

## 5. 分数

| 维 | 分 | 理由 |
| --- | --- | --- |
| **作为技术宣传的诚实度** | **8/10** | 主禁令都守住了：Koishi ≠ dsh、将来时、已发货三条产品纪律、不卖热加载/区块链、企业折成原则。扣在把三家读后分写成「钉在」、thread 漏 v3、thread 6 把 73 说满。没有降到 6：没有把 dsh 当论文案例，也没有把内部洞写成攻击帖。升不到 9：权威口吻和 Koishi 数字仍会诱使误读。 |
| **可读性** | **7/10** | 1/12 钩子干净；上半人话能停。扣在四条超 280 权重、2/12 是词表、5/12 术语堆叠、下半三摊、html 未齐故不能扫读截图。升 8 需要能复制的短条 + 一张不误导的小图。 |

论文本身仍是 7；实现 8 / 符合度约 6；企业可行性 6——宣传稿没有改这些分，只是把「7」说得太像公论。

---

## 6. 可被其他模型反驳的主张

1. **「7/10 是这篇草稿的稳定分数。」** 反驳：样本是三家 LLM，不是审稿人；Koishi 证据栏是 5；标题「编程范式」三家都认为偏满；换一家、换标准可以是 6 或「强系统稿、弱 PL 稿」。
2. **「相对 OSGi，硬核是 L-Leave / ¬relied，inverse+LIFO 只是 RAII 亲戚。」** 反驳：这是交叉后的叙事对齐，不是对照实验。OSGi DS 已有 bind/unbind；时间轴近亲是 Nooks / shadow drivers。推进幅度没有测量。
3. **「dsh 实现 8、符合度约 6，所以对外可以同时夸实现、贬符合度。」** 反驳：符合度一家交叉后是 5.5；若把 Algorithm 5 的 wait 位置或「HMR 是一等公民」做成硬否决，5 可辩。8 是预发布基础，不是生产验证。
4. **「企业该借薄核 + 有人用就不真拆，不要把 Cordis npm 进 SoR。」** 反驳：方向对，近端可行性交叉后是 6。没有生产签名目录、没有引用计数时，「只停供」仍是口号。对外若把原则说成已接上的架构，过满。
5. **「Theorem 73 让你把应用当成从未卸载来推理。」** 反驳：要独立性、totality、无失败、无环；保证状态不保证 emission；演算无 realm，产品有 isolate；HMR 不在许可内。thread 6 若不加前提，这条最先被打。

---

## 给编排者

宣传文件**已经部分落盘**（thread + article + README + 小图；缺 html）。最利的三刀：把「钉在 7/10」改成读后分；thread 8 补 v3 或删 4000+；thread 6 给 73 加前提。其余是长度和内部名词，不是方向错误。
