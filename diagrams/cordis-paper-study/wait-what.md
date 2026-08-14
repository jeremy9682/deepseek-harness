# Wait — what is this paper?

Give a little context first. Then explain the system. The prose follows ASD-STE100 Simplified Technical English. Technical names stay in English after one introduction.

This note is not the paper. This note is not the Cordis library. This note is not the DeepSeek Harness product.

## Context

Software often builds a large system from small parts. Static composition fixes the parts before the program runs. Dynamic composition loads, unloads, and reconfigures parts while the program runs.

Plugin hosts and agent harnesses need dynamic composition. Many hosts restart a process to unload a part. A restart drops process-local state. Container orchestrators compose services, not in-process parts.

This paper gives a formal model for in-process dynamic composition. The authors are Yifan Shi, Wei Zhang, and Tianyi Cui. The draft date is 13 August 2026. The draft has 88 pages.

## Three layers

Keep these three objects apart.

1. **Paper.** A programming paradigm and a calculus. The paper names the paradigm *spatiotemporal composability*.
2. **Cordis.** A TypeScript meta-framework. Section 5 implements the calculus. Section 5.3 validates Cordis with the Koishi chatbot framework.
3. **DeepSeek Harness (dsh).** An agent product in this repository. The product uses a vendored Cordis. The paper does not name dsh. Section 1.2.2 and Section 8 treat a self-evolving agent harness as motivation and as future validation. They do not claim a completed case study on dsh.

The word `waterfall` does not occur in the paper. Do not import dsh session-log rules into the calculus.

## Ubiquitous language

Use each term below with one meaning.

- **context.** The first-class runtime object that holds state, an accumulator, and a coeffect table. The paper writes `Γ` and then `Γ_∞`.
- **effect.** A context transformation. The function returns a new context and an *inverse*.
- **inverse.** A function that undoes one effect at the state where the effect ran.
- **accumulator.** The composite of inverses so far. Unload applies the accumulator.
- **revertible effect.** An effect that supplies its inverse. The runtime tracks the inverse.
- **coeffect.** A typed dependency that a part reads from the context. A key `k` has a value type and a set of operations.
- **specification.** The set of keys that a part declares. The paper writes `d`.
- **provision.** The set of keys that a part may write. The paper writes `p`.
- **reactive coeffect.** A coeffect whose satisfaction is re-checked after each context change. A change is activating, deactivating, or neutral.
- **component.** A triple `(d, p, e)`: specification, provision, and a witnessed effect function.
- **fiber.** One live instance of a component. A fiber has a name, a parent, a table, a retirement flag, and a lifecycle state.
- **registry.** The map from fiber names to fibers in the current context.
- **committed view.** The map from declared keys to provider fiber names at activation. The paper writes `ω`. The implementation stores it in `fiber.committed`.
- **target view.** The map that the current context says the fiber should run against. The implementation stores a digest in `fiber.target`.
- **isolation.** A derived context that binds the same key to a different realm.
- **interception.** A derived context that adds metadata on access. Interception does not change the binding.
- **Cordis.** The implementation in Section 5.
- **Koishi.** The production case in Section 5.3. Koishi calls a component a plugin.
- **dsh.** The agent product. Not a paper object.

## What the system does

A program holds one context. Each component talks to the environment only through that context.

On the time axis, a component installs effects. Each effect returns an inverse. The runtime composes inverses in last-in-first-out order. When the component unloads, the runtime applies the accumulator. The context returns to the state before that component ran, up to observational equivalence.

On the space axis, a component declares a specification. The runtime activates the component only when every declared key has an active provider. If a provider starts to leave, dependents deactivate first. A dependent can still read the committed binding during its own teardown. The provider withdraws the binding only after no installed fiber still resolves a key to it.

The two axes share one context type. Coeffect operations are themselves revertible effects. Isolation and interception derive a child context. They do not mutate the shared table. Recovery discards the child context.

## Lifecycle, in order

A fiber is Inactive, Reloading, Active, or Unloading.

1. The orchestrator inserts a fiber. The fiber is Inactive.
2. If the target view is not empty, the fiber begins Reloading and runs its effect iterator.
3. If the iterator finishes and the target is still the committed view, the fiber becomes Active and provides its keys.
4. If the target changes, the fiber leaves Active and becomes Unloading. It stops providing. Dependents start teardown. Then the fiber applies the accumulator and becomes Inactive.
5. A failure during Reloading also enters Unloading. The fiber records an error outcome. It does not retry against the same environment.
6. An in-flight async iteration must land. The host does not abort it. After it lands, unload may follow. The paper calls this inertia.

The calculus has ten rules. Three rules are orchestration: insert, retire, remove. Seven rules are lifecycle. Theorems in Section 4.4 speak about sequences of these rules.

## What the theorems claim

Read the claims. Do not treat condensed proofs as the paper.

- Tracking preserves the forward map and the monoid of twisted pairs (Theorem 4, Theorem 5).
- Recovery after a witnessed track returns the same recovered state (Theorem 7).
- Effect composition is a monoid. Witnessing is closed under composition (Theorem 10, Theorem 11).
- Lifting `effect_Γ` preserves composition. Reverse-order revert recovers each prior state (Theorem 13, Theorem 16).
- Pairwise independent effects may revert in any order (Theorem 20, Corollary 21).
- Operations at distinct keys are independent (Theorem 40). Coeffect-mediated effects on commutative keys are independent (Theorem 42).
- Well-formed registries stay well formed (Theorem 59).
- A fiber accumulator undoes that fiber and nothing else, if steps are pairwise independent (Theorem 61, Corollary 62).
- A fiber starts only when its specification holds. A provider outlives each consumer episode (Theorem 63).
- Iterations in one activation run against one resolution, or the episode reverts (Theorem 64).
- If precedence is acyclic, the lifecycle does not deadlock and it terminates (Theorem 66).
- At quiescence, with no failures and total provisions, the active set equals the support set of the final insertions and retirements. Two schedules agree up to renaming (Theorem 73).

Theorem 73 licenses this sentence: a Cordis application may be reasoned about as if it were assembled once, in dependency order, with no unload. The sentence is about state. It is not about emissions that left the system.

## Implementation map, only from Section 5

`Γ_∞` is `ctx`. An effect iterator is the callback of `ctx.effect`. `ctx.set` is a tracked effect. `ctx.use` instantiates a fiber. `fiber.dispose` is the accumulator. `fiber.committed` is `ω`. The loader stores entries with `id`, `url`, `isolate`, `intercept`, `config`, and `disabled`. Hot module replacement disposes the old fiber and uses a new module. If import fails, the loader restores module caches.

The runtime does not prove that an inverse is correct. The component author supplies the inverse of each atomic effect. Composite inverses follow by composition.

## Koishi versus an agent harness

Koishi is the case the paper claims. Koishi has more than 4000 community plugins. One Cordis application runs the bot server. A second Cordis application runs the web console. Authors of plugins do not write uninstall paths for context-mediated effects. Providers and consumers from different authors connect by coeffect keys.

A self-evolving agent harness is a motivating example in Section 1.2.2. Section 8 lists it as future validation. The paper does not claim that dsh is that validation.

## Limits the paper states

- Locations outside the system boundary are not recovered.
- Mutual dependencies stay Inactive. Split them into smaller components.
- Keys link by name. Version and structure of interfaces are open problems.
- Language-level access control is not a sandbox for untrusted code.
- The Koishi study is observational. It is not a controlled comparison.

## How to read the other files

Read `translation.zh.md` for the Chinese translation. Read `analysis.zh.md` for claims, non-claims, and gaps. Open the mermaid files in this folder for one view each. Open the canvas beside chat for the same views in a live layout.
