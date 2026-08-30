# Cordis / DeepSeek Harness 思路如何用于 Frappe / ERPNext 组件化

> 2026-08-30 技术增量。本文只保存可公开复用的论文、Cordis、DeepSeek Harness（DSH）与 Frappe/ERPNext 源码结论；它不是任何具体产品仓的架构权威，也不记录私有仓实现细节。

## 结论

Cordis/DSH 的技术思路值得采用，但它解决的不是“任意 ERP 业务都能无后果热卸”，而是下面这组更准确的问题：

1. 组件明确声明 `requires`、`provides`、作用域和生命周期。
2. Hook、监听器、路由、任务、缓存、UI 扩展等**进程内注册项**可被精确登记和撤销。
3. 组件装配先形成确定的计划，再由机械规则检查依赖、冲突、顺序和权限。
4. AI 负责理解需求、选择组件、生成桥接代码、迁移和测试；确定性检查器负责接受或拒绝；敏感决定由人批准。

“能力包 + 桥接组件”不是 Cordis 做不到之后的退路，而是 ERP 的正确边界：强一致业务链作为一个能力包部署，报表、提醒、History、外部连接和 UI 等外围能力通过桥接组件组合。

## 先把“撤销”拆成四件事

用户提出“Cordis 能撤销注册了一个 Hook，这已经够了；业务数据清理本来就另做”，这个边界是成立的。需要避免的只是把四个不同动作混成一个 `uninstall`：

| 动作 | 要做什么 | 默认是否碰历史数据 |
| --- | --- | --- |
| `disable` | 停止入口、调度、监听和新写入 | 否 |
| `detach` | 撤销 Hook、路由、服务、UI 和运行时注册 | 否 |
| `archive/purge` | 按独立策略归档或删除数据 | 是，需单独授权 |
| `reverse/compensate` | 对已发生的账务、库存或外部作用做冲销/补偿 | 新增反向事实，不抹掉历史 |

因此，我们不必把 `bench uninstall-app` 当成产品级停用接口；可以自己定义保留数据的 `disable → quiesce → detach`。但如果真的调用 Frappe 的 uninstall，其实际删除语义仍必须被装配器视为已知风险，不能假装不存在。

## Cordis 真正提供的能力

### 1. Context 与声明式依赖

Cordis 的组件在 Context 中声明依赖和能力。缺少 provider 时 fiber 保持未激活；provider 出现、消失或换代时，依赖组件会相应加载或卸载。这可以映射为 ERP 组件的 capability contract。

它不自动理解“两个组件是否同时拥有一个 Workflow”“权限是否被放宽”“两段 handler 是否可交换”。这些是 ERP 领域规则，必须另建 registry。

### 2. Effect disposer

`ctx.effect(setup)` 保存组件提供的 disposer。它很适合撤销：

- Hook 和事件监听器；
- 路由、菜单、页面区块；
- scheduler/job 注册；
- 缓存、临时连接和本地资源；
- 只读投影消费者。

它不会自动撤销：

- 已提交的会计或库存事实；
- 已写入的业务数据；
- 已发出的邮件、HTTP 请求和支付；
- 数据库 schema migration。

论文也把外部 emission 放在普通 inverse 保证之外；这类作用需要暂缓提交或业务补偿。

### 3. Fiber ownership 与局部重载

父组件拥有子组件生命周期，局部配置失败时 loader/HMR 可以恢复旧模块缓存和旧 fiber。这是“运行时装配回退”，不是数据库快照，也不是 ERP 业务回滚。

### 4. DSH 的可借鉴部分

DSH 在 Cordis 之上增加了版本化配置、会话日志、工具注册、审批和运行诊断。可借鉴的是：

- 版本化 `CompositionPlan`；
- session/checkpoint/operation receipt；
- 工具名、scope、restriction 的确定性 registry；
- 沙箱执行、失败恢复和可观测状态；
- AI 只通过受控工具行动。

DSH 的 session/checkpoint 记录的是 Agent 动作事实，不是 ERP 的业务账本。把它用于 ERP 时，需要在上层补齐 tenant、role、record、field、业务对象版本、人工授权和 EffectLedger，并让 ERP/Frappe 继续持有业务真相。

## Frappe / ERPNext 2026-08-30 源码现状

本轮重新核对了 Frappe v15、v16 和 develop。重要更新与未变项如下：

### 已改善

- Frappe v16 提供 `extend_doctype_class`，多个 App 可以按解析顺序增加 mixin；v15 不能假定有这个扩展点。
- Frappe develop 已合并 App enable/disable 能力：停用时保留 schema/data，停止 hooks/jobs 并隐藏相关界面。该能力在本轮核对的 v16.32.0 tag 中尚未出现，因此不能当成当前稳定版既有契约。

### 仍未统一

- `override_doctype_class`：最终解析到一个 owner；多个覆盖者不安全组合。
- `override_whitelisted_methods`：后者覆盖前者。
- `doc_events`：可累加，但执行顺序仍受安装/解析顺序影响；前一个异常会中止后续。
- `permission_query_conditions`：多个条件以 AND 组合。
- `has_permission`：多个 Hook 必须都允许，且顺序/异常仍影响结果。
- Workflow：一个 DocType 只能有一个 active Workflow owner。

ERPNext 本身仍是一个 Frappe App；Accounts、Stock、Selling 等是其内部 Module，不是可独立安装/停用的 Apps。要做产品级组件化，不能只把 `modules.txt` 里的 Module 名称换成“插件”。

## HookCompositionPlan

AI 可以生成候选组合，但不应在每次业务交易时临场决定 Hook 顺序。装配阶段应生成并冻结一个 `HookCompositionPlan`，至少包含以下机械 registry：

| Registry | 机械规则 |
| --- | --- |
| `DocTypeBaseOwnerRegistry` | `override_doctype_class` 最多一个 owner |
| `DocTypeMixinRegistry` | 多 mixin 允许，但必须显式 order/before/after，并检查 `super()` 协议 |
| `WhitelistedMethodOwnerRegistry` | 每个方法最多一个 owner；冲突时生成统一 dispatcher 或拒绝 |
| `WorkflowOwnerRegistry` | 每个 DocType 一个 active owner |
| `DocumentEventRegistry` | 多 handler 必须声明 phase/order/before/after |
| `PermissionRegistry` | deny-first、不得放宽、覆盖列表/单文档/API/字段四个面 |
| `ProjectionRegistry` | 区分事务内强一致投影与 post-commit 幂等消费者 |
| `BusinessEffectRegistry` | 声明事务边界、幂等键、外部作用、权威对象和补偿方式 |

如果两个组件争同一 override，AI 可以生成 dispatcher、把实现改成子 handler、补顺序与测试；最终仍由 registry 和隔离站行为测试决定能否通过。无法证明安全时，装配器拒绝该组合。

`HookCompositionPlan` 必须是 composer 根据组件 manifest 和 Site 快照**生成的制品**，不是一份靠人维护的说明书。制品应绑定 Frappe/ERPNext 版本、组件哈希、Customize Form、Server Script、Workflow 和权限快照；部署前重新计算，发生 drift 就拒绝。扫描还要覆盖 Hook 下面的直接 Python import、controller 调用和显式 commit，否则只整理 `hooks.py` 会漏掉真正耦合。

## 强一致能力包与桥接组件

组件化不等于把所有模块拆到完全无关联。建议按一致性边界分三类：

### Consistency Core

同一业务事件身份、跨表状态门、会计/库存提交与取消必须留在一个事务或一致性边界内。例如可形成 `VehicleSaleCore`，作为一个整体版本、测试和部署。

### Projection / Experience Components

History、报表、提醒、搜索索引、角色工作台和只读 UI 通常可以独立。它们需要幂等键、重放策略和一致性等级声明。

### Bridge Components

两个 core 不互相硬编码 import；桥接组件同时依赖双方 capability，负责字段映射、事件翻译、跨域视图和流程衔接。这个模式与 Odoo 的连接模块、Tryton 的可选依赖、ERP5 的 Provision 思路一致。

## AI、机械门和人的职责

| 主体 | 应负责 | 不应单独负责 |
| --- | --- | --- |
| AI Planner/Coder | 读需求和系统上下文；选择能力包；生成桥接、dispatcher、迁移、测试和补偿草案 | 自己宣布权限安全、账务正确或生产可写 |
| Deterministic Composer | 依赖闭包、唯一 owner、Hook 顺序、权限闭包、迁移 DAG、版本和漂移检查 | 解释含糊业务需求 |
| Sandbox/Validation Site | 真正安装/停用、迁移、行为测试、权限测试和失败注入 | 替代生产授权 |
| Human Approver | 决定含糊业务规则；批准不可逆迁移、权限变化、账务/外部作用和生产发布 | 手工完成所有桥接代码 |
| ERP Kernel | 事务、锁、唯一约束、业务权限、账本事实、read-back | 接受 Agent 日志作为业务事实 |

这不是因为 AI “不能参与安全判断”，而是要让 AI 的判断留下可审计制品，并由机械不变量、独立测试和关键人工授权共同收口。

业务 effect 还应使用事务内 intent/effect 记录加 outbox：数据库提交和待发送事实同事务落盘，外部消费者按幂等键执行并回写结果。否则 Agent checkpoint、ERP 写入和外部消息之间仍可能在崩溃时分叉。

## 建议的最小实现

```text
用户需求 + 当前 Site 快照
  -> AI 生成 ComponentGraph / Bridge / MigrationPlan
  -> Deterministic Composer
       requires/provides
       owner/conflict/order
       permission closure
       migration DAG
       effect class
  -> 临时 Frappe Site
       install/disable/re-enable
       migration + behavior + permission tests
  -> 人工批准敏感差异
  -> 签名 CompositionPlan
  -> Governed Applier
  -> ERP read-back + EffectLedger
```

第一轮 PoC 不需要造完整低代码编辑器，只要证明三件事：

1. 两个小 App 的 Hook 冲突能被 plan scanner 确定性拒绝或改写成 dispatcher。
2. 组件可以在隔离 Site 上 disable/re-enable，注册项消失/恢复而业务数据保留。
3. 一条受治理写入链把 Agent operation receipt 绑定到真实 ApprovalGrant、幂等键、ERP 结果和 EffectLedger。

PoC 通过后再做 UI 拖拽和自然语言装配；编辑器消费已冻结的合同，不另造一套运行语义。

## 结论边界

- **已验证（源码/论文层）**：Cordis 的依赖、fiber、effect disposer；DSH 的 registry/session/loader；Frappe v16 mixin 与现有 Hook 组合语义。
- **支持的架构判断**：AI-guided composition + 确定性 plan + 隔离站验证 + 人工敏感授权。
- **尚未由这些上游项目证明**：AI 自主持续改造 ERP、任意迁移可逆、任意业务 effect 可无后果卸载、Agent 日志等同业务账本。
- **正确产品边界**：逻辑组件化、强一致能力包和装配时桥接是主设计，不是失败后的备选。

## 一手来源

- [论文：A Programming Paradigm for Spatiotemporal Composability](https://arxiv.org/abs/2608.25512)
- [Cordis](https://github.com/cordiverse/cordis)
- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)
- [Frappe `extend_doctype_class` 实现](https://github.com/frappe/frappe/blob/5cba016e86b54b57f34a3864282b92300ef20fb0/frappe/model/base_document.py#L179-L208)
- [Frappe DocType override 实现](https://github.com/frappe/frappe/blob/5cba016e86b54b57f34a3864282b92300ef20fb0/frappe/model/base_document.py#L97-L140)
- [Frappe `doc_events` 实现](https://github.com/frappe/frappe/blob/5cba016e86b54b57f34a3864282b92300ef20fb0/frappe/model/document.py#L1633-L1661)
- [Frappe permission query 实现](https://github.com/frappe/frappe/blob/5cba016e86b54b57f34a3864282b92300ef20fb0/frappe/model/db_query.py#L1159-L1182)
- [Frappe `has_permission` Hook 实现](https://github.com/frappe/frappe/blob/5cba016e86b54b57f34a3864282b92300ef20fb0/frappe/permissions.py#L481-L498)
- [Frappe Workflow 单 owner 约束](https://github.com/frappe/frappe/blob/5cba016e86b54b57f34a3864282b92300ef20fb0/frappe/workflow/doctype/workflow/workflow.py#L113-L120)
- [Frappe App enable/disable PR #41563](https://github.com/frappe/frappe/pull/41563)
- [ERPNext modules.txt](https://github.com/frappe/erpnext/blob/b24c9eba551905e256e336ff170a91a92d197a2f/erpnext/modules.txt#L1-L21)
