/* The Sculpt Project — Nutrition & Food Log: daily log, trends & energy, commute/busy-day mode, food database. */
(function (SP) {
  'use strict';
  const U = SP.U, UI = SP.UI, N = SP.N, D = SP.D, Ch = SP.Charts, Sh = SP.Shared, E = SP.E;
  const S = () => SP.Store.state;
  const V = { title: 'Nutrition & Log', actions: {} };
  const A = V.actions;

  V.render = function (main, params) {
    const tab = params[0] || 'log';
    main.innerHTML = '<header class="page-head"><div><p class="eyebrow">Nutrition</p><h1>Nutrition &amp; Food Log</h1></div></header>' +
      '<nav class="tabs" aria-label="Nutrition sections">' + [['log', 'Daily log'], ['trends', 'Trends & energy'], ['commute', 'Commute & busy day'], ['foods', 'Food database']].map((t) => '<a class="tab' + (t[0] === tab ? ' active' : '') + '" href="#/nutrition/' + t[0] + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + t[1] + '</a>').join('') + '</nav><div id="nut-body"></div>';
    const body = main.querySelector('#nut-body');
    ({ log: renderLog, trends: renderTrends, commute: renderCommute, foods: renderFoods })[tab](body, params);
  };

  /* ---------------- daily log ---------------- */
  function renderLog(body, params) {
    const date = U.parse(params[1]) ? params[1] : U.today();
    const st = S(); const tgt = N.targetsFor(date), tot = N.dayTotals(date), dt = N.dayType(date);
    const entries = N.entries(date); const plan = SP.Log.planDay(date); const day = st.days[date] || {};
    const complete = N.dayComplete(date);
    const bySlot = U.groupBy(entries.filter((e) => !e.planItemId), (e) => e.slot);
    body.innerHTML = '<div class="date-nav"><a class="btn small ghost" href="#/nutrition/log/' + U.addDays(date, -1) + '" aria-label="Previous day">‹</a><input type="date" value="' + date + '" data-change="log-date" aria-label="Log date"><a class="btn small ghost" href="#/nutrition/log/' + U.addDays(date, 1) + '" aria-label="Next day">›</a>' + (date !== U.today() ? '<a class="btn small ghost" href="#/nutrition/log">Today</a>' : '') + '</div>' +
      '<div class="grid-2col"><section class="card"><div class="card-head"><h2>' + U.esc(U.fmtLong(date)) + '</h2></div>' +
      '<div class="daytype" role="group" aria-label="Training type">' + Object.keys(D.DAY_TYPES).map((k) => '<button class="seg' + (k === dt ? ' active' : '') + '" aria-pressed="' + (k === dt) + '" data-action="log-daytype" data-date="' + date + '" data-value="' + k + '">' + D.DAY_SHORT[k] + '</button>').join('') + '</div>' +
      '<div class="bars">' + Ch.bar(tot.kcal, tgt.kcal, 'Calories', '') + Ch.bar(tot.p, tgt.p, 'Protein', ' g') + Ch.bar(tot.c, tgt.c, 'Carbohydrates', ' g') + Ch.bar(tot.f, tgt.f, 'Fat', ' g') + (st.settings.fiberTracking ? Ch.bar(tot.fiber || 0, tgt.fiber || 28, 'Fiber', ' g') : '') + '</div>' +
      '<p class="small muted">Targets: ' + U.fmt(tgt.p) + ' P / ' + U.fmt(tgt.c) + ' C / ' + U.fmt(tgt.f) + ' F = ' + U.fmt(tgt.kcal) + ' kcal (4/4/9). Protein ≈ ' + U.fmt(tgt.p / N.weightOn(date), 2) + ' g per lb.</p>' +
      '<form class="grid3" data-submit="day-save" data-date="' + date + '">' + UI.field('Steps', 'steps', day.steps, { type: 'number', min: 0 }) + (st.settings.hydrationTracking ? UI.field('Water (fl oz)', 'waterOz', day.waterOz, { type: 'number', min: 0 }) : '') + '<div class="field"><span>&nbsp;</span><button class="btn small">Save</button></div></form>' +
      '<label class="check"><input type="checkbox" data-change="day-complete" data-date="' + date + '"' + (complete ? ' checked' : '') + '><span>This day is fully logged ' + (day.complete === undefined ? '<small class="muted">(auto: ' + (complete ? 'yes' : 'no') + ')</small>' : '') + '</span></label>' +
      '<p class="small muted">Only fully logged days are used for averages and coach recommendations.</p></section>' +
      '<section class="card"><div class="card-head"><h2>Macro rescue</h2></div>' + Sh.rescueHtml(date) + '</section></div>' +
      '<section class="card"><div class="card-head"><h2>Meals</h2><div class="btn-row"><button class="btn small primary" data-action="quick-add" data-date="' + date + '">' + UI.icon('plus') + ' Quick add</button>' + (SP.Store.canUndo() ? '<button class="btn small ghost" data-action="undo">' + UI.icon('undo') + ' Undo</button>' : '') + '</div></div>' +
      D.SLOTS.map((s) => {
        const planned = plan ? plan.slots[s] || [] : []; const logged = bySlot[s] || [];
        if (!planned.length && !logged.length) return '';
        return '<h3 class="slot-h">' + D.SLOT_LABEL[s] + ' <button class="icon-btn small" data-action="quick-add" data-date="' + date + '" data-slot="' + s + '" aria-label="Add to ' + D.SLOT_LABEL[s] + '">' + UI.icon('plus') + '</button></h3>' +
          (planned.length ? '<ul class="plan-list">' + planned.map((it) => Sh.planRow(it, date, s)).join('') + '</ul>' : '') + (logged.length ? '<ul class="plan-list">' + logged.map(Sh.logRow).join('') + '</ul>' : '');
      }).join('') + (!entries.length && !plan ? UI.empty('Nothing logged', 'Use quick add for foods, restaurant meals, shakes or recipes. Planned meals from your weekly menu also appear here.') : '') +
      '<p class="small muted legend-line"><span class="st-planned-dot"></span> planned (not counted) · <span class="st-consumed-dot"></span> eaten (counted). Planned and eaten meals are kept separate.</p></section>';
  }
  A['log-date'] = (el) => { if (U.parse(el.value)) SP.App.go('nutrition/log/' + el.value); };
  A['log-daytype'] = (el) => SP.App.commit('Day type changed', (s) => { s.dayOverrides[el.dataset.date] = Object.assign({}, s.dayOverrides[el.dataset.date], { dayType: el.dataset.value }); const pd = SP.Log.planDay(el.dataset.date); if (pd) pd.dayType = el.dataset.value; }, { undo: true });
  A['day-save'] = function (form) {
    const st = U.num(form.steps.value), w = form.waterOz ? U.num(form.waterOz.value) : null;
    if ((st !== null && (st < 0 || st > 150000)) || (w !== null && (w < 0 || w > 400))) return UI.toast('Please enter realistic values (steps 0–150,000, water 0–400 oz).', { type: 'warn' });
    SP.App.commit('Saved', (s) => { const d = s.days[form.dataset.date] = s.days[form.dataset.date] || {}; d.steps = st === null ? null : Math.round(st); if (form.waterOz) d.waterOz = w; });
  };
  A['day-complete'] = (el) => SP.App.commit('Updated', (s) => { const d = s.days[el.dataset.date] = s.days[el.dataset.date] || {}; d.complete = el.checked; });

  /* ---------------- trends & energy ---------------- */
  function renderTrends(body) {
    const st = S(), today = U.today();
    const w = N.weightOn(today); const bmr = N.bmr(st.profile, w), tdee = N.tdee(st.profile, w);
    const wkAvg = N.weeklyTargetAvg(today);
    const a7 = N.intakeAverage(today, 7), a28 = N.intakeAverage(today, 28);
    const typeCmp = ['lower', 'upper', 'recovery'].map((dt) => { const ds = a28.dates.filter((d) => N.targetsFor(d).dayType === dt); const t = ds.map(N.dayTotals); return { dt: dt, n: ds.length, kcal: U.mean(t.map((x) => x.kcal)), p: U.mean(t.map((x) => x.p)), c: U.mean(t.map((x) => x.c)), tgt: N.targetsFor(today, dt) }; });
    const days = U.range(U.addDays(today, -27), today);
    body.innerHTML = '<div class="grid-3">' +
      '<section class="card"><h2 class="h-sm">Energy estimates</h2><div class="stats">' +
      '<div class="stat"><span>BMR (Mifflin-St Jeor)</span><b>' + U.fmt(bmr) + '</b><small>kcal · at ' + U.fmt(w, 1) + ' lb</small></div>' +
      '<div class="stat"><span>Estimated TDEE</span><b>' + U.fmt(tdee) + '</b><small>× ' + st.settings.activityFactor + ' activity factor</small></div>' +
      '<div class="stat"><span>Weekly average target</span><b>' + U.fmt(wkAvg) + '</b><small>kcal / day</small></div>' +
      '<div class="stat"><span>Planned ' + (tdee - wkAvg >= 0 ? 'deficit' : 'surplus') + '</span><b>' + U.fmt(Math.abs(tdee - wkAvg)) + '</b><small>kcal / day vs TDEE</small></div></div>' +
      '<p class="small muted">Estimates only. Exercise calories are not added on top of TDEE because the activity factor already includes your training (avoids double counting). Change the factor in Settings.</p></section>' +
      '<section class="card"><h2 class="h-sm">Average intake (fully logged days)</h2><div class="stats">' +
      '<div class="stat"><span>7-day average</span><b>' + U.fmt(a7.kcal) + '</b><small>' + a7.logged + '/7 days · ' + U.fmt(a7.p) + ' g P</small></div>' +
      '<div class="stat"><span>28-day average</span><b>' + U.fmt(a28.kcal) + '</b><small>' + a28.logged + '/28 days · ' + U.fmt(a28.p) + ' g P</small></div>' +
      '<div class="stat"><span>Protein per lb</span><b>' + (a28.p ? U.fmt(a28.p / w, 2) : '—') + '</b><small>g / lb (28-day)</small></div>' +
      '<div class="stat"><span>Estimated balance</span><b>' + (a28.kcal ? U.signed(a28.kcal - tdee, 0) : '—') + '</b><small>kcal / day vs TDEE</small></div></div></section>' +
      '<section class="card"><h2 class="h-sm">Training vs recovery days (28 days)</h2><table class="tbl"><thead><tr><th>Day type</th><th>Days</th><th>Avg kcal</th><th>Protein</th><th>Carbs</th></tr></thead><tbody>' +
      typeCmp.map((x) => '<tr><td>' + D.DAY_SHORT[x.dt] + '</td><td>' + x.n + '</td><td>' + U.fmt(x.kcal) + ' <small class="muted">/ ' + U.fmt(x.tgt.kcal) + '</small></td><td>' + U.fmt(x.p) + ' <small class="muted">/ ' + x.tgt.p + '</small></td><td>' + U.fmt(x.c) + ' <small class="muted">/ ' + x.tgt.c + '</small></td></tr>').join('') + '</tbody></table></section></div>' +
      '<section class="card"><div class="card-head"><h2>Calories vs target — last 28 days</h2></div><div id="ch-kcal"></div><p class="small muted">Days that are not fully logged are shown as gaps rather than zero.</p></section>' +
      '<section class="card"><div class="card-head"><h2>Protein — last 28 days</h2></div><div id="ch-p"></div></section>' +
      '<section class="card"><div class="card-head"><h2>Historical adherence</h2></div><div class="heat">' + U.range(U.addDays(today, -83), today).map((d) => { if (!N.dayComplete(d)) return '<i class="none" title="' + U.fmtDate(d) + ': not fully logged"></i>'; const a = N.adherence(d); return '<i class="' + (a.within ? 'ok' : 'off') + '" title="' + U.attr(U.fmtDate(d) + ': ' + Math.round(a.kcalPct * 100) + '% kcal, ' + Math.round(a.pPct * 100) + '% protein') + '"></i>'; }).join('') + '</div><p class="small muted">Last 12 weeks. Green = within ±' + st.settings.tolerancePct + '% calories and ≥' + (100 - st.settings.tolerancePct) + '% protein; amber = logged but outside that range; grey = not fully logged. Small deviations are normal.</p></section>';
    Ch.line(body.querySelector('#ch-kcal'), { series: [{ name: 'Calories eaten', points: days.map((d) => ({ x: d, y: N.dayComplete(d) ? N.dayTotals(d).kcal : null })), unit: 'kcal', decimals: 0 }, { name: 'Target', points: days.map((d) => ({ x: d, y: N.targetsFor(d).kcal })), dashed: true, markers: false, color: '#B5838D', unit: 'kcal', decimals: 0 }], leftLabel: 'kcal', start: days[0], end: today, empty: 'Log full days to see this chart.' });
    Ch.line(body.querySelector('#ch-p'), { series: [{ name: 'Protein eaten', points: days.map((d) => ({ x: d, y: N.dayComplete(d) ? N.dayTotals(d).p : null })), unit: 'g', decimals: 0 }, { name: 'Target', points: days.map((d) => ({ x: d, y: N.targetsFor(d).p })), dashed: true, markers: false, color: '#8E7CC3', unit: 'g', decimals: 0 }], leftLabel: 'grams', start: days[0], end: today });
  }

  /* ---------------- commute & busy day ---------------- */
  function renderCommute(body) {
    const st = S(), today = U.today(), c = st.settings.commute;
    const commuteToday = N.isCommute(today); const busy = !!(st.dayOverrides[today] || {}).busy;
    const g = N.targetsFor(today), t = N.dayTotals(today);
    const rem = { kcal: g.kcal - t.kcal, p: g.p - t.p, c: g.c - t.c, f: g.f - t.f };
    const portable = SP.Store.recipes.filter((r) => !r.archived && r.rating !== 1 && r.rating !== 2 && !N.blockedReasons(r).length && E.storageOk(r).ok && (r.mealTypes || []).some((m) => m !== 'component'))
      .sort((a, b) => (b.rating - a.rating) || (N.recipeNutrition(b).p - N.recipeNutrition(a).p));
    const em = E.emergency(rem, c);
    const conv = st.foods.filter((f) => f.convenience);
    body.innerHTML = '<div class="grid-2col"><section class="card"><h2 class="h-sm">Today</h2>' +
      UI.check('Commute / long day today', 'commuteToday', commuteToday).replace('<input', '<input data-change="commute-today"') +
      UI.check('Busy-day mode (prioritize quick, portable meals)', 'busy', busy).replace('<input', '<input data-change="busy-today"') +
      '<h3 class="h-sm">What will be available?</h3><p class="small muted">Only meals compatible with these conditions are recommended.</p>' +
      ['fridge', 'insulatedBag', 'microwave'].map((k) => '<label class="check"><input type="checkbox" data-change="commute-cond" data-key="' + k + '"' + (c[k] ? ' checked' : '') + '><span>' + ({ fridge: 'Refrigerator', insulatedBag: 'Insulated lunch bag with ice pack', microwave: 'Microwave' })[k] + '</span></label>').join('') +
      '<p class="small muted">Commute days in your weekly schedule: ' + (st.schedule.filter((s) => s.commute).map((s) => U.DOW_LONG[s.dow]).join(', ') || 'none — set them in Settings → Schedule') + '.</p></section>' +
      '<section class="card"><h2 class="h-sm">Emergency meal builder</h2><p class="small">When planned meals aren’t available. Remaining today: ' + U.fmt(Math.max(0, rem.kcal)) + ' kcal, ' + U.fmt(Math.max(0, rem.p)) + ' g protein. Building toward ~' + U.fmt(em.target.kcal) + ' kcal / ' + U.fmt(em.target.p) + ' g protein from grocery-store options' + (em.coldAvailable ? '' : ' (shelf-stable only — no cold storage selected)') + ':</p>' +
      (em.items.length ? '<ul class="simple-list">' + em.items.map((f) => '<li><b>' + U.esc(f.name) + '</b> — ' + U.esc(f.serving) + ' <small>' + Sh.macroLine(f.n) + '</small></li>').join('') + '</ul><p>Total: ' + Sh.macroLine(em.total) + '</p><button class="btn small primary" data-action="emergency-log" data-ids="' + em.items.map((f) => f.id).join(',') + '">Log these</button>' : '<p class="muted">No saved foods fit. Add convenience foods in the food database.</p>') +
      '<p class="small muted">Values are typical label estimates — check your actual packages.</p></section></div>' +
      '<section class="card"><div class="card-head"><h2>Portable meals that suit your conditions</h2><span class="muted small">' + portable.length + ' recipes</span></div>' +
      (portable.length ? '<div class="rgrid">' + portable.slice(0, 12).map(Sh.recipeCard).join('') + '</div>' : UI.empty('No compatible recipes', 'Mark recipes as portable / microwave-friendly / eat-cold in the recipe editor, or enable a microwave or cold storage above.')) + '</section>' +
      '<section class="card"><div class="card-head"><h2>Quick log: convenience foods</h2><button class="btn small" data-action="quick-add" data-tab="estimate">Restaurant / takeout</button></div><div class="chip-row">' + conv.map((f) => '<button class="chip" data-action="conv-log" data-id="' + f.id + '" title="' + U.attr(f.serving + ' — ' + U.fmt(f.n.kcal) + ' kcal, ' + U.fmt(f.n.p) + ' g protein') + '">' + U.esc(f.name) + '</button>').join('') + '</div></section>' +
      '<section class="card"><h2 class="h-sm">Macro rescue (portable only)</h2>' + Sh.rescueHtml(today, { commute: true }) + '</section>';
    Sh.hydrateImages(body);
  }
  A['commute-today'] = (el) => SP.App.commit('Commute day updated', (s) => { s.dayOverrides[U.today()] = Object.assign({}, s.dayOverrides[U.today()], { commute: el.checked }); });
  A['busy-today'] = (el) => SP.App.commit('Busy mode updated', (s) => { s.dayOverrides[U.today()] = Object.assign({}, s.dayOverrides[U.today()], { busy: el.checked }); });
  A['commute-cond'] = (el) => SP.App.commit('Storage conditions saved', (s) => { s.settings.commute[el.dataset.key] = el.checked; });
  A['emergency-log'] = (el) => { const ids = el.dataset.ids.split(','); SP.App.commit('Logged emergency meal', (s) => { ids.forEach((id) => s.foodLog.push(SP.Log.fromFood(s.foods.find((f) => f.id === id), 1, { slot: Sh.guessSlot() }))); }, { undo: true }); };
  A['conv-log'] = (el) => { const f = S().foods.find((x) => x.id === el.dataset.id); SP.App.commit('Logged ' + f.name, (s) => { s.foodLog.push(SP.Log.fromFood(f, 1, { slot: Sh.guessSlot() })); }, { undo: true }); };

  /* ---------------- food database ---------------- */
  function renderFoods(body) {
    const st = S(); const q = SP.App.ui.foodQ || '';
    const hit = (s) => !q || U.norm(s).indexOf(U.norm(q)) >= 0;
    body.innerHTML = '<section class="card"><div class="card-head"><h2>Saved foods &amp; packaged brands</h2><button class="btn small primary" data-action="food-edit">' + UI.icon('plus') + ' Add food</button></div>' +
      '<p class="small muted">Per-serving values for packaged foods, shakes and convenience items. Use your nutrition labels where possible.</p>' +
      '<label class="field"><span>Filter</span><input type="search" data-input="food-q" value="' + U.attr(q) + '"></label>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>Food</th><th>Serving</th><th>kcal</th><th>P</th><th>C</th><th>F</th><th>Source</th><th></th></tr></thead><tbody>' +
      st.foods.filter((f) => hit(f.name + ' ' + f.brand)).map((f) => '<tr><td>' + U.esc(f.name) + (f.brand ? '<br><small>' + U.esc(f.brand) + '</small>' : '') + '</td><td>' + U.esc(f.serving) + '</td><td>' + U.fmt(f.n.kcal) + '</td><td>' + U.fmt(f.n.p, 1) + '</td><td>' + U.fmt(f.n.c, 1) + '</td><td>' + U.fmt(f.n.f, 1) + '</td><td>' + (f.estimated ? UI.badge('estimate', 'muted') : UI.badge('label', 'ok')) + '</td><td class="nowrap"><button class="icon-btn" data-action="food-edit" data-id="' + f.id + '" aria-label="Edit ' + U.attr(f.name) + '">' + UI.icon('edit') + '</button><button class="icon-btn" data-action="food-del" data-id="' + f.id + '" aria-label="Delete ' + U.attr(f.name) + '">' + UI.icon('trash') + '</button></td></tr>').join('') + '</tbody></table></div></section>' +
      '<section class="card"><div class="card-head"><h2>Ingredient nutrition database</h2><button class="btn small" data-action="ing-edit">' + UI.icon('plus') + ' Add ingredient</button></div>' +
      '<p class="small muted">Per 100 g. Raw and cooked forms are separate entries. Volume units convert to weight only when a density (g/ml) is entered; “each” units need a weight per piece. Generic estimates — replace with label values when you have them.</p>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>Ingredient</th><th>Form</th><th>kcal</th><th>P</th><th>C</th><th>F</th><th>Fiber</th><th>g/ml</th><th>Each</th><th></th></tr></thead><tbody>' +
      st.ingredients.filter((i) => hit(i.name)).map((i) => '<tr><td>' + U.esc(i.name) + '</td><td>' + U.esc(i.form || '—') + '</td><td>' + U.fmt(i.per100.kcal) + '</td><td>' + U.fmt(i.per100.p, 1) + '</td><td>' + U.fmt(i.per100.c, 1) + '</td><td>' + U.fmt(i.per100.f, 1) + '</td><td>' + U.fmt(i.per100.fiber, 1) + '</td><td>' + (i.density ? U.fmt(i.density, 2) : '—') + '</td><td>' + (i.eachG ? U.fmt(i.eachG) + ' g' : '—') + '</td><td class="nowrap"><button class="icon-btn" data-action="ing-edit" data-id="' + i.id + '" aria-label="Edit ' + U.attr(i.name) + '">' + UI.icon('edit') + '</button><button class="icon-btn" data-action="ing-del" data-id="' + i.id + '" aria-label="Delete ' + U.attr(i.name) + '">' + UI.icon('trash') + '</button></td></tr>').join('') + '</tbody></table></div></section>';
  }
  A['food-q'] = U.debounce((el) => { SP.App.ui.foodQ = el.value; const pos = el.selectionStart; SP.App.render(); const n = document.querySelector('[data-input="food-q"]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 250);
  A['food-edit'] = function (el) {
    const f = el.dataset.id ? S().foods.find((x) => x.id === el.dataset.id) : { name: '', brand: '', serving: '1 serving', n: { kcal: null, p: null, c: null, f: null, fiber: null }, storage: 'cold', convenience: true, estimated: false, allergens: [] };
    UI.modal({ title: el.dataset.id ? 'Edit food' : 'Add food', body: '<form id="food-form" data-submit="food-save" data-id="' + (el.dataset.id || '') + '"><div class="grid2">' + UI.field('Name', 'name', f.name, { required: true }) + UI.field('Brand', 'brand', f.brand) + '</div>' +
      UI.field('Serving description', 'serving', f.serving, { hint: 'e.g. 1 bar (60 g), 1 cup (240 ml)' }) + '<div class="grid5">' + UI.field('Calories', 'kcal', f.n.kcal, { type: 'number', min: 0 }) + UI.field('Protein g', 'p', f.n.p, { type: 'number', min: 0 }) + UI.field('Carbs g', 'c', f.n.c, { type: 'number', min: 0 }) + UI.field('Fat g', 'f', f.n.f, { type: 'number', min: 0 }) + UI.field('Fiber g', 'fiber', f.n.fiber, { type: 'number', min: 0 }) + '</div>' +
      '<div class="grid2">' + UI.field('Storage', 'storage', f.storage, { type: 'select', options: [['shelf', 'Shelf-stable'], ['cold', 'Needs refrigeration'], ['frozen', 'Frozen']] }) + UI.field('Grocery aisle', 'aisle', f.aisle || 'misc', { type: 'select', options: Object.keys(D.AISLES).map((k) => [k, D.AISLES[k]]) }) + '</div>' +
      UI.check('Convenience / grab-and-go item', 'convenience', f.convenience) + UI.check('Values are estimates (untick if from a nutrition label)', 'estimated', f.estimated) +
      '<fieldset><legend>Contains</legend><div class="chip-row">' + Object.keys(D.ALLERGENS).map((a) => UI.check(D.ALLERGENS[a], 'allergens', (f.allergens || []).indexOf(a) >= 0, a, true)).join('') + '</div></fieldset></form>',
      footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit" form="food-form">Save</button>' });
  };
  A['food-save'] = function (form) {
    const fd = UI.formData(form); const n = { kcal: U.num(fd.kcal), p: U.num(fd.p), c: U.num(fd.c), f: U.num(fd.f), fiber: U.num(fd.fiber) };
    if (!fd.name.trim()) return UI.toast('Name is required.', { type: 'warn' });
    if (['p', 'c', 'f'].some((k) => n[k] === null || n[k] < 0)) return UI.toast('Protein, carbs and fat are required (≥ 0).', { type: 'warn' });
    if (n.kcal === null) n.kcal = N.kcal(n.p, n.c, n.f);
    UI.closeModal();
    SP.App.commit('Food saved', (s) => {
      let f = s.foods.find((x) => x.id === form.dataset.id);
      if (!f) { f = { id: U.uid('food') }; s.foods.push(f); }
      Object.assign(f, { name: fd.name.trim(), brand: fd.brand.trim(), serving: fd.serving, n: n, storage: fd.storage, aisle: fd.aisle, convenience: fd.convenience, estimated: fd.estimated, allergens: fd.allergens || [], sample: false });
    }, { undo: true });
  };
  A['food-del'] = async (el) => { if (await UI.confirm('Delete food?', 'Past log entries keep their nutrition values.')) SP.App.commit('Food deleted', (s) => { s.foods = s.foods.filter((f) => f.id !== el.dataset.id); }, { undo: true }); };
  A['ing-edit'] = function (el) {
    const i = el.dataset.id ? N.ingredient(el.dataset.id) : { name: '', aisle: 'pantry', per100: { kcal: null, p: null, c: null, f: null, fiber: null }, form: '', density: null, eachG: null, eachLabel: '', allergens: [], aliases: [] };
    UI.modal({ title: el.dataset.id ? 'Edit ingredient' : 'Add ingredient', body: '<form id="ing-form" data-submit="ing-save" data-id="' + (el.dataset.id || '') + '"><div class="grid2">' + UI.field('Name', 'name', i.name, { required: true }) + UI.field('Form', 'form', i.form, { type: 'select', options: [['', '—'], ['raw', 'Raw'], ['cooked', 'Cooked'], ['dry', 'Dry'], ['prepared', 'Prepared']] }) + '</div>' +
      '<p class="small muted">Nutrition per 100 g:</p><div class="grid5">' + ['kcal', 'p', 'c', 'f', 'fiber'].map((k) => UI.field({ kcal: 'Calories', p: 'Protein', c: 'Carbs', f: 'Fat', fiber: 'Fiber' }[k], k, i.per100[k], { type: 'number', min: 0 })).join('') + '</div>' +
      '<div class="grid3">' + UI.field('Density (g per ml)', 'density', i.density, { type: 'number', min: 0, hint: 'needed for cups/tbsp' }) + UI.field('Weight of one piece (g)', 'eachG', i.eachG, { type: 'number', min: 0 }) + UI.field('Piece label', 'eachLabel', i.eachLabel, { placeholder: 'e.g. large egg' }) + '</div>' +
      UI.field('Grocery aisle', 'aisle', i.aisle, { type: 'select', options: Object.keys(D.AISLES).map((k) => [k, D.AISLES[k]]) }) + UI.field('Other names (comma-separated)', 'aliases', (i.aliases || []).join(', ')) +
      '<fieldset><legend>Contains</legend><div class="chip-row">' + Object.keys(D.ALLERGENS).map((a) => UI.check(D.ALLERGENS[a], 'allergens', (i.allergens || []).indexOf(a) >= 0, a, true)).join('') + '</div></fieldset></form>',
      footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit" form="ing-form">Save</button>' });
  };
  A['ing-save'] = function (form) {
    const fd = UI.formData(form); const per = {}; let bad = false;
    ['kcal', 'p', 'c', 'f', 'fiber'].forEach((k) => { per[k] = U.num(fd[k]); if (k !== 'fiber' && (per[k] === null || per[k] < 0)) bad = true; });
    if (!fd.name.trim() || bad) return UI.toast('Name, calories, protein, carbs and fat are required (≥ 0).', { type: 'warn' });
    if (per.p + per.c + per.f > 100.5) return UI.toast('Protein + carbs + fat cannot exceed 100 g per 100 g.', { type: 'warn' });
    UI.closeModal();
    SP.App.commit('Ingredient saved', (s) => {
      let i = s.ingredients.find((x) => x.id === form.dataset.id);
      if (!i) { i = { id: U.uid('ing'), source: 'user' }; s.ingredients.push(i); }
      Object.assign(i, { name: fd.name.trim(), form: fd.form, per100: per, density: U.num(fd.density), eachG: U.num(fd.eachG), eachLabel: fd.eachLabel, aisle: fd.aisle, aliases: fd.aliases.split(',').map((x) => x.trim()).filter(Boolean), allergens: fd.allergens || [], sample: false, source: 'user' });
    }, { undo: true });
  };
  A['ing-del'] = async (el) => {
    const used = SP.Store.recipes.filter((r) => r.ingredients.some((l) => l.ingredientId === el.dataset.id)).length;
    if (await UI.confirm('Delete ingredient?', used ? used + ' recipe(s) link to it; their calculated nutrition will show it as unlinked.' : 'It is not linked to any recipe.')) SP.App.commit('Ingredient deleted', (s) => { s.ingredients = s.ingredients.filter((i) => i.id !== el.dataset.id); }, { undo: true });
  };

  SP.Views.nutrition = V;
})(window.SP = window.SP || {});
