#!/usr/bin/env python3
"""Make an approved candidate the agent's fixed voice.

  python3 scripts/approve_voice.py --agent anna-list --approved-by "Shabbir"

Moves voices/<agent>/candidate/* to voices/<agent>/ (the previous voice is kept in voices/<agent>/previous/).
Only run after the approver has listened to candidate/preview.mp3 and said OK.
"""
import argparse
import datetime
import json
import shutil
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser()
ap.add_argument("--agent", required=True)
ap.add_argument("--approved-by", required=True)
a = ap.parse_args()

base = SKILL / "voices" / a.agent
cand = base / "candidate"
if not (cand / "voice.json").exists():
    raise SystemExit(f"No candidate voice in {cand}. Run create_voice.py first.")
if (base / "voice.json").exists():
    prev = base / "previous"
    shutil.rmtree(prev, ignore_errors=True)
    prev.mkdir()
    for name in ("voice.json", "ref.wav", "preview.mp3"):
        if (base / name).exists():
            shutil.move(str(base / name), prev / name)
for f in cand.iterdir():
    shutil.move(str(f), base / f.name)
cand.rmdir()
cfg = json.loads((base / "voice.json").read_text(encoding="utf-8"))
cfg["approved_by"] = a.approved_by
cfg["approved_at"] = datetime.date.today().isoformat()
(base / "voice.json").write_text(json.dumps(cfg, indent=2, ensure_ascii=False), encoding="utf-8")
print(f"{a.agent}: voice approved by {a.approved_by}")
