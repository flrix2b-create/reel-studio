#!/usr/bin/env node
// Reel Studio command line: one entry point for local explainroo operations.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  ROOT,
  REELS_DIR,
  explainrooInherit,
  listReels,
  loadBrand,
  reelState,
} from './lib.mjs';
import { newReel } from './new-reel.mjs';

const USAGE = `Reel Studio

  node scripts/reel.mjs doctor [--fetch]
  node scripts/reel.mjs new <slug> --title "..." [--style midnight-pop|forest-glow]
                               [--topic "..."] [--target 32|none] [--force]
  node scripts/reel.mjs list
  node scripts/reel.mjs brand
  node scripts/reel.mjs <command> <slug> [explainroo flags]

Commands forwarded to explainroo on reels/<slug>:
  voice, words, check, sheet, still, render, verify, package, publish, preview, clean

Examples:
  node scripts/reel.mjs new save-time --title "Save an hour every week"
  node scripts/reel.mjs voice save-time
  node scripts/reel.mjs check save-time
  node scripts/reel.mjs sheet save-time
  node scripts/reel.mjs render save-time
  node scripts/reel.mjs verify save-time
  node scripts/reel.mjs package save-time --platform reels

Notes:
  - "package" defaults to --platform reels when no platform is given.
  - Nothing is uploaded by render, verify or package.
  - "publish" is only run after the person approves the printed plan.
`;

function die(message) {
  console.error(message);
  process.exit(1);
}

function requireSlug(rest) {
  const slug = rest[0];
  if (!slug || slug.startsWith('-')) die('A reel slug is required. Try: node scripts/reel.mjs list');
  if (!fs.existsSync(path.join(REELS_DIR, slug, 'video.json'))) {
    die(`No reel project found at reels/${slug}. Create it first with: node scripts/reel.mjs new ${slug} --title "..."`);
  }
  return slug;
}

function commandNew(rest) {
  let parsed;
  try {
    parsed = parseArgs({
      args: rest,
      allowPositionals: true,
      options: {
        title: { type: 'string' },
        style: { type: 'string' },
        topic: { type: 'string' },
        target: { type: 'string' },
        voice: { type: 'string' },
        force: { type: 'boolean', default: false },
      },
    });
  } catch (error) {
    die(error.message);
  }
  const slug = parsed.positionals[0];
  if (!slug) die('Usage: node scripts/reel.mjs new <slug> --title "..."');
  try {
    const result = newReel({
      slug,
      title: parsed.values.title,
      style: parsed.values.style,
      topic: parsed.values.topic || '',
      target: parsed.values.target,
      voice: parsed.values.voice,
      force: parsed.values.force,
    });
    console.log(`Created reels/${slug} with style ${result.styleName}.`);
    console.log(`  project:  ${result.reelDir}`);
    console.log('  next:     write brief.md, script.md, scenes.js and post.json, then show the script for approval.');
  } catch (error) {
    die(error.message);
  }
}

function commandList() {
  const slugs = listReels();
  if (!slugs.length) {
    console.log('No reels yet. Create one with: node scripts/reel.mjs new <slug> --title "..."');
    return;
  }
  console.log('SLUG                     STAGE      TITLE');
  for (const slug of slugs) {
    const state = reelState(slug);
    const cfg = JSON.parse(fs.readFileSync(path.join(state.dir, 'video.json'), 'utf8'));
    const stage = state.packagedReels
      ? 'packaged'
      : state.rendered
        ? 'rendered'
        : state.sheet
          ? 'checked'
          : 'drafted';
    console.log(`${slug.padEnd(24)} ${stage.padEnd(10)} ${cfg.title || ''}`);
  }
}

function commandDoctor(rest) {
  // Accept a reel slug as well as a literal project path:
  //   node scripts/reel.mjs doctor demo-watchable-short
  const args = rest.map((arg, index) => {
    if (index === 0 && !arg.startsWith('-') && fs.existsSync(path.join(REELS_DIR, arg, 'video.json'))) {
      return path.join('reels', arg);
    }
    return arg;
  });
  const code = explainrooInherit(['doctor', ...args]);
  if (code !== 0) process.exitCode = code;
}

function commandBrand() {
  const brand = loadBrand();
  console.log(`${brand.name || 'Your Brand'} ${brand.handle || ''}`.trim());
  console.log(`Default style: ${brand.defaultStyle}`);
  console.log(`Voice: ${brand.voice}`);
  console.log('Styles:');
  for (const [name, style] of Object.entries(brand.styles || {})) {
    console.log(`  ${name.padEnd(14)} ${style.label || ''} - ${style.description || ''}`);
  }
}

const [command, ...rest] = process.argv.slice(2);

if (!command || command === 'help' || command === '--help' || command === '-h') {
  console.log(USAGE);
  process.exit(0);
}

switch (command) {
  case 'doctor':
    commandDoctor(rest);
    break;
  case 'new':
    commandNew(rest);
    break;
  case 'list':
    commandList();
    break;
  case 'brand':
    commandBrand();
    break;
  case 'voice':
  case 'words':
  case 'check':
  case 'sheet':
  case 'still':
  case 'render':
  case 'verify':
  case 'preview':
  case 'clean': {
    const slug = requireSlug(rest);
    const code = explainrooInherit([command, path.join('reels', slug), ...rest.slice(1)]);
    if (code !== 0) process.exitCode = code;
    break;
  }
  case 'package': {
    const slug = requireSlug(rest);
    const flags = rest.slice(1);
    if (!flags.some((flag) => flag === '--platform' || flag.startsWith('--platform='))) {
      flags.push('--platform', 'reels');
    }
    const code = explainrooInherit(['package', path.join('reels', slug), ...flags]);
    if (code !== 0) process.exitCode = code;
    break;
  }
  case 'publish': {
    const slug = requireSlug(rest);
    const code = explainrooInherit(['publish', path.join('reels', slug), ...rest.slice(1)]);
    if (code !== 0) process.exitCode = code;
    break;
  }
  default:
    die(`Unknown command "${command}". Run: node scripts/reel.mjs help`);
}
