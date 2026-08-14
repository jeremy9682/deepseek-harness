# 口播升级：Tingting+atempo → Edge Neural

## 别人怎么做

网上中文 explainer / 知识向短片的配音，几乎不走系统朗读：

| 路径 | 谁在用 | 听感 |
| --- | --- | --- |
| Azure Neural / Edge 在线神经网络 | 大量免费/半自动成片；`edge-tts` 就是这条 | 普通话节奏稳，句末能落，比 `say` 像人 |
| 豆包 / 火山 openspeech（`zh_female_xiaohe_uranus_bigtts` 或克隆 `S_*`） | 花叔 `narrate-pipeline.mjs` 默认 | 中文讲解最接近商单；要 key |
| Minimax / 海螺 speech | 短视频工具链 | 情绪和气口强 |
| ElevenLabs multilingual | Remotion skill 默认；英文片多 | 英文顶尖；中文讲解常偏翻译腔 |
| 通义 CosyVoice / Fish Speech | 开源复刻、本地部署 | 好，但本机没装 |
| Higgsfield video-explainer | 先 `seed_audio` 再按 10s 块拼片 | 云端商用声线；本机未登录 |
| ChatCut | 只剪已有素材，不生成解说 | 不管 VO |
| Vidu TTS | `VIDU_TOKEN` + `voice-id` | 本机无 token |

花叔默认音色：`zh_female_xiaohe_uranus_bigtts`。鉴权二选一：`DOUBAO_TTS_API_KEY`，或 `DOUBAO_APP_ID` + `DOUBAO_ACCESS_KEY`；另要 `DOUBAO_TTS_VOICE_ID`。本机这些变量和 `.env` 都空。

## 我们上次为什么差

旧成片：`say -v Tingting` → 再 `atempo=1.22` 压进约 97s。

macOS 增强音质是拼接式系统朗读，不是神经网络。再加速会削掉句末下降和气口，听起来像新闻播报被快进。

## 这次用的路径

本机无豆包 / Minimax / Azure / ElevenLabs / OpenAI TTS key。按「有 key 才上云、否则 Edge」选了：

- 引擎：`edge-tts` 7.2.8（Microsoft Edge 在线神经网络，免 key）
- 音色：`zh-CN-XiaoxiaoNeural`
- 语速：`-10%`（略慢，不 atempo）
- 音高：`-4Hz`（压一点亮、少助理腔）
- cue 后静音 0.22s，段间 0.4s，片尾 hold 1.2s
- 脚本：`generate-edge-vo.py`（实测时长写 `timeline.json`，并重写 `sfx-cues.tsv`）

`generate-local-vo.mjs`（Tingting）只留作 Edge 连不上时的退路。

## 为什么会好一些

神经网络韵律，不是系统 TTS 切音节。不加速，句号能落下去。`[[cue]]` 处有短停，画面切点和气口对齐。字级时间戳还在，卡拉 OK 字幕仍可用。

## 和商单的差距

仍不是真人、也不是豆包 2.0 / Minimax。Xiaoxiao 是通用女声，术语（fiber、coeffect、inverse）会偏朗读。没有呼吸声、没有按 pal 微调的重音。要再近商单：在 `~/.claude/skills/huashu-design/.env` 填豆包变量后跑花叔 `narrate-pipeline.mjs --yes`，或上 Minimax / Azure Neural。

诚实字幕（「不是 dsh 已验证 / 示意」「案例 Koishi，不是 dsh」）未撤。

新成片：`ab-explainer-narrated.mp4`，**144.8s**（2:25）。旧片约 97s（Tingting + atempo 1.22）。画面按新 timeline 重录，SFX 已跟 cue 重对齐。
