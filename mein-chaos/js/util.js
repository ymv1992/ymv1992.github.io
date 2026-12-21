/* Mein Chaos — small helpers shared by every module. */
(function (g) {
  'use strict';
  const MC = g.MC = g.MC || {};
  const U = MC.U = {};
  let seq = 0;
  U.uid = (p) => (p || 'id') + '_' + Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);
  U.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.clone = (o) => JSON.parse(JSON.stringify(o));
  U.pick = (arr, rnd) => arr[Math.floor((rnd || Math.random)() * arr.length)];
  U.shuffle = (arr, rnd) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor((rnd || Math.random)() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  U.clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  U.now = () => Date.now();
  U.DAY = 86400000;
  U.norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  U.words = (s) => U.norm(s).split(' ').filter(Boolean);
  U.has = (s, list) => { const t = ' ' + U.norm(s) + ' '; return list.some((w) => t.indexOf(' ' + U.norm(w) + ' ') >= 0); };
  U.time = (ts) => { const d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  U.date = (ts) => new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  /** Seeded RNG (mulberry32) for reproducible tests. */
  U.rng = (seed) => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  U.download = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  U.readFile = (file, asData) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; asData ? r.readAsDataURL(file) : r.readAsText(file); });
  /** Resize an image file to a JPEG data URL (keeps the full sheet; cropping is done in CSS). */
  U.resizeImage = (file, max) => U.readFile(file, true).then((src) => new Promise((res, rej) => {
    const img = new Image(); img.onload = () => { const s = Math.min(1, (max || 1600) / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res({ data: c.toDataURL('image/jpeg', 0.88), w: c.width, h: c.height }); }; img.onerror = rej; img.src = src; }));
  /** Rough language guess: returns share of tokens that look German (0..1). */
  const DE_MARK = 'ich du sie er es wir ihr und oder aber nicht kein keine ist bin bist sind war hab habe hast hat haben mit mich dich mir dir ja nein bitte danke doch noch schon auch nur mal wann warum wie was wer wo der die das den dem des ein eine einen einem zu zum zur auf aus bei nach von vor für über unter heute morgen jetzt gleich bleib bring komm geh mach sag schick weiß kann kannst will willst muss musst soll möchte gut schön liebe lieb süß zeit nacht abend frühstück kleid ausrede sprachnachricht post'.split(' ');
  const EN_MARK = 'i you he she it we they and or but not no is am are was were have has had with me my your the a an to of in on at for from this that what why how who where yes please thanks just only now tonight tomorrow come bring stay send know can will want must should good love sweet time night dress excuse voice'.split(' ');
  U.germanShare = (s) => { const w = U.words(s); if (!w.length) return 0; let de = 0, en = 0; w.forEach((x) => { if (DE_MARK.indexOf(x) >= 0) de++; if (EN_MARK.indexOf(x) >= 0) en++; }); if (/[äöüß]/i.test(s)) de += 1.5; if (de + en === 0) return 0.5; return de / (de + en); };
  U.isGerman = (s) => U.germanShare(s) >= 0.55;
})(typeof window !== 'undefined' ? window : globalThis);
