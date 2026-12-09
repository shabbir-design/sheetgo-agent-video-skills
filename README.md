# Sheetgo agent video skills

Two agent skills that let a Sheetgo OpenClaw agent make short marketing videos for Sheetgo's AI agents (Anna List, Pip Lyne, Ivy Stockwell, Cam Payne, ...), end to end on a server, with approvals in Slack.

| Skill | What it does |
|-------|--------------|
| [`agent-voice/`](agent-voice/SKILL.md) | Gives every agent one fixed, approved voice (Qwen3-TTS, runs on CPU) and generates voice lines plus a timing manifest. |
| [`agent-video/`](agent-video/SKILL.md) | Plans a fresh story for each brief (agent intro, feature spotlight, use case, how to start, campaign series), builds it from a scene library in Remotion, syncs it to the voice and renders a 9:16 MP4 (16:9 on request). |

## Flow
1. Brief from the requester in Slack.
2. Voice check: if the agent has no approved voice, the agent proposes a voice description → approval → voice sample → approval.
3. Story + script + scene plan → approval.
4. Voice lines (Qwen3-TTS) → cues synced to the spoken phrases → render → QA stills → delivery in the same Slack thread.

## Setup
See [`agent-video/references/server-setup.md`](agent-video/references/server-setup.md). In short: ffmpeg, sox, Node 20+, Python 3.10+, then
```
cd agent-video/template && npm ci
bash agent-voice/scripts/setup.sh
```
No GPU required.

## Key docs
- [`agent-video/references/story-guide.md`](agent-video/references/story-guide.md): how to pick a format and write a fresh story
- [`agent-video/references/scene-library.md`](agent-video/references/scene-library.md): every scene type and its fields
- [`agent-video/references/lessons-and-checklist.md`](agent-video/references/lessons-and-checklist.md): how the first video (Anna List) was made, review lessons, QA checklist
- [`agent-video/references/examples/`](agent-video/references/examples/): an agent introduction script and a feature-campaign example

## Preview the example
```
cd agent-video/template && npm ci && npm run studio
```
The bundled example (`video.example.json`, `public/jobs/example/`) is the Anna List introduction video.
