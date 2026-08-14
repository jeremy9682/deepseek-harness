# 讲解视频：本地 skill 盘点

本文件只回答「本机哪些 skill 真能做讲解视频」，以及「这篇两轴稿该用哪套」。**未 commit。未渲成片。**

源材料已经写完，不要另编叙事：

- 人话：[../plain.zh.md](../plain.zh.md)
- thread：[thread.zh.md](thread.zh.md)
- 文章页：[article.html](article.html)（纸色 `#f6f3ec` / 墨色 `#2d3142` / 橙 `#eb6c36`）
- 小图：[layers-axes.mmd](layers-axes.mmd)

对外口径跟 [README.md](README.md) 一样：论文案例是 Koishi（生产跑 v3，观察性采用），不是 dsh。不卖无监督自进化，不卖区块链。Theorem 73 保证静默后的状态，不是已经发出去的消息。independence 是假设。

## 先读了哪些 skill

`huashu-design` **存在**（`~/.claude/skills/huashu-design/SKILL.md`）。本任务按它走：新视觉必须先给三个方向，用户选定前不执行成片。动画默认 HTML → HyperFrames / 自研管线出带音频 MP4；≥1 分钟带解说走解说驱动，禁止先做动画再配音。

本机**没有**独立的 manim skill。`~/.cursor/skills-cursor/` 下没有 remotion / video / ppt 类 skill。`~/.codex/skills/` 另有花叔文案族（`huashu-video-outline`、`huashu-douyin-script`、`huashu-slides`、`huashu-video-check`），产出是大纲 / 脚本 / PPTX / 封标检查，不是本篇的运动讲解成片。

## 清单（能做讲解视频的，10 个）

只列「真能出画面或成片」的。`animate`、`animation-vocabulary`、`find-animation-opportunities`、`design-systems`、`design-html`、`motionsites-prompts` 读过，但产出是 UI 微动效 / 词表 / 落地页 / 文章排版，不进本表。

| Skill | 路径 | 实际产出 | 工时 | 适不适合这篇（两轴：effect/inverse LIFO vs L-Leave/¬relied） |
| --- | --- | --- | --- | --- |
| **huashu-design** | `~/.claude/skills/huashu-design/` | HTML 动画 Demo；分镜卡 / 方向板；HyperFrames 或自研管线 → **MP4 + SFX/BGM**；≥1 min 可走豆包 TTS + `narration_stage` → 带解说 MP4；也可出 GIF | 方向板半天；60–90s 成片 1–2 天 | **最适合。** 时间轴就是 LIFO 叠层，空间轴就是停供再真拆。hero 可贯穿全片，不会做成翻页 PPT。 |
| **html-ppt** | `~/.claude/skills/html-ppt-skill/` | 静态 HTML deck（36 主题 / 键盘翻页 / 演讲者视图）；headless Chrome → **PNG**；本身不出 MP4 | 8–12 页半天 | 适合先当讲稿或录屏底。入场 CSS 不够表达 accumulator 反序。不要当成片主路径。 |
| **guizang-ppt** | `~/.claude/skills/guizang-ppt-skill/` | 单文件横向 HTML PPT（杂志风 / **瑞士国际主义**）；Motion One 入场；不出 MP4 | 同 html-ppt | 瑞士网格适合「两轴 + 定理表」。仍是翻页，不是连续运动。 |
| **diagram-design** | `~/.claude/skills/diagram-design/`（`~/.agents/skills/` 有副本） | 独立 HTML + inline SVG；可导出 **SVG / PNG**（含 `slide-16x9`） | 一张图 1–2 小时 | **辅。** 本包已有 `layers-axes.mmd`。适合当 hero 定格，再交给花叔动起来。自己不会动。 |
| **gsap-core + gsap-timeline** | `~/.claude/skills/gsap-core/`、`gsap-timeline/` | GSAP 代码（tween / timeline / seek）。**不是成片。** 花叔新动画默认用这套配方 | 嵌进花叔项目，不另起炉灶 | **辅。** LIFO 反序、L-Leave 变灰、¬relied 后卸，必须用 timeline + seek，不能靠 CSS 切页。`gsap-plugins` 的 Flip / MorphSVG 可选用。 |
| **remotion-best-practices** | `~/.claude/skills/remotion/` | 空仓可 `create-video`；React 按帧插值 → **MP4**。本 skill 是规范，不是现成片厂 | 从零 2–4 天 | 帧确定，适合两轴。但本仓没有 Remotion 工程，比花叔贵，且缺解说 / SFX 管线。 |
| **higgsfield-video-explainer** | `~/.claude/skills/higgsfield-video-explainer/`（`~/.agents/skills/` 有副本） | 10 秒一块：音色 + Gemini Omni 镜头 + 服务端拼接 → **解说 MP4**。60–90s = 6–9 块。需 `higgsfield` 登录与额度 | 选风格后半天 + 额度 | **不适合当主路径。** 块粒度粗，生成镜头握不住 fiber / accumulator / ¬relied。容易长成「插件在进化」的假画面。 |
| **higgsfield-generate** + **awesome-seedance-2-prompts** / **sd25-pe** | `~/.claude/skills/higgsfield-generate/`、`awesome-seedance-2-prompts/`、`sd25-pe/` | Seedance 等 **4–15s 短片**；后两个只出 **prompt**，不调 API | 一镜几分钟 + 额度 | 只配当气氛垫镜。不要用生成视频画定理。`sd25-pe` 明确不自己生成。 |
| **vidu-skills** | `~/.claude/skills/vidu-skills/` | Vidu CLI：文生视频 / 首尾帧 / TTS / compose → **MP4**。需 `VIDU_TOKEN` | 同生成短片 | 同 Seedance：短镜头可以，两轴状态机不行。 |
| **chatcut** / **cut-draft** / **video-editing-director** | `~/.claude/skills/chatcut/`、`cut-draft/`、`video-editing-director/` | 对**已有素材**剪：ChatCut 云成片、剪映草稿、剪辑方向 / 粗剪 brief | 有成片之后 | **下游。** 现在没有实拍，谈剪辑是空转。 |

`gsap-scrolltrigger` / `gsap-react` 存在，但 60–90s 讲解片用时间轴时钟，不用滚屏，也不必先上 React。

## 推荐组合（这篇只用这一套）

**主：`huashu-design`。辅：`diagram-design` + `gsap-timeline`（实现时再读 `gsap-core`）。**

理由：

1. 内容是**状态机**，不是风景。A 装上 → inverse 入栈 → B 依赖 → A 先 L-Leave → ¬relied → L-Unload。只有可 seek 的 HTML/GSAP 能让同一组卡片改状态，生成视频会把「停供」画成「插件自己长出新能力」。
2. 花叔 ≥1 分钟带解说 = 先写解说稿，再按实测 timeline 驱动画面。thread 1–6 条已经是 60–90s 口播骨架。
3. `article.html` 已有纸色 / 橙 accent / IBM Plex + 宋。方向板应继承这套，不要另起紫渐变科技风。
4. `diagram-design` 只负责把现有 mermaid 收成可暂停当封面的定格；运动交给花叔，不要平行再做一套 Schematic 站。
5. 若只要线下分享、不要成片：降级为 **guizang-ppt 瑞士风** 或 **html-ppt** `academic-paper` / `engineering-whiteprint`，录屏即可。那是讲稿，不是本推荐的主路径。

不要用的主路径：`higgsfield-video-explainer`（10s 切块 = 带配音的 PPT，且握不住 ¬relied）、Seedance/Vidu 当主画面、Remotion 从零（本仓无工程）、抖音爆款脚本（调性相反）。

## 三个视觉方向（60–90s）

花叔：任何新视觉先出三个差异化方向，用户选定前停。下面是方向说明，**不是方向板截图，更不是成片**。下一步若开工，每方向只渲 1–2 张 hero 静帧 HTML，等你选。

共同约束（三版都遵守）：

- 片长 60–90s，16:9。hero 从第一帧到最后一帧都在：插件卡片 A / B，或两根轴本身。
- 口播跟 thread 1–6 + 10：难的是卸掉还要对 → 四词 → 贯穿例子 → 时间轴 LIFO → 空间轴停供/真拆 → 定理挡坏事，不是另一套理论。
- 禁止：无限进化、价值互联网、dsh 已验证、热改 agent-loop、区块链、紫霓虹、emoji 图标。
- 色板默认继承 `article.html`。论文案例字幕写 Koishi，dsh 若出现必须标「不是论文案例」。

### 方向 A · 白板两轴

气质：纸上演算。参照：3Blue1Brown 式信息运动，不是手写抖动滤镜。

画面：暖纸底。左「时间轴：记下怎么拆」，右「空间轴：有人用就不能真拆」。A 的 effect 变成叠在轴上的 inverse 卡片，卸时从上往下弹开（后记先拆）。B 的箭头钉在 A 上时，A 只能变灰（L-Leave），箭头消失后才拆（¬relied → L-Unload）。

适合：X / Newsletter 读者，已经读过文章页。最不容易夸大。

### 方向 B · 产品 UI 装卸

气质：工具演示。参照：Linear / Stripe 产品片；花叔 `ui-demo-animation` + `cursor.jsx`。

画面：简化的插件列表（不要真 dsh chrome，避免被认成「产品已这样热替换」）。光标卸 A：A 行变「已停供」，B 仍显示「发消息 ← A」；B 卸完或改绑 A' 后，A 行才消失。换 A' 时 B 离开再重装，字幕写「对着谁跑，不是服务在不在」。

适合：工程师。风险：UI 太像产品会诱使「dsh 已验证」。必须在画面里写 opt-in / 默认关掉热替换。

### 方向 C · 定理当护栏

气质：克制、权威。参照：编辑式信息图，不是发布会。

画面：两轴是路。Theorem 16 / 63 / 66 / 73 是路侧护栏，只在对应坏事被挡住时亮一下：反序拆对上原状态、没人提供不启动、无环才能卸完、静默态对得上配置。Independence 画成**虚线前提**，不是定理送的礼物。片尾一句：保证的是状态，不是已发出的消息。

适合：读过定理表的人。风险：数字墙。护栏最多亮四条，不要念证明。

## 60–90s 节拍（选定方向后再写分镜卡）

| 秒 | 口播（跟已有稿，不新编） | 画面必须看见 |
| --- | --- | --- |
| 0–10 | 难的不是装上，是卸掉、换成新的，系统还要对 | 钩子 + 两轴同时在 |
| 10–25 | component / fiber / effect+inverse / coeffect；A 发消息，B 依赖 | 四词各出现一次；A、B 入场 |
| 25–45 | 装上时记下怎么拆；accumulator 后记先拆；写错了拆就错 | inverse 入栈，卸时反序 |
| 45–70 | 先停供，¬relied 再真拆；换供给者 B 仍离开再重装 | L-Leave 变灰 ≠ L-Unload 消失 |
| 70–90 | 定理挡坏事；不是自进化；案例是 Koishi | 护栏或限度句；不要 Theorem 73 证明热改安全 |

## 已选定 AB（2026-08-14）

用户原话：A 作主讲 + B 作约 10s 补镜。C 未选。

静帧在 [video-boards/](video-boards/README.md)（1920×1080 HTML + PNG）。Gate：[video-boards/direction-approved.md](video-boards/direction-approved.md)。轻量分镜卡：[video-boards/storyboard.md](video-boards/storyboard.md)。

| 帧 | 路径 | 看见什么 |
| --- | --- | --- |
| A1 | `video-boards/stills/a1-two-axes.png` | 两根轴：左 inverse 叠层，右 A 供给 / B 依赖 |
| A2 | `video-boards/stills/a2-lifo-pop.png` | 栈顶 inverse 弹出（后记先拆） |
| A3 | `video-boards/stills/a3-lleave.png` | A 灰仍在（L-Leave），B 仍指 A |
| B1 | `video-boards/stills/b1-plugin-list.png` | 示意列表；橙条「不是 dsh 已验证 / 示意」 |
| B2 | `video-boards/stills/b2-unload-a.png` | 卸 A = 停供占位，不是行消失 |

花叔：≥20s 要 `导演稿.md`（已写）。≥45s 渲染前要 `direction-approved.md`（已有）。用户已说「开渲 / 写解说稿」。

## 成片路径（2026-08-14）

| 产物 | 路径 |
| --- | --- |
| 导演稿 | [video-boards/导演稿.md](video-boards/导演稿.md) |
| 解说稿 | [video-boards/script.md](video-boards/script.md) |
| 预览 HTML | [video-boards/ab-explainer.html](video-boards/ab-explainer.html)（浏览器打开，点 ▶ Play） |
| 时间轴 | [video-boards/_narration/timeline.json](video-boards/_narration/timeline.json) |
| 占位人声 | `video-boards/_narration/voiceover.mp3`（本机 `say -v Tingting`；无豆包 key） |
| 成片 MP4 | `video-boards/ab-explainer-narrated.mp4`（1920×1080 · 60fps 帧复制 · H.264 + AAC · 17MB） |
| 时长 | **97.4s**（A hook→limits ≈ 87.6s，B ui-demo ≈ 8.5s，尾 hold 1.2s） |

hero：inverse 三卡 + 插件 A/B 贯穿；A2 顶卡 LIFO 弹出；A3 A 变灰仍在、B 仍指 A；B 橙条「不是 dsh 已验证 / 示意」不撤。BGM `educational` 0.3s 入 / 1.5s 出。未用 Seedance。

## 明确不做

- 不把「插件可装可卸」画成自演化。
- 不 commit。
- 换真人/豆包配音：改 `script.md` 后重跑 `narrate-pipeline.mjs` 或 `generate-local-vo.mjs`，再 `node encode-film.mjs`。
