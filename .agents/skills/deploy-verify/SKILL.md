---
name: deploy-verify
description: >-
  Runs pre-deploy verification for zero-build-firebase-cms: JSON validation, JS
  syntax checks, security invariants, ?v=N cache-busting, header order, sitemap
  checks, and local offline demo smoke test. Use before deploying to Firebase
  Hosting or opening a release PR.
---

# Deploy & Verify

Verify invariants, cache-busting, and security configuration before deploying.

## Steps

1. **Run automated checks:**
   - If `scripts/check.sh` exists, run `bash scripts/check.sh`.
   - Otherwise validate manually:
     ```bash
     for j in firebase.json firestore.indexes.json .firebaserc.example examples/sample-content.json; do
       python3 -m json.tool "$j" > /dev/null
     done
     for f in public/js/*.js; do node --check "$f"; done
     ```
2. **Verify security invariants:**
   - Confirm `firebase.json` lists `/admin{,.html}` **after** `**/*.@(html|css|js)`.
   - Confirm zero `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `eval(`, `new Function`, or `updatedBy` references appear in `public/` or `firestore.rules`.
   - Confirm `public/js/` contains no hardcoded admin email allowlists.
3. **Bump cache-busting query strings (`?v=N`):**
   - When CSS or JS files changed, increment `?v=N` consistently across stylesheet and module `<script>` tags in `public/index.html` and `public/admin.html`.
4. **Verify SEO & crawler files:**
   - Confirm `public/robots.txt` disallows `/admin` and `/admin.html` and references the correct `sitemap.xml` URL.
   - Confirm `public/sitemap.xml` lists the live canonical URL with an updated `<lastmod>` date.
5. **Smoke-test locally:**
   - Run `python3 -m http.server 8080 --directory public` and inspect `/` and `/admin.html` for zero console errors, theme toggle behavior, form validation, and local draft round-trip.
6. **Deploy and confirm live headers:**
   - Deploy Hosting and Firestore rules to the target project, then verify `/` returns the strict public CSP and `/admin` returns `Cache-Control: no-store` plus `X-Robots-Tag: noindex, nofollow`.
