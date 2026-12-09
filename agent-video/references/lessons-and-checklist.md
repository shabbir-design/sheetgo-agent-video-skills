# How the Anna List video was made, and what the feedback taught us

This is the full process behind the first agent video (Anna List, Dec 2026) and every correction that came out of reviews. Follow it for every new agent video; the checklist at the end is the QA gate.

## 1. Understand the agent before writing anything
- Read the agent's **CV / profile** (role, what it does, tools it uses, its limits) and look at its **profile picture**.
- Look at the agent's **real behaviour in Slack** (ask for a screen recording or screenshot of the first conversation). The Anna video had to be redone because the first version invented an onboarding flow; the real one was "say hi → connect broker read-only (or send tickers) → answer rule questions → charter". Show the real flow and real UI details: the **AGENT** badge, replies in a **DM**, the **"Working ›" → "✓ Completed ›"** status.
- Read the business context (campaign brief, who the audience is, what the CTA should be). Anna's campaign targeted finance professionals (analysts, boutique asset managers, advisers, family offices, fintechs).
- Never claim capabilities the agent doesn't have, and never compare it to another product's coverage (e.g. "like Bloomberg").

## 2. Story: start with the problem
Reviewer feedback (Ansu): **never open with "Hi, I'm …"**. The first seconds must show the viewer's problem so they don't skip. The structure approved for Anna's *introduction* video is below. It is one format; campaigns and feature videos use other structures (see story-guide.md), but the rule "problem first" holds for all of them:
1. Hook: three short punches about the pain, the last one stings ("…you saw too late").
2. The question the viewer asks themselves.
3. "Hi, I'm <agent>" + role.
4. Trust: the limit that makes buyers comfortable (facts not advice; can see, can never trade).
5. The daily win (what arrives every morning, with two concrete examples and "the rest is quiet").
6. Proof (sources, years of data).
7. CTA: book a **15-minute** call; **247team.ai** for anything about agents.
Target ~35-45 s of voice. Length is secondary to a strong hook (a 34-47 s cut was accepted).

## 3. Voice: the agent speaks in first person
- A narrator version (male voice, "she watches…") was tried and rejected: **"Anna telling it herself felt much better."** Default to the agent's own voice for every line.
- One fixed voice per agent, approved by the person managing the video (see agent-voice skill). Calm, confident, professional; not salesy.
- Write for the ear: numbers spelled out ("eleven percent", "fifteen-minute"), "..." where a pause should land (the hook depends on it), short sentences.
- Captions keep digits ("11%", "15-minute").

## 4. Look and feel (what reviewers liked)
- Premium, minimal style from a reference video the team liked: warm off-white "paper" background with a faint tile pattern, soft blurred gradient (mesh) backgrounds, floating white cards with soft shadows, a cursor that clicks, words fading in with a slight blur, small monospace status labels ("▮ WATCHING 12 HOLDINGS"), one dark data scene, a clean end card.
- **The Slack interface must be visible** in the middle scenes (the user called it out when it was missing). Use the generic Slack-style window: dark sidebar, channels, DM with the agent, AGENT badge, composer with typing. No Slack logo or exact Slack branding.
- Hook items are **white chips with an emoji icon** (🔔 Price alerts (47), 📄 Q3 results.pdf, 📊 Portfolio_v7_FINAL.xlsx …), placed at fixed safe positions so none are cut off at the frame edge or overlap. One chip becomes the focus card.
- Agent photo in a rotating Sheetgo-colour ring; Sheetgo colours (blue #2979FF, pink #F80046, yellow #FFAB00, green #00CC3E, ink #1C272C).
- Burned-in captions (LinkedIn autoplays muted).

## 5. Conversation logic (the most common mistake)
- **Every question shown in chat must get its answer in the same scene.** Version 2 cut away while the agent was still "Working…", and the next scene showed an unrelated reply; the reviewer caught it. Keep the scene on screen (`hold`) until the answer lands.
- **Replies must match the message they answer.** "I give you facts, not advice" as a reply to "hi" was wrong; the trust scene now starts with the user asking "Can you buy or sell stocks for me?".
- A different moment in time gets a divider ("Monday", "Tuesday · 8:30 AM") so the viewer understands it's another conversation.
- Distinguish "the user asked" (question scene) from "the agent sends it by itself" (daily brief scene); the voice line must match what's on screen ("Every morning…" over the automatic brief).

## 6. Formats
- **Default is 9:16** (vertical, phone-first). Make 16:9 only when the requester asks for landscape. In 9:16 the Slack sidebar is hidden, text is larger, headlines stack and the hook chips use the vertical positions.

## 7. Facts, names, links, assets
- Demo company and people are fictional (Atlas Capital, Carlos Ruiz, Nordwind, Helix Retail, Orbis Travel); the end card says "Names and figures are illustrative". Finance agents also say "Not investment advice".
- Never show real links, test client IDs or customer data from screenshots (the Anna onboarding screenshot had a SnapTrade link with a test client ID).
- The CTA link (e.g. a Calendly link) goes in the **post caption / first comment**, not on screen. Give it a clean UTM: `?utm_source=linkedin&utm_medium=video&utm_campaign=<agent>`.
- **Record where every asset came from.** A reviewer (Jonatan) asked who made the profile picture and what the source was. For Anna: taken from her Slack profile (low resolution) and upscaled with ChatGPT; voice from ElevenLabs. Put the sources in the delivery message so nobody has to ask.
- Ask before using voices or images made with another provider in a new tool (check that provider's terms).

## 8. Delivery and review
- Post the video in the requester's thread with: length, format (9:16 by default), asset sources, and a short LinkedIn caption draft. Don't post in other channels unless asked.
- When sharing for feedback, say what it is for in one line (reviewers asked "What is it for?"): e.g. "It's for our LinkedIn outreach to finance professionals, to show what Anna does."
- Expect 3-5 review rounds; keep every change data-only (props/script) so re-renders are quick.

## QA checklist (run on the stills and the final MP4s)
- [ ] Story fits this brief (format chosen on purpose), not a copy of an earlier video's lines, chips or numbers.
- [ ] Opens with the problem, not with the agent's name.
- [ ] Agent speaks in first person; voice is the agent's approved voice; no line clipped at start or end.
- [ ] Every on-screen cue lands when its words are spoken (hook phrases, permission rows, brief rows, CTA button).
- [ ] Slack window visible in question, trust and brief scenes; AGENT badge; Working → Completed.
- [ ] Every chat question is answered in the same scene; every reply matches its message.
- [ ] No text cut off, overlapping or too small to read on a phone.
- [ ] Captions present and correct.
- [ ] Names and numbers fictional or approved; disclaimers on the end card.
- [ ] No real links, IDs, customer data, logos of other companies, or claims the agent can't back.
- [ ] CTA = 15-minute call, site 247team.ai; booking link prepared for the caption.
- [ ] Asset sources written down for the delivery message.
- [ ] The 9:16 MP4 (and 16:9 if asked) exists, plays, and has audio.
