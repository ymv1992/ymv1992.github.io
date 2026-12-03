/* The Sculpt Project — shared utilities (dates, ids, formatting, math, DOM helpers). */
(function (SP) {
  'use strict';
  const U = {};

  /* ---------- IDs ---------- */
  U.uid = function (prefix) {
    const rand = Math.random().toString(36).slice(2, 8);
    return (prefix || 'id') + '_' + Date.now().toString(36) + rand;
  };

  /* ---------- Dates (local calendar dates as YYYY-MM-DD) ---------- */
  U.pad = (n) => String(n).padStart(2, '0');
  U.toISO = function (d) {
    return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate());
  };
  U.today = function () { return U.toISO(new Date()); };
  U.parse = function (iso) {
    if (!iso || typeof iso !== 'string') return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3]);
  };
  U.addDays = function (iso, n) {
    const d = U.parse(iso); d.setDate(d.getDate() + n); return U.toISO(d);
  };
  U.diffDays = function (a, b) { // b - a in days
    const da = U.parse(a), db = U.parse(b);
    return Math.round((db - da) / 86400000);
  };
  U.dow = function (iso) { return U.parse(iso).getDay(); }; // 0 Sun..6 Sat
  U.weekStart = function (iso) { // Monday
    const d = U.parse(iso || U.today());
    const day = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - day);
    return U.toISO(d);
  };
  U.monthKey = (iso) => iso.slice(0, 7);
  U.DOW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  U.DOW_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  U.MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  U.fmtDate = function (iso, opts) {
    const d = U.parse(iso); if (!d) return '—';
    return d.toLocaleDateString(undefined, opts || { month: 'short', day: 'numeric', year: 'numeric' });
  };
  U.fmtShort = (iso) => U.fmtDate(iso, { month: 'short', day: 'numeric' });
  U.fmtLong = (iso) => U.fmtDate(iso, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  U.range = function (startIso, endIso) { // inclusive list of dates
    const out = []; let d = startIso; let guard = 0;
    while (d <= endIso && guard++ < 4000) { out.push(d); d = U.addDays(d, 1); }
    return out;
  };
  U.season = function (iso) {
    const m = U.parse(iso).getMonth();
    if (m <= 1 || m === 11) return 'winter';
    if (m <= 4) return 'spring';
    if (m <= 7) return 'summer';
    return 'fall';
  };

  /* ---------- Numbers ---------- */
  U.num = function (v) { // parse user input -> number or null (never NaN)
    if (v === null || v === undefined) return null;
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    const s = String(v).trim().replace(',', '.');
    if (s === '') return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  };
  U.round = (n, d) => { if (n === null || n === undefined || !Number.isFinite(n)) return null; const p = Math.pow(10, d || 0); return Math.round(n * p) / p; };
  U.fmt = function (n, d, fallback) {
    if (n === null || n === undefined || !Number.isFinite(n)) return fallback === undefined ? '—' : fallback;
    return Number(U.round(n, d || 0)).toLocaleString(undefined, { maximumFractionDigits: d || 0, minimumFractionDigits: 0 });
  };
  U.signed = function (n, d) { if (n === null || !Number.isFinite(n)) return '—'; const s = U.fmt(Math.abs(n), d); return (n > 0 ? '+' : n < 0 ? '−' : '±') + s; };
  U.money = function (n) { if (n === null || n === undefined || !Number.isFinite(n)) return '—'; return '$' + n.toFixed(2); };
  U.clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  U.sum = (arr) => arr.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
  U.mean = function (arr) { const v = arr.filter((x) => x !== null && x !== undefined && Number.isFinite(x)); return v.length ? U.sum(v) / v.length : null; };
  U.median = function (arr) {
    const v = arr.filter(Number.isFinite).sort((a, b) => a - b); if (!v.length) return null;
    const m = Math.floor(v.length / 2); return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  };
  /** Least squares slope of y over x (x numeric). Returns null with <2 points. */
  U.slope = function (pts) {
    const p = pts.filter((q) => Number.isFinite(q.x) && Number.isFinite(q.y));
    if (p.length < 2) return null;
    const mx = U.mean(p.map((q) => q.x)), my = U.mean(p.map((q) => q.y));
    let num = 0, den = 0;
    p.forEach((q) => { num += (q.x - mx) * (q.y - my); den += (q.x - mx) * (q.x - mx); });
    return den === 0 ? null : num / den;
  };

  /** Parse quantities like "1 1/2", "½", "1.5", "2-3" (takes first) -> number|null */
  const UNI_FRAC = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅕': 0.2, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875, '⅙': 1 / 6 };
  U.parseQty = function (s) {
    if (s === null || s === undefined) return null;
    let str = String(s).trim();
    Object.keys(UNI_FRAC).forEach((k) => { str = str.replace(new RegExp('(\\d)?\\s*' + k), (m, d) => (d ? d + ' ' : '') + UNI_FRAC[k]); });
    str = str.replace(/(\d+(?:\.\d+)?)\s*[-–]\s*\d+(?:\.\d+)?/, '$1');
    const mixed = /^(\d+)\s+(\d+)\/(\d+)/.exec(str);
    if (mixed) return +mixed[1] + (+mixed[2] / +mixed[3]);
    const frac = /^(\d+)\/(\d+)/.exec(str);
    if (frac) return +frac[1] / +frac[2];
    const dec = /^(\d+(?:\.\d+)?)(?:\s+(0?\.\d+))?/.exec(str);
    if (dec) return +dec[1] + (dec[2] ? +dec[2] : 0);
    return null;
  };

  /* ---------- Strings / HTML ---------- */
  U.esc = function (s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  };
  U.attr = U.esc;
  U.slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  U.cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
  U.norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  U.tokens = (s) => U.norm(s).split(' ').filter((t) => t.length > 1);
  U.plural = (n, w, p) => n + ' ' + (n === 1 ? w : (p || w + 's'));
  U.safeUrl = function (u) {
    if (!u) return '';
    try { const url = new URL(u); return (url.protocol === 'http:' || url.protocol === 'https:') ? url.href : ''; } catch (e) { return ''; }
  };

  /* ---------- Objects ---------- */
  U.clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
  U.byId = (arr, id) => (arr || []).find((x) => x.id === id) || null;
  U.groupBy = function (arr, fn) { const m = {}; arr.forEach((x) => { const k = fn(x); (m[k] = m[k] || []).push(x); }); return m; };

  /* ---------- Seeded RNG (mulberry32) ---------- */
  U.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  /** Weighted pick from [{item, w}] */
  U.weightedPick = function (list, rand) {
    const tot = U.sum(list.map((x) => Math.max(0, x.w)));
    if (tot <= 0) return list.length ? list[0].item : null;
    let r = rand() * tot;
    for (const x of list) { r -= Math.max(0, x.w); if (r <= 0) return x.item; }
    return list[list.length - 1].item;
  };

  /* ---------- Misc ---------- */
  U.debounce = function (fn, ms) { let t; return function () { const a = arguments; clearTimeout(t); t = setTimeout(() => fn.apply(null, a), ms); }; };
  U.download = function (filename, text, mime) {
    const blob = new Blob([text], { type: mime || 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  U.readFile = function (file, as) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result); r.onerror = () => rej(r.error);
      if (as === 'dataURL') r.readAsDataURL(file); else r.readAsText(file);
    });
  };
  /** Resize an image file to a JPEG Blob with max dimension */
  U.resizeImage = function (file, maxDim, quality) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('Image conversion failed'))), 'image/jpeg', quality || 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This file could not be read as an image.')); };
      img.src = url;
    });
  };
  U.blobToDataURL = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
  U.dataURLToBlob = function (dataUrl) {
    const m = /^data:([^;]+);base64,(.*)$/.exec(dataUrl || '');
    if (!m) return null;
    const bin = atob(m[2]); const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: m[1] });
  };

  SP.U = U;
})(window.SP = window.SP || {});
