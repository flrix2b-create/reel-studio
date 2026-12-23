# Contributing to Reel Studio

Thanks for helping. Reel Studio is a thin, local-first layer over [explainroo](https://github.com/vincentsch/explainroo), so the best contributions are usually small and focused.

## Development setup

1. Install Node.js 20.11 or newer, ffmpeg, and Chrome/Chromium/Edge (or let `doctor --fetch` install Playwright's headless browser).
2. Clone the repo and run:

   ```sh
   npm install
   npm test
   ```

`npm test` runs the Node test suite. It does not need ffmpeg, a browser or the voice models; it does create and remove a temporary reel project through explainroo's `init`.

To try the full render pipeline locally after tests pass:

```sh
node scripts/reel.mjs doctor --fetch
node scripts/reel.mjs doctor
```

## What to run before a pull request

```sh
npm test
node --check scripts/reel.mjs
node --check scripts/new-reel.mjs
node --check scripts/schedule.mjs
node --check scripts/insights.mjs
node --check scripts/lib.mjs
```

If you changed a brand look or `brand/brand.json`, keep `npm test` green; it checks that look files and brand blocks agree and that accent colors pass the 3:1 contrast rule. See `brand/README.md`.

If you changed a script, add or update a test in `test/`.

## Guidelines

- **Keep the free path free.** Do not add services, keys or uploads to the default install. Optional integrations should be opt-in and documented.
- **Keep the approval gate.** Agents must never render, upload or post without the person's explicit yes. Do not weaken the boundaries in `SKILL.md`.
- **Original work only.** Do not contribute another product's name, code, styles, characters, templates or reels.
- **No secrets or private data.** Do not commit `.env` files, tokens, personal metrics, local absolute paths or private account details.
- **Small, focused changes.** One topic per pull request. Explain what changed, why, and how you tested it.
- **Match the surrounding style.** Plain ESM JavaScript, Node built-ins only for the scripts, no build step. Keep user-facing text clear and concrete.

## Adding a brand look

Follow `brand/README.md`: add a look file under `brand/looks/`, register it in `brand/brand.json`, and run `npm test`. Test it with a throwaway reel:

```sh
node scripts/reel.mjs new style-test --title "Style test" --style <name>
node scripts/reel.mjs check style-test
```

Delete `reels/style-test` afterwards. Do not commit generated output under `reels/*/out/`, `reels/*/build/` or `reels/*/history/`.

## Reporting bugs and ideas

Open a GitHub issue using the templates. Include your operating system, Node version, the command you ran, and the relevant output. Remove personal paths, tokens and private metrics before posting. For security issues, follow `SECURITY.md` instead of opening a public issue.

## License

By contributing, you agree that your contributions are licensed under the repository's [MIT License](LICENSE).
