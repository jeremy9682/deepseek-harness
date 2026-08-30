# Cordis 论文阅读包

本目录是学习笔记档案，不是产品 `docs/`。对话时间线、三轮交叉分数、宣传与讲解视频笔记见 **[CONVERSATION.md](CONVERSATION.md)**。评审文件与分数表见 **[reviews/INDEX.md](reviews/INDEX.md)**。

论文 PDF：<https://raw.githubusercontent.com/cordiverse/paper/main/paper.pdf>（2026-08-13 草稿，88 页）。权威文本是 PDF / `/tmp/cordis-research/paper.txt`。

三层分开读：**论文形式模型 ≠ Cordis 元框架 ≠ DeepSeek Harness（dsh）**。

## 交付物怎么读

| 顺序 | 文件 | 用途 |
| --- | --- | --- |
| 档案 | [CONVERSATION.md](CONVERSATION.md) | 本轮对话归档：问了什么、三轮交叉结论、宣传与视频指针。 |
| 0zh | [plain.zh.md](plain.zh.md) | 最浅中文入口：先讲装/卸/替换，再用一张表说定理在挡什么坏事。 |
| 1 | [wait-what.md](wait-what.md) | STE100 英语原稿。最短入口：术语只定义一次，然后固定使用。 |
| 1zh | [wait-what.zh.md](wait-what.zh.md) | 中文 wait-what：同一结构的完整中文重讲，标识符保持英文。 |
| 2 | [analysis.zh.md](analysis.zh.md) | 中文分析：问题/论题/贡献、两轴、形式 vs 实现、Koishi、§1.2.2 不是 dsh 案例、论文未声称的东西、抽取缺陷。 |
| 3 | [translation.zh.md](translation.zh.md) | 逐节中文翻译。定理陈述全译；证明为忠实压缩。标识符保持英文。 |
| 4 | 本目录 `*.mmd` + 画布 | 分视图框架图，避免一张意大利面。 |

建议：中文先读 `plain.zh.md`；要术语表和十条规则再读 `wait-what.zh.md`（或英语 `wait-what.md`）。然后对照下面六张图，最后按需下钻翻译或分析。

## 三家评审

独立评审与交叉评审是学习笔记，不是论文附件。讨论稿综合分数、共识、未决争论，以及学习包应改清单。总表：[reviews/INDEX.md](reviews/INDEX.md)。

| 文件 | 用途 |
| --- | --- |
| [reviews/discussion.md](reviews/discussion.md) | 论文-only 综合讨论（先读这份） |
| [reviews/fable5.md](reviews/fable5.md) | Claude Fable 5 独立评审 |
| [reviews/gpt56-sol.md](reviews/gpt56-sol.md) | GPT 5.6 Sol 独立评审 |
| [reviews/kimi-k3.md](reviews/kimi-k3.md) | Kimi K3 独立评审 |
| [reviews/cross-fable5.md](reviews/cross-fable5.md) | Fable 5 交叉评审 |
| [reviews/cross-gpt56-sol.md](reviews/cross-gpt56-sol.md) | Sol 交叉评审 |
| [reviews/cross-kimi-k3.md](reviews/cross-kimi-k3.md) | Kimi 交叉评审 |

## dsh 源码 vs 论文

另一轮：三家先独立读 `vendor/` + `packages/`，再交叉。不要和上面的论文-only 评审混读。

| 文件 | 用途 |
| --- | --- |
| [reviews/dsh-vs-paper-discussion.md](reviews/dsh-vs-paper-discussion.md) | dsh vs 论文综合讨论（先读这份） |
| [reviews/dsh-vs-paper-fable5.md](reviews/dsh-vs-paper-fable5.md) | Fable 5 独立对照 |
| [reviews/dsh-vs-paper-gpt56-sol.md](reviews/dsh-vs-paper-gpt56-sol.md) | Sol 独立对照 |
| [reviews/dsh-vs-paper-kimi-k3.md](reviews/dsh-vs-paper-kimi-k3.md) | Kimi 独立对照 |
| [reviews/cross-dsh-vs-paper-fable5.md](reviews/cross-dsh-vs-paper-fable5.md) | Fable 5 交叉对照 |
| [reviews/cross-dsh-vs-paper-gpt56-sol.md](reviews/cross-dsh-vs-paper-gpt56-sol.md) | Sol 交叉对照 |
| [reviews/cross-dsh-vs-paper-kimi-k3.md](reviews/cross-dsh-vs-paper-kimi-k3.md) | Kimi 交叉对照 |

## Pi / DSH → YunChou

海报纠错与两平面接法。提案正文：[pi-dsh-yunchou.zh.md](pi-dsh-yunchou.zh.md)。不要和上面两轮混读。

| 文件 | 用途 |
| --- | --- |
| [reviews/pi-dsh-yunchou-discussion.md](reviews/pi-dsh-yunchou-discussion.md) | Pi/DSH→YunChou 综合讨论（先读这份） |
| [reviews/pi-dsh-yunchou-fable5.md](reviews/pi-dsh-yunchou-fable5.md) | Fable 5 独立评审 |
| [reviews/pi-dsh-yunchou-gpt56-sol.md](reviews/pi-dsh-yunchou-gpt56-sol.md) | Sol 独立评审 |
| [reviews/pi-dsh-yunchou-kimi-k3.md](reviews/pi-dsh-yunchou-kimi-k3.md) | Kimi 独立评审 |
| [reviews/cross-pi-dsh-yunchou-fable5.md](reviews/cross-pi-dsh-yunchou-fable5.md) | Fable 5 交叉评审 |
| [reviews/cross-pi-dsh-yunchou-gpt56-sol.md](reviews/cross-pi-dsh-yunchou-gpt56-sol.md) | Sol 交叉评审 |
| [reviews/cross-pi-dsh-yunchou-kimi-k3.md](reviews/cross-pi-dsh-yunchou-kimi-k3.md) | Kimi 交叉评审 |

## 框架图（Mermaid）

在 Cursor / VS Code 打开 `.mmd` 即可预览。GitHub 与 VitePress 也渲染 ` ```mermaid ` 围栏；把源贴进 markdown 即可。

| 文件 | 视图 |
| --- | --- |
| [01-layers.mmd](01-layers.mmd) | a. 论文层 / Cordis / dsh，三层不混 |
| [02-component-fiber.mmd](02-component-fiber.mmd) | b. component `(d,p,e)` 与 fiber 生命周期 |
| [03-temporal-effects.mmd](03-temporal-effects.mmd) | c. 时间轴：effect 安装与撤销 |
| [04-spatial-coeffects.mmd](04-spatial-coeffects.mmd) | d. 空间轴：coeffect / 依赖 / isolation |
| [05-implementation-map.mmd](05-implementation-map.mmd) | e. §5 实现映射：`ctx.effect`、loader、plugin |
| [06-koishi-vs-harness.mmd](06-koishi-vs-harness.mmd) | f. Koishi 案例 vs §1.2.2 / §8 动机 |
| [../cordis-spatiotemporal.mmd](../cordis-spatiotemporal.mmd) | 两轴总览（已去掉错误的 `loader → dsh` 实线） |

## 画布

可在对话旁打开：[Cordis 论文框架](/Users/zihan/.cursor/projects/Users-zihan-Projects-deepseek-harness/canvases/cordis-paper-framework.canvas.tsx)。画布把上述视图做成可切换面板；数据内嵌，无需网络。

## 覆盖范围

全文：摘要、目录、§1–§8、相关工作、讨论、结论、参考文献地图。形式结果：Definition 1–74（论文编号）、Theorem / Lemma / Corollary 至 73。生产案例：§5.3 Koishi。未把 dsh 写成论文案例。

成片已删（口播质量不够）。静帧与解说稿仍在；不要把 MP4 当交付物。见 [CONVERSATION.md](CONVERSATION.md) §7.3。
