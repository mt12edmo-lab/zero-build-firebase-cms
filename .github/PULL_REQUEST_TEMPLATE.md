## Summary

- What changed and why?

## Checklist

- [ ] `bash scripts/check.sh` passes (or `bash scripts/check.sh --adopter` for adopter forks)
- [ ] Stays zero-build, zero runtime npm dependencies, and $0/month Firebase Spark tier
- [ ] No real domains, personal emails, live keys, `.firebaserc`, or `public/js/firebase-config.js` committed
- [ ] No `innerHTML`, inline executable `<script>`, inline `style=`, or `updatedBy` introduced
- [ ] Source files stay under 450 lines / 45 KiB (`AGENTS.md` under 3 KB, assets under 150 KB)
- [ ] Schema changes stay synchronized across `public/js/default-content.js`, `examples/sample-content.json`, `firestore.rules`, and `public/js/admin.js`
- [ ] If CSS/JS changed in a breaking way, `?v=N` was bumped in `public/index.html` and `public/admin.html`

## Screenshots (if UI changed)

<!-- Attach or describe light/warm/admin preview verification. -->
