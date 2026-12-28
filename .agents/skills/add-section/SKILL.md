---
name: add-section
description: >-
  Adds a new CMS-editable section end-to-end across default content, sample JSON,
  Firestore security rules, public HTML/CSS/JS renderer, and admin editor UI.
  Use when extending the template with a new configurable page section.
---

# Add a CMS-Editable Section

Keep the public site, admin editor, sample JSON, and Firestore rules synchronized when introducing a new section.

## Steps

1. **Define the schema first:**
   - Add the new section object (and optional bounded list) to `DEFAULT_CONTENT` in `public/js/default-content.js`.
   - Mirror the exact keys and sample copy in `examples/sample-content.json`.
   - Keep copy concise and sanitized (`*.example` domains/emails only in the template repo).
2. **Update `firestore.rules`:**
   - Increment `data.size() == N` and validate the new top-level key directly in `isValidSiteContent`.
   - Write strict `isValid<Section>()` and list validators (`m.size() == N` + direct validation of all `N` keys, `let n = items.size();`, combined size caps, and `isSafeHref`/`isSafeMediaSrc` for URLs or images) to stay well under Firestore's 1,000-expression limit.
   - Never add `updatedBy` or ternary (`? :`) operators.
3. **Update the public site:**
   - Add a semantic `<section id="...">` block in `public/index.html` with accessible heading hierarchy.
   - Style it in `public/css/sections.css` using tokens from `public/css/tokens.css` (works in both `light` and `warm` themes).
   - Write a `render<Section>(content)` function in `public/js/site.js` using `createElement`/`textContent` only (no HTML string injection) and call it from `renderAll()`.
4. **Update the admin editor:**
   - Add a tab button/panel or fieldset with explicit `<label for="...">` elements in `public/admin.html`.
   - If the section contains a list, add a repeater editor in `public/js/admin-editors.js` and add its limit to `REPEATER_LIMITS` in `public/js/admin-schema.js`.
   - Update `normalizePayload()` and `validateDraftForPublish()` in `public/js/admin-schema.js`, then wire `STATIC_FIELDS` / `hydrateRepeaters()` in `public/js/admin.js`.
5. **Bump `?v=N` and verify:**
   - Increment `?v=N` in `public/index.html` and `public/admin.html`.
   - Run the `deploy-verify` skill checks (including deep-equality between `default-content.js` and `examples/sample-content.json`) and confirm every modified file stays under 450 lines.
