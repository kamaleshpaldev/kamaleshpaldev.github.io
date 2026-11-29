#!/usr/bin/env node
/**
 * Zero-dependency static site builder for Kamalesh Pal's portfolio.
 * Reads structured files from content/ and renders:
 *   - index.html
 *   - projects/<slug>/index.html (dedicated project breakdown pages)
 *   - 404.html
 *   - sitemap.xml (real URLs & genuine git/file lastmod dates, no priority/changefreq noise)
 *   - robots.txt
 *   - llms.txt
 *
 * Run with: npm run build  (or: node scripts/build.mjs)
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { writingConfig, posts as writingPosts } from '../content/writing.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatUtcIsoSeconds(ms) {
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function getRealLastMod(relFiles) {
  const existing = relFiles.filter((rel) => fs.existsSync(path.join(ROOT, rel)));
  const quoted = existing.map((f) => `"${f.replace(/"/g, '\\"')}"`).join(' ');

  // Prefer genuine Git commit ISO 8601 DateTime (with timezone) when source files have no uncommitted edits
  if (existing.length > 0) {
    try {
      const dirty = execSync(`git status --porcelain -- ${quoted}`, {
        cwd: ROOT,
        encoding: 'utf8'
      }).trim();

      if (!dirty) {
        const gitDate =
          execSync(`git log -1 --format=%cI -- ${quoted}`, {
            cwd: ROOT,
            encoding: 'utf8'
          }).trim() ||
          execSync('git log -1 --format=%cI', {
            cwd: ROOT,
            encoding: 'utf8'
          }).trim();

        if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/.test(gitDate)) {
          return gitDate;
        }
      }
    } catch {
      // Fall back to real filesystem mtime below
    }
  }

  let latestMs = 0;
  for (const rel of existing) {
    const mtime = fs.statSync(path.join(ROOT, rel)).mtimeMs;
    if (mtime > latestMs) latestMs = mtime;
  }

  return latestMs > 0 ? formatUtcIsoSeconds(latestMs) : formatUtcIsoSeconds(Date.now());
}

const ICONS = {
  github: `<svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"/></svg>`,
  linkedin: `<svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z"/></svg>`,
  leetcode: `<svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z"/></svg>`,
  mail: `<svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>`,
  arrowUpRight: `<svg class="icon icon-arrow" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>`,
  arrowDown: `<svg class="icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>`,
  lock: `<svg class="icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  copy: `<svg class="icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`
};

function renderHero(site) {
  const { hero, person, social } = site;
  const metaTags = hero.metaTags
    .map((tag) => `<li class="hero-tag">${escapeHtml(tag)}</li>`)
    .join('\n                ');

  return `<section class="hero" aria-labelledby="hero-title">
      <div class="hero-backdrop" aria-hidden="true"></div>
      <div class="container hero-container">
        <div class="hero-topbar hero-enter">
          <p class="eyebrow">
            <span class="eyebrow-dot" aria-hidden="true"></span>
            <span>${escapeHtml(hero.eyebrow)}</span>
          </p>
          <p class="hero-coords" aria-label="Location">${escapeHtml(person.location)} · First-Year CSE</p>
        </div>

        <div class="hero-grid">
          <div class="hero-copy hero-enter">
            <h1 id="hero-title" class="hero-title">${escapeHtml(hero.headline)}</h1>
            <p class="hero-identity">
              Computer Science student. <span class="hero-accent-serif">DSA in C++.</span> Building real software.
            </p>
            <p class="hero-intro">${escapeHtml(hero.intro)}</p>

            <div class="hero-actions">
              <a href="#projects" class="btn btn-primary">
                <span>View Selected Work</span>
                ${ICONS.arrowDown}
              </a>
              <a href="#contact" class="btn btn-secondary">Contact Kamalesh Pal</a>
            </div>

            <div class="hero-links" aria-label="Official profiles of Kamalesh Pal">
              <a href="${escapeHtml(social.github.url)}" class="text-link" target="_blank" rel="me noopener noreferrer" aria-label="Kamalesh Pal on GitHub (kamaleshpaldev)">
                ${ICONS.github}
                <span>GitHub</span>
                ${ICONS.arrowUpRight}
              </a>
              <a href="${escapeHtml(social.linkedin.url)}" class="text-link" target="_blank" rel="me noopener noreferrer" aria-label="Kamalesh Pal on LinkedIn">
                ${ICONS.linkedin}
                <span>LinkedIn</span>
                ${ICONS.arrowUpRight}
              </a>
              <a href="${escapeHtml(social.leetcode.url)}" class="text-link" target="_blank" rel="me noopener noreferrer" aria-label="Kamalesh Pal on LeetCode (kamaleshpaldev)">
                ${ICONS.leetcode}
                <span>LeetCode</span>
                ${ICONS.arrowUpRight}
              </a>
              <a href="mailto:${escapeHtml(person.email)}" class="text-link" aria-label="Email Kamalesh Pal at ${escapeHtml(person.email)}">
                ${ICONS.mail}
                <span>${escapeHtml(person.email)}</span>
              </a>
            </div>
          </div>

          <div class="hero-aside hero-enter hero-enter-delay">
            <figure class="portrait-stage">
              <div class="portrait-reticle">
                <span class="reticle-tick reticle-n" aria-hidden="true"></span>
                <span class="reticle-tick reticle-s" aria-hidden="true"></span>
                <span class="reticle-tick reticle-e" aria-hidden="true"></span>
                <span class="reticle-tick reticle-w" aria-hidden="true"></span>
                <div class="portrait-ring">
                  <picture>
                    <source srcset="${escapeHtml(person.photoWebp)}" type="image/webp">
                    <img
                      src="${escapeHtml(person.photoPng)}"
                      alt="${escapeHtml(person.photoAlt)}"
                      width="228"
                      height="228"
                      class="portrait-img"
                      decoding="async"
                      fetchpriority="high"
                    >
                  </picture>
                </div>
              </div>
              <figcaption class="portrait-caption">
                <span class="portrait-handle">@${escapeHtml(person.handle)}</span>
                <ul class="hero-tags" aria-label="Primary areas of interest">
                  ${metaTags}
                </ul>
              </figcaption>
            </figure>

            <div class="hero-code-card" aria-hidden="true">
              <div class="code-card-bar">
                <span class="win-dots"><span class="dot-red"></span><span class="dot-amber"></span><span class="dot-green"></span></span>
                <span class="code-card-file">kamalesh.cpp</span>
              </div>
              <pre class="code-card-body"><code><span class="tok-kw">struct</span> <span class="tok-type">Developer</span> {
  <span class="tok-type">string</span> name = <span class="tok-str">"Kamalesh Pal"</span>;
  <span class="tok-type">string</span> focus = <span class="tok-str">"C++ DSA &amp; Web"</span>;
  <span class="tok-type">string</span> os = <span class="tok-str">"Linux"</span>;
};</code></pre>
            </div>
          </div>
        </div>

        <aside class="glance-bar hero-enter hero-enter-delay-2" aria-label="At a glance summary of Kamalesh Pal">
          <span class="glance-label">${escapeHtml(hero.atAGlanceLabel)}</span>
          <p class="glance-text">${escapeHtml(hero.atAGlance)}</p>
        </aside>

        <dl class="hero-strip hero-enter hero-enter-delay-2" aria-label="Quick profile summary">
          <div class="hero-strip-cell">
            <dt>Primary Focus</dt>
            <dd>DSA in C++ &amp; Complexity Analysis</dd>
          </div>
          <div class="hero-strip-cell">
            <dt>Recent Production Build</dt>
            <dd>Client Coaching Platform (Next.js · R2 · Auth)</dd>
          </div>
          <div class="hero-strip-cell">
            <dt>Core Environment</dt>
            <dd>Linux · Git · C++ · Python · CS50</dd>
          </div>
        </dl>
      </div>
    </section>`;
}

function renderAbout(site) {
  const { about } = site;
  const paragraphs = about.paragraphs
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join('\n          ');

  const facts = about.facts
    .map(
      (f) => `<div class="ledger-row">
            <dt class="ledger-label">${escapeHtml(f.label)}</dt>
            <dd class="ledger-value">${escapeHtml(f.value)}</dd>
          </div>`
    )
    .join('\n          ');

  const qaItems = (about.qa || [])
    .map(
      (item) => `<div class="qa-item">
              <dt class="qa-question">${escapeHtml(item.question)}</dt>
              <dd class="qa-answer">${escapeHtml(item.answer)}</dd>
            </div>`
    )
    .join('\n            ');

  return `<section id="about" class="section reveal" aria-labelledby="about-heading">
      <div class="container">
        <div class="section-topline">
          <span class="section-index" aria-hidden="true">01</span>
          <h2 id="about-heading" class="section-title">${escapeHtml(about.heading)}</h2>
        </div>

        <div class="about-grid">
          <div class="about-lead">
            <p class="about-statement">
              Building strong fundamentals <span class="editorial-italic">beneath the surface</span>—one problem, one debug session, and one shipped project at a time.
            </p>
            <dl class="ledger">
              ${facts}
            </dl>
          </div>

          <div class="prose">
            ${paragraphs}
          </div>
        </div>

        <div class="qa-block" aria-labelledby="qa-heading">
          <div class="qa-header">
            <h3 id="qa-heading" class="qa-heading">${escapeHtml(about.qaHeading)}</h3>
            <span class="qa-meta">Quick factual reference</span>
          </div>
          <dl class="qa-grid">
            ${qaItems}
          </dl>
        </div>
      </div>
    </section>`;
}

function renderExploring(site) {
  const { exploring } = site;
  const accents = ['col-emerald', 'col-cyan', 'col-indigo'];
  const columns = exploring.groups
    .map((group, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const accentCls = accents[idx % accents.length];
      const items = group.items
        .map((item) => `<li>${escapeHtml(item)}</li>`)
        .join('\n              ');
      return `<div class="exploring-column ${accentCls}" data-spotlight>
            <div class="exploring-head">
              <span class="exploring-ghost" aria-hidden="true">${num}</span>
              <h3 class="exploring-heading">${escapeHtml(group.title)}</h3>
            </div>
            <ul class="exploring-list">
              ${items}
            </ul>
          </div>`;
    })
    .join('\n          ');

  return `<section id="exploring" class="section reveal" aria-labelledby="exploring-heading">
      <div class="container">
        <div class="section-topline section-topline-split">
          <div class="section-topline-left">
            <span class="section-index" aria-hidden="true">02</span>
            <h2 id="exploring-heading" class="section-title">${escapeHtml(exploring.heading)}</h2>
          </div>
          <p class="section-topline-desc">${escapeHtml(exploring.intro)}</p>
        </div>

        <div class="exploring-matrix">
          ${columns}
        </div>
      </div>
    </section>`;
}

function getStatusVariant(status) {
  const s = status.toLowerCase();
  if (s.includes('active') || s.includes('deployed')) return 'status-live';
  if (s.includes('progress')) return 'status-progress';
  return 'status-neutral';
}

function renderProjects(site, projects) {
  const c = projects.clientCaseStudy;
  const stackFlow = c.technologies
    .map((t, i) => {
      const sep = i < c.technologies.length - 1 ? `<span class="flow-sep" aria-hidden="true">→</span>` : '';
      return `<li class="flow-node">${escapeHtml(t)}</li>${sep}`;
    })
    .join('\n              ');

  const clientLiveControl = c.liveUrl
    ? `<a href="${escapeHtml(c.liveUrl)}" class="project-link" target="_blank" rel="noopener noreferrer">
                <span>Visit ${escapeHtml(c.name)} live site</span>
                ${ICONS.arrowUpRight}
              </a>`
    : '';

  const repoCards = projects.repositories
    .map((repo, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const badgeVariant = getStatusVariant(repo.status);
      const isPrimary = idx === 0;
      const techTags = repo.technologies
        .map((t) => `<li class="tech-tag">${escapeHtml(t)}</li>`)
        .join('\n                ');

      const liveLink = repo.liveUrl
        ? `<a href="${escapeHtml(repo.liveUrl)}" class="project-link project-link-demo" target="_blank" rel="noopener noreferrer" aria-label="Open live demo for ${escapeHtml(repo.name)}">
                  <span>Live Demo</span>
                  ${ICONS.arrowUpRight}
                </a>`
        : '';

      return `<article class="project-card${isPrimary ? ' project-card-primary' : ''}" data-spotlight>
            <div class="project-card-top">
              <div class="project-title-row">
                <div class="project-title-group">
                  <span class="project-num" aria-hidden="true">${num}</span>
                  <h3 class="project-title">${escapeHtml(repo.name)}</h3>
                </div>
                <span class="status-badge ${badgeVariant}">
                  <span class="status-dot" aria-hidden="true"></span>
                  <span>${escapeHtml(repo.status)}</span>
                </span>
              </div>
              <p class="project-summary">${escapeHtml(repo.summary)}</p>
              <p class="project-detail">${escapeHtml(repo.explores)}</p>
            </div>

            <div class="project-card-bottom">
              <ul class="tech-list" aria-label="Technologies used in ${escapeHtml(repo.name)}">
                ${techTags}
              </ul>
              <div class="project-links">
                <a href="projects/${escapeHtml(repo.slug)}/" class="project-link project-card-link-detail" aria-label="Read detailed breakdown of ${escapeHtml(repo.name)}">
                  <span>Read breakdown</span>
                  <span aria-hidden="true">→</span>
                </a>
                <a href="${escapeHtml(repo.repoUrl)}" class="project-link" target="_blank" rel="noopener noreferrer" aria-label="View ${escapeHtml(repo.name)} source code on GitHub">
                  ${ICONS.github}
                  <span>Source on GitHub</span>
                  ${ICONS.arrowUpRight}
                </a>
                ${liveLink}
              </div>
            </div>
          </article>`;
    })
    .join('\n          ');

  return `<section id="projects" class="section reveal" aria-labelledby="projects-heading">
      <div class="container">
        <div class="section-topline section-topline-split">
          <div class="section-topline-left">
            <span class="section-index" aria-hidden="true">03</span>
            <h2 id="projects-heading" class="section-title">${escapeHtml(projects.heading)}</h2>
          </div>
          <p class="section-topline-desc">${escapeHtml(projects.intro)}</p>
        </div>

        <article class="case-study" data-spotlight aria-labelledby="case-study-title">
          <div class="case-study-banner">
            <div class="case-study-head-left">
              <p class="case-study-kicker">Featured Client Case Study</p>
              <h3 id="case-study-title" class="case-study-title">${escapeHtml(c.name)}</h3>
            </div>
            <span class="status-badge status-badge-accent">
              <span class="status-dot" aria-hidden="true"></span>
              <span>${escapeHtml(c.badge)}</span>
            </span>
          </div>

          <p class="case-study-summary">${escapeHtml(c.summary)}</p>

          <div class="stack-flow-wrap" aria-label="Architecture stack">
            <span class="stack-flow-label">Stack</span>
            <ul class="stack-flow">
              ${stackFlow}
            </ul>
          </div>

          <div class="case-study-grid">
            <div class="case-study-block">
              <h4 class="case-study-subhead">Ownership &amp; Architecture</h4>
              <p>${escapeHtml(c.owned)}</p>
            </div>
            <div class="case-study-block case-study-block-lesson">
              <div class="lesson-head">
                <h4 class="case-study-subhead">Bug Caught &amp; Key Lesson</h4>
                <span class="bug-chip" aria-hidden="true">string vs. number</span>
              </div>
              <p>${escapeHtml(c.bugAndLesson)}</p>
            </div>
          </div>

          <div class="case-study-footer">
            <span class="private-note">${ICONS.lock}<span>Private client repository</span></span>
            <div class="project-links">
              <a href="projects/${escapeHtml(c.slug)}/" class="project-link project-card-link-detail" aria-label="Read full ${escapeHtml(c.name)} case study">
                <span>Read full case study</span>
                <span aria-hidden="true">→</span>
              </a>
              ${clientLiveControl}
            </div>
          </div>
        </article>

        <div class="projects-grid">
          ${repoCards}
        </div>

        <div class="section-footer-link">
          <a href="${escapeHtml(site.social.repositoriesUrl)}" class="repo-all-link" target="_blank" rel="noopener noreferrer">
            <span>Explore all public repositories by Kamalesh Pal on GitHub</span>
            ${ICONS.arrowUpRight}
          </a>
        </div>
      </div>
    </section>`;
}

function renderDsa(site, dsa) {
  const statusMap = {
    done: { symbol: '✓', label: 'Covered', cls: 'topic-done' },
    in_progress: { symbol: '→', label: 'In progress', cls: 'topic-active' },
    planned: { symbol: '○', label: 'Planned', cls: 'topic-planned' }
  };

  const doneCount = dsa.topics.filter((t) => t.status === 'done').length;
  const activeCount = dsa.topics.filter((t) => t.status === 'in_progress').length;
  const plannedCount = dsa.topics.length - doneCount - activeCount;
  const totalCount = dsa.topics.length || 1;
  const donePct = ((doneCount / totalCount) * 100).toFixed(1);
  const activePct = ((activeCount / totalCount) * 100).toFixed(1);

  const workflowItems = dsa.workflow
    .map((step, i) => `<li><span class="wf-num" aria-hidden="true">0${i + 1}</span><span>${escapeHtml(step)}</span></li>`)
    .join('\n              ');

  const topicRows = dsa.topics
    .map((topic) => {
      const meta = statusMap[topic.status] || statusMap.planned;
      return `<li class="topic-item ${meta.cls}">
              <span class="topic-indicator" aria-hidden="true">${meta.symbol}</span>
              <span class="topic-name">${escapeHtml(topic.name)}</span>
              <span class="topic-status">${meta.label}</span>
            </li>`;
    })
    .join('\n            ');

  const countBlock =
    typeof dsa.solvedCount === 'number'
      ? `<div class="dsa-stat">
              <span class="dsa-stat-label">Logged Solutions</span>
              <span class="dsa-stat-value">${escapeHtml(String(dsa.solvedCount))}</span>
            </div>`
      : `<div class="dsa-stat">
              <span class="dsa-stat-label">Repository</span>
              <span class="dsa-stat-value">Tracked in <code>${escapeHtml(dsa.repoName)}</code></span>
            </div>`;

  return `<section id="problem-solving" class="section reveal" aria-labelledby="dsa-heading">
      <div class="container">
        <div class="section-topline section-topline-split">
          <div class="section-topline-left">
            <span class="section-index" aria-hidden="true">04</span>
            <h2 id="dsa-heading" class="section-title">${escapeHtml(dsa.heading)}</h2>
          </div>
          <p class="section-topline-desc">Consistent DSA practice in C++ with written approaches and time/space complexity notes.</p>
        </div>

        <div class="dsa-layout">
          <div class="dsa-terminal" data-spotlight>
            <div class="terminal-bar" aria-hidden="true">
              <span class="win-dots"><span class="dot-red"></span><span class="dot-amber"></span><span class="dot-green"></span></span>
              <span class="term-title">dsa-cpp / workflow</span>
            </div>
            <div class="terminal-body">
              <p class="term-cmd" aria-hidden="true"><span class="term-prompt">$</span> g++ -std=c++20 -O2 solution.cpp &amp;&amp; ./a.out</p>
              <p class="dsa-summary">${escapeHtml(dsa.summary)}</p>
              <ol class="dsa-workflow">
                ${workflowItems}
              </ol>
              <div class="dsa-terminal-foot">
                ${countBlock}
                <div class="dsa-actions">
                  <a href="${escapeHtml(dsa.repoUrl)}" class="btn btn-secondary dsa-repo-btn" target="_blank" rel="noopener noreferrer">
                    ${ICONS.github}
                    <span>Open ${escapeHtml(dsa.repoName)} on GitHub</span>
                    ${ICONS.arrowUpRight}
                  </a>
                  <a href="${escapeHtml(site.social.leetcode.url)}" class="btn btn-secondary dsa-repo-btn dsa-leetcode-btn" target="_blank" rel="me noopener noreferrer" aria-label="Kamalesh Pal LeetCode profile">
                    ${ICONS.leetcode}
                    <span>LeetCode Profile</span>
                    ${ICONS.arrowUpRight}
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div class="topics-wrapper">
            <div class="topics-header">
              <div>
                <h3 class="topics-title">Topics Checklist</h3>
                <p class="topics-sub">${doneCount} covered · ${activeCount} in progress · ${plannedCount} planned</p>
              </div>
              <p class="topics-legend" aria-label="Status legend">
                <span><span aria-hidden="true">✓</span> Covered</span>
                <span><span aria-hidden="true">→</span> Active</span>
                <span><span aria-hidden="true">○</span> Planned</span>
              </p>
            </div>
            <div class="topics-meter" aria-hidden="true">
              <span class="meter-done" style="width:${donePct}%"></span>
              <span class="meter-active" style="width:${activePct}%"></span>
            </div>

            <ul class="topics-grid">
              ${topicRows}
            </ul>
          </div>
        </div>
      </div>
    </section>`;
}

function renderWriting(site, config, posts) {
  const maxPosts = config.maxPosts || 5;
  const visiblePosts = Array.isArray(posts) ? posts.slice(0, maxPosts) : [];

  let contentHtml;
  if (visiblePosts.length === 0) {
    contentHtml = `<p class="writing-empty">Read ${escapeHtml(site.person.name)}'s engineering write-ups on <a href="${escapeHtml(site.social.linkedin.url)}" class="writing-inline-link" target="_blank" rel="me noopener noreferrer">LinkedIn <span class="cta-arrow" aria-hidden="true">→</span></a></p>`;
  } else {
    const items = visiblePosts
      .map((post) => {
        const rawUrl = (post.url || '').trim();
        const isPlaceholder = !rawUrl || rawUrl.startsWith('[');
        const todoComment = isPlaceholder
          ? `<!-- TODO: Replace placeholder LinkedIn URL for "${post.title.replace(/--/g, '')}" in content/writing.mjs -->\n            `
          : '';
        const hrefAttr = isPlaceholder
          ? `href="#" data-todo="${escapeHtml(rawUrl || '[PASTE LINKEDIN POST URL]')}"`
          : `href="${escapeHtml(rawUrl)}"`;
        const catSlug = (post.category || '').toLowerCase().includes('linux')
          ? 'cat-emerald'
          : 'cat-cyan';

        return `<li class="writing-item">
            ${todoComment}<a ${hrefAttr} class="writing-card" data-spotlight target="_blank" rel="noopener noreferrer">
              <p class="writing-meta">
                <span class="writing-cat ${catSlug}">${escapeHtml(post.category)}</span>
              </p>
              <h3 class="writing-title">${escapeHtml(post.title)}</h3>
              <p class="writing-summary">${escapeHtml(post.summary)}</p>
              <span class="writing-cta">Read on LinkedIn <span class="cta-arrow" aria-hidden="true">→</span></span>
            </a>
          </li>`;
      })
      .join('\n          ');

    contentHtml = `<ul class="writing-list">
          ${items}
        </ul>`;
  }

  return `<section id="writing" class="section reveal" aria-labelledby="writing-heading">
      <div class="container section-layout">
        <div class="section-header">
          <p class="section-index" aria-hidden="true">05</p>
          <h2 id="writing-heading" class="section-title">${escapeHtml(config.heading)}</h2>
          <p class="section-desc">${escapeHtml(config.intro)}</p>
          <a href="${escapeHtml(site.social.linkedin.url)}" class="writing-profile-link" target="_blank" rel="me noopener noreferrer">
            <span>${escapeHtml(config.profileCta)}</span><span class="sr-only"> (${escapeHtml(site.person.name)})</span>
            <span class="cta-arrow" aria-hidden="true">→</span>
          </a>
        </div>

        <div class="section-body">
          ${contentHtml}
        </div>
      </div>
    </section>`;
}

function renderContact(site) {
  const { contact, person, social, siteUrl } = site;
  const canonicalUrl = `${siteUrl}/`;
  return `<section id="contact" class="section section-contact reveal" aria-labelledby="contact-heading">
      <div class="container">
        <div class="contact-hero">
          <div class="section-topline">
            <span class="section-index" aria-hidden="true">06</span>
            <h2 id="contact-heading" class="section-title">${escapeHtml(contact.heading)}</h2>
          </div>
          <p class="contact-headline">Let's build <span class="editorial-italic">something real.</span></p>
          <p class="contact-intro">${escapeHtml(contact.intro)}</p>
        </div>

        <ul class="contact-grid">
          <li class="contact-card" data-spotlight>
            <span class="contact-label">Email</span>
            <a href="mailto:${escapeHtml(person.email)}" class="contact-link">
              ${ICONS.mail}
              <span>${escapeHtml(person.email)}</span>
            </a>
            <button
              type="button"
              class="copy-btn"
              data-copy-email="${escapeHtml(person.email)}"
              aria-label="Copy email address ${escapeHtml(person.email)}"
            >
              ${ICONS.copy}
              <span class="copy-btn-text">Copy address</span>
            </button>
          </li>

          <li class="contact-card" data-spotlight>
            <span class="contact-label">GitHub</span>
            <a href="${escapeHtml(social.github.url)}" class="contact-link" target="_blank" rel="me noopener noreferrer">
              ${ICONS.github}
              <span>github.com/${escapeHtml(social.github.handle)}</span>
              ${ICONS.arrowUpRight}
            </a>
            <span class="contact-hint">Code, DSA practice &amp; projects</span>
          </li>

          <li class="contact-card" data-spotlight>
            <span class="contact-label">LinkedIn</span>
            <a href="${escapeHtml(social.linkedin.url)}" class="contact-link" target="_blank" rel="me noopener noreferrer">
              ${ICONS.linkedin}
              <span>linkedin.com/${escapeHtml(social.linkedin.handle)}</span>
              ${ICONS.arrowUpRight}
            </a>
            <span class="contact-hint">Engineering notes &amp; updates</span>
          </li>

          <li class="contact-card" data-spotlight>
            <span class="contact-label">LeetCode</span>
            <a href="${escapeHtml(social.leetcode.url)}" class="contact-link" target="_blank" rel="me noopener noreferrer">
              ${ICONS.leetcode}
              <span>leetcode.com/${escapeHtml(social.leetcode.handle)}</span>
              ${ICONS.arrowUpRight}
            </a>
            <span class="contact-hint">C++ DSA practice &amp; submissions</span>
          </li>
        </ul>

        <p class="contact-canonical">
          Official website:
          <a href="${escapeHtml(canonicalUrl)}" class="contact-canonical-link">${escapeHtml(canonicalUrl)}</a>
        </p>

        <p class="sr-only" id="copy-status" role="status" aria-live="polite"></p>
      </div>
    </section>`;
}

function renderFooter(site) {
  const { person, social, siteUrl } = site;
  const canonicalUrl = `${siteUrl}/`;
  const year = new Date().getFullYear();
  return `<footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-identity">
        <p class="footer-copy">&copy; <span id="copyright-year">${year}</span> ${escapeHtml(person.name)} · Kamalesh Pal Dev</p>
        <a href="${escapeHtml(canonicalUrl)}" class="footer-url">${escapeHtml(siteUrl.replace(/^https?:\/\//, ''))}</a>
      </div>

      <div class="footer-links">
        <a href="${escapeHtml(social.github.url)}" target="_blank" rel="me noopener noreferrer">GitHub</a>
        <a href="${escapeHtml(social.linkedin.url)}" target="_blank" rel="me noopener noreferrer">LinkedIn</a>
        <a href="${escapeHtml(social.leetcode.url)}" target="_blank" rel="me noopener noreferrer">LeetCode</a>
        <a href="#top" class="back-to-top">Back to top <span aria-hidden="true">↑</span></a>
      </div>
    </div>
  </footer>`;
}

function buildJsonLd(site, projects, lastMod) {
  const { siteUrl, person, social } = site;
  const canonicalUrl = `${siteUrl}/`;

  const allProjects = [
    {
      name: projects.clientCaseStudy.name,
      url: `${canonicalUrl}projects/${projects.clientCaseStudy.slug}/`,
      description: projects.clientCaseStudy.summary
    },
    ...projects.repositories.map((repo) => ({
      name: repo.name,
      url: `${canonicalUrl}projects/${repo.slug}/`,
      description: repo.summary
    }))
  ];

  const projectItems = allProjects.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    url: item.url,
    description: item.description
  }));

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${canonicalUrl}#website`,
        url: canonicalUrl,
        name: person.name,
        alternateName: person.handle,
        description: site.seo.description,
        inLanguage: 'en',
        publisher: {
          '@id': `${canonicalUrl}#person`
        }
      },
      {
        '@type': ['ProfilePage', 'WebPage'],
        '@id': `${canonicalUrl}#profilepage`,
        url: canonicalUrl,
        name: site.seo.title,
        description: site.seo.description,
        inLanguage: 'en',
        dateModified: lastMod,
        isPartOf: {
          '@id': `${canonicalUrl}#website`
        },
        mainEntity: {
          '@id': `${canonicalUrl}#person`
        }
      },
      {
        '@type': 'Person',
        '@id': `${canonicalUrl}#person`,
        name: person.name,
        alternateName: person.alternateNames,
        url: canonicalUrl,
        mainEntityOfPage: {
          '@id': `${canonicalUrl}#profilepage`
        },
        image: {
          '@type': 'ImageObject',
          '@id': `${canonicalUrl}#portrait`,
          url: `${canonicalUrl}${person.photoPng}`,
          width: 400,
          height: 400,
          caption: person.photoAlt
        },
        email: `mailto:${person.email}`,
        jobTitle: person.jobTitle,
        description:
          'B.Tech Computer Science Engineering undergraduate at Chandigarh Group of Colleges, Punjab, India, practicing Data Structures and Algorithms in C++ and building Python, Linux, and full-stack software projects.',
        affiliation: {
          '@type': 'EducationalOrganization',
          name: person.college,
          address: {
            '@type': 'PostalAddress',
            addressRegion: 'Punjab',
            addressCountry: 'IN'
          }
        },
        knowsAbout: person.knowsAbout,
        sameAs: [social.github.url, social.linkedin.url, social.leetcode.url]
      },
      {
        '@type': 'ItemList',
        '@id': `${canonicalUrl}#projects`,
        name: `Featured Software Projects by ${person.name}`,
        itemListElement: projectItems
      }
    ]
  };

  return JSON.stringify(schema, null, 2)
    .split('\n')
    .map((line) => '    ' + line)
    .join('\n');
}

function buildProjectJsonLd(site, entry, canonicalUrl, lastMod) {
  const rootUrl = `${site.siteUrl}/`;
  const isPublicRepo = Boolean(entry.repoUrl);
  const workNode = isPublicRepo
    ? {
        '@type': 'SoftwareSourceCode',
        '@id': `${canonicalUrl}#project`,
        name: entry.name,
        description: entry.page.seoDescription,
        url: canonicalUrl,
        codeRepository: entry.repoUrl,
        programmingLanguage: entry.programmingLanguage || entry.technologies[0],
        keywords: entry.technologies.join(', '),
        author: { '@id': `${rootUrl}#person` }
      }
    : {
        '@type': 'CreativeWork',
        '@id': `${canonicalUrl}#project`,
        name: `${entry.name} (Client Case Study)`,
        description: entry.page.seoDescription,
        url: canonicalUrl,
        keywords: entry.technologies.join(', '),
        author: { '@id': `${rootUrl}#person` }
      };

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: entry.page.seoTitle,
        description: entry.page.seoDescription,
        inLanguage: 'en',
        dateModified: lastMod,
        isPartOf: { '@id': `${rootUrl}#website` },
        breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` },
        mainEntity: { '@id': `${canonicalUrl}#project` },
        about: { '@id': `${rootUrl}#person` }
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: site.person.name,
            item: rootUrl
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Projects',
            item: `${rootUrl}#projects`
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: entry.name,
            item: canonicalUrl
          }
        ]
      },
      workNode
    ]
  };

  return JSON.stringify(schema, null, 2)
    .split('\n')
    .map((line) => '    ' + line)
    .join('\n');
}

function renderProjectPage(site, entry, allEntries, template, lastMod) {
  const canonicalUrl = `${site.siteUrl}/projects/${entry.slug}/`;
  const techList = entry.technologies
    .map((t) => `<li class="tech-tag">${escapeHtml(t)}</li>`)
    .join('\n          ');

  const challengesList = entry.page.challenges
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('\n            ');

  const lessonsList = entry.page.lessons
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('\n            ');

  const actionButtons = [];
  if (entry.repoUrl) {
    actionButtons.push(
      `<a href="${escapeHtml(entry.repoUrl)}" class="btn btn-primary" target="_blank" rel="noopener noreferrer">${ICONS.github}<span>View ${escapeHtml(entry.name)} on GitHub</span>${ICONS.arrowUpRight}</a>`
    );
  } else {
    actionButtons.push(
      `<span class="private-note">${ICONS.lock}<span>Private client repository</span></span>`
    );
  }

  if (entry.liveUrl) {
    actionButtons.push(
      `<a href="${escapeHtml(entry.liveUrl)}" class="btn btn-secondary" target="_blank" rel="noopener noreferrer"><span>Open Live Demo</span>${ICONS.arrowUpRight}</a>`
    );
  }

  if (entry.slug === 'dsa-cpp') {
    actionButtons.push(
      `<a href="${escapeHtml(site.social.leetcode.url)}" class="btn btn-secondary" target="_blank" rel="me noopener noreferrer">${ICONS.leetcode}<span>View LeetCode Profile</span>${ICONS.arrowUpRight}</a>`
    );
  }

  actionButtons.push(
    `<a href="../../#projects" class="btn btn-secondary">All Projects</a>`
  );

  const related = allEntries
    .filter((other) => other.slug !== entry.slug)
    .map(
      (other) => `<a href="../${escapeHtml(other.slug)}/" class="related-card">
            <span class="related-card-title">${escapeHtml(other.name)}</span>
            <span class="related-card-desc">${escapeHtml(other.summary)}</span>
          </a>`
    )
    .join('\n          ');

  const statusText = entry.badge || entry.status;
  const statusCls = entry.badge ? 'status-badge-accent' : getStatusVariant(entry.status);

  const body = `<div class="container">
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <a href="../../">${escapeHtml(site.person.name)}</a>
        <span class="crumb-sep" aria-hidden="true">/</span>
        <a href="../../#projects">Projects</a>
        <span class="crumb-sep" aria-hidden="true">/</span>
        <span aria-current="page">${escapeHtml(entry.name)}</span>
      </nav>

      <header class="project-hero">
        <div class="project-hero-top">
          <span class="status-badge ${statusCls}">
            <span class="status-dot" aria-hidden="true"></span>
            <span>${escapeHtml(statusText)}</span>
          </span>
        </div>
        <h1 class="project-page-title">${escapeHtml(entry.name)}</h1>
        <p class="project-page-lead">${escapeHtml(entry.summary)}</p>

        <ul class="tech-list" aria-label="Technologies used in ${escapeHtml(entry.name)}">
          ${techList}
        </ul>

        <div class="project-page-actions">
          ${actionButtons.join('\n          ')}
        </div>
      </header>

      <div class="project-sections">
        <section class="project-section-card" aria-labelledby="motivation-heading">
          <h2 id="motivation-heading">Problem &amp; Motivation</h2>
          <p>${escapeHtml(entry.page.motivation)}</p>
        </section>

        <section class="project-section-card" aria-labelledby="role-heading">
          <h2 id="role-heading">My Role</h2>
          <p>${escapeHtml(entry.page.role)}</p>
        </section>

        <section class="project-section-card project-section-wide" aria-labelledby="architecture-heading">
          <h2 id="architecture-heading">How It Works</h2>
          <p>${escapeHtml(entry.page.howItWorks)}</p>
        </section>

        <section class="project-section-card" aria-labelledby="challenges-heading">
          <h2 id="challenges-heading">Challenges</h2>
          <ul class="project-bullet-list">
            ${challengesList}
          </ul>
        </section>

        <section class="project-section-card" aria-labelledby="lessons-heading">
          <h2 id="lessons-heading">Lessons Learned</h2>
          <ul class="project-bullet-list">
            ${lessonsList}
          </ul>
        </section>
      </div>

      <section class="related-projects" aria-labelledby="related-heading">
        <h2 id="related-heading">More Projects by ${escapeHtml(site.person.name)}</h2>
        <div class="related-grid">
          ${related}
        </div>
      </section>
    </div>`;

  const replacements = {
    '{{SEO_TITLE}}': escapeHtml(entry.page.seoTitle),
    '{{SEO_DESCRIPTION}}': escapeHtml(entry.page.seoDescription),
    '{{PERSON_NAME}}': escapeHtml(site.person.name),
    '{{HANDLE}}': escapeHtml(site.person.handle),
    '{{THEME_COLOR}}': escapeHtml(site.themeColor),
    '{{LOCALE}}': escapeHtml(site.locale),
    '{{CANONICAL_URL}}': escapeHtml(canonicalUrl),
    '{{OG_IMAGE}}': escapeHtml(site.seo.ogImage),
    '{{OG_IMAGE_ALT}}': escapeHtml(site.seo.ogImageAlt),
    '{{JSON_LD}}': buildProjectJsonLd(site, entry, canonicalUrl, lastMod),
    '{{PROJECT_BODY}}': body,
    '{{FOOTER_SECTION}}': renderFooter(site)
  };

  let out = template;
  for (const [token, value] of Object.entries(replacements)) {
    out = out.split(token).join(value);
  }
  return out;
}

function renderLlmsTxt(site, projects) {
  const { person, social, siteUrl, hero } = site;
  const canonicalUrl = `${siteUrl}/`;
  const c = projects.clientCaseStudy;
  const repoLines = projects.repositories
    .map(
      (r) =>
        `- [${r.name}](${canonicalUrl}projects/${r.slug}/): ${r.summary} (${r.status}) — [GitHub](${r.repoUrl})${r.liveUrl ? ` · [Live Demo](${r.liveUrl})` : ''}`
    )
    .join('\n');

  return `# ${person.name} (${person.handle})

> ${hero.atAGlance}

## Identity Note
- Official name: ${person.name} (GitHub handle: ${person.handle}; also found as Kamalesh Pal Dev; occasionally searched with the spelling "Kamlesh Pal").
- Role: ${person.jobTitle} (${person.stage}, ${person.degree}) at ${person.college}, ${person.location}.

## Official Profiles
- [Official Website](${canonicalUrl}): Portfolio of Kamalesh Pal (kamaleshpaldev / Kamalesh Pal Dev), B.Tech Computer Science Engineering student at Chandigarh Group of Colleges, Punjab, India.
- [GitHub (${person.handle})](${social.github.url}): Public C++ DSA solutions, Python prototypes, Linux notes, and web projects.
- [LinkedIn](${social.linkedin.url}): Professional profile and engineering write-ups.
- [LeetCode (${person.handle})](${social.leetcode.url}): C++ Data Structures and Algorithms problem-solving profile.
- [Email](mailto:${person.email}): Public contact email (${person.email}).

## Project Breakdowns
- [${c.name} Case Study](${canonicalUrl}projects/${c.slug}/): Client project (live, private repository) built with AI-assisted development using Next.js, Cloudflare R2/Workers, Supabase Auth, and Razorpay. Owned architecture decisions and debugging, including catching a signed-URL expiry bug (expiry passed as a string instead of a number).
${repoLines}

## Homepage Sections
- [About & Quick Answers](${canonicalUrl}#about): Background, education at Chandigarh Group of Colleges, and concise Q&A.
- [Currently Exploring](${canonicalUrl}#exploring): Active tools (C++, Git, Linux, Python), learning areas, and topics being explored.
- [Selected Work](${canonicalUrl}#projects): Client case study and selected public GitHub repositories.
- [Problem Solving](${canonicalUrl}#problem-solving): C++ DSA workflow, topics checklist, and LeetCode profile.
- [Writing](${canonicalUrl}#writing): Engineering write-ups published on LinkedIn.
- [Contact](${canonicalUrl}#contact): Direct email, GitHub, LinkedIn, and LeetCode links.
`;
}

function render404(site) {
  const canonicalUrl = `${site.siteUrl}/`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Page Not Found | ${escapeHtml(site.person.name)} (${escapeHtml(site.person.handle)})</title>
  <meta name="description" content="The requested page could not be found on ${escapeHtml(site.person.name)}'s website.">
  <meta name="theme-color" content="${escapeHtml(site.themeColor)}">
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png">
  <link rel="stylesheet" href="/css/style.css">
</head>
<body>
  <main class="not-found">
    <div class="container not-found-inner">
      <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span><span>404 · Page not found</span></p>
      <h1 class="not-found-title">This page does not exist.</h1>
      <p class="not-found-desc">The URL you opened is not available on ${escapeHtml(site.person.name)}'s official website (<a href="${escapeHtml(canonicalUrl)}" class="writing-inline-link">${escapeHtml(canonicalUrl)}</a>).</p>
      <div class="hero-actions">
        <a href="${escapeHtml(canonicalUrl)}" class="btn btn-primary">Return to Homepage</a>
        <a href="${escapeHtml(canonicalUrl)}#projects" class="btn btn-secondary">View Projects</a>
        <a href="${escapeHtml(canonicalUrl)}#writing" class="btn btn-secondary">Writing</a>
        <a href="${escapeHtml(canonicalUrl)}#contact" class="btn btn-secondary">Contact</a>
      </div>
    </div>
  </main>
</body>
</html>
`;
}

function build() {
  const site = readJson('content/site.json');
  const projects = readJson('content/projects.json');
  const dsa = readJson('content/dsa.json');
  const template = fs.readFileSync(path.join(ROOT, 'src/template.html'), 'utf8');
  const projectTemplate = fs.readFileSync(path.join(ROOT, 'src/project-template.html'), 'utf8');

  const homeLastMod = getRealLastMod([
    'content/site.json',
    'content/projects.json',
    'content/dsa.json',
    'content/writing.mjs',
    'src/template.html'
  ]);
  const projectsLastMod = getRealLastMod(['content/projects.json', 'src/project-template.html']);

  const replacements = {
    '{{SEO_TITLE}}': escapeHtml(site.seo.title),
    '{{SEO_DESCRIPTION}}': escapeHtml(site.seo.description),
    '{{PERSON_NAME}}': escapeHtml(site.person.name),
    '{{FIRST_NAME}}': escapeHtml(site.person.firstName),
    '{{LAST_NAME}}': escapeHtml(site.person.lastName),
    '{{HANDLE}}': escapeHtml(site.person.handle),
    '{{THEME_COLOR}}': escapeHtml(site.themeColor),
    '{{SITE_URL}}': escapeHtml(site.siteUrl),
    '{{LOCALE}}': escapeHtml(site.locale),
    '{{OG_TITLE}}': escapeHtml(site.seo.ogTitle),
    '{{OG_DESCRIPTION}}': escapeHtml(site.seo.ogDescription),
    '{{OG_IMAGE}}': escapeHtml(site.seo.ogImage),
    '{{OG_IMAGE_ALT}}': escapeHtml(site.seo.ogImageAlt),
    '{{JSON_LD}}': buildJsonLd(site, projects, homeLastMod),
    '{{HERO_SECTION}}': renderHero(site),
    '{{ABOUT_SECTION}}': renderAbout(site),
    '{{EXPLORING_SECTION}}': renderExploring(site),
    '{{PROJECTS_SECTION}}': renderProjects(site, projects),
    '{{DSA_SECTION}}': renderDsa(site, dsa),
    '{{WRITING_SECTION}}': renderWriting(site, writingConfig, writingPosts),
    '{{CONTACT_SECTION}}': renderContact(site),
    '{{FOOTER_SECTION}}': renderFooter(site)
  };

  let html = template;
  for (const [token, value] of Object.entries(replacements)) {
    html = html.split(token).join(value);
  }

  // Render dedicated static project pages
  const allProjectEntries = [projects.clientCaseStudy, ...projects.repositories];
  const projectUrls = [];
  for (const entry of allProjectEntries) {
    const outDir = path.join(ROOT, 'projects', entry.slug);
    fs.mkdirSync(outDir, { recursive: true });
    const pageHtml = renderProjectPage(site, entry, allProjectEntries, projectTemplate, projectsLastMod);
    fs.writeFileSync(path.join(outDir, 'index.html'), pageHtml, 'utf8');
    projectUrls.push(`${site.siteUrl}/projects/${entry.slug}/`);
  }

  // Clean sitemap.xml: real HTTPS URLs & genuine lastmod dates only (no priority/changefreq noise)
  const sitemapEntries = [
    { loc: `${site.siteUrl}/`, lastmod: homeLastMod },
    ...projectUrls.map((loc) => ({ loc, lastmod: projectsLastMod }))
  ]
    .map(
      (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
  </url>`
    )
    .join('\n');

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries}
</urlset>
`;

  const robots = `# Traditional search indexing crawlers
User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

# AI search and citation retrieval crawlers
User-agent: OAI-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Claude-SearchBot
Allow: /

# AI model training crawlers (currently allowed; change to Disallow: / if you ever want to opt out of training while keeping search indexing)
User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

# Default rule for all other crawlers (do not block CSS/JS assets)
User-agent: *
Allow: /

Sitemap: ${site.siteUrl}/sitemap.xml
`;

  fs.writeFileSync(path.join(ROOT, 'index.html'), html, 'utf8');
  fs.writeFileSync(path.join(ROOT, '404.html'), render404(site), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemap, 'utf8');
  fs.writeFileSync(path.join(ROOT, 'robots.txt'), robots, 'utf8');
  fs.writeFileSync(path.join(ROOT, 'llms.txt'), renderLlmsTxt(site, projects), 'utf8');

  console.log(
    `Built index.html, ${allProjectEntries.length} project pages, 404.html, sitemap.xml, robots.txt, llms.txt`
  );
}

build();
