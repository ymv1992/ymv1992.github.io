/* Mein Chaos — English → German translation, best source first:
   1. Live AI (your server; natural du-German, options and a note), if you turned it on;
   2. the browser's own on-device translator (Chrome's Translator API), where available: nothing leaves the device;
   3. the offline phrasebook, with word help for anything it doesn't cover. Never a made-up sentence. */
(function (g) {
  'use strict';
  const MC = g.MC; const TR = MC.TR = {};
  let device = null; // cached Translator instance

  const limit = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  const PAIR = { sourceLanguage: 'en', targetLanguage: 'de' };
  /** Is an on-device English→German translator available in this browser? 'yes' | 'download' | 'no' */
  TR.deviceStatus = async function () {
    try {
      if (!('Translator' in g)) return 'no';
      const a = await limit(g.Translator.availability(PAIR), 3000);
      return a === 'available' ? 'yes' : a === 'unavailable' ? 'no' : 'download';
    } catch (e) { return 'no'; }
  };
  let deviceDead = false; // a browser whose translator never answered: don't make every request wait again
  async function deviceTranslate(text, onProgress) {
    if (!('Translator' in g) || deviceDead) return null;
    try {
      const a = await limit(g.Translator.availability(PAIR), 3000);
      if (a === 'unavailable') return null;
      if (!device) {
        // A first use may download the language model; give up if no progress arrives for 8 s.
        device = await new Promise((res, rej) => {
          let stall = setTimeout(() => rej(new Error('stalled')), 8000);
          g.Translator.create(Object.assign({ monitor(m) { m.addEventListener('downloadprogress', (e) => { clearTimeout(stall); stall = setTimeout(() => rej(new Error('stalled')), 8000); if (onProgress) onProgress(e.loaded); }); } }, PAIR))
            .then((t) => { clearTimeout(stall); res(t); }, (e) => { clearTimeout(stall); rej(e); });
        });
      }
      const out = await limit(device.translate(text), 10000);
      return out && out.trim() ? out.trim() : null;
    } catch (e) { if (/timeout|stalled/.test(e.message)) deviceDead = true; device = null; return null; }
  }
  /** du-German check: a browser translation often uses formal Sie; say so rather than rewrite it. */
  const formalNote = (de) => (/(?<!^|[.!?]\s)\bSie\b|\b(Ihnen|Ihr|Ihre|Ihren|Ihrem|Ihrer)\b/.test(de) ? 'This looks like formal “Sie”. With Axel you’d say “du”.' : '');

  /**
   * Translate English to German. Returns:
   * { source: 'ai'|'device'|'phrasebook', options: [{ de, en, label }], note, parts (phrasebook only), full }
   */
  TR.toGerman = async function (text, opts) {
    opts = opts || {};
    const S = MC.Store.state;
    if (MC.AI.enabled(S)) {
      try {
        const r = await MC.AI.translate(S, text, opts.recent || []);
        if (r && r.options && r.options.length) return { source: 'ai', options: r.options.map((o) => ({ de: o.de, en: o.en, label: o.style === 'simpler' ? 'Simpler' : o.style === 'bolder' ? 'Bolder' : 'Natural' })), note: r.note || '' };
      } catch (e) { /* fall through */ }
    }
    const local = MC.PB.translate(text);
    // A whole-sentence phrasebook hit is natural, du and checked by hand: prefer it over a machine translation.
    if (local.full && local.exact) return { source: 'phrasebook', options: [{ de: local.full, en: local.parts.map((p) => p.match.en).join(' · '), label: 'From the phrasebook' }], note: local.parts.map((p) => p.match.note).filter(Boolean).join(' '), parts: local.parts, full: local.full };
    const dev = await deviceTranslate(text, opts.onProgress);
    if (dev) {
      const o = [{ de: dev, en: text, label: 'Your browser’s translation' }];
      if (local.full && local.full !== dev) o.push({ de: local.full, en: local.parts.map((p) => p.match.en).join(' · '), label: 'Closest phrasebook line' });
      return { source: 'device', options: o, note: formalNote(dev) };
    }
    if (local.full) return { source: 'phrasebook', options: [{ de: local.full, en: local.parts.map((p) => p.match.en).join(' · '), label: 'Closest phrasebook match: check the English says what you mean' }], note: local.parts.map((p) => p.match.note).filter(Boolean).join(' '), parts: local.parts, full: local.full };
    return { source: 'phrasebook', options: [], parts: local.parts, partial: local.parts.map((p) => (p.match ? p.match.de : p.src)).join(' '), note: '' };
  };

  /** German → English help: whole-line phrasebook match plus every word's meaning. */
  TR.toEnglish = function (text) {
    const n = (s) => String(s).toLowerCase().replace(/[^\p{L} ]/gu, ' ').replace(/\s+/g, ' ').trim();
    const hit = MC.PB.ENTRIES.find((e) => n(e.de) === n(text));
    const words = Array.from(new Set((String(text).match(/[\p{L}’']+/gu) || []))).map((w) => ({ de: w, r: MC.GL.lookup(w) }));
    return { line: hit ? hit.en[0].charAt(0).toUpperCase() + hit.en[0].slice(1) : null, words: words };
  };

  /** Shared HTML for results. ctx: 'chat' (Send / Edit) or 'tool' (Use in chat / + Lab). */
  TR.resultHTML = function (r, ctx) {
    const U = MC.U, UI = MC.UI;
    const btns = (k) => '<div class="row" style="margin-top:6px">' + (ctx === 'chat' ? '<button class="btn sm primary" data-act="tr-send" data-k="' + k + '">Send this</button><button class="btn sm" data-act="tr-edit" data-k="' + k + '">Edit first</button>'
      : '<button class="btn sm primary" data-act="tr-use" data-k="' + k + '">Text it to Axel…</button><button class="btn sm" data-act="tr-save" data-k="' + k + '">+ Lab</button><button class="btn sm ghost" data-act="tr-copy" data-k="' + k + '">Copy</button>') +
      (MC.V.canSpeak() ? '<button class="btn sm ghost" data-act="tr-hear" data-k="' + k + '">▶ Hear</button>' : '') + '</div>';
    let h = '';
    r.options.forEach((o, k) => { h += '<div class="tr-opt"><div class="tiny faint">' + U.esc(o.label) + '</div><div class="tr-de">' + UI.de(o.de, o.en) + '</div>' + (o.en ? '<div class="small muted">' + U.esc(o.en) + '</div>' : '') + btns(k) + '</div>'; });
    if (r.note) h += '<div class="small" style="margin-top:6px">' + U.esc(r.note) + '</div>';
    if (!r.options.length) {
      h += r.parts.map((p) => '<div class="tr-part"><div class="small">' + U.esc(p.src) + '</div>' + (p.match ? '<div class="tr-de">' + UI.de(p.match.de, p.match.en) + (p.match.exact ? '' : ' <span class="tiny faint">(close: “' + U.esc(p.match.en) + '”)</span>') + '</div>'
        : '<div class="tiny faint">Not in the offline phrasebook. Words you can use:</div><div class="tr-words">' + p.words.map((w) => '<span class="chip sm">' + U.esc(w.en) + ' → ' + (w.de.length ? w.de.map((d) => '<span lang="de">' + U.esc(d) + '</span>').join(' / ') : '<span class="faint">?</span>') + '</span>').join('') + '</div>') + '</div>').join('');
      if (ctx === 'chat') h += '<div class="row" style="margin-top:8px"><button class="btn sm" data-act="tr-edit" data-k="partial">Put what I have in my message</button></div>';
      h += '<div class="tiny faint" style="margin-top:6px">' + TR.limitNote() + '</div>';
    }
    h += '<div class="tiny faint" style="margin-top:6px">' + (r.source === 'ai' ? 'Translated by Live AI.' : r.source === 'device' ? 'Translated on this device by your browser; nothing was sent anywhere. Machine translation can sound stiff: tap any word to check it.' : r.options.length ? 'From the offline phrasebook.' : '') + '</div>';
    return h;
  };
  TR.limitNote = () => MC.AI.enabled(MC.Store.state) ? 'Live AI couldn’t be reached, and this browser has no built-in translator, so this is the offline phrasebook.'
    : 'Full sentence translation needs Live AI (Settings) or a browser with a built-in translator, such as recent desktop Chrome. The offline phrasebook covers common texting lines.';
})(typeof window !== 'undefined' ? window : globalThis);
