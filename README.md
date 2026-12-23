# Reel Studio

[![CI](https://github.com/flrix2b-create/reel-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/flrix2b-create/reel-studio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow.svg)](LICENSE)

**A free, open-source, local-first short-video studio for Instagram Reels, built on [explainroo](https://github.com/vincentsch/explainroo).**

Reel Studio turns an approved idea into a voiced, word-captioned, branded 1080×1920 MP4 on your own computer. No subscription, no account and no API keys on the free path. It is a thin, original workflow layer over explainroo (MIT): brand looks, a reusable agent skill, a project creator, a local content calendar and a local weekly insights report.

[![Watch the 32-second demo](docs/media/demo-watchable-short-cover.jpg)](docs/media/demo-watchable-short.mp4)

*Built-in demo, rendered with this pipeline: [watch the 32-second reel](docs/media/demo-watchable-short.mp4). Source files are in [`reels/demo-watchable-short/`](reels/demo-watchable-short/).*

## What you get

- **A studio in one repo.** `SKILL.md`, `brand/`, `scripts/` and `reels/` — no platform to host.
- **Free local pipeline.** Kokoro voice, Whisper word timing, generated music, Chrome frames and ffmpeg rendering all run on your machine.
- **An agent workflow with an approval gate.** OpenCode (or any agent that reads `SKILL.md`) writes the script, scenes and post text, shows them to you, and only produces the reel after you say yes.
- **Two original brand looks.** `midnight-pop` (navy + orange) and `forest-glow` (deep green + teal), with WCAG contrast checks.
- **A local content calendar.** Plan slots, see what stage each reel is in, mark posted. Never posts anything.
- **A local feedback loop.** Import a CSV of real post metrics and get a weekly report ranked by saves + shares.
- **Nothing is uploaded on its own.** `package` makes an upload-ready folder. Publishing only happens on an explicit request.

## Quick start

**Requirements:** Node.js 20.11 or newer, npm, ffmpeg, and Chrome, Chromium or Edge. On Windows, `winget install Gyan.FFmpeg` or any ffmpeg build on your `PATH` works.

```sh
git clone https://github.com/flrix2b-create/reel-studio.git
cd reel-studio
npm install
node scripts/reel.mjs doctor --fetch   # first run only: downloads the local voice runtime and models (~860 MB)
node scripts/reel.mjs doctor
```

`doctor` should show `ready` for node, ffmpeg, chrome, voice runtime, voice model and speech check model. `doctor --fetch` never needs an account or API key and only downloads open local models; it may also install Playwright's headless browser if no system browser is found.

Run the tests (no network, no models needed):

```sh
npm test
```

## Use it from an agent

Reel Studio ships as an [Agent Skill](SKILL.md). Link or copy this repository into your agent's skills folder. For OpenCode that is `~/.agents/skills/reel-studio`:

```sh
# macOS / Linux, from inside the repo
ln -sfn "$(pwd)" ~/.agents/skills/reel-studio
```

```powershell
# Windows PowerShell, from inside the repo
New-Item -ItemType Junction -Path "$env:USERPROFILE\.agents\skills\reel-studio" -Target (Get-Location)
```

Then ask your agent something like:

> Use the reel-studio skill to make a 30-second reel about [topic], in the midnight-pop style.

The skill will check the setup, read your brand file, draft `script.md`, `scenes.js`, `post.json` and `brief.md`, and stop for your approval before making audio or rendering. See [`SKILL.md`](SKILL.md) for the full workflow and the rules that keep `check` clean.

## Use it directly

```sh
# 1. Create a branded project (copies explainroo's vertical-short format)
node scripts/reel.mjs new save-an-hour --title "Save an hour every week" --style midnight-pop

# 2. Write reels/save-an-hour/script.md, scenes.js, post.json and brief.md, then get approval

# 3. Produce and package locally
node scripts/reel.mjs voice save-an-hour --estimate   # optional length estimate before audio
node scripts/reel.mjs voice save-an-hour
node scripts/reel.mjs check save-an-hour              # must end with "no problems found"
node scripts/reel.mjs sheet save-an-hour --large      # frame contact sheet to inspect visually
node scripts/reel.mjs render save-an-hour             # 1080x1920 MP4 with captions, music and motion blur
node scripts/reel.mjs verify save-an-hour             # speech check, loudness and music level
node scripts/reel.mjs package save-an-hour            # upload-ready folder for Instagram Reels
```

Outputs land in `reels/<slug>/out/`:

| File | What it is |
| --- | --- |
| `out/video.mp4` | Finished 1080×1920 reel |
| `out/video.cover.jpg` | Cover image |
| `out/video.srt`, `out/video.vtt` | Subtitles |
| `out/sheet.jpg` | Contact sheet used to inspect the layout |
| `out/package/reels/` | `video.mp4`, cover, `description.txt`, `post.json`, subtitles, `credits.txt`, `report.json` |

Useful helpers:

```sh
node scripts/reel.mjs list                 # all projects and their stage
node scripts/reel.mjs brand                # current brand settings and styles
node scripts/reel.mjs words <slug>         # word-level timings for scene cues
node scripts/reel.mjs still <slug> hook@0  # render specific still frames
node scripts/reel.mjs doctor [slug]        # check the toolchain, optionally for a project
node scripts/reel.mjs help
```

`npm run doctor`, `npm run new -- <slug> --title "..."`, `npm run list`, `npm run brand`, `npm run schedule -- ...` and `npm run insights -- ...` are short aliases for the same commands.

## The demo reel

[`reels/demo-watchable-short`](reels/demo-watchable-short) is the reference project: **“Three rules for a reel people watch”** — a 32-second reel built from explainroo's own short-video guidance (hook in the first second, change the picture often, pay off the promise).

- `check`: no problems found in 5 scenes
- `verify`: passed, 100% of narration understood, −14 LUFS, −1.4 dBTP, music about 15 dB under the voice
- Packaged for Reels at 1080×1920 without the explainroo watermark (`"watermark": false`); explainroo credits and the AI-voice label stay in `post.json` and `credits.txt`
- Preview: [`docs/media/demo-watchable-short.mp4`](docs/media/demo-watchable-short.mp4)

The build outputs in `out/` are gitignored; the committed source files show exactly how the demo was written. Run the commands above on it to reproduce the render locally.

## How it works

Reel Studio does not build a video engine. It pins [`explainroo@0.6.2`](https://www.npmjs.com/package/explainroo) as a local dev dependency and adds the pieces a solo creator or small team needs around it:

```
reel-studio/
  SKILL.md                  agent workflow and approval gate
  brand/
    brand.json              name, handle, voice, length, tone, audience, hashtags, styles
    looks/                  midnight-pop.json, forest-glow.json
    README.md               brand and contrast rules
  scripts/
    reel.mjs                one CLI: new, list, brand, doctor + explainroo commands
    new-reel.mjs            project creator that applies the brand look
    schedule.mjs            local content calendar (never posts)
    insights.mjs            local CSV metrics import + weekly report
    lib.mjs                 paths, PATH fix-ups, explainroo runner
  reels/
    demo-watchable-short/   reference project (source committed, build output ignored)
  test/                     Node test suite for scripts, brand rules and project creation
  docs/
    ROADMAP.md              scope, non-goals and next steps
    media/                  demo preview assets
  data/README.md            insights CSV format
  content-plan.json         created by schedule.mjs (gitignored)
```

A reel project follows explainroo's layout: `video.json` (look, brand colors, voice, captions, target length), `script.md` (narration, markers, starred keywords), `scenes.js` + `format.js` (animated scenes and the `vertical-short` helpers), `post.json` (caption and hashtags) and `brief.md` (topic, audience, facts and sources).

The bundled `vertical-short` helpers — `hookFrame`, `beats`, `fact`, `payoff`, `punch`, `backdrop`, `s.short.*` — cover most short-video scenes without custom drawing code. For anything else, run `node node_modules/explainroo/bin/explainroo.js docs scene-api`.

## Brand and styles

Edit [`brand/brand.json`](brand/brand.json) first: brand name, handle, voice, target length, tone, audience, CTA, default hashtags and styles.

| Style | Background | Accent | Music | Feel |
| --- | --- | --- | --- | --- |
| `midnight-pop` | `#0B1220` | `#EA580C` | tech | Dark navy, warm orange, punchy |
| `forest-glow` | `#061A16` | `#0F9D8F` | calm | Deep green, teal, quieter |

Both looks extend explainroo's dark `midnight` look so bold captions stay legible. Accents are chosen to pass 3:1 contrast against both the dark background and white text behind keywords. `npm test` enforces that look files and `brand.json` stay in sync. [`brand/README.md`](brand/README.md) explains how to change colors, switch voices and add a third style.

## Planning and feedback

**Local content calendar** — `content-plan.json` (gitignored):

```sh
node scripts/schedule.mjs add --date 2026-12-24 --time 18:30 --title "Idea title" --slug my-reel --style midnight-pop
node scripts/schedule.mjs list
node scripts/schedule.mjs week
node scripts/schedule.mjs done c1
node scripts/schedule.mjs remove c1
```

**Weekly insights report** — import real metrics you export yourself; no network calls:

```sh
node scripts/insights.mjs import path/to/export.csv
node scripts/insights.mjs report --out reports/weekly-2026-12-24.md
```

CSV columns: `slug,title,postedAt,views,likes,comments,saves,shares` (`slug`, `title`, `views`, `saves` and `shares` are required). The report ranks posts by saves + shares and shows saves + shares per 1,000 views. See [`data/README.md`](data/README.md).

## Posting

Uploading is never automatic.

- **Manual:** upload `reels/<slug>/out/package/reels/video.mp4` in the Instagram app and paste `description.txt`. No API setup.
- **Buffer (optional):** explainroo can create Buffer drafts, which needs your own Buffer sign-in and a public `https://` URL for the MP4. Reel Studio does not host files. Run a `--dry-run` and review the plan first; see `explainroo docs publishing`.

## Free vs paid

| Item | Cost | Status here |
| --- | --- | --- |
| Reel Studio scripts, brand files, skill, tests | Free (MIT) | Included |
| explainroo | Free (MIT) | Pinned local dependency |
| Kokoro voice, Whisper timing, music, captions, Chrome frames, ffmpeg | Free, local | Downloaded/installed locally |
| Writing scripts and scenes | Uses your existing agent/model | Not billed by this repo |
| OpenRouter images/clips, ElevenLabs/Cartesia voices, Blotato posting | Paid, optional | Not connected, not required |
| Buffer posting | Free plan available | Not connected; needs your account and public media URL |
| Postiz or other scheduler | Free/paid tiers, AGPL-3.0 | Not bundled |
| Instagram Graph API | Free | Not set up; needs a Meta app and professional account |

Local disk use for the full toolchain is roughly 1.5–2 GB (ffmpeg, headless browser, voice runtime and models, npm packages).

## Limitations and non-goals

- **No lip-synced presenter.** A 2D cartoon presenter is a possible later step, not built.
- **No automatic Instagram scraping or metrics pull.** Insights work from a CSV you export; competitor scraping and login bypassing are out of scope.
- **No built-in scheduler or host.** Use Buffer or upload manually.
- **One language out of the box.** The default voice is English (`af_heart`). explainroo supports more Kokoro languages and paid/recorded voices; German needs the latter.
- **What agents can check.** `check`, stills, sheets and `verify` catch layout, pacing, speech-recognition and loudness problems. An agent cannot hear the audio or predict how an audience reacts.
- **AI disclosure.** Synthetic narration is labeled through explainroo's `post.json`; check the disclosure rules of the platform you post to.

See [`docs/ROADMAP.md`](docs/ROADMAP.md) for scope and planned work.

## Contributing

Issues and pull requests are welcome. Run `npm test` and `node --check` on changed scripts before opening a PR. Brand-look changes should keep the contrast test green. See [`CONTRIBUTING.md`](CONTRIBUTING.md) for details.

## Credits and license

- Reel Studio is released under the [MIT License](LICENSE).
- Built on [explainroo](https://github.com/vincentsch/explainroo) by Vincent Schmalbach (MIT). New reels copy explainroo's `vertical-short` format into their own folder, and the runtime downloads open models and fonts through explainroo. See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
- Reel Studio is an independent project, not affiliated with or endorsed by explainroo, Meta/Instagram or ReelFactory.
