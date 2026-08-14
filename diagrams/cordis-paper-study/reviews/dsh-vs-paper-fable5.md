# dsh 源码实现 vs Cordis 论文（Claude Fable 5）

对照对象三层分开，不混：

- **论文（理论）**：Shi, Zhang, Cui，《A Programming Paradigm for Spatiotemporal Composability》。权威 `/tmp/cordis-research/paper.txt`。时间维 = 可撤销 effect；空间维 = 反应式 coeffect；组件 `(d,p,e)`；fiber；**Koishi 是点名生产案例**；§1.2.2 / §8 的 self-evolving harness 是动机与未来验证，**不是声称 dsh 已是案例**。
- **Cordis（元框架）**：`vendor/`，pinned Cordis `4.0.0-rc.7` @ `56b3d4f7…`，**18 处本地修改**（`vendor/README.md`）。
- **dsh（产品）**：`packages/` + `docs/architecture.md`。capability seam、Model-visible ⟺ logged、turn/step 是产品词，除非论文用了同一词。

未提交。未读跨评审文件作为依据。

**摘要。** 实现质量 **8/10**，论文符合度 **6/10**。dsh 把 vendored Cordis v4 用成真实插件宿主：注册走 `ctx.effect`，依赖走 `inject`，preset 用 `isolate` realm，Loader/HMR 活着。最锋利的错位三处：(1) fiber 级卸载是 `Promise.all` 并行启动，不是论文 Theorem 16 / Algorithm 1 的顺序 LIFO；(2) `cordis_define`/`cordis_run` 是会话级沙箱挂载，不是 §1.2.2 那种持续、少监督地替换宿主脊柱；(3) session log / 模型可见事实是 Γ 外的 emission，卸载插件不会收回。

---

## 1. 阅读覆盖

### 论文

通读：摘要、§1（含 1.2.1 VSCode、**1.2.2 harness 动机**、1.2.3 粗粒度权宜、1.3 贡献）、§3.1 revertible effects（含 3.1.3 independence、Theorem 16 LIFO、Corollary 21 任意序）、§3.2 reactive coeffects（`σ ⊨ d`、`notify_d`、isolate/intercept）、§3.3 统一 context 与观察等价、§4.1 组件/fiber、§4.2 基础演算、§4.3.1–4.3.4（L-Leave/`¬relied`、iterator、inertia、L-Raise / no-fail）、§4.4 元理论前提（independence、provision 全、无失败）、**§5 全文**（Table 2、Algorithm 1–5、Loader/HMR、**§5.3 Koishi**）、§6.1 系统边界、**§8**（future validation 措辞）。

### Vendor Cordis

| 路径 | 读了什么 |
| --- | --- |
| `vendor/README.md` | 清单 SHA、**18 条本地修改**全文 |
| `vendor/cordis/src/fiber.ts` | `FiberState`、`effect()`、`_reload`/`_unload`/`_refresh`/`_setEpoch`、inertia 互链 |
| `vendor/cordis/src/context.ts` | `isolate` / `intercept` 派生 child context |
| `vendor/cordis/src/reflect.ts` | `get`/`set`/`provide`/`notify`；provide 的 inverse 等待 dependents |
| `vendor/cordis/src/registry.ts` | `inject`/`provide` 元数据、`ctx.plugin` |
| `vendor/cordis/src/events.ts` | emit/parallel/serial/bail/**waterfall** |
| `vendor/cordis/src/service.ts` | `Service` 构造即 `provide` |
| `vendor/cordis/src/utils.ts` | `DisposableList.clear()` 反转后返回 |
| `vendor/loader/src/index.ts`、`config/isolate.ts`、`config/entry.ts` | 声明式条目、realm、`disabled` |
| `vendor/include/src/index.ts` | patch / `!!js` / 序列化子树 |
| `vendor/hmr/src/index.ts` | 模块 HMR + `registerConfig` |

### dsh 源码（不只 architecture.md）

| 包 | 读了什么 |
| --- | --- |
| `docs/architecture.md` | 轮廓：profile/bundle、turn/step、seam、session log |
| `packages/boot/app-boot/src/index.ts` | Loader 启动、profile 叠层、`!!js` |
| `packages/bundle/base/cordis.patch.yml` | 真实 boot 树：timer、hmr、session、llm、agent-loop… |
| `apps/cli/src/profile-boot.ts` | web 面关掉模块 HMR 后仍挂 config-only HMR |
| `packages/core/agent-loop/src/{index,agent}.ts` | `Service` + `static inject`；`ctx.effect` 登记 factory；waterfall 驱动 pre-step/request |
| `packages/core/tools/src/index.ts` | `tools.register` → `ScopedLayers.effect` → `ctx.effect` |
| `packages/core/scope/src/{index,store}.ts` | 每 agent 一层注册，仍挂在 Cordis effect 上 |
| `packages/core/session/src/index.ts` | 追加式 session log；不走 effect inverse |
| `packages/fs/tool-fs/src/index.ts` | 典型 Consumer：`inject = ['tools','fs','systemPrompt']` |
| `packages/extensions/tool-cordis/src/index.ts` | `cordis_define`/`run`/`stop`/`undefine` 工具面 |
| `packages/extensions/cordis-host-runner/src/{index,lifecycle,sandbox,guard}.ts` | 动态插件：`cordis-dynamic` group、`node:vm`、失败即 `dispose` |
| `apps/cli/config/agent-presets/cordis/agent.cordis.yml` | preset 里的 `isolate` realm + 自指工具集 |

未跑测试、未对照 Typst 源、未把 Koishi 仓库当证据。

---

## 2. 对照表：论文概念 → Cordis 源码符号 → dsh 是否使用 / 如何扭曲

论文 Table 2 是权威映射。下表加一列 **dsh 产品层**。

| 论文 | Vendor 符号 | dsh |
| --- | --- | --- |
| `Γ_∞` / ctx | `Context` 代理；`fiber.ctx` 是派生 realization | 每个插件 `apply(ctx)`；agent 另有 `agent.ctx`（`dsh-scope` 打标签的 child，不是新 realm 除非 preset 写了 `isolate`） |
| `𝔈_Γ` / iterator | `ctx.effect(callback)`；generator yield disposer | **广泛使用**。纪律写在 `AGENTS.md`：注册必须是 effect。`tools.register`、`systemPrompt.section`、`ctx.on` 都落到 fiber disposer |
| inverse / accumulator `g` | 每 effect 的 disposer 列表；fiber.dispose | 产品额外 accumulator：`AgentLoop.FactoryOwnership` 自己 `Promise.all` 收 live agents，**平行于** fiber disposer |
| `Σ` / `get`/`set` | `ctx.get` / `ctx.provide` / `ctx.set`；`reflect.store` | **使用**。Service Definition 是 `Service` 子类 `super(ctx, key)`；Consumer 用 `inject` 数组。`ctx.get` 留给可选服务（postmortem 0001） |
| `d` inject | `plugin.inject` / `Fiber.inject` / `fiber._store` | **使用**。例：`tool-fs` inject `tools,fs,systemPrompt`；`AgentLoop.static inject` 五个核心服务。缺依赖则 fiber 留 `PENDING`（`missingServices` 把这教给模型） |
| `p` provide | `plugin.provide` + `ctx.provide`；同 realm 第二提供者抛 `already registered` | **使用且加产品约束**。capability seam 要求 Definition/Provider/Consumer 三角完整；动态包撞名时 `startHostHalf` 教模型先 `cordis_stop` |
| `e` apply | `fiber.apply` ← `plugin.apply(ctx, config)` | 函数插件 `export function apply`；类插件 constructor。混 default export 会丢 `inject`（已有 postmortem） |
| fiber / `θ` | `FiberState`: PENDING/LOADING/ACTIVE/FAILED/UNLOADING/DISPOSED | agent-loop 把 UNLOADING/DISPOSED/FAILED 当成不能接新生命周期。动态 Host 半失败则 **立刻 dispose**，不留 FAILED 纤维 |
| `ω` / target | `_refresh` 拼 `impl.fiber.uid` 元组当 epoch；`INACTIVE` = ⊥ | 产品不直接碰这些字段；preset 换 provider 靠 isolate + 服务替换走同一条 notify |
| isolate `Σ_iso` | `ctx.isolate(name, label)`；Loader `isolate:` 条目 | **产品级重用**：agent preset YAML 给每会话服务加 realm（`agent.cordis.yml` 多处 `isolate:`）。论文 §4 演算**无 realm**；dsh 的多 agent 同进程依赖这一层 |
| intercept `Σ_inter` | `ctx.intercept(name, config)`：把 config **merge 进插件 Config** | **扭曲**。论文 intercept 是 get 时的 metadata 幺半群；实现是配置拦截。dsh 几乎不当作 cross-cutting 访问控制来用（§6.3 那种） |
| notify / refresh | `ReflectService.notify` → `fiber._checkImpl` → `_refresh` | 服务出现/消失时 Consumer 自动 LOADING/UNLOADING。这是空间维在 dsh 里真正工作的部分 |
| L-Leave / `¬relied` | **不**在 fiber 状态机里单列。`provide` 的 inverse：`notify` 后 `await Promise.allSettled(fibers.map(f => f.await()))`，再删 self store | 依赖方 teardown 期间仍能读到服务——符合论文「拆卸期间值仍在」的意图，但是塞进 provide 的 inverse，不是 L-Unload 的 guard 前提 |
| L-Begin/Iter/Finish | `_reload` + `_execute` 驱动 generator；`epoch` 变则 async iterator 停 | dsh 插件很少写 async generator effect；多数是同步 `() => disposer` 或 `function*` yield 多个 disposer |
| inertia / 飞行中转移 | `fiber.inertia`；`_reload` 末若 epoch 变了链式 `_unload`，反之亦然 | 动态 `run` 用产品层 `pendingRequestFor` 防并发；与 fiber inertia 叠床 |
| O-Insert / `ctx.use` | 实现名是 **`ctx.plugin`**，不是论文的 `ctx.use` | boot 几乎不手写 `ctx.plugin`；走 Loader 条目。例外：`cordis-host-runner.requireGroup()` 编程挂 `cordis-dynamic`，再 `group.ctx.plugin(guardedPlugin)` |
| Loader 条目 | `id/url/isolate/intercept/config/disabled` | profile = 空根 + bundle patch + `cordis.patch.yml` + `--patch`。`disabled: !!js` 是本地修改 #18 |
| HMR | `vendor/hmr` | base bundle 挂模块 HMR；**web 面关掉模块 reload**（未测），改挂 config-only HMR 看 patch 文件 |
| waterfall | `EventsService` 的一种 dispatch | **论文没有这个产品用法**。dsh 把 `agent/pre-step`、`agent/request`、`llm/stream`、`tools/*` 做成必须 `next()` 的瀑布。这是扩展点，不是 coeffect |
| 系统边界 §6.1 | inverse 不检查；边界外当 `id_Γ` | session 追加、LLM 调用、shell/FS 副作用明确在边界外。dsh 另立 **Model-visible ⟺ logged**：模型看见的东西必须能从 log 重建，**不是**从 Γ 重建 |

---

## 3. 论文有、实现弱或没有的

含形式假设。

### 3.1 independence（Definition 19 / Theorem 40–42）

论文：非 LIFO 撤销、交错组件的时间保证，都靠「effect 的变换幺半群两两交换 + inverse 不被外效应改写」。观察等价 `≃` 只对 **经 coeffect 中介的片段** 放电。

实现：**没有检查器，没有测试断言交换。** `ctx.effect` 接受任意 inverse。绕开 context 的变异（关文件、杀进程、写 SQLite、append session）不在 `𝔐(e)` 里。dsh 的 HMR-safety 测试只证明「dispose 后注册消失」，不证明「与其他插件的 effect 交换」。

### 3.2 inverse 见证（`𝔈_Γ*`）

论文 Definition 8：`g(δ)=γ` 是作者义务。§5.1.1 明文 runtime 不查。Theorem 15：提升后 accumulator 回到原值当且仅当双侧逆。

实现：同。本地修改 #6 修的是 **重入/泄漏**（UNLOADING 时拒绝新 effect、setup 失败回滚），不是见证。

### 3.3 no-fail（§4.3.4 / Theorem 73）

论文：L-Raise 把失败记在纤维上，L-Begin 前提是 `Inactive(⊥)`，**失败纤维不从同一环境重入**。Confluence（Theorem 73）把失败排除为真正分歧。

实现偏离：

- `_reload` catch 后设 `_error`、epoch=`INACTIVE`，状态 FAILED。
- `Fiber.update()` **清 `_error` 再 restart**，可以从失败重入。
- `startHostHalf` 失败则 `await fiber.dispose()`，比论文更狠：不留 FAILED 纤维，但也因此没有「失败纤维挡在那里直到编排器退休」的演算对象。
- Loader 本地修改 #8：**候选应用失败则恢复旧插件/旧 config**。这是工程上补 no-fail，不是演算里的 L-Raise。论文假设编排步本身成功；dsh 让编排步可回滚。

### 3.4 LIFO vs Algorithm 1 ∘

论文内部已打架：Algorithm 1 写 `inverse ← value ∘ inverse`，又定义 `f ∘ g` 为「先跑 g 再跑 f」，再声称前置得到 LIFO。按该定义是 FIFO。演算 Definition 52 / Theorem 16 是 LIFO。

**Vendor 实际：**

- **单 effect 内部**：`disposables.push` + `splice(0).reverse()` 顺序 await —— **LIFO，对齐 Theorem 16**。
- **纤维卸载**：`_unload` 做 `await Promise.all(this._disposables.clear().map(...))`。`clear()` 虽 `reverse()`，但 `Promise.all` **并行启动**所有顶层 disposer。完成序是任意交错。这正是 Corollary 21 要 independence 才能保证的情况；实现默认就走这条路。
- `provide` 的 inverse 会 await dependents，所以 **服务键** 上的拆卸顺序大致对；同一纤维上的非 provide effect（定时器、listener、agent 事务）与 provide **并发**。

dsh 再加一层：`FactoryOwnership.dispose` 自己 `Promise.all` live agents。agent 不是 fiber 子节点意义上的 LIFO 子 effect。

### 3.5 演算无 realm，实现有 realm

§4.1 明文单共享 realm、provision 全局不相交。§3.2.3 / §5 的 isolate 是另一层。dsh preset 大量 `isolate:`，多 agent 同进程提供同名服务。**不能把 Theorem 59–73 直接读到带 realm 的 web/headless 树上。**

### 3.6 `notify_d` vs target view

Definition 26 按满足性翻转分类。实现 `_refresh` 按 **provider uid 元组**。换一个 ACTIVE 提供者：`σ ⊨ d` 仍真（neutral），但 epoch 变，纤维仍 unload/reload。dsh 换 LLM adapter / fs provider 走的是后一种。

### 3.7 观察等价 `≃` / `Γ_∞` 的 μ

实现里没有 `≃`。恢复是「跑 disposer」。session id、heap、生成名被忘掉，与论文 §3.3.2 的工程阅读一致，但没有形式对象。

### 3.8 Koishi 式开放生态拓扑

论文用 4000+ 社区插件证明「不同作者只靠 coeffect key 协调」。dsh 的插件几乎全是 **本 monorepo 内** 的 capability 三角；动态包是会话私有、vm 门禁、审批。空间维在「内部缝」上成立，在「开放插件市场」上尚未验证。

---

## 4. 实现有、论文没有的

这些是 **dsh/Cordis 产品词**，不要读回论文。

| 机制 | 在哪 | 相对论文 |
| --- | --- | --- |
| **capability seam**（Definition / Provider / Consumer） | `docs/architecture.md`、各 `packages/{llm,fs,shell,…}` | 论文只有 `(d,p,e)`。seam 是产品如何切包，不是演算对象 |
| **waterfall 必须 `next()`** | `vendor/cordis/src/events.ts`；dsh 用在 `agent/pre-step`、`agent/request`、`llm/stream`、`tools/pre|execute|post-execute` | 论文 cross-cutting 是 intercept metadata。waterfall 是事件链上的否决/改写，可短接 |
| **Session log / Model-visible ⟺ logged** | `packages/core/session` | 追加式、可持久化、fork/resume 的权威。卸载 tool 插件 **不** 删已写入的 `tool/call`。这是 emission，不是 revertible effect |
| **turn / step** | `agent-loop`：turn = 若干 step；step = 一次模型请求 + 其 tool | 纯产品控制流。与 fiber LOADING/ACTIVE 无关 |
| **dsh-scope / agent.ctx** | `packages/core/scope` | 同 realm 内按 ScopeKey 叠注册层。不是 isolate（那是服务存储分流） |
| **profile / bundle / patch 叠层** | `app-boot`、`dsh-base` | Loader Include 的产品包装。论文有 group/include，没有「空根 + 有序 patch 列表」这种发行格式。本地修改 #11 让后一条 patch 能改先插入的行 |
| **`!!js` 与 `disabled` 插值** | loader #15/#18 | 论文条目是字面 config。dsh 让 config 在 inject 激活后求值 |
| **Typert / JSON-RPC / ACP** | `packages/api`、`sdk`、`acp` | 进程外编排。论文空间维是地址空间内 coeffect |
| **sandbox / permission / approval** | `packages/guard`、`interaction` | 论文 §6.3 讨论过，Cordis 本身不提供；dsh 做成独立 seam |
| **invariants / 100% 单文件覆盖** | `packages/*/src/invariant.ts` | 工程门，不是 metatheory |

---

## 5. vendor 18 处本地修改相对论文 / 上游

分类：建工（不改语义）、加固（补论文假设）、语义偏离。

| # | 改动 | 相对论文 | 相对上游 |
| --- | --- | --- | --- |
| 1 | HMR 去掉 i18n YAML | 无 | 减依赖 |
| 2–5, 10, 13, 16, 17 | package.json / tsconfig / `.ts` specifier / tsdown / 类型擦除 / `src` files / `@deepseek-ai` rescope | 无（§6.4 语言选择仍是 TS） | 发布面 |
| 7 | JSDoc 加 `@param`/`@returns` | 无 | 注释 |
| **6** | **fiber 生命周期加固**：setup 前登记 wrapper；UNLOADING 拒绝新 effect；PENDING 可登记；失败回滚；async cleanup 对 owner 可见直到静默；子纤维先挂 disposer 再 `internal/plugin`；teardown 通知失败隔离；`update()` 返回 waterfall | 补 Algorithm 1 没写的重入洞；**不**把 `_unload` 改回顺序 LIFO。并行 `Promise.all` 仍在 | **行为变化**，论文「单次 armed dispose」被保留给公开 disposer，内部可 join |
| **8** | Loader/Include **事务式**调和：先导入新名再 dispose；失败恢复旧树；Group 并发启动后统一提交 | 论文 5.2.1 是「最少破坏」字段分派，**假设编排成功**（Theorem 73 no-fail）。此改把失败编排变成可逆，比演算强，也比「直接 L-Raise」更不像演算 | 行为变化 |
| **9** | HMR 精确监视单个 config 路径 | 论文 5.2.2 是模块图 HMR；config 文件是 dsh 产品需要 | 行为变化 |
| **11** | `applyEntryPatches` 导出；insert 后立刻进索引 | 论文 Include 无「空根 + 多层 sibling patch」。不改 mount 语义，改 patch 可达性 | 行为变化（上游 insert 行不可被同列表后 patch） |
| **12** | Include 子树变异串行化；HMR `ignoreInitial: true` | 修死锁。论文不讨论 reentrant group update | 行为变化 |
| **14** | Include 写入重试 / teardown drain | 持久化 `disabled`。论文 write-back 存在，无 Windows rename 细节 | 行为变化 |
| **15** | 延迟 `internal/config` 求值（port cordiverse#41） | 论文 config 在 apply 前绑定。延迟是为了 `!!js` 能看见 inject。条目仍是 fiber 的 config，但求值时机后移 | 行为变化，有上游 PR |
| **18** | 仅 `disabled` 元数据可 `!!js` | 论文 `disabled` 是布尔退休旗。表达式每次 mount 决策都求值 | 行为变化 |

**会不会打破论文假设？**

- #6/#8/#12/#15 是在 **imperative 宿主已经打破同步、无失败、无重入** 之后补洞。它们让实现更接近「总能 quiesce」，而不是更接近演算的原子规则。
- #6 **没有**修复 fiber 级并行 unload 对 independence 的依赖。
- #8 的回滚让「失败配置」不留下半套纤维，这比把失败记在 FAILED 上更干净，但也让 O-Insert 不再是演算里那种不可撤回的编排步。
- isolate/intercept 实现（含 #15 的 Include 声明 `EntryGroup.key`）仍是派生 context，对齐 Definition 27 derived realization。
- rescope 不改 `Symbol.for('cordis.*')`，跨副本仍认 context。

结论：18 处里没有「偷偷删掉 effect 跟踪」或「让 provide 不 notify」。偏离集中在 **失败/重入/配置求值**；时间维最硬的 LIFO 顺序在纤维边界上，上游就弱，本地修改没补上。

---

## 6. §1.2.2 harness 动机 vs dsh 实际

论文原文（§1.2.2）：*“A future harness may generate and deploy modifications to its own components while continuously serving requests.”* 没有人监督、修改频繁、重启会丢掉进程内状态、错误自修改可能毁掉恢复进程。

§8：*“a compelling direction for **future validation**”*；*“Applying Cordis in such a setting **would** validate…”*。反事实。

### dsh 实际的自演化面

活的路径：

1. **boot 组合**：profile 列出 bundle → Include patch → 用户 `cordis.patch.yml` / `--patch`。这是编排器改声明式配置，不是模型改自己。HMR/config watch 让 patch 热更新（web 面模块 HMR 关着）。
2. **`cordis_define`**：校验参数与 plain JS 语法，写入不可变 Package。**不** `apply`、不改 version 指针、不跑代码（`tool-cordis` + `DynamicCordisRegistry.define`）。
3. **`cordis_run`**：Host-only 则 `startHostHalf` → `group.ctx.plugin(guardedPlugin)`，挂在编程创建的 `cordis-dynamic` group 下；Client 半要人审批，工具立即返回 `awaiting-approval`/`starting`。
4. **`cordis_stop` / `undefine`**：`fiber.dispose()`，走普通 effect 回收。
5. **沙箱**：`node:vm` 只暴露 `ctx.get/on/provide/effect` 与 `harness.*`。文件注释自己写：**不是 containment**，host-realm 函数仍是逃逸通道。

不是 §1.2.2 的地方：

- **不能替换宿主脊柱。** `agent-loop`、`sessions`、`tools` 服务定义、Loader 本身不在动态包的替换集合里。撞 `already registered` 时要先停掉**先前的动态包**，不是停掉 dsh-base 行。
- **不是持续、少监督。** Client 要审批；Host 半有 guard；失败纤维被扔掉而不是让模型在损坏进程里自救。
- **不是「服务请求同时换组件」的无中断保证。** 动态包挂在 group 下，不影响别的 session 的 fiber；但本 session 的 in-flight tool 与模型上下文靠 session log，不靠 Γ 恢复。进程崩溃仍丢进程内状态——论文批评的 coarse-grained 重启，dsh 对 **核心包** 仍然靠重启（或整树 HMR）。
- **丢失动态包。** `missingPluginMessage`：进程重启后动态插件不在。时间可组合性救的是 **fiber 卸载**，不是 **进程重启**。§1.2.2 担心的「累积不可用」在核心升级路径上仍在。
- preset `cordis` 的人设是「作者写另一个 agent 的 composition」，编辑的是 YAML 平面，不是运行中替换 `dsh-agent-loop`。

所以：dsh 是 §1.2.2 的 **部分先行者**（模型可合成可卸载的 Cordis 组件，且 inverse 由 fiber 收），不是论文声称已验证的 self-evolving harness。把它写成「论文案例」是读者外推。

---

## 7. 评价：两套分数

| 维度 | 分 | 含义 |
| --- | --- | --- |
| **实现质量** | **8 / 10** | 作为插件化 agent 产品，源码是否严谨、可维护、可卸载 |
| **论文符合度** | **6 / 10** | 作为 §3–§5 模型的实现/验证，假设与保证是否落地 |

### 实现质量 8 的理由

加分：everything-is-a-plugin 不是口号——`dsh-base` 的 session、llm、agent-loop、tools 都是 Loader 行；注册经 `ctx.effect`；Consumer 用 `inject` 等服务；preset 用 isolate 做每会话缝；registry 有 HMR-safety 测试；动态包失败不留纤维；Loader 事务回滚、Include 串行化、UNLOADING 拒登记，都是生产级生命周期。`tool-fs` 这类 Consumer 只谈 `ctx.fs`，不碰 loop。session log 与 turn 状态机在产品意义上是清楚的。

扣分：纤维级 `Promise.all` unload；`FactoryOwnership` 再并行一层；vm 沙箱自承不是 containment；web 模块 HMR 因未测而关掉，热替换核心包的故事不完整；`intercept` 几乎闲置。未到 9：自演化仍是侧舱，不是宿主可在线替换。

### 论文符合度 6 的理由

加分：Table 2 的主干在 vendor 里找得到——`effect`/`provide`/`inject`/`fiber.state`/`isolate`/`notify`/`inertia` 互链、Loader 条目、HMR。dsh **使用** 这些原语，没有另写一套插件生命周期。Koishi 才是论文案例；dsh 作为「同一元框架上的第二个应用」在表达力上支持 §5.3 的「general」主张，但论文没写它。

扣分：independence / 见证 / 顺序 LIFO / no-fail / 无 realm 演算，五条形式假设在实现里都软。dsh 最大的产品不变量（session log、waterfall、seam、turn/step）论文没有，也不能从 `(d,p,e)` 推出来。§1.2.2 未被兑现。本地修改让 Loader 比论文更事务化，纤维 unload 比论文更并行——两个方向都离演算更远。

**不要把 8 读成「很符合论文」，也不要把 6 读成「实现差」。**

---

## 8. 可被其他模型反驳的主张

1. **`Fiber._unload` 的 `Promise.all` 使 dsh 默认走 Corollary 21（需 independence），而非常用路径 Theorem 16（无条件 LIFO）。** 反驳点：`clear().reverse()` 的启动序 + 同步 disposer 可能在实践中仍是 LIFO；`provide` inverse 的 `await dependents` 可能足以覆盖论文关心的 coeffect 键。需要：一个两插件、异步 disposer、无声明依赖、卸载后共享可变状态损坏的复现。

2. **`cordis_define`/`cordis_run` 不是活的 §1.2.2 自演化。** 反驳点：Host-only 路径无审批、fiber.dispose 可在不重启进程的情况下换包，已满足「generate and deploy modifications to its own components」。需要先约定「own components」是否包含 `dsh-agent-loop` / `dsh-session`。

3. **论文 intercept ≠ Cordis `ctx.intercept`。** 反驳点：Table 2 把 `intercept(k,ν)` 映射到 `ctx.intercept`；Config merge 可视为 metadata 幺半群的一种。需要：指出 get 路径是否把 intercept 表喂给 provider 函数（`reflect.ts` 的 get 走 isolate→store，**不**把 intercept 传入值）。

4. **dsh 的 session log 是对论文时间维的有意不实现，不是缺陷。** 反驳点：卸载后模型仍能从 log 看见已删工具的调用，违反「completely revert the shared environment」。这取决于环境是否包含「模型上下文」。论文 §6.1 会把 log 划到边界外；dsh 把它划成另一套权威。

5. **18 处本地修改没有打破 Table 2 的核心对应，只打破了 §4.3.4 / Theorem 73 的 no-fail 编排模型。** 反驳点：#6 的 UNLOADING 拒登记改变了「PENDING/LOADING 仍可登记」的惯性故事；#8 回滚使 O-Insert 可逆，演算的编排步不再嵌入。需要逐条对照 Algorithm 4–5 与当前 `fiber.ts` 控制流。

---

## 附录：抽样插件如何登记 effect

- `tool-fs`：`inject` 三个服务；`apply` 调 `ctx.tools.register`。`ToolsService.register` → `ScopedLayers.effect` → `ctx.effect(function* { … yield undo })`。纤维卸掉则工具名从层上消失。
- `AgentLoop`：`extends Service`，构造即 `provide('agentLoop')`；另 `ctx.effect(() => () => ownership.dispose())` 与 `ctx.effect(() => ctx.agents.setFactory(this))`。
- `tool-cordis`：`ctx.effect(() => ctx.cordisInspect.register(provider), label)`；工具本身走 `tools.register`。
- 动态 Host 半：sandbox 求值出 `Plugin` → `guardedPlugin` → `group.ctx.plugin`。模型可 `provide`/`effect`/`on`；停则 group 子纤维 dispose。
)