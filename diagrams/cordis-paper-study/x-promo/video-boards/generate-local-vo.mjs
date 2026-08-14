#!/usr/bin/env node
/**
 * Deprecated Tingting fallback. Prefer generate-edge-vo.py (Edge neural, no key).
 * Only use this if edge-tts cannot reach Microsoft.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.join(ROOT, 'script.md');
const OUT = path.join(ROOT, '_narration');
const VOICE = process.env.DSH_SAY_VOICE || 'Tingting';
const RATE = Number(process.env.DSH_SAY_RATE || 175);
const SCENE_GAP = 0.4;
const HOLD_TAIL = 1.2;

function parseScript(md) {
  const meta = {};
  let body = md;
  const fm = md.match(/^---\n([\s\S]*?)\n---\n/);
  if (fm) {
    for (const line of fm[1].split('\n')) {
      const m = line.match(/^(\w+):\s*(.+)$/);
      if (m) meta[m[1]] = m[2].trim();
    }
    body = md.slice(fm[0].length);
  }
  const scenes = [];
  const parts = body.split(/^## /m).map((s) => s.trim()).filter(Boolean);
  for (const part of parts) {
    const nl = part.indexOf('\n');
    const id = (nl === -1 ? part : part.slice(0, nl)).trim();
    const raw = (nl === -1 ? '' : part.slice(nl + 1)).trim();
    scenes.push({ id, raw });
  }
  return { meta, scenes };
}

function splitCues(raw) {
  const chunks = [];
  const re = /\[\[cue:([a-z0-9-]+)\]\]/gi;
  let last = 0;
  let lastCue = null;
  let m;
  const text = raw.replace(/\n+/g, '');
  while ((m = re.exec(text))) {
    const before = text.slice(last, m.index).replace(/\s+/g, '');
    if (before) chunks.push({ cueAfter: lastCue, text: before });
    lastCue = m[1];
    last = m.index + m[0].length;
  }
  const rest = text.slice(last).replace(/\s+/g, '');
  if (rest) chunks.push({ cueAfter: lastCue, text: rest });
  if (chunks.length === 0) chunks.push({ cueAfter: null, text: text.replace(/\s+/g, '') });
  return chunks;
}

function sayAiff(text, dest) {
  const r = spawnSync('say', ['-v', VOICE, '-r', String(RATE), '-o', dest, text], {
    stdio: 'inherit',
  });
  if (r.status !== 0) throw new Error(`say failed for: ${text.slice(0, 40)}`);
}

function aiffToMp3(aiff, mp3) {
  execFileSync('ffmpeg', ['-y', '-i', aiff, '-codec:a', 'libmp3lame', '-q:a', '4', mp3], {
    stdio: 'pipe',
  });
}

function durationOf(file) {
  const out = execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file,
  ], { encoding: 'utf8' });
  return Number(out.trim());
}

function writeSilence(sec, dest) {
  execFileSync('ffmpeg', [
    '-y', '-f', 'lavfi', '-i', 'anullsrc=r=22050:cl=mono', '-t', String(sec),
    '-codec:a', 'libmp3lame', '-q:a', '9', dest,
  ], { stdio: 'pipe' });
}

const md = fs.readFileSync(SCRIPT, 'utf8');
const { meta, scenes } = parseScript(md);
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'audio'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'chunks'), { recursive: true });

const timelineScenes = [];
const concatList = [];
let t = 0;
let chunkIndex = 0;

for (const scene of scenes) {
  const pieces = splitCues(scene.raw);
  const sceneStart = t;
  const chunks = [];
  const cues = [];
  const sceneFiles = [];

  for (const piece of pieces) {
    const aiff = path.join(OUT, 'chunks', `${String(chunkIndex).padStart(3, '0')}.aiff`);
    const mp3 = path.join(OUT, 'chunks', `${String(chunkIndex).padStart(3, '0')}.mp3`);
    sayAiff(piece.text, aiff);
    aiffToMp3(aiff, mp3);
    const dur = durationOf(mp3);
    const absoluteStart = t;
    const absoluteEnd = t + dur;
    chunks.push({
      text: piece.text,
      start: absoluteStart - sceneStart,
      end: absoluteEnd - sceneStart,
      absoluteStart,
      absoluteEnd,
    });
    if (piece.cueAfter) {
      cues.push({
        id: piece.cueAfter,
        offset: absoluteStart - sceneStart,
        absoluteTime: absoluteStart,
      });
    }
    sceneFiles.push(mp3);
    concatList.push(mp3);
    t = absoluteEnd;
    chunkIndex += 1;
  }

  const sceneMp3 = path.join(OUT, 'audio', `${scene.id}.mp3`);
  const listFile = path.join(OUT, 'chunks', `${scene.id}.txt`);
  fs.writeFileSync(listFile, sceneFiles.map((f) => `file '${f}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', sceneMp3], {
    stdio: 'pipe',
  });

  timelineScenes.push({
    id: scene.id,
    start: sceneStart,
    end: t,
    duration: t - sceneStart,
    audio: `audio/${scene.id}.mp3`,
    text: pieces.map((p) => p.text).join(''),
    chunks,
    cues,
  });

  if (scene !== scenes[scenes.length - 1]) {
    const gap = path.join(OUT, 'chunks', `gap-${scene.id}.mp3`);
    writeSilence(SCENE_GAP, gap);
    concatList.push(gap);
    t += SCENE_GAP;
  }
}

const tail = path.join(OUT, 'chunks', 'hold-tail.mp3');
writeSilence(HOLD_TAIL, tail);
concatList.push(tail);
t += HOLD_TAIL;

const allList = path.join(OUT, 'concat.txt');
fs.writeFileSync(allList, concatList.map((f) => `file '${f}'`).join('\n'));
const voiceover = path.join(OUT, 'voiceover.mp3');
execFileSync('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', allList, '-c', 'copy', voiceover], {
  stdio: 'pipe',
});

const timeline = {
  title: meta.title || '两根轴',
  voice: `macos-say:${VOICE}`,
  speed: Number(meta.speed || 1),
  gap: SCENE_GAP,
  totalDuration: Number(t.toFixed(3)),
  voiceover: 'voiceover.mp3',
  note: '占位配音：本机 say Tingting。豆包 TTS 无 key。解说稿 script.md 是配音源。',
  scenes: timelineScenes,
};

fs.writeFileSync(path.join(OUT, 'timeline.json'), JSON.stringify(timeline, null, 2));
console.log(JSON.stringify({
  totalDuration: timeline.totalDuration,
  scenes: timeline.scenes.map((s) => ({ id: s.id, start: s.start, end: s.end, cues: s.cues.map((c) => c.id) })),
}, null, 2));
