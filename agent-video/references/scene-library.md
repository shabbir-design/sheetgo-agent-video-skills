# Scene library

A video is `scenes[]`, one scene per voice line (`lines[i]` is spoken over `scenes[i]`). The end card (photo, name, byline, site, disclaimer) is added automatically after the last scene. Every `at` / `labelAt` / `buttonAt` / `switchAt` is seconds from the start of that scene's line, or a voice reference (`"seg:N"`, `"seg:N+0.4"`, `"phrase:Book"`) resolved by `build_props.py`.

Backgrounds (`bg`): `paper` (warm off-white), `dark`, and soft gradients `blue`, `pink`, `warm`, `green`. Alternate them so neighbouring scenes don't look the same.

| type | Use it for | Key fields |
|------|-----------|------------|
| `hook` | Opening on the viewer's pain: a flood of things to track, then one that matters | `words[3]` (phrases, each with `at`), `chips[≤15]` `[emoji, label]` from the audience's world, optional `counterLabel/From/To`, optional `focusIndex` + `focus{kicker,title,label,labelAt}` |
| `statement` | A big idea in 1-3 short phrases (alternative hook, a turning point, a principle) | `lines[{text, at, accent?}]`, optional `label` (small mono tag) |
| `chat` | **Showing the agent at work in Slack** (questions, answers, daily messages, approvals) | `messages[{from: user/agent, text?, time, at, typed?, card?}]`, optional `headline/headlineMuted`, `divider` ("Monday"). A `typed:true` user message is typed in the composer and sent with a cursor click at `at`; agent messages show "Working ›" then "✓ Completed ›" |
| — chat cards | inside an agent message | `rows` (list with tone dots + tags, each row appears at `at`; tones red/amber/green/blue/grey), `permissions` (allowed ✓ / never ✕ rows + `footer`), `bullets` (intro + short list, appears right after the message) |
| `intro` | "Hi, I'm (photo) <first name>" | `greeting`, `subtitle` (role), `chips[2]`, `labels[≤4]` (small status tags) |
| `steps` | How it works / how to start, 2-4 steps | `headline`, `steps[{icon, title, text, at}]` |
| `beforeafter` | The old way vs. with the agent | `before{title, items[≤4]}`, `after{title, items[≤4]}`, `switchAt` |
| `proof` | Data and sources (dark) | `headline`, `headlineAccent`, `sub`, `chart{label, bars[5], from, to}`, `statA`, `sources{label, items[3]}`, `statB` |
| `cta` | The ask | `headline`, `button` (e.g. "📅 Book your 15-minute call"), `buttonAt` |

Rules of thumb
- 5-8 scenes, 30-50 s of voice. One idea per scene.
- At least one `chat` scene in every agent video (the agent working in Slack is the product).
- Every chat question gets its answer in the same scene; use `hold` on that line if the answer needs reading time.
- Keep on-screen text short: chips ≤ 30 characters, chat rows ≤ 55, statement lines ≤ 5 words where possible.
- Two examples: `examples/anna-intro.script.json` (agent introduction, with voice cues) and `examples/anna-thesis-campaign.props.json` (a feature campaign using statement, chat, beforeafter, steps). Treat them as examples of structure, never as text to reuse.
