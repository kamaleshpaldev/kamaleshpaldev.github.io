#!/usr/bin/env node
/**
 * Automated quality, SEO, honesty-rules, and asset integrity check.
 * Run with: npm run check
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const errors = [];
const warnings = [];

function assert(cond, msg) {
  if (!cond) errors.push(msg);
}

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');

// 1. No unreplaced template placeholders
assert(!/\{\{[A-Z0-9_]+\}\}/.test(html), 'Found unreplaced template token in index.html');

// 2. Semantic structure & single H1
const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];
assert(h1Matches.length === 1, `Expected exactly 1 <h1>, found ${h1Matches.length}`);
assert(h1Matches[0]?.includes('Kamalesh Pal'), '<h1> must contain "Kamalesh Pal"');
for (const tag of ['<header', '<nav', '<main', '<section', '<footer']) {
  assert(html.includes(tag), `Missing semantic landmark ${tag}`);
}

// 3. Heading hierarchy check (no skipped heading levels)
const headingLevels = [...html.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
for (let i = 1; i < headingLevels.length; i++) {
  if (headingLevels[i] > headingLevels[i - 1] + 1) {
    errors.push(`Heading hierarchy skipped from h${headingLevels[i - 1]} to h${headingLevels[i]}`);
  }
}

// 4. SEO metadata & JSON-LD validation
assert(html.includes('<link rel="canonical" href="https://kamaleshpaldev.github.io/">'), 'Missing or incorrect canonical URL');
assert(html.includes('property="og:title"'), 'Missing og:title');
assert(html.includes('property="og:description"'), 'Missing og:description');
assert(html.includes('property="og:image"'), 'Missing og:image');
assert(sitemap.includes('<loc>https://kamaleshpaldev.github.io/</loc>'), 'sitemap.xml missing homepage URL');
assert(robots.includes('Allow: /') && robots.includes('Sitemap: https://kamaleshpaldev.github.io/sitemap.xml'), 'robots.txt invalid');

const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
assert(Boolean(ldMatch), 'Missing JSON-LD script');
if (ldMatch) {
  try {
    const ld = JSON.parse(ldMatch[1]);
    const person = ld['@graph'].find((n) => n['@type'] === 'Person');
    assert(person && person.name === 'Kamalesh Pal', 'JSON-LD Person name mismatch');
    assert(
      Array.isArray(person.sameAs) &&
        person.sameAs.length === 2 &&
        person.sameAs.includes('https://github.com/kamaleshpaldev') &&
        person.sameAs.includes('https://www.linkedin.com/in/kamaleshpal-cse/'),
      'JSON-LD sameAs must contain only GitHub and LinkedIn URLs'
    );
    assert(person.affiliation?.name === 'Chandigarh Group of Colleges', 'JSON-LD affiliation missing');
  } catch (e) {
    errors.push(`Invalid JSON-LD JSON: ${e.message}`);
  }
}

// 5. Honesty rules (forbidden strings must never appear)
const forbidden = [
  /google summer of code/i,
  /\bgsoc\b/i,
  /hobby kernel/i,
  /operating system from scratch/i,
  /os from scratch/i,
  /href="#"/i
];
for (const rx of forbidden) {
  assert(!rx.test(html), `Forbidden pattern found in index.html: ${rx}`);
}

// 6. Verify all local href/src assets exist
const assetRefs = [...html.matchAll(/(?:src|href|srcset)="([^"]+)"/g)]
  .map((m) => m[1])
  .filter((u) => !u.startsWith('http') && !u.startsWith('#') && !u.startsWith('mailto:') && u !== '/');

for (const ref of assetRefs) {
  const full = path.join(ROOT, ref);
  assert(fs.existsSync(full), `Missing referenced local file: ${ref}`);
}

// 7. Image size check (ensure portrait webp is lightweight)
const webpSize = fs.statSync(path.join(ROOT, 'assets/images/kamalesh-pal.webp')).size;
if (webpSize > 100 * 1024) {
  warnings.push(`Portrait WebP is ${(webpSize / 1024).toFixed(1)} KB (> 100 KB)`);
}

if (warnings.length) {
  console.warn('Warnings:\n - ' + warnings.join('\n - '));
}

if (errors.length) {
  console.error('Checks FAILED:\n - ' + errors.join('\n - '));
  process.exit(1);
}

console.log('All SEO, semantic HTML, JSON-LD, honesty, and asset checks PASSED.');

