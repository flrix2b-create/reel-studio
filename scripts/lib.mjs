// Shared helpers for Reel Studio. Everything runs locally through the pinned
// explainroo package in node_modules. Nothing here uploads or spends money.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const REELS_DIR = path.join(ROOT, 'reels');
export const BRAND_FILE = path.join(ROOT, 'brand', 'brand.json');
export const EXPLAINROO_BIN = path.join(ROOT, 'node_modules', 'explainroo', 'bin', 'explainroo.js');

export function readJson(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    if (fallback !== null) return fallback;
    throw new Error(`Could not read JSON at ${file}: ${error.message}`);
  }
}

export function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', 'utf8');
}

export function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

// On Windows, tools installed while an agent session is open (ffmpeg, npm
// globals) may not be on this process's inherited PATH yet. Add the usual
// places explicitly so the studio keeps working without reopening the app.
function extraPathDirs() {
  const dirs = [];
  const home = process.env.USERPROFILE || process.env.HOME || '';
  if (process.platform === 'win32') {
    const local = process.env.LOCALAPPDATA || '';
    const roaming = process.env.APPDATA || '';
    dirs.push(path.join(home, '.local', 'bin'));
    if (roaming) dirs.push(path.join(roaming, 'npm'));
    if (local) {
      const packages = path.join(local, 'Microsoft', 'WinGet', 'Packages');
      try {
        for (const entry of fs.readdirSync(packages, { withFileTypes: true })) {
          if (!entry.isDirectory() || !/FFmpeg/i.test(entry.name)) continue;
          const packageDir = path.join(packages, entry.name);
          for (const build of fs.readdirSync(packageDir, { withFileTypes: true })) {
            if (!build.isDirectory()) continue;
            const bin = path.join(packageDir, build.name, 'bin');
            if (fs.existsSync(path.join(bin, 'ffmpeg.exe'))) dirs.push(bin);
          }
        }
      } catch {
        // WinGet packages folder is optional.
      }
    }
  } else {
    dirs.push(path.join(home, '.local', 'bin'), '/usr/local/bin', '/opt/homebrew/bin');
  }
  return dirs.filter((dir) => dir && fs.existsSync(dir));
}

export function reelEnv() {
  const env = { ...process.env };
  const current = env.Path || env.PATH || '';
  const additions = extraPathDirs().filter((dir) => !current.split(path.delimiter).includes(dir));
  const joined = [...additions, current].filter(Boolean).join(path.delimiter);
  env.Path = joined;
  env.PATH = joined;
  // Keep the pinned local install as the copy explainroo runs from.
  return env;
}

export function assertExplainroo() {
  if (!fs.existsSync(EXPLAINROO_BIN)) {
    throw new Error(
      'explainroo is not installed in this repo yet. Run "npm install" inside ' + ROOT + ' first.'
    );
  }
}

// Run explainroo with captured output so callers can inspect it.
export function explainrooCapture(args, { cwd = ROOT } = {}) {
  assertExplainroo();
  return spawnSync(process.execPath, [EXPLAINROO_BIN, ...args], {
    cwd,
    env: reelEnv(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

// Run explainroo attached to the terminal and return its exit code.
export function explainrooInherit(args, { cwd = ROOT } = {}) {
  assertExplainroo();
  const result = spawnSync(process.execPath, [EXPLAINROO_BIN, ...args], {
    cwd,
    env: reelEnv(),
    stdio: 'inherit',
  });
  return result.status ?? 1;
}

export function loadBrand() {
  return readJson(BRAND_FILE);
}

export function reelState(slug) {
  const dir = path.join(REELS_DIR, slug);
  const out = path.join(dir, 'out');
  return {
    dir,
    exists: fs.existsSync(dir),
    rendered: fs.existsSync(path.join(out, 'video.mp4')),
    packagedReels: fs.existsSync(path.join(out, 'package', 'reels', 'video.mp4')),
    sheet: fs.existsSync(path.join(out, 'sheet.jpg')),
  };
}

export function listReels() {
  if (!fs.existsSync(REELS_DIR)) return [];
  return fs
    .readdirSync(REELS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => fs.existsSync(path.join(REELS_DIR, name, 'video.json')))
    .sort();
}
