/* The Sculpt Project — Home dashboard. */
(function (SP) {
  'use strict';
  const U = SP.U, UI = SP.UI, N = SP.N, D = SP.D, Ch = SP.Charts, Sh = SP.Shared;
  const S = () => SP.Store.state;
  const V = { title: 'Home', actions: {} };

  V.render = function (main) {
    const st = S(), today = U.today();
    const dt = N.dayType(today), tgt = N.targetsFor(today), tot = N.dayTotals(today);
    const day = st.days[today] || {};
    const sch = st.schedule[U.dow(today)];
    const tpl = st.templates.find((t) => t.id === (sch && sch.templateId));
    const doneToday = st.workouts.filter((w) => w.date === today);
    const planDay = SP.Log.planDay(today);
    const card = SP.C.smartCard(today);
    const extras = N.entries(today).filter((e) => !e.planItemId);
    const weekStart = U.weekStart(today);
    // adherence (last 7 days)
    const last7 = U.range(U.addDays(today, -6), today);
    const adh = last7.map((d) => { if (!N.dayComplete(d)) return { d: d, s: 'none' }; const a = N.adherence(d); return { d: d, s: a.within ? 'ok' : 'off', a: a }; });
    // workouts this week
    const wkDays = U.range(weekStart, U.addDays(weekStart, 6));
    const scheduled = wkDays.filter((d) => N.dayType(d) !== 'recovery').length;
    const doneWk = st.workouts.filter((w) => w.date >= weekStart && w.date <= U.addDays(weekStart, 6)).length;
    const four = [0, 1, 2, 3].map((i) => { const ws = U.addDays(weekStart, -7 * i); return st.workouts.filter((w) => w.date >= ws && w.date <= U.addDays(ws, 6)).length; }).reverse();
    // measurements
    const ms = st.measurements.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    const latest = (k) => { for (let i = ms.length - 1; i >= 0; i--) if (Number.isFinite(U.num(ms[i][k]))) return ms[i]; return null; };
    const first = (k) => ms.find((m) => Number.isFinite(U.num(m[k])));
    const mRow = (k, label, unit, d) => { const l = latest(k), f = first(k); return '<div class="stat"><span>' + label + '</span><b>' + (l ? U.fmt(l[k], d) + unit : '—') + '</b><small>' + (l && f && f !== l ? U.signed(l[k] - f[k], d) + unit + ' since ' + U.fmtShort(f.date) : l ? U.fmtShort(l.date) : 'not logged') + '</small></div>'; };
    // next prep block
    const prepDays = (st.profile.prepDays || []).map(Number);
    let nextPrep = null;
    for (let i = 0; i < 8 && !nextPrep; i++) { const d = U.addDays(today, i); if (prepDays.indexOf(U.dow(d)) >= 0) nextPrep = d; }
    const prs = SP.T.allPrEvents(U.addDays(today, -30)).slice(0, 4);
    const hydr = st.settings.hydrationTracking, fib = st.settings.fiberTracking;

    main.innerHTML =
      '<header class="page-head hero"><div><p class="eyebrow">' + U.esc(U.fmtLong(today)) + '</p><h1>' + (st.profile.name ? 'Hello, ' + U.esc(st.profile.name) : 'Your day') + '</h1>' +
      '<p class="muted">Goal phase: <b>' + U.esc(D.GOAL_MODES[st.profile.goalMode]) + '</b>' + (SP.Store.recipes.length ? '' : ' · <a href="#/recipes/import">Import your recipes to get started</a>') + '</p></div>' +
      '<div class="daytype" role="group" aria-label="Today’s training type">' + Object.keys(D.DAY_TYPES).map((k) => '<button class="seg' + (k === dt ? ' active' : '') + '" aria-pressed="' + (k === dt) + '" data-action="set-daytype" data-value="' + k + '">' + D.DAY_SHORT[k] + '</button>').join('') + '</div></header>' +

      '<section class="card coach-card tone-' + card.tone + '" aria-live="polite"><div class="coach-ic">' + UI.icon('spark') + '</div><div><h2 class="h-sm">' + U.esc(card.title) + '</h2><p>' + U.esc(card.text) + '</p>' +
      (card.suggestions && card.suggestions.length ? '<ul class="mini-sugs">' + card.suggestions.map((x) => '<li>' + x.parts.map((p) => p.c.type === 'recipe' ? '<a href="#/recipes/' + p.c.ref.id + '">' + U.esc(p.c.name) + '</a>' : U.esc(p.c.name)).join(' + ') + ' <small>' + Sh.macroLine(x.total) + '</small></li>').join('') + '</ul>' : '') +
      '<a href="#/coach" class="small">Open coach</a></div></section>' +

      '<div class="grid-dash">' +
      '<section class="card span2"><div class="card-head"><h2>Today’s nutrition</h2><span class="muted small">' + D.DAY_TYPES[dt] + ' targets</span></div>' +
      '<div class="rings">' + Ch.ring(tot.kcal, tgt.kcal, 'Calories', '', 'var(--accent)') + Ch.ring(tot.p, tgt.p, 'Protein', 'g', '#EC407A') + Ch.ring(tot.c, tgt.c, 'Carbs', 'g', '#8E7CC3') + Ch.ring(tot.f, tgt.f, 'Fat', 'g', '#B5838D') + '</div>' +
      '<div class="bars">' + (fib ? Ch.bar(tot.fiber || 0, tgt.fiber || 28, 'Fiber', ' g') : '') + (hydr ? Ch.bar(U.num(day.waterOz) || 0, tgt.waterOz || 90, 'Water', ' oz') : '') + Ch.bar(U.num(day.steps) || 0, st.profile.stepsMax || 10000, 'Steps (goal ' + U.fmt(st.profile.stepsMin) + '–' + U.fmt(st.profile.stepsMax) + ')', '') + '</div>' +
      '<div class="quick-row">' + (hydr ? '<button class="btn small ghost" data-action="water" data-oz="8">+8 oz water</button><button class="btn small ghost" data-action="water" data-oz="16">+16 oz</button>' : '') +
      '<form class="inline-form" data-submit="steps"><label class="sr-only" for="steps-in">Steps today</label><input id="steps-in" name="steps" type="number" min="0" inputmode="numeric" placeholder="Steps today" value="' + U.attr(day.steps || '') + '"><button class="btn small ghost">Save steps</button></form>' +
      '<button class="btn small primary" data-action="quick-add" data-date="' + today + '">' + UI.icon('plus') + ' Quick add</button>' + (SP.Store.canUndo() ? '<button class="btn small ghost" data-action="undo">' + UI.icon('undo') + ' Undo</button>' : '') + '</div></section>' +

      '<section class="card"><div class="card-head"><h2>Today’s workout</h2></div>' +
      (dt === 'recovery' ? '<p><b>' + U.esc(sch && sch.dayType === 'recovery' ? sch.label : 'Active recovery') + '</b></p><p class="muted small">Easy run (~' + U.fmt(st.profile.runMiles) + ' mi), walk or mobility. Log it under Training → Cardio.</p><a class="btn small ghost" href="#/training/cardio">Log cardio</a>'
        : (tpl ? '<p><b>' + U.esc(tpl.name) + '</b></p><p class="muted small">' + tpl.items.length + ' exercises · ' + U.sum(tpl.items.map((i) => i.sets)) + ' sets</p>' : '<p class="muted">No template assigned to today.</p>') +
          (doneToday.length ? '<p class="ok-text">' + UI.icon('check') + ' Logged today (' + Math.round((SP.T.sessionStats(doneToday[0]).completion || 0) * 100) + '% complete)</p>' : '') + '<a class="btn small primary" href="#/training/log">' + (doneToday.length ? 'View / edit workout' : 'Start workout') + '</a>') +
      '<hr><h3 class="h-sm">Consistency</h3><p>' + doneWk + ' of ' + scheduled + ' strength sessions this week</p><div class="mini-bars" aria-label="Sessions per week, last 4 weeks">' + four.map((n, i) => '<span style="height:' + Math.min(100, n * 18 + 6) + '%" title="' + n + ' sessions"><i>' + n + '</i></span>').join('') + '</div></section>' +

      '<section class="card span2"><div class="card-head"><h2>Today’s meals</h2><div><a href="#/menu" class="small">Weekly menu</a></div></div>' +
      (planDay ? D.SLOTS.filter((s) => (planDay.slots[s] || []).length).map((s) => '<h3 class="slot-h">' + D.SLOT_LABEL[s] + '</h3><ul class="plan-list">' + planDay.slots[s].map((it) => Sh.planRow(it, today, s)).join('') + '</ul>').join('') || '<p class="muted">Nothing planned for today.</p>'
        : '<p class="muted">No menu for this week yet. <a href="#/menu">Generate a weekly menu</a> or log meals with quick add.</p>') +
      (extras.length ? '<h3 class="slot-h">Also logged</h3><ul class="plan-list">' + extras.map(Sh.logRow).join('') + '</ul>' : '') + '</section>' +

      '<section class="card"><div class="card-head"><h2>Body measurements</h2><a href="#/progress" class="small">Log</a></div><div class="stats">' + mRow('weight', 'Weight', ' lb', 1) + mRow('waistNavel', 'Waist (navel)', '″', 2) + mRow('glutes', 'Glutes', '″', 2) + '</div></section>' +

      '<section class="card"><div class="card-head"><h2>Weekly adherence</h2><a class="small" href="#/nutrition/trends">Trends</a></div><div class="adh-row">' + adh.map((a) => '<div class="adh ' + a.s + '" title="' + U.attr(U.fmtDate(a.d) + ': ' + (a.s === 'none' ? 'not fully logged' : U.fmt(a.a.totals.kcal) + ' kcal, ' + U.fmt(a.a.totals.p) + ' g protein')) + '"><span>' + U.DOW_SHORT[U.dow(a.d)].slice(0, 2) + '</span><i></i></div>').join('') + '</div>' +
      '<p class="small muted">Within ±' + st.settings.tolerancePct + '% of calories with ≥' + (100 - st.settings.tolerancePct) + '% protein: ' + adh.filter((a) => a.s === 'ok').length + ' of ' + adh.filter((a) => a.s !== 'none').length + ' logged days.</p></section>' +

      '<section class="card"><div class="card-head"><h2>Meal prep</h2><a href="#/prep" class="small">Open</a></div>' + (nextPrep ? '<p>Next prep day: <b>' + U.fmtDate(nextPrep, { weekday: 'long', month: 'short', day: 'numeric' }) + '</b></p>' : '<p class="muted">Set your preferred prep days in Settings.</p>') +
      (st.plans[weekStart] ? '<p class="small muted">Block A: ' + st.settings.blocks.A.map((i) => U.DOW_SHORT[U.dow(U.addDays(weekStart, i))]).join(', ') + ' · Block B: ' + st.settings.blocks.B.map((i) => U.DOW_SHORT[U.dow(U.addDays(weekStart, i))]).join(', ') + '</p>' : '<p class="small muted">Generate this week’s menu to build prep blocks.</p>') + '</section>' +

      '<section class="card"><div class="card-head"><h2>Strength highlights</h2><a href="#/training/history" class="small">History</a></div>' + (prs.length ? '<ul class="simple-list">' + prs.map((p) => '<li><b>' + U.esc(p.name) + '</b> — new ' + p.type + ' ' + U.fmt(p.value, 1) + ' lb <small class="muted">' + U.fmtShort(p.date) + '</small></li>').join('') + '</ul>' : '<p class="muted">Personal records from the last 30 days will appear here once you log workouts.</p>') + '</section>' +
      '</div>';
  };

  V.actions['set-daytype'] = function (el) {
    const today = U.today();
    SP.App.commit('Day type: ' + D.DAY_TYPES[el.dataset.value], (s) => {
      s.dayOverrides[today] = Object.assign({}, s.dayOverrides[today], { dayType: el.dataset.value });
      const pd = SP.Log.planDay(today); if (pd) pd.dayType = el.dataset.value;
    }, { undo: true, toast: 'Targets updated for a ' + D.DAY_TYPES[el.dataset.value].toLowerCase() + ' day' });
  };
  V.actions.water = function (el) {
    const today = U.today();
    SP.App.commit('+' + el.dataset.oz + ' oz water', (s) => { const d = s.days[today] = s.days[today] || {}; d.waterOz = (U.num(d.waterOz) || 0) + (+el.dataset.oz); }, { undo: true });
  };
  V.actions.steps = function (form) {
    const v = U.num(form.steps.value);
    if (v === null || v < 0 || v > 150000) return UI.toast('Enter a step count between 0 and 150,000.', { type: 'warn' });
    SP.App.commit('Steps saved', (s) => { const d = s.days[U.today()] = s.days[U.today()] || {}; d.steps = Math.round(v); }, { undo: true });
  };

  SP.Views.home = V;
})(window.SP = window.SP || {});
