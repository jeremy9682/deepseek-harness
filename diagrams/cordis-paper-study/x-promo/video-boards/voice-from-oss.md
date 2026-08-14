# 口播从本机开源项目抄来的管线

旧成片 `ab-explainer-narrated.mp4` 仍是 Edge Xiaoxiao，未覆盖。
新成片：`ab-explainer-v3.mp4`。

## 看过哪些本地项目

| 路径 | 他们怎么做口播 | 本机能不能跑 | 抄没抄 |
| --- | --- | --- | --- |
| `~/.claude/skills/huashu-design` | 先稿后画；`narrate-pipeline` 按 `## scene` + `[[cue]]` 实测时长；`mix-voiceover.sh` 默认 sidechain ducking；豆包 `zh_female_xiaohe_uranus_bigtts` | 豆包 key 仍空 | 抄了稿格式、段间静音、ducking、BGM 让路 |
| `~/Projects/yunchou-promo-video` | Remotion；口播拆成一句一段；候选声 `azure-zh-yunxi-neural` / 通义男声 / 豆包商务女 | 没有 Azure/通义/豆包 key，成片 mp3 也不在仓里 | 抄了短句 + 标点当气口，不整段播报 |
| `~/Projects/aigc-video-reference-repos/OpenMontage` | `voice-performance-director`：口语不是论文腔；先试听再批量；Google SSML `<break>` / DashScope `qwen3-tts-flash` / 豆包 / ElevenLabs | `.env` 只有 example，没有真 key；Higgsfield 0 积分 | 抄了试听门、短句、停顿当结构 |
| `~/Projects/video-shotcraft` | Remotion 宣传片；BGM 先定能量，SFX 钉帧；禁游戏 UI 音；BGM 压到 0.34 给拟音留位 | 无 TTS，管画面和声音层次 | 抄了「BGM 别抢人声」、少而准的 SFX |
| `~/.claude/skills/vidu-skills` | `vidu-cli task tts`，300+ 声线，句级字幕 | **本机 `VIDU_TOKEN` 可用**，当时约 20 积分 | **实际发声引擎** |
| `~/.claude/skills/remotion/rules/voiceover.md` | ElevenLabs 按 scene 出 mp3，`calculateMetadata` 跟音频拉片长 | `ELEVENLABS_API_KEY` 未设 | 只对照「先音频后片长」 |
| `~/.claude/skills/higgsfield-video-explainer` | 先 `seed_audio` 再 10s 块拼片 | 已登录，0 credits | 没跑 |
| `~/Projects/aigc-video-reference-repos/MoneyPrinterV2` | KittenTTS 本地英文声 | 英文，不适合这篇 | 没跑 |
| `~/Projects/AI-Youtube-Shorts-Generator` | 剪已有长视频，Whisper 转写 | `.env` 里 `OPENAI_API_KEY` 是空的 | 不管配音 |
| `~/Projects/yunchou-ua-promo` | video-shotcraft 模板片，无口播 | — | 只对照运镜，不改画面骨架 |
| `~/Projects/huashu-skills` | 脚本/演讲教练，不合成语音 | — | 没跑 |
| `~/.claude/skills/video-editing-director` | 剪辑方法，不生成 TTS | — | 没跑 |

## 旧片为什么不想看

- 声线：`zh-CN-XiaoxiaoNeural`，助理/播音腔，术语被朗读。
- 节奏：按 cue 切大段，句号落不下去；没有呼吸。
- 混音：BGM 固定 0.18、无 ducking，和教育口播抢频段。
- 画面：时间轴跟着旧 VO，但听感仍是「幻灯片在念稿」。

## 这次抄的可跑管线

1. **发声**：Vidu `Chinese (Mandarin)_Gentleman`（对标云筹候选里的 Yunxi：对话男声，不是 News_Anchor）。`--speed 0.95`，`--language-boost Chinese`，`--schedule-mode normal`。
2. **稿**：`script.md` 改成短句，逗号/句号当气口（yunchou + OpenMontage）。
3. **对齐**：仍走花叔 `## scene` + `[[cue]]`；一段一调 Vidu（7 次，省积分）。Vidu 字幕只有句级，cue 按字数比例落在段内。
4. **混音**：花叔 `sidechaincompress`；BGM `bgm-educational` 压到 0.10 并 `lowpass=2500`；SFX 只留 axes / pop / list / click，再降 2–4 dB。
5. **画面**：不重写 Remotion/Manim。VO-first：新 `timeline.json` → `encode-record.mjs` 重录并对齐。

脚本：`generate-vidu-vo.py`。旧 Edge 脚本留作无 token 退路。

## 缺 key 时用哪个变量

这些更好的管线本机都空，填了才能换：

| 变量 | 谁的管线 | 听感 |
| --- | --- | --- |
| `DOUBAO_TTS_API_KEY` 或 `DOUBAO_APP_ID` + `DOUBAO_ACCESS_KEY`，另加 `DOUBAO_TTS_VOICE_ID` | 花叔 `narrate-pipeline.mjs` | 中文讲解最接近商单 |
| `DOUBAO_SPEECH_API_KEY` + `DOUBAO_SPEECH_VOICE_TYPE` | OpenMontage 豆包 | 同上，另一套 SDK |
| `DASHSCOPE_API_KEY` | OpenMontage Qwen-TTS | 中文自然，带字级时间戳 |
| `AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION` | 云筹候选 Yunxi | 稳的普通话对话声 |
| `ELEVENLABS_API_KEY` | Remotion skill | 英文强，中文常偏翻译腔 |
| `OPENAI_API_KEY` | OpenMontage / Shorts | `gpt-4o-mini-tts` 可带表演指令 |
| `GOOGLE_API_KEY` | OpenMontage Google TTS | SSML `<break>` 最完整 |

本次实际用的是 **`VIDU_TOKEN`**（不要打印值）。豆包 `.env` 仍不存在。

## 新成片

- 口播：`_narration/voiceover.mp3`（142.8s）
- 时间轴：`_narration/timeline.json`
- 成片：**`ab-explainer-v3.mp4`**
- 旧片保留：`ab-explainer-narrated.mp4`（Xiaoxiao）
