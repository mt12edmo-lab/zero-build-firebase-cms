#!/usr/bin/env bash
# Interactive adopter bootstrap for zero-build-firebase-cms.
# Generates gitignored .firebaserc and public/js/firebase-config.js, updates
# firestore.rules, HTML meta tags, robots.txt, and sitemap.xml.

set -euo pipefail

PROJECT_ID=""
DOMAIN=""
ADMIN_EMAIL=""
API_KEY=""
MESSAGING_SENDER_ID=""
APP_ID=""
DRY_RUN="0"

usage() {
  cat <<'EOF'
Usage: bash scripts/init.sh [options]

Options:
  --project-id <id>             Firebase project ID (lowercase, 6-30 chars)
  --domain <https://...>        Canonical site domain (no trailing slash needed)
  --admin-email <email>         Verified Google account email allowed in firestore.rules
  --api-key <key>               Optional Firebase Web App apiKey
  --messaging-sender-id <id>    Optional Firebase messagingSenderId
  --app-id <id>                 Optional Firebase appId
  --dry-run                     Validate inputs and preview changes without writing files
  -h, --help                    Show this help message

Any omitted required option will be prompted interactively.
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --project-id)
      [[ $# -ge 2 ]] || { echo "Missing value for --project-id" >&2; exit 2; }
      PROJECT_ID="$2"
      shift 2
      ;;
    --domain)
      [[ $# -ge 2 ]] || { echo "Missing value for --domain" >&2; exit 2; }
      DOMAIN="$2"
      shift 2
      ;;
    --admin-email)
      [[ $# -ge 2 ]] || { echo "Missing value for --admin-email" >&2; exit 2; }
      ADMIN_EMAIL="$2"
      shift 2
      ;;
    --api-key)
      [[ $# -ge 2 ]] || { echo "Missing value for --api-key" >&2; exit 2; }
      API_KEY="$2"
      shift 2
      ;;
    --messaging-sender-id)
      [[ $# -ge 2 ]] || { echo "Missing value for --messaging-sender-id" >&2; exit 2; }
      MESSAGING_SENDER_ID="$2"
      shift 2
      ;;
    --app-id)
      [[ $# -ge 2 ]] || { echo "Missing value for --app-id" >&2; exit 2; }
      APP_ID="$2"
      shift 2
      ;;
    --dry-run)
      DRY_RUN="1"
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

prompt_if_empty() {
  local current="$1"
  local label="$2"
  local required="$3"
  if [[ -n "$current" ]]; then
    printf '%s' "$current"
    return
  fi
  if [[ ! -t 0 ]]; then
    if [[ "$required" == "1" ]]; then
      echo "Missing required option: $label (pass flags when running non-interactively)" >&2
      exit 2
    fi
    printf ''
    return
  fi
  local value=""
  read -r -p "$label: " value
  printf '%s' "$value"
}

PROJECT_ID="$(prompt_if_empty "$PROJECT_ID" "Firebase project ID" "1")"
DOMAIN="$(prompt_if_empty "$DOMAIN" "Canonical HTTPS domain (e.g. https://studio.example)" "1")"
ADMIN_EMAIL="$(prompt_if_empty "$ADMIN_EMAIL" "Verified admin Google email" "1")"

if [[ -t 0 ]]; then
  if [[ -z "$API_KEY" ]]; then
    read -r -p "Firebase Web App apiKey (optional, press Enter to leave placeholder): " API_KEY
  fi
  if [[ -z "$MESSAGING_SENDER_ID" ]]; then
    read -r -p "Firebase messagingSenderId (optional, press Enter to skip): " MESSAGING_SENDER_ID
  fi
  if [[ -z "$APP_ID" ]]; then
    read -r -p "Firebase appId (optional, press Enter to skip): " APP_ID
  fi
fi

INIT_PROJECT_ID="$PROJECT_ID" \
INIT_DOMAIN="$DOMAIN" \
INIT_ADMIN_EMAIL="$ADMIN_EMAIL" \
INIT_API_KEY="$API_KEY" \
INIT_SENDER_ID="$MESSAGING_SENDER_ID" \
INIT_APP_ID="$APP_ID" \
INIT_DRY_RUN="$DRY_RUN" \
python3 - <<'PY'
import datetime
import json
import os
import pathlib
import re
import sys
import urllib.parse

project_id = os.environ["INIT_PROJECT_ID"].strip()
domain_raw = os.environ["INIT_DOMAIN"].strip().rstrip("/")
admin_email = os.environ["INIT_ADMIN_EMAIL"].strip().lower()
api_key = os.environ["INIT_API_KEY"].strip()
sender_id = os.environ["INIT_SENDER_ID"].strip()
app_id = os.environ["INIT_APP_ID"].strip()
dry_run = os.environ["INIT_DRY_RUN"] == "1"

if not re.fullmatch(r"[a-z][a-z0-9-]{4,28}[a-z0-9]", project_id):
    sys.exit(f"Invalid --project-id: {project_id!r} (expected 6-30 chars, lowercase letters/digits/hyphens)")

parsed = urllib.parse.urlparse(domain_raw)
if parsed.scheme != "https" or not parsed.netloc or parsed.path or parsed.query or parsed.fragment:
    sys.exit(f"Invalid --domain: {domain_raw!r} (expected bare origin like https://example.com)")
domain = f"https://{parsed.netloc}"

if not re.fullmatch(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}", admin_email):
    sys.exit(f"Invalid --admin-email: {admin_email!r}")

root = pathlib.Path(".")
today = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")

# 1. .firebaserc (gitignored)
firebaserc_content = json.dumps({"projects": {"default": project_id}}, indent=2) + "\n"

# 2. public/js/firebase-config.js (gitignored)
cfg_tpl = (root / "public/js/firebase-config.example.js").read_text(encoding="utf-8")
cfg_out = cfg_tpl.replace("your-firebase-project-id", project_id)
if api_key:
    cfg_out = cfg_out.replace("YOUR_FIREBASE_API_KEY", api_key)
if sender_id:
    cfg_out = cfg_out.replace("000000000000", sender_id)
if app_id:
    cfg_out = cfg_out.replace("1:000000000000:web:0000000000000000000000", app_id)

# 3. firestore.rules
rules_path = root / "firestore.rules"
rules_in = rules_path.read_text(encoding="utf-8")
rules_out = rules_in.replace("'admin@example.com'", f"'{admin_email}'")
if rules_out == rules_in:
    print("Note: placeholder 'admin@example.com' not found in firestore.rules (left unchanged).")

# 4. HTML meta tag & canonical domain updates
html_targets = [root / "public/index.html", root / "public/admin.html"]
html_updates = {}
for hp in html_targets:
    raw = hp.read_text(encoding="utf-8")
    updated = raw.replace(
        '<meta name="cms-firebase-config" content="./js/firebase-config.example.js">',
        '<meta name="cms-firebase-config" content="./js/firebase-config.js">',
    ).replace("https://harborline-demo.example", domain)
    html_updates[hp] = updated

# 5. public/404.html root-relative links for root Firebase Hosting
not_found_path = root / "public/404.html"
not_found_out = not_found_path.read_text(encoding="utf-8")
for old, new in [
    ('href="assets/favicon.svg"', 'href="/assets/favicon.svg"'),
    ('src="assets/favicon.svg"', 'src="/assets/favicon.svg"'),
    ('href="css/tokens.css?v=1"', 'href="/css/tokens.css?v=1"'),
    ('href="css/layout.css?v=1"', 'href="/css/layout.css?v=1"'),
    ('href="./"', 'href="/"'),
    ('href="./#services"', 'href="/#services"'),
    ('href="./#about"', 'href="/#about"'),
    ('href="./#contact"', 'href="/#contact"'),
    ('href="admin.html"', 'href="/admin.html"'),
]:
    not_found_out = not_found_out.replace(old, new)

# 6. robots.txt and sitemap.xml
robots_path = root / "public/robots.txt"
robots_out = robots_path.read_text(encoding="utf-8").replace("https://harborline-demo.example", domain)

sitemap_path = root / "public/sitemap.xml"
sitemap_out = sitemap_path.read_text(encoding="utf-8").replace("https://harborline-demo.example", domain)
sitemap_out = re.sub(r"<lastmod>\d{4}-\d{2}-\d{2}</lastmod>", f"<lastmod>{today}</lastmod>", sitemap_out)

actions = [
    (root / ".firebaserc", firebaserc_content, "write gitignored project mapping"),
    (root / "public/js/firebase-config.js", cfg_out, "write gitignored Firebase Web config"),
    (rules_path, rules_out, f"set admin email allowlist to {admin_email}"),
    (robots_path, robots_out, f"update sitemap URL to {domain}"),
    (sitemap_path, sitemap_out, f"update canonical URL to {domain} and lastmod to {today}"),
    (not_found_path, not_found_out, "rewrite 404.html links to root-relative paths"),
]
for hp, content in html_updates.items():
    actions.append((hp, content, "switch meta config path and canonical domain"))

if dry_run:
    print("Dry run — no files were written. Planned updates:")
    for path, _, desc in actions:
        print(f"  - {path}: {desc}")
    sys.exit(0)

for path, content, desc in actions:
    path.write_text(content, encoding="utf-8")
    print(f"Updated {path}: {desc}")

print("\nInitialization complete.")
print("Next steps:")
if not api_key:
    print("  1. Paste your Firebase Web App apiKey, messagingSenderId, and appId into public/js/firebase-config.js.")
print("  2. Replace demo copy in public/js/default-content.js and examples/sample-content.json (or publish via /admin).")
print("  3. Run: bash scripts/check.sh --adopter")
print("  4. Review git diff (confirm .firebaserc and public/js/firebase-config.js remain untracked), then deploy.")
PY
