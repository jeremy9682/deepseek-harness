#!/usr/bin/env node
/** Seek-render ab-explainer.html with local Chrome for Testing, then mix VO+BGM+SFX. */
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const require = createRequire('/Users/zihan/node_modules/playwright/index.js');
const { chromium } = require('/Users/zihan/node_modules/playwright');

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SKILL = '/Users/zihan/.claude/skills/huashu-design';
const HTML = path.join(ROOT, 'ab-explainer.html');
const CHROME = '/Users/zihan/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const FPS = Number(process.env.FILM_FPS || 60);
const WIDTH = 1920;
const HEIGHT = 1080;
const CONCURRENCY = Number(process.env.FILM_WORKERS || 3);
const SETTLE = 2;
const tl = JSON.parse(fs.readFileSync(path.join(ROOT, '_narration/timeline.json'), 'utf8'));
const DURATION = tl.totalDuration;
const TOTAL = Math.round(FPS * DURATION);
const TMP = path.join(ROOT, `.seek-tmp-${process.pid}`);
const SILENT = path.join(ROOT, 'ab-explainer-silent.mp4');
const FINAL = path.join(ROOT, process.env.FILM_OUT || 'ab-explainer-v3.mp4');

async function waitRaf(page, n) {
  await page.evaluate((count) => new Promise((resolve) => {
    let i = 0;
    const step = () => { i += 1; i >= count ? resolve() : requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), n);
}

async function renderFrames(context, url, frames) {
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(
    () => window.__ready === true && typeof window.__seek === 'function',
    { timeout: 25000 },
  );
  for (const f of frames) {
    await page.evaluate((tt) => window.__seek(tt), f / FPS);
    await waitRaf(page, SETTLE);
    await page.screenshot({
      path: path.join(TMP, `frame-${String(f).padStart(6, '0')}.png`),
      clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT },
    });
  }
  await page.close();
}

fs.mkdirSync(TMP, { recursive: true });
console.log(`seek ${TOTAL} frames @ ${FPS}fps · ${DURATION}s · workers ${CONCURRENCY}`);

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
await context.addInitScript(() => {
  window.__recording = true;
  window.__seekRender = true;
});
const buckets = Array.from({ length: CONCURRENCY }, () => []);
for (let f = 0; f < TOTAL; f += 1) buckets[f % CONCURRENCY].push(f);
try {
  await Promise.all(buckets.map((b) => (b.length ? renderFrames(context, `file://${HTML}`, b) : Promise.resolve())));
} catch (e) {
  await browser.close();
  fs.rmSync(TMP, { recursive: true, force: true });
  throw e;
}
await browser.close();

const pngCount = fs.readdirSync(TMP).filter((f) => f.endsWith('.png')).length;
console.log(`captured ${pngCount}/${TOTAL}, encoding…`);
const ff = spawnSync('ffmpeg', [
  '-y', '-framerate', String(FPS), '-i', path.join(TMP, 'frame-%06d.png'),
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium',
  '-r', String(FPS), '-movflags', '+faststart', SILENT,
], { stdio: 'inherit' });
fs.rmSync(TMP, { recursive: true, force: true });
if (ff.status !== 0) process.exit(ff.status || 1);

const vo = path.join(ROOT, '_narration/voiceover.mp3');
const bgm = path.join(SKILL, 'assets/bgm-educational.mp3');
const fadeOutStart = Math.max(0, DURATION - 1.5);
const cues = fs.readFileSync(path.join(ROOT, 'sfx-cues.tsv'), 'utf8').split('\n')
  .map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  .map((l) => {
    const [t, rel, db] = l.split('\t');
    return { t, file: path.join(SKILL, 'assets/sfx', rel), db };
  });
const args = ['-y', '-i', SILENT, '-i', vo, '-i', bgm];
cues.forEach((c) => args.push('-i', c.file));
let filter = `[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.12,highpass=f=80,asplit=2[vo][vo_sc];[2:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${DURATION},afade=t=in:st=0:d=0.3,afade=t=out:st=${fadeOutStart}:d=1.5,lowpass=f=2500,volume=0.10[bgm_raw];[bgm_raw][vo_sc]sidechaincompress=threshold=0.04:ratio=8:attack=5:release=300:makeup=1[bgm];`;
const mixLabels = ['[vo]', '[bgm]'];
cues.forEach((c, i) => {
  const idx = i + 3;
  filter += `[${idx}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${Math.round(Number(c.t) * 1000)}:all=1,highpass=f=800,volume=${c.db}dB[s${i}];`;
  mixLabels.push(`[s${i}]`);
});
filter += `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:normalize=0,alimiter=limit=0.95[a]`;
args.push('-filter_complex', filter, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(DURATION), FINAL);
const mix = spawnSync('ffmpeg', args, { stdio: 'inherit' });
if (mix.status !== 0) process.exit(mix.status || 1);
console.log('done', FINAL);
