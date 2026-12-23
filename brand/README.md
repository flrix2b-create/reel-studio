# Brand setup

Everything that makes new reels sound and look like you lives in `brand/brand.json` and `brand/looks/`.

## `brand.json`

| Key | What it controls |
| --- | --- |
| `name`, `handle` | Shown in briefs and used when writing captions |
| `defaultStyle` | Style used when `--style` is not passed: `midnight-pop` or `forest-glow` |
| `voice` | Kokoro voice id used for new projects (default `af_heart`) |
| `targetSeconds` | Target length new projects aim for, or `null` to let narration set it |
| `watermark` | `false` turns the explainroo corner watermark off; a short string sets a custom text watermark |
| `tone` | Voice and style guidance for scripts |
| `audience` | Who the reels are for |
| `cta` | Optional closing line. Leave empty unless you have a real next step |
| `defaultHashtags` | Starter hashtags written to each new `post.json` |
| `styles` | Named looks. Each has a `theme` path and a `brand` block (`accent`, `background`, `ink`) |

## The two looks

Both extend explainroo's dark `midnight` look so the bold-caption short-video format stays readable.

- **`midnight-pop`** — navy `#0B1220` background with an orange `#EA580C` accent and tech music. Punchy and high-contrast.
- **`forest-glow`** — deep green `#061A16` background with a teal `#0F9D8F` accent and calm music. Quieter and more editorial.

For each style, keep these in sync:

1. `styles.<name>.brand.accent` in `brand.json`
2. `styles.<name>.brand.background` in `brand.json`
3. `looks/<name>.json` → `bg` = background, `colors.<accent name>` = accent
4. `styles.<name>.brand.ink` and `looks/<name>.json` → `ink` (light text for dark looks)

`new-reel.mjs` copies the style's `brand` block into each new project's `video.json`. Existing projects keep their old colors until you update their `video.json` too.

## Choosing colors that pass `check`

The accent is used for bold-caption keywords, hook keyword boxes behind white text, kicker pills, and sticker keywords. Pick an accent that:

- reads at 3:1 or better against the background (so accent-colored text reads), and
- reads at 3:1 or better behind white text (so hook keyword boxes and pills do not get darkened by explainroo).

The included pairs pass both checks:

| Accent | On background | White on accent |
| --- | --- | --- |
| `#EA580C` on `#0B1220` | 5.26:1 | 3.56:1 |
| `#0F9D8F` on `#061A16` | 5.35:1 | 3.37:1 |

If you choose another color and `check` prints a hint like "brand.accent is hard to read as the box behind white keywords", darken the accent until both checks are quiet.

## Adding a third style

1. Copy `brand/looks/midnight-pop.json` to `brand/looks/<new-name>.json`, change `name` and the colors.
2. Add an entry under `styles` in `brand.json` pointing to the new look file and matching brand colors.
3. Test without keeping the project:

```powershell
node scripts/reel.mjs new style-test --title "Style test" --style <new-name>
node scripts/reel.mjs check style-test
Remove-Item -Recurse -Force reels\style-test
```

## Voice

List free Kokoro voices:

```powershell
node node_modules/explainroo/bin/explainroo.js voices
```

Change `voice` in `brand.json` (and in a style's `voice` if you want one style to sound different). Voices affect pace and how the speech check hears words. After changing a project's voice, rerun `voice` and read any unconfirmed-word warnings.
