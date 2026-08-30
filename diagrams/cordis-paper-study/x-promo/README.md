# Cordis 论文：X 技术宣传包

本目录是**对外宣传稿**，不是产品 `docs/`，也不是论文附件。源材料是同级学习笔记（`plain.zh.md`、三轮 `reviews/*-discussion.md`）。未把 dsh 写成论文案例。未 commit。

**DeepSeek 独立审核已落地（2026-08-14，`reviews/x-promo-deepseek.md`）。** 三刀：把「交叉评审钉在 7/10」改成三家独立精读的读后分；Koishi 补「生产跑 v3，观察性采用」；Theorem 73 补独立性 / 无失败 / 供给齐全，才说静默态对得上最终配置。thread 已按 CJK≈2、上限约 280 收短。小图 Cordis→Koishi 改为虚线。未把 dsh 写成论文案例，未卖无监督热加载 / 区块链，未写内部 OpenClaw 洞。

宣传对象是「把运行时组合说清楚」这件事，以及企业该借的 harness 思想（一条治理 loop + 受控进化，两平面）。不是给 dsh 做软文，也不卖无监督自进化或区块链。

## 文件

| 文件 | 用途 |
| --- | --- |
| [thread.zh.md](thread.zh.md) | X 长帖 / thread，12 条。每条独立能读。复制即发。 |
| [article.zh.md](article.zh.md) | 双层技术文：上半人话，下半两轴与限度。 |
| [article.html](article.html) | 同一篇文章的单页排版。可打印、可截图。用浏览器打开。 |
| [layers-axes.mmd](layers-axes.mmd) | 可选小图：两轴 + 三层。GitHub / VitePress / 多数 Markdown 预览可渲染。 |

不要发：`dsh web`、车商 workspace、Plan 030、OpenClaw 模板细节。那些不是对外稿。

讲解视频：静帧、HTML 分镜、解说稿在 [video-boards/](video-boards/)。成片已删（口播质量不够），MP4 不是本包交付物。

## 怎么发

**优先发 thread。** 中文技术向 X 更吃「一条一个想法」。`thread.zh.md` 已按 1/12 … 12/12 编号。第一条是钩子，不要改成标题党。

- 普通帖：一条大约 140 个汉字以内更稳（CJK 在 X 计权重更高）。本 thread 已按权重收过；发之前仍在草稿箱看一眼有没有被截。
- X Premium 长帖：也可以把 [article.zh.md](article.zh.md) 上半（到「定理在挡什么」）整段贴成一条，再跟 thread 的误读与分数条。
- 配图：打开 `article.html`，截「两轴」「人话定理表」「诚实限度（案例 / 将来时 / 不验 inverse / 7 是读后分）」三块。不要截企业段，不要截成币圈海报。深色模式跟系统走。
- 不要置顶「无限进化」「价值互联网」「已在 dsh 验证」。

**文章页当主页或长回复。** `article.html` 适合：自己的站点、Newsletter、或 thread 最后一条贴「全文」。打印用浏览器「打印 → 存 PDF」。

打开方式：

```sh
open diagrams/cordis-paper-study/x-promo/article.html
```

或把该文件拖进浏览器。`file://` 本地打开即可，无构建步骤。

## 用了哪些 skills

读过、并且真正用上的：

| Skill | 怎么用 |
| --- | --- |
| `wait-what` | 只取「先给背景、词只定义一次」的入口纪律。用户觉得 wait-what 密，**语气跟 `plain.zh.md`**，不跟 STE100 英文化。`CONTEXT.md` 不存在，已跳过。 |
| `document-generate`（gstack） | 只用 Diataxis 的 **explanation** 象限：先讲问题，再讲做法，最后点名代价。不写 tutorial / how-to / API reference。按用户要求**不 commit、不 push**，也没跑完整 preamble 里的 AskUserQuestion / 路由注入。 |
| `design-html` | 用可用性三条（别让人想、为扫读排、再删一半字）和反 slop 清单（不要紫蓝渐变、不要三列功能卡、不要装饰 blob、不要 emoji 当图标）。做成**一篇可读文章页**，不是落地页。用户只要排版好看，**没有上 Pretext / 动效 / 实时预览循环**。 |
| `diagram-design` | 只出一张小图：层叠（论文 / Cordis / dsh）+ 两轴。复杂度压在预算内。没有另做独立 Schematic HTML（style-guide 仍是默认石色，本包不需要品牌定制）。 |

读过、但没用：

| Skill | 原因 |
| --- | --- |
| `canvas` | 用户指定了 md + html 交付物。canvas skill 写明：已有具体交付物时不要另开画布。 |
| `dsh-prose-standard` | `~/.claude/skills/` 与 `~/.agents/skills/` 下不存在，已跳过。 |
| twitter / X / copy / thread / social | 两处 skills 目录没有独立的 X 文案 skill。`motionsites-prompts` 是动效海报，用户不要动画。`xyq-nest` 的 `get_thread.py` 是抓帖，不是写帖。**没有发明 skill。** |

## 对外口径（不要写满）

- 论文案例是 **Koishi**（生产跑 v3，观察性采用），不是 dsh。
- §1.2.2 / §8 是 **future validation**，不是已完成验证。
- 随产品发布的 profile 里，**agent-loop 不能被模型热替换**。
- `cordis_*` 是 **opt-in**，默认模型看不见。
- 不卖无监督自进化，不卖区块链。
- 三家独立精读的**读后分**停在 7；不是期刊分、不是会议审稿。dsh 内部对照：实现大约 8，符合度约 **6**。
- Theorem 73：在独立性、无失败、供给齐全时，静默态才对得上最终配置。不要用它证明热改一定安全。
- 企业对外只收成原则：写路径要单一，热加载不能进账本所在进程。

## 和上级笔记的关系

要核对事实，回上级目录，不要改本包去「修论文」：

- 人话入口：[../plain.zh.md](../plain.zh.md)
- 论文读后分 7：[../reviews/discussion.md](../reviews/discussion.md)
- 实现 8 / 符合度约 6：[../reviews/dsh-vs-paper-discussion.md](../reviews/dsh-vs-paper-discussion.md)
- 企业接法思想：[../pi-dsh-yunchou.zh.md](../pi-dsh-yunchou.zh.md)、[../reviews/pi-dsh-yunchou-discussion.md](../reviews/pi-dsh-yunchou-discussion.md)
- 本包审核：[../reviews/x-promo-deepseek.md](../reviews/x-promo-deepseek.md)
