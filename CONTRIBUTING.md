# Contributing

Thank you for helping keep `zero-build-firebase-cms` minimal, fast, and secure.

## Ground Rules

1. **Zero build step:** Use plain HTML5, CSS3, and native browser ES modules (`type="module"`). Do not add `package.json`, bundlers, or runtime npm dependencies.
2. **Firebase Spark free tier ($0/month):** Keep the stack limited to Firebase Hosting, Cloud Firestore (single `site/content` document), Google Sign-In, and Web3Forms. Never store visitor PII in Firestore.
3. **Strict sanitization:** Template commits may only contain fictional Harborline Studio demo copy (`hello@harborline-demo.example`, `https://harborline-demo.example`), placeholder `admin@example.com` in `firestore.rules` (never in `public/js/`), and neutral assets under 150 KB. Never commit `.firebaserc`, `public/js/firebase-config.js`, live keys, or personal emails.
4. **XSS & CSP safety:** Build DOM elements with `createElement` / `createElementNS` and assign text with `textContent`. Never use `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, inline executable scripts, or inline `style=`. Never emit `updatedBy` (use `updatedAt` only).
5. **File budgets:** Keep source files under 450 lines and 45 KiB, `AGENTS.md` under 3 KB, and assets under 150 KB.

## Local Workflow

1. Preview locally:
   ```bash
   python3 -m http.server 8080 --directory public
   ```
2. Make focused changes on a feature branch (for adding CMS sections, follow `.agents/skills/add-section/SKILL.md`).
3. Keep `public/js/default-content.js`, `examples/sample-content.json`, `firestore.rules`, and `public/js/admin.js` in sync whenever changing the content schema.
4. Run the verification gate before opening a PR:
   ```bash
   bash scripts/check.sh
   ```
   (If you are testing an adopter copy after `scripts/init.sh`, run `bash scripts/check.sh --adopter`.)

## Pull Requests

- Keep PRs small and scoped to one concern.
- Include what changed, how you verified it (and screenshots for UI edits).
- Never bypass failing CI checks or header-order safeguards in `firebase.json`.

## Security Reports

Do not open public issues for security vulnerabilities. Use the private reporting link in [SECURITY.md](./SECURITY.md).
