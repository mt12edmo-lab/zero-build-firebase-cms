/**
 * Repeater editors for services, highlights, testimonials, and FAQs.
 * Uses document.createElement and textContent only (no HTML string injection).
 */

import { ICON_NAMES, createIcon } from './icons.js';

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null) continue;
    if (key === 'className') {
      node.className = value;
    } else if (key === 'textContent') {
      node.textContent = String(value);
    } else {
      node.setAttribute(key, String(value));
    }
  }
  for (const child of children) {
    if (child) node.appendChild(child);
  }
  return node;
}

function clear(container) {
  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }
}

function slugify(value, fallback) {
  const cleaned = String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/, '');
  return cleaned || fallback;
}

function moveItem(items, index, delta) {
  const target = index + delta;
  if (target < 0 || target >= items.length) return items;
  const copy = items.slice();
  const [moved] = copy.splice(index, 1);
  copy.splice(target, 0, moved);
  return copy;
}

function buildHeader(label, index, total, { onMoveUp, onMoveDown, onRemove, allowMove = true }) {
  const controls = el('div', { className: 'repeater-controls' });

  if (allowMove) {
    const upBtn = el('button', {
      type: 'button',
      className: 'btn btn-sm',
      'aria-label': `Move ${label} up`,
    }, [createIcon('arrowUp')]);
    upBtn.disabled = index === 0;
    upBtn.addEventListener('click', onMoveUp);
    controls.appendChild(upBtn);

    const downBtn = el('button', {
      type: 'button',
      className: 'btn btn-sm',
      'aria-label': `Move ${label} down`,
    }, [createIcon('arrowDown')]);
    downBtn.disabled = index === total - 1;
    downBtn.addEventListener('click', onMoveDown);
    controls.appendChild(downBtn);
  }

  const delBtn = el('button', {
    type: 'button',
    className: 'btn btn-sm btn-danger',
    'aria-label': `Remove ${label}`,
  }, [createIcon('trash')]);
  delBtn.addEventListener('click', onRemove);
  controls.appendChild(delBtn);

  return el('div', { className: 'repeater-header' }, [
    el('strong', { textContent: label }),
    controls,
  ]);
}

function buildTextField(id, labelText, value, onInput, { multiline = false, full = false, maxLength = 500 } = {}) {
  const input = multiline
    ? el('textarea', { id, maxlength: maxLength })
    : el('input', { id, type: 'text', maxlength: maxLength });
  input.value = value == null ? '' : String(value);
  input.addEventListener('input', () => onInput(input.value));
  return el('div', { className: full ? 'field field-full' : 'field' }, [
    el('label', { for: id, textContent: labelText }),
    input,
  ]);
}

function buildIconSelect(id, value, onInput) {
  const select = el('select', { id });
  for (const name of ICON_NAMES) {
    const opt = el('option', { value: name, textContent: name });
    select.appendChild(opt);
  }
  select.value = ICON_NAMES.includes(value) ? value : 'compass';
  select.addEventListener('change', () => onInput(select.value));
  return el('div', { className: 'field' }, [
    el('label', { for: id, textContent: 'Icon' }),
    select,
  ]);
}

function buildAddButton(label, disabled, onClick) {
  const btn = el('button', { type: 'button', className: 'btn btn-sm' }, [
    createIcon('plus'),
    el('span', { textContent: label }),
  ]);
  btn.disabled = disabled;
  btn.addEventListener('click', onClick);
  return btn;
}

export function renderServicesEditor(container, services, onChange, maxItems = 6) {
  clear(container);
  const items = Array.isArray(services) ? services : [];
  const list = el('div', { className: 'repeater-list' });

  items.forEach((item, index) => {
    const card = el('div', { className: 'repeater-card' });
    card.appendChild(
      buildHeader(`Service ${index + 1}`, index, items.length, {
        onMoveUp: () => onChange(moveItem(items, index, -1), true),
        onMoveDown: () => onChange(moveItem(items, index, 1), true),
        onRemove: () => onChange(items.filter((_, i) => i !== index), true),
      }),
    );
    const grid = el('div', { className: 'field-grid' });
    grid.appendChild(buildTextField(`svc-title-${index}`, 'Title', item.title, (val) => {
      const next = items.slice();
      const prev = next[index];
      const autoId = !prev.id || prev.id.startsWith('service-');
      next[index] = { ...prev, title: val, id: autoId ? slugify(val, `service-${index + 1}`) : prev.id };
      onChange(next, false);
    }, { maxLength: 80 }));
    grid.appendChild(buildIconSelect(`svc-icon-${index}`, item.icon, (val) => {
      const next = items.slice();
      next[index] = { ...next[index], icon: val };
      onChange(next, false);
    }));
    grid.appendChild(buildTextField(`svc-dur-${index}`, 'Duration', item.duration, (val) => {
      const next = items.slice();
      next[index] = { ...next[index], duration: val };
      onChange(next, false);
    }, { maxLength: 40 }));
    grid.appendChild(buildTextField(`svc-price-${index}`, 'Price', item.price, (val) => {
      const next = items.slice();
      next[index] = { ...next[index], price: val };
      onChange(next, false);
    }, { maxLength: 40 }));
    grid.appendChild(buildTextField(`svc-sum-${index}`, 'Summary', item.summary, (val) => {
      const next = items.slice();
      next[index] = { ...next[index], summary: val };
      onChange(next, false);
    }, { multiline: true, full: true, maxLength: 400 }));
    card.appendChild(grid);
    list.appendChild(card);
  });

  container.appendChild(list);
  container.appendChild(
    buildAddButton(`Add service (${items.length}/${maxItems})`, items.length >= maxItems, () => {
      const next = [
        ...items,
        { id: `service-${Date.now()}`, icon: 'compass', title: 'New Service', summary: '', duration: '', price: '' },
      ];
      onChange(next, true);
    }),
  );
}

export function renderHighlightsEditor(container, highlights, onChange, maxItems = 4) {
  clear(container);
  const items = Array.isArray(highlights) ? highlights : [];
  const list = el('div', { className: 'repeater-list' });

  items.forEach((item, index) => {
    const card = el('div', { className: 'repeater-card' });
    card.appendChild(
      buildHeader(`Highlight ${index + 1}`, index, items.length, {
        allowMove: false,
        onRemove: () => onChange(items.filter((_, i) => i !== index), true),
      }),
    );
    const grid = el('div', { className: 'field-grid' });
    grid.appendChild(buildTextField(`hl-val-${index}`, 'Value', item.value, (val) => {
      const next = items.slice();
      next[index] = { ...next[index], value: val };
      onChange(next, false);
    }, { maxLength: 32 }));
    grid.appendChild(buildTextField(`hl-lbl-${index}`, 'Label', item.label, (val) => {
      const next = items.slice();
      next[index] = { ...next[index], label: val };
      onChange(next, false);
    }, { maxLength: 80 }));
    card.appendChild(grid);
    list.appendChild(card);
  });

  container.appendChild(list);
  container.appendChild(
    buildAddButton(`Add highlight (${items.length}/${maxItems})`, items.length >= maxItems, () => {
      onChange([...items, { value: '100%', label: 'Highlight label' }], true);
    }),
  );
}

export function renderTestimonialsEditor(container, testimonials, onChange, maxItems = 4) {
  clear(container);
  const items = Array.isArray(testimonials) ? testimonials : [];
  const list = el('div', { className: 'repeater-list' });

  items.forEach((item, index) => {
    const card = el('div', { className: 'repeater-card' });
    card.appendChild(
      buildHeader(`Testimonial ${index + 1}`, index, items.length, {
        onMoveUp: () => onChange(moveItem(items, index, -1), true),
        onMoveDown: () => onChange(moveItem(items, index, 1), true),
        onRemove: () => onChange(items.filter((_, i) => i !== index), true),
      }),
    );
    const grid = el('div', { className: 'field-grid' });
    grid.appendChild(buildTextField(`tm-quote-${index}`, 'Quote', item.quote, (val) => {
      const next = items.slice();
      next[index] = { ...next[index], quote: val };
      onChange(next, false);
    }, { multiline: true, full: true, maxLength: 500 }));
    grid.appendChild(buildTextField(`tm-author-${index}`, 'Author', item.author, (val) => {
      const next = items.slice();
      next[index] = { ...next[index], author: val };
      onChange(next, false);
    }, { maxLength: 80 }));
    grid.appendChild(buildTextField(`tm-role-${index}`, 'Role / Organization', item.role, (val) => {
      const next = items.slice();
      next[index] = { ...next[index], role: val };
      onChange(next, false);
    }, { maxLength: 100 }));
    card.appendChild(grid);
    list.appendChild(card);
  });

  container.appendChild(list);
  container.appendChild(
    buildAddButton(`Add testimonial (${items.length}/${maxItems})`, items.length >= maxItems, () => {
      onChange([...items, { quote: '', author: '', role: '' }], true);
    }),
  );
}

export function renderFaqsEditor(container, faqs, onChange, maxItems = 8) {
  clear(container);
  const items = Array.isArray(faqs) ? faqs : [];
  const list = el('div', { className: 'repeater-list' });

  items.forEach((item, index) => {
    const card = el('div', { className: 'repeater-card' });
    card.appendChild(
      buildHeader(`FAQ ${index + 1}`, index, items.length, {
        onMoveUp: () => onChange(moveItem(items, index, -1), true),
        onMoveDown: () => onChange(moveItem(items, index, 1), true),
        onRemove: () => onChange(items.filter((_, i) => i !== index), true),
      }),
    );
    const grid = el('div', { className: 'field-grid' });
    grid.appendChild(buildTextField(`faq-q-${index}`, 'Question', item.question, (val) => {
      const next = items.slice();
      next[index] = { ...next[index], question: val };
      onChange(next, false);
    }, { full: true, maxLength: 200 }));
    grid.appendChild(buildTextField(`faq-a-${index}`, 'Answer', item.answer, (val) => {
      const next = items.slice();
      next[index] = { ...next[index], answer: val };
      onChange(next, false);
    }, { multiline: true, full: true, maxLength: 800 }));
    card.appendChild(grid);
    list.appendChild(card);
  });

  container.appendChild(list);
  container.appendChild(
    buildAddButton(`Add FAQ (${items.length}/${maxItems})`, items.length >= maxItems, () => {
      onChange([...items, { question: '', answer: '' }], true);
    }),
  );
}
