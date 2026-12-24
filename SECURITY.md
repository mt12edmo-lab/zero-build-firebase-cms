# Security Policy

## Reporting a Vulnerability

Please do **not** open a public issue for security vulnerabilities. Report them privately through **GitHub Security Advisories**:

https://github.com/mt12edmo-lab/zero-build-firebase-cms/security/advisories/new

Include reproduction steps, affected file(s), and potential impact. We will acknowledge reports as quickly as possible and coordinate a fix before public disclosure.

## Supported Versions

Only the latest release on `main` receives security updates. Adopters who instantiated this repository via **Use this template** should pull or cherry-pick rule and header fixes into their own fork.

## Threat Model & Trust Boundaries

| Component | Public or Secret? | Security Control |
| --- | --- | --- |
| Firebase Web SDK config (`apiKey`, `projectId`, `authDomain`) | **Public client identifier** (by Firebase design) | Not a secret; access control is enforced solely by `firestore.rules` and Firebase Auth Authorized Domains |
| `site/content` Firestore document | Public read (`get`), admin write | `list` and `delete` denied; writes require allowlisted lowercase Google email + `email_verified == true` + exact schema/bounds/MIME rules |
| Web3Forms `access_key` | **Public browser form key** | Intentionally embedded in client form relay so visitor PII never enters Firestore; configure domain/spam limits in Web3Forms |
| Uploaded media (`hero.imageSrc`, `about.imageSrc`) | Public once published | Client canvas compressor + `firestore.rules` allow only `webp`/`jpeg`/`png` base64 data URLs (<= 220 KB), safe `assets/` paths (no `..`), or valid `https://` URLs; `image/svg+xml` data URLs are strictly blocked |
| Public & Admin HTML/JS | Public static bundle | DOM APIs only (`createElement`, `createElementNS`, `textContent`); zero `innerHTML`, `eval`, inline executable scripts, or inline `style=`; prototype-pollution-safe `deepMerge()` |
| Hosting HTTP headers (`firebase.json`) | Enforced at CDN edge | Strict `default-src 'none'` CSP with no `'unsafe-inline'` or `'unsafe-eval'`; `/admin{,.html}` block placed **after** `**/*.@(html|css|js)` so `COOP: same-origin-allow-popups` and `X-Robots-Tag: noindex, nofollow` override public headers without weakening `/` |
| `updatedBy` field | Forbidden | Never emitted or accepted — only `updatedAt` is stored, preventing admin email exposure on public reads |

### Out of Scope / Adopter Responsibilities

- Replacing `'admin@example.com'` in `firestore.rules` with your own verified Google email (done automatically by `scripts/init.sh`) before deploying.
- Locking down **Authorized domains** in Firebase Authentication and setting a custom domain / referrer restriction on your Google Cloud API key if desired.
- Reviewing `firestore.rules` after adding any custom CMS fields or collections (see `.agents/skills/add-section/SKILL.md`).

## Pre-`v1.0.0` `firestore.rules` Audit Summary

An independent read-only audit reviewed `firestore.rules` alongside `public/js/{site,admin,shared,default-content}.js`:

- **Verified strong:** Zero unauthorized write/list/delete paths, zero visitor PII in Firestore, zero `updatedBy`, RE2-safe regexes, blocked `data:image/svg+xml`, blocked `assets/` traversal, and max-capacity document size (~577 KB) safely under Firestore's 1 MiB ceiling.
- **Hardened before `v1.0.0`:**
  - Switched every map validator to `m.size() == N` plus direct validation of all `N` required keys (inlining list-bounds guards) to trim expression evaluations below Firestore's 1,000-expression cap at max list capacities.
  - Enforced `data.updatedAt == request.time`, `data.schemaVersion is int`, `val.size() <= 500` on `#anchor` hrefs, safe `request.auth.token.get(...)` lowercase claims, short-circuit `assets/` checks, strict TCP port & non-control-char `https://` validation, `={0,2}` base64 padding, valid email domain labels, non-empty paragraphs, and `web3formsKey` character bounds.
  - Synced `public/js/shared.js` and `public/js/admin.js` normalization and pre-publish validation with `firestore.rules` (preventing `'#'` fallbacks, blank headlines, invalid emails, or overlong URLs from triggering opaque `permission-denied` errors).
  - Adopters filling all lists to maximum capacity are still encouraged to run the optional Firestore Emulator check below before production changes.
- **Intentional template placeholder:** `'admin@example.com'` stays in the public template repo strictly as an unclaimable RFC 2606 placeholder and must be replaced by adopters via `scripts/init.sh` before deploying.

## Optional Emulator Testing for Adopters

If you install Firebase CLI locally, you can verify max-capacity rules writes against the Firestore Emulator before deploying:

```bash
firebase emulators:start --only firestore
```

Run your test suite against `localhost:8080` confirming unauthenticated writes fail, non-allowlisted accounts fail, `data:image/svg+xml` fails, and a max-capacity `site/content` document (8 services, 6 paragraphs, 6 highlights, 6 testimonials, 12 FAQs) succeeds under the expression limit.
