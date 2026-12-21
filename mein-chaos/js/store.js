/* Mein Chaos — versioned local state. Every mode has its own identifier and its own slice.
   Only the character reference, preferences and approved language progress are shared across modes. */
(function (g) {
  'use strict';
  const MC = g.MC; const U = MC.U;
  const KEY = 'meinchaos.v1';
  const PORTRAIT_KEY = 'meinchaos.portrait';
  const Store = MC.Store = { state: null, listeners: [] };

  Store.PRESETS = {
    Savage: { sarcasm: 100, comedy: 95, flirtation: 85, affection: 80, jealousy: 50, drama: 90, mystery: 80, profanity: 90, patience: 100 },
    Soft: { sarcasm: 25, comedy: 70, flirtation: 80, affection: 100, jealousy: 15, drama: 60, mystery: 70, profanity: 20, patience: 100 },
    Professor: { sarcasm: 50, comedy: 60, flirtation: 30, affection: 70, jealousy: 0, drama: 40, mystery: 60, profanity: 30, patience: 100 },
    Romantic: { sarcasm: 55, comedy: 80, flirtation: 100, affection: 100, jealousy: 35, drama: 70, mystery: 75, profanity: 40, patience: 100 },
    Unhinged: { sarcasm: 95, comedy: 100, flirtation: 95, affection: 90, jealousy: 60, drama: 100, mystery: 90, profanity: 85, patience: 100 },
    Default: { sarcasm: 90, comedy: 95, flirtation: 90, affection: 95, jealousy: 45, drama: 85, mystery: 80, profanity: 70, patience: 100 }
  };
  Store.MODES = ['afterdark', 'game', 'books', 'lab'];

  Store.defaultModeSettings = () => ({
    preset: 'Default', sliders: U.clone(Store.PRESETS.Default),
    pacing: 'natural',            // instant | natural | slow (typing pauses, always skippable)
    corrections: 'silent',        // silent (Why? drawer) | chapter-end | inline | off
    voiceSpeed: 1,                // 0.5 .. 1.25
    translation: 'tap',           // tap | always | never
    immersion: 'mixed',           // english | mixed | full
    level: 'A2'
  });

  Store.defaults = () => ({
    v: 1, created: U.now(),
    settings: {
      applyGlobal: true,
      global: Store.defaultModeSettings(),
      modes: { afterdark: null, game: null, books: null, lab: null },
      textScale: 1, reducedMotion: null, sound: true, captions: true,
      notifications: { enabled: false, hidePreviews: true },
      ai: { enabled: false, endpoint: '', consentedAt: null, speech: false },
      portraitCrop: { mode: 'closeup', x: 90, y: 42, zoom: 3.6 },
      voice: { name: '', depth: 0.5, pace: 0.84, style: 'romcom', phrasing: true }   // Axel's device voice: chosen German voice, pitch (lower = deeper), pace
    },
    afterdark: { id: U.uid('ad'), threads: [], active: null, starterIdx: 0, usedStarters: [] },
    game: { slots: [], active: null },
    books: { pitchHistory: [], current: [], pinned: [], shelf: [], firstDrawUsed: false, starterEligible: true, readingId: null },
    lab: { phrases: [], attempts: { reading: [], writing: [], listening: [], speaking: [] }, sessions: 0 },
    scenarios: { lastId: null, plays: {} },
    ui: { tab: 'phone', stage: 'game', lastScene: null }
  });

  Store.load = function () {
    let s = null;
    try { s = JSON.parse(g.localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    Store.state = Store.migrate(s);
    return Store.state;
  };
  Store.migrate = function (s) {
    const d = Store.defaults();
    if (!s || typeof s !== 'object' || s.v !== 1) return d;
    // shallow-merge each slice so new keys get defaults
    Object.keys(d).forEach((k) => { if (s[k] == null) s[k] = d[k]; else if (typeof d[k] === 'object' && !Array.isArray(d[k])) s[k] = Object.assign({}, d[k], s[k]); });
    s.settings.global = Object.assign(Store.defaultModeSettings(), s.settings.global);
    { const ov = s.settings.voice || {}; // the first voice defaults (0.6 / 0.9) move to the rom-com style
      if (!ov.style && (ov.depth == null || ov.depth === 0.6) && (ov.pace == null || ov.pace === 0.9)) { delete ov.depth; delete ov.pace; }
      s.settings.voice = Object.assign({}, d.settings.voice, ov); if (!ov.style && (ov.depth != null || ov.pace != null)) s.settings.voice.style = 'custom'; }
    const oc = s.settings.portraitCrop; if (oc && oc.x === 92 && oc.y === 18 && oc.zoom === 2.4) s.settings.portraitCrop = d.settings.portraitCrop;
    return s;
  };
  let saveTimer = null;
  Store.save = function (now) {
    const write = () => { try { g.localStorage.setItem(KEY, JSON.stringify(Store.state)); } catch (e) { console.warn('save failed', e); } };
    if (now) { clearTimeout(saveTimer); write(); return; }
    clearTimeout(saveTimer); saveTimer = setTimeout(write, 120);
  };
  Store.flush = () => Store.save(true);

  /** Settings for a mode: per-mode overrides unless applyGlobal. */
  Store.settingsFor = function (mode) {
    const s = Store.state.settings;
    if (s.applyGlobal || !mode || !s.modes[mode]) return s.global;
    return s.modes[mode];
  };
  Store.setModeSetting = function (mode, key, value) {
    const s = Store.state.settings;
    if (s.applyGlobal || !mode) s.global[key] = value;
    else { if (!s.modes[mode]) s.modes[mode] = U.clone(s.global); s.modes[mode][key] = value; }
    Store.save();
  };

  /* ---------- portrait (shared character reference, stored separately) ---------- */
  /** The character sheet that ships with the app; a picture you add in Settings replaces it on this device. */
  Store.BUILTIN_PORTRAIT = { data: 'assets/axel-reference.webp', builtin: true };
  Store.getOwnPortrait = () => { try { return JSON.parse(g.localStorage.getItem(PORTRAIT_KEY) || 'null'); } catch (e) { return null; } };
  Store.getPortrait = () => Store.getOwnPortrait() || Store.BUILTIN_PORTRAIT;
  Store.setPortrait = (p) => { if (p) g.localStorage.setItem(PORTRAIT_KEY, JSON.stringify(p)); else g.localStorage.removeItem(PORTRAIT_KEY); };

  /* ---------- export / import / inspect / scoped delete ---------- */
  Store.SCOPES = {
    afterdark: 'After Dark threads and drafts',
    game: 'Ewig Dein saves, clues and evidence',
    books: 'Midnight Books shelf, bookmarks and pitch history',
    lab: 'German Lab phrases, reviews and skill estimates',
    settings: 'Settings and personality presets',
    portrait: 'Axel reference image'
  };
  Store.exportJSON = function (scopes) {
    const out = { app: 'mein-chaos', v: 1, exported: new Date().toISOString(), data: {} };
    (scopes || Object.keys(Store.SCOPES)).forEach((k) => { out.data[k] = k === 'portrait' ? Store.getOwnPortrait() : Store.state[k]; });
    return JSON.stringify(out, null, 2);
  };
  Store.importJSON = function (text) {
    const obj = JSON.parse(text);
    if (!obj || obj.app !== 'mein-chaos' || !obj.data) throw new Error('This file is not a Mein Chaos export.');
    const d = Store.defaults(); const done = [];
    Object.keys(obj.data).forEach((k) => {
      if (!(k in Store.SCOPES)) return;
      if (k === 'portrait') { Store.setPortrait(obj.data[k]); done.push(k); return; }
      Store.state[k] = Object.assign({}, d[k], obj.data[k]); done.push(k);
    });
    Store.flush(); return done;
  };
  Store.inspect = function (scope) { return scope === 'portrait' ? (Store.getOwnPortrait() ? '[image ' + Math.round(JSON.stringify(Store.getOwnPortrait()).length / 1024) + ' KB]' : 'none') : JSON.stringify(Store.state[scope], null, 2); };
  Store.deleteScope = function (scope) {
    if (scope === 'portrait') { Store.setPortrait(null); return; }
    const d = Store.defaults(); Store.state[scope] = d[scope]; Store.flush();
  };
  Store.deleteAll = function () { g.localStorage.removeItem(KEY); g.localStorage.removeItem(PORTRAIT_KEY); Store.state = Store.defaults(); };
})(typeof window !== 'undefined' ? window : globalThis);
