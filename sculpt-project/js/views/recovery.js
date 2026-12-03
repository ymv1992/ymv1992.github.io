/* The Sculpt Project — Recovery: daily check-in (1–10 scales), trends, optional cycle tracking. */
(function (SP) {
  'use strict';
  const U = SP.U, UI = SP.UI, C = SP.C;
  const S = () => SP.Store.state;
  const V = { title: 'Recovery', actions: {} };
  const A = V.actions;
  const SCALES = [['energy', 'Energy', 'higher is better'], ['sleepQuality', 'Sleep quality', 'higher is better'], ['recovery', 'Recovery / readiness', 'higher is better'], ['mood', 'Mood', 'higher is better'], ['hunger', 'Hunger', 'higher = hungrier'], ['stress', 'Stress', 'higher = more stressed'], ['soreness', 'Soreness', 'higher = more sore'], ['fatigue', 'Fatigue', 'higher = more tired'], ['digestion', 'Digestion comfort', 'higher is better']];

  V.render = function (main, params) {
    const date = params[0] && U.parse(params[0]) ? params[0] : U.today();
    const r = S().recovery.find((x) => x.date === date) || {};
    const last14 = S().recovery.filter((x) => x.date > U.addDays(U.today(), -14));
    const ci = S().settings.cycleTracking ? C.cycleInfo() : null;
    main.innerHTML = '<header class="page-head"><div><p class="eyebrow">Body</p><h1>Recovery</h1></div><div class="date-nav"><a class="icon-btn" href="#/recovery/' + U.addDays(date, -1) + '" aria-label="Previous day">‹</a><b>' + U.fmtDate(date, { weekday: 'long', month: 'short', day: 'numeric' }) + '</b><a class="icon-btn" href="#/recovery/' + U.addDays(date, 1) + '" aria-label="Next day">›</a></div></header>' +
      '<div class="grid-2col"><section class="card"><h2 class="h-sm">Daily check-in</h2><form data-submit="rc-save" data-date="' + date + '"><div class="grid2">' + SCALES.map((s) => UI.scale(s[1] + ' (' + s[2] + ')', s[0], r[s[0]])).join('') + '</div>' +
      '<div class="grid2">' + UI.field('Sleep (hours)', 'sleepHours', r.sleepHours, { type: 'number', min: 0, max: 16, step: 0.25 }) + UI.field('Notes', 'notes', r.notes) + '</div>' +
      '<div class="chip-row">' + UI.check('Felt dizzy or light-headed', 'dizziness', !!r.dizziness) + '</div>' +
      '<div class="btn-row"><button class="btn primary">Save check-in</button>' + (r.id ? '<button type="button" class="btn ghost danger-ghost" data-action="rc-del" data-id="' + r.id + '">Delete</button>' : '') + '</div></form>' +
      '<p class="small muted">Skip anything you don’t want to rate (–). Trends need at least 4 check-ins in a week.</p></section>' +
      '<section class="card"><h2 class="h-sm">Last 7 days vs previous 3 weeks</h2><table class="tbl small"><thead><tr><th>Measure</th><th>Last 7 d</th><th>Before</th></tr></thead><tbody>' + SCALES.concat([['sleepHours', 'Sleep hours']]).map((s) => { const t = C.recoveryTrend(s[0]); return '<tr><td>' + s[1] + '</td><td>' + (t.recent !== null ? U.fmt(t.recent, 1) + ' <small class="muted">(' + t.nRecent + ')</small>' : '—') + '</td><td>' + (t.base !== null ? U.fmt(t.base, 1) + ' <small class="muted">(' + t.nBase + ')</small>' : '—') + '</td></tr>'; }).join('') + '</tbody></table>' +
      (last14.some((x) => x.dizziness) ? '<p class="warn-text small">Dizziness was logged in the last 14 days. If it continues, consider eating more, hydrating, and checking with a healthcare provider.</p>' : '') + '<div id="rc-chart"></div></section></div>' +
      (S().settings.cycleTracking ? cycleHtml(ci) : '<section class="card"><p class="small muted">Cycle tracking is off. You can turn it on in <a href="#/settings">Settings</a> to see cycle context alongside recovery and weight. It is optional and stays on this device.</p></section>');
    const days = U.range(U.addDays(U.today(), -41), U.today());
    const by = {}; S().recovery.forEach((x) => { by[x.date] = x; });
    const pt = (k) => days.map((d) => ({ x: d, y: by[d] && U.num(by[d][k]) !== null ? U.num(by[d][k]) : null }));
    SP.Charts.line(main.querySelector('#rc-chart'), { series: [{ name: 'Recovery', points: pt('recovery'), color: '#EC407A', decimals: 0 }, { name: 'Sleep quality', points: pt('sleepQuality'), color: '#8E7CC3', decimals: 0 }, { name: 'Fatigue', points: pt('fatigue'), color: '#D4A373', decimals: 0, dashed: true }], leftLabel: '1–10', height: 200, empty: 'Check in for a few days to see trends.' });
  };
  function cycleHtml(ci) {
    const list = S().cycles.slice().sort((a, b) => (a.start < b.start ? 1 : -1));
    return '<section class="card"><h2 class="h-sm">Cycle</h2><div class="stats"><div class="stat"><b>' + (ci.day || '—') + '</b><span>current cycle day</span></div><div class="stat"><b>' + (ci.avg ? U.fmt(ci.avg, 0) : '—') + '</b><span>avg length (' + ci.lengths.length + ' cycles)</span></div></div>' +
      (ci.irregular || ci.missed ? '<p class="warn-text small">' + (ci.missed ? 'Your period is later than usual based on your logged cycles. ' : 'Your logged cycle lengths vary more than typical (21–35 days, or more than 9 days apart). ') + 'Low energy availability can affect cycles; this isn’t a diagnosis — if it persists, talk with a healthcare provider.</p>' : '') +
      '<form data-submit="cy-add" class="inline-form"><label for="cy-d">Period started</label><input id="cy-d" type="date" name="start" value="' + U.today() + '"><button class="btn small">Log start</button></form>' +
      (list.length ? '<ul class="simple-list">' + list.slice(0, 12).map((c) => '<li>' + U.fmtDate(c.start) + ' <button class="icon-btn small" data-action="cy-del" data-id="' + c.id + '" aria-label="Delete">' + UI.icon('x') + '</button></li>').join('') + '</ul>' : '') + '<p class="small muted">Weight often rises 1–4 lb in the days before a period (water). The coach uses cycle day only as context.</p></section>';
  }
  A['rc-save'] = function (form) {
    const fd = UI.formData(form); const date = form.dataset.date;
    const rec = { date: date, sleepHours: U.num(fd.sleepHours), notes: (fd.notes || '').trim(), dizziness: !!fd.dizziness };
    SCALES.forEach((s) => { rec[s[0]] = fd[s[0]] ? +fd[s[0]] : null; });
    if (rec.sleepHours !== null && (rec.sleepHours < 0 || rec.sleepHours > 16)) return UI.toast('Sleep hours must be 0–16.', { type: 'warn' });
    SP.App.commit('Check-in saved', (s) => { const ex = s.recovery.find((x) => x.date === date); if (ex) Object.assign(ex, rec); else s.recovery.push(Object.assign({ id: U.uid('rc') }, rec)); }, { toast: 'Check-in saved' });
  };
  A['rc-del'] = async (el) => { if (await UI.confirm('Delete this check-in?', 'The ratings for this day will be removed.', 'Delete', true)) SP.App.commit('Check-in deleted', (s) => { s.recovery = s.recovery.filter((x) => x.id !== el.dataset.id); }, { undo: true }); };
  A['cy-add'] = function (form) { const d = form.start.value; if (!U.parse(d) || d > U.today()) return UI.toast('Choose a date that isn’t in the future.', { type: 'warn' }); if (S().cycles.some((c) => c.start === d)) return UI.toast('Already logged.', { type: 'warn' }); SP.App.commit('Cycle logged', (s) => { s.cycles.push({ id: U.uid('cy'), start: d }); }); };
  A['cy-del'] = (el) => SP.App.commit('Cycle entry deleted', (s) => { s.cycles = s.cycles.filter((c) => c.id !== el.dataset.id); }, { undo: true });

  SP.Views.recovery = V;
})(window.SP = window.SP || {});
