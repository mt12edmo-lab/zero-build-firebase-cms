---
trigger: glob
globs: "public/js/default-content.js, examples/**"
description: "Keep default-content.js, examples/sample-content.json, firestore.rules schema, and admin editors synchronized."
---

# Content Schema Sync Rules

1. **1-to-1 parity:** `DEFAULT_CONTENT` in `public/js/default-content.js` and `examples/sample-content.json` must match exactly in keys, nesting, array counts, and fictional **Harborline Studio** copy.
2. **Keep Firestore rules in lockstep:** Whenever adding, renaming, or removing a content field or changing array max lengths, update `firestore.rules` (`m.size() == N` + direct validation of all `N` keys, list bounds, size caps) and `REPEATER_LIMITS` / `normalizePayload()` / `validateDraftForPublish()` in `public/js/admin-schema.js` in the same change.
3. **Demo defaults:** Keep `web3formsKey` as `""`, `contact.email` as `hello@harborline-demo.example`, `brand.domain` as `https://harborline-demo.example`, and local image paths pointing to lightweight neutral assets under `public/assets/`.
4. **No `updatedBy`:** Include `updatedAt` only (never `updatedBy`).
5. **Validate JSON:** After editing `examples/sample-content.json`, run `python3 -m json.tool examples/sample-content.json > /dev/null`.
