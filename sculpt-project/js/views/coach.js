/* The Sculpt Project — Coach & Reports: rule-based insights with evidence, approvals, weekly & monthly reports. */
(function (SP) {
  'use strict';
  const U = SP.U, UI = SP.UI, N = SP.N, C = SP.C;
  const S = () => SP.Store.state;
  const V = { title: 'Coach & Reports', actions: {} };
  const A = V.actions;
  let lastAnalysis = null;

  V.render = function (main, params) {
    const tab = ['insights', 'weekly', 'monthly'].indexOf(params[0]) >= 0 ? params[0] : 'insights';
    main.innerHTML = '<header class="page-head"><div><p class="eyebrow">Coach</p><h1>Coach &amp; Reports</h1><p class="muted">Rule-based and transparent — every insight shows its data, its limits and how confident it is. No AI, nothing invented.</p></div></header>' +
      '<nav class="tabs">' + [['insights', 'Insights'], ['weekly', 'Weekly report'], ['monthly', 'Monthly report']].map((t) => '<a class="tab' + (t[0] === tab ? ' active' : '') + '" href="#/coach/' + t[0] + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + t[1] + '</a>').join('') + '</nav><div id="c-body"></div>';
    const body = main.querySelector('#c-body');
    if (tab === 'insights') renderInsights(body);
    else renderReport(body, tab, params[1]);
  };

  function card(i) {
    const sevLabel = { concern: 'Safety check', attention: 'Needs attention', positive: 'Positive', info: 'Info' }[i.severity] || i.severity;
    return '<article class="insight sev-' + i.severity + '"><header><span class="badge b-' + i.severity + '">' + sevLabel + '</span><h3>' + U.esc(i.title) + '</h3>' + (i.confidence ? '<span class="badge muted">' + U.esc(i.confidence) + ' confidence</span>' : '') + '</header>' +
      '<dl class="ins-dl"><dt>What was observed</dt><dd>' + U.esc(i.observed) + '</dd>' +
      (i.data && i.data.length ? '<dt>Supporting data</dt><dd><ul>' + i.data.map((d) => '<li>' + U.esc(d) + '</li>').join('') + '</ul></dd>' : '') +
      (i.amount ? '<dt>Amount of data</dt><dd>' + U.esc(i.amount) + '</dd>' : '') +
      (i.limitations ? '<dt>Limitations</dt><dd>' + U.esc(i.limitations) + '</dd>' : '') +
      (i.action ? '<dt>Suggested action</dt><dd>' + U.esc(i.action) + '</dd>' : '') +
      (i.reassess ? '<dt>Reassess</dt><dd>' + U.esc(i.reassess.length === 10 && U.parse(i.reassess) ? U.fmtDate(i.reassess, { weekday: 'short', month: 'short', day: 'numeric' }) : i.reassess) + '</dd>' : '') + '</dl>' +
      '<div class="btn-row">' + (i.proposal ? '<button class="btn small primary" data-action="c-apply" data-id="' + i.id + '">Approve: ' + U.esc(i.proposal.label) + '</button>' : '') + (i.kind !== 'flag' ? '<button class="btn small ghost" data-action="c-dismiss" data-id="' + i.id + '">Dismiss for 14 days</button>' : '') + '</div></article>';
  }
  function renderInsights(body) {
    const a = lastAnalysis = C.analyze();
    const st = a.stats; const applied = (S().coach.applied || []).slice(-5).reverse();
    body.innerHTML = (a.flags.length ? '<section class="card"><h2 class="h-sm">Safety checks</h2><p class="small muted">These are not diagnoses. They highlight patterns worth attention; when in doubt, talk to a qualified healthcare professional.</p>' + a.flags.map(card).join('') + '</section>' : '') +
      '<section class="card"><h2 class="h-sm">Progress interpretation</h2>' + a.insights.filter((i) => i.kind === 'interpretation').map(card).join('') + '</section>' +
      '<section class="card"><h2 class="h-sm">Nutrition recommendations</h2><p class="small muted">Recommendations need at least 14 days with 10+ sufficiently logged days. Target changes are never applied automatically — you approve them, and they start as a new target version from today (history is kept).</p>' + (a.insights.filter((i) => i.kind === 'recommendation').map(card).join('') || '<p class="muted">None right now.</p>') + '</section>' +
      (a.insights.some((i) => i.kind === 'context') ? '<section class="card">' + a.insights.filter((i) => i.kind === 'context').map(card).join('') + '</section>' : '') +
      '<section class="card"><h2 class="h-sm">Data behind the coach</h2><table class="tbl small"><tbody>' +
      '<tr><td>Intake, last 14 days</td><td>' + (st.intake14.logged ? U.fmt(st.intake14.kcal) + ' kcal · ' + U.fmt(st.intake14.p) + ' g protein avg over ' + st.intake14.logged + ' logged days' : 'not enough logged days') + '</td></tr>' +
      '<tr><td>Intake, last 28 days</td><td>' + (st.intake28.logged ? U.fmt(st.intake28.kcal) + ' kcal avg over ' + st.intake28.logged + ' days' : '—') + '</td></tr>' +
      '<tr><td>Weight trend (28 d)</td><td>' + (st.wt28.pctPerWeek !== null ? U.signed(st.wt28.pctPerWeek, 2) + '% per week (' + U.fmt(st.wt28.from, 1) + ' → ' + U.fmt(st.wt28.to, 1) + ' lb, 7-day averages)' : 'needs weigh-ins in both windows') + '</td></tr>' +
      '<tr><td>Waist (6 weeks)</td><td>' + (st.waist.change !== null ? U.signed(st.waist.change, 2) + ' in over ' + st.waist.span + ' days' : 'needs 2 measurements ≥14 days apart') + '</td></tr>' +
      '<tr><td>Glutes (8 weeks)</td><td>' + (st.glute.change !== null ? U.signed(st.glute.change, 2) + ' in' : '—') + '</td></tr>' +
      '<tr><td>Lower-body strength</td><td>' + (st.lower.pct !== null ? U.signed(st.lower.pct, 1) + '% median change in best e1RM (' + st.lower.n + ' lifts)' : 'needs sessions in both windows') + '</td></tr>' +
      '<tr><td>Estimated BMR</td><td>' + (st.bmr ? U.fmt(st.bmr) + ' kcal (Mifflin-St Jeor)' : '—') + '</td></tr></tbody></table>' +
      (applied.length ? '<h3 class="slot-h">Approved changes</h3><ul class="simple-list">' + applied.map((x) => '<li>' + U.fmtShort(x.date) + ' — ' + U.esc(x.label) + '</li>').join('') + '</ul>' : '') + '</section>';
  }
  A['c-apply'] = async function (el) {
    const i = (lastAnalysis || C.analyze()).insights.find((x) => x.id === el.dataset.id); if (!i || !i.proposal) return;
    if (!(await UI.confirm('Approve this change?', U.esc(i.proposal.label) + '. A new target version starts today; earlier days keep their original targets. You can edit or revert targets in Settings.', 'Approve'))) return;
    SP.App.commit('Targets updated', () => { C.applyProposal(i); }, { undo: true });
  };
  A['c-dismiss'] = (el) => SP.App.commit('Insight dismissed', (s) => { s.coach.dismissed[el.dataset.id] = U.today(); }, { undo: true });

  /* ---------- reports ---------- */
  function renderReport(body, kind, param) {
    let start, end, label, prev, next;
    if (kind === 'weekly') {
      const ws = param && U.parse(param) ? U.weekStart(param) : U.addDays(U.weekStart(U.today()), U.diffDays(U.weekStart(U.today()), U.today()) < 6 ? -7 : 0);
      start = ws; end = U.addDays(ws, 6); label = 'Week of ' + U.fmtDate(ws, { month: 'long', day: 'numeric', year: 'numeric' });
      prev = '#/coach/weekly/' + U.addDays(ws, -7); next = '#/coach/weekly/' + U.addDays(ws, 7);
    } else {
      const m = param && /^\d{4}-\d{2}$/.test(param) ? param : U.today().slice(0, 7);
      const y = +m.slice(0, 4), mo = +m.slice(5, 7);
      start = m + '-01'; end = U.addDays(U.toISO(new Date(y, mo, 1)), -1); label = U.MONTHS[mo - 1] + ' ' + y;
      prev = '#/coach/monthly/' + U.toISO(new Date(y, mo - 2, 1)).slice(0, 7); next = '#/coach/monthly/' + U.toISO(new Date(y, mo, 1)).slice(0, 7);
    }
    if (end > U.today()) end = U.today() < start ? start : U.today();
    const r = C.report(start, end, label);
    const list = (arr) => (arr.length ? '<ul>' + arr.map((x) => '<li>' + U.esc(x) + '</li>').join('') + '</ul>' : '<p class="muted">Nothing to report.</p>');
    const bt = r.byType;
    body.innerHTML = '<div class="date-nav no-print"><a class="icon-btn" href="' + prev + '" aria-label="Previous">‹</a><b>' + U.esc(label) + '</b><a class="icon-btn" href="' + next + '" aria-label="Next">›</a><button class="btn small ghost" data-action="print">' + UI.icon('print') + ' Print / save as PDF</button></div>' +
      '<article class="card report print-area"><header><p class="eyebrow">The Sculpt Project · ' + (kind === 'weekly' ? 'Weekly' : 'Monthly') + ' report</p><h2>' + U.esc(label) + '</h2><p class="small muted">' + U.fmtDate(start) + ' – ' + U.fmtDate(end) + ' · ' + r.logged + ' of ' + r.days + ' days sufficiently logged</p></header>' +
      '<div class="stats"><div class="stat"><b>' + (r.avgKcal !== null ? U.fmt(r.avgKcal) : '—') + '</b><span>avg kcal (logged days)</span></div><div class="stat"><b>' + (r.avgP !== null ? U.fmt(r.avgP) + ' g' : '—') + '</b><span>avg protein</span></div><div class="stat"><b>' + r.workouts + '/' + r.scheduled + '</b><span>strength sessions</span></div><div class="stat"><b>' + U.fmt(r.cardio.miles, 1) + ' mi</b><span>cardio (' + r.cardio.sessions + ')</span></div><div class="stat"><b>' + (r.weight.from !== null && r.weight.to !== null ? U.signed(r.weight.to - r.weight.from, 1) + ' lb' : '—') + '</b><span>7-day avg weight change</span></div><div class="stat"><b>' + (r.cardio.avgSteps !== null ? U.fmt(r.cardio.avgSteps) : '—') + '</b><span>avg steps</span></div></div>' +
      '<table class="tbl small"><thead><tr><th>Day type</th><th>Logged days</th><th>Calories vs target</th><th>Protein vs target</th><th>Carbs vs target</th></tr></thead><tbody>' + ['lower', 'upper', 'recovery'].map((k) => '<tr><td>' + SP.D.DAY_SHORT[k] + '</td><td>' + bt[k].n + '</td><td>' + (bt[k].n ? U.fmt(bt[k].kcalPct) + '%' : '—') + '</td><td>' + (bt[k].n ? U.fmt(bt[k].pPct) + '%' : '—') + '</td><td>' + (bt[k].n ? U.fmt(bt[k].cPct) + '%' : '—') + '</td></tr>').join('') + '</tbody></table>' +
      '<div class="grid-2col"><section><h3 class="h-sm ok-text">What worked</h3>' + list(r.sections.worked) + '</section><section><h3 class="h-sm warn-text">What needs attention</h3>' + list(r.sections.attention) + '</section></div>' +
      '<div class="grid-2col"><section><h3 class="h-sm">What to continue</h3>' + list(r.sections.cont) + '</section><section><h3 class="h-sm">Recommended adjustments</h3>' + list(r.sections.adjust) + '</section></div>' +
      '<section><h3 class="h-sm">Your priorities for next ' + (kind === 'weekly' ? 'week' : 'month') + '</h3>' + list(r.sections.priorities) + '</section>' +
      (kind === 'monthly' ? monthlyExtras(r, start, end) : '') +
      '<p class="small muted">Generated ' + U.fmtDate(U.today()) + ' from data stored on this device. Interpretations describe possibilities, not verified body-composition changes.</p></article>';
  }
  function monthlyExtras(r, start, end) {
    const rated = SP.Store.recipes.filter((x) => x.ratedAt && x.ratedAt >= start && x.ratedAt <= end + 'T23:59');
    const fav = rated.filter((x) => x.rating >= 4);
    return '<section><h3 class="h-sm">Body measurements</h3><p class="small">Waist: ' + (r.waist && r.waist.change !== null ? U.signed(r.waist.change, 2) + ' in' : 'not enough measurements') + ' · Glutes: ' + (r.glute && r.glute.change !== null ? U.signed(r.glute.change, 2) + ' in' : 'not enough measurements') + '</p>' +
      '<h3 class="h-sm">Strength</h3>' + (r.prs.length ? '<ul class="small">' + r.prs.slice(0, 10).map((p) => '<li>' + U.esc(p.name) + ' — ' + p.type + ' ' + U.fmt(p.value, 1) + ' lb (' + U.fmtShort(p.date) + ')</li>').join('') + '</ul>' : '<p class="small muted">No new records this month.</p>') +
      '<h3 class="h-sm">Meals</h3><p class="small">' + rated.length + ' recipes rated this month' + (fav.length ? '; new favorites: ' + fav.slice(0, 6).map((x) => U.esc(x.name)).join(', ') : '') + '. See the <a href="#/recipes/insights">meal satisfaction report</a> for detail.</p>' +
      '<h3 class="h-sm">Groceries &amp; prep</h3><p class="small">Spent ' + U.money(r.spent) + ' (receipts you logged)' + (r.prepPct !== null && r.prepPct !== undefined ? ' · prep checklists ' + U.fmt(r.prepPct) + '% complete' : '') + '.</p></section>';
  }
  A.print = () => window.print();

  SP.Views.coach = V;
})(window.SP = window.SP || {});
