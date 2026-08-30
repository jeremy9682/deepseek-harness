# 产品事实（静帧开工前核过）

检索日：2026-08-14。本文件只记存在性与对外口径，不发明规格。

## 论文

- 全名 *A Programming Paradigm for Spatiotemporal Composability*。作者 Shi, Zhang, Cui。宣传包记 2026-08-13 草稿、88 页。
- 问的是进程内装、卸、热替换还要对。不是区块链协议，不是「无限进化」宣言。
- 生产案例点名 **Koishi**。§1.2.2 / §8 是 future validation，情态是将来时。
- Theorem 73 保证静默后的**状态**，不是已经发出去的消息。independence 是假设，不是定理送的。运行时不验 inverse 写得对不对。

## Koishi

- 存在。跨平台聊天机器人框架，站点 [koishi.chat](https://koishi.chat)，仓库 [koishijs/koishi](https://github.com/koishijs/koishi)。
- 建立在 Cordis 元框架上：可逆副作用、context、服务依赖。生产跑 Cordis **v3**，论文对 v4 演算是观察性采用，不是测试报告。
- Logo：官方 docs `public/logo.png`（Shigma），已落到 `assets/koishi-logo.png`。只作「论文案例」署名，不作产品皮肤。

## DeepSeek Harness / dsh

- 本仓库是 vendored Cordis 上的 agent harness。**不是**这篇论文的生产案例。
- 已发货 profile：模型不能热换 agent-loop；`cordis_*` 要显式打开。打开了也不是论文里的自演化案例。
- 二级来源（如 2026-08 交易所快讯）把论文写成「self-evolving / 链上」。**不采用。** 对外仍跟 `../README.md`：不卖无监督自进化，不卖区块链。

## 静帧里允许写的句子

- 「论文案例是 Koishi，不是 dsh。」
- 「L-Leave 先停供 → ¬relied → L-Unload 真拆。」
- B 画面必须有：「不是 dsh 已验证 / 示意」。
