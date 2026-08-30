---
title: 两根轴 · 装上记下怎么拆
speed: 0.95
gap: 0.55
---

## hook
最难的不是装上。[[cue:hook]]难的是卸掉。换成新的，系统还要对。
一篇预印本，把这件事拆成两根轴。[[cue:axes]]你改过的环境，怎么拆干净。别人还在用你时，能不能真拆。不是无限进化。

## four-words
四个词。[[cue:component]]component，是定义。[[cue:fiber]]fiber，是装上的那一次。
[[cue:effect]]effect 必须交 inverse。也就是怎么拆。[[cue:coeffect]]coeffect 只声明依赖。插件不互相 import。只跟 context 说话。

## example
贯穿例子。[[cue:plugin-a]]插件 A，提供「发消息」。[[cue:plugin-b]]插件 B，依赖它。
用户后来要卸 A。框架不能立刻拆干净。B 还指着它。

## lifo
时间轴。装上时，记下怎么拆。[[cue:stack]]A 每做一件事，就交一张 inverse。连续登记服务、挂监听、改配置。后记下的，叠在上面。
[[cue:pop]]卸的时候不猜。只按反序跑。后记先拆。运行时不验 inverse。写错了，拆就会拆错。

## lleave
空间轴。别人还在用你，就不能真拆。[[cue:leave]]A 先停供。新来的人，看不到它。
[[cue:still-there]]它还在。只是变灰。不是消失。
[[cue:pin]]B 仍指着 A。等没有人还依赖它，才真拆。换供给者，B 仍会离开，再重装。对着谁跑，不是服务在不在。

## limits
定理是在挡坏事。不是另一套理论。没人提供时，不会启动。无环，才能卸完。
[[cue:honest]]独立性是假设。不是定理送的。保证的是状态。不是已经发出去的消息。论文案例是 Koishi。不是 dsh。不要把可装可卸，卖成自进化。

## ui-demo
看一眼示意。[[cue:list]]这不是 dsh 已验证。
[[cue:click]]卸 A。行还在。只是已停供。B 仍写着：发消息，来自 A。
