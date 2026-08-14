# dsh 源码 vs Cordis 论文（GPT 5.6 Sol）

三层分开：**论文形式模型 ≠ vendor Cordis 元框架 ≠ dsh 产品**。Koishi 是论文点名的生产案例（§5.3）；§1.2.2 / §8 的 self-evolving harness 是动机与未来验证，不是声称 dsh 已经是那个案例。本文件只根据论文文本、`vendor/` 源码、`packages/` 源码对照，不依赖其他模型的交叉评审。

**分数（先给，理由在 §7）**

| 轴 | 分 | 一句话 |
|---|---|---|
| dsh **实现质量** | **8 / 10** | 作为 Cordis 上的产品，插件树、seam、session log、生命周期硬化都认真；不是论文演算的逐条实现。 |
| **论文符合度** | **6 / 10** | vendor 核心大致是 §5 的工程实现；形式假设（inverse witness、independence、Algorithm 1 顺序 ∘、L-Unload 先排干再回收）未被机械执行；dsh 还叠了一层论文没有的产品纪律，并关掉了论文当作一等公民的 HMR。 |

最尖锐的错位：**fiber 级 sibling dispose 是 `Promise.all` 并发，不是 Algorithm 1 的顺序 ∘；L-Unload 等待嵌在 `ctx.provide` 的 inverse 里；`cordis_define`/`cordis_run` 不是随产品发布的连续自演化。**

---

## 1. 阅读覆盖

### 论文

权威文本：`/tmp/cordis-research/paper.txt`（2026-08-13 草稿）。精读：

- §1.1 两轴；§1.2.1 VSCode 对照；**§1.2.2 self-evolving harness（动机）**；§1.2.3 粗粒度 workaround；§1.3 贡献清单
- §3.1 revertible effects（inverse、accumulator、LIFO / Theorem 16）；§3.1.3 independence；§3.2 reactive coeffects（spec / notify / isolate / intercept）；§3.3 统一 context 与 observational equivalence
- §4.1 component `(d, p, e)` 与 fiber；§4.3.2 iteration；§4.3.3 asynchrony / inertia；**§4.3.4 Failure / L-Raise**；§4.4 metatheory（confluence 排除 failure）
- **§5 全文**：Table 2 映射；Algorithm 1–7；§5.2 loader / HMR；**§5.3 Koishi**
- §6.1 system boundary；§6.2 service multiplexing；§6.3 sandboxing
- **§8**：未来验证指向 §1.2.2，明确 Koishi 是已有案例

未逐行核证明正文（§4.4 各定理证明）；对实现对照够用的是定义、算法、Table 2、失败规则、边界讨论。

### vendor Cordis（元框架）

`vendor/README.md`：cordis `4.0.0-rc.7` pin `56b3d4f725681cf4556c1a8695a709cc3b6eed74`；**18 条本地修改**。读过：

| 路径 | 对照点 |
|---|---|
| `vendor/cordis/src/fiber.ts` | `Fiber` / `FiberState` / `effect()` / `_reload` / `_unload` / epoch / inertia |
| `vendor/cordis/src/context.ts` | `isolate` / `intercept` / `extend` |
| `vendor/cordis/src/reflect.ts` | `provide` / `get` / `set` / `notify` |
| `vendor/cordis/src/registry.ts` | `ctx.plugin` / `inject` 解析（论文 `ctx.use`） |
| `vendor/cordis/src/events.ts` | emit / parallel / serial / bail / **waterfall** |
| `vendor/cordis/src/service.ts` | class plugin → `provide` |
| `vendor/cordis/src/utils.ts` | `DisposableList.clear()` 反转 |
| `vendor/loader/src/index.ts` | Loader、`internal/config` 惰性解析、entry↔fiber |
| `vendor/loader/src/config/{entry,group,isolate,tree}.ts` | 配置调和、realm、delimiter |
| `vendor/include/src/index.ts` | patch 层、串行化、持久化写（本地修改主战场） |
| `vendor/hmr/src/index.ts` | 模块/配置监视（本地修改 1、9、12） |

### dsh 产品

`docs/architecture.md` 只作地图。源码抽样：

| 包 | 为什么读 |
|---|---|
| `packages/boot/app-boot/src/{index,profile}.ts` | profile / bundle / patch 层如何变成 Loader 树 |
| `packages/bundle/{base,web-app,headless}/cordis.patch.yml` | 真正启动的行；HMR 开/关；host-runner 是否在树里 |
| `packages/core/agent-loop/src/index.ts` | `static inject`、`ctx.effect`、**fiber 外的 `FactoryOwnership`** |
| `packages/core/tools/src/index.ts` | `tools.register` → `ScopedLayers.effect` → `ctx.effect` |
| `packages/core/session/src/index.ts` | append-only session log（论文无此对象） |
| `packages/core/scope/src/{index,store}.ts` | 每 agent 作用域层，不是 isolate realm |
| `packages/shell/shell/src/index.ts` | capability seam 的 Service Definition |
| `apps/cli/config/agent-presets/standard/agent.cordis.yml` | preset 里 **必须** `isolate` 的服务行 |
| `packages/extensions/{tool-cordis,cordis-host-runner}/src/**` | `cordis_define` / `cordis_run` / vm sandbox / `cordis-dynamic` group |

未穷尽所有 seam 包；shell / tools / session / agent-loop / boot / extensions 足够判断「插件怎么挂 effect」和「自演化是否活」。

---

## 2. 对照表：论文概念 → Cordis 符号 → dsh 是否使用 / 如何扭曲

论文 Table 2 是 vendor 映射的权威。dsh 列只写产品是否真正走这条原语、还是另起一套。

| 论文 | vendor 符号 | dsh |
|---|---|---|
| Γ∞ / 统一 context | `Context`（Proxy，`ctx[key]`） | 全面使用。插件通过 declaration merging 扩 `Context`。 |
| 𝔈Γ / `effectΓ` | `ctx.effect(callback)`；generator 即 𝔈Γiter | **纪律**：`AGENTS.md`「Registrations are effects」。抽样：`AgentLoop` 用 `ctx.effect` 挂 factory 与 teardown；`tools.register` 经 `ScopedLayers.effect` 再进 `ctx.effect`。 |
| inverse / accumulator φ | effect 返回的 disposer；fiber 上 `_disposables`；子 fiber 的 `dispose` 挂在父 fiber 的 effect 上 | 同左。**不检查** inverse 是否真是左逆（论文 §5.1.1 也承认）。 |
| 𝑑 inject | `fiber.inject` / plugin `inject` / `static inject` | 硬依赖走 `inject`（如 `AgentLoop.static inject = ['agents','sessions','llm','tools','systemPrompt']`）。可选依赖走 `ctx.get`（产品 postmortem 纪律，论文只有「声明才可访问」）。 |
| 𝑝 provide | `ctx.provide` / `new Service(ctx, name)` | seam 的 Service Definition 几乎都是 `Service` 子类，构造即 `provide`。同一 realm 第二份 `provide` **抛错**（exclusive binding，见 §4）。 |
| 𝑒 apply | plugin `apply` 或 class 构造 + `[Service.init]` | 两种形式都有；混用会丢 `inject`（产品有专门 postmortem）。 |
| fiber ⟨𝑑,𝑝,𝑒,𝜋,𝜎,𝜏,𝜃⟩ | `Fiber`；`uid`；`parent`；`state`；`inertia`；`store` ≈ 已提交视图 | 每个 Loader 行一个 entry fiber。动态包是 `cordis-dynamic` group 下的 **程序化** `ctx.plugin()`，不是 YAML 行。 |
| 𝜃 生命周期 | `PENDING/LOADING/ACTIVE/FAILED/UNLOADING/DISPOSED` | 产品直接读 `FiberState`（agent-loop 拒绝在 UNLOADING/DISPOSED/FAILED 上开新 agent）。 |
| isolate / intercept | `ctx.isolate` / `ctx.intercept`；Loader `isolate:` / `intercept:` | **preset 强制**：agent-plane 服务行必须带 isolate realm，否则污染根 realm。这是产品编排规则，不是论文演算的一部分。 |
| notify / refresh | `ReflectService.notify` → `fiber._refresh` → epoch digest（provider uid 拼接） | 用。provider 换成新 fiber 会改 epoch → 依赖方 unload/reload。 |
| Loader 调和 | `Entry.update` / Group keyed diff / Include patches | **扭曲成多层 patch**：空根 + bundle patches + profile `cordis.patch.yml` + `--patch`。论文是一份声明式配置；dsh 是有序 overlay。 |
| HMR | `@deepseek-ai/cordis-plugin-hmr` | **base 插入、web/headless 关掉**。论文把它当 loader 一等能力；产品面默认不用模块 HMR。 |
| Koishi plugin | 论文：component 的领域词 | dsh 也叫 plugin，但是 **agent harness 领域**（tools、session、loop），不是 IM bot。 |
| §1.2.2 自演化 | 论文未实现 | `cordis_define`/`cordis_run`：**活的，但是 opt-in、进程内、审批门、重启丢失**。见 §6。 |
| waterfall | Cordis `EventsService` 的一种 dispatch | **论文正文不讨论**。dsh 把它做成产品扩展点（`agent/pre-step`、`agent/request`、`llm/stream`、`tools/*`、`fs/*-intent`）。短路由过 `next()` 是 dsh/Cordis 产品语义。 |
| session log / turn/step | 无 | **纯产品**。模型可见 ⟺ 已记录；turn/step 是 agent-loop 的会话时钟，不是 fiber 生命周期。 |
| capability seam | 论文 §6.2 讨论 exclusive vs broker；演算只有 keyed coeffect | dsh 把 seam 做成 **三角色纪律**（Definition / Provider / Consumer），默认 exclusive `provide`。 |

---

## 3. 论文有、实现弱或没有的（含形式假设）

### 3.1 Inverse witness（𝔈Γ\*）

论文：每个 effect 带左逆；`𝑔 ∘ 𝑓 = id`（单向）；运行时 **不验证** witness（§5.1.1），义务在作者，边界在 §6.1。

实现：`ctx.effect` 只收集函数。磁盘、子进程、网络、模型 HTTP 大多在边界外，inverse 至多是「注销监听 / 杀进程 / 关句柄」。dsh 的 HMR-safety 测试要求 **注册可被 fiber.dispose 拿掉**，这是工程上对「context 内效应」的抽检，不是对 𝑔(𝑓(γ)) ≃ γ 的证明。

**符合度：论文自己就没要求运行时检查；dsh 用测试补了一截，仍不是形式保证。**

### 3.2 Independence

论文：LIFO（Theorem 16）不需要 independence；非 LIFO 交错卸载才需要。Observational equivalence ≃ 给 effects 提供 independence（§3.3）。

实现：没有 ≃，没有 independence 检查。跨组件卸载靠「provider 离开 ACTIVE → notify 依赖方」。同 fiber 内 sibling 顶层 effect 在 `_unload` 里 **并发**（见 3.3），这比顺序 ∘ **更需要** independence，而运行时并不检查。

### 3.3 Algorithm 1 的 ∘ 是顺序 LIFO；fiber `_unload` 不是

Algorithm 1：`inverse ← value ∘ inverse`，再 `ctx.dispose ← dispose ∘ ctx.dispose`。顺序、LIFO、单链。

`fiber.effect()` **内部**：`disposables.splice(0).reverse()` 后 `.then` 串起来 —— 这才是 Algorithm 1。

`Fiber._unload`：

```675:686:vendor/cordis/src/fiber.ts
  private async _unload() {
    await Promise.all(this._disposables.clear().map(async (dispose) => {
      try {
        await composeError(async (info) => {
          await Promise.resolve()
          info.error = new Error()
          await runDisposable(dispose)
        }, this._runner.getOuterStack)
      } catch (reason) {
        this.ctx.logger.error(reason)
      }
    }))
```

`DisposableList.clear()` 返回 **反转后的数组**（登记顺序的逆），但随即 `Promise.all`：**顶层 sibling 同时开始**。论文 §5.1.3 自己写了「fiber.dispose initiates a fiber's effects concurrently」——所以这是 **§5 实现叙述 vs Algorithm 1 伪代码** 的裂缝，不是 dsh 私自改的。本地修改 6 还把并发 teardown 变得可 join，离「单链 ∘」更远。

同步 generator 的 `_execute` 循环 **不看 guard/epoch**；只有 async iterator 在 `next()` 前查 `runner.epoch`。Algorithm 1 的 `while guard()` 对同步 𝔈Γiter **缺了**。

### 3.4 L-Unload 的「先排干依赖，再跑 inverse」

Algorithm 5 Line 25：`await all(notify(...).map(f => f.await()))`，**整段 recovery 之前**。论文强调 wait 不能放进正在被等待的 inverse 里。

实现：`notify` 在离开 `ACTIVE` 时就会触发依赖方 `_refresh`（可能并发开始他们的 unload）。真正的 `fiber.await()` 排干在 **`ctx.provide` 的 inverse 内部**：

```297:303:vendor/cordis/src/reflect.ts
      return async () => {
        delete this.store[key]
        const fibers = this.notify([name])
        await Promise.allSettled(fibers.map(fiber => fiber.await()))
        // ensure self access before dependencies cleanup
        delete this.ctx.fiber.store![name]
      }
```

非 `provide` 的 sibling effect 与这段 wait **并行**。依赖方仍可能撞上「provider 已 UNLOADING、别的资源已经拆了、provide 的 wait 还没结束」。这是形式规则 L-Unload 在工程上的最大缺口。

### 3.5 Failure / no-fail

§4.3.4：成功规则假定 effect 成功；L-Raise 把失败送进 UNLOADING，到达 `Inactive(ξ)`，**不能从错误结果再 L-Begin**。Confluence（Theorem 73）把 failure 排除在外。

实现：apply 抛错 → log → `_error` → `FAILED`；inverse 抛错 → `logger.error` 吞掉，unload 继续。这接近「失败也要回收」。但 epoch 在失败后被打成 `INACTIVE`；之后若依赖 notify 再次 `_refresh`，**可以再 `_reload`**。论文的「失败即证明 apply 在该环境下不健全、不要重试」没有被执行。

「no-fail」作为 metatheory 假设：**实现明确允许失败**，并用日志隔离；安静状态在 FAILED 纤维上会分叉（论文也承认这一点）。

### 3.6 HMR 与「不重启」的时间轴

论文：HMR 是 revertible-effect 在模块层的应用；Koishi 开发期靠它。

dsh：`dsh-base` 插入 `@deepseek-ai/cordis-plugin-hmr`；**web-app 注释「TODO: Re-enable shared HMR for Web」后 `disabled: true`；headless 同样关掉**。用户 patch 层仍可热更（Include + 本地修改 9/12），但 **插件源码 HMR 不是产品默认路径**。进程重启仍是粗粒度 workaround（§1.2.3）；session persistence 用来跨进程保住 Γ 装不下的状态。

### 3.7 自演化、沙箱、多路复用

§1.2.2 / §8：连续、少人监督、组件级替换。dsh 现状见 §6 —— **弱**。

§6.3：语言级 inject 不够，需要外部沙箱。host-runner 的 `node:vm` **自己写明不是 containment**（host 闭包可逃逸）。

§6.2 broker / rolling update：dsh 默认 **exclusive `provide`**，第二份同名同 realm 直接抛。seam 用换 Provider 插件来切实现，不是运行时 broker。

---

## 4. 实现有、论文没有的

这些是 **dsh/Cordis 产品词**。除非论文用了同一词，不要当成形式模型的一部分。

| 机制 | 干什么 | 和论文的关系 |
|---|---|---|
| **Capability seam** | Definition / Provider / Consumer 三角；换一个 Provider 带动整条工具链 | 比 keyed coeffect 更重的产品架构。接近 §6.2 exclusive binding + 人工编排，不是演算对象。 |
| **Waterfall** | `next()` 委托；不调就短路 | Cordis 事件模式。论文的 intercept 是 **读时 metadata**，不是请求管道包装。dsh 用 waterfall 做审批、prompt、工具执行、fs intent。 |
| **Session log** | append-only `SessionEvent`；`deriveMessages()` | 模型可见性的权威源。论文的 Γ 是进程内 context；log 是 **跨重启、可分叉** 的另一条时间轴。 |
| **Model-visible ⟺ logged** | 运行时不变量 | 论文没有「模型」。这是 harness 对 LLM 的纪律。 |
| **Turn / step** | 一次模型请求+工具 = step；若干 step = turn | agent-loop 时钟。和 fiber LOADING/ACTIVE 正交：loop 插件可以一直 ACTIVE，而 turn 开开关关。 |
| **dsh-scope / ScopedLayers** | 每 agent 一层工具/prompt 注册 | 不是 isolate realm。Realm 隔离 **服务实例**；scope 隔离 **同一服务内部的条目**。论文只有 realm。 |
| **Profile / bundle / patch overlay** | 空根上叠 patch 列表 | Loader 配置调和的产品化。本地修改 11：后插入的行必须能被后 patch 打到。 |
| **`!!js` / 惰性 `internal/config`** | 注入就绪后再求值配置 | 论文有 config 字段调和；没有「等 inject 再插值」。本地修改 15/18。 |
| **FactoryOwnership**（agent-loop） | 在途 agent / startup 与 fiber 并行的所有权 | 论文假设组件效应都进 Γ。进行中的 turn 不是 context mutation，dsh 另建事务机，再用一个 `ctx.effect` 把它挂上 fiber。 |
| **HMR-safety / package invariant 门** | dispose 后注册必须消失 | 工程上逼近「注册即 effect」，论文没有测试门。 |
| **Typert / ACP / JSON-RPC** | 对外协议 | 论文范围外。 |

---

## 5. vendor 18 处本地修改相对论文 / 上游的偏离

编号与 `vendor/README.md` 一致。问的是：**是否打破论文假设**，不是是否合理。

| # | 改动 | 对论文 / 上游 |
|---|---|---|
| 1 | HMR 去掉 i18n YAML | 无语义。不 vendor `unyaml`。 |
| 2 | 所有 `package.json` 再生 / private / files | 发布面。演算无关。 |
| 3 | `tsconfig` 再生 | 构建面。 |
| 4 | 相对导入改 `.ts` | 构建面。 |
| 5 | 自有 `tsdown.config.ts` | 构建面。 |
| **6** | **fiber 生命周期硬化**：setup 前登记 wrapper；setup 同步失败回滚；UNLOADING 禁止新 effect；PENDING 可有 observer 登记的 effect；teardown 通知失败隔离；`Fiber.update()` 返回 waterfall | **最贴近演算、也最偏离 Algorithm 1 理想化**。堵住重入洞，使并发 dispose 可 join。论文算法几乎不谈重入。**不打破**「卸载要回收」；**削弱**「单链顺序 ∘」。 |
| 7 | JSDoc 加厚 | 注释。 |
| **8** | **Loader/Include 事务式调和**：先 import 再 dispose；失败恢复旧插件；Group 并发启动后按结果撤销 | **加强** §5.2「调和到达最终配置」。论文靠 Theorem 73 安静状态；实现给失败路径加回滚。上游更「直接应用」。 |
| **9** | HMR 精确配置监视 + 失败事件 | 工程。不改模块分类 Algorithm 8–10 的核心。 |
| 10 | erased import 标记 | TS/Node 面。 |
| **11** | `applyEntryPatches` 导出；**insert 后立刻进索引** | 论文没有 patch overlay。对 dsh 组合是正确性修复；对上游是行为变化（原先后插的行静默打不中）。 |
| **12** | Include 子树变异串行化；HMR `ignoreInitial` | 修死锁。论文假设调和不重入。**补上论文没写的调度假设**。 |
| 13 | `writeTask` 类型 | 类型。 |
| **14** | Include 持久化写重试 / teardown drain | Windows 句柄。论文 §6.1 边界外的文件系统。 |
| **15** | 惰性 `internal/config`（port cordis#41） | 论文 Algorithm 4 在实例化时绑 config。实现：**inject 激活之后**才解析。空间轴更诚实（配置表达式可读服务）；时间轴上 config 不再是加载瞬间的纯值。 |
| 16 | cordis `files` 含 `src` | 发布面。 |
| 17 | `@deepseek-ai` rescope | 名字。运行时 `Symbol.for('cordis.*')` 未改。 |
| **18** | `disabled: !!js` 每次挂载都求值 | 论文 `disabled` 是静态字段。实现让它成为 **对 loader context 的 coeffect**。只有这一个元数据字段可插值。 |

**结论：** 1–5、7、10、13、16、17 不碰语义。6、8、11、12、15、18 是真偏离；方向几乎都是 **让 Loader 在失败、重入、overlay 下仍能停稳**，而不是放松时空可组合性。没有一条把「注册不是 effect」合法化。最大的形式裂缝（并发 `_unload`、L-Unload wait 位置）是 **上游 Cordis v4 就有的**，本地修改 6 把它硬化而不是引入。

---

## 6. §1.2.2 harness 动机 vs dsh 实际

论文 §1.2.2：未来 harness **生成并部署对自己组件的修改，同时持续服务请求**。没有时间可组合性 → 每次自修改都要全进程重启、丢掉进程内状态、打断面上任务，错误修改可能毁掉恢复所需的进程。没有空间可组合性 → 依赖方只能 ad hoc 适应，代码替换会静默弄坏依赖。§8：这是 **future validation**，Koishi 才是已有案例。

dsh 实际：

1. **组合是 Cordis 的。** 一切皆插件；boot 是 Loader + Include patch；preset 用 isolate；卸载走 fiber.dispose。这已经比 VSCode 式「关扩展要重启 host」更接近论文对 plugin system 的诊断。**这是 Koishi 同款用法：领域词汇建在元框架上。**

2. **`cordis_define` / `cordis_run` 是活的，但不是默认产品。**
   - Host：`@deepseek-ai/dsh-cordis-host-runner` **在 web-app bundle 里**（`cordis-host-runner` 行）。
   - 模型工具：`@deepseek-ai/dsh-tool-cordis` **不在任何随产品发布的树里**（`docs/tool-catalog.md` 写明 deliberate opt-in）。headless 默认没有。
   - Client：`cordis-client-runner` + `ui-cordis` 在 web 树里，服务审批/卡片，不把 define/run 工具塞给模型。

3. **一次 run 在做什么。** `evaluateHostCode` 在 `node:vm` 里跑明文 JS → `startHostHalf` → `group.ctx.plugin(guardedPlugin(...))`，挂在程序化的 `cordis-dynamic` group 下。成功则真实 `apply` 进共享 runtime（可 `ctx.provide` / `registerTool`）。`cordis_stop` / retract 走 `fiber.dispose()`。**时间轴上，动态包的 context 内效应会按 fiber 回收。** 这是论文机制的真用法。

4. **为什么还不是 §1.2.2。**
   - 不是连续、少人监督：Client 半要人批；Host 半也不是无人值守的组件部署。
   - 不是持久组件：定义在内存；文案写明 DSH 重启即丢失。
   - 不能原地改：`cordis_define` 只追加不可变 Package；替换要先 `cordis_stop`（同名 `provide` 会撞）。
   - 沙箱不是隔离：vm façade 白名单 + 教学错误；「host-realm helper functions remain an escape route」。
   - 动态包加的模型可见工具靠 **session 请求头 / log** 通知模型，不是靠 coeffect notify。
   - 进行中的 turn 不在 Γ 里：loop 另有 `FactoryOwnership`；自修改不会按论文那样「零丢失进程内任务状态」——会话状态在 log/SQLite，进程内 loop 状态仍会断。

**一句话：** dsh 证明了「agent harness **可以**建在 Cordis 上，并且可以选择把模型生成的插件挂进同一棵 fiber 树」。它 **没有** 证明 §8 要的「持续自演化 + 完全恢复 + 频繁拓扑变化下的依赖协调」已经发生。把 dsh 写成论文案例是误读；把 `cordis_*` 写成死代码也是误读。

---

## 7. 对「dsh 实现得怎么样」的评价

两套分数，不要混。

### 实现质量：**8 / 10**

加分：

- 插件纪律真实落地：抽样插件把注册放进 `ctx.effect`；工具层 `ScopedLayers.effect` 把作用域变异编成 generator inverse。
- Loader 产品化完整：profile/bundle/patch、`!!js`、失败回滚、Include 串行化——这些本地修改有测试（app-boot、built-bin e2e）。
- 产品不变量比论文严：HMR-safety、package invariant、model-visible ⟺ logged、misconfiguration fails loud。
- agent-loop 把「纤维生命周期」和「在途 turn」拆开，避免假装一次 LLM 调用是 context mutation。
- seam + isolate preset 让多 agent 同进程而不撞服务名——这是 Koishi 式空间可组合在 harness 里的用法。

扣分：

- 产品面关掉模块 HMR；「不重启改插件」主要留给开发者/用户 patch，不是默认运行时故事。
- 自演化工具链完整但默认不装；vm 不是 sandbox。
- `FactoryOwnership`、session log、waterfall 管道使「什么算一次可逆效应」对作者仍然是纪律问题。
- fiber `_unload` 并发 + provide 内 wait，复杂重入靠本地修改 6 补，而不是靠简单 LIFO 链。

8 分 = 强的预发布产品基础，不是无缺陷形式实现。

### 论文符合度：**6 / 10**

拆开看：

| 切片 | 约分 | 说明 |
|---|---|---|
| vendor 对 §5 核心库 | 7.5 | Table 2 对得上；inject/provide/notify/isolate/inertia 是真的。Algorithm 1 / L-Unload 在并发与 wait 位置上滑了。 |
| vendor 对 §5.2 loader/HMR | 7 | 调和、realm delimiter（Algorithm 7）在；dsh 的 overlay/事务是超集。HMR 引擎在，产品默认关。 |
| dsh 对「一切皆 component」 | 8 | 真的。loop 也是插件。 |
| dsh 对形式假设（independence / inverse / 顺序 ∘ / 失败不重试） | 4 | 作者义务 + 测试抽检；无机械执行。 |
| dsh 对 §1.2.2 / §8 | 3 | 活的 opt-in 原型，不是已交付的自演化案例。 |

综合 6：诚实说法是 **「dsh 是 Cordis 上的 Koishi 类应用框架，外加一块未默认启用的自修改工具」**，不是论文演算的 reference implementation，也不是 §1.2.2 的验证实验。

---

## 8. 可被其他模型反驳的主张

1. **`Fiber._unload` 对顶层 sibling 使用 `Promise.all`，因此同纤维卸载不是 Algorithm 1 的顺序 ∘；这比顺序 LIFO 更强地依赖未检查的 independence。** 反驳点：论文 §5.1.3 已承认并发；每条顶层 effect 内部仍是 LIFO；`clear()` 的 reverse 只影响谁先 *被调度* 而不是谁先 *结束*。

2. **L-Unload 的依赖排干在 `ctx.provide` inverse 内（`await Promise.allSettled(fiber.await())`），不在 Algorithm 5 Line 25 的「全部 recovery 之前」。** 反驳点：离开 ACTIVE 的 `notify` 已同步启动依赖方 unload；实践中依赖方会先于 provider inverse 开始；非 provide 效应并行是有意的。

3. **随产品发布的 web/headless 树不包含 `dsh-tool-cordis`，因此默认 dsh 进程不能被模型 `cordis_define`/`cordis_run`。** 反驳点：web 已装 host-runner + client-runner + ui-cordis；用户/示例 patch 一行就能打开工具；「未默认启用」≠「未实现」。

4. **web 与 headless 关掉 base 的 HMR 行，所以论文当作一等公民的模块热替换不是 dsh 产品默认行为。** 反驳点：用户 `cordis.patch.yml` 仍可热更（Include + 本地修改 9）；CLI 在某些路径会 `loader.create` HMR；「产品面 disabled」不等于「代码路径死了」。

5. **同步 generator effect 在 `_execute` 里不咨询 Algorithm 1 的 guard，因此 L-Divert / 迭代边界中断对同步 𝔈Γiter 不成立。** 反驳点：插件 `apply` 极少是长同步 generator；真正的中断在 fiber epoch + async iterator；同步路径是退化情况。

---

## 附录：抽样插件如何登记效应（证据）

- `AgentLoop`：`static inject` 五服务；`super(ctx, 'agentLoop')` → `provide`；`ctx.effect(() => () => this.ownership.dispose())` 与 `ctx.effect(() => ctx.agents.setFactory(this))`。
- `dsh-tools.register`：`this.layers.effect(this.ctx, layer => layer.tools.insert(...), { label: 'tools.register()' })`，inverse 删条目。
- `tool-cordis.apply`：`inject = ['tools','systemPrompt','dynamicCordisRunner','cordisInspect']`；inspect provider 用 `ctx.effect(() => ctx.cordisInspect.register(...))`；工具经 `ctx.tools.register`。
- `startHostHalf`：`group.ctx.plugin(guardedPlugin(plugin))`；失败则 `fiber.dispose()` 再抛，不留 FAILED 纤维在 group 上（比论文 FAILED-仍-installed 更干净）。
- `standard` preset：服务行必须 `isolate:`，否则 `dsh-agent-presets` 拒装——这是空间轴的产品强制，不是 Loader 默认。
