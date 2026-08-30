# 评审索引

本目录是学习笔记，不是论文附件，也不是会议审稿。分数是三家 LLM 精读后的**读后分**，不是期刊分。编排者不发明折中分。

权威讨论稿先读：论文 [discussion.md](discussion.md)、dsh 对照 [dsh-vs-paper-discussion.md](dsh-vs-paper-discussion.md)、企业接法 [pi-dsh-yunchou-discussion.md](pi-dsh-yunchou-discussion.md)。对话时间线见 [../CONVERSATION.md](../CONVERSATION.md)。

模型简称：Fable = Claude Fable 5；Sol = GPT 5.6 Sol；Kimi = Kimi K3。

## 2026-08-30 增量：Frappe / ERPNext 组件装配

[erp-component-harness-20260830.zh.md](erp-component-harness-20260830.zh.md) 汇总本轮最新源码复核：Cordis/DSH 可管理注册项、依赖和装配运行时；ERP 数据保留、冲销和补偿是独立生命周期；Frappe v16 新增多 App mixin，但 override、事件、权限和 Workflow 的组合语义仍需 `HookCompositionPlan`。结论是“强一致能力包 + 桥接组件 + AI 规划 + 确定性机械门”，不是任意业务热卸。

## 第 1 轮：论文-only（2026-08-13）

交叉后总分三家都是 **7/10**。没有人投 8，也没有人投 6。Koishi 栏三家都是 **5**。动机诚实交叉后对齐为 **7**。

| 文件 | 角色 | 交叉后分数 |
| --- | --- | --- |
| [discussion.md](discussion.md) | 综合讨论（先读） | 总体 7；形式化 7；Koishi 5；动机诚实 7 |
| [fable5.md](fable5.md) | Fable 独立 | 总体 7 |
| [gpt56-sol.md](gpt56-sol.md) | Sol 独立 | 总体 7 |
| [kimi-k3.md](kimi-k3.md) | Kimi 独立 | 总体 7 |
| [cross-fable5.md](cross-fable5.md) | Fable 交叉 | 总体 7（未上调） |
| [cross-gpt56-sol.md](cross-gpt56-sol.md) | Sol 交叉 | 总体 7（自问是否偏慷慨，仍留 7） |
| [cross-kimi-k3.md](cross-kimi-k3.md) | Kimi 交叉 | 总体 7（动机诚实 8→7） |

## 第 2 轮：dsh 源码 vs 论文（2026-08-13）

两套分数必须拆开。实现质量 **8** 不是「很符合论文」；符合度 **6 / 5.5** 不是「实现差」。

| 文件 | 角色 | 交叉后分数 |
| --- | --- | --- |
| [dsh-vs-paper-discussion.md](dsh-vs-paper-discussion.md) | 综合讨论（先读） | 实现 8；符合度 6（Sol 5.5） |
| [dsh-vs-paper-fable5.md](dsh-vs-paper-fable5.md) | Fable 独立 | 8 / 6 |
| [dsh-vs-paper-gpt56-sol.md](dsh-vs-paper-gpt56-sol.md) | Sol 独立 | 8 / 6 |
| [dsh-vs-paper-kimi-k3.md](dsh-vs-paper-kimi-k3.md) | Kimi 独立 | 8 / 6 |
| [cross-dsh-vs-paper-fable5.md](cross-dsh-vs-paper-fable5.md) | Fable 交叉 | 8 / **6** |
| [cross-dsh-vs-paper-gpt56-sol.md](cross-dsh-vs-paper-gpt56-sol.md) | Sol 交叉 | 8 / **5.5** |
| [cross-dsh-vs-paper-kimi-k3.md](cross-dsh-vs-paper-kimi-k3.md) | Kimi 交叉 | 8 / **6** |

切片（交叉后，未合成新分）：vendor↔§5 核心 7 / 6.5 / 7；loader/HMR 7 / 6.5 / 6.5；「一切皆 component」三家 8；形式假设三家 4；§1.2.2 / §8 三家 3。

## 第 3 轮：Pi / DSH → YunChou（2026-08-13）

正确性 **8** 不是「可以按字面开工」；可行性 **6** 不是「方向错」。交叉后三家整数对齐。

| 文件 | 角色 | 交叉后分数 |
| --- | --- | --- |
| [pi-dsh-yunchou-discussion.md](pi-dsh-yunchou-discussion.md) | 综合讨论（先读） | 正确性 8；可行性 6 |
| [pi-dsh-yunchou-fable5.md](pi-dsh-yunchou-fable5.md) | Fable 独立 | 8 / 6 |
| [pi-dsh-yunchou-gpt56-sol.md](pi-dsh-yunchou-gpt56-sol.md) | Sol 独立 | 8 / 7 |
| [pi-dsh-yunchou-kimi-k3.md](pi-dsh-yunchou-kimi-k3.md) | Kimi 独立 | 8 / 6 |
| [cross-pi-dsh-yunchou-fable5.md](cross-pi-dsh-yunchou-fable5.md) | Fable 交叉 | 8 / **6**（不跟 Sol 升 7） |
| [cross-pi-dsh-yunchou-gpt56-sol.md](cross-pi-dsh-yunchou-gpt56-sol.md) | Sol 交叉 | 8 / **6**（7→6） |
| [cross-pi-dsh-yunchou-kimi-k3.md](cross-pi-dsh-yunchou-kimi-k3.md) | Kimi 交叉 | 8 / **6** |

提案正文：[../pi-dsh-yunchou.zh.md](../pi-dsh-yunchou.zh.md)。

## 宣传包审核（2026-08-14）

| 文件 | 角色 | 分数 |
| --- | --- | --- |
| [x-promo-deepseek.md](x-promo-deepseek.md) | DeepSeek 独立审对外叙事 | 诚实度 8；可读性 7 |

对象：[../x-promo/](../x-promo/)。三刀已部分落地：读后分口吻、Koishi 补 v3、Theorem 73 补前提。
