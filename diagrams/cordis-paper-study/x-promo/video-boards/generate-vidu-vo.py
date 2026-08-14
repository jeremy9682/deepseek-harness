#!/usr/bin/env python3
"""Generate explainer VO with Vidu neural TTS (VIDU_TOKEN on this machine).

Copied from local OSS, not invented:
- yunchou-promo-video: one short spoken sentence, punctuation = breath
- OpenMontage voice-performance-director: sample gate + delivery emotion
- huashu narrate-pipeline: ## scene + [[cue]] → measured timeline + scene gaps
- vidu-skills: task tts + subtitle JSON, --schedule-mode normal
"""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SCRIPT = ROOT / "script.md"
OUT = ROOT / "_narration"
HTML = ROOT / "ab-explainer.html"
VOICE = "Chinese (Mandarin)_Gentleman"
SPEED = "0.95"
HOLD_TAIL = 1.15
POLL_SEC = 4
POLL_LIMIT = 90
# Vidu rejects free-text --emotion (FieldInvalid). Delivery comes from
# short sentences + punctuation, not the emotion flag.
SFX_MAP = [
    ("axes", "transition/slide-in.mp3", "-18"),
    ("pop", "container/card-snap.mp3", "-16"),
    ("list", "transition/whoosh.mp3", "-18"),
    ("click", "ui/click.mp3", "-16"),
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


def spoken_of(chunks: list[dict[str, str | None]]) -> str:
    return re.sub(r"\s+", " ", " ".join(str(c["text"] or "") for c in chunks)).strip()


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
            "4",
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


def run_json(argv: list[str]) -> dict:
    proc = subprocess.run(argv, capture_output=True, text=True)
    raw = (proc.stdout or "").strip() or (proc.stderr or "").strip()
    try:
        data = json.loads(proc.stdout or "{}")
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"vidu-cli not JSON: {raw[:400]}") from exc
    if proc.returncode != 0 or data.get("ok") is False:
        raise RuntimeError(f"vidu-cli failed: {raw[:600]}")
    return data


def submit_tts(text: str, prompt_path: Path) -> str:
    prompt_path.write_text(text, encoding="utf8")
    data = run_json(
        [
            "vidu-cli",
            "task",
            "tts",
            "--prompt-path",
            str(prompt_path),
            "--voice-id",
            VOICE,
            "--speed",
            SPEED,
            "--volume",
            "90",
            "--language-boost",
            "Chinese",
            "--schedule-mode",
            "normal",
        ]
    )
    task_id = data.get("task_id") or data.get("id")
    if not task_id:
        raise RuntimeError(f"no task_id: {json.dumps(data, ensure_ascii=False)[:400]}")
    return str(task_id)


def poll_task(task_id: str) -> dict:
    for _ in range(POLL_LIMIT):
        data = run_json(["vidu-cli", "task", "get", task_id])
        state = data.get("state") or data.get("status") or ""
        if state in {"success", "failed", "canceled"}:
            if state != "success":
                raise RuntimeError(
                    f"tts {state} err_code={data.get('err_code')} err_msg={data.get('err_msg')}"
                )
            return data
        time.sleep(POLL_SEC)
    raise RuntimeError(f"tts poll timeout {task_id}")


def download_task(task_id: str, dest_dir: Path) -> tuple[Path, Path | None]:
    dest_dir.mkdir(parents=True, exist_ok=True)
    data = run_json(["vidu-cli", "task", "get", task_id, "--output", str(dest_dir)])
    files = [Path(p) for p in (data.get("downloaded_files") or [])]
    if not files:
        files = sorted(dest_dir.glob(f"{task_id}*"))
    audio = next((p for p in files if p.suffix.lower() in {".mp3", ".wav", ".m4a", ".aac"}), None)
    sub = next((p for p in files if "subtitle" in p.name.lower() or p.suffix == ".json"), None)
    if audio is None:
        raise RuntimeError(f"no audio downloaded for {task_id}: {files}")
    return audio, sub


def flatten_words(payload: object) -> list[dict[str, float | str]]:
    words: list[dict[str, float | str]] = []

    def take(item: dict) -> None:
        text = item.get("text") or item.get("word") or item.get("content")
        start = item.get("start")
        end = item.get("end")
        if start is None:
            start = (
                item.get("time_begin")
                or item.get("begin_time")
                or item.get("start_time")
                or item.get("ts")
            )
        if end is None:
            end = item.get("time_end") or item.get("end_time") or item.get("te")
        if text is None or start is None:
            return
        start_f = float(start)
        end_f = float(end) if end is not None else start_f
        if end_f > 50 or start_f > 50:
            start_f /= 1000.0
            end_f /= 1000.0
        words.append({"text": str(text), "start": start_f, "end": end_f})

    def walk(node: object) -> None:
        if isinstance(node, dict):
            if any(k in node for k in ("word", "text", "content")) and any(
                k in node for k in ("start", "end", "begin_time", "start_time", "ts")
            ):
                take(node)
            for key in ("words", "word_list", "utterances", "segments", "cues", "items"):
                if key in node:
                    walk(node[key])
            for val in node.values():
                if isinstance(val, (list, dict)):
                    walk(val)
        elif isinstance(node, list):
            for item in node:
                walk(item)

    walk(payload)
    words.sort(key=lambda w: float(w["start"]))
    return words


def cue_times_from_words(
    chunks: list[dict[str, str | None]],
    words: list[dict[str, float | str]],
    scene_dur: float,
) -> list[tuple[str, float]]:
    spoken = spoken_of(chunks)
    if not spoken:
        return []
    useful = len(words) >= 2 and (float(words[-1]["end"]) - float(words[0]["start"])) < scene_dur * 0.95
    if useful:
        ends: list[tuple[int, float]] = []
        joined_n = 0
        for w in words:
            joined_n += len(re.sub(r"\s+", "", str(w["text"])))
            ends.append((joined_n, float(w["end"])))
        prefix = 0
        out: list[tuple[str, float]] = []
        for chunk in chunks:
            prefix += len(re.sub(r"\s+", "", str(chunk["text"] or "")))
            if not chunk["cueAfter"]:
                continue
            hit = next((t for n, t in ends if n >= prefix), scene_dur)
            out.append((str(chunk["cueAfter"]), min(scene_dur, max(0.0, hit))))
        return out

    prefix = 0
    total = max(1, len(re.sub(r"\s+", "", spoken)))
    out = []
    for chunk in chunks:
        prefix += len(re.sub(r"\s+", "", str(chunk["text"] or "")))
        if chunk["cueAfter"]:
            out.append((str(chunk["cueAfter"]), scene_dur * prefix / total))
    return out


def patch_html(timeline: dict) -> None:
    html = HTML.read_text(encoding="utf8")
    html = re.sub(
        r"<script>window\.TIMELINE = .*?;\s*</script>",
        "<script src=\"_narration/timeline.inline.js\"></script>",
        html,
        count=1,
        flags=re.S,
    )
    html = html.replace(
        "口播为 edge-tts Xiaoxiao Neural（无云 TTS key）。",
        "口播为 Vidu Gentleman（本机 VIDU_TOKEN）。",
    )
    HTML.write_text(html, encoding="utf8")


def main() -> int:
    if not SCRIPT.exists():
        print(f"missing {SCRIPT}", file=sys.stderr)
        return 1
    if shutil.which("vidu-cli") is None:
        print("need vidu-cli on PATH", file=sys.stderr)
        return 1
    if shutil.which("ffmpeg") is None or shutil.which("ffprobe") is None:
        print("need ffmpeg/ffprobe on PATH", file=sys.stderr)
        return 1

    meta, scenes = parse_script(SCRIPT.read_text(encoding="utf8"))
    gap = float(meta.get("gap") or 0.55)
    if OUT.exists():
        shutil.rmtree(OUT)
    audio_dir = OUT / "audio"
    raw_dir = OUT / "vidu-raw"
    chunks_dir = OUT / "chunks"
    audio_dir.mkdir(parents=True)
    raw_dir.mkdir(parents=True)
    chunks_dir.mkdir(parents=True)

    print(f"[vidu-vo] voice={VOICE} speed={SPEED} gap={gap}s", file=sys.stderr)

    timeline_scenes = []
    concat_list: list[Path] = []
    t = 0.0
    gap_file = chunks_dir / "scene-gap.mp3"
    if gap > 0:
        write_silence(gap, gap_file)

    for i, scene in enumerate(scenes):
        pieces = split_cues(scene["raw"])
        spoken = spoken_of(pieces)
        print(f"[vidu-vo] ({i + 1}/{len(scenes)}) {scene['id']}", file=sys.stderr)
        prompt = raw_dir / f"{scene['id']}.txt"
        task_id = submit_tts(spoken, prompt)
        poll_task(task_id)
        dest = raw_dir / scene["id"]
        audio, sub_path = download_task(task_id, dest)
        scene_mp3 = audio_dir / f"{scene['id']}.mp3"
        shutil.copy2(audio, scene_mp3)
        scene_dur = duration_of(scene_mp3)
        words: list[dict[str, float | str]] = []
        if sub_path and sub_path.exists():
            try:
                words = flatten_words(json.loads(sub_path.read_text(encoding="utf8")))
            except json.JSONDecodeError:
                words = []
        cues = []
        chunks = []
        cursor = 0.0
        for piece in pieces:
            text = str(piece["text"] or "").strip()
            if not text:
                continue
            share = len(re.sub(r"\s+", "", text)) / max(
                1, len(re.sub(r"\s+", "", spoken))
            )
            end = min(scene_dur, cursor + scene_dur * share)
            chunk_words = [
                {
                    "text": w["text"],
                    "start": round(float(w["start"]), 6),
                    "end": round(float(w["end"]), 6),
                    "absoluteStart": round(t + float(w["start"]), 6),
                    "absoluteEnd": round(t + float(w["end"]), 6),
                }
                for w in words
                if cursor - 0.02 <= float(w["start"]) < end + 0.02
            ]
            chunks.append(
                {
                    "text": text,
                    "start": round(cursor, 6),
                    "end": round(end, 6),
                    "absoluteStart": round(t + cursor, 6),
                    "absoluteEnd": round(t + end, 6),
                    "words": chunk_words,
                }
            )
            cursor = end
        for cid, offset in cue_times_from_words(pieces, words, scene_dur):
            cues.append(
                {
                    "id": cid,
                    "offset": round(offset, 6),
                    "absoluteTime": round(t + offset, 6),
                }
            )
        timeline_scenes.append(
            {
                "id": scene["id"],
                "start": round(t, 6),
                "end": round(t + scene_dur, 6),
                "duration": round(scene_dur, 6),
                "audio": f"audio/{scene['id']}.mp3",
                "text": spoken,
                "chunks": chunks,
                "cues": cues,
                "taskId": task_id,
            }
        )
        concat_list.append(scene_mp3)
        t += scene_dur
        print(f"  {scene_dur:.2f}s · cues {[c['id'] for c in cues]}", file=sys.stderr)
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
        "voice": f"vidu:{VOICE}",
        "speed": float(SPEED),
        "gap": gap,
        "totalDuration": round(total, 3),
        "voiceover": "voiceover.mp3",
        "note": (
            "Vidu neural TTS，音色 Chinese (Mandarin)_Gentleman。"
            "按 yunchou 短句 + OpenMontage 气口 + 花叔 scene gap 实测时长。"
            "鉴权变量 VIDU_TOKEN；豆包仍缺 DOUBAO_TTS_API_KEY / DOUBAO_APP_ID+DOUBAO_ACCESS_KEY。"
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
    patch_html(timeline)

    cue_times = {c["id"]: c["absoluteTime"] for s in timeline_scenes for c in s["cues"]}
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
    print(f"[vidu-vo] voiceover {voiceover} · {total:.2f}s", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
