/* Mein Chaos — optional Live AI. The browser never holds a provider key: it talks to your own small server
   (see server/README.md), which keeps the key, the canon and the writer-only notes server-side.
   Nothing is sent until the user reads the disclosure and turns it on. */
(function (g) {
  'use strict';
  const MC = g.MC; const U = MC.U;
  const AI = MC.AI = {};
  AI.DISCLOSURE = [
    'When Live AI is on, these leave your device and go to the server address you entered (and from there to Anthropic’s API):',
    '• After Dark: the current thread’s recent messages, its remembered facts and your personality settings; an English message you ask to translate.',
    '• Ewig Dein: the active save’s state (clues, flags, who knows what, promises, location) and your typed action.',
    '• Midnight Books: the book’s pitch, options, private notes and the last paragraphs of the previous chapter; for new pitches, the dimensions of pitches you have already seen.',
    '• German feedback: the single sentence being checked and your level.',
    'Never sent: your reference image, microphone audio (speech is transcribed by your browser and only the text is used), other saves, other books, your Lab history, analytics. This app has no analytics.',
    'Speech: the browser’s own speech recognition may use the browser maker’s servers (for example Google in Chrome). It only starts when you tap the microphone.'
  ];
  AI.enabled = (state) => { const a = state.settings.ai; return !!(a.enabled && a.endpoint && a.consentedAt); };
  AI.call = async function (state, path, body, timeoutMs) {
    if (!AI.enabled(state)) throw new Error('Live AI is off');
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const t = setTimeout(() => ctl && ctl.abort(), timeoutMs || 90000);
    try {
      const res = await fetch(state.settings.ai.endpoint.replace(/\/+$/, '') + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || ('Server answered ' + res.status));
      return data;
    } finally { clearTimeout(t); }
  };
  AI.ping = (state) => fetch(state.settings.ai.endpoint.replace(/\/+$/, '') + '/health').then((r) => r.json());
  const settingsPayload = (state, mode) => { const s = MC.Store.settingsFor(mode); return { sliders: s.sliders, level: s.level, immersion: s.immersion, pacing: s.pacing }; };

  AI.afterdark = (state, thread) => AI.call(state, '/afterdark', {
    settings: settingsPayload(state, 'afterdark'), facts: (thread.mem || {}).facts || [], paused: !!(thread.mem || {}).paused,
    messages: thread.messages.slice(-30).map((m) => ({ from: m.from, text: m.from === 'yira' ? m.text : m.de, voice: !!m.voice }))
  });
  AI.prose = (state, thread) => AI.call(state, '/prose', { settings: settingsPayload(state, 'afterdark'), messages: thread.messages.slice(-30).map((m) => ({ from: m.from, text: m.from === 'yira' ? m.text : m.de })) });
  AI.translate = (state, text, recent) => AI.call(state, '/translate', { text: text, level: MC.Store.settingsFor('afterdark').level, recent: recent || [] }, 30000);
  AI.feedback = (state, text, mode, ctx) => AI.call(state, '/feedback', { text: text, level: MC.Store.settingsFor(mode).level, formal: !!(ctx && ctx.formal) }, 30000);
  AI.game = (state, slot, action) => {
    const snap = MC.GM.snapshot(slot); delete snap.log;
    return AI.call(state, '/game', { settings: settingsPayload(state, 'game'), slot: snap, recentLog: slot.log.slice(-12), scene: MC.GM.scene(slot), action: action, season: MC.GM.SEASON1 });
  };
  AI.pitches = (state) => AI.call(state, '/pitches', { history: state.books.pitchHistory.map((p) => p.dims), titles: state.books.pitchHistory.map((p) => p.title) });
  AI.chapter = (state, book) => AI.call(state, '/chapter', { pitch: book.pitch, opts: book.opts, notes: book.notes, chapterIndex: book.chapters.length, path: MC.BK.path(book), previous: book.chapters.slice(-1).map((c) => ({ title: c.title, tail: c.paras.slice(-4) })) }, 180000);
})(typeof window !== 'undefined' ? window : globalThis);
