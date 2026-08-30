# 等一下——这篇论文在讲什么？

先给一点背景，再解释这个系统。英文原稿遵循 ASD-STE100 Simplified Technical English；本文件用完整中文重讲，不沿用 STE100 英语。专有技术名称首次出现时可附简短中文释义，之后保持英文。

这份笔记不是论文本身，也不是 Cordis 程序库，更不是 DeepSeek Harness 产品。

## 背景

软件常常把许多小零件拼成一个大系统。静态组合会在程序启动前就把零件固定下来；动态组合则允许零件在程序运行过程中被加载、卸载和重新配置。

插件宿主和 agent harness 都需要动态组合。许多宿主只能通过重启进程来卸下一个零件，而重启会丢掉进程内状态。容器编排器组合的是服务，不是进程内的零件。

这篇论文给出进程内动态组合的形式模型。作者是 Yifan Shi、Wei Zhang 和 Tianyi Cui。草稿日期是 2026 年 8 月 13 日，共 88 页。

## 三层

把下面三件东西分开。

1. **论文。** 一套编程范式和一套演算。论文把该范式命名为 *spatiotemporal composability*（时空可组合性）。
2. **Cordis。** 一个 TypeScript 元框架。第 5 节实现这套演算。第 5.3 节用 Koishi 聊天机器人框架来验证 Cordis。
3. **DeepSeek Harness（dsh）。** 本仓库里的 agent 产品。该产品使用一份 vendored 的 Cordis。论文没有点名 dsh。第 1.2.2 节和第 8 节把自演进的 agent harness 当作动机和未来验证，并不声称已经完成了对 dsh 的案例研究。

论文里没有出现 `waterfall`（瀑布链）这个词。不要把 dsh 的 session-log 规则塞进这套演算。

## 通用术语

下面每个词只取一种含义。

- **context（上下文）。** 一等运行时对象，持有状态、一个 accumulator，以及一张 coeffect 表。论文先写 `Γ`，再写 `Γ_∞`。
- **effect（效应）。** 一次 context 变换。该函数返回新的 context 和一个 *inverse*。
- **inverse（逆）。** 在 effect 当初作用的那个状态上，撤销这一次 effect 的函数。
- **accumulator（累加器）。** 到目前为止各 inverse 的复合。卸载时应用这个 accumulator。
- **revertible effect（可撤销效应）。** 提供自身 inverse 的 effect。运行时跟踪这个 inverse。
- **coeffect（余效应）。** 零件从 context 读取的带类型依赖。一个 key `k` 有一个值类型和一组操作。
- **specification（规格）。** 零件声明的 key 集合。论文写作 `d`。
- **provision（供给）。** 零件可以写入的 key 集合。论文写作 `p`。
- **reactive coeffect（反应式余效应）。** 每次 context 变化后都会重新检查是否满足的 coeffect。一次变化可以是 activating、deactivating 或 neutral。
- **component（组件）。** 三元组 `(d, p, e)`：specification、provision，以及一个带见证的 effect 函数。
- **fiber（纤程）。** 一个 component 的一次活实例。一条 fiber 有名字、parent、一张表、退役标志，以及生命周期状态。
- **registry（注册表）。** 当前 context 里从 fiber 名字到 fiber 的映射。
- **committed view（已提交视图）。** 激活时从已声明 key 到 provider fiber 名字的映射。论文写作 `ω`。实现把它存在 `fiber.committed`。
- **target view（目标视图）。** 当前 context 认为这条 fiber 应当对着运行的映射。实现把一份摘要存在 `fiber.target`。
- **isolation（隔离）。** 派生出的 context，把同一个 key 绑到不同的 realm。
- **interception（拦截）。** 派生出的 context，在访问时附加元数据。interception 不改变绑定本身。
- **Cordis。** 第 5 节中的实现。
- **Koishi。** 第 5.3 节的生产案例。Koishi 把 component 叫做 plugin（插件）。
- **dsh。** 这个 agent 产品。它不是论文里的对象。

## 系统做什么

程序持有一个 context。每个 component 只通过这个 context 与环境交谈。

在时间轴上，component 安装 effect。每个 effect 返回一个 inverse。运行时按后进先出的顺序复合这些 inverse。当该 component 卸载时，运行时应用 accumulator。在观察等价的意义下，context 回到该 component 运行之前的状态。

在空间轴上，component 声明一份 specification。只有当每一个已声明 key 都有活跃的 provider 时，运行时才激活该 component。若某个 provider 开始离开，dependents 先停用。一个 dependent 在自己的拆除过程中仍可读取已提交的绑定。只有当不再有已安装的 fiber 把某个 key 解析到该 provider 时，provider 才撤回绑定。

两轴共用同一种 context 类型。coeffect 上的操作本身就是 revertible effect。isolation 和 interception 派生出子 context，并不改写共享表。恢复时丢弃这个子 context。

## 生命周期（按顺序）

一条 fiber 处于 Inactive、Reloading、Active 或 Unloading。

1. 编排器插入一条 fiber。该 fiber 处于 Inactive。
2. 若 target view 非空，fiber 进入 Reloading，并运行其 effect iterator。
3. 若 iterator 结束，且 target 仍是 committed view，fiber 变为 Active 并提供自己的 key。
4. 若 target 发生变化，fiber 离开 Active，进入 Unloading。它停止提供。dependents 开始拆除。然后该 fiber 应用 accumulator，变为 Inactive。
5. Reloading 期间的失败同样进入 Unloading。fiber 记录一次错误结果。它不会对着同一环境重试。
6. 进行中的异步迭代必须落地。宿主不会中止它。落地之后，卸载可以跟上。论文把这一点叫做 inertia。

演算有十条规则。三条是编排规则：insert、retire、remove。七条是生命周期规则。第 4.4 节的定理谈论这些规则的序列。

## 定理声称什么

读这些声称。不要把压缩后的证明当成论文正文。

- 跟踪保持前向映射，也保持扭曲对的幺半群（Theorem 4、Theorem 5）。
- 对带见证的 track 做恢复，得到同一恢复后状态（Theorem 7）。
- effect 的复合是幺半群。见证在复合下封闭（Theorem 10、Theorem 11）。
- 提升 `effect_Γ` 保持复合。逆序撤销能恢复每一个先前状态（Theorem 13、Theorem 16）。
- 两两独立的 effect 可以按任意顺序撤销（Theorem 20、Corollary 21）。
- 不同 key 上的操作彼此独立（Theorem 40）。在可交换 key 上、由 coeffect 介导的 effect 彼此独立（Theorem 42）。
- 良构的 registry 在每一步之后仍良构（Theorem 59）。
- 若各步两两独立，一条 fiber 的 accumulator 只撤销该 fiber，不撤销别的（Theorem 61、Corollary 62）。
- fiber 只在其 specification 成立时启动。provider 的存活覆盖每一个 consumer episode（Theorem 63）。
- 同一次激活里的各次迭代对着同一份解析结果运行，否则整段 episode 撤销（Theorem 64）。
- 若优先级关系无环，生命周期既不会死锁，也会终止（Theorem 66）。
- 在静默态、无失败、且 provision 完全时，活跃集合等于最终插入与退役所支撑的集合。两套调度在重命名意义下一致（Theorem 73）。

Theorem 73 授权下面这句话：可以把一个 Cordis 应用当作一次性按依赖顺序组装、且从未卸载来推理。这句话说的是状态，不是已经离开系统的 emission。

## 实现映射（仅来自第 5 节）

`Γ_∞` 就是 `ctx`。effect iterator 是 `ctx.effect` 的回调。`ctx.set` 是一次被跟踪的 effect。`ctx.use` 实例化一条 fiber。`fiber.dispose` 就是 accumulator。`fiber.committed` 就是 `ω`。loader（加载器）用 `id`、`url`、`isolate`、`intercept`、`config` 和 `disabled` 存储条目。热模块替换会 dispose 旧 fiber，再 use 新模块。若导入失败，loader 恢复模块缓存。

运行时并不证明 inverse 是正确的。每个原子 effect 的 inverse 由 component 作者提供。复合 inverse 由复合得出。

## Koishi 与 agent harness

Koishi 是论文声称的案例。Koishi 有四千多个社区 plugin。一个 Cordis 应用跑 bot 服务器，另一个 Cordis 应用跑 web 控制台。plugin 作者不必为经 context 介导的 effect 手写卸载路径。不同作者的 provider 与 consumer 靠 coeffect key 相连。

自演进的 agent harness 是第 1.2.2 节里的动机例子。第 8 节把它列为未来验证。论文并不声称 dsh 就是那一次验证。

## 论文自己写的限度

- 系统边界之外的位置不会被恢复。
- 相互依赖会一直停在 Inactive。把它们拆成更小的 component。
- key 按名字相连。接口的版本与结构仍是开放问题。
- 语言层的访问控制不是针对不可信代码的沙箱。
- Koishi 研究是观察性的，不是受控对照。

## 其他文件怎么读

中文翻译读 `translation.zh.md`。声称、未声称与缺口读 `analysis.zh.md`。本目录里的 mermaid 文件各给一个视图。对话旁的画布用同一批视图做成可切换布局。
