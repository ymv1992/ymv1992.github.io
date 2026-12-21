/* Mein Chaos — shared UI helpers: icons, toasts, modals, dialogue segments, portrait, German feedback hooks. */
(function (g) {
  'use strict';
  const MC = g.MC; const U = MC.U;
  const UI = MC.UI = {};
  const S = () => MC.Store.state;

  UI.ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>', call: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>', send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
    more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>', play: '<path d="M8 5l11 7-11 7z"/>', pause: '<path d="M8 5v14M16 5v14"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', book: '<path d="M4 4.5h6a2 2 0 012 2V20a2 2 0 00-2-2H4zM20 4.5h-6a2 2 0 00-2 2V20a2 2 0 012-2h6z"/>',
    rewind: '<path d="M11 6L4 12l7 6zM20 6l-7 6 7 6z"/>', mute: '<path d="M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6"/>', speaker: '<path d="M4 9h4l5-4v14l-5-4H4zM17 8a5 5 0 010 8"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>', grid: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>'
  };
  UI.icon = (n) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (UI.ICONS[n] || '') + '</svg>';
  UI.$ = (sel, root) => (root || document).querySelector(sel);
  UI.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  UI.toast = function (msg, ms) {
    const box = document.getElementById('toast'); const d = document.createElement('div'); d.textContent = msg; box.appendChild(d);
    setTimeout(() => d.remove(), ms || 2600);
  };
  UI.modal = function (html, opts) {
    opts = opts || {};
    const ov = document.getElementById('overlay');
    ov.innerHTML = '<div class="modal-bg" data-close-bg><div class="modal fade-in" role="dialog" aria-modal="true" aria-label="' + U.esc(opts.label || 'Dialog') + '">' + html + '</div></div>';
    const m = ov.querySelector('.modal');
    const close = () => { ov.innerHTML = ''; document.removeEventListener('keydown', esc); if (opts.onclose) opts.onclose(); if (UI._lastFocus) UI._lastFocus.focus(); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    UI._lastFocus = document.activeElement;
    document.addEventListener('keydown', esc);
    ov.querySelector('[data-close-bg]').addEventListener('click', (e) => { if (e.target.hasAttribute('data-close-bg')) close(); });
    UI.$$('[data-close]', m).forEach((b) => b.addEventListener('click', close));
    const f = m.querySelector('input, textarea, select, button'); if (f) setTimeout(() => f.focus(), 30);
    return { el: m, close: close };
  };
  UI.confirm = (title, body, ok) => new Promise((res) => {
    const md = UI.modal('<h2>' + U.esc(title) + '</h2><div class="muted">' + body + '</div><div class="row" style="margin-top:16px"><span class="spacer"></span><button class="btn ghost" data-close>Cancel</button><button class="btn primary" data-ok>' + U.esc(ok || 'OK') + '</button></div>', { onclose: () => res(false) });
    md.el.querySelector('[data-ok]').addEventListener('click', () => { res(true); md.close(); });
  });

  /** Paragraph → HTML. Dialogue {de|en} becomes a tappable span with hidden translation and a save button. */
  UI.para = function (text, source) {
    return MC.BK.segments(text).map((s) => s.t != null ? U.esc(s.t) :
      '<span class="dl" lang="de" tabindex="0" role="button" aria-expanded="false" data-de="' + U.esc(s.de) + '" data-en="' + U.esc(s.en) + '" data-src="' + U.esc(source || '') + '"><span class="de">' + U.esc(s.de) + '</span><span class="tx">' + U.esc(s.en) + '</span></span>').join('');
  };
  /** German text anywhere in the app: tap a word to see what it means. */
  UI.de = (text, en, tag) => '<' + (tag || 'span') + ' lang="de" class="dw"' + (en ? ' data-en="' + U.esc(en) + '"' : '') + '>' + U.esc(text) + '</' + (tag || 'span') + '>';
  const WORD = /[\p{L}’']/u;
  function wordAt(x, y) {
    let node = null, off = 0;
    if (document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(x, y); if (c) { node = c.offsetNode; off = c.offset; } }
    else if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); if (r) { node = r.startContainer; off = r.startOffset; } }
    if (!node || node.nodeType !== 3) return null;
    const t = node.textContent; let a = off, b = off;
    if (a > 0 && !WORD.test(t[a] || '') && WORD.test(t[a - 1])) { a--; b--; }
    if (!WORD.test(t[a] || '')) return null;
    while (a > 0 && WORD.test(t[a - 1])) a--;
    while (b < t.length && WORD.test(t[b])) b++;
    return t.slice(a, b).replace(/^[’']+|[’']+$/g, '');
  }
  const deText = (el) => { const d = el.querySelector(':scope > .de'); return (el.dataset.de || (d ? d.textContent : el.textContent) || '').trim(); };
  function wordRow(w) {
    const r = MC.GL.lookup(w);
    return '<li><b lang="de">' + U.esc(w) + '</b> <span class="muted">' + (r ? U.esc(r.parts ? r.parts.map((p) => p[0] + ' (' + p[1].replace(/^(der|die|das) \S+ — /, '') + ')').join(' + ') : r.en) : 'not in the offline dictionary') + '</span></li>';
  }
  UI.lookup = function (el, word, x, y) {
    UI.closeLookup();
    const line = deText(el); const en = el.dataset.en || '';
    const r = word ? MC.GL.lookup(word) : null;
    const words = Array.from(new Set((line.match(/[\p{L}’']+/gu) || []).map((w) => w.replace(/^[’']+|[’']+$/g, ''))));
    const pop = document.createElement('div'); pop.className = 'lookup fade-in'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Meaning');
    pop.innerHTML = (word ? '<div class="lk-w"><b lang="de">' + U.esc(word) + '</b>' + (MC.V.canSpeak() ? ' <button class="icon sm" data-lk="say" aria-label="Hear it">' + UI.icon('speaker') + '</button>' : '') + '</div>' +
        (r ? '<div class="lk-en">' + U.esc(r.en) + (r.note ? ' <span class="faint">· ' + U.esc(r.note) + '</span>' : '') + '</div>' + (r.parts ? '<div class="small muted">' + r.parts.map((p) => '<span lang="de">' + U.esc(p[0]) + '</span> = ' + U.esc(p[1])).join('<br>') + '</div>' : '')
          : '<div class="small muted">Not in the offline dictionary' + (en ? '. The whole line is translated below.' : '.') + '</div>') : '') +
      (en ? '<div class="lk-line"><span class="faint tiny">Whole line</span><br>' + U.esc(en) + '</div>' : '') +
      (words.length > 1 || !word ? '<details class="lk-all"' + (word ? '' : ' open') + '><summary class="tiny">Every word in this line</summary><ul>' + words.map(wordRow).join('') + '</ul></details>' : '') +
      '<div class="row" style="margin-top:8px">' + (word ? '<button class="btn sm ghost" data-lk="save-w">+ Lab: word</button>' : '') + (line ? '<button class="btn sm ghost" data-lk="save-l">+ Lab: line</button>' : '') +
      (el.classList.contains('dl') && el.classList.contains('open') ? '<button class="btn sm ghost" data-lk="hide">Hide English</button>' : '') + '<span class="spacer"></span><button class="btn sm" data-lk="close">Close</button></div>';
    document.body.appendChild(pop);
    const vw = window.innerWidth, vh = window.innerHeight; const w = Math.min(320, vw - 16); pop.style.width = w + 'px';
    const rect = el.getBoundingClientRect(); const px = x != null ? x : rect.left + 10; const py = y != null ? y : rect.bottom;
    let left = Math.max(8, Math.min(px - w / 2, vw - w - 8)); let top = py + 14;
    const h = pop.offsetHeight; if (top + h > vh - 8) top = Math.max(8, (y != null ? y : rect.top) - h - 14);
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
    const src = el.dataset.src || (el.closest('[data-src]') ? el.closest('[data-src]').dataset.src : '') || 'tapped word';
    pop.addEventListener('click', (e) => {
      const b = e.target.closest('[data-lk]'); if (!b) return; e.stopPropagation();
      const k = b.dataset.lk;
      if (k === 'say') MC.V.say(word, { rate: 0.85 });
      if (k === 'save-w') { UI.savePhrase(word, r ? r.en : '(look up)', src); }
      if (k === 'save-l') { UI.savePhrase(line, en || words.map((x) => { const q = MC.GL.lookup(x); return q ? q.en.replace(/^(der|die|das) \S+ — /, '').split(/[;,(]/)[0].trim() : x; }).join(' '), src); }
      if (k === 'hide') { el.classList.remove('open'); el.setAttribute('aria-expanded', 'false'); }
      if (k !== 'say') UI.closeLookup();
    });
    UI._lk = { pop: pop, el: el, at: Date.now() };
    const f = pop.querySelector('[data-lk=close]'); if (x == null && f) f.focus();
  };
  UI.closeLookup = function () { if (UI._lk) { UI._lk.pop.remove(); const el = UI._lk.el; UI._lk = null; return el; } return null; };
  /** Global handler: tap dialogue to reveal English, and any German word to see its meaning. */
  UI.bindDialogue = function (root) {
    root.addEventListener('click', (e) => {
      if (e.target.closest('.lookup')) return;
      const had = UI.closeLookup();
      const de = e.target.closest('[lang="de"]');
      if (!de || e.target.closest('button, a, input, textarea, select, label, summary')) return;
      if (de.closest('button')) return;
      const word = e.detail === 0 ? null : wordAt(e.clientX, e.clientY);
      if (de.classList.contains('dl') && !de.classList.contains('open')) { de.classList.add('open'); de.setAttribute('aria-expanded', 'true'); }
      if (had === de && !word) return;
      UI.lookup(de, word, e.detail === 0 ? null : e.clientX, e.detail === 0 ? null : e.clientY);
    });
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && UI._lk) { const el = UI.closeLookup(); if (el && el.focus) el.focus(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[lang="de"][tabindex]')) { e.preventDefault(); e.target.click(); }
    });
    const sc = (e) => { if (UI._lk && Date.now() - UI._lk.at > 500 && !(e && e.target && e.target.closest && e.target.closest('.lookup'))) UI.closeLookup(); };
    root.addEventListener('scroll', sc, true); window.addEventListener('resize', sc);
  };
  UI.savePhrase = function (de, en, source) {
    const p = MC.G.addPhrase(S().lab, { de: de, en: en, source: source || 'saved' });
    MC.Store.save(); UI.toast(p ? 'Saved to Memory Crypt' : 'Already saved');
  };

  /* ---------- portrait (the reference sheet's right-hand close-up) ---------- */
  UI.portrait = function (size, extra) {
    const p = MC.Store.getPortrait(); const cls = 'portrait ' + (size || '');
    if (!p) return '<button class="' + cls + ' missing" data-act="upload-portrait" title="Add Axel’s reference image" aria-label="Add Axel’s reference image">AK</button>';
    const c = S().settings.portraitCrop;
    const style = c.mode === 'sheet' ? 'background-image:url(' + p.data + ');background-size:contain;background-position:center' :
      'background-image:url(' + p.data + ');background-size:' + (c.zoom * 100) + '% auto;background-position:' + c.x + '% ' + c.y + '%';
    return '<div class="' + cls + '" role="img" aria-label="Axel König, still portrait from the reference sheet" style="' + style + '"' + (extra || '') + '></div>';
  };
  UI.uploadPortrait = function () {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*,.webp';
    inp.onchange = () => { const f = inp.files[0]; if (!f) return; U.resizeImage(f, 1800).then((img) => { try { MC.Store.setPortrait(img); UI.toast('Reference saved on this device'); MC.App.render(); } catch (e) { UI.toast('Image too large to store. Try a smaller file.'); } }).catch(() => UI.toast('Could not read that image')); };
    inp.click();
  };

  /* ---------- German feedback: local first, optionally refined by Live AI. Never rewrites what was sent. ---------- */
  UI.feedbackFor = async function (text, mode, ctx) {
    const local = MC.G.analyse(text, ctx);
    if (MC.AI.enabled(S()) && U.isGerman(text)) { try { const r = await MC.AI.feedback(S(), text, mode, ctx); if (r && r.changes) return r.changes.length ? { original: text, natural: r.natural, changes: r.changes, conveyed: r.conveyed, grammarOk: !r.changes.some((c) => c.kind === 'grammar') } : null; } catch (e) { /* fall back to local */ } }
    return local;
  };
  /** Record a German attempt (English never counts as German production) and rule/phrase use. */
  UI.recordGerman = function (text, fb, hinted) {
    const lab = S().lab; if (!U.isGerman(text)) return { german: false };
    MC.G.attempt(lab, 'writing', !fb || fb.grammarOk !== false, hinted ? 'hinted' : 'own');
    const uses = MC.G.trackUse(lab, text, hinted); const rules = MC.G.trackRules(lab, text, hinted);
    MC.Store.save(); return { german: true, uses: uses, rules: rules };
  };
  UI.whyHTML = function (fb, id) {
    const c = fb.changes.filter((x) => x.from !== x.to || x.kind !== 'grammar');
    const first = c[0];
    return '<div class="why fade-in" id="why-' + id + '">' +
      (fb.conveyed ? '<div class="small faint">You conveyed: ' + U.esc(fb.conveyed) + '</div>' : '<div class="small faint">You wrote: ' + U.esc(fb.original) + '</div>') +
      (fb.natural !== fb.original ? '<div class="nat">' + U.esc(fb.natural) + '</div>' : '') +
      '<div class="small" style="margin-top:4px">' + U.esc(first.why) + ' <span class="faint">(' + first.kind + ')</span></div>' +
      (c.length > 1 ? '<details class="small"><summary class="faint">' + (c.length - 1) + ' more</summary>' + c.slice(1).map((x) => '<div>' + U.esc(x.from) + ' → ' + U.esc(x.to) + ': ' + U.esc(x.why) + '</div>').join('') + '</details>' : '') +
      '<div class="row" style="margin-top:8px"><input type="text" placeholder="Try it once more (optional)" data-retry="' + id + '" aria-label="Try the sentence again"><button class="btn sm" data-act="retry-check" data-id="' + id + '">Check</button><button class="btn sm gold" data-act="save-fix" data-id="' + id + '">+ Lab</button></div><div class="small" data-retry-out="' + id + '"></div></div>';
  };
  UI.feedbackStore = {};
})(typeof window !== 'undefined' ? window : globalThis);
