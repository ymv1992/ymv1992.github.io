/* The Sculpt Project — UI helpers: icons, modal dialogs, confirmations, toasts with undo, form helpers. */
(function (SP) {
  'use strict';
  const U = SP.U;
  const UI = {};

  /* Minimal line icons (24px, stroke = currentColor) */
  const P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    log: '<path d="M7 3h10v18H7z"/><path d="M10 7h4M10 11h4M10 15h2"/>',
    book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 5v16M8 7h7"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    prep: '<path d="M4 10h16v8a3 3 0 01-3 3H7a3 3 0 01-3-3z"/><path d="M2 10h20M9 6c0-1 1-2 3-2s3 1 3 2"/>',
    cart: '<path d="M3 4h2l2.4 11h10.2L20 8H6"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
    dumbbell: '<path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/>',
    ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
    moon: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12l5 5L20 7"/>',
    star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 017.5-2"/>',
    swap: '<path d="M7 7h13l-3-3M17 17H4l3 3"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>', upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
    drag: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
    bag: '<path d="M6 7h12l1 14H5z"/><path d="M9 7a3 3 0 016 0"/>', camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>'
  };
  UI.icon = (name, cls) => '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (P[name] || P.info) + '</svg>';

  /* ---------------- modal ---------------- */
  let lastFocus = null;
  UI.modal = function (opts) {
    UI.closeModal();
    lastFocus = document.activeElement;
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop'; wrap.id = 'modal';
    wrap.innerHTML = '<div class="modal ' + (opts.size || '') + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<header class="modal-head"><h2 id="modal-title">' + U.esc(opts.title || '') + '</h2><button class="icon-btn" data-close aria-label="Close dialog">' + UI.icon('x') + '</button></header>' +
      '<div class="modal-body">' + (opts.body || '') + '</div>' + (opts.footer !== undefined ? '<footer class="modal-foot">' + opts.footer + '</footer>' : '') + '</div>';
    document.body.appendChild(wrap);
    document.body.classList.add('modal-open');
    wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-close]')) { UI.closeModal(); if (opts.onClose) opts.onClose(); } });
    wrap.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { UI.closeModal(); if (opts.onClose) opts.onClose(); }
      if (e.key === 'Tab') { // focus trap
        const f = wrap.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        const list = Array.prototype.filter.call(f, (x) => !x.disabled && x.offsetParent !== null);
        if (!list.length) return;
        if (e.shiftKey && document.activeElement === list[0]) { e.preventDefault(); list[list.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === list[list.length - 1]) { e.preventDefault(); list[0].focus(); }
      }
    });
    const first = wrap.querySelector('[autofocus]') || wrap.querySelector('.modal-body input, .modal-body select, .modal-body textarea, .modal-body button') || wrap.querySelector('[data-close]');
    setTimeout(() => first && first.focus(), 20);
    if (opts.onOpen) opts.onOpen(wrap);
    return wrap;
  };
  UI.closeModal = function () {
    const m = document.getElementById('modal');
    if (m) { m.remove(); document.body.classList.remove('modal-open'); if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { /* ignore */ } }
  };
  /** Promise-based confirmation for destructive actions. */
  UI.confirm = function (title, message, okLabel, danger) {
    return new Promise((resolve) => {
      let done = false;
      const m = UI.modal({
        title: title, size: 'small', body: '<p>' + message + '</p>',
        footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn ' + (danger === false ? 'primary' : 'danger') + '" id="confirm-ok">' + U.esc(okLabel || 'Delete') + '</button>',
        onClose: () => { if (!done) { done = true; resolve(false); } }
      });
      m.querySelector('#confirm-ok').addEventListener('click', () => { done = true; UI.closeModal(); resolve(true); });
      setTimeout(() => m.querySelector('#confirm-ok').focus(), 30);
    });
  };
  UI.prompt = function (title, label, value, type) {
    return new Promise((resolve) => {
      let done = false;
      const m = UI.modal({ title: title, size: 'small', body: '<label class="field"><span>' + U.esc(label) + '</span><input id="prompt-in" type="' + (type || 'text') + '" value="' + U.attr(value || '') + '" step="any"></label>',
        footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="prompt-ok">OK</button>', onClose: () => { if (!done) { done = true; resolve(null); } } });
      const ok = () => { done = true; const v = m.querySelector('#prompt-in').value; UI.closeModal(); resolve(v); };
      m.querySelector('#prompt-ok').addEventListener('click', ok);
      m.querySelector('#prompt-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
    });
  };

  /* ---------------- toasts ---------------- */
  UI.toast = function (msg, opts) {
    opts = opts || {};
    let host = document.getElementById('toasts');
    if (!host) { host = document.createElement('div'); host.id = 'toasts'; host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
    const t = document.createElement('div');
    t.className = 'toast ' + (opts.type || '');
    t.innerHTML = '<span>' + U.esc(msg) + '</span>' + (opts.undo ? '<button class="btn small ghost" data-undo>' + UI.icon('undo') + ' Undo</button>' : '') + '<button class="icon-btn small" aria-label="Dismiss">' + UI.icon('x') + '</button>';
    host.appendChild(t);
    const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 250); };
    t.querySelector('[aria-label="Dismiss"]').addEventListener('click', kill);
    if (opts.undo) t.querySelector('[data-undo]').addEventListener('click', () => { kill(); opts.undo(); });
    setTimeout(kill, opts.ms || (opts.undo ? 7000 : 3500));
  };

  /* ---------------- forms ---------------- */
  UI.formData = function (form) {
    const out = {};
    Array.prototype.forEach.call(form.elements, (el) => {
      if (!el.name || el.disabled) return;
      if (el.type === 'checkbox') {
        if (el.dataset.multi !== undefined) { out[el.name] = out[el.name] || []; if (el.checked) out[el.name].push(el.value); }
        else out[el.name] = el.checked;
      } else if (el.type === 'radio') { if (el.checked) out[el.name] = el.value; }
      else out[el.name] = el.value;
    });
    return out;
  };
  UI.field = function (label, name, value, opts) {
    opts = opts || {};
    const id = 'f-' + name + '-' + Math.random().toString(36).slice(2, 6);
    let input;
    if (opts.type === 'select') input = '<select id="' + id + '" name="' + name + '"' + (opts.required ? ' required' : '') + '>' + opts.options.map((o) => '<option value="' + U.attr(o[0]) + '"' + (String(o[0]) === String(value) ? ' selected' : '') + '>' + U.esc(o[1]) + '</option>').join('') + '</select>';
    else if (opts.type === 'textarea') input = '<textarea id="' + id + '" name="' + name + '" rows="' + (opts.rows || 3) + '" placeholder="' + U.attr(opts.placeholder || '') + '">' + U.esc(value === null || value === undefined ? '' : value) + '</textarea>';
    else input = '<input id="' + id + '" name="' + name + '" type="' + (opts.type || 'text') + '" value="' + U.attr(value === null || value === undefined ? '' : value) + '"' + (opts.type === 'number' ? ' inputmode="decimal" step="' + (opts.step || 'any') + '"' : '') + (opts.min !== undefined ? ' min="' + opts.min + '"' : '') + (opts.max !== undefined ? ' max="' + opts.max + '"' : '') + (opts.required ? ' required' : '') + (opts.placeholder ? ' placeholder="' + U.attr(opts.placeholder) + '"' : '') + '>';
    return '<label class="field ' + (opts.cls || '') + '" for="' + id + '"><span>' + U.esc(label) + (opts.hint ? ' <small>' + U.esc(opts.hint) + '</small>' : '') + '</span>' + input + '</label>';
  };
  UI.check = (label, name, checked, value, multi) => '<label class="check"><input type="checkbox" name="' + name + '"' + (value !== undefined ? ' value="' + U.attr(value) + '"' : '') + (multi ? ' data-multi' : '') + (checked ? ' checked' : '') + '><span>' + U.esc(label) + '</span></label>';
  UI.scale = function (label, name, value, min, max) {
    min = min || 1; max = max || 10;
    let h = '<fieldset class="scale"><legend>' + U.esc(label) + '</legend><div class="scale-row">';
    for (let i = min; i <= max; i++) h += '<label><input type="radio" name="' + name + '" value="' + i + '"' + (String(value) === String(i) ? ' checked' : '') + '><span>' + i + '</span></label>';
    return h + '<label class="na"><input type="radio" name="' + name + '" value=""' + (value === null || value === undefined || value === '' ? ' checked' : '') + '><span>–</span></label></div></fieldset>';
  };
  UI.stars = function (rating, recipeId, size) {
    let h = '<div class="stars ' + (size || '') + '" role="radiogroup" aria-label="Rating">';
    for (let i = 1; i <= 5; i++) h += '<button class="star' + (i <= rating ? ' on' : '') + '" data-action="rate" data-id="' + U.attr(recipeId) + '" data-value="' + i + '" role="radio" aria-checked="' + (i === rating) + '" aria-label="' + i + ' star' + (i > 1 ? 's' : '') + ' — ' + SP.D.RATING_LABEL[i] + '" title="' + SP.D.RATING_LABEL[i] + '">' + UI.icon('star') + '</button>';
    return h + '</div>';
  };
  UI.badge = (text, kind) => '<span class="badge ' + (kind || '') + '">' + U.esc(text) + '</span>';
  UI.empty = (title, text, action) => '<div class="empty"><div class="empty-mark">' + UI.icon('spark') + '</div><h3>' + U.esc(title) + '</h3><p>' + text + '</p>' + (action || '') + '</div>';
  UI.tabs = function (items, active, action) {
    return '<div class="tabs" role="tablist">' + items.map((t) => '<button role="tab" class="tab' + (t[0] === active ? ' active' : '') + '" aria-selected="' + (t[0] === active) + '" data-action="' + action + '" data-value="' + t[0] + '">' + U.esc(t[1]) + '</button>').join('') + '</div>';
  };

  SP.UI = UI;
})(window.SP = window.SP || {});
