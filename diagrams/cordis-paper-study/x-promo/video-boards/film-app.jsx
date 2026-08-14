/* film-app.jsx · hero = inverse 栈 + 插件 A/B，跨 scene morph，不切页 */
const { NarrationStage, useNarration, Subtitles } = window.NarrationStageLib;

const expoOut = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.max(0, Math.min(1, t));

const LAYOUT = {
  hook: {
    cam: 1.0, display: '两根轴',
    dek: '装上时记下怎么拆。有人还在用，就不能真拆。',
    eyebrow: '方向 A · 白板两轴',
    stackX: 22, stackY: 60, stackS: 1, stackO: 1,
    aX: 72, aY: 40, aS: 1, aO: 1, aDim: 0,
    bX: 72, bY: 70, bS: 1, bO: 1,
    winO: 0, words: 0, honest: 0, lock: 0, pop: 0,
  },
  'four-words': {
    cam: 1.22, display: '四个词',
    dek: '定义、装上的那一次、怎么拆、只声明依赖。',
    eyebrow: '方向 A · 四个词',
    stackX: 20, stackY: 74, stackS: 0.7, stackO: 0.5,
    aX: 66, aY: 64, aS: 0.7, aO: 0.72, aDim: 0,
    bX: 84, bY: 64, bS: 0.7, bO: 0.72,
    winO: 0, words: 1, honest: 0, lock: 0, pop: 0,
  },
  example: {
    cam: 1.3, display: '贯穿例子',
    dek: 'A 提供发消息。B 依赖它。卸 A 不能立刻拆干净。',
    eyebrow: '方向 A · 贯穿例子',
    stackX: 12, stackY: 72, stackS: 0.52, stackO: 0.32,
    aX: 36, aY: 54, aS: 1.12, aO: 1, aDim: 0,
    bX: 68, bY: 54, bS: 1.12, bO: 1,
    winO: 0, words: 0, honest: 0, lock: 0, pop: 0,
  },
  lifo: {
    cam: 1.34, display: '后记先拆',
    dek: '卸的时候不猜。只按反序跑 accumulator。写错了，拆就会拆错。',
    eyebrow: '方向 A · 时间轴',
    stackX: 44, stackY: 58, stackS: 1.12, stackO: 1,
    aX: 86, aY: 24, aS: 0.38, aO: 0.22, aDim: 0,
    bX: 86, bY: 38, bS: 0.38, bO: 0.22,
    winO: 0, words: 0, honest: 0, lock: 0, pop: 0,
  },
  lleave: {
    cam: 1.28, display: '先停供',
    dek: '还在。只是停止对外提供。B 仍指着 A。',
    eyebrow: '方向 A · 空间轴',
    stackX: 10, stackY: 80, stackS: 0.38, stackO: 0.18,
    aX: 32, aY: 54, aS: 1.18, aO: 1, aDim: 1,
    bX: 70, bY: 54, bS: 1.18, bO: 1,
    winO: 0, words: 0, honest: 0, lock: 1, pop: 1,
  },
  limits: {
    cam: 1.0, display: '定理挡坏事',
    dek: '独立性是假设。保证的是状态，不是已经发出去的消息。',
    eyebrow: '方向 A · 限度',
    stackX: 10, stackY: 82, stackS: 0.32, stackO: 0.12,
    aX: 32, aY: 48, aS: 1.0, aO: 0.88, aDim: 1,
    bX: 70, bY: 48, bS: 1.0, bO: 0.88,
    winO: 0, words: 0, honest: 1, lock: 1, pop: 1,
  },
  'ui-demo': {
    cam: 1.0, display: '示意',
    dek: '',
    eyebrow: '方向 B · 约 10s 补镜',
    stackX: 50, stackY: 92, stackS: 0.2, stackO: 0,
    aX: 50, aY: 40, aS: 0.9, aO: 0, aDim: 1,
    bX: 50, bY: 56, bS: 0.9, bO: 0,
    winO: 1, words: 0, honest: 0, lock: 0, pop: 1,
  },
};

function mixLayout(from, to, t) {
  const o = {};
  for (const k of Object.keys(to)) {
    if (typeof to[k] === 'number') o[k] = lerp(from[k] ?? to[k], to[k], t);
    else o[k] = t < 0.45 ? from[k] : to[k];
  }
  return o;
}

function useHeroLayout() {
  const { time, scene, timeline, isCueTriggered, cueProgress } = useNarration();
  if (!scene) return { L: LAYOUT.hook, time, pop: 0, leave: 0, click: 0, cam: 1 };
  const idx = timeline.scenes.findIndex((s) => s.id === scene.id);
  const prevId = idx > 0 ? timeline.scenes[idx - 1].id : scene.id;
  const from = LAYOUT[prevId] || LAYOUT.hook;
  const to = LAYOUT[scene.id] || LAYOUT.hook;
  const transitionDur = Math.min(1.8, scene.duration * 0.42);
  const t = expoOut(clamp01((time - scene.start) / transitionDur));
  const L = mixLayout(from, to, t);
  const pop = Math.max(L.pop, cueProgress('pop', 0.7));
  const leave = Math.max(L.aDim, cueProgress('leave', 0.8));
  const click = cueProgress('click', 0.55);
  let cam = L.cam;
  if (scene.id === 'hook') cam = lerp(1, 1.06, expoOut(clamp01((time - scene.start - 12) / 1.2)));
  if (scene.id === 'ui-demo') {
    cam = lerp(1, 1.62, expoOut(click));
    const tail = timeline.totalDuration - time;
    if (tail < 1.15) cam = lerp(cam, 1.0, expoOut(1 - tail / 1.15));
  }
  return { L, time, pop, leave, click, cam, isCueTriggered };
}

function InverseStack({ L, pop, breath }) {
  const cards = [
    { cls: 'i1', idx: '01 先记', name: '登记「发消息」', note: 'effect', lift: 0 },
    { cls: 'i2', idx: '02', name: '挂监听', note: 'effect', lift: 0 },
    { cls: 'i3', idx: pop > 0.2 ? '03 LIFO' : '03 后记', name: '改一项配置', note: pop > 0.2 ? '先弹开' : 'inverse 在顶', lift: pop },
  ];
  return (
    <div className="hero-stack" style={{
      left: `${L.stackX - 22}%`,
      top: `${L.stackY - 26}%`,
      width: '44%',
      height: '52%',
      opacity: L.stackO,
      transform: `scale(${L.stackS * breath})`,
      transformOrigin: 'center center',
      pointerEvents: 'none',
    }}>
      {cards.map((c) => (
        <article key={c.cls} className={`inv ${c.cls}${c.lift > 0.15 ? ' focal' : ''}`} style={c.lift ? {
          transform: `translate(${14 * c.lift}%, ${-32 * c.lift}%) rotate(${-9 * c.lift}deg)`,
          boxShadow: `0 ${32 * c.lift}px ${56 * c.lift}px rgba(45,49,66,${0.16 * c.lift})`,
        } : undefined}>
          <span className="idx">{c.idx}</span>
          <span className="name">{c.name}</span>
          <span className="note">{c.note}</span>
        </article>
      ))}
    </div>
  );
}

function Plug({ who, title, meta, stamp, dim, x, y, s, o, large }) {
  return (
    <article className={`plug${large ? ' large' : ''}${dim > 0.5 ? ' dim' : ''}`} style={{
      position: 'absolute',
      left: `${x}%`,
      top: `${y}%`,
      width: large ? 420 : 360,
      transform: `translate(-50%, -50%) scale(${s})`,
      opacity: o,
      pointerEvents: 'none',
    }}>
      <div className="who">{who}</div>
      <div className="film-card-title">{title}</div>
      <div className="meta">{meta}</div>
      {stamp ? <span className="stamp">{stamp}</span> : null}
    </article>
  );
}

function WordChips({ show, triggered }) {
  const words = [
    { id: 'component', label: 'component', sub: '定义' },
    { id: 'fiber', label: 'fiber', sub: '装上的那一次' },
    { id: 'effect', label: 'effect+inverse', sub: '怎么拆' },
    { id: 'coeffect', label: 'coeffect', sub: '只声明依赖' },
  ];
  return (
    <div className="word-row" style={{ opacity: show }}>
      {words.map((w, i) => {
        const on = triggered(w.id);
        return (
          <div key={w.id} className={`word-chip${on ? ' on' : ''}`} style={{
            transform: `translateY(${on ? 0 : 12}px)`,
            opacity: on ? 1 : 0.28,
            transition: 'none',
          }}>{w.label}<small>{w.sub}</small></div>
        );
      })}
    </div>
  );
}

function PluginWindow({ L, leave, click, breath }) {
  return (
    <div className="window" style={{
      opacity: L.winO,
      transform: `scale(${0.96 + 0.04 * L.winO})`,
      pointerEvents: 'none',
    }}>
      <div className="titlebar">
        <span className="dot"></span><span className="dot"></span><span className="dot"></span>
        <div className="wtitle">示意 · 插件列表</div>
      </div>
      <div className="warn">不是 dsh 已验证 / 示意</div>
      <div className="rows">
        <article className={`row${leave > 0.55 ? ' leave' : ''}`}>
          <div className="id">A</div>
          <div className="svc">发消息</div>
          <div className="bind">{leave > 0.55 ? '已停供 · 仍占位' : 'provider · 对外供给'}</div>
          <div className={`pill${leave > 0.55 ? '' : ' on'}`}>{leave > 0.55 ? 'L-Leave' : 'Active'}</div>
          {click > 0.2 ? <span className="unload-chip">卸载 A</span> : null}
        </article>
        <article className="row">
          <div className="id">B</div>
          <div className="svc">指令处理</div>
          <div className="bind">发消息 ← A</div>
          <div className="pill on">{leave > 0.55 ? '仍依赖' : 'Active'}</div>
        </article>
      </div>
      <div className="cursor" style={{
        left: `${72 + click * 6}%`,
        top: `${28 + (1 - click) * 8}%`,
        opacity: L.winO,
        transform: `scale(${breath})`,
      }} />
    </div>
  );
}

function HeroStage() {
  const { L, time, pop, leave, click, cam, isCueTriggered } = useHeroLayout();
  const breath = 1 + Math.sin(time * 0.55) * 0.012;
  const drift = Math.sin(time * 0.12) * 8;
  const aDim = Math.max(L.aDim, leave);
  return (
    <div className="stage" style={{
      transform: `scale(${cam * breath}) translate(${drift * 0.15}px, ${Math.cos(time * 0.09) * 4}px)`,
      transformOrigin: '50% 46%',
    }}>
      <p className="film-eyebrow">{L.eyebrow}</p>
      <h1 className="display">{L.display}</h1>
      <hr className="lead-rule" />
      {L.dek ? <p className="dek">{L.dek}</p> : null}

      <WordChips show={L.words} triggered={isCueTriggered} />

      <InverseStack L={L} pop={pop} breath={breath} />

      <Plug
        who="PLUGIN A · fiber"
        title="发消息"
        meta={aDim > 0.5 ? '还在。只是停止对外提供。' : 'Active · 正在供给'}
        stamp={aDim > 0.5 ? 'L-Leave' : null}
        dim={aDim}
        x={L.aX} y={L.aY} s={L.aS} o={L.aO * (1 - L.winO)}
        large={L.lock > 0.4}
      />
      {L.lock > 0.35 ? (
        <div className="lock" style={{
          position: 'absolute', left: '50%', top: '54%',
          transform: 'translate(-50%, -50%)', opacity: L.lock * (1 - L.winO),
        }}>
          <div className="bar"></div>
          不能<br />L-Unload
        </div>
      ) : (
        <div className="pin" style={{
          position: 'absolute',
          left: `${(L.aX + L.bX) / 2}%`,
          top: `${(L.aY + L.bY) / 2}%`,
          transform: 'translate(-50%, -50%)',
          opacity: Math.min(L.aO, L.bO) * (1 - L.winO) * (L.lock > 0.3 ? 0 : 1),
          width: 160,
        }}><span className="line"></span>coeffect<span className="line"></span></div>
      )}
      <Plug
        who="PLUGIN B · fiber"
        title={aDim > 0.5 ? '发消息 ← A' : '调用发消息'}
        meta={aDim > 0.5 ? 'committed view 未改。对着谁跑，不是服务在不在。' : 'committed view 仍指着 A'}
        stamp={aDim > 0.5 ? '仍依赖' : null}
        dim={0}
        x={L.bX} y={L.bY} s={L.bS} o={L.bO * (1 - L.winO)}
        large={L.lock > 0.4}
      />

      <PluginWindow L={L} leave={aDim} click={click} breath={breath} />

      {L.honest > 0.2 ? (
        <p className="honest-line" style={{ opacity: L.honest }}>独立性是假设 · 案例 Koishi，不是 dsh · 不是自进化</p>
      ) : null}

      <div className="film-foot">
        <div className="swatches" aria-hidden="true">
          <span className="swatch paper"></span>
          <span className="swatch ink"></span>
          <span className="swatch accent"></span>
        </div>
        <p className="temper">气质：纸上演算。灰 ≠ 消失。¬relied 之后才真拆。</p>
        <div className="case">
          <img src="assets/koishi-logo.png" alt="" />
          <span>论文案例 Koishi · 不是 dsh</span>
        </div>
      </div>
      <div className="huashu-mark">Created by Huashu-Design</div>
    </div>
  );
}

function App() {
  return (
    <NarrationStage
      timeline={window.TIMELINE}
      audioSrc="_narration/voiceover.mp3"
      width={1920}
      height={1080}
      background="#f6f3ec"
      controls={true}
    >
      <HeroStage />
      <Subtitles bottom={118} fontSize={32} color="#2d3142" haloColor="rgba(246,243,236,0.92)" karaoke karaokeColor="#eb6c36" />
    </NarrationStage>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
