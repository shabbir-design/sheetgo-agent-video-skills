# Server / Docker requirements

Both skills run on CPU; no GPU is required.

**System packages (Debian/Ubuntu):** `ffmpeg sox git curl ca-certificates` plus the libraries headless Chrome needs:
`libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2 libpango-1.0-0 libcairo2 fonts-noto-color-emoji fonts-dejavu`

**Runtimes:** Node.js 20+ (Remotion), Python 3.10+ (Qwen3-TTS).

**One-time installs**
```
cd <agent-video>/template && npm ci          # or npm install
bash <agent-voice>/scripts/setup.sh           # torch CPU + qwen-tts + 0.6B model
```
Network needed once: npm registry, PyPI, download.pytorch.org, Hugging Face (or ModelScope) for the model, and remotion.media for Remotion's headless browser (or set `CHROME_PATH` to an installed Chrome/Chromium).

**Resources:** 4+ CPU cores and 8 GB RAM recommended. A ~45 s 1080p video renders in roughly 5-10 minutes per format on 2-4 cores; voice is tens of seconds per line on CPU (measure on your server).

**Persistent paths:** keep `voices/` (agent voice profiles) and `$QWEN_TTS_MODELS` on a mounted volume so they survive container rebuilds.
