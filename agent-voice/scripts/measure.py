#!/usr/bin/env python3
"""Build manifest.json for clips made elsewhere (e.g. ElevenLabs), so the video skill can sync to them.

  python3 scripts/measure.py --lines lines.json --dir /work/jobs/<job>/audio [--clean]

Expects <dir>/<id>.mp3 for every id in lines.json. --clean trims silence and normalises loudness first.
"""
import argparse
import json
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from audio_utils import duration, finish, label_segments, speech_segments, write_manifest  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--lines", required=True)
ap.add_argument("--dir", required=True)
ap.add_argument("--clean", action="store_true")
a = ap.parse_args()
d = Path(a.dir)
entries = []
for ln in json.loads(Path(a.lines).read_text(encoding="utf-8")):
    f = d / f"{ln['id']}.mp3"
    if not f.exists():
        sys.exit(f"missing {f}")
    if a.clean:
        with tempfile.TemporaryDirectory() as tmp:
            src = Path(tmp) / "src.mp3"
            shutil.copy(f, src)
            finish(str(src), str(f))
    entries.append({"id": ln["id"], "text": ln["text"], "file": f.name, "dur": duration(str(f)), "segments": label_segments(ln["text"], speech_segments(str(f)))})
write_manifest(entries, str(d / "manifest.json"))
print(json.dumps({"lines": entries}, indent=1, ensure_ascii=False))
