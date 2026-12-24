# Changelog

All notable changes to this template repository are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-24

### Added

- **Zero-build static site & CMS (`public/`)**: Semantic HTML5 (`index.html`, `admin.html`, `404.html`), modular CSS (`tokens.css` with swappable Light and Warm themes, `layout.css`, `sections.css`, `admin.css`), native ES modules (`shared.js`, `icons.js`, `default-content.js`, `booking-form.js`, `site.js`, `admin-media.js`, `admin-editors.js`, `admin.js`), placeholder `firebase-config.example.js`, neutral SVG assets, `robots.txt`, and `sitemap.xml`.
- **Offline demo mode**: Works directly from any static HTTP server or GitHub Pages with zero Firebase setup; admin edits persist in browser `localStorage` and contact form inquiries validate locally without network requests.
- **Security hardening**: Strict CSP and header ordering in `firebase.json` (`/admin{,.html}` strictly after `**/*.@(html|css|js)`), locked-down `firestore.rules` (verified Google email allowlist, strict `hasAll`/`hasOnly`/size/MIME validation, no SVG data URLs, no `updatedBy`), DOM-API-only rendering, prototype-pollution-safe `deepMerge`, and client-side WebP/JPEG compression.
- **Self-service tooling & CI**: `scripts/init.sh` (interactive & flag-driven bootstrap with `--dry-run`), `scripts/check.sh` (zero-dependency gate supporting template and `--adopter` modes), `.github/workflows/ci.yml`, and upstream-guarded `.github/workflows/pages.yml`.
- **AI-agent-native configuration**: Lean root `AGENTS.md` (< 3 KB), 4 flat YAML-frontmatter rules under `.agents/rules/`, and 3 workflow skills (`setup-site`, `deploy-verify`, `add-section`).
- **Documentation & OSS governance**: `README.md` with Mermaid architecture diagram and real Light/Warm/Admin screenshots (`docs/images/`), `SECURITY.md` with threat model, `CONTRIBUTING.md`, MIT `LICENSE`, GitHub issue forms, and PR template.
