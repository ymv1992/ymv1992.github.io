/* Mein Chaos — German Lab and Surprise Me scenarios. Every station starts a real exercise. */
(function (g) {
  'use strict';
  const MC = g.MC; const U = MC.U; const UI = MC.UI; const L = MC.LAB; const G = MC.G; const SC = MC.SC;
  const V = MC.Lab = { sub: 'home', ex: null };
  const S = () => MC.Store.state;
  const lab = () => S().lab;
  const st = () => MC.Store.settingsFor('lab');

  V.render = function (root) {
    if (V.sub === 'scenario') return V.scenario(root);
    if (V.sub !== 'home') return V.station(root);
    const due = G.due(lab()); const can = G.canSay(lab());
    const rules = lab().rules || {};
    root.innerHTML = '<div class="scroll"><div class="wrap"><div class="hero" style="padding-top:8px"><div class="eyebrow">German, and only German</div><h1>The Lab</h1></div>' +
      '<div class="row"><button class="btn primary" data-act="surprise">Surprise Me · side scenario</button>' + (due.length ? '<button class="btn gold" data-act="lab-open" data-id="crypt">' + due.length + ' phrase' + (due.length > 1 ? 's' : '') + ' due</button>' : '') + '</div>' +
      '<h3 style="margin-top:20px">Where you are</h3><div class="skills">' + G.SKILLS.map((k) => '<div><b>' + k[0].toUpperCase() + k.slice(1) + '</b><span>' + U.esc(G.estimate(lab(), k, st().level).label) + '</span></div>').join('') + '</div>' +
      '<p class="tiny faint">Estimated only from your actual attempts. English replies move stories but never count as German. Speaking counts only transcribed attempts; nothing here can hear pronunciation from text.</p>' +
      '<h3>What you can now say</h3>' + (can.length || Object.keys(rules).some((r) => rules[r].independent) ?
        '<ul class="list">' + can.slice(0, 8).map((p) => '<li><b lang="de" data-en="' + U.esc(p.en) + '">' + U.esc(p.de) + '</b> <span class="muted small">' + U.esc(p.en) + '</span>' + (p.independentUses ? ' <span class="tiny gold">used on your own ×' + p.independentUses + '</span>' : '') + '</li>').join('') +
        Object.keys(rules).filter((r) => rules[r].independent).map((r) => '<li><b>' + U.esc(G.RULES[r]) + '</b><br><span class="small muted">Used unprompted in a new situation ×' + rules[r].independent + ': ' + U.esc(rules[r].examples.slice(-3).join(', ')) + '</span></li>').join('') + '</ul>'
        : '<p class="small muted">Nothing yet. Save phrases with “+ Lab” from any bubble, paragraph or transcript, then use them somewhere new.</p>') +
      '<h3 style="margin-top:16px">Stations</h3>' + L.STATIONS.map((s) => '<button class="listbtn" data-act="lab-open" data-id="' + s.id + '"><span class="t"><b>' + s.name + '</b><small>' + s.blurb + '</small></span><span class="n">' + (s.id === 'crypt' ? lab().phrases.length : '') + '</span></button>').join('') +
      '<p class="tiny faint" style="margin-top:14px">No streaks, no penalties. Missed items come back later this session, then after about 1, 3, 7, 14 and 30 days, sooner if you struggle.</p></div></div>';
  };
  function head(title) { return '<div class="row"><button class="btn ghost sm" data-act="lab-home">← Lab</button><span class="spacer"></span><span class="eyebrow">' + U.esc(title) + '</span></div>'; }

  V.start = function (id) {
    V.sub = id; V.done = 0; V.right = 0;
    if (id === 'morgue') V.ex = { items: L.morgueItems(S(), 8), i: 0, ans: null };
    if (id === 'surgery') V.ex = Object.assign(L.surgeryItem(S()), { order: [], sel: -1, result: null });
    if (id === 'pron') { const r = L.recentGerman(S()).filter((s) => s.split(' ').length <= 10); V.ex = { list: r.length ? r.slice(0, 8) : L.LISTEN.slice(), i: 0, heard: null }; }
    if (id === 'double') V.ex = { items: U.shuffle(L.DOUBLE), i: 0, ans: null };
    if (id === 'profanity') V.ex = { items: U.shuffle(L.PROFANITY.filter((p) => p.lvl <= Math.max(1, Math.ceil(st().sliders.profanity / 20)))), i: 0, ans: null };
    if (id === 'tone') V.ex = { items: U.shuffle(L.TONE), i: 0, ans: null };
    if (id === 'listen') { const r = L.recentGerman(S()).filter((s) => s.split(' ').length <= 9); V.ex = { list: U.shuffle(r.concat(L.LISTEN)).slice(0, 8), i: 0, typed: null, rate: st().voiceSpeed, noise: 0 }; }
    if (id === 'crypt') V.ex = { queue: G.due(lab()), i: 0, show: false };
    MC.App.render();
  };
  V.station = function (root) {
    const id = V.sub, x = V.ex; const s = L.STATIONS.find((y) => y.id === id);
    let h = head(s.name) + '<h2 style="margin-top:12px">' + s.name + '</h2>';
    if (id === 'morgue') {
      const it = x.items[x.i];
      if (!it) h += doneHTML();
      else h += '<p class="small faint">' + (it.recent ? 'From your recent scenes' : 'Core vocabulary') + ' · ' + (x.i + 1) + ' of ' + x.items.length + '</p><div class="big">___ ' + U.esc(it.noun) + '</div><div class="opts">' + ['der', 'die', 'das'].map((a) => '<button class="btn opt ' + (x.ans ? (a === it.art ? 'right' : a === x.ans ? 'wrong' : '') : '') + '" data-act="morgue" data-a="' + a + '"' + (x.ans ? ' disabled' : '') + '>' + a + '</button>').join('') + '</div>' +
        (x.ans ? '<p>' + (x.ans === it.art ? 'Right. ' : 'It’s <b>' + it.art + '</b>. ') + '<b>' + it.art + ' ' + U.esc(it.noun) + '</b>, plural <b>' + U.esc(it.plural) + '</b>: ' + U.esc(it.en) + '.</p><button class="btn primary" data-act="lab-next">Next</button>' : '');
    }
    if (id === 'surgery') {
      h += '<p class="small faint">' + (x.recent ? 'A sentence from your recent scenes.' : 'A sentence from the story.') + ' Drag words into place, or use Tab to reach a word, Enter to pick it, and arrow keys to move it.</p>' +
        '<div class="tokens" id="tok" role="listbox" aria-label="Words in order">' + x.tokens.map((w, i) => '<button class="token ' + (x.sel === i ? 'sel' : '') + '" draggable="true" data-i="' + i + '" role="option" aria-selected="' + (x.sel === i) + '">' + U.esc(w) + '</button>').join('') + '</div>' +
        (x.result == null ? '<button class="btn primary" data-act="surgery-check">Check</button>' : (x.result ? '<p>Correct: <b>' + U.esc(x.answer.join(' ')) + '</b></p>' : '<p>Not quite. <b>' + U.esc(x.answer.join(' ')) + '</b></p>') + '<button class="btn primary" data-act="lab-restart">Another sentence</button>');
    }
    if (id === 'pron') {
      const t = x.list[x.i];
      if (!t) h += doneHTML();
      else h += '<div class="big">' + U.esc(t) + '</div><div class="row"><button class="btn" data-act="pron-hear" data-r="1">Hear it</button><button class="btn" data-act="pron-hear" data-r="0.6">Slowly</button><button class="btn primary" data-act="pron-say">' + UI.icon('mic') + ' Say it</button></div>' +
        '<p class="tiny faint">' + U.esc(MC.V.voiceLabel()) + '. Recognition is your browser’s; it shows what it transcribed, word by word. It is not a pronunciation score.' + (MC.V.canListen() ? '' : ' Speech input isn’t supported in this browser; you can still listen and repeat.') + '</p>' +
        (x.heard != null ? '<p>Heard: “' + U.esc(x.heard) + '”</p><p class="marks">' + L.wordMatch(t, x.heard).marks.map((m) => '<span class="' + (m.ok ? 'ok' : 'no') + '">' + U.esc(m.w) + '</span>').join('') + '</p>' : '') +
        '<div class="row"><button class="btn ghost" data-act="lab-next">Next phrase</button></div>';
    }
    if (id === 'double' || id === 'tone' || id === 'profanity') {
      const it = x.items[x.i];
      if (!it) h += doneHTML();
      else if (id === 'double') h += '<div class="big"' + (x.ans != null ? ' lang="de"' : '') + '>' + U.esc(it.de) + '</div><p>' + U.esc(it.q) + '</p><div class="opts" style="flex-direction:column">' + it.opts.map((o, k) => '<button class="btn opt ' + (x.ans != null ? (k === it.a ? 'right' : k === x.ans ? 'wrong' : '') : '') + '" data-act="mc" data-k="' + k + '"' + (x.ans != null ? ' disabled' : '') + '>' + U.esc(o) + '</button>').join('') + '</div>' + (x.ans != null ? '<p class="small">' + U.esc(it.why) + '</p><button class="btn primary" data-act="lab-next">Next</button>' : '');
      else if (id === 'tone') h += '<p>Talking to: <b>' + U.esc(it.who) + '</b></p><div class="opts" style="flex-direction:column">' + it.opts.map((o, k) => '<button class="btn opt ' + (x.ans != null ? (k === it.a ? 'right' : k === x.ans ? 'wrong' : '') : '') + '" data-act="mc" data-k="' + k + '"' + (x.ans != null ? ' disabled' : '') + '>' + U.esc(o) + '</button>').join('') + '</div>' + (x.ans != null ? '<p class="small">' + U.esc(it.why) + '</p><button class="btn primary" data-act="lab-next">Next</button>' : '');
      else h += '<p class="small faint">Showing up to level ' + Math.max(1, Math.ceil(st().sliders.profanity / 20)) + ' of 5 (Profanity slider in Settings).</p><div class="big" lang="de">' + U.esc(it.de) + '</div><p>How strong is it? 1 = mild, 5 = fighting words.</p><div class="opts">' + [1, 2, 3, 4, 5].map((k) => '<button class="btn opt ' + (x.ans != null ? (k === it.lvl ? 'right' : k === x.ans ? 'wrong' : '') : '') + '" data-act="mc" data-k="' + k + '"' + (x.ans != null ? ' disabled' : '') + '>' + k + '</button>').join('') + '</div>' + (x.ans != null ? '<p><b>' + U.esc(it.en) + '</b>. Level ' + it.lvl + '. ' + U.esc(it.ok) + '</p><button class="btn primary" data-act="lab-next">Next</button>' : '');
    }
    if (id === 'listen') {
      const t = x.list[x.i];
      if (!t) h += doneHTML();
      else h += '<p class="small faint">' + (x.i + 1) + ' of ' + x.list.length + '. Speech speed and noise are independent.</p><div class="row"><button class="btn primary" data-act="listen-play">Play</button></div>' +
        '<label class="field" style="margin-top:12px"><span>Speech speed: ' + x.rate + '×</span><input type="range" min="0.5" max="1.25" step="0.05" value="' + x.rate + '" data-act-change="listen-rate"></label>' +
        '<label class="field"><span>Background noise: ' + Math.round(x.noise * 100) + '%</span><input type="range" min="0" max="1" step="0.05" value="' + x.noise + '" data-act-change="listen-noise"></label>' +
        '<form id="dict" class="row"><input type="text" id="dict-in" placeholder="Type what you hear" aria-label="Type what you hear"' + (x.typed != null ? ' disabled' : '') + '><button class="btn" type="submit"' + (x.typed != null ? ' disabled' : '') + '>Check</button></form>' +
        (x.typed != null ? '<p class="marks" style="margin-top:8px">' + L.dictationScore(t, x.typed).marks.map((m) => '<span class="' + (m.ok ? 'ok' : 'no') + '">' + U.esc(m.w) + '</span>').join('') + '</p><p>' + U.esc(t) + '</p><div class="row"><button class="btn primary" data-act="lab-next">Next</button><button class="btn ghost" data-act="save-listen">+ Lab</button></div>' : '') +
        (MC.V.canSpeak() ? '' : '<p class="notice">Speech isn’t available in this browser, so the Listening Booth can’t play audio here.</p>');
    }
    if (id === 'crypt') {
      const it = x.queue[x.i];
      h += '<details class="card"><summary>Add a phrase yourself</summary><p class="tiny faint" style="margin-top:6px">Only the phrase you type is stored, never the message around it.</p><label class="field"><span>German</span><input type="text" id="man-de"></label><label class="field"><span>English (optional)</span><input type="text" id="man-en"></label><button class="btn sm" data-act="crypt-add">Save</button></details>';
      const listHTML = (lab().phrases.length ? '<h3 style="margin-top:18px">Saved (' + lab().phrases.length + ')</h3>' + '<ul class="list">' + lab().phrases.slice(0, 30).map((p) => '<li class="row"><span><b lang="de" data-en="' + U.esc(p.en) + '">' + U.esc(p.de) + '</b> <span class="muted small">' + U.esc(p.en) + '</span><br><span class="tiny faint">' + U.esc(p.source) + ' · next review ' + U.date(p.due) + (p.independentUses ? ' · used on your own ×' + p.independentUses : '') + '</span></span><span class="spacer"></span><button class="btn sm ghost" data-act="crypt-del" data-id="' + p.id + '" aria-label="Delete phrase">Delete</button></li>').join('') + '</ul>' : '');
      if (!it) h += '<p class="muted">Nothing due right now.</p>' + listHTML;
      else h += '<p class="small faint">' + (x.i + 1) + ' of ' + x.queue.length + ' due</p><div class="card"><div class="small muted">' + U.esc(it.en || 'Say it in German') + '</div>' + (x.show ? '<div class="big" lang="de" data-en="' + U.esc(it.en || '') + '">' + U.esc(it.de) + '</div><div class="opts">' + [['0', 'Forgot'], ['1', 'Hard'], ['2', 'Good'], ['3', 'Easy']].map((q) => '<button class="btn" data-act="crypt-grade" data-q="' + q[0] + '">' + q[1] + '</button>').join('') + '</div>' : '<form id="crypt-form" class="row" style="margin-top:8px"><input type="text" id="crypt-in" placeholder="Type it from memory (optional)" aria-label="Type the German"><button class="btn primary" type="submit">Show</button></form>') + '</div>' + (x.typedOk != null ? '<p class="small">' + (x.typedOk ? 'You had it.' : 'Compare with yours: ' + U.esc(x.typed)) + '</p>' : '') + listHTML;
    }
    root.innerHTML = '<div class="scroll"><div class="wrap">' + h + '</div></div>';
    bindStation(root);
  };
  function doneHTML() { return '<p>Done: ' + V.right + ' of ' + V.done + '. Missed ones are in the Memory Crypt and will come back later this session.</p><div class="row"><button class="btn primary" data-act="lab-restart">Again</button><button class="btn ghost" data-act="lab-home">Back to the Lab</button></div>'; }
  function missed(de, en, src) { const p = G.addPhrase(lab(), { de: de, en: en, source: src, missed: true }); if (p) { p.due = U.now() + G.INTERVALS[0]; } }
  function bindStation(root) {
    const x = V.ex;
    const df = root.querySelector('#dict'); if (df) df.addEventListener('submit', (e) => { e.preventDefault(); const v = root.querySelector('#dict-in').value; x.typed = v; const r = L.dictationScore(x.list[x.i], v); const ok = r.ratio >= 0.8; G.attempt(lab(), 'listening', ok); V.done++; if (ok) V.right++; else missed(x.list[x.i], '', 'Listening Booth'); MC.Store.save(); MC.App.render(); });
    const cf = root.querySelector('#crypt-form'); if (cf) cf.addEventListener('submit', (e) => { e.preventDefault(); const v = root.querySelector('#crypt-in').value.trim(); const it = x.queue[x.i]; x.show = true; if (v) { x.typed = v; x.typedOk = U.norm(v) === U.norm(it.de); G.attempt(lab(), 'writing', x.typedOk, 'review'); G.trackRules(lab(), v, null); } else x.typedOk = null; MC.Store.save(); MC.App.render(); });
    const tok = root.querySelector('#tok'); if (!tok) return;
    let dragI = null;
    tok.addEventListener('dragstart', (e) => { const b = e.target.closest('.token'); if (!b) return; dragI = +b.dataset.i; b.classList.add('drag'); });
    tok.addEventListener('dragover', (e) => e.preventDefault());
    tok.addEventListener('drop', (e) => { e.preventDefault(); const b = e.target.closest('.token'); if (dragI == null) return; const to = b ? +b.dataset.i : x.tokens.length - 1; move(dragI, to); dragI = null; });
    // touch drag
    let tStart = null;
    tok.addEventListener('pointerdown', (e) => { const b = e.target.closest('.token'); if (b && e.pointerType !== 'mouse') { tStart = +b.dataset.i; b.classList.add('drag'); } });
    tok.addEventListener('pointerup', (e) => { if (tStart == null) return; const el = document.elementFromPoint(e.clientX, e.clientY); const b = el && el.closest('.token'); if (b && +b.dataset.i !== tStart) move(tStart, +b.dataset.i); else { x.sel = tStart; MC.App.render(); } tStart = null; });
    tok.addEventListener('click', (e) => { const b = e.target.closest('.token'); if (!b || e.detail === 0 && false) return; const i = +b.dataset.i; if (x.sel === -1) x.sel = i; else if (x.sel === i) x.sel = -1; else { move(x.sel, i); return; } MC.App.render(); focusTok(i); });
    tok.addEventListener('keydown', (e) => { const b = e.target.closest('.token'); if (!b) return; const i = +b.dataset.i; if (x.sel === i && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); const to = U.clamp(i + (e.key === 'ArrowLeft' ? -1 : 1), 0, x.tokens.length - 1); move(i, to, true); } });
  }
  function focusTok(i) { const t = document.querySelector('.token[data-i="' + i + '"]'); if (t) t.focus(); }
  function move(from, to, keepSel) { const x = V.ex; const w = x.tokens.splice(from, 1)[0]; x.tokens.splice(to, 0, w); x.sel = keepSel ? to : -1; MC.App.render(); focusTok(to); }

  /* ---------- Surprise Me ---------- */
  V.scenario = function (root) {
    const sc = SC.byId(V.sc.id); const step = sc.steps[V.sc.step];
    const sp = st();
    const chips = step.chips || [];
    root.innerHTML = '<div class="scroll"><div class="wrap">' + head('Surprise Me') +
      '<h2 style="margin-top:12px">' + U.esc(sc.title) + '</h2><p class="small"><b class="gold">Objective:</b> ' + U.esc(sc.objective) + '</p>' +
      '<div class="row small"><button class="btn sm ghost" data-act="sc-hear">Hear the German</button><label class="small">Noise <input type="range" min="0" max="1" step="0.05" value="' + V.sc.noise + '" data-act-change="sc-noise" style="width:110px;vertical-align:middle" aria-label="Background noise"></label><label class="small">Speed <input type="range" min="0.5" max="1.25" step="0.05" value="' + V.sc.rate + '" data-act-change="sc-rate" style="width:110px;vertical-align:middle" aria-label="Speech speed"></label></div>' +
      '<div class="story" style="margin-top:12px">' + V.sc.trail.map((t) => '<p>' + UI.para(t, sc.title) + '</p>').join('') + '<p class="fade-in">' + UI.para(step.text, sc.title) + '</p></div>' +
      (V.sc.retry ? '<div class="reaction">' + UI.para(V.sc.retry, sc.title) + '</div>' : '') +
      (step.end ? '<div class="notice">Ending: ' + (step.end === 'good' ? 'objective complete' : 'mixed result') + '.</div><div class="row"><button class="btn primary" data-act="sc-replay">Replay</button><button class="btn" data-act="surprise">Another scenario</button><button class="btn ghost" data-act="lab-home">Back to the Lab</button></div>' :
        '<p class="small"><b>' + U.esc(step.prompt) + '</b></p>' + (chips.length ? '<div class="row">' + chips.map((c, i) => '<button class="chip" data-act="sc-chip" data-i="' + i + '" title="' + U.esc(c.en) + '">' + U.esc(c.de) + '<span class="en">' + U.esc(c.en) + '</span></button>').join('') + '</div>' : '') +
        '<form class="freebox" id="sc-form"><textarea id="sc-in" rows="1" placeholder="Your answer…" aria-label="Your answer"></textarea><button type="button" class="icon" data-act="sc-mic" aria-label="Speak">' + UI.icon('mic') + '</button><button class="btn" type="submit">Go</button></form>' +
        (step.alt ? '<p style="margin-top:10px"><button class="btn sm ghost" data-act="sc-alt">' + U.esc(step.alt.label) + '</button></p>' : '')) +
      (sc.nightlife ? '<p class="tiny faint">Nightlife comedy only: nobody here flirts with anybody who has been drinking.</p>' : '') + '</div></div>';
    const f = root.querySelector('#sc-form'); if (f) f.addEventListener('submit', (e) => { e.preventDefault(); V.scAnswer(root.querySelector('#sc-in').value, null); });
  };
  V.scAnswer = function (text, hinted) {
    text = String(text || '').trim(); if (!text) return;
    const sc = SC.byId(V.sc.id); const fb = MC.G.analyse(text); UI.recordGerman(text, fb, hinted);
    const r = SC.respond(sc, V.sc.step, text);
    if (r.to) { V.sc.trail.push(sc.steps[V.sc.step].text, 'You: ' + text); V.sc.step = r.to; V.sc.retry = null; }
    else V.sc.retry = r.retry;
    MC.Store.save(); MC.App.render();
  };
  V.act = function (act, el) {
    const x = V.ex;
    switch (act) {
      case 'lab-home': V.sub = 'home'; MC.V.noise(0); MC.App.render(); return true;
      case 'lab-open': V.start(el.dataset.id); return true;
      case 'lab-restart': V.start(V.sub); return true;
      case 'lab-next': if (x.items || x.list) { x.i++; x.ans = null; x.heard = null; x.typed = null; } MC.App.render(); return true;
      case 'morgue': { const it = x.items[x.i]; x.ans = el.dataset.a; const ok = x.ans === it.art; G.attempt(lab(), 'writing', ok, 'article'); V.done++; if (ok) V.right++; else missed(it.art + ' ' + it.noun, it.en + ' · plural ' + it.plural, 'Article Morgue'); MC.Store.save(); MC.App.render(); return true; }
      case 'mc': { const it = x.items[x.i]; x.ans = +el.dataset.k; const ok = V.sub === 'profanity' ? x.ans === it.lvl : x.ans === it.a; G.attempt(lab(), 'reading', ok, V.sub); V.done++; if (ok) V.right++; else missed(it.de || it.opts[it.a], it.why || it.en, L.STATIONS.find((s) => s.id === V.sub).name); MC.Store.save(); MC.App.render(); return true; }
      case 'surgery-check': { x.result = L.checkSurgery(x, x.tokens); G.attempt(lab(), 'writing', x.result, 'word order'); if (!x.result) missed(x.answer.join(' '), '', 'Sentence Surgery'); MC.Store.save(); MC.App.render(); return true; }
      case 'pron-hear': if (!MC.V.say(x.list[x.i], { rate: +el.dataset.r * st().voiceSpeed })) UI.toast('Speech isn’t available in this browser'); return true;
      case 'pron-say': MC.Phone.mic((t) => { x.heard = t; const r = L.wordMatch(x.list[x.i], t); G.attempt(lab(), 'speaking', r.ratio >= 0.8, 'transcript match'); MC.Store.save(); MC.App.render(); }); return true;
      case 'listen-play': MC.V.noise(x.noise); MC.V.say(x.list[x.i], { rate: x.rate }); return true;
      case 'save-listen': UI.savePhrase(x.list[x.i], '', 'Listening Booth'); return true;
      case 'crypt-add': { const de = document.getElementById('man-de').value.trim(); if (!de) return true; G.addPhrase(lab(), { de: de, en: document.getElementById('man-en').value.trim(), source: 'Typed by you' }); MC.Store.save(); UI.toast('Saved'); V.start('crypt'); return true; }
      case 'crypt-del': lab().phrases = lab().phrases.filter((p) => p.id !== el.dataset.id); MC.Store.save(); MC.App.render(); return true;
      case 'crypt-grade': { const it = x.queue[x.i]; G.review(it, +el.dataset.q); x.i++; x.show = false; x.typedOk = null; MC.Store.save(); MC.App.render(); return true; }
      case 'surprise': { const sc = SC.next(S(), st().sliders); V.sc = { id: sc.id, step: 'start', trail: [], retry: null, noise: sc.noise, rate: st().voiceSpeed }; V.sub = 'scenario'; MC.Store.save(); MC.App.setTab('lab'); return true; }
      case 'sc-replay': V.sc = { id: V.sc.id, step: 'start', trail: [], retry: null, noise: V.sc.noise, rate: V.sc.rate }; MC.App.render(); return true;
      case 'sc-chip': { const c = SC.byId(V.sc.id).steps[V.sc.step].chips[+el.dataset.i]; V.scAnswer(c.de, c.de); return true; }
      case 'sc-alt': { const sc = SC.byId(V.sc.id); const st0 = sc.steps[V.sc.step]; V.sc.trail.push(st0.text); V.sc.step = st0.alt.to; V.sc.retry = null; MC.App.render(); return true; }
      case 'sc-hear': { const sc = SC.byId(V.sc.id); const de = MC.BK.segments(sc.steps[V.sc.step].text).filter((s) => s.de).map((s) => s.de).join(' … '); MC.V.noise(V.sc.noise); if (de) MC.V.say(de, { rate: V.sc.rate }); return true; }
      case 'sc-mic': MC.Phone.mic((t) => { const i = document.getElementById('sc-in'); if (i) i.value = t; }); return true;
    }
    return false;
  };
  V.change = function (act, el) {
    if (act === 'listen-rate') { V.ex.rate = +el.value; MC.App.render(); return true; }
    if (act === 'listen-noise') { V.ex.noise = +el.value; MC.V.noise(V.ex.noise); MC.App.render(); return true; }
    if (act === 'sc-noise') { V.sc.noise = +el.value; MC.V.noise(V.sc.noise); return true; }
    if (act === 'sc-rate') { V.sc.rate = +el.value; return true; }
    return false;
  };
})(typeof window !== 'undefined' ? window : globalThis);
