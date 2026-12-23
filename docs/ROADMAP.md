# Roadmap

Reel Studio is deliberately small. It wraps [explainroo](https://github.com/vincentsch/explainroo) instead of rebuilding a video engine, and keeps every free-path step local.

## Design principles

1. **Thin layer, not a fork.** Use explainroo's rendering, voice, timing and checks as they are. Add only the workflow a creator needs around them.
2. **Free and local by default.** No account, API key or subscription is required to go from idea to packaged MP4. Paid services stay opt-in and disconnected.
3. **The person approves the story.** An agent drafts; a human says yes to the script and scene plan before audio, render or upload.
4. **Nothing posts itself.** Packaging is local. Posting needs an explicit request and a dry-run plan.
5. **Original brand assets.** No copied names, characters, templates, styles or reels.

## Shipped in v0.1.0

- One-command project creation on explainroo's `vertical-short` format: `scripts/new-reel.mjs` / `scripts/reel.mjs new`.
- Brand system: `brand/brand.json`, two original looks (`midnight-pop`, `forest-glow`) and contrast tests.
- Reusable OpenCode/agent skill (`SKILL.md`) with the script approval gate, writing rules, scene guidance and posting boundaries.
- Reference reel: `reels/demo-watchable-short` — 32 seconds, 1080×1920, `check` clean, `verify` passed, packaged for Reels without the explainroo watermark.
- Local content calendar: `scripts/schedule.mjs`.
- Local weekly insights report from CSV exports, ranked by saves + shares: `scripts/insights.mjs`.
- Test suite (`npm test`) and CI for scripts, brand rules, project creation, calendar and insights.

## Next steps

| Idea | What it needs | Notes |
| --- | --- | --- |
| More reusable scene recipes (comparison, checklist, bar chart, before/after) | explainroo scene API only | Could ship as documented snippets under `brand/` or a `helpers/` folder. explainroo's `scene-api` docs already cover the primitives. |
| Buffer connection helper | The user's Buffer login and a public HTTPS URL for the MP4 | explainroo already talks to Buffer; Reel Studio could add a dry-run wrapper. It does not host media. |
| Optional self-hosted scheduler | A server and Postiz (AGPL-3.0) | Only worth it if Buffer drafts are too limiting. Keep it out of the default install. |
| Automatic insights pull | Meta professional account, app credentials, API access | Instagram's official API does not expose saves/shares for competitor accounts; no scraping or login bypassing. |
| Optional 2D presenter with lip sync | Character art, phoneme timing, rendering work | Larger project; wait until the core workflow is proven on real reels. |
| More languages | explainroo language support; paid or recorded voice for German | The default Kokoro path here is English. |
| Web dashboard | Frontend + job runner | Not needed while the CLI and agent workflow are the main interface. |

## Out of scope

- Copying another product's name, code, artwork, characters, styles or templates.
- Automated posting without an explicit human approval step.
- Scraping Instagram, bypassing logins or faking metrics.
- Bundling paid services into the default path.
