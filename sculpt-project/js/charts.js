/* The Sculpt Project — lightweight SVG charts (no external library).
   Line charts with dual labeled axes, gaps for missing data, hover tooltips; bars; macro rings; sparklines. */
(function (SP) {
  'use strict';
  const U = SP.U;
  const Ch = {};
  const NS = 'http://www.w3.org/2000/svg';
  Ch.PALETTE = ['#EC407A', '#8E7CC3', '#B5838D', '#6B9080', '#D4A373', '#5E8BB5'];

  function niceRange(min, max) {
    if (min === max) { min -= 1; max += 1; }
    const span = max - min, pad = span * 0.12;
    min -= pad; max += pad;
    const step = Math.pow(10, Math.floor(Math.log10((max - min) / 4)));
    const err = (max - min) / 4 / step;
    const mult = err >= 5 ? 10 : err >= 2 ? 5 : err >= 1 ? 2 : 1;
    const s = step * mult;
    return { min: Math.floor(min / s) * s, max: Math.ceil(max / s) * s, step: s };
  }
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach((k) => { const v = attrs[k]; if ((k === 'fill' || k === 'stroke') && typeof v === 'string' && v.indexOf('var(') === 0) e.style.setProperty(k, v); else e.setAttribute(k, v); });
    if (parent) parent.appendChild(e);
    return e;
  }

  /** opts: {series:[{name,color,axis,points:[{x:'YYYY-MM-DD',y:number|null}], dashed, unit}], leftLabel, rightLabel, start, end, height, empty} */
  Ch.line = function (container, opts) {
    container.innerHTML = '';
    const series = (opts.series || []).filter((s) => s.points.some((p) => Number.isFinite(p.y)));
    if (!series.length) { container.innerHTML = '<div class="empty-chart">' + U.esc(opts.empty || 'No data in this range yet.') + '</div>'; return; }
    const W = Math.max(container.clientWidth || 600, 280), H = opts.height || 240;
    const hasRight = series.some((s) => s.axis === 'right');
    const m = { l: 52, r: hasRight ? 52 : 16, t: 14, b: 34 };
    const allDates = series.flatMap((s) => s.points.filter((p) => Number.isFinite(p.y)).map((p) => p.x)).sort();
    const x0 = opts.start || allDates[0], x1 = opts.end || allDates[allDates.length - 1];
    const span = Math.max(1, U.diffDays(x0, x1));
    const xs = (d) => m.l + (U.diffDays(x0, d) / span) * (W - m.l - m.r);
    const rng = (axis) => { const v = series.filter((s) => (s.axis || 'left') === axis).flatMap((s) => s.points.filter((p) => Number.isFinite(p.y) && p.x >= x0 && p.x <= x1).map((p) => p.y)); return v.length ? niceRange(Math.min.apply(null, v), Math.max.apply(null, v)) : null; };
    const L = rng('left'), Rr = rng('right');
    const ys = (y, axis) => { const r = axis === 'right' ? Rr : L; return m.t + (1 - (y - r.min) / (r.max - r.min)) * (H - m.t - m.b); };
    const svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: H, role: 'img', 'aria-label': opts.aria || series.map((s) => s.name).join(', ') + ' chart', class: 'chart' }, container);
    // grid + left axis
    if (L) for (let v = L.min; v <= L.max + 1e-9; v += L.step) {
      const y = ys(v, 'left');
      el('line', { x1: m.l, x2: W - m.r, y1: y, y2: y, class: 'grid' }, svg);
      el('text', { x: m.l - 6, y: y + 4, class: 'tick', 'text-anchor': 'end' }, svg).textContent = U.fmt(v, L.step < 1 ? 1 : 0);
    }
    if (Rr) for (let v = Rr.min; v <= Rr.max + 1e-9; v += Rr.step) {
      el('text', { x: W - m.r + 6, y: ys(v, 'right') + 4, class: 'tick' }, svg).textContent = U.fmt(v, Rr.step < 1 ? 1 : 0);
    }
    if (opts.leftLabel && L) el('text', { x: 12, y: H / 2, class: 'axis-label', transform: 'rotate(-90 12 ' + H / 2 + ')', 'text-anchor': 'middle' }, svg).textContent = opts.leftLabel;
    if (opts.rightLabel && Rr) el('text', { x: W - 8, y: H / 2, class: 'axis-label', transform: 'rotate(90 ' + (W - 8) + ' ' + H / 2 + ')', 'text-anchor': 'middle' }, svg).textContent = opts.rightLabel;
    // x ticks
    const nT = Math.min(6, span + 1);
    for (let i = 0; i < nT; i++) {
      const d = U.addDays(x0, Math.round((span * i) / Math.max(1, nT - 1)));
      el('text', { x: xs(d), y: H - 10, class: 'tick', 'text-anchor': 'middle' }, svg).textContent = U.fmtShort(d);
    }
    // target bands / reference lines
    (opts.refs || []).forEach((r) => { if (!L) return; const y = ys(r.y, r.axis || 'left'); el('line', { x1: m.l, x2: W - m.r, y1: y, y2: y, class: 'ref' }, svg); el('text', { x: W - m.r - 4, y: y - 4, class: 'tick', 'text-anchor': 'end' }, svg).textContent = r.label; });
    // series
    series.forEach((s, si) => {
      const color = s.color || Ch.PALETTE[si % Ch.PALETTE.length], axis = s.axis || 'left';
      const pts = s.points.filter((p) => p.x >= x0 && p.x <= x1).sort((a, b) => (a.x < b.x ? -1 : 1));
      let d = '', pen = false;
      pts.forEach((p) => {
        if (!Number.isFinite(p.y)) { pen = false; return; } // gap for missing data
        d += (pen ? 'L' : 'M') + xs(p.x).toFixed(1) + ' ' + ys(p.y, axis).toFixed(1) + ' '; pen = true;
      });
      if (d) el('path', { d: d, fill: 'none', stroke: color, 'stroke-width': 2.2, class: 'series draw' + (s.dashed ? ' dashed' : ''), 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
      if (s.markers !== false) pts.forEach((p) => { if (Number.isFinite(p.y)) el('circle', { cx: xs(p.x), cy: ys(p.y, axis), r: pts.length > 60 ? 1.6 : 3, fill: color, class: 'dot' }, svg); });
    });
    // legend
    const lg = document.createElement('div'); lg.className = 'legend';
    lg.innerHTML = series.map((s, si) => '<span><i style="background:' + (s.color || Ch.PALETTE[si % Ch.PALETTE.length]) + '"></i>' + U.esc(s.name) + (hasRight ? ' <small>(' + ((s.axis || 'left') === 'right' ? 'right axis' : 'left axis') + ')</small>' : '') + '</span>').join('');
    container.appendChild(lg);
    // tooltip
    const tip = document.createElement('div'); tip.className = 'chart-tip'; tip.hidden = true; container.appendChild(tip);
    container.style.position = 'relative';
    const ov = el('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: 'transparent' }, svg);
    const guide = el('line', { y1: m.t, y2: H - m.b, class: 'guide', visibility: 'hidden' }, svg);
    const move = (evt) => {
      const rect = svg.getBoundingClientRect();
      const px = ((evt.clientX - rect.left) / rect.width) * W;
      const day = U.addDays(x0, Math.round(((px - m.l) / (W - m.l - m.r)) * span));
      let best = null, bd = Infinity;
      series.forEach((s) => s.points.forEach((p) => { if (Number.isFinite(p.y)) { const dd = Math.abs(U.diffDays(p.x, day)); if (dd < bd) { bd = dd; best = p.x; } } }));
      if (!best) return;
      const rows = series.map((s, si) => { const p = s.points.find((q) => q.x === best && Number.isFinite(q.y)); return p ? '<div><i style="background:' + (s.color || Ch.PALETTE[si % Ch.PALETTE.length]) + '"></i>' + U.esc(s.name) + ': <b>' + U.fmt(p.y, s.decimals === undefined ? 1 : s.decimals) + (s.unit ? ' ' + U.esc(s.unit) : '') + '</b></div>' : ''; }).join('');
      tip.innerHTML = '<strong>' + U.fmtDate(best) + '</strong>' + rows; tip.hidden = false;
      const gx = xs(best); guide.setAttribute('x1', gx); guide.setAttribute('x2', gx); guide.setAttribute('visibility', 'visible');
      const left = (gx / W) * rect.width; tip.style.left = Math.min(rect.width - 180, Math.max(0, left + 10)) + 'px'; tip.style.top = '8px';
    };
    ov.addEventListener('pointermove', move);
    ov.addEventListener('pointerleave', () => { tip.hidden = true; guide.setAttribute('visibility', 'hidden'); });
  };

  /** Vertical bars with optional target tick. bars: [{label, value, target, color}] */
  Ch.bars = function (container, opts) {
    container.innerHTML = '';
    const bars = opts.bars || [];
    if (!bars.some((b) => Number.isFinite(b.value))) { container.innerHTML = '<div class="empty-chart">' + U.esc(opts.empty || 'No data yet.') + '</div>'; return; }
    const W = Math.max(container.clientWidth || 600, 280), H = opts.height || 200, m = { l: 46, r: 10, t: 12, b: 30 };
    const maxV = Math.max.apply(null, bars.map((b) => Math.max(b.value || 0, b.target || 0))) * 1.1 || 1;
    const r = niceRange(0, maxV); r.min = 0;
    const svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: H, role: 'img', 'aria-label': opts.aria || 'bar chart', class: 'chart' }, container);
    const ys = (v) => m.t + (1 - v / r.max) * (H - m.t - m.b);
    for (let v = 0; v <= r.max + 1e-9; v += r.step) { el('line', { x1: m.l, x2: W - m.r, y1: ys(v), y2: ys(v), class: 'grid' }, svg); el('text', { x: m.l - 6, y: ys(v) + 4, class: 'tick', 'text-anchor': 'end' }, svg).textContent = U.fmt(v); }
    if (opts.yLabel) el('text', { x: 12, y: H / 2, class: 'axis-label', transform: 'rotate(-90 12 ' + H / 2 + ')', 'text-anchor': 'middle' }, svg).textContent = opts.yLabel;
    const bw = (W - m.l - m.r) / bars.length;
    bars.forEach((b, i) => {
      const x = m.l + i * bw + bw * 0.18, w = bw * 0.64;
      if (Number.isFinite(b.value)) { const rect = el('rect', { x: x, y: ys(b.value), width: w, height: Math.max(0, ys(0) - ys(b.value)), rx: 5, fill: b.color || '#F48FB1', class: 'bar grow' }, svg); el('title', {}, rect).textContent = b.label + ': ' + U.fmt(b.value) + (b.target ? ' / target ' + U.fmt(b.target) : ''); }
      else el('text', { x: x + w / 2, y: ys(0) - 6, class: 'tick', 'text-anchor': 'middle' }, svg).textContent = '—';
      if (Number.isFinite(b.target)) el('line', { x1: x - 3, x2: x + w + 3, y1: ys(b.target), y2: ys(b.target), class: 'target-tick' }, svg);
      el('text', { x: x + w / 2, y: H - 10, class: 'tick', 'text-anchor': 'middle' }, svg).textContent = b.label;
    });
  };

  /** Circular progress ring (SVG markup string). */
  Ch.ring = function (value, target, label, unit, color) {
    const pct = target ? value / target : 0;
    const r = 38, c = 2 * Math.PI * r, shown = Math.min(1, Math.max(0, pct));
    const over = pct > 1.1;
    const remaining = target - value;
    return '<figure class="ring' + (over ? ' over' : '') + '"><svg viewBox="0 0 100 100" role="img" aria-label="' + U.esc(label + ': ' + U.fmt(value) + ' of ' + U.fmt(target) + ' ' + unit) + '">' +
      '<circle cx="50" cy="50" r="' + r + '" class="ring-bg"/>' +
      '<circle cx="50" cy="50" r="' + r + '" class="ring-fg" style="' + (shown <= 0 ? 'opacity:0;' : '') + 'stroke:' + (color || 'var(--accent)') + ';stroke-dasharray:' + (c * shown).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 50 50)"/>' +
      '<text x="50" y="47" class="ring-val">' + U.fmt(value) + '</text><text x="50" y="62" class="ring-sub">of ' + U.fmt(target) + unit + '</text></svg>' +
      '<figcaption><b>' + U.esc(label) + '</b><span>' + (remaining >= 0 ? U.fmt(remaining) + unit + ' left' : U.fmt(-remaining) + unit + ' over') + '</span></figcaption></figure>';
  };
  Ch.bar = function (value, target, label, unit) {
    const pct = target ? Math.min(100, (value / target) * 100) : 0;
    return '<div class="hbar"><div class="hbar-top"><span>' + U.esc(label) + '</span><span>' + U.fmt(value) + ' / ' + U.fmt(target) + (unit || '') + '</span></div><div class="hbar-track" role="progressbar" aria-valuemin="0" aria-valuemax="' + U.fmt(target) + '" aria-valuenow="' + U.fmt(value) + '" aria-label="' + U.esc(label) + '"><i style="width:' + pct.toFixed(1) + '%"></i></div></div>';
  };
  Ch.spark = function (values, color) {
    const v = values.filter(Number.isFinite); if (v.length < 2) return '<span class="muted small">—</span>';
    const min = Math.min.apply(null, v), max = Math.max.apply(null, v), W = 90, H = 26;
    let d = '', pen = false;
    values.forEach((y, i) => { if (!Number.isFinite(y)) { pen = false; return; } const x = (i / (values.length - 1)) * W, yy = H - 3 - ((y - min) / ((max - min) || 1)) * (H - 6); d += (pen ? 'L' : 'M') + x.toFixed(1) + ' ' + yy.toFixed(1) + ' '; pen = true; });
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true"><path d="' + d + '" fill="none" stroke="' + (color || '#EC407A') + '" stroke-width="1.8"/></svg>';
  };

  SP.Charts = Ch;
})(window.SP = window.SP || {});
