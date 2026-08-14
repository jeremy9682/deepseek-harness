#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SKILL = '/Users/zihan/.claude/skills/huashu-design';
const css = [
  fs.readFileSync(path.join(ROOT, 'board.css'), 'utf8'),
  fs.readFileSync(path.join(ROOT, 'film-extra.css'), 'utf8'),
  'html, body { width: auto; height: auto; overflow: auto; background: #d8d2c4; }',
].join('\n');
const stage = fs.readFileSync(path.join(SKILL, 'assets/narration_stage.jsx'), 'utf8');
const app = fs.readFileSync(path.join(ROOT, 'film-app.jsx'), 'utf8');
const tl = fs.readFileSync(path.join(ROOT, '_narration/timeline.inline.js'), 'utf8');

const html = `<!DOCTYPE html>
<html lang="zh-Hans">
<head>
  <meta charset="utf-8">
  <title>两根轴 · 装上记下怎么拆</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500&family=Noto+Serif+SC:wght@600;700&family=Noto+Sans+SC:wght@400;600&display=swap" rel="stylesheet">
  <script src="https://unpkg.com/react@18.3.1/umd/react.development.js" integrity="sha384-hD6/rw4ppMLGNu3tX5cjIb+uRZ7UkRJ6BPkLpg4hAu/6onKUg4lLsHAs9EBPT82L" crossorigin="anonymous"></script>
  <script src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.development.js" integrity="sha384-u6aeetuaXnQ38mYT8rp6sbXaQe3NL9t+IBXmnYxwkUI2Hw4bsp2Wvmx4yRQF1uAm" crossorigin="anonymous"></script>
  <script src="https://unpkg.com/@babel/standalone@7.29.0/babel.min.js" integrity="sha384-m08KidiNqLdpJqLq95G/LEi8Qvjl/xUYll3QILypMoQ65QorJ9Lvtp2RXYGBFj1y" crossorigin="anonymous"></script>
  <style>
${css}
  </style>
</head>
<body>
  <!--
    assumptions: 方向 AB 已选定。hero = inverse 栈 + A/B，跨 scene morph。
    口播为 edge-tts Xiaoxiao Neural（无云 TTS key）。B 条「不是 dsh 已验证 / 示意」不撤。
    form: 叠层才能后记先拆；变灰仍在才能和真拆区分。
  -->
  <div id="page"><div id="root"></div></div>
  <script>${tl}</script>
  <script type="text/babel">
${stage}
  </script>
  <script type="text/babel">
${app}
  </script>
</body>
</html>
`;

const out = path.join(ROOT, 'ab-explainer.html');
fs.writeFileSync(out, html);
console.log('wrote', out, html.length);
