---
trigger: always_on
description: "Core invariants: Firebase Spark free tier, zero-build ES modules, strict sanitization, and file size caps."
---

# Project Invariants

1. **Stay on the Firebase Spark Free Plan ($0/month):** Use Firebase Hosting, Cloud Firestore (single `site/content` document), and Google Sign-In only. Relay contact forms through Web3Forms so visitor PII never enters Firestore. Do not introduce Cloud Functions, Cloud Storage, bundlers, or paid tiers.
2. **Preserve zero-build architecture:** Keep everything in plain HTML5, CSS3, and native browser ES modules (`type="module"`). Do not add `package.json`, webpack, Vite, or runtime npm dependencies.
3. **Keep template commits sanitized:** Never commit real business names, real domains, personal emails, live Firebase keys, Web3Forms keys, or personal media. Keep `public/js/firebase-config.js` and `.firebaserc` gitignored.
4. **No hardcoded admin emails in client JS:** Enforce authorization solely in `firestore.rules` with `request.auth.token.email_verified == true`.
5. **No `updatedBy` field:** Write and validate `updatedAt` only; never emit or require `updatedBy` anywhere.
6. **File budgets:** Keep every source file under 450 lines and 45 KiB, and every placeholder asset under 150 KB.
