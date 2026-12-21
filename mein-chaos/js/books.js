/* Mein Chaos — Midnight Books: five fresh pitches per draw, a novelty rule against all shown pitches,
   pinning/combining, a separate My Books shelf and exact-paragraph bookmarks. Book state never touches the Berlin game. */
(function (g) {
  'use strict';
  const MC = g.MC; const U = MC.U; const BD = MC.BD;
  const BK = MC.BK = {};
  BK.DIMS = ['setting', 'relationship', 'inciting', 'conflict', 'device', 'resolution'];
  BK.MIN_DIFF = 4;

  BK.diff = (a, b) => BK.DIMS.filter((d) => U.norm(a[d]) !== U.norm(b[d])).length;
  /** Smallest difference to any earlier pitch (the "nearest prior pitch"). */
  BK.nearest = (dims, prior) => prior.reduce((m, p) => Math.min(m, BK.diff(dims, p.dims)), 6);
  BK.isNovel = function (dims, prior) {
    if (prior.some((p) => U.norm(p.dims.inciting) === U.norm(dims.inciting))) return false; // no recycled twists or renamed plots
    return BK.nearest(dims, prior) >= BK.MIN_DIFF;
  };

  function make(inc, rnd) {
    const rel = U.pick(inc.rels, rnd);
    const dims = { setting: U.pick(inc.settings, rnd), relationship: rel, inciting: inc.id, conflict: U.pick(BD.CONFLICTS, rnd), device: U.pick(BD.DEVICES, rnd), resolution: U.pick(BD.RESOLUTIONS, rnd) };
    return {
      id: U.uid('pitch'), title: inc.title, location: dims.setting, relationship: rel, trope: inc.trope, problem: dims.conflict,
      de: inc.de, en: inc.en, tone: U.pick(BD.TONES, rnd), intensity: U.pick(BD.INTENSITY.slice(0, 3), rnd), length: U.pick(BD.LENGTHS, rnd), hook: inc.hook, dims: dims, shownAt: U.now()
    };
  }

  /**
   * Draw a batch of five. Pinned pitches stay; the rest are replaced. Every candidate is checked against the
   * full history (including skipped pitches) and against the rest of the batch. Tropes are unique within a batch.
   */
  BK.draw = function (books, rnd) {
    rnd = rnd || Math.random;
    const pinned = books.current.filter((p) => books.pinned.indexOf(p.id) >= 0);
    let batch = pinned.slice();
    if (!books.firstDrawUsed && books.starterEligible) {
      books.firstDrawUsed = true; books.starterEligible = false;
      const starters = BD.STARTERS.map((s) => Object.assign(U.clone(s), { id: 'pitch_' + s.id, starter: s.id, shownAt: U.now() }));
      books.current = starters; starters.forEach((s) => books.pitchHistory.push(s));
      return { batch: starters, exhausted: false };
    }
    const prior = books.pitchHistory.slice();
    const pool = U.shuffle(BD.INCITING.filter((i) => !prior.some((p) => p.dims.inciting === i.id)), rnd);
    for (const inc of pool) {
      if (batch.length >= 5) break;
      if (batch.some((b) => b.trope === inc.trope)) continue;
      let ok = null;
      for (let t = 0; t < 40 && !ok; t++) { const c = make(inc, rnd); if (BK.isNovel(c.dims, prior.concat(batch))) ok = c; }
      if (ok) batch.push(ok);
    }
    // relax the per-batch trope rule only if the pool is nearly empty (never the novelty rule)
    if (batch.length < 5) for (const inc of pool) { if (batch.length >= 5) break; if (batch.some((b) => b.dims.inciting === inc.id)) continue; for (let t = 0; t < 40; t++) { const c = make(inc, rnd); if (BK.isNovel(c.dims, prior.concat(batch))) { batch.push(c); break; } } }
    const fresh = batch.filter((b) => pinned.indexOf(b) < 0);
    fresh.forEach((b) => books.pitchHistory.push(b));
    books.current = batch;
    return { batch: batch, exhausted: batch.length < 5, remaining: pool.length - fresh.length };
  };
  BK.pin = function (books, id) {
    const i = books.pinned.indexOf(id);
    if (i >= 0) { books.pinned.splice(i, 1); return false; }
    if (books.pinned.length >= 2) books.pinned.shift();
    books.pinned.push(id); return true;
  };
  /** Combine two pinned pitches into a new premise (counts as its own pitch in history). */
  BK.combine = function (books, a, b) {
    const dims = { setting: a.dims.setting, relationship: b.dims.relationship, inciting: a.dims.inciting + '+' + b.dims.inciting, conflict: b.dims.conflict, device: a.dims.device, resolution: b.dims.resolution };
    const p = { id: U.uid('pitch'), title: a.title + ' / ' + b.title, location: a.location, relationship: b.relationship, trope: a.trope + ' + ' + b.trope, problem: b.problem, de: a.de, en: a.en, tone: a.tone, intensity: b.intensity, length: a.length, hook: a.hook + ' Meanwhile: ' + b.hook.charAt(0).toLowerCase() + b.hook.slice(1), dims: dims, combined: [a.id, b.id], shownAt: U.now() };
    books.pitchHistory.push(p); return p;
  };
  BK.custom = function (books, text) {
    const p = { id: U.uid('pitch'), title: 'Eigene Idee', location: 'Your premise', relationship: 'your call', trope: 'your call', problem: text, de: '', en: '', tone: 'romantic comedy', intensity: 'warm', length: 'novella · ~2 h', hook: text, dims: { setting: 'custom:' + text.slice(0, 40), relationship: 'custom', inciting: 'custom:' + U.norm(text).slice(0, 60), conflict: 'custom', device: 'custom', resolution: 'custom' }, custom: true, shownAt: U.now() };
    books.pitchHistory.push(p); return p;
  };
  BK.surprise = (books, rnd) => U.pick(books.current, rnd);

  /* ---------- shelf ---------- */
  BK.DEFAULT_OPTS = { pov: 'second-person Yira', length: null, tone: null, pacing: 'immediate chemistry', intensity: null, boundaries: '', skipIntimate: false, mode: 'interactive' };
  BK.start = function (books, pitch, opts) {
    const book = { id: U.uid('book'), pitch: U.clone(pitch), opts: Object.assign({}, BK.DEFAULT_OPTS, { length: pitch.length, tone: pitch.tone, intensity: pitch.intensity }, opts || {}), chapters: [], bookmark: { chapter: 0, para: 0 }, created: U.now(), updated: U.now(), status: 'reading', notes: { outline: '', timeline: [], promises: [], ending: '' }, bookmarks: [] };
    if (pitch.starter && BD.CHAPTERS[pitch.starter]) book.chapters = U.clone(BD.CHAPTERS[pitch.starter]);
    books.shelf.unshift(book); books.readingId = book.id; return book;
  };
  BK.byId = (books, id) => books.shelf.find((b) => b.id === id);
  BK.setBookmark = function (book, chapter, para) { book.bookmark = { chapter: chapter, para: para }; book.updated = U.now(); };
  BK.addBookmark = function (book, chapter, para, label) { book.bookmarks.push({ chapter: chapter, para: para, label: label || ('Ch. ' + (chapter + 1) + ' ¶' + (para + 1)), at: U.now() }); };
  /** From the After Dark thread: a user-approved premise becomes a brand new book; the thread is untouched. */
  BK.fromPremise = function (books, premise, title) {
    const p = BK.custom(books, premise); p.title = title || 'After Dark';
    return BK.start(books, p, { pacing: 'established relationship' });
  };
  /* ---------- interactive choices ---------- */
  BK.interactive = (book) => !/straight/.test(book.opts.mode || '');
  BK.choicesFor = function (book, ci) {
    const ch = book.chapters[ci]; if (!ch) return [];
    if (ch.choices) return ch.choices;
    const set = book.pitch.starter && BD.CHOICES && BD.CHOICES[book.pitch.starter];
    return (set && set[ci]) || [];
  };
  BK.pickOf = (book, ci, k) => (book.picks || {})[ci + '-' + k] || null;
  /** Record a choice (option id, or own words). Later choices in the same chapter are cleared: the path changed. */
  BK.pick = function (book, ci, k, pick) {
    book.picks = book.picks || {};
    Object.keys(book.picks).forEach((key) => { const [c, j] = key.split('-').map(Number); if (c === ci && j > k) delete book.picks[key]; });
    book.picks[ci + '-' + k] = Object.assign({ at: U.now() }, pick); book.updated = U.now();
  };
  BK.unpick = function (book, ci, k) { BK.pick(book, ci, k, {}); delete book.picks[ci + '-' + k]; };
  /** The chapter as the reader sees it: printed paragraphs, branch paragraphs, choice cards. Stops at an open choice. */
  BK.layout = function (book, ci) {
    const ch = book.chapters[ci]; if (!ch) return [];
    const choices = BK.interactive(book) ? BK.choicesFor(book, ci) : [];
    const out = []; let skipTo = -1;
    for (let i = 0; i < ch.paras.length; i++) {
      if (i > skipTo) out.push({ kind: 'p', i: i, text: ch.paras[i] });
      for (let k = 0; k < choices.length; k++) {
        const c = choices[k]; if (c.after !== i) continue;
        const pk = BK.pickOf(book, ci, k);
        if (!pk || (!pk.id && !pk.own)) { out.push({ kind: 'choice', k: k, choice: c }); return out; }
        const opt = c.options.find((o) => o.id === pk.id);
        out.push({ kind: 'chosen', k: k, choice: c, option: opt, own: pk.own });
        if (pk.own) { out.push({ kind: 'own', k: k, text: pk.own }); (c.own || []).forEach((t) => out.push({ kind: 'b', k: k, text: t })); if (c.replace) skipTo = i + c.replace; }
        else if (opt && !opt.main) { opt.paras.forEach((t) => out.push({ kind: 'b', k: k, text: t })); if (c.replace) skipTo = i + c.replace; }
      }
    }
    return out;
  };
  /** The reader's path so far, for the storyteller writing the next chapter. */
  BK.path = function (book) {
    const out = [];
    book.chapters.forEach((ch, ci) => BK.choicesFor(book, ci).forEach((c, k) => {
      const pk = BK.pickOf(book, ci, k); if (!pk) return;
      const o = c.options.find((x) => x.id === pk.id);
      out.push({ chapter: ci + 1, moment: c.prompt, chose: pk.own ? 'own words: ' + pk.own : o ? o.de + ' (' + o.en + ')' : '', next: o && o.next ? o.next : (c.end && pk.own ? 'Continue from Yira’s own words.' : '') });
    }));
    return out;
  };
  /** Render a paragraph string to segments: text and {de, en} dialogue. */
  BK.segments = function (para) {
    const out = []; const re = /\{([^|{}]+)\|([^{}]+)\}/g; let last = 0, m;
    while ((m = re.exec(para))) { if (m.index > last) out.push({ t: para.slice(last, m.index) }); out.push({ de: m[1], en: m[2] }); last = re.lastIndex; }
    if (last < para.length) out.push({ t: para.slice(last) });
    return out;
  };
  BK.prompt = function (book) {
    const p = book.pitch, o = book.opts;
    return ['Write chapter ' + (book.chapters.length + 1) + ' of an original adult romance.',
      'Title: ' + p.title + '. Setting: ' + p.location + '. Relationship at page one: ' + p.relationship + '. Trope: ' + p.trope + '.',
      'Hook: ' + p.hook, 'Central problem: ' + p.problem,
      'Leads: Yira and Axel König, a loyal German vampire (apparently 36, 6′4″, black swept-back hair, pale blue-gray eyes, tattoos on neck, arms and hands). Axel never cheats or courts a rival. Vanessa is his younger sister. Everyone is an adult.',
      'POV: ' + o.pov + '. Tone: ' + o.tone + '. Pacing: ' + o.pacing + '. Intensity: ' + o.intensity + (o.boundaries ? '. Boundaries: ' + o.boundaries : '') + (o.skipIntimate ? '. Fade to black at intimate moments.' : '') + '.',
      BK.path(book).length ? 'The reader’s choices so far: ' + BK.path(book).map((x) => 'Ch. ' + x.chapter + ': ' + x.chose + (x.next ? ' → ' + x.next : '')).join(' | ') : '',
      'Write 900–1,500 words of prose. German dialogue with English in parentheses.' + (BK.interactive(book) ? ' Stop at two moments to let the reader choose what Yira says or does (three options, each with the German line), and follow the reader’s choice.' : ' No quizzes or menus.')].filter(Boolean).join('\n');
  };
})(typeof window !== 'undefined' ? window : globalThis);
