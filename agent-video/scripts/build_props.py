#!/usr/bin/env python3
"""Turn an approved script + the voice manifest into Remotion props.

  python3 scripts/build_props.py --script <job>/script.json --manifest <job>/audio/manifest.json \
      --photo <agent photo> --job <job-id> [--template <template dir>]

script.json is the same shape as template/video.example.json, except:
  - "lines" holds only the texts, one per scene, in scene order: [{"text": "...", "hold": 1.2?, "caption": "..."?}]
    (voice ids line_01, line_02, ... in the same order)
  - any "at" / "labelAt" / "buttonAt" cue can be a number (seconds from the line's start) or a reference
    to the voice: "seg:N" (start of spoken phrase N, counting from 0), "seg:N+0.4", or
    "phrase:<start of phrase text>" when the manifest labelled that phrase.
It copies the audio and photo into template/public/jobs/<job>/ and writes <job dir>/props.json.
"""
import argparse
import json
import re
import shutil
import sys
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
CUE_KEYS = {"at", "labelAt", "buttonAt", "switchAt"}


def resolve(val, line, where):
    if isinstance(val, (int, float)):
        return float(val)
    segs = line["segments"]
    m = re.fullmatch(r"seg:(\d+)([+-][0-9.]+)?", str(val))
    if m:
        i = int(m.group(1))
        if i >= len(segs):
            sys.exit(f"{where}: {val} but {line['id']} has only {len(segs)} spoken phrases {[(s['start'], s['phrase']) for s in segs]}")
        return round(segs[i]["start"] + float(m.group(2) or 0), 2)
    m = re.fullmatch(r"phrase:(.+?)([+-][0-9.]+)?", str(val))
    if m:
        want = m.group(1).strip().lower()
        for s in segs:
            if s["phrase"] and s["phrase"].lower().startswith(want):
                return round(s["start"] + float(m.group(2) or 0), 2)
        sys.exit(f"{where}: no labelled phrase starting with '{want}' in {line['id']}; use seg:N instead")
    sys.exit(f"{where}: cannot read cue {val!r}")


def walk(node, line, path):
    if isinstance(node, dict):
        for k, v in node.items():
            if k in CUE_KEYS:
                node[k] = resolve(v, line, f"{path}.{k}")
            else:
                walk(v, line, f"{path}.{k}")
    elif isinstance(node, list):
        for i, v in enumerate(node):
            walk(v, line, f"{path}[{i}]")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--script", required=True)
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--photo", required=True)
    ap.add_argument("--job", required=True)
    ap.add_argument("--template", default=str(SKILL / "template"))
    a = ap.parse_args()

    script = json.loads(Path(a.script).read_text(encoding="utf-8"))
    manifest = json.loads(Path(a.manifest).read_text(encoding="utf-8"))["lines"]
    n = len(script["lines"])
    if n != len(script["scenes"]) or n != len(manifest):
        sys.exit(f"lines, scenes and voice clips must match one-to-one (lines {n}, scenes {len(script['scenes'])}, clips {len(manifest)})")

    pub = Path(a.template) / "public" / "jobs" / a.job
    pub.mkdir(parents=True, exist_ok=True)
    audio_dir = Path(a.manifest).parent
    for m in manifest:
        shutil.copy(audio_dir / m["file"], pub / m["file"])
    photo_name = "agent" + Path(a.photo).suffix.lower()
    shutil.copy(a.photo, pub / photo_name)

    props = dict(script)
    props["voice"] = True
    props["agent"] = dict(script["agent"], photo=f"jobs/{a.job}/{photo_name}")
    props["lines"] = [
        {"text": s.get("caption", s["text"]), "file": f"jobs/{a.job}/{m['file']}", "dur": m["dur"], **({"hold": s["hold"]} if "hold" in s else {})}
        for s, m in zip(script["lines"], manifest)
    ]
    props["scenes"] = json.loads(json.dumps(script["scenes"]))
    for i, scene in enumerate(props["scenes"]):
        walk(scene, manifest[i], f"scenes[{i}]({scene.get('type')})")

    out = Path(a.script).parent / "props.json"
    out.write_text(json.dumps(props, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"props: {out}")


if __name__ == "__main__":
    main()
