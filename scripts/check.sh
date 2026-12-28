#!/usr/bin/env bash
# Zero-dependency verification gate for zero-build-firebase-cms.
# Usage:
#   bash scripts/check.sh            # strict template-repo mode
#   bash scripts/check.sh --adopter  # adopter mode (after scripts/init.sh)

set -euo pipefail

MODE="template"
for arg in "$@"; do
  case "$arg" in
    --adopter)
      MODE="adopter"
      ;;
    -h|--help)
      echo "Usage: bash scripts/check.sh [--adopter]"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      echo "Usage: bash scripts/check.sh [--adopter]" >&2
      exit 2
      ;;
  esac
done

echo "==> Running checks (mode: ${MODE})"

echo "==> 1/5 Shell syntax check"
bash -n scripts/check.sh scripts/init.sh

echo "==> 2/5 JSON validation"
JSON_FILES=(firebase.json firestore.indexes.json .firebaserc.example examples/sample-content.json)
if [[ -f .firebaserc ]]; then
  JSON_FILES+=(.firebaserc)
fi
for j in "${JSON_FILES[@]}"; do
  python3 -m json.tool "$j" > /dev/null
done

echo "==> 3/5 JavaScript syntax check"
for f in public/js/*.js; do
  node --check "$f"
done

echo "==> 4/5 Security, sanitization, file-budget, and Antigravity config checks"
CHECK_MODE="$MODE" python3 - <<'PY'
import json
import os
import pathlib
import re
import subprocess
import sys

mode = os.environ["CHECK_MODE"]
is_template = mode == "template"
root = pathlib.Path(".")
errors = []

# 1. Git tracking hygiene
if (root / ".git").exists():
    res = subprocess.run(
        ["git", "ls-files", ".firebaserc", "public/js/firebase-config.js"],
        capture_output=True,
        text=True,
        check=True,
    )
    tracked = [line.strip() for line in res.stdout.splitlines() if line.strip()]
    for path in tracked:
        errors.append(f"Secret/local file must not be tracked in git: {path}")

# 2. File size and line budgets
line_checked_ext = {
    ".html", ".css", ".js", ".json", ".md", ".rules",
    ".sh", ".yml", ".yaml", ".xml", ".txt", ".svg",
}
image_ext = {".png", ".webp", ".jpg", ".jpeg", ".ico"}
asset_ext = image_ext | {".svg"}
for p in sorted(root.rglob("*")):
    if ".git" in p.parts or not p.is_file():
        continue
    size = p.stat().st_size
    if p.suffix.lower() in asset_ext:
        if size >= 150 * 1024:
            errors.append(f"Asset >= 150 KB ({size} B): {p}")
    elif size >= 45 * 1024:
        errors.append(f"Source file >= 45 KiB ({size} B): {p}")
    if p.suffix.lower() in line_checked_ext:
        lines = sum(1 for _ in p.open("r", encoding="utf-8"))
        if lines >= 450:
            errors.append(f"File >= 450 lines ({lines} lines): {p}")

agents_md = root / "AGENTS.md"
if not agents_md.is_file():
    errors.append("Missing root AGENTS.md")
elif agents_md.stat().st_size >= 3072:
    errors.append(f"AGENTS.md >= 3072 bytes ({agents_md.stat().st_size} B)")

for asset_dir in (root / "public/assets", root / "docs/images"):
    if not asset_dir.is_dir():
        continue
    for asset in sorted(asset_dir.glob("*")):
        if asset.is_file() and asset.stat().st_size >= 150 * 1024:
            errors.append(f"Asset >= 150 KB: {asset}")

# 3. firebase.json header order & CSP strictness
fb = json.loads((root / "firebase.json").read_text(encoding="utf-8"))
header_blocks = fb.get("hosting", {}).get("headers", [])
sources = [h.get("source", "") for h in header_blocks]
if "**/*.@(html|css|js)" not in sources or "/admin{,.html}" not in sources:
    errors.append("firebase.json missing **/*.@(html|css|js) or /admin{,.html} header block")
elif sources.index("/admin{,.html}") <= sources.index("**/*.@(html|css|js)"):
    errors.append("firebase.json must place /admin{,.html} strictly after **/*.@(html|css|js)")

for block in header_blocks:
    for hdr in block.get("headers", []):
        if hdr.get("key", "").lower() == "content-security-policy":
            val = hdr.get("value", "")
            if "'unsafe-inline'" in val or "'unsafe-eval'" in val:
                errors.append(f"Weak CSP directive in firebase.json ({block.get('source')}): {val}")

# 4. XSS & CSP frontend safety
danger_patterns = [
    r"\binnerHTML\b", r"\bouterHTML\b", r"\binsertAdjacentHTML\b",
    r"\bdocument\.write\b", r"\beval\s*\(", r"new\s+Function\b",
]
for p in sorted(list((root / "public").rglob("*.js")) + list((root / "public").rglob("*.html"))):
    text = p.read_text(encoding="utf-8")
    for pat in danger_patterns:
        if re.search(pat, text):
            errors.append(f"Forbidden pattern {pat} in {p}")

for p in sorted((root / "public").rglob("*.html")):
    text = p.read_text(encoding="utf-8")
    if re.search(r"\sstyle\s*=", text, re.I):
        errors.append(f"Inline style= attribute in {p}")
    if re.search(r"\son[a-z]+\s*=", text, re.I):
        errors.append(f"Inline event handler attribute in {p}")
    for match in re.finditer(r"<script\b([^>]*)>(.*?)</script>", text, re.S | re.I):
        if match.group(2).strip() and "application/ld+json" not in match.group(1).lower():
            errors.append(f"Inline executable <script> in {p}")

# 5. Zero updatedBy in code or rules
for p in sorted([*(root / "public/js").glob("*.js"), root / "firestore.rules"]):
    for idx, line in enumerate(p.read_text(encoding="utf-8").splitlines(), 1):
        stripped = line.strip()
        if stripped.startswith("//") or stripped.startswith("*") or stripped.startswith("/*"):
            continue
        if "updatedBy" in line:
            errors.append(f"Forbidden updatedBy reference in {p}:{idx}")

# 6. Email & API key hygiene
email_re = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
api_key_re = re.compile(r"AIza" + r"[0-9A-Za-z_-]{10,}")
allowed_template_emails = {
    "hello@harborline-demo.example",
    "admin@example.com",
    "alex@domain.example",
    "owner@demo-site.example",
}

for p in sorted((root / "public/js").glob("*.js")):
    if p.name == "default-content.js":
        continue
    if not is_template and p.name == "firebase-config.js":
        continue
    for em in email_re.findall(p.read_text(encoding="utf-8")):
        errors.append(f"Unexpected email literal {em} in {p}")

for p in sorted(root.rglob("*")):
    if ".git" in p.parts or not p.is_file() or p.suffix.lower() in image_ext:
        continue
    rel = p.as_posix()
    text = p.read_text(encoding="utf-8")
    if is_template:
        for em in email_re.findall(text):
            if em.lower() not in allowed_template_emails:
                errors.append(f"Non-placeholder email {em} in template file {rel}")
            if rel.startswith("public/js/") and em.lower() == "admin@example.com":
                errors.append(f"Hardcoded admin@example.com in {rel}")
    if is_template or rel != "public/js/firebase-config.js":
        if api_key_re.search(text):
            errors.append(f"Possible Google/Firebase API key committed in {rel}")

# 7. firestore.rules hygiene
rules_text = (root / "firestore.rules").read_text(encoding="utf-8")
rules_lines = rules_text.splitlines()
if not rules_lines or rules_lines[0].strip() != "rules_version = '2';":
    errors.append("firestore.rules line 1 must be: rules_version = '2';")
if sum(1 for line in rules_lines if "rules_version" in line) != 1:
    errors.append("firestore.rules must declare rules_version exactly once")
if not re.search(r"request\.auth\.token\.(email_verified|get\('email_verified',\s*false\))\s*==\s*true", rules_text):
    errors.append("firestore.rules must verify email_verified == true")
if "data:image/(webp|jpeg|png)" not in rules_text:
    errors.append("firestore.rules missing raster data-image MIME check")
if "svg+xml" in rules_text:
    errors.append("firestore.rules must not allow svg+xml data URLs")
if is_template and "'admin@example.com'" not in rules_text:
    errors.append("Template firestore.rules must retain placeholder 'admin@example.com'")
for idx, line in enumerate(rules_lines, 1):
    stripped = line.strip()
    if stripped.startswith("//"):
        continue
    code_only = re.sub(r"'[^']*'|\"[^\"]*\"", "", stripped)
    if "?" in code_only and ":" in code_only:
        errors.append(f"Ternary operator in firestore.rules:{idx}")
    if r"\." in stripped or r"\-" in stripped:
        errors.append(f"Invalid regex escape in firestore.rules:{idx}")

# 8. Antigravity rules & skills frontmatter audit
rules_dir = root / ".agents/rules"
if not rules_dir.is_dir():
    errors.append("Missing .agents/rules directory")
else:
    entries = sorted(rules_dir.rglob("*"))
    if any(e.is_dir() for e in entries):
        errors.append(".agents/rules must stay flat (no nested subdirectories)")
    md_files = [e for e in entries if e.is_file() and e.suffix == ".md"]
    if not md_files:
        errors.append(".agents/rules contains no .md rule files")
    valid_triggers = {"always_on", "glob", "model_decision", "manual"}
    for p in md_files:
        match = re.match(r"^---\n(.*?)\n---\n", p.read_text(encoding="utf-8"), re.S)
        if not match:
            errors.append(f"Missing YAML frontmatter in {p}")
            continue
        fm = match.group(1)
        tm = re.search(r"^trigger:\s*(\S+)\s*$", fm, re.M)
        if not tm or tm.group(1) not in valid_triggers:
            errors.append(f"Invalid or missing trigger in {p}")
        elif tm.group(1) == "glob" and not re.search(r'^globs:\s*".+"\s*$', fm, re.M):
            errors.append(f"glob rule missing quoted globs in {p}")
        if not re.search(r'^description:\s*".+"\s*$', fm, re.M):
            errors.append(f"Rule missing quoted description in {p}")

skills_dir = root / ".agents/skills"
if not skills_dir.is_dir():
    errors.append("Missing .agents/skills directory")
else:
    subdirs = sorted(d for d in skills_dir.iterdir() if d.is_dir())
    if not subdirs:
        errors.append(".agents/skills contains no skill directories")
    for sub in subdirs:
        skill_md = sub / "SKILL.md"
        if not skill_md.is_file():
            errors.append(f"Missing SKILL.md in {sub}")
            continue
        match = re.match(r"^---\n(.*?)\n---\n", skill_md.read_text(encoding="utf-8"), re.S)
        if not match:
            errors.append(f"Missing YAML frontmatter in {skill_md}")
            continue
        fm = match.group(1)
        if not re.search(rf"^name:\s*{re.escape(sub.name)}\s*$", fm, re.M):
            errors.append(f"Skill name mismatch in {skill_md} (expected {sub.name})")
        if not re.search(r"^description:\s*\S+", fm, re.M):
            errors.append(f"Missing description in {skill_md}")

if errors:
    print("FAIL:")
    for err in errors:
        print(f"  - {err}")
    sys.exit(1)
PY

echo "==> 5/5 ES module security unit tests & schema parity"
CHECK_MODE="$MODE" node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  SAFE_DATA_IMAGE_RE,
  deepMerge,
  getFirebaseCdnUrl,
  isPlaceholderFirebaseConfig,
  safeHref,
  safeHttpsUrl,
  safeMediaSrc,
} from './public/js/shared.js';
import { DEFAULT_CONTENT, getDefaultContent } from './public/js/default-content.js';
import {
  REPEATER_LIMITS,
  normalizePayload,
  sanitizeSlug,
  validateDraftForPublish,
} from './public/js/admin-schema.js';
import { FIREBASE_CONFIG } from './public/js/firebase-config.example.js';

if (process.env.CHECK_MODE === 'template') {
  const sample = JSON.parse(fs.readFileSync('./examples/sample-content.json', 'utf8'));
  assert.deepStrictEqual(DEFAULT_CONTENT, sample);
}

const poisoned = JSON.parse('{"__proto__":{"polluted":true},"constructor":{"bad":1},"prototype":{"bad":2},"ok":"yes"}');
const merged = deepMerge({ a: 1 }, poisoned);
assert.equal(({}).polluted, undefined);
assert.equal(merged.ok, 'yes');
assert.equal(Object.prototype.hasOwnProperty.call(merged, '__proto__'), false);
assert.equal(Object.prototype.hasOwnProperty.call(merged, 'constructor'), false);
assert.equal(Object.prototype.hasOwnProperty.call(merged, 'prototype'), false);

// Media & base64 padding checks
assert.equal(SAFE_DATA_IMAGE_RE.test('data:image/webp;base64,AAAA'), true);
assert.equal(SAFE_DATA_IMAGE_RE.test('data:image/jpeg;base64,AAAA=='), true);
assert.equal(SAFE_DATA_IMAGE_RE.test('data:image/png;base64,AAAA='), true);
assert.equal(SAFE_DATA_IMAGE_RE.test('data:image/webp;base64,AAAA===='), false);
assert.equal(SAFE_DATA_IMAGE_RE.test('data:image/svg+xml;base64,AAAA'), false);

// Strict HTTPS host/port/no-IPv4/no-userinfo checks
assert.equal(safeHttpsUrl('https://harborline-demo.example/page'), 'https://harborline-demo.example/page');
assert.equal(safeHttpsUrl('https://studio.xn--p1ai:8443/ok'), 'https://studio.xn--p1ai:8443/ok');
for (const bad of [
  'http://harborline-demo.example/',
  'javascript:alert(1)',
  'https://127.0.0.1/',
  'https://169.254.169.254/',
  'https://localhost/',
  'https://[::1]/',
  'https://user' + ':pass' + '@' + 'example.com/',
  'https://example.com:0/',
  'https://example.com:99999/',
]) {
  assert.equal(safeHttpsUrl(bad), '', `expected rejection for ${bad}`);
}
assert.equal(safeHref('#contact'), '#contact');
assert.equal(safeHref('javascript:alert(1)'), '#');

assert.equal(safeMediaSrc('assets/hero-studio.svg', 'fallback.svg'), 'assets/hero-studio.svg');
assert.equal(safeMediaSrc('assets/../secret.svg', 'fallback.svg'), 'fallback.svg');
assert.equal(safeMediaSrc('assets/.hidden.svg', 'fallback.svg'), 'fallback.svg');
assert.equal(safeMediaSrc(`assets/${'a'.repeat(195)}.svg`, 'fallback.svg'), 'fallback.svg');
assert.equal(safeMediaSrc('data:image/svg+xml;base64,AAAA', 'fallback.svg'), 'fallback.svg');
assert.equal(safeMediaSrc('http://insecure.example/x.png', 'fallback.svg'), 'fallback.svg');

assert.equal(isPlaceholderFirebaseConfig(FIREBASE_CONFIG), true);
assert.equal(
  isPlaceholderFirebaseConfig({
    apiKey: 'demo-key-value',
    authDomain: 'my-app.firebaseapp.com',
    projectId: 'my-app',
  }),
  false,
);
assert.equal(
  getFirebaseCdnUrl('13.5.1', 'firebase-app'),
  'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js',
);
assert.throws(() => getFirebaseCdnUrl('13.5.1', 'evil-module'));

// admin-schema.js tests: slug truncation, explicit validation errors, and clamping
assert.equal(sanitizeSlug(`${'a'.repeat(63)}-b`, 'fallback'), 'a'.repeat(63));
assert.equal(sanitizeSlug('---', 'fallback'), 'fallback');
assert.equal(validateDraftForPublish(getDefaultContent()).ok, true);

for (const [label, mutate] of [
  ['http domain', (d) => { d.brand.domain = 'http://bad.example'; }],
  ['ipv4 domain', (d) => { d.brand.domain = 'https://127.0.0.1/'; }],
  ['bad cta href', (d) => { d.hero.primaryCtaHref = 'not-a-link'; }],
  ['blank headline', (d) => { d.hero.headline = '   '; }],
  ['bad email', (d) => { d.contact.email = 'hi' + '@' + '-bad.example'; }],
  ['bad web3forms key', (d) => { d.contact.web3formsKey = 'bad key!'; }],
]) {
  const bad = getDefaultContent();
  mutate(bad);
  const res = validateDraftForPublish(bad);
  assert.equal(res.ok, false, `expected validation failure for ${label}`);
  assert.ok(res.errors.length > 0, `expected error message for ${label}`);
}

const oversized = getDefaultContent();
oversized.services = Array.from({ length: 9 }, (_, i) => ({ id: `s-${i}`, icon: 'compass', title: `S${i}`, summary: '', duration: '', price: '' }));
oversized.about.paragraphs = Array.from({ length: 8 }, (_, i) => `P${i}`);
oversized.about.highlights = Array.from({ length: 7 }, (_, i) => ({ value: `${i}`, label: 'L' }));
oversized.testimonials = Array.from({ length: 7 }, (_, i) => ({ quote: 'Q', author: `A${i}`, role: 'R' }));
oversized.faqs = Array.from({ length: 12 }, (_, i) => ({ question: `Q${i}`, answer: 'A' }));
const clamped = normalizePayload(oversized);
assert.equal(clamped.services.length, REPEATER_LIMITS.services);
assert.equal(clamped.about.paragraphs.length, REPEATER_LIMITS.paragraphs);
assert.equal(clamped.about.highlights.length, REPEATER_LIMITS.highlights);
assert.equal(clamped.testimonials.length, REPEATER_LIMITS.testimonials);
assert.equal(clamped.faqs.length, REPEATER_LIMITS.faqs);
JS

echo "==> All checks passed!"
