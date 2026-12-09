#!/usr/bin/env bash
# One-time install of Qwen3-TTS (CPU) and the voice model on the agent server.
# Usage: bash scripts/setup.sh            -> installs the 0.6B Base model (voice cloning)
#        bash scripts/setup.sh --design   -> also installs the 1.7B VoiceDesign model (make a voice from a description)
set -euo pipefail
MODELS_DIR="${QWEN_TTS_MODELS:-/opt/qwen-tts-models}"
mkdir -p "$MODELS_DIR"

command -v ffmpeg >/dev/null || { echo "ffmpeg is required (apt-get install -y ffmpeg sox)"; exit 1; }

python3 -m pip install --upgrade pip
# CPU build of torch keeps the image small; swap the index URL for a CUDA build on a GPU server.
python3 -m pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu
python3 -m pip install qwen-tts soundfile "huggingface_hub[cli]"

dl() { huggingface-cli download "$1" --local-dir "$MODELS_DIR/$(basename "$1")"; }
dl Qwen/Qwen3-TTS-12Hz-0.6B-Base
if [[ "${1:-}" == "--design" ]]; then dl Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign; fi

echo "Done. Models in $MODELS_DIR"
echo "If Hugging Face is blocked, use ModelScope instead: pip install modelscope && modelscope download --model Qwen/Qwen3-TTS-12Hz-0.6B-Base --local_dir $MODELS_DIR/Qwen3-TTS-12Hz-0.6B-Base"
