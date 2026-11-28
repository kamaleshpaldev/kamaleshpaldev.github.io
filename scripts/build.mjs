#!/usr/bin/env node
/**
 * Zero-dependency static site builder for Kamalesh Pal's portfolio.
 * Reads structured JSON files from content/ and renders:
 *   - index.html
 *   - 404.html
 *   - sitemap.xml
 *   - robots.txt
 *
 * Run with: npm run build  (or: node scripts/build.mjs)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

const ICONS = {
  github: `<svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"/></svg>`,
  linkedin: `<svg class="icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z"/></svg>`,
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
    .join('\n          ');

  return `<section class="hero" aria-labelledby="hero-title">
      <div class="container hero-grid">
        <div class="hero-copy hero-enter">
          <p class="eyebrow">${escapeHtml(hero.eyebrow)}</p>
          <h1 id="hero-title" class="hero-title">${escapeHtml(hero.headline)}</h1>
          <p class="hero-identity">${escapeHtml(hero.identityLine)}</p>
          <p class="hero-intro">${escapeHtml(hero.intro)}</p>

          <div class="hero-actions">
            <a href="#projects" class="btn btn-primary">
              <span>View Projects</span>
              ${ICONS.arrowDown}
            </a>
            <a href="#contact" class="btn btn-secondary">Contact</a>
          </div>

          <div class="hero-links" aria-label="External profiles">
            <a href="${escapeHtml(social.github.url)}" class="text-link" target="_blank" rel="noopener noreferrer">
              ${ICONS.github}
              <span>GitHub</span>
              ${ICONS.arrowUpRight}
            </a>
            <a href="${escapeHtml(social.linkedin.url)}" class="text-link" target="_blank" rel="noopener noreferrer">
              ${ICONS.linkedin}
              <span>LinkedIn</span>
              ${ICONS.arrowUpRight}
            </a>
            <a href="mailto:${escapeHtml(person.email)}" class="text-link">
              ${ICONS.mail}
              <span>${escapeHtml(person.email)}</span>
            </a>
          </div>
        </div>

        <div class="hero-aside hero-enter hero-enter-delay">
          <figure class="portrait-frame">
            <div class="portrait-ring">
              <picture>
                <source srcset="${escapeHtml(person.photoWebp)}" type="image/webp">
                <img
                  src="${escapeHtml(person.photoPng)}"
                  alt="${escapeHtml(person.photoAlt)}"
                  width="200"
                  height="200"
                  class="portrait-img"
                  decoding="async"
                  fetchpriority="high"
                >
              </picture>
            </div>
            <figcaption class="portrait-caption">
              <span class="portrait-location">${escapeHtml(person.location)}</span>
              <ul class="hero-tags" aria-label="Primary areas of interest">
                ${metaTags}
              </ul>
            </figcaption>
          </figure>
        </div>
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
      (f) => `<div class="fact-item">
            <dt class="fact-label">${escapeHtml(f.label)}</dt>
            <dd class="fact-value">${escapeHtml(f.value)}</dd>
          </div>`
    )
    .join('\n          ');

  return `<section id="about" class="section reveal" aria-labelledby="about-heading">
      <div class="container section-layout">
        <div class="section-header">
          <p class="section-index" aria-hidden="true">01</p>
          <h2 id="about-heading" class="section-title">${escapeHtml(about.heading)}</h2>
        </div>

        <div class="section-body">
          <div class="prose">
            ${paragraphs}
          </div>

          <dl class="facts-grid">
            ${facts}
          </dl>
        </div>
      </div>
    </section>`;
}

function renderExploring(site) {
  const { exploring } = site;
  const columns = exploring.groups
    .map((group) => {
      const items = group.items
        .map((item) => `<li>${escapeHtml(item)}</li>`)
        .join('\n              ');
      return `<div class="exploring-column">
            <h3 class="exploring-heading">${escapeHtml(group.title)}</h3>
            <ul class="exploring-list">
              ${items}
            </ul>
          </div>`;
    })
    .join('\n          ');

  return `<section id="exploring" class="section reveal" aria-labelledby="exploring-heading">
      <div class="container section-layout">
        <div class="section-header">
          <p class="section-index" aria-hidden="true">02</p>
          <h2 id="exploring-heading" class="section-title">${escapeHtml(exploring.heading)}</h2>
          <p class="section-desc">${escapeHtml(exploring.intro)}</p>
        </div>

        <div class="section-body">
          <div class="exploring-grid">
            ${columns}
          </div>
        </div>
      </div>
    </section>`;
}

function renderProjects(site, projects) {
  const c = projects.clientCaseStudy;
  const clientTech = c.technologies
    .map((t) => `<li class="tech-tag">${escapeHtml(t)}</li>`)
    .join('\n              ');

  const clientLiveControl = c.liveUrl
    ? `<a href="${escapeHtml(c.liveUrl)}" class="project-link" target="_blank" rel="noopener noreferrer">
                <span>Visit Live Site</span>
                ${ICONS.arrowUpRight}
              </a>`
    : `<span class="placeholder-pill" title="Add live URL in content/projects.json once approved by client">
                ${escapeHtml(c.liveUrlPlaceholderLabel)}
              </span>`;

  const repoCards = projects.repositories
    .map((repo) => {
      const techTags = repo.technologies
        .map((t) => `<li class="tech-tag">${escapeHtml(t)}</li>`)
        .join('\n                ');

      const liveLink = repo.liveUrl
        ? `<a href="${escapeHtml(repo.liveUrl)}" class="project-link" target="_blank" rel="noopener noreferrer" aria-label="Open live demo for ${escapeHtml(repo.name)}">
                  <span>Live Demo</span>
                  ${ICONS.arrowUpRight}
                </a>`
        : '';

      return `<article class="project-card">
            <div class="project-card-top">
              <div class="project-title-row">
                <h3 class="project-title">${escapeHtml(repo.name)}</h3>
                <span class="status-badge">${escapeHtml(repo.status)}</span>
              </div>
              <p class="project-summary">${escapeHtml(repo.summary)}</p>
              <p class="project-detail">${escapeHtml(repo.explores)}</p>
            </div>

            <div class="project-card-bottom">
              <ul class="tech-list" aria-label="Technologies used in ${escapeHtml(repo.name)}">
                ${techTags}
              </ul>
              <div class="project-links">
                <a href="${escapeHtml(repo.repoUrl)}" class="project-link" target="_blank" rel="noopener noreferrer" aria-label="View ${escapeHtml(repo.name)} source code on GitHub">
                  ${ICONS.github}
                  <span>Source</span>
                  ${ICONS.arrowUpRight}
                </a>
                ${liveLink}
              </div>
            </div>
          </article>`;
    })
    .join('\n          ');

  return `<section id="projects" class="section reveal" aria-labelledby="projects-heading">
      <div class="container section-layout">
        <div class="section-header">
          <p class="section-index" aria-hidden="true">03</p>
          <h2 id="projects-heading" class="section-title">${escapeHtml(projects.heading)}</h2>
          <p class="section-desc">${escapeHtml(projects.intro)}</p>
        </div>

        <div class="section-body">
          <article class="case-study" aria-labelledby="case-study-title">
            <div class="case-study-header">
              <div>
                <p class="case-study-kicker">Client Case Study</p>
                <h3 id="case-study-title" class="case-study-title">${escapeHtml(c.name)}</h3>
              </div>
              <span class="status-badge status-badge-accent">${escapeHtml(c.badge)}</span>
            </div>

            <p class="case-study-summary">${escapeHtml(c.summary)}</p>

            <div class="case-study-grid">
              <div class="case-study-block">
                <h4 class="case-study-subhead">Ownership &amp; Architecture</h4>
                <p>${escapeHtml(c.owned)}</p>
              </div>
              <div class="case-study-block">
                <h4 class="case-study-subhead">Bug Caught &amp; Key Lesson</h4>
                <p>${escapeHtml(c.bugAndLesson)}</p>
              </div>
            </div>

            <div class="case-study-footer">
              <ul class="tech-list" aria-label="Technologies used in ${escapeHtml(c.name)}">
                ${clientTech}
              </ul>
              <div class="case-study-meta">
                <span class="private-note">${ICONS.lock}<span>Private client repository</span></span>
                ${clientLiveControl}
              </div>
            </div>
          </article>

          <div class="projects-grid">
            ${repoCards}
          </div>

          <div class="section-footer-link">
            <a href="${escapeHtml(site.social.repositoriesUrl)}" class="text-link text-link-strong" target="_blank" rel="noopener noreferrer">
              <span>View all repositories on GitHub</span>
              ${ICONS.arrowUpRight}
            </a>
          </div>
        </div>
      </div>
    </section>`;
}

function renderDsa(dsa) {
  const statusMap = {
    done: { symbol: '✓', label: 'Covered', cls: 'topic-done' },
    in_progress: { symbol: '→', label: 'In progress', cls: 'topic-active' },
    planned: { symbol: '○', label: 'Planned', cls: 'topic-planned' }
  };

  const workflowItems = dsa.workflow
    .map((step) => `<li>${escapeHtml(step)}</li>`)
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
              <span class="dsa-stat-label">Progress Log</span>
              <span class="dsa-stat-value">Tracked in <code>${escapeHtml(dsa.repoName)}</code></span>
            </div>`;

  return `<section id="problem-solving" class="section reveal" aria-labelledby="dsa-heading">
      <div class="container section-layout">
        <div class="section-header">
          <p class="section-index" aria-hidden="true">04</p>
          <h2 id="dsa-heading" class="section-title">${escapeHtml(dsa.heading)}</h2>
          <p class="section-desc">Consistent DSA practice in C++ with written approaches and complexity analysis.</p>
        </div>

        <div class="section-body">
          <div class="dsa-overview">
            <div class="dsa-copy">
              <p>${escapeHtml(dsa.summary)}</p>
              <ul class="dsa-workflow">
                ${workflowItems}
              </ul>
            </div>

            <div class="dsa-panel">
              ${countBlock}
              <a href="${escapeHtml(dsa.repoUrl)}" class="btn btn-secondary dsa-repo-btn" target="_blank" rel="noopener noreferrer">
                ${ICONS.github}
                <span>Open ${escapeHtml(dsa.repoName)}</span>
                ${ICONS.arrowUpRight}
              </a>
            </div>
          </div>

          <div class="topics-wrapper">
            <div class="topics-header">
              <h3 class="topics-title">Topics Checklist</h3>
              <p class="topics-legend" aria-label="Status legend">
                <span><span aria-hidden="true">✓</span> Covered</span>
                <span><span aria-hidden="true">→</span> In progress</span>
                <span><span aria-hidden="true">○</span> Planned</span>
              </p>
            </div>

            <ul class="topics-grid">
              ${topicRows}
            </ul>
          </div>
        </div>
      </div>
    </section>`;
}

function renderNotes(notes) {
  let contentHtml;

  if (Array.isArray(notes.articles) && notes.articles.length > 0) {
    const items = notes.articles
      .map((article) => {
        const tags = (article.tags || [])
          .map((t) => `<li class="tech-tag">${escapeHtml(t)}</li>`)
          .join('');
        const linkOpen = article.url
          ? `<a href="${escapeHtml(article.url)}" class="note-link" target="_blank" rel="noopener noreferrer">`
          : `<div class="note-link">`;
        const linkClose = article.url ? `</a>` : `</div>`;
        return `<li class="note-item">
              ${linkOpen}
                <div class="note-meta">
                  <time datetime="${escapeHtml(article.date || '')}">${escapeHtml(article.dateDisplay || article.date || '')}</time>
                  ${article.readTime ? `<span>· ${escapeHtml(article.readTime)}</span>` : ''}
                </div>
                <h3 class="note-title">${escapeHtml(article.title)}</h3>
                <p class="note-summary">${escapeHtml(article.summary)}</p>
                ${tags ? `<ul class="tech-list">${tags}</ul>` : ''}
              ${linkClose}
            </li>`;
      })
      .join('\n            ');
    contentHtml = `<ul class="notes-list">${items}</ul>`;
  } else {
    const planned = notes.emptyState.plannedTopics
      .map((topic) => `<li>${escapeHtml(topic)}</li>`)
      .join('\n              ');

    contentHtml = `<div class="notes-empty">
            <div class="notes-empty-header">
              <h3 class="notes-empty-title">${escapeHtml(notes.emptyState.title)}</h3>
              <span class="status-badge">In Preparation</span>
            </div>
            <p class="notes-empty-desc">${escapeHtml(notes.emptyState.description)}</p>
            <ul class="notes-planned-list">
              ${planned}
            </ul>
          </div>`;
  }

  return `<section id="notes" class="section reveal" aria-labelledby="notes-heading">
      <div class="container section-layout">
        <div class="section-header">
          <p class="section-index" aria-hidden="true">05</p>
          <h2 id="notes-heading" class="section-title">${escapeHtml(notes.heading)}</h2>
          <p class="section-desc">${escapeHtml(notes.intro)}</p>
        </div>

        <div class="section-body">
          ${contentHtml}
        </div>
      </div>
    </section>`;
}

function renderContact(site) {
  const { contact, person, social } = site;
  return `<section id="contact" class="section reveal" aria-labelledby="contact-heading">
      <div class="container section-layout">
        <div class="section-header">
          <p class="section-index" aria-hidden="true">06</p>
          <h2 id="contact-heading" class="section-title">${escapeHtml(contact.heading)}</h2>
        </div>

        <div class="section-body">
          <p class="contact-intro">${escapeHtml(contact.intro)}</p>

          <ul class="contact-list">
            <li class="contact-row">
              <span class="contact-label">Email</span>
              <div class="contact-value-group">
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
                  <span class="copy-btn-text">Copy</span>
                </button>
              </div>
            </li>

            <li class="contact-row">
              <span class="contact-label">GitHub</span>
              <a href="${escapeHtml(social.github.url)}" class="contact-link" target="_blank" rel="noopener noreferrer">
                ${ICONS.github}
                <span>github.com/${escapeHtml(social.github.handle)}</span>
                ${ICONS.arrowUpRight}
              </a>
            </li>

            <li class="contact-row">
              <span class="contact-label">LinkedIn</span>
              <a href="${escapeHtml(social.linkedin.url)}" class="contact-link" target="_blank" rel="noopener noreferrer">
                ${ICONS.linkedin}
                <span>linkedin.com/${escapeHtml(social.linkedin.handle)}</span>
                ${ICONS.arrowUpRight}
              </a>
            </li>
          </ul>
          <p class="sr-only" id="copy-status" role="status" aria-live="polite"></p>
        </div>
      </div>
    </section>`;
}

function renderFooter(site) {
  const { person, social } = site;
  const year = new Date().getFullYear();
  return `<footer class="site-footer">
    <div class="container footer-inner">
      <p class="footer-copy">&copy; <span id="copyright-year">${year}</span> ${escapeHtml(person.name)}</p>

      <div class="footer-links">
        <a href="${escapeHtml(social.github.url)}" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="${escapeHtml(social.linkedin.url)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a href="#top" class="back-to-top">Back to top <span aria-hidden="true">↑</span></a>
      </div>
    </div>
  </footer>`;
}

function buildJsonLd(site) {
  const { siteUrl, person, social } = site;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${siteUrl}/#person`,
        name: person.name,
        url: `${siteUrl}/`,
        image: `${siteUrl}/${person.photoPng}`,
        email: `mailto:${person.email}`,
        jobTitle: 'Computer Science Engineering Student',
        description:
          'First-year B.Tech Computer Science Engineering student at Chandigarh Group of Colleges practicing Data Structures and Algorithms in C++ and building software development projects.',
        affiliation: {
          '@type': 'CollegeOrUniversity',
          name: person.college,
          address: {
            '@type': 'PostalAddress',
            addressRegion: 'Punjab',
            addressCountry: 'IN'
          }
        },
        sameAs: [social.github.url, social.linkedin.url],
        knowsAbout: person.knowsAbout
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: `${siteUrl}/`,
        name: person.name,
        description: site.seo.description,
        publisher: {
          '@id': `${siteUrl}/#person`
        }
      }
    ]
  };
  return JSON.stringify(schema, null, 2)
    .split('\n')
    .map((line) => '    ' + line)
    .join('\n');
}

function render404(site) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Page Not Found | ${escapeHtml(site.person.name)}</title>
  <meta name="robots" content="noindex">
  <meta name="theme-color" content="${escapeHtml(site.themeColor)}">
  <link rel="icon" type="image/svg+xml" href="assets/favicon.svg">
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <main class="not-found">
    <div class="container not-found-inner">
      <p class="eyebrow">404</p>
      <h1 class="not-found-title">Page not found</h1>
      <p class="not-found-desc">The page you requested does not exist on ${escapeHtml(site.person.name)}'s website.</p>
      <a href="/" class="btn btn-primary">Return to homepage</a>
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
  const notes = readJson('content/notes.json');
  const template = fs.readFileSync(path.join(ROOT, 'src/template.html'), 'utf8');

  const replacements = {
    '{{SEO_TITLE}}': escapeHtml(site.seo.title),
    '{{SEO_DESCRIPTION}}': escapeHtml(site.seo.description),
    '{{PERSON_NAME}}': escapeHtml(site.person.name),
    '{{THEME_COLOR}}': escapeHtml(site.themeColor),
    '{{SITE_URL}}': escapeHtml(site.siteUrl),
    '{{LOCALE}}': escapeHtml(site.locale),
    '{{OG_TITLE}}': escapeHtml(site.seo.ogTitle),
    '{{OG_DESCRIPTION}}': escapeHtml(site.seo.ogDescription),
    '{{OG_IMAGE}}': escapeHtml(site.seo.ogImage),
    '{{OG_IMAGE_ALT}}': escapeHtml(site.seo.ogImageAlt),
    '{{JSON_LD}}': buildJsonLd(site),
    '{{HERO_SECTION}}': renderHero(site),
    '{{ABOUT_SECTION}}': renderAbout(site),
    '{{EXPLORING_SECTION}}': renderExploring(site),
    '{{PROJECTS_SECTION}}': renderProjects(site, projects),
    '{{DSA_SECTION}}': renderDsa(dsa),
    '{{NOTES_SECTION}}': renderNotes(notes),
    '{{CONTACT_SECTION}}': renderContact(site),
    '{{FOOTER_SECTION}}': renderFooter(site)
  };

  let html = template;
  for (const [token, value] of Object.entries(replacements)) {
    html = html.split(token).join(value);
  }

  const today = new Date().toISOString().slice(0, 10);
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${site.siteUrl}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;

  const robots = `User-agent: *
Allow: /

Sitemap: ${site.siteUrl}/sitemap.xml
`;

  fs.writeFileSync(path.join(ROOT, 'index.html'), html, 'utf8');
  fs.writeFileSync(path.join(ROOT, '404.html'), render404(site), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemap, 'utf8');
  fs.writeFileSync(path.join(ROOT, 'robots.txt'), robots, 'utf8');

  console.log('Built index.html, 404.html, sitemap.xml, robots.txt');
}

build();

