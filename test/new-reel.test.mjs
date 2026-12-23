import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REELS_DIR, loadBrand, readJson } from '../scripts/lib.mjs';
import { newReel } from '../scripts/new-reel.mjs';

const created = [];
let counter = 0;
function uniqueSlug(label) {
  counter += 1;
  const slug = `test-${label}-${process.pid}-${counter}`;
  created.push(slug);
  return slug;
}

after(() => {
  for (const slug of created) {
    fs.rmSync(path.join(REELS_DIR, slug), { recursive: true, force: true });
  }
});

describe('newReel validation', () => {
  it('rejects bad slugs, missing titles and unknown styles without touching disk', () => {
    assert.throws(() => newReel({ slug: 'Bad Slug', title: 'Title' }), /lowercase letters, digits and hyphens/);
    assert.throws(() => newReel({ slug: '../escape', title: 'Title' }), /lowercase letters, digits and hyphens/);
    assert.throws(() => newReel({ slug: '', title: 'Title' }), /lowercase letters, digits and hyphens/);
    assert.throws(() => newReel({ slug: 'valid-slug', title: '   ' }), /A title is required/);
    assert.throws(() => newReel({ slug: 'valid-slug-2', title: 'Title', style: 'neon-nope' }), /Unknown style "neon-nope"/);
    assert.equal(fs.existsSync(path.join(REELS_DIR, 'valid-slug')), false);
    assert.equal(fs.existsSync(path.join(REELS_DIR, 'valid-slug-2')), false);
  });
});

describe('newReel project creation', () => {
  const brand = loadBrand();

  it('creates a forest-glow project with the brand look, voice, length and post scaffold', () => {
    const slug = uniqueSlug('forest');
    const result = newReel({
      slug,
      title: '  A test reel  ',
      style: 'forest-glow',
      topic: 'A short test topic.',
      target: '40',
      voice: 'af_bella',
    });

    assert.equal(result.styleName, 'forest-glow');
    assert.equal(result.reelDir, path.join(REELS_DIR, slug));
    for (const file of ['video.json', 'script.md', 'scenes.js', 'format.js', 'format.md', 'post.json', 'brief.md']) {
      assert.ok(fs.existsSync(path.join(result.reelDir, file)), `created ${file}`);
    }

    const cfg = readJson(path.join(result.reelDir, 'video.json'));
    assert.equal(cfg.title, 'A test reel');
    assert.equal(cfg.theme, '../../brand/looks/forest-glow.json');
    assert.ok(fs.existsSync(path.resolve(result.reelDir, cfg.theme)), 'theme path resolves to the look file');
    assert.equal(cfg.size, 'reels');
    assert.equal(cfg.voice, 'af_bella');
    assert.equal(cfg.pace, 1.15);
    assert.equal(cfg.music, true);
    assert.equal(cfg.captions, 'bold');
    assert.equal(cfg.transition, 'push');
    assert.equal(cfg.cover, 'auto');
    assert.equal(cfg.defaults, '0.6');
    assert.equal(cfg.watermark, false);
    assert.deepEqual(cfg.brand, brand.styles['forest-glow'].brand);
    assert.equal(cfg.targetSeconds, 40);

    const post = readJson(path.join(result.reelDir, 'post.json'));
    assert.deepEqual(post, {
      title: 'A test reel',
      description: '',
      hashtags: brand.defaultHashtags,
    });

    const brief = fs.readFileSync(path.join(result.reelDir, 'brief.md'), 'utf8');
    assert.match(brief, /^# A test reel/);
    assert.match(brief, /Style: forest-glow \(Forest Glow\)/);
    assert.match(brief, /Voice: af_bella/);
    assert.match(brief, /Target length: 40 seconds/);
    assert.match(brief, /A short test topic\./);
    assert.match(brief, /TODO: paste the approved narration/);
  });

  it('refuses to overwrite an existing project without force, and recreates it with force', () => {
    const slug = uniqueSlug('force');
    newReel({ slug, title: 'First version', style: 'midnight-pop' });
    assert.throws(() => newReel({ slug, title: 'Second version' }), /already exists/);
    assert.equal(readJson(path.join(REELS_DIR, slug, 'video.json')).title, 'First version');

    const marker = path.join(REELS_DIR, slug, 'old-output.txt');
    fs.writeFileSync(marker, 'old', 'utf8');

    const result = newReel({ slug, title: 'Second version', target: 'none', force: true });
    assert.equal(result.styleName, 'midnight-pop');
    assert.equal(fs.existsSync(marker), false, 'force removes the old project folder');
    const cfg = readJson(path.join(result.reelDir, 'video.json'));
    assert.equal(cfg.title, 'Second version');
    assert.equal(cfg.theme, '../../brand/looks/midnight-pop.json');
    assert.equal(cfg.voice, brand.styles['midnight-pop'].voice || brand.voice);
    assert.deepEqual(cfg.brand, brand.styles['midnight-pop'].brand);
    assert.equal('targetSeconds' in cfg, false, '--target none leaves the length open');
    const brief = fs.readFileSync(path.join(result.reelDir, 'brief.md'), 'utf8');
    assert.match(brief, /Target length: as long as the script needs/);
    assert.match(brief, /Brand: Your Brand/);
  });
});
