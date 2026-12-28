#!/usr/bin/env node
/**
 * Validates internal Markdown links/images and scans repository files for
 * accidental credentials, private filesystem paths, or confidential markers.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

const MD_FILES = [
  'README.md',
  'CONTRIBUTING.md',
  'SECURITY.md',
  'CHANGELOG.md',
  'docs/METHODOLOGY.md',
  'docs/RESULTS.md',
  'docs/QGIS_QUICKSTART.md',
  'docs/DEPLOYMENT.md',
  'iot/README.md',
];

let errors = 0;

function checkMarkdownLinks(relFile) {
  const fullPath = path.join(ROOT, relFile);
  if (!fs.existsSync(fullPath)) {
    console.error(`MISSING markdown file: ${relFile}`);
    errors++;
    return;
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  const dir = path.dirname(fullPath);
  const linkRegex = /(!?\[[^\]]*\])\(([^)]+)\)/g;

  for (const match of content.matchAll(linkRegex)) {
    const rawTarget = match[2].trim().split(/\s+/)[0];
    if (
      !rawTarget ||
      rawTarget.startsWith('http://') ||
      rawTarget.startsWith('https://') ||
      rawTarget.startsWith('mailto:') ||
      rawTarget.startsWith('tel:') ||
      rawTarget.startsWith('#')
    ) {
      continue;
    }

    const cleanTarget = rawTarget.split('#')[0].split('?')[0];
    const resolved = cleanTarget.startsWith('/')
      ? path.join(ROOT, cleanTarget.slice(1))
      : path.resolve(dir, cleanTarget);

    if (!fs.existsSync(resolved)) {
      console.error(`BROKEN LINK in ${relFile}: ${rawTarget} -> ${path.relative(ROOT, resolved)}`);
      errors++;
    }
  }
}

for (const file of MD_FILES) {
  checkMarkdownLinks(file);
}

// Also check `<img src="...">` / `<source srcset="...">` paths in README.md
const readmeContent = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
for (const m of readmeContent.matchAll(/(?:src|srcset)=["']([^"']+)["']/g)) {
  const target = m[1].trim();
  if (target.startsWith('http://') || target.startsWith('https://')) continue;
  const resolved = path.resolve(ROOT, target);
  if (!fs.existsSync(resolved)) {
    console.error(`BROKEN HTML ASSET in README.md: ${target}`);
    errors++;
  }
}

// Check forbidden tokens (constructed dynamically to avoid self-matching)
const forbidden = [
  ['Prof.', ' G. Sona'].join(''),
  ['Prof.', ' Sona G'].join(''),
  ['AIASB', '113'].join(''),
  ['AIASB ', '2026'].join(''),
  ['InfraSense-AI-', 'Findings.pdf'].join(''),
  ['KKH', '-18'].join(''),
  ['KKH', '18'].join(''),
  ['Hack', 'athon'].join(''),
  ['Aqib ', 'Majeed'].join(''),
  ['Co-', 'Founder'].join(''),
  ['Founder & Lead ', 'Engineer'].join(''),
  ['Founder &amp; Lead ', 'Engineer'].join(''),
  ['admin', '123'].join(''),
  ['5HXILJIDPZS', '4TPPG'].join(''),
  ['S0BXAA3VC6Q', '2Z5S4'].join(''),
  ['dev-api-key', '-2024'].join(''),
  ['/Users/saqib', 'ahmadbhat'].join(''),
];

const SKIP_DIRS = new Set(['node_modules', '.next', '.git', '__pycache__', '.venv']);
const SKIP_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.woff2', '.kmz', '.ico', '.pt', '.sqlite']);

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(p);
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      if (SKIP_EXT.has(ext)) continue;
      const text = fs.readFileSync(p, 'utf8');
      for (const token of forbidden) {
        if (text.includes(token)) {
          console.error(`FORBIDDEN TOKEN "${token}" found in ${path.relative(ROOT, p)}`);
          errors++;
        }
      }
    }
  }
}

walk(ROOT);

if (errors > 0) {
  console.error(`check-links failed with ${errors} issue(s).`);
  process.exit(1);
}

console.log(`check-links OK: verified ${MD_FILES.length} markdown files, README HTML assets, and repository hygiene.`);
