/**
 * Static inline SVG icon builders using createElementNS only (DOM API only).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_DEFS = Object.freeze({
  compass: [
    ['circle', { cx: 12, cy: 12, r: 9 }],
    ['polygon', { points: '16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76' }],
  ],
  layers: [
    ['polygon', { points: '12 3 2 8 12 13 22 8 12 3' }],
    ['polyline', { points: '2 13 12 18 22 13' }],
    ['polyline', { points: '2 18 12 23 22 18' }],
  ],
  sparkles: [
    ['path', { d: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z' }],
    ['path', { d: 'M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z' }],
  ],
  calendar: [
    ['rect', { x: 3, y: 5, width: 18, height: 16, rx: 2 }],
    ['line', { x1: 16, y1: 3, x2: 16, y2: 7 }],
    ['line', { x1: 8, y1: 3, x2: 8, y2: 7 }],
    ['line', { x1: 3, y1: 10, x2: 21, y2: 10 }],
  ],
  shield: [
    ['path', { d: 'M12 3l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3z' }],
    ['path', { d: 'M9 12l2 2 4-4' }],
  ],
  globe: [
    ['circle', { cx: 12, cy: 12, r: 9 }],
    ['line', { x1: 3, y1: 12, x2: 21, y2: 12 }],
    ['path', { d: 'M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z' }],
  ],
  check: [['polyline', { points: '20 6 9 17 4 12' }]],
  mail: [
    ['rect', { x: 3, y: 5, width: 18, height: 14, rx: 2 }],
    ['polyline', { points: '3 7 12 13 21 7' }],
  ],
  menu: [
    ['line', { x1: 4, y1: 7, x2: 20, y2: 7 }],
    ['line', { x1: 4, y1: 12, x2: 20, y2: 12 }],
    ['line', { x1: 4, y1: 17, x2: 20, y2: 17 }],
  ],
  close: [
    ['line', { x1: 6, y1: 6, x2: 18, y2: 18 }],
    ['line', { x1: 18, y1: 6, x2: 6, y2: 18 }],
  ],
  sun: [
    ['circle', { cx: 12, cy: 12, r: 4 }],
    ['line', { x1: 12, y1: 2, x2: 12, y2: 5 }],
    ['line', { x1: 12, y1: 19, x2: 12, y2: 22 }],
    ['line', { x1: 4.9, y1: 4.9, x2: 7.1, y2: 7.1 }],
    ['line', { x1: 16.9, y1: 16.9, x2: 19.1, y2: 19.1 }],
    ['line', { x1: 2, y1: 12, x2: 5, y2: 12 }],
    ['line', { x1: 19, y1: 12, x2: 22, y2: 12 }],
  ],
  arrowUp: [
    ['polyline', { points: '18 15 12 9 6 15' }],
  ],
  arrowDown: [
    ['polyline', { points: '6 9 12 15 18 9' }],
  ],
  trash: [
    ['polyline', { points: '4 7 20 7' }],
    ['path', { d: 'M9 7V4h6v3' }],
    ['path', { d: 'M6 7l1 13h10l1-13' }],
  ],
  plus: [
    ['line', { x1: 12, y1: 5, x2: 12, y2: 19 }],
    ['line', { x1: 5, y1: 12, x2: 19, y2: 12 }],
  ],
});

// Service icons allowed by firestore.rules.
export const ICON_NAMES = Object.freeze([
  'compass',
  'layers',
  'sparkles',
  'calendar',
  'shield',
  'globe',
  'check',
  'mail',
]);

/**
 * Builds an accessible decorative SVG icon element from the static map.
 */
export function createIcon(name, className = 'icon') {
  const nodes = ICON_DEFS[name] || ICON_DEFS.compass;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  for (const [tag, attrs] of nodes) {
    const child = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      child.setAttribute(key, String(value));
    }
    svg.appendChild(child);
  }
  return svg;
}
