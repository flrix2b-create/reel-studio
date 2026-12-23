import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../scripts/lib.mjs';

const SCRIPT = path.join(ROOT, 'scripts', 'insights.mjs');
let tmp;

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-studio-insights-'));
});

after(() => fs.rmSync(tmp, { recursive: true, force: true }));

function run(args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd: ROOT, encoding: 'utf8' });
}

describe('weekly insights CLI', () => {
  it('prints usage for help and no arguments', () => {
    for (const args of [[], ['--help']]) {
      const result = run(args);
      assert.equal(result.status, 0);
      assert.match(result.stdout, /Reel Studio weekly insights/);
      assert.match(result.stdout, /local only, no network/);
    }
  });

  it('imports a CSV export and normalizes headers and numbers', () => {
    const csv = path.join(tmp, 'export.csv');
    fs.writeFileSync(
      csv,
      '\uFEFFSlug,Title,PostedAt,Views,Likes,Comments,Saves,Shares\n' +
        'low-views,"Small but mighty, really",2026-12-20,500,10,1,40,10\n' +
        'high-views,"Big and ""forgettable""",2026-12-21,"10,000",300,20,5,1\n' +
        'mid,"Middle, reel",2026-12-22,2000,50,3,10,10\n',
      'utf8'
    );
    const dataFile = path.join(tmp, 'insights.json');
    let result = run(['import', csv, '--file', dataFile]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Imported 3 post\(s\)/);

    const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    assert.ok(data.importedAt);
    assert.equal(data.posts.length, 3);
    assert.deepEqual(data.posts[0], {
      slug: 'low-views',
      title: 'Small but mighty, really',
      postedAt: '2026-12-20',
      views: 500,
      likes: 10,
      comments: 1,
      saves: 40,
      shares: 10,
    });
    assert.equal(data.posts[1].title, 'Big and "forgettable"');
    assert.equal(data.posts[1].views, 10000);
  });

  it('reports in the terminal and writes a markdown report ranked by saves + shares', () => {
    const dataFile = path.join(tmp, 'insights.json');
    const reportFile = path.join(tmp, 'reports', 'weekly.md');
    const result = run(['report', '--file', dataFile, '--out', reportFile]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Ranked by saves \+ shares/);
    assert.match(result.stdout, /3 post\(s\), 12,500 views, 76 saves \+ shares combined\./);
    assert.match(result.stdout, /Overall saves \+ shares per 1,000 views: 6\.1\./);

    const small = result.stdout.indexOf('Small but mighty');
    const middle = result.stdout.indexOf('Middle, reel');
    const big = result.stdout.indexOf('Big and "forgettable"');
    assert.ok(small !== -1 && middle !== -1 && big !== -1);
    assert.ok(small < middle && middle < big, 'ranked by saves + shares, not views');

    assert.ok(fs.existsSync(reportFile));
    const report = fs.readFileSync(reportFile, 'utf8');
    assert.match(report, /^# Reel Studio weekly report/);
    assert.match(report, /Generated: \d{4}-\d{2}-\d{2}/);
    assert.match(report, /\| --- \| --- \| --- \| ---: \| ---: \| ---: \| ---: \| ---: \| ---: \|/);
    assert.match(report, /Posts: 3\. Views: 12500\. Saves \+ shares: 76\./);
    assert.match(report, /Overall saves \+ shares per 1,000 views: 6\.1\./);
    const reportSmall = report.indexOf('Small but mighty');
    const reportMiddle = report.indexOf('Middle, reel');
    const reportBig = report.indexOf('Big and "forgettable"');
    assert.ok(reportSmall < reportMiddle && reportMiddle < reportBig);
    assert.match(report, /## Repeat-worthy topics/);
    assert.match(report, /- Small but mighty, really \(low-views\) - 50 saves \+ shares/);
    assert.ok(report.endsWith('\n'));
  });

  it('rejects a CSV missing required columns and leaves the old dataset alone', () => {
    const badCsv = path.join(tmp, 'bad.csv');
    fs.writeFileSync(badCsv, 'slug,title,views,saves\none,One,100,5\n', 'utf8');
    const dataFile = path.join(tmp, 'untouched.json');
    const result = run(['import', badCsv, '--file', dataFile]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /missing required column\(s\): shares/);
    assert.equal(fs.existsSync(dataFile), false);
  });

  it('rejects a CSV with only a header and a missing import path', () => {
    const emptyCsv = path.join(tmp, 'empty.csv');
    fs.writeFileSync(emptyCsv, 'slug,title,views,saves,shares\n', 'utf8');
    let result = run(['import', emptyCsv, '--file', path.join(tmp, 'empty.json')]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /header row and at least one data row/);

    result = run(['import', '--file', path.join(tmp, 'empty.json')]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /import needs a CSV path/);
  });

  it('explains what to do when there are no metrics yet', () => {
    const result = run(['report', '--file', path.join(tmp, 'not-imported-yet.json')]);
    assert.equal(result.status, 0);
    assert.match(result.stdout, /No metrics yet/);
    assert.match(result.stdout, /scripts\/insights\.mjs import/);
  });

  it('sorts ties stably and handles posts with no saves or shares', () => {
    const csv = path.join(tmp, 'ties.csv');
    fs.writeFileSync(
      csv,
      'slug,title,views,saves,shares\n' +
        'a,Alpha,100,1,1\n' +
        'b,Beta,100,0,0\n' +
        'c,Gamma,100,2,0\n',
      'utf8'
    );
    const dataFile = path.join(tmp, 'ties.json');
    let result = run(['import', csv, '--file', dataFile]);
    assert.equal(result.status, 0, result.stderr);
    result = run(['report', '--file', dataFile]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.includes('Repeat-worthy topics'), true);
    const alpha = result.stdout.indexOf('Alpha');
    const gamma = result.stdout.indexOf('Gamma');
    const beta = result.stdout.indexOf('Beta');
    assert.ok(alpha < gamma && gamma < beta, 'ties keep CSV order and zero-kept posts rank last');
    assert.match(result.stdout, /4 saves \+ shares combined/);
    assert.match(result.stdout, /- Alpha \(a\)/);
    assert.doesNotMatch(result.stdout, /- Beta/);
  });

  it('reports an unknown command', () => {
    const result = run(['explode']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Unknown insights command/);
  });
});
