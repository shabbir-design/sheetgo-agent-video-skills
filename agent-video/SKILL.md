---
name: agent-video
description: Make short marketing videos (9:16 MP4 by default, 16:9 on request) for Sheetgo AI agents: agent introductions, feature spotlights, use cases, how-to-start and campaign series, with the agent speaking in first person and working in a Slack-style chat. Built from a scene library in Remotion, voiced with the agent-voice skill (Qwen3-TTS). Use when someone asks for a video, demo, promo, ad or campaign for an agent.
---

# Agent video

Output: `video-9x16.mp4` (vertical, the default format), plus `video-16x9.mp4` only when someone asks for landscape. 20-50 s, the agent's own voice, burned-in captions. The template is `template/` (Remotion): a video is a list of scenes from a **scene library** (hook, statement, chat, intro, steps, beforeafter, proof, cta) and everything on screen comes from one props file. The story is designed fresh for every brief; the look, voice and quality stay consistent.

## Agent assets (read-only, from the assets repo)
Every agent's approved assets live in the private GitHub repo **Sheetgo/sheetgo-agent-assets**, one folder per agent:
- `agents/<agent-slug>/voice.json`: ElevenLabs voice ID, voice description, approval
- `agents/<agent-slug>/voice_preview.mp3`: the approved voice sample
- `agents/<agent-slug>/cv.pdf`: the agent's CV
- `agents/<agent-slug>/profile.png` or `profile.jpg`: the agent's photo

Rules:
- **Read only.** Clone or pull it with the read-only token you were given, then copy what you need into this skill's own folder and work on the copies. Never commit, push, open pull requests or issues, or change anything in that repo.
- **Use only this repo for agent assets.** Don't go to Google Drive or any other source for them. If the agent's folder or a file is missing, ask the approver to add it to the repo.
- CVs are Sheetgo confidential: use them to understand the agent, never attach, quote at length or post them anywhere.
- If access is refused, stop and tell the approver; don't look for another route.

## Workflow

**Read `references/lessons-and-checklist.md` first.** It is the full process behind the Anna List video and every correction reviewers made; most mistakes it lists are easy to repeat.

### 1. Brief
Collect: agent name and role, what the agent actually does (CV, playbook), **a screenshot or recording of its real first conversation in Slack**, the target audience and campaign, the agent's photo (square, face centred) **and where it came from**, and the CTA link. Don't invent capabilities or flows: every claim and every chat step on screen must be something the agent really does. If something is unclear, ask the approver before writing.

### 2. Voice check -> approval (only if the agent has no approved voice yet)
If `<agent-voice>/voices/<slug>/voice.json` doesn't exist, follow the agent-voice skill: propose a voice description to the approver, wait for OK, make a candidate, send `preview.mp3`, wait for OK, then `approve_voice.py`. Don't continue to the script until the voice is approved.

The approver is the person who asked for the video, or whoever they named to manage videos. Approvals happen in the same Slack thread.

### 3. Story, script + scene plan -> approval
Follow `references/story-guide.md`: decide what the video must achieve, pick a format (agent introduction, feature spotlight, use case, how to start, campaign series, objection handling), then choose scenes from `references/scene-library.md`. Write `script.json` (shape: `references/examples/anna-intro.script.json`; one line per scene). Never reuse another video's lines, chips or numbers: write for this agent, this audience and this brief. Post the plan to the approver in Slack (format and why, the voice lines, one line per scene on what's on screen, CTA, length). **Wait for an explicit OK before making voice or video.** Apply changes and re-confirm if they are large.

### 4. Voice
Create `<job>/lines.json` from the lines (ids `line_01`, `line_02`, ... in scene order) and run the agent-voice skill:
`python3 <agent-voice>/scripts/speak.py --agent <slug> --lines <job>/lines.json --out <job>/audio`

### 5. Sync cues to the voice
Open `<job>/audio/manifest.json`. Point every cue in `script.json` (`at`, `labelAt`, `buttonAt`, `switchAt`) at the phrase that says it: `"seg:N"` (phrase N of that scene's line, from 0), `"seg:N+0.4"`, or `"phrase:Book"` when the manifest labelled the phrase. Numbers (seconds from the line's start) also work.

### 6. Build and render
```
python3 scripts/build_props.py --script <job>/script.json --manifest <job>/audio/manifest.json --photo <photo> --job <job-id>
bash scripts/render.sh <job>                 # QA stills, then the 9:16 MP4 (default)
bash scripts/render.sh <job> --with-16x9     # also the 16:9 MP4, only when asked
bash scripts/render.sh <job> --stills-only
```
Set `CHROME_PATH` if the server has its own Chrome/Chromium; otherwise Remotion downloads its headless browser on first run.

### 7. QA (always, before delivering)
Go through the checklist at the end of `references/lessons-and-checklist.md` using every image in `<job>/stills/` and the final MP4(s). Fix the script/props and re-render if anything fails.

### 8. Deliver
Reply in the same Slack thread with the MP4 (9:16; add 16:9 only if it was asked for), the length, one line on what it's for, the asset sources (photo, voice), and a ready-to-paste LinkedIn caption with the CTA link (with UTM) for the caption or first comment. Don't post anywhere else unless asked. Then apply review feedback by editing `script.json` and re-running steps 5-7 (re-voice only the lines whose text changed: `speak.py --only`).

## Rules
- The agent speaks in first person (a narrator was tested and rejected) and the video opens with the viewer's problem.
- Every video has at least one Slack chat scene showing the agent at work.
- Agent videos point to **247team.ai**. CTA: book a 15-minute activation call.
- Every chat question is answered in the same scene; every reply matches the message before it.
- Chat UI is a generic Slack-style window: never use Slack's logo or exact brand design.
- Company, people and numbers in demo scenes are fictional (e.g. Atlas Capital, Carlos Ruiz); the end card says so. Finance agents also say "Not investment advice".
- Don't claim feature parity with other products (e.g. "like Bloomberg").
- One agent = one fixed voice and photo across all videos.

## Files
- `template/` Remotion project: `src/AgentVideo.tsx` (scenes), `src/Root.tsx`, `video.example.json` (full props example; `npm run studio` previews it).
- `scripts/build_props.py`, `scripts/render.sh`
- `references/story-guide.md` (formats, how to write a fresh story for any brief), `references/scene-library.md` (every scene type and its fields), `references/lessons-and-checklist.md` (process, review lessons, QA checklist), `references/examples/` (an agent introduction script and a feature-campaign props file), `references/server-setup.md` (Docker requirements).
