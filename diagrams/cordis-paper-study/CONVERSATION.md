# 对话归档：Cordis 论文多模型框架讨论

日期：2026-08-13 起读论文，2026-08-14 做宣传与成片，2026-08-15 落盘本归档。工作区：`/Users/zihan/Projects/deepseek-harness`。本文件是**本轮对话的可读档案**，不是产品 `docs/`，也不是论文附件。

权威文本：Shi, Zhang, Cui，《A Programming Paradigm for Spatiotemporal Composability》，2026-08-13 草稿，88 页。PDF / `pdftotext` 全文在 `/tmp/cordis-research/paper.pdf` 与 `paper.txt`（4478 行）。GitHub README 只作次要摘要。

三层必须分开：**论文形式模型 ≠ Cordis 元框架 ≠ DeepSeek Harness（dsh）**。PDF 零处 `DeepSeek Harness` / `capability seam` / `session log` / `waterfall`。作者单位含 DeepSeek-AI 不是正文主张。唯一点名生产案例是 **Koishi**（生产跑 Cordis v3，正文写 v4）。§1.2.2 / §8 情态是将来时（*A future harness may…* / *future validation*）。

分数是三家 LLM 精读后的**读后分**，不是期刊分、不是会议审稿。编排者不发明折中分。索引见 [reviews/INDEX.md](reviews/INDEX.md)。

---

## 1. 时间线：问了什么、做成了什么

| 阶段 | 用户要什么 | 当时做成了什么 | 结论（一句话） |
| --- | --- | --- | --- |
| 1. 初读 | 读 Cordis 论文、画框架图 | 先扫了约 15%（摘要 / §1 / 部分图），画出仓根 `diagrams/*.mmd` 与画布 | 不够。摘要会诱使把 dsh 读成已验证案例。 |
| 2. 全文精读 | 逐页读完，出中文材料 | [translation.zh.md](translation.zh.md)、[analysis.zh.md](analysis.zh.md)、[wait-what.md](wait-what.md)、[wait-what.zh.md](wait-what.zh.md)、[plain.zh.md](plain.zh.md)、六张 `0*.mmd` | 论文问的是进程内装/卸/替换还要对。两轴：时间 = inverse + LIFO；空间 = L-Leave / ¬relied / L-Unload。 |
| 3. 三家评论文 | 独立精读 + 交叉，打分 | [reviews/discussion.md](reviews/discussion.md) 与六份独立/交叉稿 | 交叉后三家都是 **7/10**。Koishi 5。强草稿，不是无条件基础定理。 |
| 4. dsh vs 论文 | 对照 `vendor/` + `packages/` | [reviews/dsh-vs-paper-discussion.md](reviews/dsh-vs-paper-discussion.md) | 实现 **8**，符合度约 **6**（Sol **5.5**）。真用了 effect/fiber；不是 §1.2.2 案例。 |
| 5. Pi / DSH → YunChou | 纠四张海报，给企业接法 | [pi-dsh-yunchou.zh.md](pi-dsh-yunchou.zh.md) + [reviews/pi-dsh-yunchou-discussion.md](reviews/pi-dsh-yunchou-discussion.md) | 正确性 **8**，可行性 **6**。不要叫 Pi 薄核；写口是车商 write-draft，不是 hop1 ActionDraft；dsh 只做 sidecar。 |
| 6. X 宣传包 | 对外能发、且诚实 | [x-promo/](x-promo/)；DeepSeek 审核 [reviews/x-promo-deepseek.md](reviews/x-promo-deepseek.md) | 诚实度 8、可读性 7。三刀：读后分口吻、Koishi 补 v3、Theorem 73 补前提。 |
| 7. 讲解视频 | 先选方向再成片，再换口播 | AB 方向 + 三轮 VO（Tingting → edge-tts → Vidu Gentleman v3） | 画面骨架未改。成片 MP4 留在本机，不进本 PR。 |
| 8. 本归档 | 详细总结，并保存到本地与 GitHub | 本文件 + [reviews/INDEX.md](reviews/INDEX.md) + 专用分支 PR | 学习笔记进仓，二进制成片不进仓。 |

---

## 2. 阶段 1–2：论文怎么读、读出了什么

### 2.1 初读不够

第一次只覆盖了大约 15%：摘要把 plugin systems 与 self-evolving agent harnesses 并列，§1.2.2 看起来像「已经在做 harness」。仓根先落下几张总览图（[../boot-composition.mmd](../boot-composition.mmd)、[../capability-seams.mmd](../capability-seams.mmd)、[../cordis-spatiotemporal.mmd](../cordis-spatiotemporal.mmd)、[../runtime-spine.mmd](../runtime-spine.mmd)、[../turn-step-flow.mmd](../turn-step-flow.mmd)）。那些图有的把 loader 画进 dsh，有的把论文轴和产品层焊在一起。

用户要求全文精读之后，权威改成 PDF / `paper.txt`。学习包纪律变成：论文形式模型、Cordis 实现、dsh 产品三层不混。

### 2.2 全文之后的人话结论

框架要解决的一件事：运行时把插件装上、卸下、热替换，共享环境还要对。贯穿例子是插件 A 提供「发消息」、插件 B 依赖它，然后卸 A 或换成 A'。

四个词后面一直用英文：

- **component**：插件定义 `(d, p, e)`——需要什么、提供什么、装上跑哪段。
- **fiber**：这次装上的活实例。
- **effect + inverse**：对环境的修改必须交回怎么拆。运行时叠成 accumulator，后记先拆（LIFO）。
- **coeffect**：只声明依赖。运行时算 **target**（该对着谁跑），不是「服务在不在」。

启动条件是 **target ≠ ⊥**，不是「target 非空」。空 specification 得到空映射，空映射不是 ⊥，L-Begin 仍开火。这是学习包后来最清楚的一处陈述错误（wait-what 曾写成 “not empty”）。

空间轴的硬核不是「effect 带 inverse」（那是 RAII / `useEffect` / saga 的亲戚），而是 **L-Leave / ¬relied / committed view**：有人还把服务解析到你，只停供，不真拆。Theorem 63/66 是交叉后三家相对 OSGi 的主推进。

Theorem 73 不是免费定理：要 pairwise independence、provision 全、无失败 fiber、依赖无环。保证的是静默后的**状态**，不是已经发出去的消息（§6.1 emission）。摘要 “completely revert” 必须读成 ≃ / ≈ 上的观察恢复，且只覆盖边界内的 acquisition。

Koishi = v3 观察性存在证明，不能为 v4 演算背书。§1.2.2 / §8 不是已完成 harness 案例。

### 2.3 阅读包怎么用

建议顺序写在 [README.md](README.md)。最短中文入口是 [plain.zh.md](plain.zh.md)；术语和十条规则看 [wait-what.zh.md](wait-what.zh.md)（英语原稿 [wait-what.md](wait-what.md)）；问题/论题/贡献与「论文未声称的东西」看 [analysis.zh.md](analysis.zh.md)；逐节翻译看 [translation.zh.md](translation.zh.md)（定理全译，证明忠实压缩）。

交叉后学习包还有一份应改清单（[reviews/discussion.md](reviews/discussion.md) §4）：`target ≠ ⊥`、补 Theorem 15、Theorem 73 补 independence、拆开「范式 / 性质」两个名字、inertia 拆三级、父子不对称、`≈` 与 `≃` 分开、Algorithm 1 的 `∘` 按作者定义是 FIFO 而演算主张 LIFO。图侧：`05-implementation-map.mmd` 的 `use → loader` 要反向；`04-spatial-coeffects.mmd` 不要把 `notify_d` 画成生命周期源。**本归档没有回头改那些入口**——改口记录在评审里，原文仍是讨论当时的快照。

---

## 3. 阶段 3：三家评论文 → 7/10

模型：Claude Fable 5、GPT 5.6 Sol、Kimi K3。先独立、再交叉。对象只是论文 + 学习包，**未读 Cordis TypeScript 源码**（那是下一轮）。

| 维度 | 交叉后（三家对齐） |
| --- | --- |
| 总体 | **7** |
| 形式化 | **7** |
| Koishi | **5** |
| 动机诚实 | **7**（Kimi 独立 8→7；Fable 交叉才单列） |

一句话口径：强草稿 / 中上会议投稿的系统×PL 混合稿。可依赖的是单侧见证 + LIFO accumulator、L-Leave / ¬relied / committed view（63/66）、以及在独立性与 totality 下把静默态看成最终配置（73）。

已对齐的要点（详见 [reviews/discussion.md](reviews/discussion.md) §2）：

- dsh 不是论文案例。§1.2.2 / §8 是将来时。
- 摘要开篇会诱使误读；正文情态仍挡得住「已验证」。
- 演算无 realm，实现有 realm。Algorithm 7 / HMR 不在 Theorem 73 许可内。
- `Γ_∞ ≔ μΓ. Γ × (Γ→Γ) × Σ` 是口号型递归，无域论解。
- 「编程范式」偏满。交付是带跟踪的 context 对象加生命周期 SOS。
- 生命周期驱动量是 **target / provider 身份**，不是 `notify_d`。换 provider 时 `notify_d` 可为 neutral，L-Leave 仍发生。
- Algorithm 1 纸面 `∘` 按作者自己的定义是 FIFO，演算主张 LIFO。意图显然是 LIFO；伪代码不能当证明对象。运行时是不是真 FIFO，当时未读源码，留给下一轮。
- `fiber.dispose` 并发是真缝。论文写 *initiates a fiber’s effects concurrently*，演算 L-Unload 的 `Ψ` 是单个 `g`。

仍未决（不要把倾向写成已解决）：FIFO 笔误 vs 运行时；`notify_d` 降级降多少；inertia 权威句；wait-what 对 73 的「当作从未卸载」是否过满；`01-layers.mmd` 的 `paperLayer -.-> dshLayer` 留不留；「程序持有一个 context」严重级别；范式命名焊死算不算错误。

独立稿：[reviews/fable5.md](reviews/fable5.md)、[reviews/gpt56-sol.md](reviews/gpt56-sol.md)、[reviews/kimi-k3.md](reviews/kimi-k3.md)。交叉稿：[reviews/cross-fable5.md](reviews/cross-fable5.md)、[reviews/cross-gpt56-sol.md](reviews/cross-gpt56-sol.md)、[reviews/cross-kimi-k3.md](reviews/cross-kimi-k3.md)。

---

## 4. 阶段 4：dsh vs 论文 → 实现 8，符合度约 6

这一轮才读 `vendor/` 与 `packages/`。两套分数必须拆开。

| 维度 | Fable | Sol | Kimi |
| --- | --- | --- | --- |
| 实现质量（交叉后） | **8** | **8** | **8** |
| 论文符合度（交叉后） | **6** | **5.5** | **6** |

切片同向：loop 也是插件（8）；independence / inverse / 顺序 ∘ / 失败不重试仍是作者义务（4）；自演化是 opt-in 原型（3）。Sol 在 vendor 两刀上更紧（核心与 loader/HMR 都到 6.5）。

### 4.1 真用了，不是贴标签

Table 2 主干在 vendor 里，dsh 真用：`ctx.effect`、`inject`、`provide`、preset `isolate`。注册纪律写在 `AGENTS.md`。单次 `ctx.effect` 内部是 LIFO（`disposables.splice(0).reverse()` 后串行 await），对齐 Theorem 16。Algorithm 1 字面 FIFO 是**论文内部裂缝**，不是 dsh 私自改的。

### 4.2 更硬的缺口是 wait 位置，不是并发本身

`Fiber._unload` 是 `Promise.all`（`fiber.ts` 约 675–686）。并发是**上游 Cordis v4** 就有的；本地修改 #6 没有改回顺序 ∘。论文 §5.1.3 已写并发 dispose。交叉后三家同意：不要把账记成「dsh 背叛 Theorem 16」。

真正打到论文自己写下的约束的是：Algorithm 5 Line 25 要求 wait 在整段 recovery **之前**。实现把 `fiber.await()` 放进 `ctx.provide` 的 inverse（`reflect.ts` 约 297–303），非 provide sibling 与这段 wait 一起被 `_unload` 的 `Promise.all` 拉起。这才是 L-Unload 被打破的方式。Sol 因此把符合度 6→5.5；Fable / Kimi 把同一缺口记进清单，整数仍留 6。

### 4.3 不是 §1.2.2 案例

- `cordis_define` 只记账、不 `apply`。
- `cordis_run` 挂在编程创建的 `cordis-dynamic` group；失败则 `await fiber.dispose()`，不留 FAILED 纤维。
- `node:vm` 自承 *is not containment*。
- 不能替换 `agent-loop` / Loader 脊柱。
- `dsh-tool-cordis` **不在**随产品发布的 bundle 树里（*Not in any shipped tree (a deliberate opt-in)*）。默认 base / web / headless / standard 进程里模型看不见这五个工具；**opt-in 的 `cordis` preset 会装**；装了也不是 §1.2.2。

### 4.4 HMR 要切三层

`dsh-base` 插入 `@deepseek-ai/cordis-plugin-hmr` 且 `root: ['.']`。web-app / headless 把同一行 `disabled: true`。CLI 在 `ctx.get('hmr') === undefined` 时补 `root: []` 的 **watch-only** 实例，盯用户 patch，不监视模块根。精确说法：引擎在；模块热替换不是 web/headless 默认故事。

演算无 realm，产品 preset 强制 `isolate:`。Theorem 59–73 不能直接读到带 realm 的产品树。`intercept` 的 get 型没对上 Definition 31；isolate 才是产品空间轴的活证据。session log / waterfall / capability seam 是产品词，不要用论文定理给它们背书。

独立稿：[reviews/dsh-vs-paper-fable5.md](reviews/dsh-vs-paper-fable5.md)、[reviews/dsh-vs-paper-gpt56-sol.md](reviews/dsh-vs-paper-gpt56-sol.md)、[reviews/dsh-vs-paper-kimi-k3.md](reviews/dsh-vs-paper-kimi-k3.md)。交叉稿：[reviews/cross-dsh-vs-paper-fable5.md](reviews/cross-dsh-vs-paper-fable5.md)、[reviews/cross-dsh-vs-paper-gpt56-sol.md](reviews/cross-dsh-vs-paper-gpt56-sol.md)、[reviews/cross-dsh-vs-paper-kimi-k3.md](reviews/cross-dsh-vs-paper-kimi-k3.md)。

---

## 5. 阶段 5：Pi + DSH 海报 vs YunChou → 正确性 8，可行性 6

对象：四张 Pi vs DSH 营销海报，对照 Pi / dsh / YunChou 源码后给车商 ERP 的接法。提案正文：[pi-dsh-yunchou.zh.md](pi-dsh-yunchou.zh.md)。禁止双 harness 同进程。禁止 `@deepseek-ai/dsh-*` npm 进 `erp-service`。

| 维度 | 交叉后 |
| --- | --- |
| 提案正确性 | **8**（三家未改口） |
| 对企业可行性 | **6**（Sol 独立 7→6，与另外两家对齐） |

### 5.1 海报

1. **控制权。** 开发者 / 运维在 boot 换 `agent-loop` 行是真能力；模型在活会话换脊柱是假。对企业，连 boot 替换经营 loop 也不该进 `erp-service`。
2. **进化路径。** 两边都夸大。Pi 不是「必须重启」（`/reload`、`pi.registerTool()`、`reload_runtime` 都在）；DSH 默认产品不是运行时自写插件。Pi 比海报热、比企业盾薄：没有内建权限内核，`/reload` 无签名。
3. **前景。** 整张作废。DSH 不是区块链 / 价值互联网，没有区块、共识、代币。
4. **哲学。** 方向对，脊柱被画没了。底部「减法核心 + 加法生态」可留；加法不是 Cordis fiber 进 `erp-service`。海报 4 的 Pi 列写「终身学习」，与海报 2「悲伤静态」自相矛盾。

### 5.2 不要叫 Pi 薄核

提案标题「企业运行平面（Pi 式薄核）」会抢身份。YunChou ADR：治理接缝自己 build（`RuntimeAdapter`）；agent loop **拿 SDK**、藏在 adapter 后面。Plan 030 仍 `NOT_STARTED · BLOCKED_ON_GATE`。现网大脑是 `ai_proxy.py` 强制 `AGENT_ID = "erp-assistant"`，payload `openclaw:erp-assistant`。学 Pi 的 fail-closed **姿态**；不要学 Pi 的产品身份（`/model`、`/login`、`~/.pi`、任意 Extension、`registerTool`）。

### 5.3 写口是车商 write-draft，不是 hop1 ActionDraft

hop1 `ActionDraft` / `EffectLedger` 在 `experiments/hop1-ontology-runtime/`，目录第一句：*EXPERIMENTAL CODE — not a production surface*。`erp-service` 生产代码里没有 `EffectLedger` 类。车商生产写路径是 `prepare_car_dealer_write_draft` → `POST /car-dealer/write-draft` → `/write-confirm`。AI 员工挂的是 `SuggestedAction`。提案 §2 表头「现网 / 已裁事实」混称。

### 5.4 dsh 只做 sidecar

dsh 只做可选内部 coding sidecar：改本仓、写技能草稿、跑检查。禁止当 ERP brain。真实攻击路径不是 npm 进 SoR，而是创始人用 sidecar 写出未签名 skill，被 `/reload` 或 OpenClaw workspace 同步进生产。`@deepseek-ai/dsh-llm-pi-ai` 是 **pi-ai 多厂适配器**，不是把 coding-agent 焊进 ERP。

OpenClaw 模板洞（`profile: "full"`、`exec.security: "full"`、`ask: "off"`、deny 不含 `group:runtime` / `group:web`）比「将来有人把 dsh npm 进 erp-service」更近。交叉后：先核 / 修模板，再谈受控进化。本轮无实机核线上渲染后的 `openclaw.json`。

独立稿：[reviews/pi-dsh-yunchou-fable5.md](reviews/pi-dsh-yunchou-fable5.md)、[reviews/pi-dsh-yunchou-gpt56-sol.md](reviews/pi-dsh-yunchou-gpt56-sol.md)、[reviews/pi-dsh-yunchou-kimi-k3.md](reviews/pi-dsh-yunchou-kimi-k3.md)。交叉稿：[reviews/cross-pi-dsh-yunchou-fable5.md](reviews/cross-pi-dsh-yunchou-fable5.md)、[reviews/cross-pi-dsh-yunchou-gpt56-sol.md](reviews/cross-pi-dsh-yunchou-gpt56-sol.md)、[reviews/cross-pi-dsh-yunchou-kimi-k3.md](reviews/cross-pi-dsh-yunchou-kimi-k3.md)。

---

## 6. 阶段 6：X 宣传包 + DeepSeek 审核

对外对象是「把运行时组合说清楚」，以及企业该借的思想（一条治理 loop + 受控进化）。不是给 dsh 做软文，也不卖无监督自进化或区块链。

### 6.1 落盘文件

| 文件 | 用途 |
| --- | --- |
| [x-promo/README.md](x-promo/README.md) | 发法、口径、和上级笔记的关系 |
| [x-promo/thread.zh.md](x-promo/thread.zh.md) | 12 条 X thread，复制即发 |
| [x-promo/article.zh.md](x-promo/article.zh.md) | 双层技术文：上半人话，下半限度 |
| [x-promo/article.html](x-promo/article.html) | 同一篇文章的单页排版（审核时曾未齐，后来补上） |
| [x-promo/layers-axes.mmd](x-promo/layers-axes.mmd) | 小图：两轴 + 三层；Cordis→Koishi 已改虚线 |

不要发：`dsh web`、车商 workspace、Plan 030、OpenClaw 模板细节。

### 6.2 DeepSeek 审核切了什么

[reviews/x-promo-deepseek.md](reviews/x-promo-deepseek.md)：诚实度 **8/10**，可读性 **7/10**。最利的三刀（已部分落地进 thread / README）：

1. 「交叉评审钉在 7/10」改成「三家独立精读的读后分」。
2. Thread 8 补「生产跑 v3，观察性采用」，或删 4000+。
3. Theorem 73 补独立性 / 无失败 / 供给齐全，才说静默态对得上最终配置。

必须继续守住的禁令：无监督 codegen 热加载；区块链 / 价值互联网；「dsh 已验证 §1.2.2」；用 Theorem 73 证明热改安全；把 session log 当账本；把内部 exec 洞写成攻击帖。

---

## 7. 阶段 7：讲解视频（AB + 三轮口播）

先盘本机哪些 skill 真能做讲解片，见 [x-promo/video-skills.zh.md](x-promo/video-skills.zh.md)。主路径是 `huashu-design`（HTML/GSAP 状态机），不用 Seedance / Higgsfield 当主画面。三个文字方向：A 白板两轴、B 产品 UI 装卸、C 定理护栏。

用户选定 **AB**：A 主讲 + B 约 10s 补镜。未选 C（护栏句可在 A 收束口播里带一句）。选定记录：[x-promo/video-boards/direction-approved.md](x-promo/video-boards/direction-approved.md)。B 窗顶条必须写「不是 dsh 已验证 / 示意」。案例署名 Koishi，不是 dsh。产品事实核过：[x-promo/video-boards/product-facts.md](x-promo/video-boards/product-facts.md)。色板从 `article.html` 抽出：[x-promo/video-boards/brand-spec.md](x-promo/video-boards/brand-spec.md)。

### 7.1 静帧与分镜

方向板说明：[x-promo/video-boards/README.md](x-promo/video-boards/README.md)。分镜卡：[x-promo/video-boards/storyboard.md](x-promo/video-boards/storyboard.md)。

| 镜 | HTML | PNG |
| --- | --- | --- |
| A1 两轴立住 | [a1-two-axes.html](x-promo/video-boards/a1-two-axes.html) | [stills/a1-two-axes.png](x-promo/video-boards/stills/a1-two-axes.png) |
| A2 后记先拆 | [a2-lifo-pop.html](x-promo/video-boards/a2-lifo-pop.html) | [stills/a2-lifo-pop.png](x-promo/video-boards/stills/a2-lifo-pop.png) |
| A3 先停供 | [a3-lleave.html](x-promo/video-boards/a3-lleave.html) | [stills/a3-lleave.png](x-promo/video-boards/stills/a3-lleave.png) |
| B1 示意列表 | [b1-plugin-list.html](x-promo/video-boards/b1-plugin-list.html) | [stills/b1-plugin-list.png](x-promo/video-boards/stills/b1-plugin-list.png) |
| B2 卸 A 停供 | [b2-unload-a.html](x-promo/video-boards/b2-unload-a.html) | [stills/b2-unload-a.png](x-promo/video-boards/stills/b2-unload-a.png) |

成片预览页：[x-promo/video-boards/ab-explainer.html](x-promo/video-boards/ab-explainer.html)。灰盒页：[x-promo/video-boards/thumbs-missing.html](x-promo/video-boards/thumbs-missing.html)。导演稿：[x-promo/video-boards/导演稿.md](x-promo/video-boards/导演稿.md)。解说稿：[x-promo/video-boards/script.md](x-promo/video-boards/script.md)。样式：[x-promo/video-boards/board.css](x-promo/video-boards/board.css)、[film-extra.css](x-promo/video-boards/film-extra.css)、[film-app.jsx](x-promo/video-boards/film-app.jsx)。编码脚本：[build-film.mjs](x-promo/video-boards/build-film.mjs)、[encode-film.mjs](x-promo/video-boards/encode-film.mjs)、[encode-record.mjs](x-promo/video-boards/encode-record.mjs)。SFX 表：[sfx-cues.tsv](x-promo/video-boards/sfx-cues.tsv)。Koishi logo：[assets/koishi-logo.png](x-promo/video-boards/assets/koishi-logo.png)（只作案例署名）。

成片过程静帧（preview / seek）也在 [x-promo/video-boards/stills/](x-promo/video-boards/stills/)：`preview-f-*.png`、`seek-f-*.png`。

### 7.2 口播三轮

1. **Tingting + atempo。** 本机 `say -v Tingting`，再 `atempo=1.22` 压进约 97s。系统朗读再加速，句末落不下去。成片曾是 `ab-explainer-narrated.mp4`（后被 Edge 版覆盖同名）。无声中间片：`ab-explainer-25fps.mp4`、`ab-explainer-60fps.mp4`。脚本退路：[generate-local-vo.mjs](x-promo/video-boards/generate-local-vo.mjs)。说明：[x-promo/video-boards/voice-upgrade.md](x-promo/video-boards/voice-upgrade.md)。
2. **edge-tts Xiaoxiao。** 本机无豆包 / Azure / ElevenLabs key。改走 `edge-tts` 7.2.8、`zh-CN-XiaoxiaoNeural`、语速 `-10%`、不 atempo。新时长约 144.8s。脚本：[generate-edge-vo.py](x-promo/video-boards/generate-edge-vo.py)。听感仍是助理/播音腔。
3. **Vidu Gentleman v3。** 从本机开源项目抄管线（花叔 scene+cue、云筹短句气口、OpenMontage 试听门、shotcraft 的 BGM 让路）。实际发声：Vidu `Chinese (Mandarin)_Gentleman`，`--speed 0.95`。成片 **`ab-explainer-v3.mp4`**，口播约 142.8s。脚本：[generate-vidu-vo.py](x-promo/video-boards/generate-vidu-vo.py)。说明：[x-promo/video-boards/voice-from-oss.md](x-promo/video-boards/voice-from-oss.md)。时间轴：[x-promo/video-boards/_narration/timeline.json](x-promo/video-boards/_narration/timeline.json)。

鉴权：实际用的是本机 `VIDU_TOKEN`。**不要把 token、`.env`、key 写进本目录或 commit。** 豆包变量本机仍空。

### 7.3 成片留在本机，不进本 PR

四份 MP4 各约 21–25MB，整目录含音视频约 120MB，会撑大产品仓。本 PR **不提交** 下列二进制；本地路径如下（均相对本目录）：

| 本地路径 | 大约体积 | 是什么 |
| --- | --- | --- |
| `x-promo/video-boards/ab-explainer-v3.mp4` | 25MB | 当前成片（Vidu Gentleman） |
| `x-promo/video-boards/ab-explainer-narrated.mp4` | 24MB | Edge Xiaoxiao 版 |
| `x-promo/video-boards/ab-explainer-25fps.mp4` | 21MB | 无声 25fps 录屏 |
| `x-promo/video-boards/ab-explainer-60fps.mp4` | 21MB | 无声 60fps 帧复制 |
| `x-promo/video-boards/_narration/voiceover.mp3` | （口播混音） | 当前 VO |
| `x-promo/video-boards/_narration/audio/*.mp3` | 分段干声 | hook / four-words / lifo / lleave / limits / ui-demo / example |
| `x-promo/video-boards/_narration/chunks/*.mp3` | 间隙 | hold-tail / scene-gap |
| `x-promo/video-boards/_narration/vidu-raw/**/*.mp3` | Vidu 原始段 | 与 `*.txt` / `*_subtitle.json` 成对 |
| `x-promo/video-boards/_narration-sample/` | 试听样例 | 含 mp3 + subtitle |
| `x-promo/video-boards/.record-tmp/*.webm` | 录屏临时 | 不要提交 |

文本侧仍提交：`_narration/timeline.json`、`timeline.inline.js`、`vidu-raw/*.txt`、各段 `*_subtitle.json`、`_narration-sample/prompt.txt` 与 subtitle JSON。`.gitignore` 挡住 mp4 / mp3 / webm。

---

## 8. 本目录完整文件图

### 8.1 入口与人话

| 文件 | 用途 |
| --- | --- |
| [README.md](README.md) | 学习包怎么读；指向本归档 |
| [CONVERSATION.md](CONVERSATION.md) | 本文件：对话时间线与结论 |
| [plain.zh.md](plain.zh.md) | 最浅中文入口 |
| [wait-what.md](wait-what.md) | STE100 英语入口 |
| [wait-what.zh.md](wait-what.zh.md) | 同一结构的中文重讲 |
| [analysis.zh.md](analysis.zh.md) | 中文分析：问题/论题/贡献、两轴、形式 vs 实现 |
| [translation.zh.md](translation.zh.md) | 逐节中文翻译 |
| [pi-dsh-yunchou.zh.md](pi-dsh-yunchou.zh.md) | 海报纠错与两平面接法 |

### 8.2 框架图

| 文件 | 视图 |
| --- | --- |
| [01-layers.mmd](01-layers.mmd) | 论文层 / Cordis / dsh，三层不混 |
| [02-component-fiber.mmd](02-component-fiber.mmd) | component `(d,p,e)` 与 fiber 生命周期 |
| [03-temporal-effects.mmd](03-temporal-effects.mmd) | 时间轴：effect 安装与撤销 |
| [04-spatial-coeffects.mmd](04-spatial-coeffects.mmd) | 空间轴：coeffect / 依赖 / isolation |
| [05-implementation-map.mmd](05-implementation-map.mmd) | §5 实现映射 |
| [06-koishi-vs-harness.mmd](06-koishi-vs-harness.mmd) | Koishi 案例 vs §1.2.2 / §8 |
| [../cordis-spatiotemporal.mmd](../cordis-spatiotemporal.mmd) | 两轴总览（仓根；已去掉错误的 `loader → dsh` 实线） |

画布（对话旁，不在本目录）：`/Users/zihan/.cursor/projects/Users-zihan-Projects-deepseek-harness/canvases/cordis-paper-framework.canvas.tsx`。

仓根另有初读总览，**不在本学习包提交集里**：[../boot-composition.mmd](../boot-composition.mmd)、[../capability-seams.mmd](../capability-seams.mmd)、[../runtime-spine.mmd](../runtime-spine.mmd)、[../turn-step-flow.mmd](../turn-step-flow.mmd)。

### 8.3 评审

见 [reviews/INDEX.md](reviews/INDEX.md)。该目录 22 份评审正文 + 本归档新增的索引，全部提交。

### 8.4 宣传与视频源

见 §6、§7。提交：markdown、html、css、jsx、mjs、py、tsv、小 PNG、mermaid、timeline / subtitle JSON、Vidu 提示 txt。不提交：MP4、mp3、webm、`.env`、token。

---

## 9. 给以后的自己：不要改口的纪律

1. 论文案例是 Koishi（生产跑 v3，观察性采用），不是 dsh。
2. §1.2.2 / §8 是 future validation，情态是将来时。
3. 已发货 profile：模型不能热换 agent-loop；`cordis_*` 要显式打开；web/headless 关模块 HMR。
4. 实现 8 ≠ 演算已落地（符合度约 6，一家 5.5）。硬缺口是 wait 位置与 `Promise.all` 卸载，不是「没用 fiber」。
5. 企业借 fail-closed 与「有人用就不能真拆」，不借 npm / fiber / vm 进 SoR。运行平面叫 RuntimeAdapter，不要品牌化成 Pi 薄核。写口接到现有 write-draft → write-confirm。
6. 7/10 是三家读后分，不是期刊分。对外不要写「钉在」。
7. 不要用 Theorem 73 证明热改一定安全。independence 是假设；保证状态，不保证 emission。
8. 本目录是未跟踪学习笔记转正后的档案。改产品运行时走 `packages/`，不要从这里「修论文」或「修 dsh」。
