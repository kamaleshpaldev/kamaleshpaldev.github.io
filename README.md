# Kamalesh Pal — Personal Developer Website

Official personal website for **Kamalesh Pal** (`kamaleshpaldev`), deployed on GitHub Pages at **https://kamaleshpaldev.github.io**.

## Stack & Why It Fits

- **Static HTML + Modular CSS + Minimal Vanilla JS** with a **zero-dependency Node.js build script** (`scripts/build.mjs`).
- **No frameworks, no runtime npm dependencies, no backend, no API keys, and zero hosting cost.**
- **Why this stack:** Search engines (Googlebot) and social link previews (LinkedIn, X, Discord) receive complete, pre-rendered semantic HTML immediately with zero hydration delay, minimal layout shift (CLS), fast load times on slow connections, and straightforward long-term maintenance.

## Project Structure

```text
.
├── content/                  # Single source of truth for all site content
│   ├── site.json             # Personal info, SEO metadata, social links, Currently Exploring
│   ├── projects.json         # Client Coaching Platform case study + selected GitHub repos
│   ├── dsa.json              # Problem Solving section + editable DSA topics checklist
│   └── notes.json            # Technical Notes (add articles here anytime)
├── assets/
│   ├── images/
│   │   ├── kamalesh-pal.webp # Optimized circular portrait (WebP, ~24 KB)
│   │   ├── kamalesh-pal.png  # Circular portrait fallback (PNG)
│   │   └── og-card.png       # 1200x630 Open Graph preview card
│   ├── favicon.svg           # Vector monogram favicon
│   ├── favicon-32.png        # 32x32 PNG favicon
│   └── apple-touch-icon.png  # 180x180 touch icon
├── css/
│   └── style.css             # Editorial dark theme, typography, responsive layout, a11y
├── js/
│   └── main.js               # Mobile menu, scroll reveal, active nav, copy email, copyright year
├── src/
│   └── template.html         # HTML shell populated by scripts/build.mjs
├── scripts/
│   ├── build.mjs             # Compiles content/*.json -> index.html, 404.html, sitemap.xml, robots.txt
│   └── check.mjs             # Validates SEO tags, JSON-LD, semantic HTML, links, and honesty rules
├── .github/workflows/
│   └── deploy.yml            # Automatic GitHub Pages build & deploy on push to main
├── index.html                # Generated static homepage
├── 404.html                  # Generated 404 page
├── robots.txt                # Search crawler permissions + sitemap pointer
├── sitemap.xml               # Real URL sitemap for https://kamaleshpaldev.github.io/
├── .nojekyll                 # Disables Jekyll processing on GitHub Pages
└── package.json              # npm scripts: build, check, dev
```

## Running Locally

Requires Node.js 18+ (for building) and Python 3 (for local preview server) — no `npm install` needed.

```bash
# Build index.html, 404.html, sitemap.xml, and robots.txt
npm run build

# Run automated SEO, semantic HTML, JSON-LD, and asset checks
npm run check

# Build and start local preview at http://127.0.0.1:4173
npm run dev
```

## Updating Content

After editing any file in `content/`, run `npm run build && npm run check`, then commit and push.

### 1. Update Personal Info, SEO, Social Links, or Currently Exploring
Edit **`content/site.json`** (`seo`, `person`, `social`, `hero`, `about`, `exploring`).

### 2. Update Projects or Add the Client Platform Live URL
Edit **`content/projects.json`**:
- To add the client coaching platform's live URL **after client approval**, set `"liveUrl": "https://example.com"` inside `clientCaseStudy`. The placeholder badge will automatically turn into a clickable `Visit Live Site` link.
- To add, reorder, or edit public repositories, update the `repositories` array.

### 3. Update DSA Topics Checklist or Add a Real Solved Count
Edit **`content/dsa.json`**:
- Change any topic's `"status"` between `"done"`, `"in_progress"`, and `"planned"`.
- If you want to show a verified solved problem count later, replace `"solvedCount": null` with an integer (for example `"solvedCount": 120`).

### 4. Publish Technical Notes / Articles
Edit **`content/notes.json`** and add objects to the `articles` array:

```json
{
  "title": "Catching a Signed-URL Expiry Bug in Cloudflare R2",
  "date": "2026-12-05",
  "dateDisplay": "Dec 5, 2026",
  "readTime": "4 min read",
  "summary": "Why passing an expiry duration as a string instead of a number kept signed URLs valid indefinitely, and how staged testing prevents silent bugs.",
  "url": "https://github.com/kamaleshpaldev/...",
  "tags": ["Cloudflare R2", "Debugging", "Backend"]
}
```

Once `articles` has at least one item, the empty state automatically switches to the published notes list.

### 5. Replace Your Profile Photo
Replace `assets/images/kamalesh-pal.webp` and `assets/images/kamalesh-pal.png` with a square circularly-masked portrait (recommended `400x400`, WebP under 50 KB) and keep the same filenames.

## Deploying to GitHub Pages (`kamaleshpaldev.github.io`)

1. Create a **public** repository on GitHub named **`kamaleshpaldev.github.io`** (exact spelling matters for a root user site).
2. Initialize Git in this folder and push to `main`:
   ```bash
   git init -b main
   git add .
   git commit -m "Initial portfolio release"
   git remote add origin https://github.com/kamaleshpaldev/kamaleshpaldev.github.io.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages**:
   - **Recommended:** Under **Build and deployment → Source**, choose **GitHub Actions**. The included `.github/workflows/deploy.yml` will automatically run `npm run build`, `npm run check`, and deploy on every push to `main`.
   - **Alternative:** Choose **Deploy from a branch** → branch `main`, folder `/ (root)`. Because generated static files are committed in the root, this also works immediately.
4. Wait 1–2 minutes and open **https://kamaleshpaldev.github.io/**.
5. Update your GitHub profile README (`kamaleshpaldev/kamaleshpaldev`) and LinkedIn profile to link to `https://kamaleshpaldev.github.io`.

### Troubleshooting Deployment
- **404 on first visit:** Confirm the repo is named `kamaleshpaldev.github.io` (matching your GitHub username) and is set to **Public**. Wait 2–3 minutes after the first Actions run succeeds.
- **Changes not appearing:** Check the **Actions** tab for any failed step, or hard-refresh (`Ctrl+Shift+R`) to bypass browser cache.
- **Broken images or CSS:** Confirm `.nojekyll` exists in the repo root and all paths in `content/site.json` are relative (`assets/...`, `css/...`).

## Google Search Console Setup

Indexing is never guaranteed and can take days to weeks, especially for a new domain/subdomain, but linking your site consistently from GitHub and LinkedIn helps Google discover and associate it with your name.

1. Open [Google Search Console](https://search.google.com/search-console) and sign in with your Google account.
2. Click **Add property** → choose **URL prefix** → enter `https://kamaleshpaldev.github.io/` (GitHub Pages does not allow DNS TXT records on `github.io`, so use URL prefix).
3. **Verify ownership** using the **HTML tag** method:
   - Copy the `<meta name="google-site-verification" content="..." />` tag Google gives you.
   - Add it inside `<head>` in `src/template.html`, run `npm run build`, commit, and push.
   - Wait for GitHub Pages to finish deploying, then click **Verify** in Search Console.
4. **Submit sitemap:** In the left sidebar, open **Sitemaps**, enter `sitemap.xml`, and click **Submit**.
5. **Inspect homepage & request indexing:** Paste `https://kamaleshpaldev.github.io/` into the top URL Inspection bar, click **Test Live URL** to verify Google can render the page cleanly, then click **Request Indexing**.

