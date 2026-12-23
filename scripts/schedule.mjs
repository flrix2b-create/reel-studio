#!/usr/bin/env node
// Local content calendar for Reel Studio. It plans and tracks slots only.
// It never posts anything. Actual posting goes through Buffer/explainroo after
// the person approves a dry-run plan.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { ROOT, readJson, reelState, writeJson } from './lib.mjs';

const DEFAULT_FILE = path.join(ROOT, 'content-plan.json');
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

const USAGE = `Reel Studio content calendar (local only, never posts)

  node scripts/schedule.mjs add --date 2026-12-24 --time 18:30 --title "Idea"
                              [--slug my-reel] [--style midnight-pop] [--notes "..."]
  node scripts/schedule.mjs list
  node scripts/schedule.mjs week
  node scripts/schedule.mjs done <id>
  node scripts/schedule.mjs status <id> --status "text"
  node scripts/schedule.mjs remove <id>

Options for all commands:
  --file <path>   use another calendar JSON file (default: content-plan.json)
`;

function todayLocal() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(dateString, days) {
  const [y, m, d] = dateString.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function load(file) {
  const data = readJson(file, { items: [] });
  if (!Array.isArray(data.items)) data.items = [];
  return data;
}

function stageOf(item) {
  if (item.status === 'posted') return 'posted';
  if (item.status && item.status !== 'planned') return item.status;
  if (!item.slug) return 'planned';
  const state = reelState(item.slug);
  if (state.packagedReels) return 'packaged';
  if (state.rendered) return 'rendered';
  if (state.exists) return 'drafted';
  return 'planned';
}

function sortItems(items) {
  return [...items].sort((a, b) =>
    `${a.date}T${a.time || '18:30'}${a.id}`.localeCompare(`${b.date}T${b.time || '18:30'}${b.id}`)
  );
}

function renderTable(items, { file, heading }) {
  console.log(heading);
  if (!items.length) {
    console.log('  (no slots)');
    return;
  }
  console.log('  ID   DATE        TIME   STAGE     SLUG / TITLE');
  for (const item of sortItems(items)) {
    const stage = stageOf(item).padEnd(9);
    const name = item.slug ? `${item.slug} - ${item.title}` : item.title;
    const notes = item.notes ? `  [${item.notes}]` : '';
    console.log(`  ${String(item.id).padEnd(4)} ${item.date}  ${(item.time || '18:30').padEnd(6)} ${stage} ${name}${notes}`);
  }
  console.log(`Calendar: ${file}`);
}

const isHelp = process.argv.slice(2).some((arg) => arg === '--help' || arg === '-h' || arg === 'help');
if (isHelp || !process.argv[2]) {
  console.log(USAGE);
  process.exit(0);
}

let parsed;
try {
  parsed = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: {
      date: { type: 'string' },
      time: { type: 'string' },
      title: { type: 'string' },
      slug: { type: 'string' },
      style: { type: 'string' },
      notes: { type: 'string' },
      status: { type: 'string' },
      file: { type: 'string' },
    },
  });
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const [command, ...positionals] = parsed.positionals;
const file = parsed.values.file ? path.resolve(parsed.values.file) : DEFAULT_FILE;
const data = load(file);

switch (command) {
  case 'add': {
    const date = parsed.values.date;
    const time = parsed.values.time || '18:30';
    const title = (parsed.values.title || '').trim();
    if (!date || !DATE_RE.test(date)) {
      console.error('add needs --date YYYY-MM-DD');
      process.exit(1);
    }
    if (!TIME_RE.test(time) || Number(time.slice(0, 2)) > 23 || Number(time.slice(3)) > 59) {
      console.error('--time must be HH:MM in 24-hour time, for example 18:30');
      process.exit(1);
    }
    if (!title) {
      console.error('add needs --title "..."');
      process.exit(1);
    }
    const highest = data.items.reduce((max, item) => {
      const match = /^c(\d+)$/.exec(String(item.id));
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);
    const item = {
      id: `c${highest + 1}`,
      date,
      time,
      title,
      slug: parsed.values.slug || '',
      style: parsed.values.style || '',
      notes: parsed.values.notes || '',
      status: 'planned',
    };
    data.items.push(item);
    writeJson(file, data);
    console.log(`Added ${item.id}: ${item.date} ${item.time} - ${item.title}`);
    break;
  }
  case 'list':
  case 'plan':
    renderTable(data.items, { file, heading: 'Content calendar' });
    break;
  case 'week': {
    const start = todayLocal();
    const end = addDays(start, 6);
    const items = data.items.filter((item) => item.date >= start && item.date <= end);
    renderTable(items, { file, heading: `Next 7 days (${start} to ${end})` });
    break;
  }
  case 'done': {
    const id = positionals[0];
    const item = data.items.find((entry) => entry.id === id);
    if (!item) {
      console.error(`No calendar item with id "${id || ''}"`);
      process.exit(1);
    }
    item.status = 'posted';
    writeJson(file, data);
    console.log(`Marked ${id} as posted.`);
    break;
  }
  case 'remove': {
    const id = positionals[0];
    const index = data.items.findIndex((entry) => entry.id === id);
    if (index === -1) {
      console.error(`No calendar item with id "${id || ''}"`);
      process.exit(1);
    }
    const [removed] = data.items.splice(index, 1);
    writeJson(file, data);
    console.log(`Removed ${removed.id}: ${removed.title}`);
    break;
  }
  case 'status': {
    const id = positionals[0];
    const status = parsed.values.status;
    const item = data.items.find((entry) => entry.id === id);
    if (!item) {
      console.error(`No calendar item with id "${id || ''}"`);
      process.exit(1);
    }
    if (!status) {
      console.error('status needs --status <text>');
      process.exit(1);
    }
    item.status = status;
    writeJson(file, data);
    console.log(`Set ${id} status to ${status}.`);
    break;
  }
  default:
    console.error(`Unknown schedule command "${command || ''}".\n\n${USAGE}`);
    process.exit(1);
}
