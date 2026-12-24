/**
 * Public site hydration, theme switching, safe DOM renderers, and boot sequence.
 * Uses textContent and createElement only (no HTML string injection).
 */

import { initBookingForm } from './booking-form.js';
import { DEFAULT_CONTENT, getDefaultContent } from './default-content.js';
import { createIcon } from './icons.js';
import {
  SAFE_EMAIL_RE,
  VALID_THEMES,
  deepMerge,
  getFirebaseCdnUrl,
  loadFirebaseConfig,
  readDemoDraft,
  safeHref,
  safeMediaSrc,
} from './shared.js';

let currentContent = getDefaultContent();

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value == null ? '' : String(value);
}

function clearChildren(el) {
  while (el.firstChild) {
    el.removeChild(el.firstChild);
  }
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = String(text);
  return el;
}

function applyTheme(theme) {
  const resolved = VALID_THEMES.has(theme) ? theme : 'light';
  document.documentElement.dataset.theme = resolved;
  const toggleBtn = document.getElementById('theme-toggle');
  if (toggleBtn) {
    const isWarm = resolved === 'warm';
    toggleBtn.setAttribute('aria-pressed', String(isWarm));
    const label = toggleBtn.querySelector('[data-theme-label]');
    if (label) label.textContent = isWarm ? 'Warm theme' : 'Light theme';
  }
}

function renderBrand(content) {
  const brand = content.brand || {};
  const name = brand.name || 'Harborline Studio';
  setText('header-brand-name', name);
  setText('drawer-brand-name', name);
  setText('footer-brand-name', name);
  setText('footer-tagline', brand.tagline || '');
  setText('footer-location', brand.location || '');
  const year = new Date().getFullYear();
  setText('footer-copy', `\u00A9 ${year} ${brand.copyright || name}`);
  document.title = `${name} \u2014 ${content.hero?.eyebrow || 'Zero-build website'}`;
}

function renderHero(content) {
  const hero = content.hero || {};
  setText('hero-eyebrow', hero.eyebrow || '');
  setText('hero-headline', hero.headline || '');
  setText('hero-subheadline', hero.subheadline || '');

  const primary = document.getElementById('hero-primary-cta');
  if (primary) {
    primary.textContent = hero.primaryCtaLabel || 'Contact';
    primary.setAttribute('href', safeHref(hero.primaryCtaHref || '#contact'));
  }

  const secondary = document.getElementById('hero-secondary-cta');
  if (secondary) {
    secondary.textContent = hero.secondaryCtaLabel || 'Services';
    secondary.setAttribute('href', safeHref(hero.secondaryCtaHref || '#services'));
  }

  const img = document.getElementById('hero-image');
  if (img) {
    img.setAttribute('src', safeMediaSrc(hero.imageSrc, 'assets/hero-studio.svg'));
    img.setAttribute('alt', hero.imageAlt || '');
  }
}

function renderServices(content) {
  const section = content.servicesSection || {};
  setText('services-eyebrow', section.eyebrow || '');
  setText('services-title', section.title || '');
  setText('services-intro', section.intro || '');

  const grid = document.getElementById('services-grid');
  const select = document.getElementById('contact-service');
  const items = Array.isArray(content.services) ? content.services : [];

  if (grid) {
    clearChildren(grid);
    for (const item of items) {
      const card = createEl('article', 'service-card');
      const iconWrap = createEl('div', 'service-icon');
      iconWrap.appendChild(createIcon(item.icon || 'compass'));
      card.appendChild(iconWrap);
      card.appendChild(createEl('h3', '', item.title || 'Service'));
      card.appendChild(createEl('p', '', item.summary || ''));

      const meta = createEl('div', 'service-meta');
      meta.appendChild(createEl('span', '', item.duration || ''));
      meta.appendChild(createEl('span', 'service-price', item.price || ''));
      card.appendChild(meta);
      grid.appendChild(card);
    }
  }

  if (select) {
    const previous = select.value;
    clearChildren(select);
    const placeholder = createEl('option', '', 'Select a topic (optional)');
    placeholder.setAttribute('value', '');
    select.appendChild(placeholder);
    for (const item of items) {
      const title = String(item.title || '').trim();
      if (!title) continue;
      const opt = createEl('option', '', title);
      opt.setAttribute('value', title);
      select.appendChild(opt);
    }
    if (previous) select.value = previous;
  }
}

function renderAbout(content) {
  const about = content.about || {};
  setText('about-eyebrow', about.eyebrow || '');
  setText('about-title', about.title || '');

  const img = document.getElementById('about-image');
  if (img) {
    img.setAttribute('src', safeMediaSrc(about.imageSrc, 'assets/about-studio.svg'));
    img.setAttribute('alt', about.imageAlt || '');
  }

  const paraWrap = document.getElementById('about-paragraphs');
  if (paraWrap) {
    clearChildren(paraWrap);
    const paragraphs = Array.isArray(about.paragraphs) ? about.paragraphs : [];
    for (const text of paragraphs) {
      if (!String(text || '').trim()) continue;
      paraWrap.appendChild(createEl('p', '', text));
    }
  }

  const highlightsWrap = document.getElementById('about-highlights');
  if (highlightsWrap) {
    clearChildren(highlightsWrap);
    const highlights = Array.isArray(about.highlights) ? about.highlights : [];
    for (const entry of highlights) {
      const item = createEl('div', 'highlight-item');
      item.appendChild(createEl('span', 'highlight-value', entry.value || ''));
      item.appendChild(createEl('span', 'highlight-label', entry.label || ''));
      highlightsWrap.appendChild(item);
    }
  }
}

function renderTestimonials(content) {
  const section = content.testimonialsSection || {};
  setText('testimonials-eyebrow', section.eyebrow || '');
  setText('testimonials-title', section.title || '');

  const grid = document.getElementById('testimonials-grid');
  if (!grid) return;
  clearChildren(grid);

  const items = Array.isArray(content.testimonials) ? content.testimonials : [];
  for (const entry of items) {
    const figure = createEl('figure', 'testimonial-card');
    const quote = createEl('blockquote', '', `\u201C${entry.quote || ''}\u201D`);
    const caption = createEl('figcaption');
    caption.appendChild(createEl('strong', '', entry.author || ''));
    caption.appendChild(createEl('span', '', entry.role || ''));
    figure.appendChild(quote);
    figure.appendChild(caption);
    grid.appendChild(figure);
  }
}

function renderFaqs(content) {
  const section = content.faqSection || {};
  setText('faq-eyebrow', section.eyebrow || '');
  setText('faq-title', section.title || '');

  const list = document.getElementById('faq-list');
  if (!list) return;
  clearChildren(list);

  const items = Array.isArray(content.faqs) ? content.faqs : [];
  for (const entry of items) {
    const details = createEl('details', 'faq-item');
    details.appendChild(createEl('summary', '', entry.question || ''));
    details.appendChild(createEl('p', 'faq-answer', entry.answer || ''));
    list.appendChild(details);
  }
}

function renderContact(content) {
  const contact = content.contact || {};
  setText('contact-eyebrow', contact.eyebrow || '');
  setText('contact-title', contact.title || '');
  setText('contact-intro', contact.intro || '');
  setText('contact-hours', contact.hours || '');
  setText('contact-location', contact.locationNote || '');
  setText('contact-submit-btn', contact.submitLabel || 'Send inquiry');

  const emailLink = document.getElementById('contact-email');
  if (emailLink) {
    const email = String(contact.email || '').trim();
    if (SAFE_EMAIL_RE.test(email)) {
      emailLink.textContent = email;
      emailLink.setAttribute('href', `mailto:${email}`);
    } else {
      emailLink.textContent = email || DEFAULT_CONTENT.contact.email;
      emailLink.setAttribute('href', '#contact');
    }
  }
}

function renderAll(content) {
  applyTheme(content.theme);
  renderBrand(content);
  renderHero(content);
  renderServices(content);
  renderAbout(content);
  renderTestimonials(content);
  renderFaqs(content);
  renderContact(content);
}

function initDrawer() {
  const openBtn = document.getElementById('nav-toggle');
  const closeBtn = document.getElementById('nav-close');
  const drawer = document.getElementById('nav-drawer');
  const backdrop = document.getElementById('nav-backdrop');
  if (!openBtn || !drawer || !backdrop) return;

  function setOpen(isOpen) {
    drawer.hidden = !isOpen;
    backdrop.hidden = !isOpen;
    openBtn.setAttribute('aria-expanded', String(isOpen));
    if (isOpen && closeBtn) {
      closeBtn.focus();
    }
  }

  openBtn.addEventListener('click', () => setOpen(true));
  if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
  backdrop.addEventListener('click', () => setOpen(false));
  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !drawer.hidden) {
      setOpen(false);
      openBtn.focus();
    }
  });
}

function initThemeToggle() {
  const toggleBtn = document.getElementById('theme-toggle');
  if (!toggleBtn) return;
  toggleBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'warm' ? 'light' : 'warm';
    applyTheme(next);
  });
}

async function fetchRemoteContent(cfgState) {
  const appMod = await import(getFirebaseCdnUrl(cfgState.sdkVersion, 'firebase-app'));
  const fsMod = await import(getFirebaseCdnUrl(cfgState.sdkVersion, 'firebase-firestore'));
  const app = appMod.initializeApp(cfgState.config);
  const db = fsMod.getFirestore(app);
  const snap = await fsMod.getDoc(fsMod.doc(db, 'site', 'content'));
  return snap.exists() ? snap.data() : null;
}

async function boot() {
  initDrawer();
  initThemeToggle();
  renderAll(currentContent);

  const formEl = document.getElementById('booking-form');
  const statusEl = document.getElementById('form-status');
  initBookingForm(formEl, statusEl, () => currentContent.contact);

  const cfgState = await loadFirebaseConfig();
  if (cfgState.configured) {
    try {
      const remote = await fetchRemoteContent(cfgState);
      if (remote) {
        currentContent = deepMerge(getDefaultContent(), remote);
        renderAll(currentContent);
      }
    } catch {
      // Keep default static content when remote Firestore read is unavailable.
    }
    return;
  }

  // Offline demo mode: reflect drafts saved locally from admin.html.
  const demoDraft = readDemoDraft();
  if (demoDraft) {
    currentContent = deepMerge(getDefaultContent(), demoDraft);
    renderAll(currentContent);
  }
}

boot();
