#!/usr/bin/env node
/** recordVideo 25fps → 60fps 帧复制 → VO+BGM+SFX。Chrome for Testing。 */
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
const tl = JSON.parse(fs.readFileSync(path.join(ROOT, '_narration/timeline.json'), 'utf8'));
const DURATION = tl.totalDuration;
const TMP = path.join(ROOT, '.record-tmp');
const RAW = path.join(ROOT, 'ab-explainer-25fps.mp4');
const FPS60 = path.join(ROOT, 'ab-explainer-60fps.mp4');
const FINAL = path.join(ROOT, process.env.FILM_OUT || 'ab-explainer-v3.mp4');

fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
  recordVideo: { dir: TMP, size: { width: 1920, height: 1080 } },
});
await context.addInitScript(() => { window.__recording = true; });
const page = await context.newPage();
const t0 = Date.now();
await page.goto(`file://${HTML}`, { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction(() => window.__ready === true, { timeout: 25000 });
const trim = (Date.now() - t0) / 1000;
console.log('ready, trim≈', trim.toFixed(2), 'record', DURATION, 's');
await page.waitForTimeout((DURATION + 1.2) * 1000);
const video = page.video();
await page.close();
const webm = await video.path();
await context.close();
await browser.close();

const cut = spawnSync('ffmpeg', [
  '-y', '-i', webm, '-ss', String(Math.max(0, trim - 0.05)), '-t', String(DURATION),
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-r', '25',
  '-movflags', '+faststart', RAW,
], { stdio: 'inherit' });
if (cut.status !== 0) process.exit(cut.status || 1);

const copy60 = spawnSync('ffmpeg', [
  '-y', '-i', RAW, '-filter:v', 'fps=60', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
  '-crf', '18', '-movflags', '+faststart', FPS60,
], { stdio: 'inherit' });
if (copy60.status !== 0) process.exit(copy60.status || 1);

const vo = path.join(ROOT, '_narration/voiceover.mp3');
const bgm = path.join(SKILL, 'assets/bgm-educational.mp3');
const fadeOutStart = Math.max(0, DURATION - 1.5);
const cues = fs.readFileSync(path.join(ROOT, 'sfx-cues.tsv'), 'utf8').split('\n')
  .map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  .map((l) => {
    const [t, rel, db] = l.split('\t');
    return { t, file: path.join(SKILL, 'assets/sfx', rel), db };
  });
const args = ['-y', '-i', FPS60, '-i', vo, '-i', bgm];
cues.forEach((c) => args.push('-i', c.file));
// huashu mix-voiceover.sh: VO is master; BGM ducks when speech is present.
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
const probe = spawnSync('ffprobe', ['-select_streams', 'a', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', FINAL], { encoding: 'utf8' });
console.log('audio', probe.stdout.trim());
