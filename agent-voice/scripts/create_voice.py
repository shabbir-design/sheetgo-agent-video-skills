#!/usr/bin/env python3
"""Create (or replace) a fixed voice profile for an agent.

Clone from a clip you have the rights to:
  python3 scripts/create_voice.py --agent anna-list --clone ref.mp3 --ref-text "exact words in the clip"

Design a new voice from a description (needs setup.sh --design; slow on CPU, one-time):
  python3 scripts/create_voice.py --agent anna-list --describe "Warm, confident female voice, mid-30s, lightly British..."

Result: a CANDIDATE in voices/<agent>/candidate/ (ref.wav, voice.json, preview.mp3).
Send preview.mp3 to the approver; only after their OK run scripts/approve_voice.py --agent <agent>,
which makes it the agent's fixed voice. Try again with another --seed or wording if they don't like it.
"""
import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
MODELS = Path(os.environ.get("QWEN_TTS_MODELS", "/opt/qwen-tts-models"))
SAMPLE_TEXT = (
    "Hi, I'm here to help. Every morning I check what changed, I keep the facts clear, "
    "and I tell you only what matters today."
)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--agent", required=True, help="slug, e.g. anna-list")
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--clone", help="reference clip (5-15 s of clean speech)")
    g.add_argument("--describe", help="natural-language voice description")
    ap.add_argument("--ref-text", help="exact transcript of --clone clip")
    ap.add_argument("--language", default="English")
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--preview-text", default="Hi, I'm here to help. Every morning I check what changed, and I tell you only what matters today.")
    args = ap.parse_args()

    out = SKILL / "voices" / args.agent / "candidate"
    out.mkdir(parents=True, exist_ok=True)
    ref = out / "ref.wav"

    if args.clone:
        if not args.ref_text:
            ap.error("--ref-text is required with --clone (the exact words spoken in the clip)")
        # mono 24 kHz, max 15 s, trimmed
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", args.clone, "-t", "15", "-ac", "1", "-ar", "24000",
                        "-af", "silenceremove=start_periods=1:start_threshold=-45dB", str(ref)], check=True)
        ref_text = args.ref_text.strip()
        source = {"mode": "clone", "from": os.path.basename(args.clone)}
    else:
        import soundfile as sf
        import torch
        from qwen_tts import Qwen3TTSModel

        model = Qwen3TTSModel.from_pretrained(str(MODELS / "Qwen3-TTS-12Hz-1.7B-VoiceDesign"),
                                              device_map="cpu", dtype=torch.float32)
        torch.manual_seed(args.seed)
        wavs, sr = model.generate_voice_design(text=SAMPLE_TEXT, language=args.language, instruct=args.describe)
        sf.write(str(ref), wavs[0], sr)
        ref_text = SAMPLE_TEXT
        source = {"mode": "design", "description": args.describe}

    cfg = {
        "agent": args.agent,
        "language": args.language,
        "model": "Qwen3-TTS-12Hz-0.6B-Base",
        "ref_audio": "ref.wav",
        "ref_text": ref_text,
        "source": source,
    }
    (out / "voice.json").write_text(json.dumps(cfg, indent=2, ensure_ascii=False), encoding="utf-8")

    # preview clip in the new voice, for the approver to listen to
    import soundfile as sf
    import torch
    from qwen_tts import Qwen3TTSModel
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from audio_utils import finish
    clone = Qwen3TTSModel.from_pretrained(str(MODELS / cfg["model"]), device_map="cpu", dtype=torch.float32)
    torch.manual_seed(args.seed)
    wavs, sr = clone.generate_voice_clone(text=args.preview_text, language=args.language,
                                          ref_audio=str(ref), ref_text=ref_text)
    raw = out / "preview.wav"
    sf.write(str(raw), wavs[0], sr)
    finish(str(raw), str(out / "preview.mp3"))
    raw.unlink()
    print(f"Candidate voice: {out}  (send preview.mp3 for approval, then run approve_voice.py)")


if __name__ == "__main__":
    main()
