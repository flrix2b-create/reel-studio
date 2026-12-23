# Changelog

All notable changes to Reel Studio are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-23

First public release.

### Added

- `scripts/reel.mjs` — one local CLI for explainroo setup, project creation, listing, brand display and forwarded render commands.
- `scripts/new-reel.mjs` — creates a branded project from explainroo's `vertical-short` format with the chosen look, voice, target length, captions and watermark setting.
- `brand/brand.json` plus two original looks, `midnight-pop` and `forest-glow`, with brand contrast guidance in `brand/README.md`.
- `SKILL.md` — agent workflow with the script approval gate, writing and scene rules, fact-checking rules, posting boundaries, calendar and insights usage.
- `scripts/schedule.mjs` — local content calendar (`add`, `list`, `week`, `done`, `status`, `remove`); never posts.
- `scripts/insights.mjs` — local CSV metrics import and weekly markdown report ranked by saves + shares; no network calls.
- `reels/demo-watchable-short` — 32-second reference reel sourced from explainroo's short-video guidance, packaged for Instagram Reels at 1080×1920 without the explainroo watermark.
- `docs/media/` previews of the demo reel and its cover.
- Node test suite covering the CLI, project creation, brand consistency and contrast, calendar and insights.
- GitHub Actions CI on Node 20, 22 and 24, issue and pull-request templates, Dependabot configuration, contributing and security guides.
- MIT license and third-party notices.

[0.1.0]: https://github.com/flrix2b-create/reel-studio/releases/tag/v0.1.0
