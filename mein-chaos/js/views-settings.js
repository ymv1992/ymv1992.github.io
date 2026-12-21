/* Mein Chaos — Settings: personality presets and sliders (per mode or global), language, accessibility,
   reference image, Live AI with disclosure, and data: export, import, inspect, scoped delete. */
(function (g) {
  'use strict';
  const MC = g.MC; const U = MC.U; const UI = MC.UI; const Store = MC.Store;
  const V = MC.Settings = { mode: 'afterdark' };
  const S = () => Store.state;
  const SLIDERS = [['sarcasm', 'Sarcasm'], ['comedy', 'Comedy'], ['flirtation', 'Flirtation'], ['affection', 'Affection'], ['jealousy', 'Playful jealousy'], ['drama', 'Family drama'], ['mystery', 'Mystery'], ['profanity', 'Profanity'], ['patience', 'Patience']];
  const MODES = { afterdark: 'After Dark', game: 'Ewig Dein', books: 'Midnight Books', lab: 'Lab' };

  const sel = (key, label, opts, val, hint) => '<label class="field"><span>' + label + '</span><select data-set="' + key + '">' + opts.map((o) => '<option value="' + o[0] + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' + (hint ? '<small class="faint">' + hint + '</small>' : '') + '</label>';
  V.render = function (root) {
    const s = S().settings; const mode = s.applyGlobal ? null : V.mode; const ms = Store.settingsFor(mode || 'afterdark');
    const p = Store.getPortrait(); const c = s.portraitCrop; const ai = s.ai;
    root.innerHTML = '<div class="scroll"><div class="wrap"><h1 style="margin-top:8px">Settings</h1>' +
      '<h2>Axel’s reference</h2><div class="row" style="align-items:flex-start;gap:16px">' + UI.portrait('lg') + '<div style="flex:1;min-width:220px">' +
      '<p class="small muted">' + (p && p.builtin ? 'This is the character sheet that comes with the app; the right-hand close-up is his portrait. You can replace it with your own image, which is then stored only on this device. Live animation and new camera angles need an image service that is not connected, so this still portrait is shown everywhere.' : p ? 'Your own image, stored only on this device. Used for his contact portrait, call view and stills. Live animation and new camera angles need an image service that is not connected, so this still portrait is shown everywhere.' : 'Add the character sheet (image.webp). The right-hand close-up becomes his portrait. Until then he is shown as a monogram, never a stand-in face.') + '</p>' +
      '<div class="row"><button class="btn" data-act="upload-portrait">' + (p && !p.builtin ? 'Replace image' : 'Use my own image') + '</button>' + (p && !p.builtin ? '<button class="btn ghost" data-act="del-portrait">Use the built-in sheet</button>' : '') + '</div>' +
      (p ? '<label class="field" style="margin-top:10px"><span>Crop</span><select data-crop="mode"><option value="closeup"' + (c.mode === 'closeup' ? ' selected' : '') + '>Right-hand close-up</option><option value="sheet"' + (c.mode === 'sheet' ? ' selected' : '') + '>Whole reference sheet</option></select></label>' +
        (c.mode === 'closeup' ? '<label class="field"><span>Horizontal ' + c.x + '%</span><input type="range" min="0" max="100" value="' + c.x + '" data-crop="x"></label><label class="field"><span>Vertical ' + c.y + '%</span><input type="range" min="0" max="100" value="' + c.y + '" data-crop="y"></label><label class="field"><span>Zoom ' + c.zoom + '×</span><input type="range" min="1" max="5" step="0.1" value="' + c.zoom + '" data-crop="zoom"></label>' : '') : '') +
      '</div></div><hr>' +
      '<h2>Personality</h2><label class="check"><input type="checkbox" data-global ' + (s.applyGlobal ? 'checked' : '') + '> Apply the same settings to every mode</label>' +
      (!s.applyGlobal ? '<div class="row" role="tablist">' + Object.keys(MODES).map((m) => '<button class="btn sm ' + (V.mode === m ? 'primary' : 'ghost') + '" data-act="set-mode" data-m="' + m + '" role="tab" aria-selected="' + (V.mode === m) + '">' + MODES[m] + '</button>').join('') + '</div>' : '') +
      '<p class="small faint">Changes apply on the next turn. Loyalty, consent and respect are fixed and not adjustable.</p>' +
      '<div class="row" style="margin-bottom:12px">' + Object.keys(Store.PRESETS).concat(['Custom']).map((n) => '<button class="btn sm ' + (ms.preset === n ? 'primary' : 'ghost') + '" data-act="preset" data-p="' + n + '">' + n + '</button>').join('') + '</div>' +
      SLIDERS.map((sl) => '<label class="field"><span>' + sl[1] + ': ' + ms.sliders[sl[0]] + (sl[0] === 'sarcasm' && ms.sliders.sarcasm < 30 ? ' (no roasts)' : '') + (sl[0] === 'flirtation' && ms.sliders.flirtation === 0 ? ' (friendly practice only)' : '') + '</span><input type="range" min="0" max="100" value="' + ms.sliders[sl[0]] + '" data-slider="' + sl[0] + '"></label>').join('') +
      '<hr><h2>Language & pacing</h2>' +
      sel('level', 'Level', [['A1', 'A1 · beginner'], ['A2', 'A2'], ['B1', 'B1'], ['B2', 'B2'], ['C1', 'C1'], ['C2', 'C2 · full fluency']], ms.level) +
      sel('immersion', 'Immersion', [['english', 'English narration, short German dialogue'], ['mixed', 'Mixed'], ['full', 'Full immersion (German only)']], ms.immersion, 'Offline sample narration is in English; full-immersion narration comes from Live AI. Full immersion hides translations of dialogue.') +
      sel('translation', 'Translations', [['tap', 'Tap to reveal'], ['always', 'Always show'], ['never', 'Never show']], ms.translation) +
      sel('corrections', 'German corrections', [['silent', 'Silent: tiny “Why?” under your message'], ['inline', 'Show the note under each message'], ['chapter-end', 'Books: only at chapter end'], ['off', 'Off']], ms.corrections) +
      sel('pacing', 'Message pacing', [['instant', 'Instant'], ['natural', 'Natural typing pauses (tap to skip)'], ['slow', 'Slow']], ms.pacing) +
      '<label class="field"><span>Voice speed: ' + ms.voiceSpeed + '×</span><input type="range" min="0.5" max="1.25" step="0.05" value="' + ms.voiceSpeed + '" data-set-num="voiceSpeed"></label>' +
      '<hr><h2>Accessibility & sound</h2>' +
      '<label class="field"><span>Text size: ' + Math.round(s.textScale * 100) + '%</span><input type="range" min="0.85" max="1.5" step="0.05" value="' + s.textScale + '" data-top-num="textScale"></label>' +
      '<label class="check"><input type="checkbox" data-top="reducedMotion" ' + (s.reducedMotion ? 'checked' : '') + '> Reduce motion (rain, fades, typing dots)</label>' +
      '<label class="check"><input type="checkbox" data-top="sound" ' + (s.sound ? 'checked' : '') + '> Sound and spoken voice</label>' +
      voiceHTML() +
      '<label class="check"><input type="checkbox" data-top="captions" ' + (s.captions ? 'checked' : '') + '> Captions and transcripts for voice notes and calls</label>' +
      '<p class="small faint">Notifications: this app sends none. In-app notices never show message text.</p>' +
      '<hr><h2>Live AI</h2><p class="small muted">Optional. Without it, everything above runs offline with labelled local samples: scripted After Dark replies, Ewig Dein episodes 1–3, five starter books, a local pitch pool, Surprise Me and the full Lab.</p>' +
      '<p class="small muted">With it, a small server you deploy (instructions in <code>mein-chaos/server/README.md</code>) holds the API key and calls the model for open conversation, episodes 4–25, new pitches, new chapters and richer German feedback. Each turn is checked for continuity and canon before it is shown. Your key never reaches this page.</p>' +
      '<label class="field"><span>Server address</span><input type="url" id="ai-endpoint" placeholder="https://mein-chaos.your-name.workers.dev" value="' + U.esc(ai.endpoint) + '"></label>' +
      '<div class="row"><button class="btn" data-act="ai-test">Test connection</button>' + (ai.enabled ? '<button class="btn ghost" data-act="ai-off">Turn Live AI off</button>' : '<button class="btn primary" data-act="ai-on">Turn Live AI on…</button>') + '</div>' +
      '<p class="small" id="ai-status">' + (ai.enabled ? 'On since ' + U.date(ai.consentedAt) + '.' : 'Off. Nothing leaves this device.') + '</p>' +
      '<hr><h2>Your data</h2><p class="small muted">Everything is stored in this browser only (no account, no analytics). Microphone audio is never recorded or stored. Each mode has its own identifier; only the reference image, these preferences and saved German progress are shared between modes.</p>' +
      Object.keys(Store.SCOPES).map((k) => '<div class="listbtn"><span class="t"><b>' + Store.SCOPES[k] + '</b></span><button class="btn sm ghost" data-act="data-inspect" data-k="' + k + '">Inspect</button><button class="btn sm ghost" data-act="data-export" data-k="' + k + '">Export</button><button class="btn sm ghost" data-act="data-delete" data-k="' + k + '">Delete</button></div>').join('') +
      '<div class="row" style="margin-top:12px"><button class="btn" data-act="data-export-all">Export everything</button><button class="btn" data-act="data-import">Import…</button><button class="btn ghost" data-act="data-wipe">Delete everything</button></div>' +
      '<p class="tiny faint" style="margin-top:20px">Mein Chaos · Ewig Dein. Fiction. All characters are adults and entirely fictional.</p></div></div>';
    bind(root);
  };
  function voiceHTML() {
    const vs = S().settings.voice; const list = MC.V.germanVoices(); const cur = MC.V.germanVoice();
    if (!MC.V.canSpeak()) return '<p class="small faint">Spoken voice isn’t available in this browser.</p>';
    const ST = MC.V.STYLES;
    const tip = /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'On iPhone or Mac: Settings → Accessibility → Spoken Content (iPhone) or Read & Speak (Mac) → Voices → German, and download a male voice marked Enhanced or Premium. Then choose it here.'
      : /Edg\//.test(navigator.userAgent) ? 'In Edge, the male voices marked “Online (Natural)”, such as Conrad or Killian, sound the most human.'
      : /Android/.test(navigator.userAgent) ? 'On Android: Settings → Text-to-speech → install German voice data, then pick a male voice there.'
      : 'The most human-sounding male German voices are Edge’s “Online (Natural)” ones (Conrad, Killian) and Apple’s Enhanced or Premium voices.';
    return '<h3 style="margin-top:16px">Axel’s voice</h3><p class="small muted">Tap ▶ Hear on any of his texts to hear it like a voice note. This uses a German voice built into your device, made lower, slower and phrased with pauses. It is not a recorded actor’s voice; how warm it sounds depends on the voices your device has.</p>' +
      '<div class="row wrap" role="group" aria-label="Voice style">' + Object.keys(ST).map((k) => '<button class="btn sm' + (vs.style === k ? ' primary' : '') + '" data-act="voice-style" data-k="' + k + '" aria-pressed="' + (vs.style === k) + '">' + U.esc(ST[k].label) + '</button>').join('') + '</div>' +
      '<p class="tiny faint">' + U.esc(ST[vs.style] ? ST[vs.style].hint : 'your own settings') + '</p>' +
      (list.length ? '<label class="field"><span>Voice</span><select data-voice="name">' + list.map((v) => '<option value="' + U.esc(v.name) + '"' + (cur && v.name === cur.name ? ' selected' : '') + '>' + U.esc(v.name) + (MC.V.isMale(v) ? ' · male' : '') + '</option>').join('') + '</select></label>' +
          (cur && !MC.V.isMale(cur) ? '<p class="tiny faint">This device has no voice we recognise as male, so it is pitched down instead. ' + U.esc(tip) + '</p>' : '<p class="tiny faint">' + U.esc(tip) + '</p>')
        : '<p class="tiny faint">No German voice is installed, so it may sound English. ' + U.esc(tip) + '</p>') +
      '<label class="field"><span>Depth: ' + (vs.depth <= 0.45 ? 'deepest' : vs.depth <= 0.55 ? 'very deep' : vs.depth <= 0.75 ? 'deep' : vs.depth < 0.95 ? 'slightly deep' : 'natural') + '</span><input type="range" min="0.3" max="1" step="0.05" value="' + vs.depth + '" data-voice-num="depth" aria-label="Voice depth"></label>' +
      '<label class="field"><span>Pace: ' + (vs.pace <= 0.8 ? 'slow and low' : vs.pace < 0.97 ? 'unhurried' : 'normal') + '</span><input type="range" min="0.6" max="1.1" step="0.05" value="' + vs.pace + '" data-voice-num="pace" aria-label="Voice pace"></label>' +
      '<label class="check"><input type="checkbox" data-voice-phrasing ' + (vs.phrasing !== false ? 'checked' : '') + '> Pause between phrases, like he’s taking his time</label>' +
      '<p class="tiny faint">Very low depth can sound robotic on some voices. If it does, go one step up.</p>' +
      '<div class="row"><button class="btn sm" data-act="voice-test">▶ Hear a sample</button></div>';
  }
  function bind(root) {
    root.querySelectorAll('[data-voice]').forEach((r) => r.addEventListener('change', () => { S().settings.voice.name = r.value; Store.save(); MC.V.say('Ich hab dein Kleid gefunden.', { rate: 1 }); }));
    root.querySelectorAll('[data-voice-num]').forEach((r) => r.addEventListener('change', () => { const vo = S().settings.voice; vo[r.dataset.voiceNum] = +r.value; const st = MC.V.STYLES[vo.style]; if (!st || st.depth !== vo.depth || st.pace !== vo.pace) vo.style = 'custom'; Store.save(); MC.App.render(); }));
    const ph = root.querySelector('[data-voice-phrasing]'); if (ph) ph.addEventListener('change', () => { S().settings.voice.phrasing = ph.checked; Store.save(); });
    const s = S().settings; const mode = s.applyGlobal ? null : V.mode;
    root.querySelectorAll('[data-slider]').forEach((r) => r.addEventListener('change', () => { const cur = Store.settingsFor(mode); const sl = U.clone(cur.sliders); sl[r.dataset.slider] = +r.value; Store.setModeSetting(mode, 'sliders', sl); Store.setModeSetting(mode, 'preset', 'Custom'); MC.App.render(); }));
    root.querySelectorAll('[data-set]').forEach((r) => r.addEventListener('change', () => { Store.setModeSetting(mode, r.dataset.set, r.value); MC.App.render(); }));
    root.querySelectorAll('[data-set-num]').forEach((r) => r.addEventListener('change', () => { Store.setModeSetting(mode, r.dataset.setNum, +r.value); MC.App.render(); }));
    root.querySelectorAll('[data-top]').forEach((r) => r.addEventListener('change', () => { s[r.dataset.top] = r.checked; Store.save(); MC.App.applyPrefs(); MC.App.render(); }));
    root.querySelectorAll('[data-top-num]').forEach((r) => r.addEventListener('change', () => { s[r.dataset.topNum] = +r.value; Store.save(); MC.App.applyPrefs(); MC.App.render(); }));
    root.querySelectorAll('[data-crop]').forEach((r) => r.addEventListener('change', () => { s.portraitCrop[r.dataset.crop] = r.dataset.crop === 'mode' ? r.value : +r.value; Store.save(); MC.App.render(); }));
    const gl = root.querySelector('[data-global]'); if (gl) gl.addEventListener('change', () => { s.applyGlobal = gl.checked; if (!gl.checked) Object.keys(s.modes).forEach((m) => { if (!s.modes[m]) s.modes[m] = U.clone(s.global); }); Store.save(); MC.App.render(); });
    const ep = root.querySelector('#ai-endpoint'); if (ep) ep.addEventListener('change', () => { s.ai.endpoint = ep.value.trim(); if (!s.ai.endpoint) s.ai.enabled = false; Store.save(); });
  }
  V.act = function (act, el) {
    const s = S().settings; const mode = s.applyGlobal ? null : V.mode;
    switch (act) {
      case 'voice-style': { const st = MC.V.STYLES[el.dataset.k]; Object.assign(s.voice, { style: el.dataset.k, depth: st.depth, pace: st.pace, phrasing: st.phrasing }); Store.save(); MC.App.render(); MC.V.say('Soll ich es dir bringen, oder brauchst du noch eine bessere Ausrede, um mich zu sehen?', { rate: 1 }); return true; }
      case 'voice-test': if (!MC.V.say('Soll ich es dir bringen, oder brauchst du noch eine bessere Ausrede, um mich zu sehen?', { rate: 1 })) UI.toast('Speech isn’t available here.'); return true;
      case 'set-mode': V.mode = el.dataset.m; MC.App.render(); return true;
      case 'preset': { const n = el.dataset.p; if (n !== 'Custom') Store.setModeSetting(mode, 'sliders', U.clone(Store.PRESETS[n])); Store.setModeSetting(mode, 'preset', n); MC.App.render(); return true; }
      case 'del-portrait': Store.setPortrait(null); MC.App.render(); return true;
      case 'ai-test': { const out = document.getElementById('ai-status'); const url = document.getElementById('ai-endpoint').value.trim(); if (!url) { out.textContent = 'Enter the server address first.'; return true; } s.ai.endpoint = url; Store.save(); out.textContent = 'Testing…'; fetch(url.replace(/\/+$/, '') + '/health').then((r) => r.json()).then((j) => { out.textContent = j.ok ? (j.configured ? 'Server reachable and has a key (model ' + j.model + ').' : 'Server reachable, but it has no API key set yet.') : 'Unexpected answer.'; }).catch((e) => { out.textContent = 'Could not reach it: ' + e.message; }); return true; }
      case 'ai-on': {
        const url = document.getElementById('ai-endpoint').value.trim(); if (!url) { UI.toast('Enter your server address first'); return true; }
        s.ai.endpoint = url;
        UI.confirm('Before Live AI turns on', MC.AI.DISCLOSURE.map((l) => '<p class="small">' + U.esc(l) + '</p>').join(''), 'I understand, turn it on').then((ok) => { if (!ok) return; s.ai.enabled = true; s.ai.consentedAt = U.now(); Store.save(); MC.App.render(); UI.toast('Live AI on'); });
        return true;
      }
      case 'ai-off': s.ai.enabled = false; s.ai.consentedAt = null; Store.save(); MC.App.render(); return true;
      case 'data-inspect': UI.modal('<h2>' + U.esc(Store.SCOPES[el.dataset.k]) + '</h2><pre class="inspect">' + U.esc(Store.inspect(el.dataset.k)) + '</pre><div class="row" style="margin-top:10px"><span class="spacer"></span><button class="btn" data-close>Close</button></div>', { label: 'Inspect stored data' }); return true;
      case 'data-export': U.download('mein-chaos-' + el.dataset.k + '.json', Store.exportJSON([el.dataset.k])); return true;
      case 'data-export-all': U.download('mein-chaos-backup.json', Store.exportJSON()); return true;
      case 'data-import': { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json'; inp.onchange = () => { const f = inp.files[0]; if (!f) return; U.readFile(f).then((t) => { try { const done = Store.importJSON(t); UI.toast('Imported: ' + done.join(', ')); MC.App.applyPrefs(); MC.App.render(); } catch (e) { UI.toast(e.message); } }); }; inp.click(); return true; }
      case 'data-delete': UI.confirm('Delete ' + Store.SCOPES[el.dataset.k].toLowerCase() + '?', 'Only this part is deleted. Everything else stays.', 'Delete').then((ok) => { if (!ok) return; Store.deleteScope(el.dataset.k); MC.App.applyPrefs(); MC.App.render(); UI.toast('Deleted'); }); return true;
      case 'data-wipe': UI.confirm('Delete everything?', 'All threads, saves, books, Lab progress, settings and the reference image on this device.', 'Delete everything').then((ok) => { if (!ok) return; Store.deleteAll(); MC.App.applyPrefs(); MC.App.render(); }); return true;
    }
    return false;
  };
})(typeof window !== 'undefined' ? window : globalThis);
