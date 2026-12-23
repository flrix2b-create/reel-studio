// Create a new branded Reel project from explainroo's vertical-short format.
import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT,
  REELS_DIR,
  explainrooCapture,
  loadBrand,
  readJson,
  writeJson,
} from './lib.mjs';

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,47}$/;

export function newReel({ slug, title, style, topic = '', target, voice, force = false }) {
  if (!slug || !SLUG_RE.test(slug)) {
    throw new Error('Slug must use lowercase letters, digits and hyphens (1-48 characters).');
  }
  if (!title || !String(title).trim()) {
    throw new Error('A title is required: --title "Your reel title".');
  }

  const brand = loadBrand();
  const styleName = style || brand.defaultStyle;
  const selected = brand.styles?.[styleName];
  if (!selected) {
    throw new Error(
      `Unknown style "${styleName}". Available styles: ${Object.keys(brand.styles || {}).join(', ')}`
    );
  }
  if (!selected.theme || !fs.existsSync(path.join(ROOT, selected.theme))) {
    throw new Error(`Style "${styleName}" points to a missing theme file: ${selected.theme}`);
  }

  const reelDir = path.join(REELS_DIR, slug);
  const relDir = path.join('reels', slug);
  if (fs.existsSync(reelDir)) {
    if (!force) {
      throw new Error(`reels/${slug} already exists. Choose another slug or pass --force to recreate it.`);
    }
    fs.rmSync(reelDir, { recursive: true, force: true });
  }
  fs.mkdirSync(REELS_DIR, { recursive: true });

  const init = explainrooCapture([
    'init',
    relDir,
    '--format',
    'vertical-short',
    '--size',
    'reels',
    '--title',
    String(title).trim(),
  ]);
  if (init.status !== 0) {
    throw new Error(
      'explainroo init failed:\n' + [init.stdout, init.stderr].filter(Boolean).join('\n').trim()
    );
  }

  const videoFile = path.join(reelDir, 'video.json');
  const cfg = readJson(videoFile);
  const themeAbs = path.join(ROOT, selected.theme);
  const themeRel = path.relative(reelDir, themeAbs).split(path.sep).join('/');

  cfg.title = String(title).trim();
  cfg.theme = themeRel;
  cfg.size = 'reels';
  cfg.voice = voice || selected.voice || brand.voice || 'af_heart';
  cfg.pace = 1.15;
  cfg.music = true;
  cfg.captions = 'bold';
  cfg.transition = 'push';
  cfg.cover = 'auto';
  cfg.defaults = '0.6';
  if (brand.watermark !== undefined) cfg.watermark = brand.watermark;
  cfg.brand = selected.brand;

  const seconds = target === undefined || target === null || target === ''
    ? brand.targetSeconds
    : Number(target);
  if (seconds === null || seconds === 'none' || Number.isNaN(seconds)) {
    delete cfg.targetSeconds;
  } else if (seconds > 0) {
    cfg.targetSeconds = seconds;
  }
  writeJson(videoFile, cfg);

  // post.json is what explainroo package/publish reads. Description starts
  // empty on purpose so nobody ships the placeholder; the skill fills it in.
  writeJson(path.join(reelDir, 'post.json'), {
    title: cfg.title,
    description: '',
    hashtags: Array.isArray(brand.defaultHashtags) ? brand.defaultHashtags : [],
  });

  const briefFile = path.join(reelDir, 'brief.md');
  if (!fs.existsSync(briefFile)) {
    const brief = `# ${cfg.title}

- Slug: ${slug}
- Style: ${styleName} (${selected.label || styleName})
- Voice: ${cfg.voice}
- Target length: ${cfg.targetSeconds ? cfg.targetSeconds + ' seconds' : 'as long as the script needs'}
- Brand: ${brand.name || 'Your Brand'} ${brand.handle || ''}

## Topic and angle
${topic ? topic.trim() : 'TODO: what is this reel about, and what should the viewer walk away with?'}

## Audience
${brand.audience || 'TODO'}

## Approved script
TODO: paste the approved narration here after the person says yes.

## Facts and sources
- TODO: list only facts you checked. Never invent numbers, quotes or claims.

## Open questions
- TODO
`;
    fs.writeFileSync(briefFile, brief, 'utf8');
  }

  return { reelDir, relDir, styleName, cfg };
}
