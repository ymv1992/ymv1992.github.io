/* The Sculpt Project — Weekly Menu planner: generator, modes, locking, drag & drop, swaps, copying, conflicts. */
(function (SP) {
  'use strict';
  const U = SP.U, UI = SP.UI, N = SP.N, D = SP.D, E = SP.E, Sh = SP.Shared;
  const S = () => SP.Store.state;
  const V = { title: 'Weekly Menu', actions: {} };
  const A = V.actions;

  /* Plan helpers shared by other views */
  const Plan = SP.Plan = {};
  Plan.empty = function (weekStart) {
    return { id: U.uid('plan'), weekStart: weekStart, mode: 'manual', seed: null, generatedAt: new Date().toISOString(), conflicts: [], notes: [],
      days: U.range(weekStart, U.addDays(weekStart, 6)).map((d) => { const slots = {}; D.SLOTS.forEach((s) => { slots[s] = []; }); return { date: d, dayType: N.dayType(d), commute: N.isCommute(d), slots: slots }; }) };
  };
  Plan.ensure = function (s, weekStart) { if (!s.plans[weekStart]) s.plans[weekStart] = Plan.empty(weekStart); const p = s.plans[weekStart]; p.days.forEach((d) => D.SLOTS.forEach((sl) => { d.slots[sl] = d.slots[sl] || []; })); return p; };
  Plan.items = function (plan, filter) {
    const out = []; if (!plan) return out;
    plan.days.forEach((d, i) => D.SLOTS.forEach((s) => (d.slots[s] || []).forEach((it) => { if (!filter || filter(d, i, s, it)) out.push({ day: d, index: i, slot: s, item: it }); })));
    return out;
  };
  Plan.refreshConflicts = function (plan) {
    plan.conflicts = (plan.conflicts || []).filter((c) => c.slot && !c.auto && plan.days.some((d) => d.date === c.date && !(d.slots[c.slot] || []).length));
    plan.days.forEach((d) => E.dayConflicts(d, N.targetsFor(d.date, d.dayType)).forEach((m) => plan.conflicts.push({ date: d.date, slot: null, msg: m, auto: true })));
  };

  const week = (params) => (params[0] && U.parse(params[0]) ? U.weekStart(params[0]) : U.weekStart(U.today()));

  V.render = function (main, params) {
    const ws = week(params); const st = S(); const plan = st.plans[ws];
    const o = st.settings.planOptions; const mode = st.settings.planMode;
    const nRecipes = SP.Store.recipes.filter((r) => !r.archived).length;
    const q = E.quotasFor(mode);
    main.innerHTML = '<header class="page-head"><div><p class="eyebrow">Planning</p><h1>Weekly Menu</h1><p class="muted">Block A = ' + blockLabel('A', ws) + ' · Block B = ' + blockLabel('B', ws) + '</p></div>' +
      '<div class="date-nav"><a class="icon-btn" href="#/menu/' + U.addDays(ws, -7) + '" aria-label="Previous week">‹</a><b>Week of ' + U.fmtDate(ws, { month: 'short', day: 'numeric', year: 'numeric' }) + '</b><a class="icon-btn" href="#/menu/' + U.addDays(ws, 7) + '" aria-label="Next week">›</a>' + (ws !== U.weekStart(U.today()) ? '<a class="btn small ghost" href="#/menu">This week</a>' : '') + '</div></header>' +
      (!nRecipes ? '<div class="note warn">Your Recipe Vault is empty, so the generator has nothing to choose from. <a href="#/recipes/import">Import your recipe pack</a> first.</div>' : '') +
      '<section class="card"><form data-submit="gen" class="gen-form"><div class="grid4">' +
      UI.field('Planning mode', 'mode', mode, { type: 'select', options: Object.keys(D.PLAN_MODES).map((k) => [k, D.PLAN_MODES[k]]) }) +
      '<div class="field"><span>Rotation mix</span><p class="small">' + q.fav + '% favorites · ' + q.mid + '% moderate · ' + q.fresh + '% new' + (E.MODE_QUOTAS[mode] ? ' <small class="muted">(set by mode)</small>' : ' <a href="#/settings">change</a>') + '</p></div>' +
      '<div class="field"><span>Mode</span><p class="small muted">' + U.esc(MODE_DESC[mode] || '') + '</p></div>' +
      '<div class="btn-row end"><button class="btn primary">' + UI.icon('spark') + (plan ? ' Regenerate (keep locked)' : ' Generate week') + '</button></div></div>' +
      '<details><summary>Options</summary><div class="chip-row">' + [['repeatBreakfast', 'Same breakfast all prep block'], ['repeatLunch', 'Same lunch all prep block'], ['repeatDinner', 'Same dinner all prep block'], ['repeatSnack', 'Same snacks all prep block'], ['varyDinners', 'Different dinners in each block'], ['lowCost', 'Prioritise lower cost'], ['minimizeWaste', 'Reuse the same ingredients all week'], ['usePantry', 'Use pantry items first'], ['snacks', 'Include snacks'], ['prePost', 'Include pre/post-workout meals on training days'], ['desserts', 'Allow desserts']].map((x) => UI.check(x[1], x[0], o[x[0]])).join('') + '</div></details></form>' +
      (plan ? '<div class="btn-row"><button class="btn small primary" data-action="see-grocery" data-week="' + ws + '">' + UI.icon('cart') + ' Done — see grocery list</button><button class="btn small ghost" data-action="lock-all" data-week="' + ws + '" data-v="1">' + UI.icon('lock') + ' Lock all</button><button class="btn small ghost" data-action="lock-all" data-week="' + ws + '" data-v="0">' + UI.icon('unlock') + ' Unlock all</button>' : '<div class="btn-row"><button class="btn small ghost" data-action="plan-blank" data-week="' + ws + '">Start a blank week</button>') +
      (st.plans[U.addDays(ws, -7)] ? '<button class="btn small ghost" data-action="copy-week" data-week="' + ws + '">Copy last week</button>' : '') +
      (plan ? '<button class="btn small ghost" data-action="copy-block" data-week="' + ws + '">Repeat Block A in Block B</button><button class="btn small danger-ghost" data-action="clear-week" data-week="' + ws + '">' + UI.icon('trash') + ' Clear week</button>' : '') + '</div></section>' +
      (plan ? renderPlan(plan) + '<section class="card done-bar no-print"><div><b>Happy with this week?</b><p class="small muted">Swap or move anything first. The grocery list always matches the menu as it is now.</p></div><button class="btn primary" data-action="see-grocery" data-week="' + ws + '">' + UI.icon('cart') + ' Done — see grocery list</button></section>' : UI.empty('No menu for this week yet', 'Generate a menu from your recipes, start blank and add meals yourself, or copy last week.'));
    if (plan) wireDnD(main);
  };
  function blockLabel(b, ws) { const a = S().settings.blocks[b]; const f = (i) => U.fmtDate(U.addDays(ws, i), { weekday: 'short' }); return a.length ? f(a[0]) + (a.length > 1 ? '–' + f(a[a.length - 1]) : '') : '—'; }
  const MODE_DESC = { comfort: 'Mostly proven favorites (80/15/5).', balanced: 'Your rotation mix from Settings.', foodie: 'Half new or unrated recipes (30/20/50).', budget: 'Boosts lower cost per serving (needs prices you entered).', busy: 'Boosts quick recipes and repeats.', mealprep: 'Boosts batch-friendly, reheatable recipes and shared ingredients.', surprise: 'Wider, more random picks among eligible recipes (34/33/33).', restaurant: 'Boosts highly rated, higher-effort dinners.' };

  function renderPlan(plan) {
    const tol = S().settings.tolerancePct;
    const conflicts = plan.conflicts || [];
    let html = (plan.notes && plan.notes.length ? '<div class="note small">' + plan.notes.map(U.esc).join('<br>') + (plan.seed ? '<br><span class="muted">Generated ' + U.fmtDate(plan.generatedAt.slice(0, 10)) + ' · mode: ' + U.esc(D.PLAN_MODES[plan.mode] || plan.mode) + '</span>' : '') + '</div>' : '') +
      (conflicts.length ? '<details class="note warn" open><summary><b>' + conflicts.length + ' planning note' + (conflicts.length === 1 ? '' : 's') + '</b> — why some days don’t fit (±' + tol + '% tolerance)</summary><ul class="small">' + conflicts.map((c) => '<li><b>' + U.fmtDate(c.date, { weekday: 'short' }) + (c.slot ? ' ' + D.SLOT_LABEL[c.slot].toLowerCase() : '') + ':</b> ' + U.esc(c.msg) + '</li>').join('') + '</ul></details>' : '');
    ['A', 'B'].forEach((b) => {
      const idx = S().settings.blocks[b];
      html += '<h2 class="block-h">Block ' + b + ' <small class="muted">prep on ' + U.fmtDate(U.addDays(plan.weekStart, idx[0] === 0 ? -1 : idx[0] - 1), { weekday: 'long' }) + '</small> <a class="btn small ghost" href="#/prep/' + plan.weekStart + '/' + b + '">' + UI.icon('prep') + ' Prep plan</a></h2><div class="week-grid">' +
        idx.map((i) => plan.days[i]).filter(Boolean).map((d) => dayCard(plan, d)).join('') + '</div>';
    });
    return html;
  }
  function dayCard(plan, d) {
    const target = N.targetsFor(d.date, d.dayType); const t = E.dayPlanTotals(d); const tol = S().settings.tolerancePct / 100;
    const ok = (a, b) => Math.abs(a - b) <= b * tol;
    const slots = E.slotsFor(d.dayType);
    const shown = D.SLOTS.filter((s) => slots.indexOf(s) >= 0 || (d.slots[s] || []).length);
    return '<article class="day-card' + (d.date === U.today() ? ' today' : '') + '"><header><div><b>' + U.fmtDate(d.date, { weekday: 'long' }) + '</b> <small class="muted">' + U.fmtShort(d.date) + '</small></div>' +
      '<div class="chip-row small">' + UI.badge(D.DAY_SHORT[d.dayType], 'dt-' + d.dayType) + (d.commute ? UI.badge('Commute', 'muted') : '') + '</div></header>' +
      '<p class="day-tot small"><span class="' + (ok(t.kcal, target.kcal) ? 'ok-text' : 'warn-text') + '">' + U.fmt(t.kcal) + '/' + U.fmt(target.kcal) + ' kcal</span> · <span class="' + (t.p >= target.p * (1 - tol) ? 'ok-text' : 'warn-text') + '">P ' + U.fmt(t.p) + '/' + target.p + '</span> · C ' + U.fmt(t.c) + '/' + target.c + ' · F ' + U.fmt(t.f) + '/' + target.f + '</p>' +
      shown.map((s) => '<div class="slot" data-drop="1" data-date="' + d.date + '" data-slot="' + s + '" data-week="' + plan.weekStart + '"><h3 class="slot-h">' + D.SLOT_LABEL[s] + '<button class="icon-btn small" data-action="plan-add" data-week="' + plan.weekStart + '" data-date="' + d.date + '" data-slot="' + s + '" aria-label="Add to ' + D.SLOT_LABEL[s] + ' on ' + U.fmtDate(d.date, { weekday: 'long' }) + '">' + UI.icon('plus') + '</button></h3>' +
        ((d.slots[s] || []).length ? (d.slots[s] || []).map((it) => itemHtml(plan, d, s, it)).join('') : '<p class="muted small drop-hint">Empty — drop a meal here</p>') + '</div>').join('') +
      '<footer class="btn-row"><button class="btn small ghost" data-action="copy-day" data-week="' + plan.weekStart + '" data-date="' + d.date + '">Copy day…</button><button class="btn small ghost" data-action="refit-day" data-week="' + plan.weekStart + '" data-date="' + d.date + '">Re-fit portions</button></footer></article>';
  }
  function itemHtml(plan, d, s, it) {
    const r = it.recipeId ? SP.Store.recipe(it.recipeId) : null; const f = it.foodId ? S().foods.find((x) => x.id === it.foodId) : null;
    const name = r ? r.name : f ? f.name : 'Deleted item'; const n = E.itemNutrition(it);
    const logged = SP.Log.forPlanItem(it.id);
    return '<div class="pitem' + (it.locked ? ' locked' : '') + (logged ? ' st-' + logged.status : '') + '" draggable="true" data-item="' + it.id + '" tabindex="-1">' +
      '<span class="drag" aria-hidden="true">' + UI.icon('drag') + '</span><div class="pi-main">' + (r ? '<a href="#/recipes/' + r.id + '">' + U.esc(name) + '</a>' : U.esc(name)) + (r && r.rating ? ' <small>' + r.rating + '★</small>' : '') +
      '<small>' + (n ? Sh.macroLine(n) : '') + (r && r.servingSize ? ' · ' + U.esc(Sh.servingSizeNote(r)) : '') + '</small>' + (it.why ? '<small class="muted why" title="' + U.attr(it.why) + '">' + U.esc(it.why) + '</small>' : '') + '</div>' +
      '<div class="pi-ctrl"><div class="stepper"><button class="icon-btn small" data-action="sv" data-item="' + it.id + '" data-d="-0.25" aria-label="Fewer servings">−</button><span class="sv-val" title="' + U.attr(Sh.servingsText(it.servings)) + '">' + Sh.servingsText(it.servings) + '</span><button class="icon-btn small" data-action="sv" data-item="' + it.id + '" data-d="0.25" aria-label="More servings">+</button></div>' +
      '<button class="icon-btn small" data-action="lock" data-item="' + it.id + '" aria-pressed="' + !!it.locked + '" aria-label="' + (it.locked ? 'Unlock' : 'Lock') + ' ' + U.attr(name) + '">' + UI.icon(it.locked ? 'lock' : 'unlock') + '</button>' +
      '<button class="icon-btn small" data-action="replace-meal" data-item="' + it.id + '" aria-label="Swap ' + U.attr(name) + '">' + UI.icon('swap') + '</button>' +
      '<button class="icon-btn small" data-action="move" data-item="' + it.id + '" aria-label="Move ' + U.attr(name) + ' to another day or meal">↦</button>' +
      '<button class="icon-btn small" data-action="pi-del" data-item="' + it.id + '" aria-label="Remove ' + U.attr(name) + '">' + UI.icon('x') + '</button></div></div>';
  }

  /* ---------- actions ---------- */
  A.gen = async function (form) {
    const fd = UI.formData(form); const ws = week(SP.App.params);
    const st = S();
    if (!SP.Store.recipes.length) return UI.toast('Import recipes first.', { type: 'warn' });
    const existing = st.plans[ws];
    const loggedCount = existing ? Plan.items(existing, (d, i, s, it) => !it.locked && SP.Log.forPlanItem(it.id)).length : 0;
    if (existing && Plan.items(existing, (d, i, s, it) => !it.locked).length && !(await UI.confirm('Regenerate this week?', 'Unlocked meals will be replaced; locked meals stay.' + (loggedCount ? ' ' + loggedCount + ' unlocked meal(s) already have a logged status — lock them first if you want to keep them. Their food-log entries are kept.' : '') + ' You can undo this.', 'Regenerate'))) return;
    const opts = {}; Object.keys(st.settings.planOptions).forEach((k) => { opts[k] = !!fd[k]; });
    SP.App.commit('Menu generated', (s) => {
      s.settings.planMode = fd.mode; s.settings.planOptions = opts;
      const plan = E.generateWeek({ weekStart: ws, mode: fd.mode, base: s.plans[ws] });
      s.plans[ws] = plan;
      if (s.grocery[ws]) { delete s.grocery[ws].done; s.grocery[ws].items = {}; } // a new menu means a new shopping list
    }, { undo: true, toast: 'Menu generated. Review it and make changes, then tap “Done — see grocery list”.' });
  };
  // falls back to the shopping list page if the grocery module hasn't loaded yet
  A['see-grocery'] = (el) => (SP.Grocery && SP.Grocery.showSummary ? SP.Grocery.showSummary(el.dataset.week) : SP.App.go('grocery/list/' + el.dataset.week));
  A['plan-blank'] = (el) => SP.App.commit('Blank week', (s) => { Plan.ensure(s, el.dataset.week); });
  A['lock-all'] = (el) => SP.App.commit(el.dataset.v === '1' ? 'Locked all' : 'Unlocked all', (s) => { Plan.items(s.plans[el.dataset.week]).forEach((x) => { x.item.locked = el.dataset.v === '1'; }); });
  A['copy-week'] = async function (el) {
    const ws = el.dataset.week; const st = S();
    if (st.plans[ws] && !(await UI.confirm('Replace this week?', 'This week already has a menu. Copying last week replaces it (undo is available).', 'Replace'))) return;
    SP.App.commit('Copied last week', (s) => { s.plans[ws] = E.copyWeek(s.plans[U.addDays(ws, -7)], ws); Plan.refreshConflicts(s.plans[ws]); }, { undo: true });
  };
  A['copy-block'] = async function (el) {
    const ws = el.dataset.week; const b = S().settings.blocks;
    if (!(await UI.confirm('Repeat Block A in Block B?', 'Block B meals are replaced by Block A’s meals, day by day (A day 1 → B day 1, and so on; the extra B day copies A’s last day). Portions are re-fitted to each day’s targets.', 'Repeat'))) return;
    SP.App.commit('Repeated Block A', (s) => {
      const p = s.plans[ws];
      b.B.forEach((bi, k) => { const src = p.days[b.A[Math.min(k, b.A.length - 1)]]; const dst = p.days[bi]; if (!src || !dst) return; D.SLOTS.forEach((sl) => { dst.slots[sl] = src.slots[sl].map((it) => Object.assign({}, it, { id: U.uid('pi'), locked: false, why: 'Repeated from Block A' })); }); E.fitPortions(dst, N.targetsFor(dst.date, dst.dayType)); });
      Plan.refreshConflicts(p);
    }, { undo: true });
  };
  A['clear-week'] = async (el) => { if (await UI.confirm('Clear this week’s menu?', 'All planned meals for this week are removed, including locked ones. Food-log entries stay. Undo is available.', 'Clear', true)) SP.App.commit('Cleared week', (s) => { delete s.plans[el.dataset.week]; }, { undo: true }); };
  A['plan-add'] = function (el) {
    const ds = el.dataset;
    UI.modal({ title: 'Add to ' + D.SLOT_LABEL[ds.slot].toLowerCase() + ' — ' + U.fmtDate(ds.date, { weekday: 'long' }), size: 'small', body: '<div class="btn-col"><button class="btn" data-action="plan-add-recipe" data-week="' + ds.week + '" data-date="' + ds.date + '" data-slot="' + ds.slot + '">' + UI.icon('book') + ' A recipe</button><button class="btn" data-action="plan-add-food" data-week="' + ds.week + '" data-date="' + ds.date + '" data-slot="' + ds.slot + '">' + UI.icon('bag') + ' A convenience food</button></div>' });
  };
  const addItem = (ds, item) => SP.App.commit('Added to menu', (s) => { const p = Plan.ensure(s, ds.week); const d = p.days.find((x) => x.date === ds.date); d.slots[ds.slot].push(item); Plan.refreshConflicts(p); }, { undo: true });
  A['plan-add-recipe'] = (el) => { const ds = Object.assign({}, el.dataset); UI.closeModal(); Sh.pickRecipe({ slot: ds.slot, title: 'Add a recipe', onPick: (r, sv) => addItem(ds, E.newItem(r.id, sv, { why: 'Added manually' })) }); };
  A['plan-add-food'] = function (el) {
    const ds = el.dataset; const foods = S().foods.slice().sort((a, b) => a.name.localeCompare(b.name));
    UI.modal({ title: 'Add a convenience food', size: 'small', body: '<form id="pf-form" data-submit="plan-add-food-save" data-week="' + ds.week + '" data-date="' + ds.date + '" data-slot="' + ds.slot + '">' + UI.field('Food', 'food', '', { type: 'select', options: foods.map((f) => [f.id, f.name + ' (' + f.serving + ')']) }) + UI.field('Servings', 'servings', 1, { type: 'number', min: 0.25, step: 0.25 }) + '</form>', footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" form="pf-form">Add</button>' });
  };
  A['plan-add-food-save'] = function (form) { const fd = UI.formData(form); const sv = U.num(fd.servings); if (!sv || sv <= 0) return UI.toast('Enter servings.', { type: 'warn' }); UI.closeModal(); addItem(Object.assign({}, form.dataset), { id: U.uid('pi'), foodId: fd.food, recipeId: null, servings: sv, locked: false, why: 'Added manually' }); };
  A.sv = (el) => SP.App.commit('Servings changed', (s) => { const f = Sh.findPlanItem(el.dataset.item); if (!f) return; f.item.servings = Math.max(0.25, U.round(f.item.servings + +el.dataset.d, 2)); Plan.refreshConflicts(f.plan); });
  A.lock = (el) => SP.App.commit('Lock toggled', (s) => { const f = Sh.findPlanItem(el.dataset.item); if (f) f.item.locked = !f.item.locked; });
  A['pi-del'] = (el) => SP.App.commit('Removed meal', (s) => { const f = Sh.findPlanItem(el.dataset.item); if (!f) return; f.day.slots[f.slot] = f.day.slots[f.slot].filter((x) => x.id !== f.item.id); Plan.refreshConflicts(f.plan); }, { undo: true });
  A['refit-day'] = (el) => SP.App.commit('Portions re-fitted', (s) => { const p = s.plans[el.dataset.week]; const d = p.days.find((x) => x.date === el.dataset.date); E.fitPortions(d, N.targetsFor(d.date, d.dayType)); Plan.refreshConflicts(p); }, { undo: true, toast: 'Unlocked portions adjusted toward the day’s targets (0.5–' + 'max servings, in ¼ steps).' });
  A['copy-day'] = function (el) {
    const p = S().plans[el.dataset.week];
    UI.modal({ title: 'Copy ' + U.fmtDate(el.dataset.date, { weekday: 'long' }), size: 'small', body: '<form id="cd-form" data-submit="copy-day-save" data-week="' + el.dataset.week + '" data-date="' + el.dataset.date + '"><fieldset><legend>Copy to</legend><div class="chip-row">' + p.days.filter((d) => d.date !== el.dataset.date).map((d) => UI.check(U.fmtDate(d.date, { weekday: 'short' }), 'to', false, d.date, true)).join('') + '</div></fieldset>' + UI.check('Replace meals already on those days', 'replace', true) + '</form>', footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" form="cd-form">Copy</button>' });
  };
  A['copy-day-save'] = function (form) {
    const fd = UI.formData(form); const to = fd.to || []; if (!to.length) return UI.toast('Choose at least one day.', { type: 'warn' });
    UI.closeModal();
    SP.App.commit('Copied day', (s) => {
      const p = s.plans[form.dataset.week]; const src = p.days.find((d) => d.date === form.dataset.date);
      to.forEach((date) => { const dst = p.days.find((d) => d.date === date); D.SLOTS.forEach((sl) => { const copies = src.slots[sl].map((it) => Object.assign({}, it, { id: U.uid('pi'), locked: false, why: 'Copied from ' + U.fmtDate(src.date, { weekday: 'short' }) })); dst.slots[sl] = fd.replace ? copies : dst.slots[sl].concat(copies); }); });
      Plan.refreshConflicts(p);
    }, { undo: true });
  };
  /* Keyboard-accessible move (alternative to drag and drop) */
  A.move = function (el) {
    const f = Sh.findPlanItem(el.dataset.item); if (!f) return;
    UI.modal({ title: 'Move meal', size: 'small', body: '<form id="mv-form" data-submit="move-save" data-item="' + f.item.id + '">' + UI.field('Day', 'date', f.day.date, { type: 'select', options: f.plan.days.map((d) => [d.date, U.fmtDate(d.date, { weekday: 'long', month: 'short', day: 'numeric' })]) }) + UI.field('Meal', 'slot', f.slot, { type: 'select', options: D.SLOTS.map((s) => [s, D.SLOT_LABEL[s]]) }) + UI.check('Copy instead of move', 'copy', false) + '</form>', footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" form="mv-form">Move</button>' });
  };
  A['move-save'] = function (form) { const fd = UI.formData(form); UI.closeModal(); moveItem(form.dataset.item, fd.date, fd.slot, !!fd.copy); };
  function moveItem(itemId, date, slot, copy) {
    SP.App.commit(copy ? 'Copied meal' : 'Moved meal', (s) => {
      const f = Sh.findPlanItem(itemId); if (!f) return;
      const dst = f.plan.days.find((d) => d.date === date); if (!dst) return;
      if (!copy) f.day.slots[f.slot] = f.day.slots[f.slot].filter((x) => x.id !== itemId);
      dst.slots[slot].push(copy ? Object.assign({}, f.item, { id: U.uid('pi'), locked: false }) : f.item);
      if (!copy && f.item.auto) f.item.why = (f.item.why || '') + ' · moved';
      Plan.refreshConflicts(f.plan);
    }, { undo: true });
  }
  function wireDnD(root) {
    let dragId = null;
    root.querySelectorAll('.pitem[draggable]').forEach((n) => {
      n.addEventListener('dragstart', (e) => { dragId = n.dataset.item; e.dataTransfer.effectAllowed = 'copyMove'; e.dataTransfer.setData('text/plain', dragId); n.classList.add('dragging'); });
      n.addEventListener('dragend', () => { n.classList.remove('dragging'); root.querySelectorAll('.drop-over').forEach((x) => x.classList.remove('drop-over')); });
    });
    root.querySelectorAll('[data-drop]').forEach((z) => {
      z.addEventListener('dragover', (e) => { if (!dragId) return; e.preventDefault(); e.dataTransfer.dropEffect = e.altKey || e.ctrlKey ? 'copy' : 'move'; z.classList.add('drop-over'); });
      z.addEventListener('dragleave', () => z.classList.remove('drop-over'));
      z.addEventListener('drop', (e) => { e.preventDefault(); z.classList.remove('drop-over'); const id = e.dataTransfer.getData('text/plain') || dragId; dragId = null; if (id) moveItem(id, z.dataset.date, z.dataset.slot, e.altKey || e.ctrlKey); });
    });
  }
  V.after = null;

  SP.Views.menu = V;
})(window.SP = window.SP || {});
