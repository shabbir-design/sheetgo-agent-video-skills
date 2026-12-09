"""Shared helpers: clean up a clip with ffmpeg and measure its speech segments."""
import json
import re
import subprocess


def run(cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True)


def finish(src_wav: str, dst_mp3: str) -> None:
    """Trim silence at both ends, normalise loudness, write 44.1 kHz mono MP3."""
    af = (
        "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,"
        "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,"
        "loudnorm=I=-16:TP=-1.5:LRA=11"
    )
    run(["ffmpeg", "-v", "error", "-y", "-i", src_wav, "-af", af, "-ar", "44100", "-ac", "1", "-b:a", "160k", dst_mp3])


def duration(path: str) -> float:
    out = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]).stdout
    return round(float(out.strip()), 2)


def speech_segments(path: str, noise_db: int = -32, min_pause: float = 0.08):
    """Return [[start, end], ...] of speech, split at pauses longer than min_pause seconds."""
    err = subprocess.run(
        ["ffmpeg", "-i", path, "-af", f"silencedetect=n={noise_db}dB:d={min_pause}", "-f", "null", "-"],
        capture_output=True, text=True,
    ).stderr
    total = duration(path)
    starts = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", err)]
    silences = list(zip(starts, ends + [total] * (len(starts) - len(ends))))
    segs, cur = [], 0.0
    for s, e in silences:
        if s - cur > 0.05:
            segs.append([round(cur, 2), round(s, 2)])
        cur = e
    if total - cur > 0.05:
        segs.append([round(cur, 2), round(total, 2)])
    # drop blips (breaths, clicks) shorter than 0.15 s
    return [sg for sg in segs if sg[1] - sg[0] >= 0.15]


def write_manifest(entries, out_path: str) -> None:
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump({"lines": entries}, f, indent=2, ensure_ascii=False)


def label_segments(text: str, segs):
    """Pair each speech segment with the phrase it most likely holds (split at punctuation).
    Only filled when the counts match; otherwise phrase is null and the caller maps segments by ear/order."""
    phrases = [p.strip() for p in re.split(r"(?<=[.,!?;:\u2026])\s+", text.replace("...", "\u2026")) if p.strip()]
    if len(phrases) == len(segs):
        return [{"start": s[0], "end": s[1], "phrase": p} for s, p in zip(segs, phrases)]
    return [{"start": s[0], "end": s[1], "phrase": None} for s in segs]
