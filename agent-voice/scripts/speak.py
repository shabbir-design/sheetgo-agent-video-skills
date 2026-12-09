#!/usr/bin/env python3
"""Generate voice lines for an agent with Qwen3-TTS (CPU) and write a timing manifest.

  python3 scripts/speak.py --agent anna-list --lines lines.json --out /work/jobs/<job>/audio

lines.json: [{"id": "line_01", "text": "..."}, ...]
Output: <out>/<id>.mp3 (trimmed, loudness-normalised) and <out>/manifest.json:
  {"lines": [{"id", "text", "file", "dur", "segments": [[start, end], ...]}]}
`segments` are the spoken phrases between pauses; the video skill uses them to sync on-screen cues.
"""
import argparse
import json
import os
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from audio_utils import duration, finish, label_segments, speech_segments, write_manifest  # noqa: E402

SKILL = Path(__file__).resolve().parent.parent
MODELS = Path(os.environ.get("QWEN_TTS_MODELS", "/opt/qwen-tts-models"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--agent", required=True)
    ap.add_argument("--lines", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--only", help="comma-separated ids to (re)generate; others are kept")
    ap.add_argument("--seed", type=int, default=7)
    args = ap.parse_args()

    vdir = SKILL / "voices" / args.agent
    cfg_path = vdir / "voice.json"
    if not cfg_path.exists():
        sys.exit(f"No approved voice for '{args.agent}'. Propose one (create_voice.py), get it approved, then approve_voice.py.")
    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    lines = json.loads(Path(args.lines).read_text(encoding="utf-8"))
    only = set(args.only.split(",")) if args.only else None
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)

    import soundfile as sf
    import torch
    from qwen_tts import Qwen3TTSModel

    torch.set_num_threads(max(1, os.cpu_count() or 1))
    model = Qwen3TTSModel.from_pretrained(str(MODELS / cfg["model"]), device_map="cpu", dtype=torch.float32)
    prompt = model.create_voice_clone_prompt(ref_audio=str(vdir / cfg["ref_audio"]), ref_text=cfg["ref_text"],
                                             x_vector_only_mode=False)

    with tempfile.TemporaryDirectory() as tmp:
        for ln in lines:
            if only and ln["id"] not in only:
                continue
            t0 = time.time()
            torch.manual_seed(args.seed)
            wavs, sr = model.generate_voice_clone(text=ln["text"], language=cfg.get("language", "English"),
                                                  voice_clone_prompt=prompt)
            raw = os.path.join(tmp, ln["id"] + ".wav")
            sf.write(raw, wavs[0], sr)
            finish(raw, str(out / f"{ln['id']}.mp3"))
            print(f"{ln['id']}: {time.time() - t0:.1f}s", flush=True)

    entries = []
    for ln in lines:
        f = out / f"{ln['id']}.mp3"
        if f.exists():
            entries.append({"id": ln["id"], "text": ln["text"], "file": f.name,
                            "dur": duration(str(f)), "segments": label_segments(ln["text"], speech_segments(str(f)))})
    write_manifest(entries, str(out / "manifest.json"))
    print(f"manifest: {out / 'manifest.json'}")


if __name__ == "__main__":
    main()
