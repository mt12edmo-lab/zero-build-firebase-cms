# zero-build-firebase-cms

Zero-build static site and single-document Cloud Firestore CMS template (Firebase Spark free tier, plain HTML5/CSS3/native ES modules, Web3Forms contact relay).

## Repository Map

- `public/index.html`, `public/admin.html`, `public/404.html`, `public/admin.css` — site, CMS editor, and 404 page
- `public/css/` — `tokens.css` (light/warm themes), `layout.css`, `sections.css`
- `public/js/` — `shared.js`, `icons.js`, `firebase-config.example.js`, `default-content.js`, `booking-form.js`, `site.js`, `admin-media.js`, `admin-editors.js`, `admin-schema.js`, `admin.js`
- `public/assets/`, `docs/images/` — neutral SVGs and compressed WebP screenshots (< 150 KB each)
- `public/robots.txt`, `public/sitemap.xml` — crawler rules and placeholder sitemap
- `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `.firebaserc.example` — Hosting CSP/headers and Firestore rules
- `examples/sample-content.json` — sanitized `site/content` mirror of `public/js/default-content.js`
- `scripts/` — `check.sh` (verification gate) and `init.sh` (adopter bootstrap)
- `.github/workflows/` — `ci.yml` (`check.sh` + `init.sh` smoke test) and `pages.yml` (demo deploy)
- `README.md`, `SECURITY.md`, `CONTRIBUTING.md`, `CHANGELOG.md` — docs and OSS governance
- `.agents/rules/` — scoped invariant rules (`always_on` + `glob`)
- `.agents/skills/` — multi-step workflows (`setup-site`, `deploy-verify`, `add-section`)

## Non-Negotiable Guardrails

- **Spark free tier only ($0/month):** Hosting + Firestore + Google Sign-In + Web3Forms relay; never store visitor PII in Firestore or add paid services/Storage/Functions.
- **Zero build step:** Plain HTML/CSS/native ES modules. No bundler, no `package.json`, no runtime npm dependencies.
- **Strict sanitization:** Use only fictional Harborline Studio demo data (`hello@harborline-demo.example`, `https://harborline-demo.example`) and placeholder `admin@example.com` in `firestore.rules` (never in `public/js/`). Never commit live keys, `.firebaserc`, or `public/js/firebase-config.js`.
- **XSS & CSP safety:** `textContent`/`createElement` only — zero `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, inline executable scripts, or inline `style=`. Never write `updatedBy` (only `updatedAt`).
- **Header order:** In `firebase.json`, keep `/admin{,.html}` strictly after `**/*.@(html|css|js)`.
- **File size caps:** Keep source files under 450 lines and 45 KiB; keep `AGENTS.md` under 3 KB.

## Local Preview & Verification

```bash
python3 -m http.server 8080 --directory public
bash scripts/check.sh           # template repo (before every commit/PR)
bash scripts/check.sh --adopter # adopter checkout (after scripts/init.sh)
```

See `.agents/rules/` for file-scoped constraints and `.agents/skills/` for step-by-step workflows.
