/* Mein Chaos — the fictional phone: After Dark thread, contacts (After Dark + the active Berlin save), call view. */
(function (g) {
  'use strict';
  const MC = g.MC; const U = MC.U; const UI = MC.UI; const AD = MC.AD;
  const P = MC.Phone = { view: 'thread', busy: false, skip: null, polish: null, openWhy: {} };
  const S = () => MC.Store.state;
  const set = () => MC.Store.settingsFor('afterdark');

  P.render = function (root) {
    if (P.view === 'contacts') return P.renderContacts(root);
    if (P.view === 'berlin') return P.renderBerlin(root);
    if (P.view === 'translator') return P.renderTranslator(root);
    P.renderThread(root);
  };

  /* ---------- After Dark thread ---------- */
  function routesHTML(here) {
    const hasSave = S().game.slots.length > 0;
    const b = (act, title, sub, cur, extra) => '<button data-act="' + act + '"' + (cur ? ' class="here" aria-current="true"' : '') + (extra || '') + '><b>' + title + '</b><small>' + sub + '</small></button>';
    return '<nav class="routes" aria-label="Destinations">' +
      b('go-thread', 'After Dark', 'Text Axel', here) +
      (hasSave ? b('game-continue', 'Ewig Dein', 'Continue') : b('game-new', 'Ewig Dein', 'Play from the beginning')) +
      b('books-new', 'Midnight Books', 'Choose a new story') + '</nav>' +
      '<div class="routes-sub">' + (hasSave ? '<button data-act="game-new">New Game</button> · ' : '') + '<button data-act="books-tab-shelf">My Books</button> · <button data-act="tab" data-tab="lab">Lab</button> · <button data-act="tab" data-tab="settings">Settings</button></div>';
  }
  P.renderThread = function (root) {
    const t = AD.ensure(S()); const st = set();
    const live = MC.AI.enabled(S());
    root.innerHTML =
      '<header class="ph-head"><button class="icon" data-act="phone-contacts" aria-label="All contacts">' + UI.icon('back') + '</button>' +
      UI.portrait('', ' data-act="portrait-info"') +
      '<div class="who"><b>Axel</b><small>' + (live ? 'Live AI · storyteller connected' : 'Local sample replies · Live AI in Settings') + '</small></div>' +
      (st.translation !== 'never' ? '<button class="pill-btn' + (st.translation === 'always' ? ' on' : '') + '" data-act="translate-all" aria-pressed="' + (st.translation === 'always') + '" title="Show English under every message">' + (st.translation === 'always' ? 'English on' : 'Translate') + '</button>' : '') +
      '<button class="icon" data-act="call-start" aria-label="Call Axel">' + UI.icon('call') + '</button>' +
      '<button class="icon" data-act="thread-menu" aria-label="Conversation options">' + UI.icon('more') + '</button></header>' +
      routesHTML(true) +
      '<div class="thread ' + (st.translation === 'always' ? 'always-en' : '') + '" id="thread" aria-live="polite">' + threadHTML(t) + '</div>' +
      (P.polish ? polishHTML() : '') + (P.trans ? transHTML() : '') +
      '<div class="tr-hint" id="tr-hint"' + (!P.trans && t.draft && MC.PB.looksEnglish(t.draft) ? '' : ' hidden') + '><span class="small muted">Writing in English?</span><button type="button" class="btn sm gold" data-act="translate-draft">Translate to German</button></div>' +
      (!t.draft && t.chips && t.chips.length && !t.messages.some((m) => m.from === 'yira') ? '<div class="chips' + (P.chipsEn ? ' show-en' : '') + '" id="chips" aria-label="Suggested replies">' + t.chips.map((c, i) => '<button class="chip" data-act="chip" data-i="' + i + '"><b>' + U.esc(c.tone) + '</b>' + U.esc(c.de) + '<span class="en">' + U.esc(c.en || '') + '</span></button>').join('') + (set().translation !== 'never' ? '<button class="chip en-toggle" data-act="chips-en" aria-pressed="' + !!P.chipsEn + '">' + (P.chipsEn ? 'Hide English' : 'EN · what do these mean?') + '</button>' : '') + '</div>' : '') +
      '<form class="composer" id="composer" autocomplete="off"><button type="button" class="icon" data-act="mic" aria-label="Speak (push to talk)">' + UI.icon('mic') + '</button>' +
      '<label class="sr" for="draft">Message to Axel</label><textarea id="draft" rows="1" placeholder="Nachricht…">' + U.esc(t.draft || '') + '</textarea>' +
      '<button type="button" class="icon trbtn" data-act="translate-draft" aria-label="Translate my message to German" title="Translate to German">EN→DE</button>' +
      '<button type="button" class="icon" data-act="polish" aria-label="Privately polish my German" title="Polish privately">' + UI.icon('spark') + '</button>' +
      '<button type="submit" class="icon send" aria-label="Send">' + UI.icon('send') + '</button></form>';
    const th = root.querySelector('#thread'); th.scrollTop = th.scrollHeight;
    const ta = root.querySelector('#draft');
    ta.addEventListener('input', () => { t.draft = ta.value; autosize(ta); MC.Store.save(); const ch = root.querySelector('#chips'); if (ch) ch.hidden = !!ta.value; const h = root.querySelector('#tr-hint'); if (h) h.hidden = !!P.trans || !MC.PB.looksEnglish(ta.value); });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in g)) { e.preventDefault(); P.send(ta.value); } });
    autosize(ta);
    root.querySelector('#composer').addEventListener('submit', (e) => { e.preventDefault(); P.send(ta.value); });
  };
  function autosize(ta) { ta.style.height = 'auto'; ta.style.height = Math.min(140, ta.scrollHeight) + 'px'; }
  function threadHTML(t) {
    let h = '<div class="daymark">' + U.esc(t.title) + ' · ' + U.esc(t.time) + '</div>';
    if (t.setup) h += '<div class="setup">' + U.esc(t.setup) + '</div>';
    t.messages.forEach((m) => { h += msgHTML(m); });
    if (P.busy) h += '<button class="typing" data-act="skip-typing" aria-label="Axel is typing. Tap to skip the pause."><i></i><i></i><i></i><span>tap to skip</span></button>';
    return h;
  }
  function msgHTML(m) {
    if (m.kind === 'prose') return '<div class="prose">' + m.paras.map((p) => '<p>' + UI.para(p, 'After Dark') + '</p>').join('') + '<div class="tiny faint">' + (m.local ? 'Local sample prose. Live AI writes this from your actual conversation.' : 'Written by the storyteller.') + '</div></div>';
    if (m.kind === 'note') return '<div class="daymark">' + U.esc(m.text) + '</div>';
    if (m.from === 'yira') {
      const fb = UI.feedbackStore[m.id] || m.fb;
      const corr = MC.Store.settingsFor('afterdark').corrections;
      let h = '<div class="bubble me" id="m-' + m.id + '">' + (U.isGerman(m.text) ? UI.de(m.text) : U.esc(m.text)) + (m.call ? '<div class="tiny faint">said on call</div>' : '') + '</div>';
      if (fb && corr !== 'off') {
        if (corr === 'inline') h += UI.whyHTML(fb, m.id);
        else h += '<div class="row" style="justify-content:flex-end;margin:-2px 8px 4px"><button class="bubble-why tiny faint" style="background:none;border:0" data-act="why" data-id="' + m.id + '" aria-expanded="' + !!P.openWhy[m.id] + '">Why?</button></div>' + (P.openWhy[m.id] ? UI.whyHTML(fb, m.id) : '');
      }
      return h;
    }
    const vo = m.voice ? '<div class="play"><button data-act="play" data-id="' + m.id + '" aria-label="Play voice note">' + UI.icon('play') + '</button><span class="wave" aria-hidden="true"></span><span class="tiny faint">voice</span></div>' : '';
    const showTranscript = !m.voice || S().settings.captions;
    return '<div class="bubble them' + (m.voice ? ' voice' : '') + '" id="m-' + m.id + '" data-id="' + m.id + '">' + vo +
      (showTranscript ? '<div class="' + (m.voice ? 'transcript' : 'de') + '" lang="de" data-en="' + U.esc(m.en || '') + '" data-src="After Dark">' + U.esc(m.de) + '</div>' : '') +
      '<div class="en">' + U.esc(m.en || '') + '</div>' +
      '<div class="meta">' + (!m.voice ? '<button data-act="play" data-id="' + m.id + '" class="hear' + (MC.V.speakingId === m.id ? ' on' : '') + '" aria-label="Hear Axel say it">' + (MC.V.speakingId === m.id ? '■ Stop' : '▶ Hear') + '</button>' : '') + (set().translation !== 'never' ? '<button data-act="reveal" data-id="' + m.id + '" aria-label="Translate this message">Translate</button>' : '') + '<button data-act="save-bubble" data-id="' + m.id + '" aria-label="Save to Lab">+ Lab</button>' + (m.call ? '<span class="tiny faint">on call</span>' : '') + '</div></div>';
  }
  function polishHTML() {
    const p = P.polish;
    return '<div class="polish fade-in" role="region" aria-label="Private polish"><div class="small faint">Only you see this. Nothing is sent until you choose.</div>' +
      (p.fb ? '<div style="margin:6px 0"><span class="faint small">Natural:</span> <b>' + U.esc(p.fb.natural) + '</b></div><div class="small muted">' + U.esc(p.fb.changes[0].why) + '</div>' : '<div style="margin:6px 0" class="small">This already reads naturally.' + (U.isGerman(p.text) ? '' : ' (It looks like English. Axel will follow it; it just won’t count as German practice.) <button class="linkbtn" data-act="translate-draft">Translate it to German</button>') + '</div>') +
      '<div class="row" style="margin-top:8px"><button class="btn sm" data-act="polish-asis">Send as written</button>' + (p.fb ? '<button class="btn sm primary" data-act="polish-use">Send polished</button>' : '') + '<button class="btn sm ghost" data-act="polish-close">Keep editing</button></div></div>';
  }

  /* ---------- English → German, privately, before anything is sent ---------- */
  function transHTML() {
    const tr = P.trans;
    const h = '<div class="polish trans fade-in" role="region" aria-label="Translate to German"><div class="row"><b class="small">In German</b><span class="spacer"></span><span class="tiny faint">Only you see this. Nothing is sent until you choose.</span></div>' +
      '<div class="small faint" style="margin:4px 0 8px">You wrote: ' + U.esc(tr.text) + '</div>';
    if (!tr.result) return h + '<div class="small muted">' + U.esc(tr.progress || 'Translating…') + '</div></div>';
    return h + MC.TR.resultHTML(tr.result, 'chat') + '<div class="row" style="margin-top:10px"><button class="btn sm ghost" data-act="tr-asis">Send my English</button><button class="btn sm ghost" data-act="tr-close">Keep editing</button></div></div>';
  }
  P.trOptions = () => { const r = P.trans && P.trans.result; return r ? r.options.map((o) => o.de) : []; };
  P.translateDraft = async function (text) {
    P.polish = null; P.trans = { text: text, result: null }; MC.App.render();
    const t = AD.ensure(S());
    const r = await MC.TR.toGerman(text, { recent: t.messages.slice(-6).map((m) => (m.from === 'yira' ? 'Yira: ' + m.text : 'Axel: ' + (m.de || ''))), onProgress: (x) => { if (P.trans) { P.trans.progress = 'Getting German ready in your browser… ' + Math.round(x * 100) + '%'; MC.App.render(); } } });
    if (P.trans && P.trans.text === text) { P.trans.result = r; MC.App.render(); }
  };
  P.send = async function (raw, opts) {
    opts = opts || {};
    const text = String(raw || '').trim(); if (!text || P.busy) return;
    const t = AD.ensure(S());
    const msg = { id: U.uid('m'), from: 'yira', text: text, at: U.now(), call: !!opts.call };
    t.messages.push(msg); t.draft = ''; P.polish = null; P.trans = null;
    const hinted = opts.hinted || null;
    MC.Store.save();
    P.busy = true; MC.App.render();
    // German feedback runs separately from the storyteller and never changes what Axel understood.
    UI.feedbackFor(text, 'afterdark').then((fb) => { if (fb) { msg.fb = fb; UI.feedbackStore[msg.id] = fb; } UI.recordGerman(text, fb, hinted); MC.Store.save(); if (!P.busy) MC.App.render(); });
    let reply;
    if (MC.AI.enabled(S())) {
      try { const r = await MC.AI.afterdark(S(), t); reply = { bubbles: r.bubbles || [], call: !!r.call }; }
      catch (e) { UI.toast('Live AI unavailable: ' + e.message + '. Using local replies.'); }
    }
    if (!reply) reply = AD.respond(t, text, set().sliders);
    await P.deliver(t, reply.bubbles, opts.call);
    if (reply.call && !opts.call) { UI.toast('Axel is calling…'); setTimeout(() => P.openCall(), 600); }
  };
  P.deliver = async function (t, bubbles, onCall) {
    const pacing = set().pacing;
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      const wait = pacing === 'instant' || onCall ? 0 : Math.min(pacing === 'slow' ? 3200 : 2000, 500 + (b.de || '').length * (pacing === 'slow' ? 30 : 16));
      P.busy = true; MC.App.render();
      await new Promise((res) => { const timer = setTimeout(res, wait); P.skip = () => { clearTimeout(timer); res(); }; });
      const m = { id: U.uid('m'), from: 'axel', de: b.de, en: b.en, voice: !!b.voice, at: U.now(), call: !!onCall };
      t.messages.push(m); MC.Store.save();
      if (onCall && P.call) P.call.queue.push(m);
    }
    P.busy = false; P.skip = null; MC.App.render();
  };

  /* ---------- actions ---------- */
  P.act = function (act, el) {
    const t = AD.ensure(S());
    switch (act) {
      case 'chip': { const c = t.chips[+el.dataset.i]; P.send(c.de, { hinted: c.de }); return true; }
      case 'chips-en': P.chipsEn = !P.chipsEn; MC.App.render(); return true;
      case 'reveal': { const b = document.getElementById('m-' + el.dataset.id); b.classList.toggle('show-en'); return true; }
      case 'save-bubble': { const m = t.messages.find((x) => x.id === el.dataset.id); if (m) UI.savePhrase(m.de, m.en, 'After Dark'); return true; }
      case 'why': P.openWhy[el.dataset.id] = !P.openWhy[el.dataset.id]; MC.App.render(); return true;
      case 'retry-check': { const id = el.dataset.id; const inp = document.querySelector('[data-retry="' + id + '"]'); const out = document.querySelector('[data-retry-out="' + id + '"]'); const v = inp.value.trim(); if (!v) return true; const fb2 = MC.G.analyse(v); const ok = !fb2 || fb2.grammarOk; out.textContent = ok ? 'That works. Nicely done.' : 'Close: ' + fb2.natural; MC.G.attempt(S().lab, 'writing', ok, 'retry'); MC.G.trackRules(S().lab, v, null); MC.Store.save(); return true; }
      case 'save-fix': { const fb = UI.feedbackStore[el.dataset.id] || (t.messages.find((m) => m.id === el.dataset.id) || {}).fb; if (fb) { const c = fb.changes[0]; const p = MC.G.addPhrase(S().lab, { de: fb.natural, en: c.why, source: 'Correction', missed: true }); const rule = MC.G.ruleOf(c); if (rule) { MC.G.teachRule(S().lab, rule, c.to); if (p) p.core = c.to; } MC.Store.save(); UI.toast('Saved to Memory Crypt'); } return true; }
      case 'play': {
        const m = t.messages.find((x) => x.id === el.dataset.id); if (!m) return true;
        if (MC.V.speakingId === m.id) { MC.V.stop(); P.markPlaying(null); return true; }
        if (!S().settings.sound) { UI.toast('Sound is off in Settings. Transcript shown.'); return true; }
        if (!MC.V.say(m.de, { rate: set().voiceSpeed, id: m.id, onend: () => P.markPlaying(null) })) { UI.toast('Speech isn’t available in this browser. Transcript shown.'); return true; }
        P.markPlaying(m.id);
        if (!P.voiceNoted) { P.voiceNoted = true; UI.toast('Device voice. Adjust it in Settings → Axel’s voice.', 2600); }
        return true;
      }
      case 'translate-all': { const cur = set().translation; MC.Store.setModeSetting(S().settings.applyGlobal ? null : 'afterdark', 'translation', cur === 'always' ? 'tap' : 'always'); MC.App.render(); return true; }
      case 'skip-typing': if (P.skip) P.skip(); return true;
      case 'polish': { const ta = document.getElementById('draft'); const v = ta.value.trim(); if (!v) { UI.toast('Write something first'); return true; } P.polish = { text: v, fb: null }; UI.feedbackFor(v, 'afterdark').then((fb) => { P.polish = { text: v, fb: fb && fb.natural !== fb.original ? fb : null }; MC.App.render(); }); return true; }
      case 'polish-asis': P.send(P.polish.text); return true;
      case 'polish-use': P.send(P.polish.fb.natural, { hinted: P.polish.fb.natural }); return true;
      case 'translate-draft': { const v = (document.getElementById('draft') || {}).value || t.draft || ''; if (!v.trim()) { UI.toast('Write something first'); return true; } P.translateDraft(v.trim()); return true; }
      case 'tr-send': { const de = P.trOptions()[+el.dataset.k]; P.send(de, { hinted: de }); return true; }
      case 'tr-edit': { t.draft = el.dataset.k === 'partial' ? P.trans.result.partial : P.trOptions()[+el.dataset.k]; P.trans = null; MC.Store.save(); MC.App.render(); const ta = document.getElementById('draft'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } return true; }
      case 'tr-hear': { const de = P.view === 'translator' ? P.tool.result.options[+el.dataset.k].de : P.trOptions()[+el.dataset.k]; if (!S().settings.sound) { UI.toast('Sound is off in Settings'); return true; } if (!MC.V.say(de, { rate: 1, plain: true, pitch: 1 })) UI.toast('Speech isn’t available here'); return true; }
      case 'tr-asis': P.send(P.trans.text); return true;
      case 'tr-close': P.trans = null; MC.App.render(); return true;
      case 'polish-close': P.polish = null; MC.App.render(); return true;
      case 'mic': P.mic((txt) => { const ta = document.getElementById('draft'); ta.value = (ta.value ? ta.value + ' ' : '') + txt; t.draft = ta.value; MC.Store.save(); ta.focus(); }); return true;
      case 'thread-menu': P.menu(); return true;
      case 'phone-contacts': P.view = 'contacts'; MC.App.render(); return true;
      case 'go-thread': P.view = 'thread'; MC.App.render(); return true;
      case 'open-translator': P.view = 'translator'; MC.App.render(); setTimeout(() => { const i = document.getElementById('tool-in'); if (i) i.focus(); }, 30); return true;
      case 'tool-clear': P.tool = { text: '', result: null, back: null }; MC.App.render(); return true;
      case 'tool-mic': P.mic((txt) => { P.tool.text = txt; MC.App.render(); P.runTool(); }, 'en-US'); return true;
      case 'tr-use': { const de = P.tool.result.options[+el.dataset.k].de; t.draft = de; P.view = 'thread'; MC.Store.save(); MC.App.render(); UI.toast('In your message to Axel. Nothing sent yet.'); return true; }
      case 'tr-save': { const o = P.tool.result.options[+el.dataset.k]; UI.savePhrase(o.de, P.tool.text, 'Translator'); return true; }
      case 'tr-copy': { const de = P.tool.result.options[+el.dataset.k].de; (navigator.clipboard ? navigator.clipboard.writeText(de) : Promise.reject()).then(() => UI.toast('Copied'), () => UI.toast('Copy isn’t allowed here. Press and hold the German to copy it.')); return true; }
      case 'open-berlin': P.view = 'berlin'; MC.App.render(); return true;
      case 'call-start': P.openCall(); return true;
      case 'portrait-info': P.portraitInfo(); return true;
      case 'open-thread': S().afterdark.active = el.dataset.id; P.view = 'thread'; MC.Store.save(); MC.App.render(); return true;
    }
    return false;
  };
  /** Push-to-talk: only on tap. A denied microphone leaves typing fully working. */
  /** Update the play buttons in place (no re-render, so the thread doesn't jump). */
  P.markPlaying = function (id) {
    document.querySelectorAll('.bubble .hear, .bubble .play button').forEach((b) => { const on = b.dataset.id === id; b.classList.toggle('on', on); if (b.classList.contains('hear')) b.textContent = on ? '■ Stop' : '▶ Hear'; });
    document.querySelectorAll('.bubble.them').forEach((b) => b.classList.toggle('playing', b.dataset.id === id));
  };
  P.mic = function (cb, lang) {
    if (!MC.V.canListen()) { UI.toast('Speech input isn’t supported in this browser. Typing works as usual.'); return; }
    UI.toast('Listening… speak now');
    MC.V.listen((err, txt) => {
      if (err) { UI.toast(err.message === 'not-allowed' || err.message === 'service-not-allowed' ? 'Microphone access was denied. You can keep typing.' : 'Didn’t catch that. You can keep typing.'); return; }
      if (!/^en/i.test(lang || '')) { MC.G.attempt(S().lab, 'speaking', true, 'transcribed'); MC.Store.save(); } cb(txt);
    }, lang);
  };
  P.menu = function () {
    const t = AD.ensure(S()); const others = S().afterdark.threads.filter((x) => x.id !== t.id);
    const md = UI.modal('<h2>Conversation</h2>' +
      '<button class="listbtn" data-m="fresh"><span class="t"><b>Fresh conversation starter</b><small>A new situation. This one stays saved below.</small></span></button>' +
      '<button class="listbtn" data-m="prose"><span class="t"><b>Continue as prose</b><small>Turn the latest exchange into a written scene</small></span></button>' +
      '<button class="listbtn" data-m="morning"><span class="t"><b>Cut to morning</b><small>Skip ahead to the next morning</small></span></button>' +
      '<button class="listbtn" data-m="book"><span class="t"><b>Make this a book</b><small>Copies a premise you approve into a new book. This thread is not changed.</small></span></button>' +
      (others.length ? '<div class="section-t">Previous conversations</div>' + others.map((o) => '<button class="listbtn" data-thread="' + o.id + '"><span class="t"><b>' + U.esc(o.title) + '</b><small>' + U.date(o.created) + ' · ' + o.messages.length + ' messages</small></span></button>').join('') : '') +
      '<div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn ghost" data-close>Close</button></div>', { label: 'Conversation options' });
    md.el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-m],[data-thread]'); if (!b) return;
      if (b.dataset.thread) { S().afterdark.active = b.dataset.thread; md.close(); MC.Store.save(); MC.App.render(); return; }
      const m = b.dataset.m; md.close();
      if (m === 'fresh') { AD.newThread(S()); P.openWhy = {}; MC.Store.save(); MC.App.render(); }
      if (m === 'prose') P.prose();
      if (m === 'morning') P.send('Cut to morning.');
      if (m === 'book') P.makeBook();
    });
  };
  P.prose = async function () {
    const t = AD.ensure(S()); let paras = null, local = false;
    if (MC.AI.enabled(S())) { try { paras = (await MC.AI.prose(S(), t)).paragraphs; } catch (e) { UI.toast('Live AI unavailable: ' + e.message); } }
    if (!paras) { paras = AD.prose(t); local = true; }
    t.messages.push({ id: U.uid('m'), kind: 'prose', paras: paras, local: local, at: U.now() });
    MC.Store.save(); MC.App.render();
    UI.toast('Back to texts: just reply below');
  };
  P.makeBook = function () {
    const t = AD.ensure(S());
    const facts = (t.mem && t.mem.facts) || [];
    const draft = 'Yira and Axel are established lovers in Berlin. ' + (t.setup || 'It starts with a late-night text: ' + ((t.messages[0] || {}).en || '')) + (facts.indexOf('dress') >= 0 ? ' A forgotten dress becomes an excuse neither of them needs.' : '') + (facts.indexOf('post') >= 0 ? ' She asks for it by registered mail, out of pure spite.' : '');
    const md = UI.modal('<h2>Make this a book</h2><p class="muted small">Edit the premise. Only this text is copied into the new book. Your conversation stays exactly as it is.</p>' +
      '<label class="field"><span>Title</span><input type="text" id="bk-title" value="' + U.esc(t.title) + '"></label><label class="field"><span>Premise</span><textarea id="bk-prem" rows="5">' + U.esc(draft) + '</textarea></label>' +
      '<div class="row"><span class="spacer"></span><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="bk-ok">Create book</button></div>', { label: 'Make this a book' });
    md.el.querySelector('#bk-ok').addEventListener('click', () => {
      const book = MC.BK.fromPremise(S().books, md.el.querySelector('#bk-prem').value.trim(), md.el.querySelector('#bk-title').value.trim());
      MC.Store.save(); md.close(); UI.toast('Added to My Books'); MC.Books.openBook(book.id);
    });
  };
  P.portraitInfo = function () {
    const p = MC.Store.getPortrait();
    UI.modal('<div style="text-align:center">' + UI.portrait('xl') + '</div><h2 style="margin-top:12px">Axel König</h2><p class="small muted">' + (p ? 'Still portrait cropped from ' + (p.builtin ? 'his character sheet' : 'your reference image') + ' (right-hand close-up). Expressive stills and live animation need an image service, which isn’t connected, so the same reference portrait is used everywhere.' : 'No reference image yet. Add the character sheet (image.webp) and the right-hand close-up becomes his contact portrait. Until then he appears as a monogram, never as a substitute face.') + '</p>' +
      '<div class="row"><button class="btn" data-act="upload-portrait">' + (p && !p.builtin ? 'Replace reference' : 'Use my own image') + '</button><button class="btn ghost" data-act="tab" data-tab="settings">Adjust crop</button><span class="spacer"></span><button class="btn ghost" data-close>Close</button></div>', { label: 'Axel’s contact card' });
  };

  /* ---------- contacts ---------- */
  P.renderContacts = function (root) {
    const ad = AD.ensure(S()); const last = ad.messages[ad.messages.length - 1];
    const slot = MC.GM.active(S());
    root.innerHTML = '<header class="ph-head"><div class="who"><b>Phone</b><small>Fictional contacts only. Nothing here touches your real phone.</small></div></header>' + routesHTML(false) +
      '<div class="scroll"><div class="section-t">After Dark</div><ul class="contacts"><li><button data-act="go-thread">' + UI.portrait() + '<span class="txt"><b>Axel ♥</b><small>' + U.esc(last ? (last.from === 'yira' ? 'You: ' + last.text : last.de || '') : '') + '</small></span></button></li></ul>' +
      '<div class="section-t">Tools</div><ul class="contacts"><li><button data-act="open-translator"><span class="av tr-av" aria-hidden="true">Aa</span><span class="txt"><b>Translator</b><small>Type any English sentence and see it in German</small></span></button></li></ul>' +
      '<div class="section-t">Ewig Dein · Berlin phone</div>' +
      (slot ? '<ul class="contacts"><li><button data-act="open-berlin"><span class="av">B</span><span class="txt"><b>' + U.esc(slot.name) + '</b><small>' + slot.contacts.length + ' contacts · ' + slot.clues.length + ' evidence · ' + slot.pending.length + ' upcoming</small></span></button></li></ul>' : '<p class="small faint" style="padding:0 14px">Start Ewig Dein and the people you meet in Berlin appear here, only once you have met them.</p>') +
      '</div>';
  };
  /* ---------- Translator: see any English line in German without sending anything ---------- */
  P.tool = { text: '', result: null, back: null };
  P.renderTranslator = function (root) {
    const T = P.tool; const isDe = T.text && U.isGerman(T.text) && !MC.PB.looksEnglish(T.text);
    let res = '';
    if (T.busy) res = '<p class="small muted">' + U.esc(T.progress || 'Translating…') + '</p>';
    else if (T.back) res = '<div class="tr-opt">' + (T.back.line ? '<div class="tiny faint">Whole line</div><div>' + U.esc(T.back.line) + '</div>' : '<div class="tiny faint">That looks like German. Here is every word:</div>') +
      '<ul class="tr-wordlist">' + T.back.words.map((w) => '<li><b lang="de">' + U.esc(w.de) + '</b> <span class="muted">' + U.esc(w.r ? w.r.en : 'not in the offline dictionary') + '</span></li>').join('') + '</ul></div>';
    else if (T.result) res = MC.TR.resultHTML(T.result, 'tool');
    root.innerHTML = '<header class="ph-head"><button class="icon" data-act="phone-contacts" aria-label="Back">' + UI.icon('back') + '</button><div class="who"><b>Translator</b><small>English → German · nothing is sent to Axel</small></div></header>' +
      '<div class="scroll"><div class="wrap" style="padding:14px">' +
      '<form id="tool-form"><label class="field"><span>Your sentence in English</span><textarea id="tool-in" rows="3" placeholder="e.g. I can’t stop thinking about last night">' + U.esc(T.text) + '</textarea></label>' +
      '<div class="row"><button class="btn primary" type="submit"' + (T.busy ? ' disabled' : '') + '>' + (isDe ? 'Explain the German' : 'Show me in German') + '</button>' + (MC.V.canListen() ? '<button type="button" class="icon" data-act="tool-mic" aria-label="Say it">' + UI.icon('mic') + '</button>' : '') + (T.text ? '<button type="button" class="btn ghost" data-act="tool-clear">Clear</button>' : '') + '</div></form>' +
      '<div style="margin-top:14px">' + res + '</div>' +
      (!T.result && !T.back && !T.busy ? '<p class="tiny faint" style="margin-top:14px">' + (MC.AI.enabled(S()) ? 'Live AI translates anything you write, with a simpler version and a tip.' : 'Common texting lines come from the built-in phrasebook. ' + 'For any other sentence this uses your browser’s built-in translator where it has one (recent desktop Chrome), or Live AI in Settings.') + '</p>' : '') +
      '</div></div>';
    const f = root.querySelector('#tool-form'); const ta = root.querySelector('#tool-in');
    ta.addEventListener('input', () => { T.text = ta.value; });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in g)) { e.preventDefault(); f.requestSubmit(); } });
    f.addEventListener('submit', (e) => { e.preventDefault(); P.runTool(); });
  };
  P.runTool = async function () {
    const T = P.tool; const text = (T.text || '').trim(); if (!text) { UI.toast('Type a sentence first'); return; }
    T.result = null; T.back = null;
    if (U.isGerman(text) && !MC.PB.looksEnglish(text)) { T.back = MC.TR.toEnglish(text); MC.App.render(); return; }
    T.busy = true; T.progress = null; MC.App.render();
    const r = await MC.TR.toGerman(text, { onProgress: (x) => { T.progress = 'Getting German ready in your browser… ' + Math.round(x * 100) + '%'; MC.App.render(); } });
    T.busy = false; if (T.text.trim() === text) T.result = r; MC.App.render();
  };
  P.renderBerlin = function (root) {
    const slot = MC.GM.active(S());
    if (!slot) { P.view = 'contacts'; return P.renderContacts(root); }
    const C = MC.GM.CONTACTS;
    root.innerHTML = '<header class="ph-head"><button class="icon" data-act="phone-contacts" aria-label="Back">' + UI.icon('back') + '</button><div class="who"><b>Berlin phone</b><small>' + U.esc(slot.name) + '</small></div></header>' +
      '<div class="scroll"><div class="section-t">Contacts</div>' + (slot.contacts.length ? '<ul class="contacts">' + slot.contacts.map((id) => '<li><button data-act="tab" data-tab="game"><span class="av">' + U.esc(C[id].name[0]) + '</span><span class="txt"><b>' + U.esc(C[id].name) + '</b><small>' + U.esc(C[id].note) + '</small></span></button></li>').join('') + '</ul>' : '<p class="small faint" style="padding:0 14px">Nobody yet.</p>') +
      '<div class="section-t">Group chats</div><p class="small faint" style="padding:0 14px">' + (slot.contacts.indexOf('vanessa') >= 0 ? 'Familie König' : 'None yet. Groups appear when you are added to one.') + '</p>' +
      '<div class="section-t">Calls</div><p class="small faint" style="padding:0 14px">' + (slot.contacts.indexOf('agency') >= 0 ? (slot.ep >= 2 ? 'Spree Stays · outgoing · 08:00' : 'Spree Stays · hotline opens 08:00') : 'No calls.') + '</p>' +
      '<div class="section-t">Calendar</div>' + (slot.pending.length ? '<ul class="list" style="padding:0 14px">' + slot.pending.map((p) => '<li class="small">' + U.esc(p.text) + '</li>').join('') + '</ul>' : '<p class="small faint" style="padding:0 14px">Nothing scheduled.</p>') +
      '<div class="section-t">Photos & evidence</div>' + (slot.clues.length ? '<ul class="list" style="padding:0 14px">' + slot.clues.map((id) => { const c = MC.GM.CLUES[id] || slot.aiClues?.[id] || { title: id, text: '' }; return '<li class="small"><b>' + U.esc(c.title) + '</b><br><span class="muted">' + U.esc(c.text) + '</span></li>'; }).join('') + '</ul>' : '<p class="small faint" style="padding:0 14px">No evidence yet.</p>') +
      '<div class="section-t">Private dictionary</div><p class="small" style="padding:0 14px"><button class="btn sm" data-act="tab" data-tab="lab">Open Memory Crypt (' + S().lab.phrases.length + ')</button></p></div>';
  };

  /* ---------- call view: still portrait + device speech + captions. Honestly labelled. ---------- */
  P.CALL_OPEN = [{ de: 'Hey.', en: 'Hey.' }, { de: 'Ich wollte nur deine Stimme hören. Und jetzt, wo ich sie höre, fällt mir nichts Kluges ein.', en: 'I just wanted to hear your voice. And now that I do, I can’t think of anything clever.' }];
  P.openCall = function () {
    const t = AD.ensure(S());
    P.call = { queue: [], current: null, captions: S().settings.captions, translate: set().translation === 'always', muted: !S().settings.sound, rate: set().voiceSpeed, thread: t.id };
    t.messages.push({ id: U.uid('m'), kind: 'note', text: 'Call started ' + U.time(U.now()) });
    P.drawCall();
    P.deliver(t, P.CALL_OPEN, true).then(() => P.pump());
  };
  P.drawCall = function () {
    const c = P.call; if (!c) return;
    const ov = document.getElementById('overlay');
    const cur = c.current;
    ov.innerHTML = '<div class="call ' + (MC.V.speaking ? 'speaking' : '') + '" role="dialog" aria-modal="true" aria-label="Call with Axel">' +
      '<div class="lbl">Still portrait · ' + U.esc(MC.V.canSpeak() ? MC.V.voiceLabel() : 'no speech available, captions only') + '. Not a live video call.</div>' +
      UI.portrait('xl') + '<div class="name">Axel</div>' +
      '<div class="caption" aria-live="polite">' + (cur && c.captions ? UI.de(cur.de, cur.en) + (c.translate ? '<span class="en">' + U.esc(cur.en) + '</span>' : '') : (cur ? '<span class="faint small">captions off</span>' : '<span class="faint small">…</span>')) + '</div>' +
      '<div class="controls">' +
      '<button class="btn sm" data-c="replay">Replay</button><button class="btn sm" data-c="speed">' + (c.rate < 1 ? '½ speed' : 'Normal speed') + '</button>' +
      '<button class="btn sm" data-c="captions" aria-pressed="' + c.captions + '">Captions ' + (c.captions ? 'on' : 'off') + '</button><button class="btn sm" data-c="translate" aria-pressed="' + c.translate + '">Translate ' + (c.translate ? 'on' : 'off') + '</button>' +
      '<button class="btn sm" data-c="interrupt">Interrupt</button><button class="btn sm" data-c="mute" aria-pressed="' + c.muted + '">' + (c.muted ? 'Unmute' : 'Mute') + '</button>' +
      '<button class="btn sm" data-c="prose">Continue as prose</button><button class="btn sm" data-c="text">Switch to text</button><button class="btn sm hang" data-c="hang">Hang up</button></div>' +
      '<form class="reply" data-c-form><button type="button" class="icon" data-c="mic" aria-label="Push to talk">' + UI.icon('mic') + '</button><input type="text" id="call-in" placeholder="Say something…" aria-label="Your reply"><button class="btn primary" type="submit">Say</button></form></div>';
    const root = ov.querySelector('.call');
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) P.callAct(b.dataset.c); });
    root.querySelector('[data-c-form]').addEventListener('submit', (e) => { e.preventDefault(); const v = root.querySelector('#call-in').value.trim(); if (v) { MC.V.stop(); P.send(v, { call: true }).then(() => P.pump()); P.drawCall(); } });
  };
  P.pump = function () {
    const c = P.call; if (!c || c.current) return;
    const next = c.queue.shift(); if (!next) { P.drawCall(); return; }
    c.current = next; P.drawCall();
    MC.V.say(next.de, { rate: c.rate, muted: c.muted, onend: () => { setTimeout(() => { if (P.call) { P.call.current = null; P.call.last = next; P.pump(); } }, c.muted || !MC.V.canSpeak() ? 1800 : 300); } });
    P.drawCall();
  };
  P.callAct = function (a) {
    const c = P.call; if (!c) return;
    if (a === 'replay') { const m = c.current || c.last; if (m) MC.V.say(m.de, { rate: c.rate, muted: c.muted }); }
    if (a === 'speed') c.rate = c.rate < 1 ? 1 : 0.5;
    if (a === 'captions') c.captions = !c.captions;
    if (a === 'translate') c.translate = !c.translate;
    if (a === 'interrupt') { MC.V.stop(); c.queue = []; c.current = null; setTimeout(() => { const i = document.getElementById('call-in'); if (i) i.focus(); }, 20); }
    if (a === 'mute') { c.muted = !c.muted; if (c.muted) MC.V.stop(); }
    if (a === 'mic') { MC.V.stop(); P.mic((txt) => { P.send(txt, { call: true }).then(() => P.pump()); }); }
    if (a === 'hang' || a === 'text' || a === 'prose') {
      MC.V.stop(); const t = AD.ensure(S()); t.messages.push({ id: U.uid('m'), kind: 'note', text: 'Call ended ' + U.time(U.now()) }); t.callEnded = true; P.call = null;
      document.getElementById('overlay').innerHTML = ''; MC.Store.save(); MC.App.setTab('phone');
      if (a === 'prose') P.prose();
      return;
    }
    P.drawCall();
  };
})(typeof window !== 'undefined' ? window : globalThis);
