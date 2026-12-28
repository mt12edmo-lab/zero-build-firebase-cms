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

Five independent read-only `firebase-rules-auditor` passes reviewed `firestore.rules` alongside `public/js/{site,admin,admin-schema,admin-editors,shared,default-content}.js`:

- **Result (Pass 5):** **0 non-placeholder critical, major, or moderate security issues** (effective post-`init.sh` rubric score: **4/5**; literal uninitialized rubric score is `2/5` solely because the template retains the unclaimable RFC 2606 placeholder `'admin@example.com'`).
- **Expression budget verified statically at max capacities (`6` services, `6` paragraphs, `4` highlights, `4` testimonials, `8` FAQs):** Worst-case **683 ops/calls** (**873 combined** including 190 member lookups; ~928 even counting `let` bindings and list-literal elements), safely below Firestore's 1,000-expression cap. Realistic valid max-capacity writes (`assets/` + `#anchor`) are ~659 ops/calls (~849 combined).
- **Hardened before `v1.0.0`:**
  - Enforced `request.auth.token.get('firebase', {}).get('sign_in_provider', '') == 'google.com'`, `email_verified == true`, and lowercase comparison on both sides (`== 'admin@example.com'.lower()`). `scripts/init.sh` also lowercases `--admin-email` automatically.
  - Switched map validators to `m.size() == N` plus direct validation of all `N` keys, used `let pj = a.paragraphs.join('')` and `let n = items.size()`, folded lengths into `id`/`web3formsKey` regexes and RE2 `(?s)^.{0,N}$` / `{1,N}$` checks (all `matches()` expressions verified RE2-valid; `is string` retained before all `+` concatenations).
  - Enforced `data.updatedAt == request.time`, `data.schemaVersion is int`, `val.size() <= 500` on `#anchor` hrefs, short-circuit `assets/` checks (`<= 200` chars, non-dot-prefixed, no `..`), `={0,2}` base64 padding (SVG data URLs strictly blocked), and strict public FQDN/TLD/punycode HTTPS checks (rejecting raw IPv4, userinfo, single-label hosts, IPv6, invalid ports, and control/angle-bracket/quote chars).
  - Extracted `public/js/admin-schema.js` with trailing-hyphen-safe `sanitizeSlug()` and explicit `validateDraftForPublish()` errors; mirrored HTTPS, email, and asset checks 1-to-1 in `public/js/shared.js`.
- **Adopter responsibility:** `'admin@example.com'` stays in the public template strictly as an unclaimable placeholder—replace it via `scripts/init.sh` before deploying, and run the optional Firestore Emulator check below before raising repeater limits or adding new sections.

## Optional Emulator Testing for Adopters

If you install Firebase CLI locally, you can verify max-capacity rules writes against the Firestore Emulator before deploying:

```bash
firebase emulators:start --only firestore
```

Run your test suite against `localhost:8080` confirming unauthenticated writes fail, non-allowlisted accounts fail, `data:image/svg+xml` fails, and a max-capacity `site/content` document (6 services, 6 paragraphs, 4 highlights, 4 testimonials, 8 FAQs) succeeds under the expression limit.
