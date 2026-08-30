#!/usr/bin/env python3
"""Generate explainer VO with Microsoft Edge neural TTS (no API key).

Prefer this over macOS `say` Tingting. Cloud order if keys appear later:
豆包 > Minimax > Azure > ElevenLabs > OpenAI TTS > this script.
"""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent
SCRIPT = ROOT / "script.md"
OUT = ROOT / "_narration"
VOICE = "zh-CN-XiaoxiaoNeural"
RATE = "-10%"
PITCH = "-4Hz"
CUE_PAUSE = 0.22
HOLD_TAIL = 1.2
SFX_MAP = [
    ("axes", "transition/slide-in.mp3", "-16"),
    ("pop", "container/card-snap.mp3", "-14"),
    ("leave", "ui/focus.mp3", "-15"),
    ("list", "transition/whoosh.mp3", "-16"),
    ("click", "ui/click.mp3", "-12"),
]


def parse_script(md: str) -> tuple[dict[str, str], list[dict[str, str]]]:
    meta: dict[str, str] = {}
    body = md
    fm = re.match(r"^---\n([\s\S]*?)\n---\n", md)
    if fm:
        for line in fm.group(1).splitlines():
            if ":" not in line:
                continue
            key, val = line.split(":", 1)
            meta[key.strip()] = val.strip()
        body = md[fm.end() :]
    scenes: list[dict[str, str]] = []
    for part in re.split(r"^## ", body, flags=re.M):
        part = part.strip()
        if not part:
            continue
        nl = part.find("\n")
        sid = part if nl == -1 else part[:nl]
        raw = "" if nl == -1 else part[nl + 1 :]
        scenes.append({"id": sid.strip(), "raw": raw.strip()})
    return meta, scenes


def split_cues(raw: str) -> list[dict[str, str | None]]:
    text = re.sub(r"\s+", " ", raw).strip()
    chunks: list[dict[str, str | None]] = []
    last = 0
    for m in re.finditer(r"\[\[cue:([a-z0-9-]+)\]\]", text, flags=re.I):
        before = text[last : m.start()].strip()
        chunks.append({"text": before, "cueAfter": m.group(1)})
        last = m.end()
    tail = text[last:].strip()
    chunks.append({"text": tail, "cueAfter": None})
    return [c for c in chunks if c["text"] or c["cueAfter"]]


def duration_of(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=nw=1:nk=1",
            str(path),
        ],
        text=True,
    )
    return float(out.strip())


def write_silence(sec: float, dest: Path) -> None:
    subprocess.check_call(
        [
            "ffmpeg",
            "-y",
            "-f",
            "lavfi",
            "-i",
            "anullsrc=r=24000:cl=mono",
            "-t",
            f"{sec:.3f}",
            "-codec:a",
            "libmp3lame",
            "-q:a",
            "6",
            str(dest),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def concat_mp3(files: list[Path], dest: Path) -> None:
    lst = dest.with_suffix(dest.suffix + ".list")
    lst.write_text("".join(f"file '{p}'\n" for p in files), encoding="utf8")
    subprocess.check_call(
        [
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(lst),
            "-c",
            "copy",
            str(dest),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    lst.unlink(missing_ok=True)


async def synth_chunk(text: str, dest: Path) -> list[dict[str, float | str]]:
    communicate = edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH)
    audio = bytearray()
    words: list[dict[str, float | str]] = []
    async for chunk in communicate.stream():
        kind = chunk.get("type")
        if kind == "audio":
            audio.extend(chunk["data"])
        elif kind == "WordBoundary":
            start = chunk["offset"] / 1e7
            end = (chunk["offset"] + chunk["duration"]) / 1e7
            words.append({"text": chunk["text"], "start": start, "end": end})
    dest.write_bytes(bytes(audio))
    if dest.stat().st_size < 64:
        raise RuntimeError(f"empty TTS for: {text[:40]}")
    return words


async def main() -> int:
    import asyncio

    if not SCRIPT.exists():
        print(f"missing {SCRIPT}", file=sys.stderr)
        return 1
    if shutil.which("ffmpeg") is None or shutil.which("ffprobe") is None:
        print("need ffmpeg/ffprobe on PATH", file=sys.stderr)
        return 1

    meta, scenes = parse_script(SCRIPT.read_text(encoding="utf8"))
    gap = float(meta.get("gap") or 0.4)
    if OUT.exists():
        shutil.rmtree(OUT)
    audio_dir = OUT / "audio"
    chunks_dir = OUT / "chunks"
    audio_dir.mkdir(parents=True)
    chunks_dir.mkdir(parents=True)

    timeline_scenes = []
    concat_list: list[Path] = []
    t = 0.0
    chunk_index = 0
    cue_pause = chunks_dir / "cue-pause.mp3"
    write_silence(CUE_PAUSE, cue_pause)
    gap_file = chunks_dir / "scene-gap.mp3"
    if gap > 0:
        write_silence(gap, gap_file)

    print(
        f"[edge-vo] voice={VOICE} rate={RATE} pitch={PITCH} "
        f"cue_pause={CUE_PAUSE}s gap={gap}s (no atempo)",
        file=sys.stderr,
    )

    for i, scene in enumerate(scenes):
        pieces = split_cues(scene["raw"])
        scene_start = t
        chunks = []
        cues = []
        scene_files: list[Path] = []
        print(f"[edge-vo] ({i + 1}/{len(scenes)}) {scene['id']}", file=sys.stderr)

        for piece in pieces:
            text = str(piece["text"] or "").strip()
            if not text:
                if piece["cueAfter"]:
                    cues.append(
                        {
                            "id": piece["cueAfter"],
                            "offset": round(t - scene_start, 6),
                            "absoluteTime": round(t, 6),
                        }
                    )
                continue

            mp3 = chunks_dir / f"{chunk_index:03d}.mp3"
            words = await synth_chunk(text, mp3)
            dur = duration_of(mp3)
            abs_start = t
            abs_end = t + dur
            chunks.append(
                {
                    "text": text,
                    "start": round(abs_start - scene_start, 6),
                    "end": round(abs_end - scene_start, 6),
                    "absoluteStart": round(abs_start, 6),
                    "absoluteEnd": round(abs_end, 6),
                    "words": [
                        {
                            "text": w["text"],
                            "start": round(abs_start - scene_start + float(w["start"]), 6),
                            "end": round(abs_start - scene_start + float(w["end"]), 6),
                            "absoluteStart": round(abs_start + float(w["start"]), 6),
                            "absoluteEnd": round(abs_start + float(w["end"]), 6),
                        }
                        for w in words
                    ],
                }
            )
            scene_files.append(mp3)
            concat_list.append(mp3)
            t = abs_end
            chunk_index += 1
            print(f"  {dur:.2f}s · {text[:36]}{'…' if len(text) > 36 else ''}", file=sys.stderr)

            if piece["cueAfter"]:
                cues.append(
                    {
                        "id": piece["cueAfter"],
                        "offset": round(t - scene_start, 6),
                        "absoluteTime": round(t, 6),
                    }
                )
                scene_files.append(cue_pause)
                concat_list.append(cue_pause)
                t += CUE_PAUSE

        scene_mp3 = audio_dir / f"{scene['id']}.mp3"
        concat_mp3(scene_files, scene_mp3)
        scene_dur = duration_of(scene_mp3)
        timeline_scenes.append(
            {
                "id": scene["id"],
                "start": round(scene_start, 6),
                "end": round(scene_start + scene_dur, 6),
                "duration": round(scene_dur, 6),
                "audio": f"audio/{scene['id']}.mp3",
                "text": re.sub(r"\[\[cue:[a-z0-9-]+\]\]", "", scene["raw"], flags=re.I)
                .replace("\n", "")
                .strip(),
                "chunks": chunks,
                "cues": cues,
            }
        )

        if i < len(scenes) - 1 and gap > 0:
            concat_list.append(gap_file)
            t += gap

    tail = chunks_dir / "hold-tail.mp3"
    write_silence(HOLD_TAIL, tail)
    concat_list.append(tail)
    t += HOLD_TAIL

    voiceover = OUT / "voiceover.mp3"
    concat_mp3(concat_list, voiceover)
    total = duration_of(voiceover)

    timeline = {
        "title": meta.get("title") or "两根轴 · 装上记下怎么拆",
        "voice": f"edge-tts:{VOICE}",
        "speed": 1.0,
        "rate": RATE,
        "pitch": PITCH,
        "gap": gap,
        "cuePause": CUE_PAUSE,
        "totalDuration": round(total, 3),
        "voiceover": "voiceover.mp3",
        "note": (
            "Microsoft Edge 在线神经网络（Xiaoxiao Neural）。"
            "本机无豆包/Minimax/Azure/ElevenLabs/OpenAI TTS key。"
            "不使用 atempo。解说稿 script.md 是配音源。"
        ),
        "scenes": timeline_scenes,
    }
    (OUT / "timeline.json").write_text(
        json.dumps(timeline, ensure_ascii=False, indent=2) + "\n",
        encoding="utf8",
    )
    (OUT / "timeline.inline.js").write_text(
        "window.TIMELINE = " + json.dumps(timeline, ensure_ascii=False) + ";\n",
        encoding="utf8",
    )

    cue_times = {
        c["id"]: c["absoluteTime"]
        for s in timeline_scenes
        for c in s["cues"]
    }
    sfx_lines = ["# 秒\tsfx相对assets/sfx\t音量dB"]
    for cid, rel, db in SFX_MAP:
        if cid in cue_times:
            sfx_lines.append(f"{cue_times[cid]:.2f}\t{rel}\t{db}")
    (ROOT / "sfx-cues.tsv").write_text("\n".join(sfx_lines) + "\n", encoding="utf8")

    print(
        json.dumps(
            {
                "totalDuration": timeline["totalDuration"],
                "voice": timeline["voice"],
                "scenes": [
                    {
                        "id": s["id"],
                        "start": s["start"],
                        "end": s["end"],
                        "cues": [c["id"] for c in s["cues"]],
                    }
                    for s in timeline_scenes
                ],
            },
            ensure_ascii=False,
            indent=2,
        )
    )
    print(f"[edge-vo] voiceover {voiceover} · {total:.2f}s", file=sys.stderr)
    return 0


if __name__ == "__main__":
    import asyncio

    raise SystemExit(asyncio.run(main()))
