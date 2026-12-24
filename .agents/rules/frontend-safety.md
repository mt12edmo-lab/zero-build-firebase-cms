---
trigger: glob
globs: "public/**/*.html, public/**/*.css, public/js/**/*.js"
description: "Zero-build frontend safety: textContent-only rendering, CSP compliance, URL/MIME guards, and offline demo mode."
---

# Frontend Safety Rules

1. **Zero HTML injection:** Never use `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, or `new Function`. Build DOM nodes with `document.createElement` / `document.createElementNS` and assign text via `textContent`.
2. **CSP-clean markup:** Do not add inline executable `<script>` blocks, inline `on*=` handlers, or inline `style="..."` attributes in HTML. Only static `<script type="application/ld+json">` structured data is permitted in `public/index.html`.
3. **Validate dynamic values:**
   - Pass every link through `safeHref()` or `safeHttpsUrl()`.
   - Pass every image source through `safeMediaSrc()`.
   - Merge external/local JSON only via `deepMerge()` (which blocks `__proto__`, `constructor`, and `prototype`).
4. **Raster media uploads only:** In `admin-media.js`, accept only `image/jpeg`, `image/png`, and `image/webp`. Reject SVG uploads and enforce `SAFE_DATA_IMAGE_RE` and `MAX_DATA_IMAGE_LENGTH`.
5. **Preserve offline demo mode:** Keep `<meta name="cms-firebase-config" content="./js/firebase-config.example.js">` in the template so fresh clones run with zero 404s and zero console errors. Leave `web3formsKey` empty by default so form submissions validate locally with no network calls.
6. **Cache-busting & modularity:** Bump `?v=N` on CSS/JS links when deploying breaking asset changes, and keep every file under 450 lines.
