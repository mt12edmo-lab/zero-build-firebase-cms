/**
 * CMS payload normalization, slug hygiene, and pre-publish validation.
 * Pure ES module with zero DOM dependencies so scripts/check.sh can unit-test it.
 * Keep limits synchronized with firestore.rules (no updatedBy field).
 */

import { getDefaultContent } from './default-content.js';
import { ICON_NAMES } from './icons.js';
import {
  MAX_RELATIVE_ASSET_LENGTH,
  SAFE_ANCHOR_RE,
  SAFE_EMAIL_RE,
  VALID_THEMES,
  deepMerge,
  safeHttpsUrl,
  safeMediaSrc,
} from './shared.js';

export const REPEATER_LIMITS = Object.freeze({
  services: 6,
  paragraphs: 6,
  highlights: 4,
  testimonials: 4,
  faqs: 8,
});

const ICON_SET = new Set(ICON_NAMES);
const WEB3FORMS_KEY_RE = /^[a-zA-Z0-9-]{0,120}$/;

function trimStr(value, maxLen) {
  return String(value || '').trim().slice(0, maxLen);
}

const trimList = (items, max, mapFn) => (Array.isArray(items) ? items : []).slice(0, max).map(mapFn);
const trimHeader = (s) => ({ eyebrow: trimStr(s.eyebrow, 60), title: trimStr(s.title, 120) });

/**
 * Normalizes an id or title into a lowercase hyphen-delimited slug (max 64 chars)
 * with leading/trailing hyphens stripped strictly after slicing.
 */
export function sanitizeSlug(value, fallback) {
  const cleaned = String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/, '');
  return cleaned || fallback;
}

function isValidHrefInput(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (SAFE_ANCHOR_RE.test(trimmed)) return true;
  const https = safeHttpsUrl(trimmed);
  return Boolean(https && https.length <= 500);
}

function isValidMediaInput(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return false;
  const resolved = safeMediaSrc(trimmed, '');
  if (!resolved) return false;
  if (resolved.startsWith('https://')) return resolved.length <= 500;
  if (resolved.startsWith('assets/')) return resolved.length <= MAX_RELATIVE_ASSET_LENGTH;
  return true;
}

/**
 * Normalizes draft content into the exact Firestore site/content schema.
 */
export function normalizePayload(source) {
  const base = deepMerge(getDefaultContent(), source);
  const paragraphs = trimList(base.about.paragraphs, REPEATER_LIMITS.paragraphs, (p) => trimStr(p, 1200)).filter(Boolean);
  const domain = safeHttpsUrl(base.brand.domain);

  return {
    schemaVersion: 1,
    theme: VALID_THEMES.has(base.theme) ? base.theme : 'light',
    brand: {
      name: trimStr(base.brand.name, 80) || 'Harborline Studio',
      tagline: trimStr(base.brand.tagline, 200),
      location: trimStr(base.brand.location, 80),
      domain: domain && domain.length <= 200 ? domain : 'https://harborline-demo.example',
      copyright: trimStr(base.brand.copyright, 80) || 'Harborline Studio',
    },
    hero: {
      eyebrow: trimStr(base.hero.eyebrow, 80),
      headline: trimStr(base.hero.headline, 160),
      subheadline: trimStr(base.hero.subheadline, 400),
      primaryCtaLabel: trimStr(base.hero.primaryCtaLabel, 50),
      primaryCtaHref: isValidHrefInput(base.hero.primaryCtaHref) ? String(base.hero.primaryCtaHref).trim() : '#contact',
      secondaryCtaLabel: trimStr(base.hero.secondaryCtaLabel, 50),
      secondaryCtaHref: isValidHrefInput(base.hero.secondaryCtaHref) ? String(base.hero.secondaryCtaHref).trim() : '#services',
      imageSrc: isValidMediaInput(base.hero.imageSrc) ? safeMediaSrc(base.hero.imageSrc, 'assets/hero-studio.svg') : 'assets/hero-studio.svg',
      imageAlt: trimStr(base.hero.imageAlt, 240),
    },
    servicesSection: { ...trimHeader(base.servicesSection), intro: trimStr(base.servicesSection.intro, 320) },
    services: trimList(base.services, REPEATER_LIMITS.services, (s, idx) => ({
      id: sanitizeSlug(s.id || s.title, `service-${idx + 1}`),
      icon: ICON_SET.has(s.icon) ? s.icon : 'compass',
      title: trimStr(s.title, 80) || `Service ${idx + 1}`,
      summary: trimStr(s.summary, 400),
      duration: trimStr(s.duration, 40),
      price: trimStr(s.price, 40),
    })),
    about: {
      eyebrow: trimStr(base.about.eyebrow, 60),
      title: trimStr(base.about.title, 140),
      paragraphs: paragraphs.length ? paragraphs : ['Add your studio overview here.'],
      highlights: trimList(base.about.highlights, REPEATER_LIMITS.highlights, (h) => ({
        value: trimStr(h.value, 32),
        label: trimStr(h.label, 80),
      })),
      imageSrc: isValidMediaInput(base.about.imageSrc) ? safeMediaSrc(base.about.imageSrc, 'assets/about-studio.svg') : 'assets/about-studio.svg',
      imageAlt: trimStr(base.about.imageAlt, 240),
    },
    testimonialsSection: trimHeader(base.testimonialsSection),
    testimonials: trimList(base.testimonials, REPEATER_LIMITS.testimonials, (t) => ({
      quote: trimStr(t.quote, 500),
      author: trimStr(t.author, 80),
      role: trimStr(t.role, 100),
    })),
    faqSection: trimHeader(base.faqSection),
    faqs: trimList(base.faqs, REPEATER_LIMITS.faqs, (f) => ({
      question: trimStr(f.question, 200),
      answer: trimStr(f.answer, 800),
    })),
    contact: {
      ...trimHeader(base.contact),
      intro: trimStr(base.contact.intro, 320),
      email: trimStr(base.contact.email, 254),
      hours: trimStr(base.contact.hours, 120),
      locationNote: trimStr(base.contact.locationNote, 160),
      submitLabel: trimStr(base.contact.submitLabel, 50) || 'Send inquiry',
      web3formsKey: trimStr(base.contact.web3formsKey, 120),
    },
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Validates raw user-entered fields before normalization so invalid inputs
 * surface explicit errors instead of silently falling back to defaults.
 */
export function validateDraftForPublish(source) {
  const base = deepMerge(getDefaultContent(), source);
  const errors = [];

  const headline = String(base.hero.headline || '').trim();
  if (!headline || headline.length > 160) {
    errors.push('Hero headline is required (max 160 characters).');
  }

  const rawDomain = String(base.brand.domain || '').trim();
  const parsedDomain = safeHttpsUrl(rawDomain);
  if (!parsedDomain || parsedDomain.length > 200) {
    errors.push('Canonical domain must be a valid public https:// URL (max 200 characters).');
  }

  if (!isValidHrefInput(base.hero.primaryCtaHref)) {
    errors.push('Primary button link must be a #section anchor or valid public https:// URL (max 500 characters).');
  }
  if (!isValidHrefInput(base.hero.secondaryCtaHref)) {
    errors.push('Secondary button link must be a #section anchor or valid public https:// URL (max 500 characters).');
  }
  if (!isValidMediaInput(base.hero.imageSrc)) {
    errors.push('Hero image must be a valid local asset (<= 200 chars), public https:// URL (<= 500 chars), or compressed WebP/JPEG/PNG data URL.');
  }
  if (!isValidMediaInput(base.about.imageSrc)) {
    errors.push('About image must be a valid local asset (<= 200 chars), public https:// URL (<= 500 chars), or compressed WebP/JPEG/PNG data URL.');
  }

  const email = String(base.contact.email || '').trim();
  if (!SAFE_EMAIL_RE.test(email) || email.length > 254) {
    errors.push('Enter a valid public contact email address.');
  }

  const key = String(base.contact.web3formsKey || '').trim();
  if (!WEB3FORMS_KEY_RE.test(key)) {
    errors.push('Web3Forms key must use letters, digits, or hyphens only (max 120 characters).');
  }

  if (errors.length) {
    return { ok: false, errors, payload: null };
  }
  return { ok: true, errors: [], payload: normalizePayload(base) };
}
