import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../scripts/lib.mjs';

const SCRIPT = path.join(ROOT, 'scripts', 'schedule.mjs');
let tmp;
let file;

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-studio-schedule-'));
  file = path.join(tmp, 'plan.json');
});

after(() => fs.rmSync(tmp, { recursive: true, force: true }));

function run(args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd: ROOT, encoding: 'utf8' });
}

function readPlan() {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function localDate(offsetDays = 0) {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

describe('content calendar CLI', () => {
  it('prints usage for help and no arguments', () => {
    for (const args of [[], ['--help']]) {
      const result = run(args);
      assert.equal(result.status, 0);
      assert.match(result.stdout, /Reel Studio content calendar/);
      assert.match(result.stdout, /never posts/);
    }
  });

  it('adds slots, validates input and lists them in date order', () => {
    let result = run(['add', '--file', file, '--date', '2026-12-28', '--time', '09:15', '--title', 'Later idea', '--notes', 'needs research']);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Added c1: 2026-12-28 09:15 - Later idea/);

    result = run(['add', '--file', file, '--date', '2026-12-24', '--title', 'Earlier idea', '--slug', 'my-reel', '--style', 'forest-glow']);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Added c2: 2026-12-24 18:30 - Earlier idea/);

    const plan = readPlan();
    assert.equal(plan.items.length, 2);
    assert.deepEqual(plan.items[0], {
      id: 'c1',
      date: '2026-12-28',
      time: '09:15',
      title: 'Later idea',
      slug: '',
      style: '',
      notes: 'needs research',
      status: 'planned',
    });
    assert.equal(plan.items[1].time, '18:30');
    assert.equal(plan.items[1].slug, 'my-reel');
    assert.equal(plan.items[1].style, 'forest-glow');

    result = run(['list', '--file', file]);
    assert.equal(result.status, 0);
    assert.match(result.stdout, /Content calendar/);
    const earlier = result.stdout.indexOf('c2');
    const later = result.stdout.indexOf('c1');
    assert.ok(earlier !== -1 && later !== -1, 'both items are listed');
    assert.ok(earlier < later, 'earlier slot is listed first');
    assert.match(result.stdout, /Earlier idea/);
    assert.match(result.stdout, /needs research/);
    assert.match(result.stdout, /planned/);
  });

  it('rejects bad dates, times and missing titles', () => {
    let result = run(['add', '--file', file, '--date', '24-12-2026', '--title', 'Bad date']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /--date YYYY-MM-DD/);

    result = run(['add', '--file', file, '--date', '2026-12-24', '--time', '25:00', '--title', 'Bad time']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /--time must be HH:MM/);

    result = run(['add', '--file', file, '--date', '2026-12-24', '--time', '9:5', '--title', 'Bad time']);
    assert.equal(result.status, 1);

    result = run(['add', '--file', file, '--date', '2026-12-24', '--title', '   ']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /--title/);

    assert.equal(readPlan().items.length, 2, 'invalid input does not change the calendar');
  });

  it('marks items done, sets custom status and removes items', () => {
    let result = run(['done', 'c1', '--file', file]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readPlan().items.find((item) => item.id === 'c1').status, 'posted');

    result = run(['list', '--file', file]);
    assert.match(result.stdout, /posted/);

    result = run(['status', 'c2', '--status', 'filming', '--file', file]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readPlan().items.find((item) => item.id === 'c2').status, 'filming');

    result = run(['status', 'c2', '--file', file]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /--status/);

    result = run(['remove', 'c1', '--file', file]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(readPlan().items.map((item) => item.id), ['c2']);

    result = run(['remove', 'c99', '--file', file]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /No calendar item/);

    result = run(['done', 'nope', '--file', file]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /No calendar item/);
  });

  it('shows only the next 7 days for week', () => {
    const weekFile = path.join(tmp, 'week.json');
    const dates = [localDate(-1), localDate(0), localDate(6), localDate(7)];
    dates.forEach((date, index) => {
      const result = run(['add', '--file', weekFile, '--date', date, '--title', `Slot ${index}`]);
      assert.equal(result.status, 0, result.stderr);
    });
    const result = run(['week', '--file', weekFile]);
    assert.equal(result.status, 0);
    assert.match(result.stdout, /Next 7 days/);
    assert.match(result.stdout, /Slot 1/);
    assert.match(result.stdout, /Slot 2/);
    assert.doesNotMatch(result.stdout, /Slot 0\b/);
    assert.doesNotMatch(result.stdout, /Slot 3\b/);
  });

  it('reports an unknown command', () => {
    const result = run(['explode', '--file', file]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Unknown schedule command/);
  });
});
