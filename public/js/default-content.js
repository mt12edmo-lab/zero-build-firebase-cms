/**
 * Default fictional demo content for Harborline Studio.
 * Keep this schema synchronized with examples/sample-content.json and firestore.rules.
 * Leave web3formsKey empty so fresh clones run in offline demo fallback mode.
 */

import { deepMerge } from './shared.js';

export const DEFAULT_CONTENT = {
  schemaVersion: 1,
  theme: 'light',
  brand: {
    name: 'Harborline Studio',
    tagline: 'Calm web architecture and lightweight brand systems for independent teams.',
    location: 'Portland, OR',
    domain: 'https://harborline-demo.example',
    copyright: 'Harborline Studio',
  },
  hero: {
    eyebrow: 'Independent Design & Web Studio',
    headline: 'Calm, durable websites built without the bloat.',
    subheadline:
      'Harborline Studio pairs clear editorial design with fast zero-build engineering so small teams can edit copy, ship updates, and own their site with zero monthly hosting fees.',
    primaryCtaLabel: 'Start a conversation',
    primaryCtaHref: '#contact',
    secondaryCtaLabel: 'Explore services',
    secondaryCtaHref: '#services',
    imageSrc: 'assets/hero-studio.svg',
    imageAlt: 'Minimalist architectural studio workspace illustration with soft daylight and drafting tools.',
  },
  servicesSection: {
    eyebrow: 'Services',
    title: 'Focused engagements for lasting clarity',
    intro:
      'Every project is scoped to stay simple after launch—clean markup, predictable editing, and zero surprise maintenance bills.',
  },
  services: [
    {
      id: 'brand-systems',
      icon: 'compass',
      title: 'Brand Direction & Systems',
      summary:
        'Typography, color palettes, tone guidelines, and lightweight visual tokens that keep your web presence cohesive as you grow.',
      duration: '2 weeks',
      price: '$2,400',
    },
    {
      id: 'static-web',
      icon: 'layers',
      title: 'Zero-Build Websites',
      summary:
        'Semantic HTML, modular CSS, and native ES modules tuned for fast mobile loads, strong accessibility, and effortless handoffs.',
      duration: '3 weeks',
      price: '$3,800',
    },
    {
      id: 'cms-setup',
      icon: 'shield',
      title: 'Spark-Tier CMS Setup',
      summary:
        'Configure Google Sign-In, strict Firestore security rules, and a browser-based editor tailored to your exact content sections.',
      duration: '1 week',
      price: '$1,500',
    },
    {
      id: 'launch-care',
      icon: 'calendar',
      title: 'Seasonal Content Tune-Ups',
      summary:
        'Structured check-ins to refresh messaging, compress new photography, verify SEO metadata, and review site security headers.',
      duration: 'Half day',
      price: '$650',
    },
  ],
  about: {
    eyebrow: 'About Harborline',
    title: 'Built for people who would rather serve clients than babysit plugins.',
    paragraphs: [
      'Most small-business websites accumulate dozens of fragile plugins and recurring SaaS fees just to edit a headline or update office hours. We took the opposite path: clean static files served from a global CDN, paired with a single locked-down CMS document.',
      'This demo showcases the Harborline Studio starter template. You can preview both color themes, test the offline inquiry form, or open the admin dashboard to edit copy and watch your changes persist locally in your browser.',
    ],
    highlights: [
      { value: '$0/mo', label: 'Hosting on Spark tier' },
      { value: '0', label: 'Runtime npm packages' },
      { value: '< 1s', label: 'Typical static load' },
    ],
    imageSrc: 'assets/about-studio.svg',
    imageAlt: 'Modular design layout boards with slate blue, terracotta, and linen color swatches.',
  },
  testimonialsSection: {
    eyebrow: 'Client Notes',
    title: 'Fictional reflections from demo teams',
  },
  testimonials: [
    {
      quote:
        'Updating seasonal hours and service notes used to mean waiting on a developer. Now I sign in with Google, edit a field, and publish in thirty seconds.',
      author: 'Jordan Hale',
      role: 'Owner, Alder & Pine Roasters (Demo)',
    },
    {
      quote:
        'No build scripts to break a year later, crisp mobile typography, and a security posture our advisors actually appreciated reviewing.',
      author: 'Maya Chen',
      role: 'Director, Northbank Civic Lab (Demo)',
    },
    {
      quote:
        'The offline demo mode let our whole team review new copy before connecting a single cloud resource or paying for staging servers.',
      author: 'Devon Patel',
      role: 'Partner, Cascade Fieldwork (Demo)',
    },
  ],
  faqSection: {
    eyebrow: 'FAQ',
    title: 'Common questions about this template',
  },
  faqs: [
    {
      question: 'Do I need Node.js or a bundler to run the website?',
      answer:
        'No. The public site and admin editor use plain HTML, CSS, and native browser ES modules. Serve the public folder with any static HTTP server to preview locally.',
    },
    {
      question: 'How does the $0/month free-tier architecture work?',
      answer:
        'Static assets live on Firebase Hosting, site copy sits in a single Cloud Firestore document, admin access uses Google Sign-In, and contact inquiries relay through Web3Forms so zero visitor PII touches your database.',
    },
    {
      question: 'Can I preview the CMS without configuring Firebase?',
      answer:
        'Yes. When placeholder values remain in the config file, both the site and admin editor switch to offline demo mode automatically and persist edits in browser localStorage.',
    },
    {
      question: 'How are uploaded images handled safely?',
      answer:
        'The admin media handler accepts only JPEG, PNG, and WebP raster files (never SVG), compresses them client-side via canvas, and rejects oversized or malformed data URLs in both JavaScript and Firestore rules.',
    },
  ],
  contact: {
    eyebrow: 'Contact',
    title: 'Tell us about your project',
    intro:
      'Send a note below to test form validation. In demo mode, submissions stay completely local and are never transmitted over the network.',
    email: 'hello@harborline-demo.example',
    hours: 'Mon-Fri, 9:00 AM - 4:30 PM PT',
    locationNote: 'Portland, Oregon & remote across North America',
    submitLabel: 'Send inquiry',
    web3formsKey: '',
  },
  updatedAt: '2026-12-24T00:00:00Z',
};

export function getDefaultContent() {
  return deepMerge({}, DEFAULT_CONTENT);
}
