/* The Sculpt Project — Physique Progress: measurements, trend charts with ranges, private progress photos (IndexedDB). */
(function (SP) {
  'use strict';
  const U = SP.U, UI = SP.UI, N = SP.N;
  const S = () => SP.Store.state;
  const V = { title: 'Physique Progress', actions: {} };
  const A = V.actions;
  const FIELDS = [['weight', 'Weight', 'lb'], ['waistNavel', 'Waist at navel', 'in'], ['waistNatural', 'Natural waist', 'in'], ['glutes', 'Hips / glutes (widest)', 'in'], ['thighL', 'Left thigh', 'in'], ['thighR', 'Right thigh', 'in'], ['bust', 'Chest / bust', 'in'], ['bodyFat', 'Body fat % (from a device, optional)', '%']];
  const RANGES = [['30', '30 days'], ['90', '90 days'], ['182', '6 months'], ['365', '1 year'], ['all', 'All']];
  const ui = () => (SP.App.ui.progress = SP.App.ui.progress || { range: '90', metric: 'waist' });
  const photoUrls = [];

  V.render = function (main, params) {
    const tab = ['measure', 'charts', 'photos'].indexOf(params[0]) >= 0 ? params[0] : 'measure';
    photoUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    main.innerHTML = '<header class="page-head"><div><p class="eyebrow">Body</p><h1>Physique Progress</h1></div></header><nav class="tabs">' + [['measure', 'Measurements'], ['charts', 'Charts'], ['photos', 'Photos']].map((t) => '<a class="tab' + (t[0] === tab ? ' active' : '') + '" href="#/progress/' + t[0] + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + t[1] + '</a>').join('') + '</nav><div id="p-body"></div>';
    ({ measure: renderMeasure, charts: renderCharts, photos: renderPhotos })[tab](main.querySelector('#p-body'));
  };
  const sorted = () => S().measurements.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
  const whr = (m) => { const w = U.num(m.waistNatural) || U.num(m.waistNavel); const h = U.num(m.glutes); return w && h ? w / h : null; };
  function nearest(list, key, date, dir) { // latest value on/before date (dir<0) or earliest on/after (dir>0)
    const xs = list.filter((m) => U.num(m[key]) !== null && (dir < 0 ? m.date <= date : m.date >= date));
    return xs.length ? (dir < 0 ? xs[xs.length - 1] : xs[0]) : null;
  }

  function renderMeasure(body) {
    const list = sorted(); const today = U.today();
    const w7 = N.avgWeight(today, 7), w30 = N.avgWeight(today, 30), w7p = N.avgWeight(U.addDays(today, -7), 7);
    const rows = FIELDS.concat([['whr', 'Waist-to-hip ratio', '']]).map((f) => {
      const val = (m) => (f[0] === 'whr' ? whr(m) : U.num(m[f[0]]));
      const have = list.filter((m) => val(m) !== null); if (!have.length) return null;
      const last = have[have.length - 1], base = have[0];
      const monthAgo = have.filter((m) => m.date <= U.addDays(last.date, -28)).pop();
      const dp = f[0] === 'whr' ? 3 : f[0] === 'weight' ? 1 : 2;
      const ch = (a) => (a && a !== last ? '<span class="' + (val(last) - val(a) < 0 ? 'down' : 'up') + '">' + U.signed(val(last) - val(a), dp) + '</span>' : '<span class="muted">—</span>');
      return '<tr><td>' + f[1] + '</td><td><b>' + U.fmt(val(last), dp) + '</b> ' + f[2] + ' <small class="muted">' + U.fmtShort(last.date) + '</small></td><td>' + ch(monthAgo) + '</td><td>' + ch(base) + ' <small class="muted">since ' + U.fmtShort(base.date) + '</small></td></tr>';
    }).filter(Boolean);
    body.innerHTML = '<div class="grid-2col"><section class="card"><h2 class="h-sm">Add measurements</h2><form data-submit="m-save"><div class="grid2">' + UI.field('Date', 'date', today, { type: 'date' }) + FIELDS.map((f) => UI.field(f[1] + ' (' + f[2] + ')', f[0], '', { type: 'number', min: 0, step: 0.01 })).join('') + '</div>' + UI.field('Notes', 'notes', '', { placeholder: 'time of day, cycle day, how you measured…' }) + '<button class="btn primary">Save</button></form>' +
      '<p class="small muted">Measure in the morning before eating, same tape, relaxed. Leave any field blank — only what you enter is saved. Body-fat % is only stored if you enter it from a device or test; the app never estimates it.</p></section>' +
      '<section class="card"><h2 class="h-sm">Summary</h2><div class="stats"><div class="stat"><b>' + (w7.avg !== null ? U.fmt(w7.avg, 1) : '—') + '</b><span>7-day avg weight (' + w7.n + ')</span></div><div class="stat"><b>' + (w7.avg !== null && w7p.avg !== null ? U.signed(w7.avg - w7p.avg, 1) : '—') + '</b><span>vs previous 7 days</span></div><div class="stat"><b>' + (w30.avg !== null ? U.fmt(w30.avg, 1) : '—') + '</b><span>30-day avg (' + w30.n + ')</span></div></div>' +
      (rows.length ? '<table class="tbl small"><thead><tr><th>Measure</th><th>Latest</th><th>vs ~1 month</th><th>vs baseline</th></tr></thead><tbody>' + rows.join('') + '</tbody></table><p class="small muted">Waist-to-hip ratio = natural waist (or navel waist) ÷ hips/glutes. Daily weight swings of 1–3 lb are normal (water, sodium, cycle); trends use averages.</p>' : '<p class="muted">No measurements yet.</p>') + '</section></div>' +
      '<section class="card"><h2 class="h-sm">All entries</h2>' + (list.length ? '<div class="table-wrap"><table class="tbl small"><thead><tr><th>Date</th>' + FIELDS.map((f) => '<th>' + f[1].split(' (')[0] + '</th>').join('') + '<th>Notes</th><th></th></tr></thead><tbody>' + list.slice().reverse().map((m) => '<tr><td>' + U.fmtShort(m.date) + '</td>' + FIELDS.map((f) => '<td>' + (U.num(m[f[0]]) !== null ? U.fmt(m[f[0]], 2) : '') + '</td>').join('') + '<td>' + U.esc(m.notes || '') + '</td><td class="nowrap"><button class="icon-btn small" data-action="m-edit" data-id="' + m.id + '" aria-label="Edit entry">' + UI.icon('edit') + '</button><button class="icon-btn small" data-action="m-del" data-id="' + m.id + '" aria-label="Delete entry">' + UI.icon('trash') + '</button></td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">Nothing logged yet.</p>') + '</section>';
  }
  function readM(fd) {
    const m = { date: fd.date, notes: (fd.notes || '').trim() }; let any = false;
    for (const f of FIELDS) { const raw = (fd[f[0]] || '').trim(); if (!raw) continue; const v = U.num(raw); if (v === null || v <= 0 || (f[0] === 'bodyFat' && v >= 70) || (f[0] === 'weight' && v > 1000)) throw new Error(f[1] + ' looks invalid.'); m[f[0]] = v; any = true; }
    if (!U.parse(m.date)) throw new Error('Choose a valid date.');
    if (!any) throw new Error('Enter at least one measurement.');
    return m;
  }
  A['m-save'] = function (form) {
    let m; try { m = readM(UI.formData(form)); } catch (e) { return UI.toast(e.message, { type: 'warn' }); }
    const same = S().measurements.find((x) => x.date === m.date);
    SP.App.commit('Measurements saved', (s) => { if (same) { const t = s.measurements.find((x) => x.id === same.id); FIELDS.forEach((f) => { if (m[f[0]] !== undefined) t[f[0]] = m[f[0]]; }); if (m.notes) t.notes = m.notes; } else s.measurements.push(Object.assign({ id: U.uid('m') }, m)); }, { undo: true, toast: same ? 'Merged into the existing entry for ' + U.fmtShort(m.date) : 'Measurements saved' });
  };
  A['m-edit'] = function (el) {
    const m = S().measurements.find((x) => x.id === el.dataset.id);
    UI.modal({ title: 'Edit ' + U.fmtDate(m.date), body: '<form id="me-form" data-submit="m-update" data-id="' + m.id + '"><div class="grid2">' + UI.field('Date', 'date', m.date, { type: 'date' }) + FIELDS.map((f) => UI.field(f[1] + ' (' + f[2] + ')', f[0], m[f[0]], { type: 'number', min: 0, step: 0.01 })).join('') + '</div>' + UI.field('Notes', 'notes', m.notes) + '</form>', footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" form="me-form">Save</button>' });
  };
  A['m-update'] = function (form) {
    let m; try { m = readM(UI.formData(form)); } catch (e) { return UI.toast(e.message, { type: 'warn' }); }
    UI.closeModal(); SP.App.commit('Entry updated', (s) => { const i = s.measurements.findIndex((x) => x.id === form.dataset.id); s.measurements[i] = Object.assign({ id: form.dataset.id }, m); }, { undo: true });
  };
  A['m-del'] = async (el) => { if (await UI.confirm('Delete this entry?', 'All measurements recorded on this date will be removed.', 'Delete', true)) SP.App.commit('Entry deleted', (s) => { s.measurements = s.measurements.filter((x) => x.id !== el.dataset.id); }, { undo: true }); };

  /* ---------- charts ---------- */
  function renderCharts(body) {
    const f = ui(); const list = sorted();
    const end = U.today(); const start = f.range === 'all' ? (list[0] ? list[0].date : U.addDays(end, -30)) : U.addDays(end, -(+f.range - 1));
    const inR = list.filter((m) => m.date >= start && m.date <= end);
    const pts = (key) => inR.filter((m) => U.num(m[key]) !== null).map((m) => ({ x: m.date, y: U.num(m[key]) }));
    const avg7 = U.range(start, end).map((d) => { const a = N.avgWeight(d, 7); return { x: d, y: a.n ? a.avg : null }; });
    const lowerStr = [];
    if (SP.T) { const byDate = {}; S().exercises.filter((e) => ['glutes', 'hamstrings', 'quads'].indexOf(e.group) >= 0 && e.e1rm).forEach((e) => SP.T.history(e.id).forEach((h) => { if (h.e1rm && h.date >= start) (byDate[h.date] = byDate[h.date] || []).push(h.e1rm); })); Object.keys(byDate).sort().forEach((d) => lowerStr.push({ x: d, y: U.sum(byDate[d]) })); }
    const metrics = { waist: 'Weight & waist', glutes: 'Glutes & strength', thighs: 'Thighs', whr: 'Waist-to-hip ratio', bodyfat: 'Body fat %' };
    body.innerHTML = '<section class="card"><div class="chip-row" role="group" aria-label="Range">' + RANGES.map((r) => '<button class="chip' + (f.range === r[0] ? ' on' : '') + '" aria-pressed="' + (f.range === r[0]) + '" data-action="p-range" data-v="' + r[0] + '">' + r[1] + '</button>').join('') + '</div>' +
      '<div class="chip-row" role="group" aria-label="Chart">' + Object.keys(metrics).map((k) => '<button class="chip' + (f.metric === k ? ' on' : '') + '" aria-pressed="' + (f.metric === k) + '" data-action="p-metric" data-v="' + k + '">' + metrics[k] + '</button>').join('') + '</div><div id="p-chart"></div>' +
      '<p class="small muted">Gaps mean no measurement on those dates — nothing is interpolated or invented. ' + (f.metric === 'glutes' ? 'Strength line = sum of best estimated 1RMs of lower-body lifts logged that day (only comparable when the same lifts are logged).' : '') + '</p></section>';
    const c = body.querySelector('#p-chart'); const L = SP.Charts.line;
    const common = { start: start, end: end, height: 280 };
    if (f.metric === 'waist') L(c, Object.assign({ series: [{ name: 'Weight', points: pts('weight'), color: '#B5838D', axis: 'left', unit: 'lb', markers: true }, { name: '7-day avg weight', points: avg7, color: '#EC407A', axis: 'left', unit: 'lb', markers: false }, { name: 'Waist (navel)', points: pts('waistNavel'), color: '#8E7CC3', axis: 'right', unit: 'in', decimals: 2 }, { name: 'Natural waist', points: pts('waistNatural'), color: '#6B9080', axis: 'right', unit: 'in', decimals: 2, dashed: true }], leftLabel: 'lb', rightLabel: 'in' }, common));
    if (f.metric === 'glutes') L(c, Object.assign({ series: [{ name: 'Glutes', points: pts('glutes'), color: '#EC407A', axis: 'left', unit: 'in', decimals: 2 }, { name: 'Lower-body strength', points: lowerStr, color: '#8E7CC3', axis: 'right', unit: 'lb', decimals: 0, dashed: true }], leftLabel: 'in', rightLabel: 'lb (sum e1RM)' }, common));
    if (f.metric === 'thighs') L(c, Object.assign({ series: [{ name: 'Left thigh', points: pts('thighL'), color: '#EC407A', unit: 'in', decimals: 2 }, { name: 'Right thigh', points: pts('thighR'), color: '#8E7CC3', unit: 'in', decimals: 2 }], leftLabel: 'in' }, common));
    if (f.metric === 'whr') L(c, Object.assign({ series: [{ name: 'Waist-to-hip ratio', points: inR.filter((m) => whr(m) !== null).map((m) => ({ x: m.date, y: whr(m) })), color: '#EC407A', decimals: 3 }], leftLabel: 'ratio' }, common));
    if (f.metric === 'bodyfat') L(c, Object.assign({ series: [{ name: 'Body fat % (device)', points: pts('bodyFat'), color: '#EC407A', unit: '%' }], leftLabel: '%', empty: 'No body-fat readings entered. The app never estimates body fat.' }, common));
  }
  A['p-range'] = (el) => { ui().range = el.dataset.v; SP.App.render(); };
  A['p-metric'] = (el) => { ui().metric = el.dataset.v; SP.App.render(); };

  /* ---------- photos ---------- */
  async function renderPhotos(body) {
    if (!SP.Store.idbOk) { body.innerHTML = UI.empty('Photos unavailable', 'This browser mode doesn’t allow IndexedDB storage (e.g. some private-browsing modes), so photos can’t be saved.'); return; }
    body.innerHTML = '<section class="card"><p class="small"><b>Private:</b> photos stay in this browser’s storage on this device. They are not included in the regular backup (to keep it small) — use “Export photo backup” to save them separately. The app does not analyse photos or estimate body fat from them.</p>' +
      '<form data-submit="ph-add" class="grid4"><label class="field"><span>Photo</span><input type="file" name="file" accept="image/*" required></label>' + UI.field('Date', 'date', U.today(), { type: 'date' }) + UI.field('Pose', 'pose', 'front', { type: 'select', options: [['front', 'Front'], ['side', 'Side'], ['back', 'Back'], ['glute', 'Glute / rear 45°'], ['other', 'Other']] }) + '<div class="btn-row end"><button class="btn primary">' + UI.icon('camera') + ' Save photo</button></div></form>' +
      '<div class="btn-row"><button class="btn small ghost" data-action="ph-export">' + UI.icon('download') + ' Export photo backup</button><label class="btn small ghost file-btn">' + UI.icon('upload') + ' Import photo backup<input type="file" accept=".json,application/json" data-change="ph-import" class="sr-only"></label></div></section><div id="ph-cmp"></div><div id="ph-grid"><p class="muted">Loading…</p></div>';
    const photos = (await SP.Store.photos()).sort((a, b) => (a.date < b.date ? 1 : -1));
    const grid = body.querySelector('#ph-grid'); if (!grid) return;
    if (!photos.length) { grid.innerHTML = UI.empty('No photos yet', 'Take photos in the same spot, lighting and pose every 2–4 weeks for fair comparisons.'); return; }
    const url = (p) => { const u = URL.createObjectURL(p.blob); photoUrls.push(u); return u; };
    const sel = SP.App.ui.phSel || [];
    grid.innerHTML = '<p class="small muted">Select two photos to compare side by side.</p><div class="ph-grid">' + photos.map((p) => '<figure class="ph' + (sel.indexOf(p.id) >= 0 ? ' sel' : '') + '"><button class="ph-btn" data-action="ph-sel" data-id="' + p.id + '" aria-pressed="' + (sel.indexOf(p.id) >= 0) + '" aria-label="Select photo from ' + U.attr(U.fmtDate(p.date)) + ' (' + p.pose + ')"><img src="' + url(p) + '" alt="Progress photo, ' + U.attr(p.pose) + ', ' + U.attr(U.fmtDate(p.date)) + '" loading="lazy"></button><figcaption>' + U.fmtShort(p.date) + ' · ' + U.esc(p.pose) + ' <button class="icon-btn small" data-action="ph-del" data-id="' + p.id + '" aria-label="Delete photo">' + UI.icon('trash') + '</button></figcaption></figure>').join('') + '</div>';
    if (sel.length === 2) {
      const a = photos.find((p) => p.id === sel[0]), b = photos.find((p) => p.id === sel[1]);
      if (a && b) { const [x, y] = a.date < b.date ? [a, b] : [b, a]; body.querySelector('#ph-cmp').innerHTML = '<section class="card"><div class="card-head"><h2>Compare</h2><button class="btn small ghost" data-action="ph-clear">Close</button></div><div class="ph-compare">' + [x, y].map((p) => '<figure><img src="' + url(p) + '" alt="' + U.attr(p.pose + ' photo ' + U.fmtDate(p.date)) + '"><figcaption>' + U.fmtDate(p.date) + ' · ' + U.esc(p.pose) + '</figcaption></figure>').join('') + '</div><p class="small muted">' + U.diffDays(x.date, y.date) + ' days apart. Lighting, pump, time of day and posture all change how photos look.</p></section>'; }
    }
  }
  A['ph-add'] = async function (form) {
    const file = form.file.files[0]; const fd = UI.formData(form);
    if (!file || !/^image\//.test(file.type)) return UI.toast('Choose an image file.', { type: 'warn' });
    if (!U.parse(fd.date)) return UI.toast('Choose a date.', { type: 'warn' });
    try { const blob = await U.resizeImage(file, 1400, 0.85); await SP.Store.putPhoto({ id: U.uid('ph'), date: fd.date, pose: fd.pose, blob: blob, createdAt: new Date().toISOString() }); }
    catch (e) { return UI.toast('Could not save the photo: ' + e.message, { type: 'warn' }); }
    SP.App.render(); UI.toast('Photo saved privately on this device');
  };
  A['ph-sel'] = (el) => { const s = SP.App.ui.phSel = SP.App.ui.phSel || []; const i = s.indexOf(el.dataset.id); if (i >= 0) s.splice(i, 1); else { s.push(el.dataset.id); if (s.length > 2) s.shift(); } SP.App.render(); };
  A['ph-clear'] = () => { SP.App.ui.phSel = []; SP.App.render(); };
  A['ph-del'] = async (el) => { if (await UI.confirm('Delete this photo?', 'It will be permanently removed from this device. This cannot be undone.', 'Delete', true)) { await SP.Store.deletePhoto(el.dataset.id); SP.App.ui.phSel = (SP.App.ui.phSel || []).filter((x) => x !== el.dataset.id); SP.App.render(); } };
  A['ph-export'] = async function () {
    const photos = await SP.Store.photos(); if (!photos.length) return UI.toast('No photos to export.', { type: 'warn' });
    const out = []; for (const p of photos) out.push({ id: p.id, date: p.date, pose: p.pose, createdAt: p.createdAt, dataUrl: await U.blobToDataURL(p.blob) });
    U.download('sculpt-photos-' + U.today() + '.json', JSON.stringify({ app: 'the-sculpt-project', kind: 'photo-backup', schemaVersion: 1, exportedAt: new Date().toISOString(), photos: out }), 'application/json');
    UI.toast('Photo backup downloaded — store it somewhere private.');
  };
  A['ph-import'] = async function (el) {
    const file = el.files[0]; el.value = ''; if (!file) return;
    let obj; try { obj = JSON.parse(await U.readFile(file)); } catch (e) { return UI.toast('Not a valid JSON file.', { type: 'warn' }); }
    if (!obj || obj.app !== 'the-sculpt-project' || obj.kind !== 'photo-backup' || !Array.isArray(obj.photos)) return UI.toast('This is not a Sculpt photo backup.', { type: 'warn' });
    const valid = obj.photos.filter((p) => p && p.id && U.parse(p.date) && typeof p.dataUrl === 'string' && /^data:image\//.test(p.dataUrl));
    if (!(await UI.confirm('Import ' + valid.length + ' photo(s)?', 'Photos with the same ID are replaced; others are added.' + (valid.length < obj.photos.length ? ' ' + (obj.photos.length - valid.length) + ' invalid entries will be skipped.' : ''), 'Import'))) return;
    for (const p of valid) await SP.Store.putPhoto({ id: p.id, date: p.date, pose: p.pose || 'other', createdAt: p.createdAt, blob: U.dataURLToBlob(p.dataUrl) });
    SP.App.render(); UI.toast('Imported ' + valid.length + ' photo(s).');
  };

  SP.Views.progress = V;
})(window.SP = window.SP || {});
