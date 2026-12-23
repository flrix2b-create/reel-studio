# Third-party notices

Reel Studio is MIT-licensed (see `LICENSE`). It depends on the following open-source work.

## explainroo

- Project: <https://github.com/vincentsch/explainroo>
- Package: `explainroo@0.6.2` (pinned in `package.json`, installed into `node_modules`)
- License: MIT, Copyright (c) 2026 Vincent Schmalbach (see `node_modules/explainroo/LICENSE`)

Reel Studio invokes explainroo as a local dependency. New reel projects copy explainroo's `vertical-short` format files (`format.js`, `format.md`, and the example `scenes.js`/`script.md` before Reel Studio replaces them) into `reels/<slug>/`. Those files remain subject to explainroo's MIT license. The demo reel's `format.js` and `format.md` are copied from that format; its `script.md` and `scenes.js` were written for Reel Studio.

## Downloaded at setup time

`node scripts/reel.mjs doctor --fetch` lets explainroo install the tools it needs for local rendering and voice. These are not stored in this repository:

- **Playwright / Chrome Headless Shell** — browser used to draw frames; Apache-2.0 (Playwright) and the Chrome for Testing license.
- **FFmpeg** — installed separately or by the user; the build's own license (LGPL or GPL depending on the build) applies.
- **Kokoro 82M voice model and kokoro-js / transformers.js runtime** — Apache-2.0 (Kokoro-82M, kokoro-js) and Apache-2.0 (Transformers.js).
- **Whisper base.en speech-check model** — MIT (OpenAI Whisper).
- **explainroo's bundled fonts and icons** — individual font licenses (SIL OFL / Apache) and Lucide icons (ISC) as noted in explainroo's package.

## Runtime dependencies

The npm dependencies of explainroo (for example `playwright-core`, `mathjax`, `phonemizer`, `pinyin-pro`, `opencc-js`, `roughjs` and `harfbuzzjs`) are installed under `node_modules` with their own licenses. Run `npm ls` or inspect each package's `LICENSE` file. They are not vendored in this repository.

## Trademarks

Instagram and Meta are trademarks of Meta Platforms, Inc. ReelFactory is the name of its respective owner. Reel Studio is an independent project and is not affiliated with or endorsed by any of them.
