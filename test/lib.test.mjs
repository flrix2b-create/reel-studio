import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { slugify, readJson, writeJson } from '../scripts/lib.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-studio-lib-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

describe('slugify', () => {
  it('lowercases, strips punctuation and joins with hyphens', () => {
    assert.equal(slugify('Save An Hour!'), 'save-an-hour');
    assert.equal(slugify("Don't Stop   Moving"), 'dont-stop-moving');
    assert.equal(slugify('  --Hello, World-- '), 'hello-world');
  });

  it('limits the slug to 48 characters', () => {
    const slug = slugify('a'.repeat(80));
    assert.equal(slug.length, 48);
  });

  it('returns an empty string when nothing usable remains', () => {
    assert.equal(slugify('!!!'), '');
  });
});

describe('JSON helpers', () => {
  it('writes pretty JSON with a trailing newline and reads it back', () => {
    const file = path.join(tmp, 'nested', 'data.json');
    writeJson(file, { hello: 'world', count: 2 });
    const raw = fs.readFileSync(file, 'utf8');
    assert.ok(raw.endsWith('\n'));
    assert.deepEqual(readJson(file), { hello: 'world', count: 2 });
  });

  it('returns the fallback for a missing or invalid file', () => {
    assert.deepEqual(readJson(path.join(tmp, 'missing.json'), { ok: false }), { ok: false });
    const bad = path.join(tmp, 'bad.json');
    fs.writeFileSync(bad, '{not json', 'utf8');
    assert.equal(readJson(bad, 'fallback'), 'fallback');
  });

  it('throws when a missing file has no fallback', () => {
    assert.throws(() => readJson(path.join(tmp, 'missing.json')), /Could not read JSON/);
  });
});
