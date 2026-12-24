---
trigger: glob
globs: "firebase.json, firestore.rules, firestore.indexes.json, .firebaserc.example"
description: "Firebase Hosting CSP/header ordering, Firestore schema/MIME rules, and Spark-tier constraints."
---

# Firebase Configuration Rules

1. **Header precedence in `firebase.json`:** Keep the `/admin{,.html}` header block strictly **after** `**/*.@(html|css|js)`. Firebase Hosting applies matching header rules in order, so reversing them lets the stricter public CSP break Google Sign-In popups and auth iframes on `/admin`.
2. **Strict CSP invariants:** Never add `'unsafe-inline'` or `'unsafe-eval'` to `script-src` or `style-src`. Keep `default-src 'none'`, `frame-ancestors 'none'`, and `object-src 'none'`.
3. **Firestore rules hygiene:**
   - Keep `rules_version = '2';` once on line 1.
   - Pair every email check with verified email (`email_verified == true` via `request.auth.token.get('email_verified', false) == true`).
   - Enforce exact map keys via `m.size() == N` plus direct access/validation of all `N` required keys (missing key fails closed; extra key fails `size() == N`) to stay below Firestore's 1,000-expression cap.
   - Require `data.updatedAt == request.time` (matching `serverTimestamp()` in `admin.js`).
   - Avoid ternary (`? :`) operators; use `[.]` and trailing `-` inside regexes (never `\.` or `\-`).
   - Block `data:image/svg+xml` in `isSafeMediaSrc`; allow only `webp`, `jpeg`, and `png` base64 data URLs (`={0,2}`), safe `assets/` paths (no `..`, `<= 200` chars), or valid `https://` URLs.
   - Keep `allow list: if false;` and `allow delete: if false;` on `/site/content`, and deny all other paths by default.
   - Never allow or write `updatedBy`.
4. **Placeholder safety:** Keep `.firebaserc.example` at `your-firebase-project-id` and `firestore.rules` at `admin@example.com` in the template repo.
