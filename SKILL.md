---
name: reel-studio
description: Make free, local-first Instagram Reels and short videos with Reel Studio, an open-source branded workflow built on explainroo. Use when the person asks to make a reel or short, turn an idea into a script, render a captioned vertical video with a voiceover, plan a week of content, keep a consistent brand look across reels, package a reel for Instagram, or review saves-and-shares results. Also use when they mention Reel Studio, brand looks, content calendar, or a free local ReelFactory alternative.
---

# Reel Studio

Reel Studio is a free, local-first short-video studio. This skill lives in the Reel Studio repository, the folder that contains this `SKILL.md`; run every command below from that folder. If the skill was installed as a copy instead of a link, work in the repository folder that holds `scripts/reel.mjs`.

It wraps the MIT-licensed `explainroo` package with brand looks, a one-command project creator, a local content calendar and a local weekly insights report. Everything runs on the person's computer: Kokoro voice, Whisper word timing, built-in music, Chrome frames and ffmpeg rendering. No account or API key is needed for the free path.

Read this whole file before making a reel. Commands are shown for a POSIX shell; in PowerShell or cmd run the same `node ...` commands.

## Boundaries

- **Free path by default.** Do not connect or use OpenRouter, ElevenLabs, Cartesia, Blotato, Buffer, YouTube, or any paid service unless the person explicitly chooses it. Never ask for or print an API key.
- **Original work only.** Write original narration and scenes. Do not copy another creator's or product's code, styles, characters, templates, scripts or reels.
- **One approval gate.** Show the person the script, scenes and post text. Do not run `voice`, `render`, `package`, `publish` or `share` until they say yes. If they change the script after approval, show it again.
- **Nothing goes public on its own.** `package` is local. `publish` and `share` are the only commands that upload. Before publishing, read `docs/publishing.md` from the pinned package with `node node_modules/explainroo/bin/explainroo.js docs publishing`. Always run `publish` with `--dry-run` first, show the plan, and use `--yes` only after the person says yes. Never auto-schedule a post.
- **Facts are checked.** Never invent numbers, quotes, studies, product claims or news. For a factual topic, research and record sources in `brief.md`; if a fact cannot be checked, leave it out or ask.
- **Say what you could not check.** You can inspect stills, sheets and `verify` output, but you cannot hear the audio like a person or guarantee how an audience will react.
- **No fake metrics.** Only put real exported numbers into the insights report.

## Setup check

Run from the repository root:

```sh
npm install            # only if node_modules is missing
node scripts/reel.mjs doctor
```

`doctor` should show `ready` for node, ffmpeg, chrome, voice runtime, voice model and speech check model. Optional features may show `not needed`. If the voice runtime or models are missing, run `node scripts/reel.mjs doctor --fetch` once (about 860 MB download, no account). The OS packages needed are Node 20.11 or newer, ffmpeg, and Chrome/Chromium/Edge (or Playwright's browser, which `doctor --fetch` can install).

On Windows, if `ffmpeg` was just installed, open a new terminal before running `doctor`. The bundled scripts also look in the standard WinGet npm and ffmpeg folders.

## Step 1: Brief and style

Read `brand/brand.json` first. It holds the voice, target length, default hashtags, tone, audience and available styles. The two built-in styles are:

- `midnight-pop`: dark navy, orange accent, tech music.
- `forest-glow`: deep green, teal accent, calmer music.

If the topic is missing or too vague to write a truthful reel, ask one short question. Otherwise choose sensible details yourself. Frame one promise the viewer should get, and state the audience. Use the person's words for their product name, offer and CTA.

## Step 2: Create the project

```sh
node scripts/reel.mjs new <slug> --title "Working title" --style midnight-pop --topic "One-line topic"
```

- `<slug>` is lowercase letters, digits and hyphens, e.g. `save-an-hour`.
- `--target 32` overrides the brand's target seconds; `--target none` lets narration set the length. `--voice` overrides the voice.
- `--force` recreates an existing project and deletes its build/output. Use it only on the person's clear request.
- The command copies explainroo's `vertical-short` format into `reels/<slug>/`, applies the chosen look, brand colors, voice, captions and watermark setting, and writes `post.json` and `brief.md`.

## Step 3: Write the script, scenes and post text

Read the reference docs when needed (they are included in the pinned package, no network needed):

```sh
node node_modules/explainroo/bin/explainroo.js docs writing
node node_modules/explainroo/bin/explainroo.js docs short-video
node node_modules/explainroo/bin/explainroo.js docs scene-api
node node_modules/explainroo/bin/explainroo.js docs troubleshooting
```

### `script.md`

- Write narration for the ear, not an essay. One idea per scene, usually 1-3 short sentences (4-12 seconds).
- Aim for 75-95 words for a 30-35 second Reel. Use `node scripts/reel.mjs voice <slug> --estimate` before making audio.
- Hook in the very first sentence: name the stakes, question or promise. No greeting, no "in this video", no slow setup.
- Use short sentences of 6-14 words. Plain words. No em dashes, no filler ("just", "simply", "really", "actually"), no slogan chains.
- Add `[#markers]` where the picture should change. Every scene gets at least one. Markers must be used by a scene or `check` reports an error.
- Put `*stars*` around one or two keywords per sentence; bold captions color them with the brand accent.
- Write `{shown|spoken}` for anything the voice may misread (acronyms, versions, domains, unusual names). If the speech check still flags a common word, reword the sentence rather than forcing it.
- End with one plain summary line or payoff. If the brand has a CTA, put it only in the last line.
- Keep `## scene-id` names matching the functions in `scenes.js`. `## hook {lead=0}` starts narration immediately.

### `scenes.js`

Start from the copied `vertical-short` example and its helpers in `format.js`:

- `hookFrame(s, title, { icon, color, kicker })` draws the first frame: backdrop, hook title and subject all present at 0 seconds.
- `beats(s, [{ at, icon, label, color }])` puts one large picture per cue in the middle and replaces it on the next cue. Use it for the body of a rule, step or explanation. Keep cues at most about 2 seconds apart.
- `fact(s, '*2 sec*', { at })` adds one tilted sticker. Call it after `hookFrame`/`beats`. Do not stack two `fact` stickers in one scene; they can cover each other.
- `backdrop(s, { glow, pattern })` redraws the branded background. Call it first in the scene, after `s.camera`.
- `punch(s, '#cue')` adds a fast zoom. Default 1.25 is strong and can push labels past `s.safe`; use `{ zoom: 1.1 }` or `{ zoom: 1.12 }` if `check` warns.
- `payoff(s, title, lines, { icon })` is the closing card. Three short lines fit best; use one cue per line so each check mark appears on its word.
- `s.short.step(n, total)`, `s.short.flash(cue, ...)`, `s.short.interrupt(cue, ...)` and `s.short.drift()` add structure and motion.

Rules that keep `check` clean:

- Show the hook title and a subject on the first frame; `hookFrame` does this.
- Change the picture at least every 2 seconds. A new beat, sticker, flash, interrupt, camera punch or new scene counts. Background drift alone does not.
- Keep words and important details inside `s.safe` (above the caption band and app buttons). Pictures may fill `s.full`.
- Do not let stickers cover text, icons or each other. Do not put text in the caption band.
- Use the theme's color names (`orange`, `teal`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`) or `colors(s).accent`. Brand accent comes from `video.json`'s `brand` block; do not hard-code a different brand color in scenes.
- Use icons that exist: `node node_modules/explainroo/bin/explainroo.js icons <word>` lists exact names.

### `post.json`

Fill in:

- `title`: same as the video title.
- `description`: one or two plain sentences about the reel. No clickbait, no unsupported claims. This is required for a clean `package`.
- `hashtags`: 3-5 relevant tags, each starting with `#`. Reels allows up to 5 before `package` warns.
- Leave `ai_label` unset unless it needs correcting; explainroo detects the Kokoro synthetic voice and labels it.
- Add `credits` only for assets the person supplied or extra credits required by a license.

Also fill `brief.md` with the topic, facts and sources. Replace "TODO" placeholders before approval.

## Step 4: Show the script for approval

Present, compactly:

1. Title and style (and why that style fits).
2. The complete narration, scene by scene.
3. What appears on screen for each scene (hook text, beats/stickers, payoff lines).
4. Caption description and hashtags.
5. Any facts that still need checking.

Ask for an explicit yes. Do not run `voice` or `render` before the answer. If they ask for edits, make them and show the revised script again.

## Step 5: Produce the reel

After approval, run from the repo root:

```sh
node scripts/reel.mjs voice <slug>
node scripts/reel.mjs words <slug>          # optional: exact word times for cues
node scripts/reel.mjs check <slug>
node scripts/reel.mjs sheet <slug> --large
node scripts/reel.mjs still <slug> hook@0 close@4.5
node scripts/reel.mjs render <slug>
node scripts/reel.mjs verify <slug>
node scripts/reel.mjs package <slug>
```

- `check` must end with `no problems found`. Fix every error and warning, then run it again. Hints are worth fixing too when practical.
- Open `reels/<slug>/out/sheet.jpg` and the still PNGs with the image viewer. Judge the first frame, the busiest frames and the payoff at phone size. Check that no text is covered or cut off and that the tone matches the brand.
- `render` makes the final 1080x1920 MP4 with motion blur, captions and cover. A 32-second reel takes about a minute on a typical laptop.
- `verify` must say `passed`. If it fails, read the errors and fix the cause before packaging.
- `package` (defaults to Instagram Reels) copies the verified render into `out/package/reels/` with `video.mp4`, `video.cover.jpg`, `description.txt`, `post.json`, subtitles, credits and `report.json`. If `check` warns about caption length or hashtags, fix `post.json` and package again.

Files to hand over:

- `reels/<slug>/out/video.mp4` (and the Reels package under `out/package/reels/`)
- `reels/<slug>/out/video.cover.jpg`
- `reels/<slug>/out/package/reels/description.txt`
- `reels/<slug>/out/video.srt` and `video.vtt`
- `reels/<slug>/brief.md`, `script.md`, `scenes.js`, `post.json`

Report the duration, resolution, `verify` result, any remaining warnings, and that you could not personally listen to the audio or watch the whole playback. Do not claim performance or audience results.

## Step 6: Posting (only when asked)

Explainroo's free posting path uses Buffer, which needs the person's own Buffer sign-in and a public `https://` link to the packaged MP4. The local repo does not upload the file anywhere. If the person asks to post:

1. Read `explainroo docs publishing`.
2. Check whether Buffer is connected with `explainroo connect buffer` only if the person wants to do it now. Do not invent credentials.
3. Use `publish ... --via buffer --platform reels --media-url "<public link>" --draft --dry-run` first. Show the full plan to the person.
4. Only after an explicit yes, run the real publish and follow the dry-run's requirements. Never add `--yes` on your own initiative.

Alternative: tell the person to upload `out/package/reels/video.mp4` and paste `description.txt` into Instagram manually. That needs no API setup.

## Planning and feedback loops

Local content calendar (never posts):

```sh
node scripts/schedule.mjs add --date 2026-12-24 --time 18:30 --title "Idea title" --slug my-reel --style midnight-pop
node scripts/schedule.mjs list
node scripts/schedule.mjs week
node scripts/schedule.mjs done c1
```

Weekly learning loop (local, no network):

```sh
node scripts/insights.mjs import path/to/export.csv
node scripts/insights.mjs report --out reports/weekly-2026-12-23.md
```

CSV columns: `slug,title,postedAt,views,likes,comments,saves,shares`. The report ranks by saves + shares. Use the top topics to propose follow-up reels, but present ideas and wait for approval before making them.

## Customizing the brand

Edit `brand/brand.json` (name, handle, voice, targetSeconds, tone, audience, CTA, hashtags, styles and brand colors) and the look files in `brand/looks/`. When you change brand accent or background, update both the look file and the matching `brand` block in `brand.json`, and copy the new values into existing projects' `video.json` only if the person wants old reels restyled. `brand/README.md` explains the contrast rules; `npm test` checks them.

## Not implemented yet

- Cartoon presenter with lip sync.
- Automatic Instagram metrics pull or competitor scraping (needs Meta API credentials; do not scrape or bypass logins).
- A web dashboard (Postiz can be added later; it is AGPL-3.0 and not bundled here).
- Any paid voice, AI image or AI clip generation.

Tell the person these are deliberate next steps, not hidden failures.
