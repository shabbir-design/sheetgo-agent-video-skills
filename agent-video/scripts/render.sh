#!/usr/bin/env bash
# Render both formats (and QA stills) for a job.
# Usage: bash scripts/render.sh <job dir containing props.json> [--stills-only | --with-16x9]
# Default: QA stills + the 9:16 video. --with-16x9 also renders landscape (only when asked).
set -euo pipefail
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
TPL="${AGENT_VIDEO_TEMPLATE:-$SKILL/template}"
JOB="$(cd "$1" && pwd)"
PROPS="$JOB/props.json"
[[ -f "$PROPS" ]] || { echo "missing $PROPS (run build_props.py first)"; exit 1; }
BROWSER_FLAG=()
[[ -n "${CHROME_PATH:-}" ]] && BROWSER_FLAG=(--browser-executable="$CHROME_PATH")

cd "$TPL"
[[ -d node_modules ]] || npm ci --no-audit --no-fund || npm install --no-audit --no-fund

# QA stills: the middle of every scene, both formats
mkdir -p "$JOB/stills"
# total frames, same formula as timeline() in AgentVideo.tsx
TOTAL=$(python3 - "$PROPS" <<'PY'
import json, sys
p = json.load(open(sys.argv[1]))
d = [l["dur"] for l in p["lines"]]
h = [l.get("hold", 1.6 if i == 1 else 0) for i, l in enumerate(p["lines"])]
s = [0.3]
for i in range(1, 7):
    s.append(s[-1] + d[i - 1] + 0.45 + h[i - 1])
print(round((s[6] + d[6] + 2.8) * 30))
PY
)
COMPS=(AgentVideoVertical)
[[ "${2:-}" == "--with-16x9" ]] && COMPS+=(AgentVideo)
for comp in "${COMPS[@]}"; do
  for pct in 8 22 34 47 60 74 86 97; do
    f=$(( TOTAL * pct / 100 ))
    npx remotion still src/index.ts "$comp" "$JOB/stills/${comp}_${pct}.png" --frame="$f" --props="$PROPS" --log=error "${BROWSER_FLAG[@]}"
  done
done
echo "stills: $JOB/stills"
[[ "${2:-}" == "--stills-only" ]] && exit 0

npx remotion render src/index.ts AgentVideoVertical "$JOB/video-9x16.mp4" --props="$PROPS" --codec=h264 --crf=20 --log=error "${BROWSER_FLAG[@]}"
echo "video: $JOB/video-9x16.mp4"
if [[ "${2:-}" == "--with-16x9" ]]; then
  npx remotion render src/index.ts AgentVideo "$JOB/video-16x9.mp4" --props="$PROPS" --codec=h264 --crf=20 --log=error "${BROWSER_FLAG[@]}"
  echo "video: $JOB/video-16x9.mp4"
fi
