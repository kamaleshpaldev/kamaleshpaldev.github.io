#!/usr/bin/env node
/**
 * Automated SEO, GEO, Schema.org, honesty-rules, and asset integrity check.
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
const html404 = fs.readFileSync(path.join(ROOT, '404.html'), 'utf8');
const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
const llms = fs.readFileSync(path.join(ROOT, 'llms.txt'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.webmanifest'), 'utf8'));

// 1. No unreplaced template placeholders
assert(!/\{\{[A-Z0-9_]+\}\}/.test(html), 'Found unreplaced template token in index.html');

// 2. Title & Meta Description checks
const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
assert(Boolean(titleMatch), 'Missing <title>');
if (titleMatch) {
  const title = titleMatch[1].trim();
  assert(title.includes('Kamalesh Pal') && title.includes('kamaleshpaldev'), 'Title must include Kamalesh Pal and kamaleshpaldev');
  assert(title.length <= 65, `Title length is ${title.length} chars (target <= 60-65)`);
}

const descMatch = html.match(/<meta name="description" content="([^"]+)"/i);
assert(Boolean(descMatch), 'Missing meta description');
if (descMatch) {
  const desc = descMatch[1].trim();
  assert(desc.length >= 130 && desc.length <= 165, `Meta description length is ${desc.length} chars (target 140-160)`);
}

// 3. Semantic structure, single H1, logical heading hierarchy
const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];
assert(h1Matches.length === 1, `Expected exactly 1 <h1>, found ${h1Matches.length}`);
assert(h1Matches[0]?.includes('Kamalesh Pal'), '<h1> must contain "Kamalesh Pal"');
for (const tag of ['<header', '<nav', '<main', '<section', '<footer']) {
  assert(html.includes(tag), `Missing semantic landmark ${tag}`);
}

const headingLevels = [...html.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
for (let i = 1; i < headingLevels.length; i++) {
  if (headingLevels[i] > headingLevels[i - 1] + 1) {
    errors.push(`Heading hierarchy skipped from h${headingLevels[i - 1]} to h${headingLevels[i]}`);
  }
}

// 4. Crawling, canonical, manifest, llms.txt, no noindex
assert(!/noindex/i.test(html), 'Found noindex in index.html');
assert(!/noindex/i.test(html404), 'Found noindex in 404.html');
assert(html.includes('<link rel="canonical" href="https://kamaleshpaldev.github.io/">'), 'Canonical URL must be https://kamaleshpaldev.github.io/');
assert(html.includes('property="og:url" content="https://kamaleshpaldev.github.io/"'), 'og:url must match canonical with trailing slash');
assert(html.includes('property="og:type" content="profile"'), 'og:type should be profile');
assert(html.includes('rel="manifest" href="site.webmanifest"'), 'Missing web manifest link');
assert(Array.isArray(manifest.icons) && manifest.icons.length >= 2, 'site.webmanifest missing icons');
assert(sitemap.includes('<loc>https://kamaleshpaldev.github.io/</loc>'), 'sitemap.xml missing homepage URL');
assert(llms.includes('https://kamaleshpaldev.github.io/'), 'llms.txt missing official URL');

for (const bot of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'GPTBot', 'PerplexityBot', 'ClaudeBot']) {
  assert(robots.includes(`User-agent: ${bot}`), `robots.txt missing ${bot}`);
}
assert(!/Disallow:\s*\//i.test(robots), 'robots.txt must not disallow crawling');
assert(robots.includes('Sitemap: https://kamaleshpaldev.github.io/sitemap.xml'), 'robots.txt missing sitemap pointer');

// 5. Entity rel="me" verification
assert(/href="https:\/\/github\.com\/kamaleshpaldev"[^>]*rel="[^"]*\bme\b/i.test(html), 'Missing rel="me" on GitHub link');
assert(/href="https:\/\/www\.linkedin\.com\/in\/kamaleshpal-cse\/"[^>]*rel="[^"]*\bme\b/i.test(html), 'Missing rel="me" on LinkedIn link');
assert(/href="https:\/\/leetcode\.com\/u\/kamaleshpaldev\/"[^>]*rel="[^"]*\bme\b/i.test(html), 'Missing rel="me" on LeetCode link');

// 6. Structured Data (JSON-LD) Schema.org validation
const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
assert(Boolean(ldMatch), 'Missing JSON-LD script');
if (ldMatch) {
  try {
    const ld = JSON.parse(ldMatch[1]);
    assert(ld['@context'] === 'https://schema.org', 'JSON-LD @context must be https://schema.org');
    assert(Array.isArray(ld['@graph']), 'JSON-LD must use @graph');
    const byType = (t) => ld['@graph'].find((n) => n['@type'] === t);
    const website = byType('WebSite');
    const profilePage = byType('ProfilePage');
    const person = byType('Person');
    const itemList = byType('ItemList');

    assert(!byType('FAQPage'), 'Do not include FAQPage schema');
    assert(website && website['@id'] === 'https://kamaleshpaldev.github.io/#website', 'WebSite @id invalid');
    assert(
      profilePage &&
        profilePage['@id'] === 'https://kamaleshpaldev.github.io/#profilepage' &&
        profilePage.mainEntity?.['@id'] === 'https://kamaleshpaldev.github.io/#person',
      'ProfilePage mainEntity must reference Person @id'
    );
    assert(person && person['@id'] === 'https://kamaleshpaldev.github.io/#person', 'Person @id invalid');
    assert(person.name === 'Kamalesh Pal', 'Person name mismatch');
    assert(
      Array.isArray(person.alternateName) &&
        person.alternateName.includes('kamaleshpaldev') &&
        person.alternateName.includes('Kamalesh Pal Dev'),
      'Person alternateName must include kamaleshpaldev and Kamalesh Pal Dev'
    );
    assert(person.jobTitle === 'Computer Science Student', 'Person jobTitle must accurately say Computer Science Student');
    assert(person.affiliation?.['@type'] === 'EducationalOrganization' && person.affiliation?.name === 'Chandigarh Group of Colleges', 'Person affiliation invalid');
    assert(
      Array.isArray(person.sameAs) &&
        person.sameAs.length === 3 &&
        person.sameAs.includes('https://github.com/kamaleshpaldev') &&
        person.sameAs.includes('https://www.linkedin.com/in/kamaleshpal-cse/') &&
        person.sameAs.includes('https://leetcode.com/u/kamaleshpaldev/'),
      'Person sameAs must contain GitHub, LinkedIn, and LeetCode'
    );
    assert(itemList && Array.isArray(itemList.itemListElement) && itemList.itemListElement.length >= 3, 'ItemList missing featured projects');
    assert(
      itemList.itemListElement.every((i) => i['@type'] === 'ListItem' && typeof i.url === 'string' && i.url.startsWith('https://github.com/kamaleshpaldev/')),
      'ItemList must only link real public GitHub repos'
    );
  } catch (e) {
    errors.push(`Invalid JSON-LD JSON: ${e.message}`);
  }
}

// 7. Honesty & content hygiene rules
const forbidden = [
  /google summer of code/i,
  /\bgsoc\b/i,
  /hobby kernel/i,
  /operating system from scratch/i,
  /os from scratch/i,
  /technical notes/i,
  /in preparation/i,
  /click here/i
];
for (const rx of forbidden) {
  assert(!rx.test(html), `Forbidden pattern found in index.html: ${rx}`);
}

const unmarkedDeadLinks = [...html.matchAll(/<a\b[^>]*href="#"(?![^>]*data-todo=)[^>]*>/gi)];
assert(unmarkedDeadLinks.length === 0, 'Found unmarked href="#" link without data-todo attribute');

const todoLinks = [...html.matchAll(/<a\b[^>]*href="#"[^>]*data-todo="([^"]+)"[^>]*>/gi)];
if (todoLinks.length > 0) {
  warnings.push(
    `${todoLinks.length} writing card(s) still use placeholder URLs (data-todo). Replace them in content/writing.mjs before publishing live.`
  );
}

// 8. Verify all local referenced assets exist
const assetRefs = [...html.matchAll(/(?:src|href|srcset)="([^"]+)"/g)]
  .map((m) => m[1])
  .filter((u) => !u.startsWith('http') && !u.startsWith('#') && !u.startsWith('mailto:') && u !== '/');

for (const ref of assetRefs) {
  const full = path.join(ROOT, ref);
  assert(fs.existsSync(full), `Missing referenced local file: ${ref}`);
}

for (const ico of manifest.icons || []) {
  assert(fs.existsSync(path.join(ROOT, ico.src)), `Missing manifest icon: ${ico.src}`);
}

if (warnings.length) {
  console.warn('Warnings:\n - ' + warnings.join('\n - '));
}

if (errors.length) {
  console.error('Checks FAILED:\n - ' + errors.join('\n - '));
  process.exit(1);
}

console.log('All SEO, GEO, JSON-LD, rel=me, crawling, honesty, and asset checks PASSED.');
