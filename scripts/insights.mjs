#!/usr/bin/env node
// Weekly feedback loop from metrics you export yourself. No Instagram token is
// required and no network request is made. Import a CSV, then read the ranking
// by saves + shares (the two signals that say a reel was worth keeping).
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { ROOT, readJson, writeJson } from './lib.mjs';

const DEFAULT_DATA = path.join(ROOT, 'data', 'insights.json');
const COLUMNS = ['slug', 'title', 'postedat', 'views', 'likes', 'comments', 'saves', 'shares'];
const NUMERIC = new Set(['views', 'likes', 'comments', 'saves', 'shares']);

const USAGE = `Reel Studio weekly insights (local only, no network)

  node scripts/insights.mjs import <export.csv> [--file data/insights.json]
  node scripts/insights.mjs report [--out reports/weekly-YYYY-MM-DD.md] [--file data/insights.json]

CSV header (case-insensitive):
  slug,title,postedAt,views,likes,comments,saves,shares

"import" replaces the local dataset with the CSV rows.
"report" ranks posts by saves + shares, highest first.
`;

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const input = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i += 1;
      row.push(field);
      field = '';
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  return rows;
}

function csvToPosts(text) {
  const rows = parseCsv(text);
  if (rows.length < 2) throw new Error('CSV needs a header row and at least one data row.');
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const missing = ['slug', 'title', 'views', 'saves', 'shares'].filter((h) => !headers.includes(h));
  if (missing.length) throw new Error(`CSV is missing required column(s): ${missing.join(', ')}`);

  return rows.slice(1).map((cells, index) => {
    const record = {};
    headers.forEach((header, column) => {
      if (!COLUMNS.includes(header)) return;
      const value = (cells[column] ?? '').trim();
      record[header] = NUMERIC.has(header) ? Number(value.replace(/,/g, '')) || 0 : value;
    });
    if (!record.slug && !record.title) {
      throw new Error(`Row ${index + 2} needs a slug or title.`);
    }
    return {
      slug: record.slug || '',
      title: record.title || record.slug || '(untitled)',
      postedAt: record.postedat || '',
      views: record.views || 0,
      likes: record.likes || 0,
      comments: record.comments || 0,
      saves: record.saves || 0,
      shares: record.shares || 0,
    };
  });
}

function sorted(posts) {
  return [...posts].sort((a, b) => (b.saves + b.shares) - (a.saves + a.shares));
}

function printReport(posts) {
  const ranked = sorted(posts);
  console.log('Ranked by saves + shares');
  console.log('  #  TITLE                                   VIEWS  LIKES  COMMENTS  SAVES  SHARES  S+S  POSTED');
  ranked.forEach((post, index) => {
    const title = post.title.length > 38 ? post.title.slice(0, 35) + '...' : post.title;
    console.log(
      `  ${String(index + 1).padEnd(2)} ${title.padEnd(39)} ${String(post.views).padStart(5)}  ${String(post.likes).padStart(5)}  ${String(post.comments).padStart(8)}  ${String(post.saves).padStart(5)}  ${String(post.shares).padStart(6)}  ${String(post.saves + post.shares).padStart(3)}  ${post.postedAt || '-'}`
    );
  });

  const totalViews = ranked.reduce((sum, post) => sum + post.views, 0);
  const totalKept = ranked.reduce((sum, post) => sum + post.saves + post.shares, 0);
  console.log('');
  console.log(`${ranked.length} post(s), ${totalViews.toLocaleString('en-US')} views, ${totalKept.toLocaleString('en-US')} saves + shares combined.`);
  if (totalViews > 0) {
    console.log(`Overall saves + shares per 1,000 views: ${((totalKept / totalViews) * 1000).toFixed(1)}.`);
  }
  const top = ranked.slice(0, 3).filter((post) => post.saves + post.shares > 0);
  if (top.length) {
    console.log('');
    console.log('Repeat-worthy topics (highest saves + shares):');
    top.forEach((post) => console.log(`  - ${post.title}${post.slug ? ` (${post.slug})` : ''}`));
  }
}

function markdownReport(posts) {
  const ranked = sorted(posts);
  const totalViews = ranked.reduce((sum, post) => sum + post.views, 0);
  const totalKept = ranked.reduce((sum, post) => sum + post.saves + post.shares, 0);
  const lines = [];
  lines.push('# Reel Studio weekly report');
  lines.push('');
  lines.push(`Generated: ${new Date().toISOString().slice(0, 10)}`);
  lines.push('');
  lines.push('| # | Title | Posted | Views | Likes | Comments | Saves | Shares | Saves + Shares |');
  lines.push('| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |');
  ranked.forEach((post, index) => {
    lines.push(`| ${index + 1} | ${post.title.replace(/\|/g, '\\|')} | ${post.postedAt || '-'} | ${post.views} | ${post.likes} | ${post.comments} | ${post.saves} | ${post.shares} | ${post.saves + post.shares} |`);
  });
  lines.push('');
  lines.push(`Posts: ${ranked.length}. Views: ${totalViews}. Saves + shares: ${totalKept}.`);
  if (totalViews > 0) {
    lines.push(`Overall saves + shares per 1,000 views: ${((totalKept / totalViews) * 1000).toFixed(1)}.`);
  }
  lines.push('');
  const top = ranked.slice(0, 3).filter((post) => post.saves + post.shares > 0);
  if (top.length) {
    lines.push('## Repeat-worthy topics');
    top.forEach((post) => lines.push(`- ${post.title}${post.slug ? ` (${post.slug})` : ''} - ${post.saves + post.shares} saves + shares`));
    lines.push('');
  }
  lines.push('Only measured saves and shares are ranked here. Add your own notes about hooks, topics and posting times before changing the plan.');
  lines.push('');
  return lines.join('\n');
}

const args = process.argv.slice(2);
if (!args.length || args.includes('--help') || args.includes('-h') || args[0] === 'help') {
  console.log(USAGE);
  process.exit(0);
}

let parsed;
try {
  parsed = parseArgs({
    args,
    allowPositionals: true,
    options: { file: { type: 'string' }, out: { type: 'string' } },
  });
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const [command, ...positionals] = parsed.positionals;
const dataFile = parsed.values.file ? path.resolve(parsed.values.file) : DEFAULT_DATA;

switch (command) {
  case 'import': {
    const source = positionals[0];
    if (!source) {
      console.error('import needs a CSV path.\n\n' + USAGE);
      process.exit(1);
    }
    try {
      const posts = csvToPosts(fs.readFileSync(path.resolve(source), 'utf8'));
      writeJson(dataFile, { importedAt: new Date().toISOString(), posts });
      console.log(`Imported ${posts.length} post(s) into ${dataFile}.`);
    } catch (error) {
      console.error(error.message);
      process.exit(1);
    }
    break;
  }
  case 'report': {
    const data = readJson(dataFile, { posts: [] });
    const posts = Array.isArray(data.posts) ? data.posts : [];
    if (!posts.length) {
      console.log(`No metrics yet at ${dataFile}.`);
      console.log('Export a CSV from Instagram or Postiz, then run:');
      console.log('  node scripts/insights.mjs import path\\to\\export.csv');
      console.log('CSV columns: slug,title,postedAt,views,likes,comments,saves,shares');
      break;
    }
    printReport(posts);
    if (parsed.values.out) {
      const out = path.resolve(parsed.values.out);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, markdownReport(posts), 'utf8');
      console.log(`\nSaved report: ${out}`);
    }
    break;
  }
  default:
    console.error(`Unknown insights command "${command || ''}".\n\n${USAGE}`);
    process.exit(1);
}
