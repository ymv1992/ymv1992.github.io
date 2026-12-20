/* Mein Chaos — Midnight Books stage view: New Book draw, My Books shelf, options, reader with exact bookmarks. */
(function (g) {
  'use strict';
  const MC = g.MC; const U = MC.U; const UI = MC.UI; const BK = MC.BK; const BD = MC.BD;
  const V = MC.Books = { sub: 'draw', optsFor: null, busy: false, readMode: null };
  const S = () => MC.Store.state;
  const B = () => S().books;

  V.render = function (root) {
    if (V.sub === 'shelf') return V.shelf(root);
    if (V.sub === 'options') return V.options(root);
    if (V.sub === 'read') return V.reader(root);
    V.draw(root);
  };
  function tabs(active) {
    return '<div class="row" role="tablist" style="margin-bottom:14px"><button class="btn ' + (active === 'draw' ? 'primary' : 'ghost') + '" role="tab" aria-selected="' + (active === 'draw') + '" data-act="books-tab" data-sub="draw">Choose a new story</button><button class="btn ' + (active === 'shelf' ? 'primary' : 'ghost') + '" role="tab" aria-selected="' + (active === 'shelf') + '" data-act="books-tab" data-sub="shelf">My Books (' + B().shelf.length + ')</button></div>';
  }
  function pitchHTML(p) {
    const pinned = B().pinned.indexOf(p.id) >= 0;
    return '<article class="card pitch ' + (pinned ? 'pinned' : '') + '"><div class="row"><h3>' + U.esc(p.title) + '</h3><span class="spacer"></span><button class="btn sm ' + (pinned ? 'gold' : 'ghost') + '" data-act="pitch-pin" data-id="' + p.id + '" aria-pressed="' + pinned + '">' + (pinned ? 'Pinned' : 'Pin') + '</button></div>' +
      '<div class="small muted">' + U.esc(p.location) + '</div><p style="margin:8px 0">' + U.esc(p.hook) + '</p>' +
      (p.de ? '<div class="quote">„' + U.esc(p.de) + '“</div><div class="small faint">' + U.esc(p.en) + '</div>' : '') +
      '<div class="facts"><span>Page one: ' + U.esc(p.relationship) + '</span><span>Trope: ' + U.esc(p.trope) + '</span><span>Problem: ' + U.esc(p.problem) + '</span><span>Tone: ' + U.esc(p.tone) + '</span><span>Intensity: ' + U.esc(p.intensity) + '</span><span>' + U.esc(p.length) + '</span></div>' +
      '<button class="btn primary sm" data-act="pitch-choose" data-id="' + p.id + '">Choose this story</button></article>';
  }
  V.draw = function (root) {
    const b = B();
    const pinned = b.current.filter((p) => b.pinned.indexOf(p.id) >= 0);
    root.innerHTML = '<div class="scroll"><div class="wrap"><div class="hero" style="padding-top:8px"><div class="eyebrow">Standalone adult romance</div><h1>Midnight Books</h1></div>' + tabs('draw') +
      (b.current.length ? b.current.map(pitchHTML).join('') : '<p class="muted">Five new pitches, every time. You always choose.</p>') +
      (V.note ? '<div class="notice">' + U.esc(V.note) + '</div>' : '') +
      '<div class="row" style="margin:6px 0 16px"><button class="btn ' + (b.current.length ? '' : 'primary') + '" data-act="books-draw"' + (V.busy ? ' disabled' : '') + '>' + (b.current.length ? 'Another five' : 'Show me five') + '</button>' +
      (b.current.length ? '<button class="btn ghost" data-act="books-surprise">Surprise me</button>' : '') + (pinned.length === 2 ? '<button class="btn gold" data-act="books-combine">Combine the two pinned</button>' : '') + '</div>' +
      '<details class="card"><summary>Type your own premise</summary><textarea id="own-prem" rows="3" style="margin-top:8px" placeholder="e.g. Axel runs a night bakery and Yira keeps ordering the wrong bread on purpose"></textarea><div class="row" style="margin-top:8px"><button class="btn sm" data-act="books-own">Use this premise</button></div></details>' +
      '<p class="tiny faint">Pitch history: ' + b.pitchHistory.length + ' shown (skipped ones included) and saved on this device. ' + (MC.AI.enabled(S()) ? 'New pitches come from the live storyteller, checked against all of them.' : 'Without Live AI, pitches come from a local generator of ' + BD.INCITING.length + ' premises; each appears once.') + ' A new pitch must differ from its nearest earlier pitch in at least four of six dimensions.</p></div></div>';
  };
  V.shelf = function (root) {
    const b = B();
    root.innerHTML = '<div class="scroll"><div class="wrap"><div class="hero" style="padding-top:8px"><h1>Midnight Books</h1></div>' + tabs('shelf') +
      (b.shelf.length ? b.shelf.map((bk) => '<div class="listbtn"><span class="t"><b>' + U.esc(bk.pitch.title) + '</b><small>' + U.esc(bk.pitch.location) + ' · ' + (bk.chapters.length ? 'Chapter ' + (bk.bookmark.chapter + 1) + ', paragraph ' + (bk.bookmark.para + 1) : 'not started') + ' · ' + U.date(bk.updated) + '</small></span><button class="btn sm primary" data-act="book-open" data-id="' + bk.id + '">' + (bk.chapters.length ? 'Resume' : 'Open') + '</button><button class="btn sm ghost" data-act="book-delete" data-id="' + bk.id + '" aria-label="Remove ' + U.esc(bk.pitch.title) + '">Remove</button></div>').join('') : '<p class="muted">No books yet. Choose a story and it lands here, with your place saved to the paragraph.</p>') +
      '</div></div>';
  };
  const SELECT = (id, label, opts, val) => '<label class="field"><span>' + label + '</span><select id="' + id + '">' + opts.map((o) => '<option' + (o === val ? ' selected' : '') + '>' + U.esc(o) + '</option>').join('') + '</select></label>';
  V.options = function (root) {
    const p = V.optsFor;
    root.innerHTML = '<div class="scroll"><div class="wrap"><div class="row"><button class="btn ghost" data-act="books-tab" data-sub="draw">← Pitches</button></div>' +
      '<h2 style="margin-top:14px">' + U.esc(p.title) + '</h2><p class="muted">' + U.esc(p.hook) + '</p>' +
      '<p class="small faint">Everything below is optional. The defaults work.</p>' +
      SELECT('o-pov', 'Point of view', ['second-person Yira', 'first-person Yira', 'Axel’s perspective', 'alternating chapters'], 'second-person Yira') +
      SELECT('o-len', 'Length', BD.LENGTHS, p.length) + SELECT('o-tone', 'Tone', BD.TONES, p.tone) +
      SELECT('o-pace', 'Pacing', ['slow burn', 'immediate chemistry', 'established relationship'], 'immediate chemistry') +
      SELECT('o-int', 'Romance intensity', BD.INTENSITY, p.intensity) +
      '<label class="field"><span>Boundaries (anything to avoid)</span><input type="text" id="o-bound" placeholder="optional"></label>' +
      '<label class="check"><input type="checkbox" id="o-skip"> Skip intimate passages (fade to black)</label>' +
      SELECT('o-mode', 'Format', ['prose only', 'interactive branching', 'audiobook (device voice)'], 'prose only') +
      (p.starter ? '<p class="tiny faint">Chapter one of this starter book is included offline and written in second person. Other points of view, and later chapters, are written by the live storyteller.</p>' : '<p class="tiny faint">' + (MC.AI.enabled(S()) ? 'The live storyteller writes each chapter.' : 'This premise has no offline chapter. With Live AI off you can still save it to My Books and copy a ready-made prompt.') + '</p>') +
      '<div class="row"><button class="btn primary" data-act="book-start">Start reading</button></div></div></div>';
  };

  V.reader = function (root) {
    const bk = BK.byId(B(), B().readingId); if (!bk) { V.sub = 'shelf'; return V.shelf(root); }
    const st = MC.Store.settingsFor('books');
    const mode = V.readMode || (st.immersion === 'full' ? 'de' : st.immersion === 'english' ? 'en' : 'bi');
    const ch = bk.chapters[bk.bookmark.chapter];
    const intimateSkip = bk.opts.skipIntimate;
    let body;
    if (!ch) body = '<div class="notice">' + (MC.AI.enabled(S()) ? 'Chapter ' + (bk.chapters.length + 1) + ' is not written yet.' : 'This book has no offline chapter. Connect Live AI in Settings to have it written, or copy the prompt for use elsewhere.') + '</div><div class="row">' + (MC.AI.enabled(S()) ? '<button class="btn primary" data-act="book-next"' + (V.busy ? ' disabled' : '') + '>' + (V.busy ? 'Writing…' : 'Write chapter ' + (bk.chapters.length + 1)) + '</button>' : '') + '<button class="btn" data-act="book-copy">Copy prompt</button></div>';
    else body = '<h2>' + U.esc(ch.title) + '</h2><div class="story reader ' + (mode === 'de' ? 'mode-de' : mode === 'en' ? 'mode-en' : '') + (st.translation === 'always' && mode === 'bi' ? ' always-en' : '') + '" id="reader">' +
      ch.paras.map((p, i) => { const intimate = p[0] === '§'; const txt = intimate ? p.slice(1).trim() : p; if (intimate && intimateSkip) return '<p class="skipped" data-p="' + i + '">An intimate passage, skipped as you asked. <button class="btn sm ghost" data-act="show-intimate" data-i="' + i + '">Show it</button></p>'; return '<p data-p="' + i + '"' + (intimate ? ' class="intimate"' : '') + '>' + UI.para(txt, bk.pitch.title) + '</p>'; }).join('') + '</div>' +
      (ch.vocab && ch.vocab.length ? '<details class="vocab"' + (st.corrections === 'chapter-end' || true ? '' : '') + '><summary>Vocabulary from this chapter</summary><ul class="list">' + ch.vocab.map((v) => '<li class="row"><span><b>' + U.esc(v[0]) + '</b> <span class="muted">' + U.esc(v[1]) + '</span></span><span class="spacer"></span><button class="btn sm ghost" data-act="vocab-save" data-de="' + U.esc(v[0]) + '" data-en="' + U.esc(v[1]) + '">+ Lab</button></li>').join('') + '</ul></details>' : '') +
      '<div class="row" style="margin-top:20px">' + (bk.bookmark.chapter > 0 ? '<button class="btn ghost" data-act="book-prev">← Previous chapter</button>' : '') + '<span class="spacer"></span>' +
      (bk.bookmark.chapter < bk.chapters.length - 1 ? '<button class="btn" data-act="book-nextch">Next chapter →</button>' : (MC.AI.enabled(S()) ? '<button class="btn primary" data-act="book-next"' + (V.busy ? ' disabled' : '') + '>' + (V.busy ? 'Writing…' : 'Write chapter ' + (bk.chapters.length + 1)) + '</button>' : '<button class="btn" data-act="book-copy">Copy prompt for chapter ' + (bk.chapters.length + 1) + '</button>')) + '</div>' +
      (!MC.AI.enabled(S()) && bk.bookmark.chapter >= bk.chapters.length - 1 ? '<p class="tiny faint" style="text-align:right">Later chapters need Live AI (Settings).</p>' : '');
    root.innerHTML = '<div class="scroll" id="read-scroll"><div class="wrap"><div class="row"><button class="btn ghost sm" data-act="books-tab" data-sub="shelf">← My Books</button><span class="spacer"></span>' +
      '<label class="sr" for="rmode">Reading view</label><select id="rmode" style="width:auto" data-act-change="read-mode"><option value="bi"' + (mode === 'bi' ? ' selected' : '') + '>Bilingual (tap German)</option><option value="de"' + (mode === 'de' ? ' selected' : '') + '>German dialogue only</option><option value="en"' + (mode === 'en' ? ' selected' : '') + '>English only (leisure)</option></select>' +
      '<button class="icon" data-act="book-aloud" aria-label="Read aloud from here">' + UI.icon('speaker') + '</button><button class="icon" data-act="book-mark" aria-label="Add bookmark">' + UI.icon('bookmark') + '</button><button class="icon" data-act="book-full" aria-label="Full-screen reading">' + UI.icon('expand') + '</button></div>' +
      '<div class="eyebrow" style="margin-top:14px">' + U.esc(bk.pitch.title) + ' · ' + U.esc(bk.pitch.location) + '</div>' +
      (bk.bookmarks.length ? '<div class="row small" style="margin:6px 0">' + bk.bookmarks.map((m, i) => '<button class="chip" data-act="book-goto" data-i="' + i + '">' + U.esc(m.label) + '</button>').join('') + '</div>' : '') + body + '</div></div>';
    const sc = root.querySelector('#read-scroll');
    // restore the exact paragraph
    const target = root.querySelector('[data-p="' + bk.bookmark.para + '"]');
    if (target && bk.bookmark.para > 0) requestAnimationFrame(() => { sc.scrollTop = target.offsetTop - 80; });
    let tm = null;
    sc.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(() => { const ps = Array.from(root.querySelectorAll('[data-p]')); const top = sc.scrollTop + 90; let cur = 0; ps.forEach((p) => { if (p.offsetTop <= top) cur = +p.dataset.p; }); if (cur !== bk.bookmark.para) { BK.setBookmark(bk, bk.bookmark.chapter, cur); MC.Store.save(); } }, 150); });
    S().ui.lastScene = { kind: 'book', id: bk.id };
  };
  V.openBook = function (id) { B().readingId = id; V.sub = 'read'; MC.Store.save(); MC.App.setTab('books'); };

  const ACTS = new Set();
  const actAsync = async function (act, el) {
    const b = B();
    switch (act) {
      case 'books-new': V.sub = 'draw'; if (!b.current.length) actAsync('books-draw'); MC.App.setTab('books'); return true;
      case 'books-tab': V.sub = el.dataset.sub; MC.App.render(); return true;
      case 'books-tab-shelf': V.sub = 'shelf'; MC.App.setTab('books'); return true;
      case 'books-draw': {
        V.note = null;
        if (MC.AI.enabled(S()) && b.firstDrawUsed) {
          V.busy = true; MC.App.render();
          try {
            const r = await MC.AI.pitches(S());
            const pinned = b.current.filter((p) => b.pinned.indexOf(p.id) >= 0);
            const fresh = r.pitches.filter((p) => BK.isNovel(p.dims, b.pitchHistory)).map((p) => Object.assign(p, { id: U.uid('pitch'), shownAt: U.now() }));
            fresh.forEach((p) => b.pitchHistory.push(p)); b.current = pinned.concat(fresh).slice(0, 5);
            if (r.limited || fresh.length < 5 - pinned.length) V.note = 'The storyteller found only ' + fresh.length + ' pitches different enough from everything you have seen.';
          } catch (e) { V.note = 'Live AI unavailable (' + e.message + '). Showing local pitches instead.'; const d = BK.draw(b); if (d.exhausted) V.note += ' The local pool is used up.'; }
          V.busy = false;
        } else {
          const d = BK.draw(b);
          if (d.exhausted) V.note = d.batch.length ? 'Only ' + d.batch.length + ' unseen local premises were left. Connect Live AI for unlimited new pitches.' : 'You have seen every local premise. Connect Live AI in Settings for new ones. Your pitch history is kept.';
        }
        MC.Store.save(); MC.App.render(); return true;
      }
      case 'pitch-pin': BK.pin(b, el.dataset.id); MC.Store.save(); MC.App.render(); return true;
      case 'books-combine': { const ps = b.current.filter((p) => b.pinned.indexOf(p.id) >= 0); const c = BK.combine(b, ps[0], ps[1]); V.optsFor = c; V.sub = 'options'; MC.Store.save(); MC.App.render(); return true; }
      case 'books-surprise': { const p = BK.surprise(b); V.optsFor = p; V.sub = 'options'; MC.App.render(); return true; }
      case 'books-own': { const v = document.getElementById('own-prem').value.trim(); if (!v) return true; V.optsFor = BK.custom(b, v); V.sub = 'options'; MC.Store.save(); MC.App.render(); return true; }
      case 'pitch-choose': {
        const p = b.current.find((x) => x.id === el.dataset.id);
        const existing = b.shelf.find((bk) => bk.pitch.id === p.id);
        if (existing) { UI.toast('Already on your shelf. Resuming.'); V.openBook(existing.id); return true; }
        V.optsFor = p; V.sub = 'options'; MC.App.render(); return true;
      }
      case 'book-start': {
        const q = (id) => document.getElementById(id);
        const opts = { pov: q('o-pov').value, length: q('o-len').value, tone: q('o-tone').value, pacing: q('o-pace').value, intensity: q('o-int').value, boundaries: q('o-bound').value.trim(), skipIntimate: q('o-skip').checked, mode: q('o-mode').value };
        const bk = BK.start(b, V.optsFor, opts); MC.Store.save(); V.openBook(bk.id);
        if (!bk.chapters.length && MC.AI.enabled(S())) actAsync('book-next');
        return true;
      }
      case 'book-open': V.openBook(el.dataset.id); return true;
      case 'book-delete': UI.confirm('Remove this book?', 'Removes it from My Books, with its bookmark. Its pitch stays in your history so it is not shown again as new.', 'Remove').then((ok) => { if (!ok) return; b.shelf = b.shelf.filter((x) => x.id !== el.dataset.id); MC.Store.save(); MC.App.render(); }); return true;
      case 'book-prev': { const bk = BK.byId(b, b.readingId); BK.setBookmark(bk, bk.bookmark.chapter - 1, 0); MC.Store.save(); MC.App.render(); return true; }
      case 'book-nextch': { const bk = BK.byId(b, b.readingId); BK.setBookmark(bk, bk.bookmark.chapter + 1, 0); MC.Store.save(); MC.App.render(); return true; }
      case 'book-next': {
        const bk = BK.byId(b, b.readingId); V.busy = true; MC.App.render();
        try { const r = await MC.AI.chapter(S(), bk); bk.chapters.push({ title: r.title, paras: r.paras, vocab: r.vocab }); if (r.notes) bk.notes = r.notes; BK.setBookmark(bk, bk.chapters.length - 1, 0); }
        catch (e) { UI.toast('Could not write the chapter: ' + e.message); }
        V.busy = false; MC.Store.save(); MC.App.render(); return true;
      }
      case 'book-copy': { const bk = BK.byId(b, b.readingId); const txt = BK.prompt(bk); try { await navigator.clipboard.writeText(txt); UI.toast('Prompt copied'); } catch (e) { UI.modal('<h2>Prompt</h2><textarea rows="12" readonly>' + U.esc(txt) + '</textarea><div class="row" style="margin-top:10px"><span class="spacer"></span><button class="btn" data-close>Close</button></div>'); } return true; }
      case 'book-mark': { const bk = BK.byId(b, b.readingId); BK.addBookmark(bk, bk.bookmark.chapter, bk.bookmark.para); MC.Store.save(); UI.toast('Bookmark added'); MC.App.render(); return true; }
      case 'book-goto': { const bk = BK.byId(b, b.readingId); const m = bk.bookmarks[+el.dataset.i]; BK.setBookmark(bk, m.chapter, m.para); MC.Store.save(); MC.App.render(); return true; }
      case 'show-intimate': { const bk = BK.byId(b, b.readingId); bk.opts.skipIntimate = false; MC.Store.save(); MC.App.render(); return true; }
      case 'vocab-save': UI.savePhrase(el.dataset.de, el.dataset.en, 'Midnight Books'); return true;
      case 'book-aloud': {
        if (!S().settings.sound) { UI.toast('Sound is off in Settings'); return true; }
        const bk = BK.byId(b, b.readingId); const ch = bk.chapters[bk.bookmark.chapter]; if (!ch) return true;
        if (MC.V.speaking) { MC.V.stop(); return true; }
        let i = bk.bookmark.para;
        const next = () => { if (i >= ch.paras.length) return; const p = ch.paras[i].replace(/^§/, ''); const de = MC.BK.segments(p).filter((s) => s.de).map((s) => s.de).join(' … '); const target = document.querySelector('[data-p="' + i + '"]'); if (target) target.scrollIntoView({ block: 'center', behavior: 'smooth' }); i++; if (!de) return next(); MC.V.say(de, { rate: MC.Store.settingsFor('books').voiceSpeed, onend: next }); };
        UI.toast('Reading the German dialogue aloud (device voice). Tap again to stop.'); next(); return true;
      }
      case 'book-full': { const r = document.getElementById('reader'); if (!r) return true; document.getElementById('overlay').innerHTML = '<div class="fullscreen" role="dialog" aria-label="Full-screen reading"><div class="wrap"><div class="row"><span class="eyebrow">' + U.esc(BK.byId(b, b.readingId).pitch.title) + '</span><span class="spacer"></span><button class="btn sm" data-act="close-overlay">Close</button></div><div class="' + r.className + '" style="margin-top:14px">' + r.innerHTML + '</div></div></div>'; return true; }
    }
    return false;
  };
  ['book-aloud', 'book-copy', 'book-delete', 'book-full', 'book-goto', 'book-mark', 'book-next', 'book-nextch', 'book-open', 'book-prev', 'book-start', 'books-combine', 'books-draw', 'books-new', 'books-own', 'books-surprise', 'books-tab', 'books-tab-shelf', 'pitch-choose', 'pitch-pin', 'show-intimate', 'vocab-save'].forEach((a) => ACTS.add(a));
  V.act = function (act, el) { if (!ACTS.has(act)) return false; actAsync(act, el).catch((e) => { console.error(e); UI.toast('Something went wrong: ' + e.message); }); return true; };
  V.change = function (act, el) { if (act === 'read-mode') { V.readMode = el.value; MC.App.render(); return true; } return false; };
})(typeof window !== 'undefined' ? window : globalThis);
