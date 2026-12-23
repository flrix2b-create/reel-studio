import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, loadBrand } from '../scripts/lib.mjs';

const SCRIPT = path.join(ROOT, 'scripts', 'reel.mjs');

function run(args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd: ROOT, encoding: 'utf8' });
}

describe('reel CLI', () => {
  it('prints help', () => {
    for (const args of [[], ['help'], ['--help'], ['-h']]) {
      const result = run(args);
      assert.equal(result.status, 0);
      assert.match(result.stdout, /^Reel Studio/);
      assert.match(result.stdout, /Commands forwarded to explainroo/);
      assert.match(result.stdout, /Nothing is uploaded by render, verify or package/);
    }
  });

  it('shows the brand', () => {
    const brand = loadBrand();
    const result = run(['brand']);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, new RegExp(brand.name));
    assert.match(result.stdout, new RegExp(`Default style: ${brand.defaultStyle}`));
    for (const name of Object.keys(brand.styles)) {
      assert.match(result.stdout, new RegExp(name));
    }
  });

  it('lists the bundled demo reel', () => {
    const result = run(['list']);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /^SLUG\s+STAGE\s+TITLE/);
    assert.match(result.stdout, /demo-watchable-short\s+\w+\s+Three rules for a reel people watch/);
  });

  it('rejects unknown commands and missing or unknown slugs', () => {
    let result = run(['explode']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Unknown command "explode"/);

    result = run(['check']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /A reel slug is required/);

    result = run(['check', 'no-such-reel-xyz']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /No reel project found at reels\/no-such-reel-xyz/);

    result = run(['new', 'Bad Slug', '--title', 'Nope']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /lowercase letters, digits and hyphens/);

    result = run(['new']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Usage: node scripts\/reel\.mjs new/);
  });

  it('documents every forwarded explainroo command in help', () => {
    const result = run(['help']);
    for (const command of ['voice', 'words', 'check', 'sheet', 'still', 'render', 'verify', 'package', 'publish', 'preview', 'clean']) {
      assert.match(result.stdout, new RegExp(`\\b${command}\\b`), `help mentions ${command}`);
    }
  });
});
