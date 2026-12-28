# zero-build-firebase-cms

[![CI](https://github.com/mt12edmo-lab/zero-build-firebase-cms/actions/workflows/ci.yml/badge.svg)](https://github.com/mt12edmo-lab/zero-build-firebase-cms/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Live Demo](https://img.shields.io/badge/demo-GitHub%20Pages-1d5b79.svg)](https://mt12edmo-lab.github.io/zero-build-firebase-cms/)
[![Cost](https://img.shields.io/badge/cost-%240%2Fmo%20Firebase%20Spark-166534.svg)](#spark-free-tier-cost-breakdown)

A hardened, **$0/month** zero-build static website and single-document Cloud Firestore CMS starter—plain HTML5, CSS3, and native browser ES modules on the Firebase Spark Free Plan, with zero bundlers and zero runtime npm dependencies.

Built from commit 1 as an **AI-agent-maintained reference repository** for Google Antigravity, shipping a lean `AGENTS.md`, flat glob-scoped `.agents/rules/`, reusable `.agents/skills/`, and a zero-dependency verification gate (`scripts/check.sh`).

---

## Live Demo & Preview

Try the fictional **Harborline Studio** demo directly in your browser—no sign-in or Firebase project required:

- **Public site:** https://mt12edmo-lab.github.io/zero-build-firebase-cms/ (test the Light/Warm theme toggle and offline inquiry form)
- **CMS Admin editor:** https://mt12edmo-lab.github.io/zero-build-firebase-cms/admin.html (click **Launch Demo Editor** to edit copy, reorder items, and save to browser `localStorage`)

| Light Theme (Coastal Editorial) | Warm Theme (Linen & Terracotta) |
| --- | --- |
| ![Harborline Studio Light theme](./docs/images/demo-light.webp) | ![Harborline Studio Warm theme](./docs/images/demo-warm.webp) |

| Admin CMS Editor (Offline Demo Mode) |
| --- |
| ![Harborline CMS Admin Editor](./docs/images/demo-admin.webp) |

---

## Why This Template Exists

- **Zero build step, zero dependency rot:** Plain HTML5, CSS3, and ES modules (`type="module"`). No `package.json`, no webpack/Vite, no `node_modules` to break a year after launch.
- **$0/month Spark Free Plan:** Hosting, a single Firestore document (`site/content`), Google Sign-In, and Web3Forms contact relay keep zero visitor PII in Firestore and require no billing account.
- **Security-hardened defaults:** Strict CSP headers, `/admin` header precedence, DOM-API-only rendering, verified admin email allowlist, raster-only canvas image compression (blocking SVG uploads), and prototype-pollution-safe merging.
- **AI-agent-native maintainability:** Lean root [`AGENTS.md`](./AGENTS.md), flat glob-scoped rules, step-by-step skills, and automated invariant checks in CI.

---

## Architecture

```mermaid
flowchart LR
  Visitor["Visitor Browser"] -->|HTTPS + strict CSP| Hosting["Firebase Hosting (public/)"]
  Visitor -->|"get site/content (public read)"| Firestore["Cloud Firestore (Spark)"]
  Visitor -->|"POST inquiry (no PII in DB)"| Relay["Web3Forms API"]
  Relay --> Inbox["Owner Email"]

  Admin["Site Owner"] -->|Google Sign-In| Auth["Firebase Auth (email_verified)"]
  Admin -->|"write site/content (allowlisted email)"| Firestore
  Auth -.->|"request.auth.token"| Firestore
```

In **offline demo mode** (fresh clones and the GitHub Pages demo), placeholder values in `public/js/firebase-config.example.js` keep the site self-contained: the CMS reads/writes browser `localStorage` and the inquiry form validates locally with zero network calls.

---

## 5-Minute Quickstart

### 1. Preview locally (no setup)

```bash
git clone https://github.com/mt12edmo-lab/zero-build-firebase-cms.git
cd zero-build-firebase-cms
python3 -m http.server 8080 --directory public
```

Open `http://localhost:8080/` and `http://localhost:8080/admin.html`.

### 2. Create your own repo

Click **Use this template** on GitHub, create your repository, and clone it locally.

### 3. Provision a free Firebase Spark project

1. Create a project in the Firebase Console on the **Spark (free)** plan.
2. Enable **Authentication → Sign-in method → Google** and authorize your domains (`localhost`, `<project-id>.web.app`, `<project-id>.firebaseapp.com`, and any custom domain).
3. Create a **Cloud Firestore** database in production mode.
4. Register a **Web App** and copy its SDK configuration object.

### 4. Bootstrap config files with `scripts/init.sh`

Preview first with `--dry-run`, then run interactively (or pass all flags):

```bash
bash scripts/init.sh --dry-run \
  --project-id your-project-id \
  --domain https://demo-site.example \
  --admin-email owner@demo-site.example

bash scripts/init.sh \
  --project-id your-project-id \
  --domain https://demo-site.example \
  --admin-email owner@demo-site.example
```

`scripts/init.sh` generates gitignored `.firebaserc` and `public/js/firebase-config.js`, switches `<meta name="cms-firebase-config">` to `./js/firebase-config.js` in `index.html` and `admin.html`, replaces `'admin@example.com'` in `firestore.rules` (lowercased automatically), rewrites `public/404.html` links to root-relative paths for Firebase Hosting, and updates canonical domains and `<lastmod>` in `robots.txt` and `sitemap.xml`.

### 5. Verify and deploy

```bash
bash scripts/check.sh --adopter
firebase deploy
```

> **Custom domain tip (Cloudflare DNS):** When pointing a custom domain at Firebase Hosting, set DNS records to **DNS only (gray cloud)** so Firebase can provision and renew TLS certificates automatically.

> **Web3Forms contact relay:** Add your free Web3Forms access key inside **Admin → Contact & Tools** to turn on live email delivery. Leave it blank to keep local demo validation.

---

## Spark Free Tier Cost Breakdown

| Service | Free Tier Allowance | Template Usage | Monthly Cost |
| --- | --- | --- | --- |
| Firebase Hosting | 10 GB storage, 360 MB/day transfer | Tiny static HTML/CSS/JS/SVG bundle | $0 |
| Cloud Firestore | 50k reads/day, 20k writes/day, 1 GiB | 1 public read per page load (`site/content`) | $0 |
| Firebase Auth | 50k MAUs (Google Sign-In) | Admin login on `/admin` only | $0 |
| Web3Forms | 250 submissions/month (free plan) | Contact form email relay (no DB PII) | $0 |
| **Total** | | | **$0 / month** |

---

## Security Model

Full threat model, API-key FAQ, and vulnerability reporting instructions live in [SECURITY.md](./SECURITY.md).

| Risk | Defense in This Template |
| --- | --- |
| XSS / HTML injection | DOM APIs only (`createElement`, `createElementNS`, `textContent`); zero `innerHTML`, `eval`, inline executable scripts, or inline `style=` |
| Weak CSP / broken Auth popups | Strict `default-src 'none'` CSP in `firebase.json`; `/admin{,.html}` block placed strictly after `**/*.@(html|css|js)` with `COOP: same-origin-allow-popups` and `X-Robots-Tag: noindex, nofollow` |
| Unauthorized Firestore writes | `firestore.rules` requires `request.auth.token.email_verified == true` + exact allowlisted email; `list` and `delete` denied; default-deny catch-all |
| Malicious SVG / 1 MiB DoS | Client canvas compressor and `firestore.rules` accept only `webp`/`jpeg`/`png` base64 data URLs (`={0,2}`, strictly rejecting `image/svg+xml`), exact `size()` + direct-key validation, and bounded string/list limits |
| Prototype pollution | `deepMerge()` in `public/js/shared.js` blocks `__proto__`, `constructor`, and `prototype` |
| Visitor PII leakage | Forms relay straight to Web3Forms; zero visitor submissions enter Firestore |
| Admin email leakage | Writes `updatedAt` only — never emits or stores `updatedBy` |

---

## Trade-offs & When Not to Use This

This template stays radically simple by accepting explicit constraints:

- **1 MiB single-document ceiling:** All copy and inline compressed images live in one Firestore document (`site/content`), bounded to ~220 KB per data-URL image. It is great for landing/service sites, not photo-heavy galleries.
- **Raster uploads only:** Admin image uploads accept JPEG, PNG, and WebP only (SVGs are blocked to eliminate script-bearing uploads).
- **Single-page static architecture:** No SSR, dynamic routing, multi-author editorial workflows, or built-in blog engine.
- **Spark quota limits:** Best for brochure, portfolio, studio, and local-business traffic. Very high traffic sites should enable billing or move static assets behind a larger CDN tier.

---

## Antigravity AI-Agent Architecture

This repository is structured to stay fast, safe, and predictable for AI coding agents as well as human contributors:

- **[`AGENTS.md`](./AGENTS.md) (< 3 KB):** Lean root orientation map, non-negotiable guardrails, and exact preview/verification commands.
- **`.agents/rules/*.md` (flat, YAML frontmatter):**
  - `project.md` (`always_on`) — Spark tier, zero-build, sanitization, and file budgets
  - `firebase-config.md` (`glob`) — header order, strict CSP, and `firestore.rules` invariants
  - `frontend-safety.md` (`glob`) — DOM-API-only rendering, URL/MIME guards, and demo mode
  - `content-sync.md` (`glob`) — parity across `default-content.js`, `sample-content.json`, rules, and admin
- **`.agents/skills/*/SKILL.md`:** On-demand multi-step workflows for `setup-site`, `deploy-verify`, and `add-section`.
- **`scripts/check.sh`:** Zero-dependency verification gate executed locally and in CI, enforcing syntax, CSP header order, XSS/sanitization greps, file budgets, Antigravity frontmatter validity, schema parity, and `shared.js` security unit tests.

---

## Repository Layout

```text
zero-build-firebase-cms/
├── .agents/
│   ├── rules/          # 4 flat YAML-frontmatter rule files
│   └── skills/         # setup-site, deploy-verify, add-section workflows
├── .github/
│   ├── ISSUE_TEMPLATE/ # Bug report, feature request, and advisory config
│   ├── workflows/      # ci.yml (checks + init smoke test) & pages.yml (demo)
│   └── PULL_REQUEST_TEMPLATE.md
├── docs/images/        # Compressed WebP demo screenshots (< 150 KB each)
├── examples/           # sample-content.json (mirrors default-content.js)
├── public/
│   ├── assets/         # Neutral SVG placeholders
│   ├── css/            # tokens.css (light/warm), layout.css, sections.css
│   ├── js/             # Zero-build native ES modules
│   ├── index.html      # Public site (+ JSON-LD & ?v=1 cache-busting)
│   ├── admin.html      # Auth gate & tabbed CMS editor
│   ├── admin.css       # Admin dashboard styles
│   ├── 404.html        # Custom CSP-safe 404 page
│   ├── robots.txt
│   └── sitemap.xml
├── scripts/
│   ├── check.sh        # Zero-dep verification gate (template & --adopter)
│   └── init.sh         # Interactive / flag-driven adopter bootstrap
├── AGENTS.md           # Lean (< 3 KB) agent orientation & guardrails
├── CHANGELOG.md
├── CONTRIBUTING.md
├── SECURITY.md
├── LICENSE             # MIT
├── firebase.json       # Strict CSP & /admin{,.html} header precedence
├── firestore.indexes.json
└── firestore.rules     # Strict schema, MIME, and verified-email rules
```

## Contributing & License

Contributions are welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a PR. Released under the [MIT License](./LICENSE).
