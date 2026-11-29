#!/usr/bin/env node
/**
 * Automated SEO, GEO, Schema.org, multi-page, honesty-rules, and asset integrity check.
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
const projects = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/projects.json'), 'utf8'));

const projectSlugs = [
  projects.clientCaseStudy.slug,
  ...projects.repositories.map((r) => r.slug)
];

// 1. Validate all generated indexable pages (homepage + project pages)
const allPages = [
  { rel: 'index.html', expectedCanonical: 'https://kamaleshpaldev.github.io/' },
  ...projectSlugs.map((slug) => ({
    rel: `projects/${slug}/index.html`,
    expectedCanonical: `https://kamaleshpaldev.github.io/projects/${slug}/`
  }))
];

const seenTitles = new Set();
const seenDescs = new Set();

for (const page of allPages) {
  const fullPath = path.join(ROOT, page.rel);
  assert(fs.existsSync(fullPath), `Missing generated page: ${page.rel}`);
  if (!fs.existsSync(fullPath)) continue;

  const content = fs.readFileSync(fullPath, 'utf8');
  assert(!/\{\{[A-Z0-9_]+\}\}/.test(content), `Unreplaced template token in ${page.rel}`);
  assert(!/noindex/i.test(content), `Found noindex in ${page.rel}`);

  // No duplicate IDs and no duplicate critical meta tags
  const ids = [...content.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert(dupIds.length === 0, `Duplicate HTML id(s) in ${page.rel}: ${dupIds.join(', ')}`);
  assert((content.match(/<title>/gi) || []).length === 1, `Duplicate or missing <title> in ${page.rel}`);
  assert((content.match(/<meta\s+name="description"/gi) || []).length === 1, `Duplicate or missing meta description in ${page.rel}`);
  assert((content.match(/<link\s+rel="canonical"/gi) || []).length === 1, `Duplicate or missing canonical in ${page.rel}`);

  // Unique title & meta description
  const tMatch = content.match(/<title>([^<]+)<\/title>/i);
  assert(Boolean(tMatch), `Missing <title> in ${page.rel}`);
  if (tMatch) {
    const title = tMatch[1].trim();
    assert(!/\bkamlesh\b/i.test(title), `Do not put misspelling "Kamlesh" in <title> of ${page.rel}`);
    assert(!seenTitles.has(title), `Duplicate <title> "${title}" in ${page.rel}`);
    seenTitles.add(title);
  }

  const dMatch = content.match(/<meta name="description" content="([^"]+)"/i);
  assert(Boolean(dMatch), `Missing meta description in ${page.rel}`);
  if (dMatch) {
    const desc = dMatch[1].trim();
    assert(!seenDescs.has(desc), `Duplicate meta description in ${page.rel}`);
    seenDescs.add(desc);
  }

  // Canonical exact match
  assert(
    content.includes(`<link rel="canonical" href="${page.expectedCanonical}">`),
    `Canonical mismatch in ${page.rel} (expected ${page.expectedCanonical})`
  );

  // Exactly one H1 + valid heading progression
  const h1s = content.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];
  assert(h1s.length === 1, `Expected 1 <h1> in ${page.rel}, found ${h1s.length}`);

  const headingLevels = [...content.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
  for (let i = 1; i < headingLevels.length; i++) {
    if (headingLevels[i] > headingLevels[i - 1] + 1) {
      errors.push(`Heading hierarchy skipped in ${page.rel}: h${headingLevels[i - 1]} -> h${headingLevels[i]}`);
    }
  }

  // Valid JSON-LD parse & ISO 8601 DateTime check for dateModified
  const isoDateTimeRx = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/;
  const ldMatch = content.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert(Boolean(ldMatch), `Missing JSON-LD in ${page.rel}`);
  if (ldMatch) {
    try {
      const ld = JSON.parse(ldMatch[1]);
      assert(ld['@context'] === 'https://schema.org', `Invalid @context in ${page.rel}`);
      assert(!ld['@graph']?.some((n) => n['@type'] === 'FAQPage'), `Do not use FAQPage in ${page.rel}`);
      for (const node of ld['@graph'] || []) {
        if (node.dateModified !== undefined) {
          assert(
            typeof node.dateModified === 'string' && isoDateTimeRx.test(node.dateModified),
            `Invalid ISO 8601 datetime for dateModified "${node.dateModified}" in ${page.rel}`
          );
        }
      }
      if (page.rel.startsWith('projects/')) {
        const types = (ld['@graph'] || []).flatMap((n) => (Array.isArray(n['@type']) ? n['@type'] : [n['@type']]));
        assert(types.includes('WebPage'), `Project page ${page.rel} missing WebPage JSON-LD`);
        assert(types.includes('BreadcrumbList'), `Project page ${page.rel} missing BreadcrumbList JSON-LD`);
      }
    } catch (e) {
      errors.push(`Invalid JSON-LD JSON in ${page.rel}: ${e.message}`);
    }
  }

  // Check relative local asset/page links resolve
  const baseDir = path.dirname(fullPath);
  const localRefs = [...content.matchAll(/(?:src|href|srcset)="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((u) => !u.startsWith('http') && !u.startsWith('#') && !u.startsWith('mailto:') && u !== '/');

  for (const ref of localRefs) {
    const clean = ref.split('#')[0];
    if (!clean) continue;
    const resolved = path.resolve(baseDir, clean);
    const exists = fs.existsSync(resolved) || fs.existsSync(path.join(resolved, 'index.html'));
    assert(exists, `Broken local link "${ref}" in ${page.rel}`);
  }

  // Sitemap inclusion
  assert(sitemap.includes(`<loc>${page.expectedCanonical}</loc>`), `sitemap.xml missing ${page.expectedCanonical}`);
}

// 2. Homepage-specific SEO & Person schema checks
assert(html.includes('<h1>') || html.includes('class="hero-title">Kamalesh Pal</h1>'), 'Homepage H1 must contain Kamalesh Pal');
assert(!/noindex/i.test(html404), 'Found noindex in 404.html');
assert(html404.includes('href="/css/style.css"') && html404.includes('href="/assets/favicon.svg"'), '404.html must use root-relative /css/style.css and /assets/favicon.svg');
assert(!/<changefreq>|<priority>/i.test(sitemap), 'sitemap.xml should not contain changefreq or priority tags');
assert(html.includes('property="og:url" content="https://kamaleshpaldev.github.io/"'), 'og:url must match canonical with trailing slash');
assert(html.includes('property="og:type" content="profile"'), 'og:type should be profile');
assert(html.includes('rel="manifest" href="site.webmanifest"'), 'Missing web manifest link');
assert(Array.isArray(manifest.icons) && manifest.icons.length >= 2, 'site.webmanifest missing icons');
assert(llms.includes('https://kamaleshpaldev.github.io/projects/dsa-cpp/'), 'llms.txt missing project breakdown links');

for (const bot of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot', 'Claude-SearchBot', 'GPTBot', 'ClaudeBot']) {
  assert(robots.includes(`User-agent: ${bot}`), `robots.txt missing ${bot}`);
}
assert(!/^Disallow:\s*\//im.test(robots), 'robots.txt must not disallow crawling');
assert(robots.includes('Sitemap: https://kamaleshpaldev.github.io/sitemap.xml'), 'robots.txt missing sitemap pointer');

// 3. Entity rel="me" verification
assert(/href="https:\/\/github\.com\/kamaleshpaldev"[^>]*rel="[^"]*\bme\b/i.test(html), 'Missing rel="me" on GitHub link');
assert(/href="https:\/\/www\.linkedin\.com\/in\/kamaleshpal-cse\/"[^>]*rel="[^"]*\bme\b/i.test(html), 'Missing rel="me" on LinkedIn link');
assert(/href="https:\/\/leetcode\.com\/u\/kamaleshpaldev\/"[^>]*rel="[^"]*\bme\b/i.test(html), 'Missing rel="me" on LeetCode link');

// 4. Homepage Person schema strict check
const homeLd = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const byType = (t) => homeLd['@graph'].find((n) => (Array.isArray(n['@type']) ? n['@type'].includes(t) : n['@type'] === t));
const person = byType('Person');
assert(Boolean(byType('WebSite')) && Boolean(byType('WebPage')) && Boolean(byType('ProfilePage')), 'Homepage JSON-LD must include WebSite, ProfilePage, and WebPage');
assert(person && person.name === 'Kamalesh Pal', 'Person name mismatch');
assert(!person.alternateName?.some((n) => /kamlesh/i.test(n)), 'Do not put misspelling "Kamlesh" in Person.alternateName');
assert(!person.alumniOf, 'Do not use alumniOf while currently an undergraduate');
assert(person.mainEntityOfPage?.['@id'] === 'https://kamaleshpaldev.github.io/#profilepage', 'Person missing mainEntityOfPage');
assert(
  Array.isArray(person.sameAs) &&
    person.sameAs.length === 3 &&
    person.sameAs.includes('https://github.com/kamaleshpaldev') &&
    person.sameAs.includes('https://www.linkedin.com/in/kamaleshpal-cse/') &&
    person.sameAs.includes('https://leetcode.com/u/kamaleshpaldev/'),
  'Person sameAs must contain GitHub, LinkedIn, and LeetCode'
);

// 5. Honesty & content hygiene rules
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
for (const page of allPages) {
  const content = fs.readFileSync(path.join(ROOT, page.rel), 'utf8');
  for (const rx of forbidden) {
    assert(!rx.test(content), `Forbidden pattern ${rx} found in ${page.rel}`);
  }
}

const unmarkedDeadLinks = [...html.matchAll(/<a\b[^>]*href="#"(?![^>]*data-todo=)[^>]*>/gi)];
assert(unmarkedDeadLinks.length === 0, 'Found unmarked href="#" link without data-todo attribute');

for (const ico of manifest.icons || []) {
  const relIco = ico.src.replace(/^\//, '');
  assert(fs.existsSync(path.join(ROOT, relIco)), `Missing manifest icon: ${ico.src}`);
}

if (warnings.length) {
  console.warn('Warnings:\n - ' + warnings.join('\n - '));
}

if (errors.length) {
  console.error('Checks FAILED:\n - ' + errors.join('\n - '));
  process.exit(1);
}

console.log(`All SEO, GEO, JSON-LD, multi-page (${allPages.length} pages), rel=me, crawling, honesty, and asset checks PASSED.`);
