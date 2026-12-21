/* Mein Chaos — Ewig Dein stage view: title, saves, scene, choices, inspect, free action, rewind, branch, evidence, recap. */
(function (g) {
  'use strict';
  const MC = g.MC; const U = MC.U; const UI = MC.UI; const GM = MC.GM;
  const V = MC.Game = { reaction: null, showRecap: false, sub: 'scene', busy: false };
  const S = () => MC.Store.state;

  V.render = function (root) {
    const slot = GM.active(S());
    if (!slot || V.sub === 'title') return V.title(root);
    if (V.sub === 'saves') return V.saves(root);
    if (V.sub === 'evidence') return V.evidence(root, slot);
    V.scene(root, slot);
  };
  V.title = function (root) {
    const slots = S().game.slots;
    root.innerHTML = '<div class="scroll"><div class="wrap"><div class="hero"><div class="eyebrow">A playable series · Season one</div><h1>Ewig Dein</h1><p class="tag">Berlin, 23:47. Rain, a stubborn keypad, a man upstairs.</p></div>' +
      (slots.length ? '<div class="row"><button class="btn primary" data-act="game-continue">Continue · ' + U.esc(slots[0].name) + '</button><button class="btn" data-act="game-new">New Game</button><button class="btn ghost" data-act="game-saves">All saves (' + slots.length + ')</button></div>' :
        '<div class="row"><button class="btn primary" data-act="game-new">Play from the beginning</button></div>') +
      '<p class="small faint" style="margin-top:18px">Each new game is its own save slot and starts with strangers, whatever happens After Dark. Your Berlin choices never leak into books or texts.</p>' +
      '<p class="small faint">Local sample: Episodes 1–3 are fully playable offline. Episodes 4–25 are written live once Live AI is connected in Settings.</p></div></div>';
  };
  V.saves = function (root) {
    const slots = S().game.slots;
    root.innerHTML = '<div class="scroll"><div class="wrap"><div class="row"><button class="btn ghost" data-act="game-back">← Back</button></div><h2 style="margin-top:12px">Saves</h2>' +
      slots.map((s) => '<div class="listbtn"><span class="t"><b>' + U.esc(s.name) + '</b><small>Episode ' + s.ep + ' · ' + U.esc(s.location) + ' · ' + U.date(s.updated) + '</small></span><button class="btn sm" data-act="game-load" data-id="' + s.id + '">Load</button><button class="btn sm ghost" data-act="game-rename" data-id="' + s.id + '">Rename</button><button class="btn sm ghost" data-act="game-delete" data-id="' + s.id + '">Delete</button></div>').join('') +
      '<div class="row" style="margin-top:14px"><button class="btn" data-act="game-new">New Game</button></div></div></div>';
  };
  function sceneParas(slot) {
    if (slot.node === 'ai' && slot.aiScene) return slot.aiScene.paragraphs;
    return GM.scene(slot);
  }
  V.scene = function (root, slot) {
    const st = MC.Store.settingsFor('game');
    const n = GM.node(slot);
    const isAI = slot.node === 'ai';
    const paras = sceneParas(slot);
    const choices = isAI ? (slot.aiScene.choices || []) : GM.choices(slot);
    const inspect = isAI ? (slot.aiScene.inspect || []) : ((n && n.inspect) || []);
    const atLocalEnd = n && n.local && n.end;
    const recap = V.showRecap || !slot.recapSeen;
    const modeCls = st.translation === 'always' ? 'always-en' : st.translation === 'never' || st.immersion === 'full' ? 'mode-de' : '';
    root.innerHTML = '<div class="scroll" id="game-scroll"><div class="wrap">' +
      '<div class="scene-head"><span class="eyebrow">Episode ' + slot.ep + ' · ' + U.esc(GM.SEASON1[slot.ep - 1]) + '</span><span class="spacer"></span><span class="small faint">' + U.esc(slot.location) + ' · ' + U.esc(slot.time) + '</span></div>' +
      '<div class="toolbar"><button class="btn sm ghost" data-act="game-rewind" ' + (slot.history.length ? '' : 'disabled') + '>' + 'Rewind</button><button class="btn sm ghost" data-act="game-branch">Branch from here</button><button class="btn sm ghost" data-act="game-evidence">Evidence (' + slot.clues.length + ')</button><button class="btn sm ghost" data-act="game-recap">Recap</button><button class="btn sm ghost" data-act="game-saves">Saves</button><button class="btn sm ghost" data-act="game-full" aria-label="Full-screen reading">Full screen</button></div>' +
      (recap ? '<div class="notice"><b class="gold">Previously</b><br>' + GM.recap(slot).map(U.esc).join('<br>') + '<div style="margin-top:6px"><button class="btn sm" data-act="recap-ok">Got it</button></div></div>' : '') +
      '<div class="story ' + modeCls + '" id="story">' + paras.map((p) => '<p class="fade-in">' + UI.para(p, 'Ewig Dein · Ep ' + slot.ep) + '</p>').join('') + '</div>' +
      (V.reaction ? '<div class="reaction fade-in">' + UI.para(V.reaction, 'Ewig Dein') + '</div>' : '') +
      (inspect.length ? '<div class="small faint">Look closer</div><div class="objects">' + inspect.map((o) => '<button class="chip" data-act="game-inspect" data-id="' + U.esc(o.id) + '">' + (slot.flags['inspected_' + o.id] ? '✓ ' : '') + U.esc(o.label) + '</button>').join('') + '</div>' : '') +
      (choices.length ? '<div class="choices" role="group" aria-label="What do you do?">' + choices.map((c) => '<button class="choice" data-act="game-choose" data-id="' + U.esc(c.id) + '"><b>' + U.esc(c.label) + '</b>' + (c.de ? '<span class="de">' + U.esc(c.de) + '</span><br>' : '') + (c.en ? '<span class="en">' + U.esc(c.en) + '</span>' : '') + '</button>').join('') + '</div>' : '') +
      (atLocalEnd ? (MC.AI.enabled(S()) ? '<div class="row"><button class="btn primary" data-act="game-ai-continue">Continue with the live storyteller</button></div>' : '<div class="notice">Episode 4 onward needs the live storyteller. <button class="btn sm" data-act="tab" data-tab="settings">Set up Live AI</button> Your save is kept; nothing is lost. You can also rewind or branch to try other paths.</div>') : '') +
      (!(n && n.end && !choices.length) || isAI ? '<form class="freebox" id="free"><label class="sr" for="free-in">Do something else or say anything</label><textarea id="free-in" rows="1" placeholder="Do or say anything…">' + U.esc(slot.draft || '') + '</textarea><button type="button" class="icon" data-act="game-mic" aria-label="Speak">' + UI.icon('mic') + '</button><button class="btn" type="submit"' + (V.busy ? ' disabled' : '') + '>Go</button></form>' : '') +
      (V.fb ? '<div class="small faint" style="margin-top:6px"><button class="tiny faint" style="background:none;border:0" data-act="game-why">Why?</button>' + (V.whyOpen ? UI.whyHTML(V.fb, 'game') : '') + '</div>' : '') +
      '</div></div>';
    const ta = root.querySelector('#free-in');
    if (ta) { ta.addEventListener('input', () => { slot.draft = ta.value; MC.Store.save(); }); root.querySelector('#free').addEventListener('submit', (e) => { e.preventDefault(); V.free(slot, ta.value); }); }
    S().ui.lastScene = { kind: 'game', id: slot.id };
  };
  V.evidence = function (root, slot) {
    root.innerHTML = '<div class="scroll"><div class="wrap"><div class="row"><button class="btn ghost" data-act="game-back">← Back to the scene</button></div><h2 style="margin-top:12px">Evidence board</h2><p class="small faint">Private to this save. Your notes are yours; the story never reads them.</p><div class="evidence">' +
      (slot.clues.length ? slot.clues.map((id) => { const c = GM.CLUES[id] || (slot.aiClues || {})[id] || { title: id, text: '' }; return '<div class="card"><b>' + U.esc(c.title) + '</b><div class="small muted">' + U.esc(c.text) + '</div><textarea data-note="' + id + '" placeholder="Your note" aria-label="Note on ' + U.esc(c.title) + '">' + U.esc(slot.notes[id] || '') + '</textarea></div>'; }).join('') : '<p class="muted">No evidence yet.</p>') +
      '</div><h3 style="margin-top:20px">State of play</h3><dl class="kv"><dt>Relationship</dt><dd>' + U.esc(GM.STAGES[slot.stage]) + '</dd><dt>Location</dt><dd>' + U.esc(slot.location) + ', ' + U.esc(slot.time) + '</dd>' +
      '<dt>Promises</dt><dd>' + (slot.promises.length ? slot.promises.map((p) => U.esc((p.who === 'axel' ? 'Axel: ' : '') + p.text)).join('<br>') : '—') + '</dd><dt>Upcoming</dt><dd>' + (slot.pending.length ? slot.pending.map((p) => U.esc(p.text)).join('<br>') : '—') + '</dd>' +
      '<dt>You know</dt><dd>' + (slot.knows.yira && slot.knows.yira.length ? U.esc(slot.knows.yira.join(', ').replace(/_/g, ' ')) : 'what is on this board') + '</dd></dl></div></div>';
    root.querySelectorAll('[data-note]').forEach((ta) => ta.addEventListener('input', () => { slot.notes[ta.dataset.note] = ta.value; MC.Store.save(); }));
  };

  V.free = async function (slot, raw) {
    const text = String(raw || '').trim(); if (!text || V.busy) return;
    slot.draft = '';
    const formal = slot.stage === 'strangers' && !slot.duOffered;
    UI.feedbackFor(text, 'game', { formal: formal }).then((fb) => { V.fb = fb; UI.feedbackStore.game = fb; V.whyOpen = false; UI.recordGerman(text, fb, null); MC.App.render(); });
    if (slot.node === 'ai' || (GM.node(slot) && GM.node(slot).local && GM.node(slot).end && MC.AI.enabled(S()))) return V.aiTurn(slot, { type: 'free', text: text });
    const r = GM.free(slot, text);
    V.reaction = r.chose ? null : r.say;
    if (r.gained) UI.toast('New evidence: ' + GM.CLUES[r.clue].title);
    if (r.generic && MC.AI.enabled(S())) return V.aiTurn(slot, { type: 'free', text: text });
    MC.Store.save(); MC.App.render(); V.scrollTop();
  };
  V.aiTurn = async function (slot, action) {
    V.busy = true; MC.App.render();
    try {
      const r = await MC.AI.game(S(), slot, action);
      slot.history.push(GM.snapshot(slot)); if (slot.history.length > 40) slot.history.shift();
      slot.log.push({ node: slot.node, choice: action.id || 'free', label: action.label || action.text, said: action.text || action.label, at: U.now() });
      const d = r.stateDelta || {};
      slot.aiClues = slot.aiClues || {};
      (d.clues || []).forEach((c) => { slot.aiClues[c.id] = { title: c.title, text: c.text }; if (GM.addClue(slot, c.id)) UI.toast('New evidence: ' + c.title); });
      (d.flags || []).forEach((f) => { slot.flags[f] = true; });
      (d.knows || []).forEach((k) => GM.know(slot, k.who, k.fact));
      (d.promises || []).forEach((p) => GM.promise(slot, p.who, p.text));
      if (d.pending) slot.pending = d.pending.map((t, i) => ({ id: 'ai' + i, text: t }));
      if (d.stage) slot.stage = d.stage; if (d.location) slot.location = d.location; if (d.time) slot.time = d.time; if (d.episode) slot.ep = Math.max(slot.ep, Math.min(25, d.episode));
      if (slot.node !== 'ai' && slot.ep < 4) slot.ep = 4;
      slot.node = 'ai'; slot.aiScene = { paragraphs: r.paragraphs || [], choices: r.choices || [], inspect: r.inspect || [] };
      V.reaction = null; slot.updated = U.now();
    } catch (e) { UI.toast('The storyteller is unavailable: ' + e.message); }
    V.busy = false; MC.Store.save(); MC.App.render(); V.scrollTop();
  };
  V.scrollTop = () => { const s = document.getElementById('game-scroll'); if (s) s.scrollTop = 0; };

  V.act = function (act, el) {
    const slot = GM.active(S());
    switch (act) {
      case 'game-new': { const s = GM.newSlot(S()); s.recapSeen = true; V.sub = 'scene'; V.reaction = null; V.fb = null; MC.Store.save(); MC.App.setTab('game'); return true; }
      case 'game-continue': { if (!slot) { if (S().game.slots[0]) S().game.active = S().game.slots[0].id; else return V.act('game-new'); } const sl = GM.active(S()); sl.recapSeen = false; V.sub = 'scene'; MC.Store.save(); MC.App.setTab('game'); return true; }
      case 'game-saves': V.sub = 'saves'; MC.App.render(); return true;
      case 'game-back': V.sub = 'scene'; MC.App.render(); return true;
      case 'game-load': S().game.active = el.dataset.id; GM.active(S()).recapSeen = false; V.sub = 'scene'; V.reaction = null; MC.Store.save(); MC.App.render(); return true;
      case 'game-rename': { const s = S().game.slots.find((x) => x.id === el.dataset.id); const n = g.prompt('Name this save', s.name); if (n) { s.name = n.trim(); MC.Store.save(); MC.App.render(); } return true; }
      case 'game-delete': UI.confirm('Delete this save?', 'This removes only this save slot and its evidence notes.', 'Delete').then((ok) => { if (!ok) return; const sl = S().game.slots; const i = sl.findIndex((x) => x.id === el.dataset.id); sl.splice(i, 1); if (S().game.active === el.dataset.id) S().game.active = sl[0] ? sl[0].id : null; MC.Store.save(); MC.App.render(); }); return true;
      case 'game-choose': {
        if (slot.node === 'ai') { const c = slot.aiScene.choices.find((x) => x.id === el.dataset.id); V.aiTurn(slot, { type: 'choice', id: c.id, label: c.label, text: c.de || c.en }); return true; }
        const c = GM.choices(slot).find((x) => x.id === el.dataset.id);
        if (c && c.de) UI.recordGerman(c.de, null, c.de);
        GM.choose(slot, el.dataset.id); V.reaction = null; V.fb = null; MC.Store.save(); MC.App.render(); V.scrollTop(); return true;
      }
      case 'game-inspect': {
        if (slot.node === 'ai') { const o = slot.aiScene.inspect.find((x) => x.id === el.dataset.id); V.reaction = o ? o.text : null; slot.flags['inspected_' + el.dataset.id] = true; MC.Store.save(); MC.App.render(); return true; }
        const r = GM.inspect(slot, el.dataset.id); if (r) { V.reaction = r.text; if (r.gained) UI.toast('New evidence: ' + GM.CLUES[r.clue].title); } MC.Store.save(); MC.App.render(); return true;
      }
      case 'game-rewind': if (GM.rewind(slot)) { V.reaction = null; UI.toast('Rewound one step'); MC.Store.save(); MC.App.render(); } return true;
      case 'game-branch': { const b = GM.branch(S(), slot); MC.Store.save(); UI.toast('New branch: ' + b.name); MC.App.render(); return true; }
      case 'game-evidence': V.sub = 'evidence'; MC.App.render(); return true;
      case 'game-recap': V.showRecap = !V.showRecap; MC.App.render(); return true;
      case 'recap-ok': slot.recapSeen = true; V.showRecap = false; MC.Store.save(); MC.App.render(); return true;
      case 'game-ai-continue': V.aiTurn(slot, { type: 'continue', text: 'Continue to the next episode.' }); return true;
      case 'game-why': V.whyOpen = !V.whyOpen; MC.App.render(); return true;
      case 'game-mic': MC.Phone.mic((t) => { const ta = document.getElementById('free-in'); ta.value = t; slot.draft = t; ta.focus(); }); return true;
      case 'game-full': { const story = document.getElementById('story'); const ov = document.getElementById('overlay'); ov.innerHTML = '<div class="fullscreen" role="dialog" aria-label="Full-screen reading"><div class="wrap"><div class="row"><span class="eyebrow">Episode ' + slot.ep + '</span><span class="spacer"></span><button class="btn sm" data-act="close-overlay">Close</button></div><div class="story reader ' + story.className.replace('story', '') + '" style="margin-top:14px">' + story.innerHTML + '</div></div></div>'; return true; }
    }
    return false;
  };
})(typeof window !== 'undefined' ? window : globalThis);
