import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, BRAND_FILE, loadBrand } from '../scripts/lib.mjs';

function channelToLinear(value) {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const match = /^#([0-9a-f]{6})$/i.exec(hex || '');
  assert.ok(match, `expected a 6-digit hex color, got ${hex}`);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(match[1].slice(i, i + 2), 16));
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);
}

function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('brand configuration', () => {
  const brand = loadBrand();

  it('has the expected defaults', () => {
    assert.ok(fs.existsSync(BRAND_FILE));
    assert.equal(brand.defaultStyle, 'midnight-pop');
    assert.equal(brand.voice, 'af_heart');
    assert.equal(typeof brand.targetSeconds, 'number');
    assert.equal(brand.watermark, false);
    assert.ok(Array.isArray(brand.defaultHashtags));
    assert.ok(brand.defaultHashtags.every((tag) => tag.startsWith('#')));
    assert.ok(brand.styles?.['midnight-pop'], 'midnight-pop style is registered');
    assert.ok(brand.styles?.['forest-glow'], 'forest-glow style is registered');
  });

  it('points every style at an existing look with matching colors', () => {
    for (const [name, style] of Object.entries(brand.styles)) {
      assert.ok(style.theme, `${name} needs a theme path`);
      const themeFile = path.join(ROOT, style.theme);
      assert.ok(fs.existsSync(themeFile), `${name} theme file exists: ${style.theme}`);

      const look = JSON.parse(fs.readFileSync(themeFile, 'utf8'));
      assert.equal(look.name, name, `${name} look name matches its key`);
      assert.equal(look.extends, 'midnight', `${name} extends the midnight look`);
      assert.equal(look.dark, true, `${name} is a dark look`);

      const accentColor = look.colors?.[look.accent];
      assert.ok(accentColor, `${name} accent color "${look.accent}" exists in the look`);
      assert.equal(style.brand.accent.toLowerCase(), accentColor.toLowerCase(), `${name} accent matches the look`);
      assert.equal(style.brand.background.toLowerCase(), look.bg.toLowerCase(), `${name} background matches the look`);
      assert.equal(style.brand.ink.toLowerCase(), look.ink.toLowerCase(), `${name} ink matches the look`);
    }
    assert.equal(brand.defaultStyle in brand.styles, true, 'defaultStyle is a registered style');
  });

  it('keeps accents readable against the background and white text (3:1)', () => {
    for (const [name, style] of Object.entries(brand.styles)) {
      const accent = style.brand.accent;
      const background = style.brand.background;
      const onBackground = contrast(accent, background);
      const whiteOnAccent = contrast('#ffffff', accent);
      assert.ok(onBackground >= 3, `${name}: accent on background is ${onBackground.toFixed(2)}:1 (needs 3:1)`);
      assert.ok(whiteOnAccent >= 3, `${name}: white on accent is ${whiteOnAccent.toFixed(2)}:1 (needs 3:1)`);
    }
  });
});

describe('demo reel sources', () => {
  const dir = path.join(ROOT, 'reels', 'demo-watchable-short');

  it('has complete source files and a filled-in post', () => {
    for (const file of ['video.json', 'script.md', 'scenes.js', 'format.js', 'post.json', 'brief.md']) {
      assert.ok(fs.existsSync(path.join(dir, file)), `demo has ${file}`);
    }
    const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'video.json'), 'utf8'));
    const post = JSON.parse(fs.readFileSync(path.join(dir, 'post.json'), 'utf8'));
    const brand = loadBrand();
    assert.equal(cfg.theme, '../../brand/looks/midnight-pop.json');
    assert.equal(cfg.size, 'reels');
    assert.equal(cfg.watermark, false);
    assert.deepEqual(cfg.brand, brand.styles['midnight-pop'].brand);
    assert.ok(post.title.length > 0);
    assert.ok(post.description.length > 20, 'post.json has a real description');
    assert.ok(post.hashtags.length > 0 && post.hashtags.length <= 5);
  });

  it('ships a small preview of the rendered demo in docs/media', () => {
    for (const file of ['demo-watchable-short.mp4', 'demo-watchable-short-cover.jpg']) {
      const media = path.join(ROOT, 'docs', 'media', file);
      assert.ok(fs.existsSync(media), `docs/media/${file} exists`);
      assert.ok(fs.statSync(media).size > 10_000, `docs/media/${file} is not empty`);
    }
  });
});
