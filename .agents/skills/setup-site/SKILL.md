---
name: setup-site
description: >-
  Guides an adopter through connecting zero-build-firebase-cms to a new Firebase
  Spark project, Google Sign-In, Cloud Firestore, Web3Forms, and optional custom
  domain DNS. Use when a user asks to set up, initialize, or personalize this
  template for their own website.
---

# Setup Site (Spark Free Tier)

Walk the adopter through configuring their own live deployment while keeping costs at $0/month.

## Steps

1. **Confirm inputs with the adopter:** Gather their Firebase project ID, primary HTTPS domain, verified Google admin email, and optional Web3Forms access key.
2. **Create Firebase resources (Spark Plan):**
   - Create a project in the Firebase Console on the Spark (free) plan.
   - Enable **Authentication -> Sign-in method -> Google** and confirm authorized domains include `localhost`, `<project-id>.web.app`, `<project-id>.firebaseapp.com`, and any custom domain.
   - Create a **Cloud Firestore** database in production mode.
   - Register a Web App and copy its SDK config object.
3. **Generate gitignored local config files:**
   - Copy `.firebaserc.example` to `.firebaserc` and replace `your-firebase-project-id`.
   - Copy `public/js/firebase-config.example.js` to `public/js/firebase-config.js` and fill in `FIREBASE_CONFIG`.
   - Update `<meta name="cms-firebase-config" content="./js/firebase-config.js">` in both `public/index.html` and `public/admin.html`.
4. **Update security rules and crawler files:**
   - Replace `admin@example.com` in `firestore.rules` with the adopter's verified Google email.
   - Update canonical URL, Open Graph tags, JSON-LD, `public/robots.txt`, and `public/sitemap.xml` with the adopter's HTTPS domain.
   - Never commit `.firebaserc` or `public/js/firebase-config.js`.
5. **Seed initial content and configure contact relay:**
   - Replace default copy in `public/js/default-content.js` and `examples/sample-content.json` (or sign in at `/admin` and publish the initial `site/content` document).
   - Add the Web3Forms access key inside **Admin -> Contact & Tools** (optional; leaving blank keeps local demo fallback).
6. **Optional custom domain (Cloudflare DNS):**
   - Point DNS records provided by Firebase Hosting using **gray cloud (DNS only)** so Firebase manages SSL certificates cleanly.
7. **Verify before deploying:** Follow the `deploy-verify` skill.
