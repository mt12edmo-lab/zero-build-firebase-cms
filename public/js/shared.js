/**
 * Shared security, merging, URL validation, and Firebase config helpers.
 * Zero external dependencies; safe for browser ES modules and Node tests.
 */

export const BLOCKED_MERGE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// Strictly disallow SVG data URLs to prevent script-bearing uploads.
export const SAFE_DATA_IMAGE_RE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/;
export const SAFE_RELATIVE_ASSET_RE = /^assets\/[a-zA-Z0-9][a-zA-Z0-9._-]*\.(svg|webp|jpg|jpeg|png)$/;
export const SAFE_ANCHOR_RE = /^#[a-zA-Z0-9_-]+$/;
export const SAFE_EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
export const SAFE_HTTPS_URL_RE = /^https:\/\/([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+([a-zA-Z]{2,}|xn--[a-zA-Z0-9-]+)(:([1-9][0-9]{0,3}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5]))?(\/[^\x00-\x20\x7f"<>]*)?$/;
export const MAX_RELATIVE_ASSET_LENGTH = 200;
export const MAX_DATA_IMAGE_LENGTH = 220000;
export const DEMO_STORAGE_KEY = 'harborline_cms_demo_draft_v1';
export const VALID_THEMES = new Set(['light', 'warm']);
export const DEFAULT_SDK_VERSION = '13.5.1';

const SDK_VERSION_RE = /^\d+\.\d+\.\d+$/;
const ALLOWED_FIREBASE_MODULES = new Set([
  'firebase-app',
  'firebase-firestore',
  'firebase-auth',
]);
const ALLOWED_CONFIG_SPECIFIERS = new Map([
  ['./js/firebase-config.js', './firebase-config.js'],
  ['./js/firebase-config.example.js', './firebase-config.example.js'],
]);

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function cloneValue(value) {
  if (Array.isArray(value)) {
    return value.map((item) => cloneValue(item));
  }
  if (isPlainObject(value)) {
    const out = {};
    for (const key of Object.keys(value)) {
      if (BLOCKED_MERGE_KEYS.has(key)) continue;
      out[key] = cloneValue(value[key]);
    }
    return out;
  }
  return value;
}

/**
 * Deeply merges plain objects without mutating inputs or allowing prototype pollution.
 * Arrays are replaced with deep-cloned copies rather than concatenated.
 */
export function deepMerge(target, source) {
  const base = isPlainObject(target) ? cloneValue(target) : {};
  if (!isPlainObject(source)) {
    return base;
  }
  for (const key of Object.keys(source)) {
    if (BLOCKED_MERGE_KEYS.has(key)) continue;
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
    const incoming = source[key];
    if (incoming === undefined) continue;
    if (isPlainObject(incoming) && isPlainObject(base[key])) {
      base[key] = deepMerge(base[key], incoming);
    } else {
      base[key] = cloneValue(incoming);
    }
  }
  return base;
}

/**
 * Parses a URL and returns its canonical href strictly for https: URLs.
 */
export function safeHttpsUrl(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || !SAFE_HTTPS_URL_RE.test(trimmed)) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    return SAFE_HTTPS_URL_RE.test(parsed.href) ? parsed.href : '';
  } catch {
    return '';
  }
}

/**
 * Allows only simple same-page hash anchors or validated https: URLs.
 */
export function safeHref(value) {
  if (typeof value !== 'string') return '#';
  const trimmed = value.trim();
  if (SAFE_ANCHOR_RE.test(trimmed)) return trimmed;
  return safeHttpsUrl(trimmed) || '#';
}

/**
 * Validates image src values against raster data URLs, local assets/, or https:.
 */
export function safeMediaSrc(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (SAFE_DATA_IMAGE_RE.test(trimmed) && trimmed.length <= MAX_DATA_IMAGE_LENGTH) {
    return trimmed;
  }
  if (
    trimmed.length <= MAX_RELATIVE_ASSET_LENGTH &&
    !trimmed.includes('..') &&
    SAFE_RELATIVE_ASSET_RE.test(trimmed)
  ) {
    return trimmed;
  }
  return safeHttpsUrl(trimmed) || fallback;
}

/**
 * Returns true if a Firebase config object is missing required fields or uses placeholders.
 */
export function isPlaceholderFirebaseConfig(cfg) {
  if (!isPlainObject(cfg)) return true;
  const required = ['apiKey', 'authDomain', 'projectId'];
  for (const key of required) {
    const val = typeof cfg[key] === 'string' ? cfg[key].trim() : '';
    if (!val) return true;
    if (
      val.includes('YOUR_') ||
      val.includes('your-firebase-project-id') ||
      val.includes('your-project-id') ||
      val.toLowerCase().includes('example')
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Builds an allowlisted Firebase CDN ES module URL.
 */
export function getFirebaseCdnUrl(sdkVersion, moduleName) {
  const version = SDK_VERSION_RE.test(sdkVersion || '') ? sdkVersion : DEFAULT_SDK_VERSION;
  if (!ALLOWED_FIREBASE_MODULES.has(moduleName)) {
    throw new Error(`Unsupported Firebase module: ${moduleName}`);
  }
  return `https://www.gstatic.com/firebasejs/${version}/${moduleName}.js`;
}

/**
 * Loads Firebase config from the meta-declared allowlisted module.
 * Fresh clones point at firebase-config.example.js for zero-404 offline demo mode.
 */
export async function loadFirebaseConfig() {
  const meta =
    typeof document !== 'undefined'
      ? document.querySelector('meta[name="cms-firebase-config"]')
      : null;
  const requested = meta ? (meta.getAttribute('content') || '').trim() : '';
  const specifier = ALLOWED_CONFIG_SPECIFIERS.get(requested) || './firebase-config.example.js';

  try {
    const mod = await import(specifier);
    const sdkVersion = SDK_VERSION_RE.test(mod.FIREBASE_SDK_VERSION || '')
      ? mod.FIREBASE_SDK_VERSION
      : DEFAULT_SDK_VERSION;
    const cfg = mod.FIREBASE_CONFIG;
    if (isPlaceholderFirebaseConfig(cfg)) {
      return { configured: false, config: null, sdkVersion };
    }
    return { configured: true, config: cfg, sdkVersion };
  } catch (error) {
    return { configured: false, config: null, sdkVersion: DEFAULT_SDK_VERSION, error };
  }
}

export function readDemoDraft() {
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isPlainObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeDemoDraft(data) {
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearDemoDraft() {
  try {
    window.localStorage.removeItem(DEMO_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
