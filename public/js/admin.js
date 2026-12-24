/**
 * Admin CMS controller: auth gate, demo mode fallback, tabbed editors, and Firestore publish.
 * Authorization is enforced exclusively in firestore.rules (no hardcoded emails here).
 * Only writes updatedAt (never updatedBy).
 */

import {
  renderFaqsEditor,
  renderHighlightsEditor,
  renderServicesEditor,
  renderTestimonialsEditor,
} from './admin-editors.js';
import { bindMediaSlot } from './admin-media.js';
import { getDefaultContent } from './default-content.js';
import { ICON_NAMES } from './icons.js';
import {
  SAFE_EMAIL_RE,
  VALID_THEMES,
  clearDemoDraft,
  deepMerge,
  getFirebaseCdnUrl,
  loadFirebaseConfig,
  readDemoDraft,
  safeHref,
  safeHttpsUrl,
  safeMediaSrc,
  writeDemoDraft,
} from './shared.js';

const ICON_SET = new Set(ICON_NAMES);
let mode = 'demo';
let dirty = false;
let draft = getDefaultContent();
let fb = null;
let heroMediaSlot = null;
let aboutMediaSlot = null;

function $(id) {
  return document.getElementById(id);
}

function setDirty(nextDirty) {
  dirty = Boolean(nextDirty);
  const badge = $('unsaved-badge');
  if (badge) badge.hidden = !dirty;
}

function showToast(state, message) {
  const toast = $('admin-toast');
  if (!toast) return;
  toast.dataset.state = state;
  toast.textContent = message;
  toast.hidden = false;
}

function setAuthNote(state, message) {
  const note = $('auth-note');
  if (!note) return;
  note.dataset.state = state;
  note.textContent = message;
}

function setVal(id, value) {
  const input = $(id);
  if (input) input.value = value == null ? '' : String(value);
}

function trimStr(value, maxLen) {
  return String(value || '').trim().slice(0, maxLen);
}

function sanitizeSlug(value, fallback) {
  const cleaned = String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

const trimList = (items, max, mapFn) => (Array.isArray(items) ? items : []).slice(0, max).map(mapFn);
const trimHeader = (s) => ({ eyebrow: trimStr(s.eyebrow, 60), title: trimStr(s.title, 120) });
const clampHref = (v, fb) => { const h = safeHref(v); return h === '#' || h.length > 500 ? fb : h; };
const clampMedia = (v, fb) => { const m = safeMediaSrc(v, fb); return m.startsWith('https://') && m.length > 500 ? fb : m; };

function normalizePayload(source) {
  const base = deepMerge(getDefaultContent(), source);
  const paragraphs = trimList(base.about.paragraphs, 6, (p) => trimStr(p, 1200)).filter(Boolean);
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
      primaryCtaHref: clampHref(base.hero.primaryCtaHref, '#contact'),
      secondaryCtaLabel: trimStr(base.hero.secondaryCtaLabel, 50),
      secondaryCtaHref: clampHref(base.hero.secondaryCtaHref, '#services'),
      imageSrc: clampMedia(base.hero.imageSrc, 'assets/hero-studio.svg'),
      imageAlt: trimStr(base.hero.imageAlt, 240),
    },
    servicesSection: { ...trimHeader(base.servicesSection), intro: trimStr(base.servicesSection.intro, 320) },
    services: trimList(base.services, 8, (s, idx) => ({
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
      highlights: trimList(base.about.highlights, 6, (h) => ({ value: trimStr(h.value, 32), label: trimStr(h.label, 80) })),
      imageSrc: clampMedia(base.about.imageSrc, 'assets/about-studio.svg'),
      imageAlt: trimStr(base.about.imageAlt, 240),
    },
    testimonialsSection: trimHeader(base.testimonialsSection),
    testimonials: trimList(base.testimonials, 6, (t) => ({
      quote: trimStr(t.quote, 500),
      author: trimStr(t.author, 80),
      role: trimStr(t.role, 100),
    })),
    faqSection: trimHeader(base.faqSection),
    faqs: trimList(base.faqs, 12, (f) => ({ question: trimStr(f.question, 200), answer: trimStr(f.answer, 800) })),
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

function hydrateRepeaters() {
  const bind = (id, path, renderFn) => {
    renderFn($(id), getPath(draft, path), (next, rerender) => {
      setPath(draft, path, next);
      setDirty(true);
      if (rerender) hydrateRepeaters();
    });
  };
  bind('services-editor', 'services', renderServicesEditor);
  bind('highlights-editor', 'about.highlights', renderHighlightsEditor);
  bind('testimonials-editor', 'testimonials', renderTestimonialsEditor);
  bind('faqs-editor', 'faqs', renderFaqsEditor);
}

const STATIC_FIELDS = [
  ['field-theme', 'theme', 'theme'],
  ['field-brand-name', 'brand.name'],
  ['field-brand-tagline', 'brand.tagline'],
  ['field-brand-location', 'brand.location'],
  ['field-brand-domain', 'brand.domain'],
  ['field-brand-copyright', 'brand.copyright'],
  ['field-hero-eyebrow', 'hero.eyebrow'],
  ['field-hero-headline', 'hero.headline'],
  ['field-hero-subheadline', 'hero.subheadline'],
  ['field-hero-primary-label', 'hero.primaryCtaLabel'],
  ['field-hero-primary-href', 'hero.primaryCtaHref'],
  ['field-hero-secondary-label', 'hero.secondaryCtaLabel'],
  ['field-hero-secondary-href', 'hero.secondaryCtaHref'],
  ['field-hero-image-alt', 'hero.imageAlt'],
  ['field-about-eyebrow', 'about.eyebrow'],
  ['field-about-title', 'about.title'],
  ['field-about-paragraphs', 'about.paragraphs', 'paragraphs'],
  ['field-about-image-alt', 'about.imageAlt'],
  ['field-services-eyebrow', 'servicesSection.eyebrow'],
  ['field-services-title', 'servicesSection.title'],
  ['field-services-intro', 'servicesSection.intro'],
  ['field-testimonials-eyebrow', 'testimonialsSection.eyebrow'],
  ['field-testimonials-title', 'testimonialsSection.title'],
  ['field-faq-eyebrow', 'faqSection.eyebrow'],
  ['field-faq-title', 'faqSection.title'],
  ['field-contact-eyebrow', 'contact.eyebrow'],
  ['field-contact-title', 'contact.title'],
  ['field-contact-intro', 'contact.intro'],
  ['field-contact-email', 'contact.email'],
  ['field-contact-hours', 'contact.hours'],
  ['field-contact-location', 'contact.locationNote'],
  ['field-contact-submit-label', 'contact.submitLabel'],
  ['field-contact-web3forms', 'contact.web3formsKey'],
];

function getPath(obj, path) {
  return path.split('.').reduce((acc, key) => (acc ? acc[key] : undefined), obj);
}

function setPath(obj, path, value) {
  const parts = path.split('.');
  const last = parts.pop();
  const target = parts.reduce((acc, key) => acc[key], obj);
  target[last] = value;
}

function hydrateForm(content) {
  document.documentElement.dataset.theme = VALID_THEMES.has(content.theme) ? content.theme : 'light';
  for (const [id, path, kind] of STATIC_FIELDS) {
    const raw = getPath(content, path);
    setVal(id, kind === 'paragraphs' ? (Array.isArray(raw) ? raw.join('\n\n') : '') : raw);
  }
  hydrateRepeaters();
  if (heroMediaSlot) heroMediaSlot.refresh();
  if (aboutMediaSlot) aboutMediaSlot.refresh();
}

function bindStaticFields() {
  for (const [id, path, kind] of STATIC_FIELDS) {
    const input = $(id);
    if (!input) continue;
    const evt = input.tagName === 'SELECT' ? 'change' : 'input';
    input.addEventListener(evt, () => {
      if (kind === 'theme') {
        const nextTheme = VALID_THEMES.has(input.value) ? input.value : 'light';
        setPath(draft, path, nextTheme);
        document.documentElement.dataset.theme = nextTheme;
      } else if (kind === 'paragraphs') {
        const list = input.value.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).slice(0, 6);
        setPath(draft, path, list);
      } else {
        setPath(draft, path, input.value);
      }
      setDirty(true);
    });
  }
}

function initTabs() {
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const targetId = tab.getAttribute('aria-controls');
      tabs.forEach((t) => {
        const selected = t === tab;
        t.setAttribute('aria-selected', String(selected));
        const panel = $(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !selected;
      });
      const activePanel = $(targetId);
      if (activePanel) activePanel.focus?.();
    });
  });
}

function enterEditor(activeMode) {
  mode = activeMode;
  $('auth-gate').hidden = true;
  $('admin-app').hidden = false;

  const pill = $('mode-pill');
  pill.dataset.mode = activeMode;
  pill.textContent = activeMode === 'firebase' ? 'Live Firebase' : 'Demo Mode';
  $('publish-btn').textContent = activeMode === 'firebase' ? 'Publish live' : 'Save demo preview';
  $('signout-btn').textContent = activeMode === 'firebase' ? 'Sign out' : 'Exit demo';
  hydrateForm(draft);
}

async function publishDraft() {
  const payload = normalizePayload(draft);
  if (!payload.hero.headline) return showToast('error', 'Hero headline is required.');
  if (!SAFE_EMAIL_RE.test(payload.contact.email)) return showToast('error', 'Enter a valid public contact email.');
  if (!/^[a-zA-Z0-9-]*$/.test(payload.contact.web3formsKey)) return showToast('error', 'Web3Forms key must use letters, digits, or hyphens only.');
  const btn = $('publish-btn');
  btn.disabled = true;

  try {
    if (mode === 'demo') {
      const ok = writeDemoDraft(payload);
      if (!ok) throw new Error('Browser storage is unavailable.');
      draft = payload;
      setDirty(false);
      showToast('success', 'Saved to local browser preview. Open Preview Site to see changes.');
      return;
    }

    const { db, fsMod } = fb;
    await fsMod.setDoc(fsMod.doc(db, 'site', 'content'), {
      ...payload,
      updatedAt: fsMod.serverTimestamp(),
    });
    draft = payload;
    setDirty(false);
    showToast('success', 'Published live to Firestore site/content.');
  } catch (err) {
    const code = err && err.code ? String(err.code) : '';
    const msg = code === 'permission-denied'
      ? 'Permission denied. Confirm your signed-in Google email is listed in firestore.rules and all fields meet validation limits.'
      : (err instanceof Error ? err.message : 'Unable to save content.');
    showToast('error', msg);
  } finally {
    btn.disabled = false;
  }
}

function initJsonTools() {
  $('export-json-btn').addEventListener('click', () => {
    const payload = normalizePayload(draft);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'site-content.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('info', 'Exported site-content.json.');
  });

  $('import-json-input').addEventListener('change', async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      draft = deepMerge(getDefaultContent(), parsed);
      hydrateForm(draft);
      setDirty(true);
      showToast('info', 'JSON imported into editor draft. Save or publish to apply.');
    } catch {
      showToast('error', 'Could not parse JSON file. Please provide valid site content JSON.');
    } finally {
      event.target.value = '';
    }
  });

  $('reset-defaults-btn').addEventListener('click', () => {
    draft = getDefaultContent();
    if (mode === 'demo') clearDemoDraft();
    hydrateForm(draft);
    setDirty(false);
    showToast('info', 'Reset to default Harborline Studio demo content.');
  });
}

async function initFirebaseMode(cfgState) {
  const appMod = await import(getFirebaseCdnUrl(cfgState.sdkVersion, 'firebase-app'));
  const authMod = await import(getFirebaseCdnUrl(cfgState.sdkVersion, 'firebase-auth'));
  const fsMod = await import(getFirebaseCdnUrl(cfgState.sdkVersion, 'firebase-firestore'));
  const app = appMod.initializeApp(cfgState.config);
  const auth = authMod.getAuth(app);
  const db = fsMod.getFirestore(app);
  fb = { auth, db, authMod, fsMod };

  $('google-signin-btn').hidden = false;
  $('demo-launch-btn').hidden = true;
  setAuthNote('info', 'Sign in with an allowlisted Google account from firestore.rules.');

  $('google-signin-btn').addEventListener('click', async () => {
    try {
      const provider = new authMod.GoogleAuthProvider();
      await authMod.signInWithPopup(auth, provider);
    } catch (err) {
      setAuthNote('error', err instanceof Error ? err.message : 'Sign-in failed.');
    }
  });

  authMod.onAuthStateChanged(auth, async (user) => {
    if (!user) {
      $('admin-app').hidden = true;
      $('auth-gate').hidden = false;
      return;
    }
    try {
      const snap = await fsMod.getDoc(fsMod.doc(db, 'site', 'content'));
      draft = snap.exists() ? deepMerge(getDefaultContent(), snap.data()) : getDefaultContent();
      setDirty(false);
      enterEditor('firebase');
    } catch {
      setAuthNote('error', 'Signed in, but could not load Firestore content. Check rules and network.');
    }
  });
}

async function boot() {
  initTabs();
  bindStaticFields();
  initJsonTools();

  heroMediaSlot = bindMediaSlot({
    inputEl: $('hero-media-input'),
    previewEl: $('hero-media-preview'),
    metaEl: $('hero-media-meta'),
    resetBtn: $('hero-media-reset'),
    defaultSrc: 'assets/hero-studio.svg',
    getValue: () => draft.hero.imageSrc,
    onChange: (val) => { draft.hero.imageSrc = val; setDirty(true); },
    onStatus: showToast,
  });

  aboutMediaSlot = bindMediaSlot({
    inputEl: $('about-media-input'),
    previewEl: $('about-media-preview'),
    metaEl: $('about-media-meta'),
    resetBtn: $('about-media-reset'),
    defaultSrc: 'assets/about-studio.svg',
    getValue: () => draft.about.imageSrc,
    onChange: (val) => { draft.about.imageSrc = val; setDirty(true); },
    onStatus: showToast,
  });

  $('publish-btn').addEventListener('click', publishDraft);
  $('signout-btn').addEventListener('click', async () => {
    if (mode === 'firebase' && fb) {
      await fb.authMod.signOut(fb.auth);
    }
    $('admin-app').hidden = true;
    $('auth-gate').hidden = false;
  });

  const cfgState = await loadFirebaseConfig();
  if (cfgState.configured) {
    try {
      await initFirebaseMode(cfgState);
      return;
    } catch {
      setAuthNote('error', 'Could not initialize Firebase SDK. Falling back to offline demo mode.');
    }
  }

  $('google-signin-btn').hidden = true;
  $('demo-launch-btn').hidden = false;
  $('demo-launch-btn').addEventListener('click', () => {
    const saved = readDemoDraft();
    draft = saved ? deepMerge(getDefaultContent(), saved) : getDefaultContent();
    setDirty(false);
    enterEditor('demo');
    showToast('info', 'Offline demo mode active. Changes save to browser localStorage.');
  });
}

boot();
