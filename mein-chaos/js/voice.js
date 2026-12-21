/* Mein Chaos — device speech. Text-to-speech is the browser's own German voice, labelled as such.
   Speech recognition starts only when the user taps, and nothing is recorded or stored. */
(function (g) {
  'use strict';
  const MC = g.MC;
  const V = MC.V = { speaking: false };
  const synth = g.speechSynthesis || null;
  V.canSpeak = () => !!synth && typeof g.SpeechSynthesisUtterance === 'function';
  V.canListen = () => !!(g.SpeechRecognition || g.webkitSpeechRecognition);
  let voices = [];
  function loadVoices() { if (synth) voices = synth.getVoices(); }
  if (synth) { loadVoices(); synth.onvoiceschanged = () => { const had = voices.length; loadVoices(); if (!had && voices.length && MC.App && MC.Store.state && MC.Store.state.ui.tab === 'settings') MC.App.render(); }; }
  // Male German voices known on common systems (Edge/Windows, macOS/iOS, Chrome, Android); natural/online voices first.
  const MALE = /conrad|killian|florian|ralf|stefan|markus|yannick|viktor|martin|hans|daniel|jonas|bernd|klaus|male|männ|deb-|ded-|-x-dea/i;
  const voiceSet = () => (MC.Store && MC.Store.state && MC.Store.state.settings.voice) || { name: '', depth: 0.5, pace: 0.84, style: 'romcom', phrasing: true };
  /** German voices, the likeliest deep male ones first. */
  V.germanVoices = function () {
    const de = voices.filter((v) => /^de(-|_|$)/i.test(v.lang));
    const score = (v) => (MALE.test(v.name) ? 0 : 2) + (/natural|online|neural|premium|enhanced/i.test(v.name) ? 0 : 1);
    return de.slice().sort((a, b) => score(a) - score(b));
  };
  V.isMale = (v) => !!v && MALE.test(v.name);
  V.germanVoice = function () {
    const list = V.germanVoices(); const want = voiceSet().name;
    return (want && list.find((v) => v.name === want)) || list[0] || null;
  };
  V.voiceLabel = function () { const v = V.germanVoice(); return v ? 'Device voice: ' + v.name + ' (not a character voice)' : (V.canSpeak() ? 'Device voice (no German voice installed; may sound English)' : 'Speech is not available in this browser'); };
  /** Voice styles. Device voices can only change pitch, speed and pauses, so that is what a style sets. */
  V.STYLES = {
    romcom: { label: 'Rom-com lead', hint: 'low, unhurried, little pauses: the late-night voice note', depth: 0.5, pace: 0.84, phrasing: true },
    midnight: { label: 'After midnight', hint: 'deepest and slowest, close to the mic', depth: 0.4, pace: 0.76, phrasing: true },
    natural: { label: 'Natural', hint: 'the voice as your device made it', depth: 0.95, pace: 1, phrasing: false }
  };
  /** Split a line into spoken phrases, each with the pause that should follow it (ms). */
  V.phrases = function (text) {
    const out = []; const re = /[^,;:.!?…—–]+(?:\.\.\.|[,;:.!?…—–]+)?/g; let m;
    while ((m = re.exec(String(text)))) {
      const t = m[0].trim(); if (!t) continue;
      const end = t.slice(-1); const dots = /…|\.\.\.$/.test(t);
      out.push({ text: t, pause: dots ? 650 : /[.!?]/.test(end) ? 420 : /[—–]/.test(end) ? 380 : /[,;:]/.test(end) ? 200 : 0, q: end === '?' });
    }
    // Very short phrases ("Hey,") sound clipped alone: join them to the next.
    for (let i = 0; i < out.length - 1; i++) if (out[i].text.split(/\s+/).length < 2 && out[i].pause <= 200) { out[i + 1].text = out[i].text + ' ' + out[i + 1].text; out.splice(i, 1); i--; }
    return out.length ? out : [{ text: String(text), pause: 0 }];
  };
  let queueToken = 0;
  /** Speak text. opts: rate, onend, onboundary(charIndex), id, plain, pitch. Returns false when muted or unavailable. */
  V.say = function (text, opts) {
    opts = opts || {};
    if (!V.canSpeak() || opts.muted) { if (opts.onend) setTimeout(opts.onend, 0); return false; }
    synth.cancel(); const token = ++queueToken;
    const v = V.germanVoice(); const vs = voiceSet();
    const baseRate = Math.max(0.4, Math.min(2, (opts.rate || 1) * (opts.plain ? 1 : vs.pace)));
    const basePitch = opts.pitch != null ? opts.pitch : vs.depth;
    const finish = () => { if (token !== queueToken) return; V.speaking = false; V.speakingId = null; if (opts.onend) opts.onend(); };
    const make = (t, pitch, rate) => { const u = new g.SpeechSynthesisUtterance(t); u.lang = 'de-DE'; if (v) u.voice = v; u.rate = rate; u.pitch = Math.max(0, Math.min(2, pitch)); return u; };
    V.speakingId = opts.id || null; V.speaking = true;
    // Read-along (books, captions) needs one utterance for word positions; plain lines are spoken as-is.
    if (opts.onboundary || opts.plain || vs.phrasing === false) {
      const u = make(text, basePitch, baseRate); u.onend = finish; u.onerror = finish;
      if (opts.onboundary) u.onboundary = (e) => opts.onboundary(e.charIndex);
      synth.speak(u); return true;
    }
    // Phrased delivery: a breath at each comma, a beat after each sentence, the last words lower and slower.
    const ph = V.phrases(text); let i = 0;
    const next = () => {
      if (token !== queueToken) return;
      if (i >= ph.length) return finish();
      const p = ph[i]; const last = i === ph.length - 1; i++;
      const u = make(p.text, basePitch + (p.q ? 0.06 : 0) - (last && !p.q ? 0.05 : 0), baseRate * (last ? 0.94 : 1));
      u.onend = () => setTimeout(next, last ? 0 : p.pause); u.onerror = finish;
      synth.speak(u);
    };
    next(); return true;
  };
  V.stop = () => { queueToken++; if (synth) synth.cancel(); V.speaking = false; V.speakingId = null; };

  /** One-shot recognition, started from a tap. cb(err, transcript). */
  V.listen = function (cb, lang) {
    const R = g.SpeechRecognition || g.webkitSpeechRecognition;
    if (!R) { cb(new Error('unsupported')); return null; }
    const r = new R(); r.lang = lang || 'de-DE'; r.interimResults = false; r.maxAlternatives = 1;
    let done = false;
    r.onresult = (e) => { done = true; cb(null, e.results[0][0].transcript); };
    r.onerror = (e) => { if (!done) { done = true; cb(new Error(e.error || 'error')); } };
    r.onend = () => { if (!done) { done = true; cb(new Error('no-speech')); } };
    try { r.start(); } catch (e) { cb(e); return null; }
    return r;
  };

  /* background noise for the Listening Booth, adjustable independently of speech speed */
  let ctx = null, noiseNode = null, gain = null;
  V.noise = function (level) {
    if (!level) { if (gain) gain.gain.value = 0; return; }
    const AC = g.AudioContext || g.webkitAudioContext; if (!AC) return;
    if (!ctx) {
      ctx = new AC(); const len = ctx.sampleRate * 2; const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
      let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } // brown-ish noise: a bar crowd
      noiseNode = ctx.createBufferSource(); noiseNode.buffer = buf; noiseNode.loop = true; gain = ctx.createGain(); noiseNode.connect(gain).connect(ctx.destination); noiseNode.start();
    }
    if (ctx.state === 'suspended') ctx.resume();
    gain.gain.value = Math.max(0, Math.min(1, level)) * 0.5;
  };
})(typeof window !== 'undefined' ? window : globalThis);
