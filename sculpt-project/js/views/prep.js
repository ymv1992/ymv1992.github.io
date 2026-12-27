/* The Sculpt Project — Meal Prep Center: per-block summary, combined ingredients, cooking order, containers, storage, checklist, print & labels. */
(function (SP) {
  'use strict';
  const U = SP.U, UI = SP.UI, N = SP.N, D = SP.D, E = SP.E;
  const S = () => SP.Store.state;
  const V = { title: 'Meal Prep', actions: {} };
  const A = V.actions;

  const STAGES = [
    ['oven', 'Oven / slow cooker (start first — mostly hands-off)', /\b(bake|baked|roast|oven|sheet pan|casserole|slow cook|crock ?pot|braise)\b/i],
    ['grain', 'Grains, pasta & potatoes (start early on the stovetop)', /\b(rice|quinoa|pasta|noodle|potato|oats|couscous)\b/i],
    ['stove', 'Stovetop proteins & sauces', /\b(skillet|saute|sauté|pan|simmer|stir[- ]?fry|brown the|sear|boil)\b/i],
    ['airfryer', 'Air fryer batches', /\b(air[- ]?fr(y|yer|ied))\b/i],
    ['nocook', 'No-cook assembly (while things cook or cool)', /./],
  ];
  function stageOf(r) {
    const txt = r.name + ' ' + (r.equipment || []).join(' ') + ' ' + r.instructions.join(' ');
    for (const s of STAGES.slice(0, 4)) if (s[2].test(txt)) return s[0];
    return 'nocook';
  }

  function blockData(ws, b) {
    const plan = S().plans[ws]; if (!plan) return null;
    const idx = S().settings.blocks[b];
    const days = idx.map((i) => plan.days[i]).filter(Boolean);
    const prepDate = U.addDays(ws, idx[0] - 1);
    const byRecipe = {}; const containers = []; const foods = [];
    days.forEach((d) => D.SLOTS.forEach((s) => (d.slots[s] || []).forEach((it) => {
      const r = it.recipeId ? SP.Store.recipe(it.recipeId) : null;
      if (r) {
        const g = byRecipe[r.id] = byRecipe[r.id] || { recipe: r, portions: 0, uses: [] };
        g.portions += it.servings; g.uses.push({ date: d.date, slot: s, servings: it.servings });
        containers.push({ id: it.id, recipe: r, date: d.date, slot: s, servings: it.servings, n: E.itemNutrition(it) });
      } else if (it.foodId) { const f = S().foods.find((x) => x.id === it.foodId); if (f) foods.push({ food: f, date: d.date, servings: it.servings }); }
    })));
    return { plan: plan, days: days, prepDate: prepDate, recipes: Object.values(byRecipe), containers: containers, foods: foods };
  }
  function storageAdvice(r, date, prepDate) {
    const age = U.diffDays(prepDate, date);
    const life = r.fridgeDays || 4; // general guidance for cooked meals when the source doesn't say
    if (age <= Math.min(life, 4) - 0) return { where: 'fridge', text: 'Refrigerate — eat within ' + Math.min(life, 4) + ' days of cooking' + (r.fridgeDays ? '' : ' (general guidance)') };
    if (r.freezer === true) return { where: 'freezer', text: 'Freeze; move to the fridge the night before ' + U.fmtDate(date, { weekday: 'short' }) };
    if (r.freezer === false) return { where: 'fresh', text: 'Not freezer-friendly — cook fresh closer to ' + U.fmtDate(date, { weekday: 'short' }) + ' or move it earlier in the block' };
    return { where: 'check', text: 'Day ' + age + ' after prep is beyond typical fridge life. Freeze if suitable, or cook fresh' };
  }

  V.render = function (main, params) {
    const ws = params[0] && U.parse(params[0]) ? U.weekStart(params[0]) : U.weekStart(U.today());
    const b = params[1] === 'B' ? 'B' : params[1] === 'A' ? 'A' : (U.diffDays(ws, U.today()) >= S().settings.blocks.B[0] ? 'B' : 'A');
    const bd = blockData(ws, b);
    const head = '<header class="page-head"><div><p class="eyebrow">Planning</p><h1>Meal Prep Center</h1></div><div class="date-nav"><a class="icon-btn" href="#/prep/' + U.addDays(ws, -7) + '/' + b + '" aria-label="Previous week">‹</a><b>Week of ' + U.fmtDate(ws, { month: 'short', day: 'numeric' }) + '</b><a class="icon-btn" href="#/prep/' + U.addDays(ws, 7) + '/' + b + '" aria-label="Next week">›</a></div></header>' +
      '<nav class="tabs" aria-label="Prep block">' + ['A', 'B'].map((x) => '<a class="tab' + (x === b ? ' active' : '') + '" href="#/prep/' + ws + '/' + x + '"' + (x === b ? ' aria-current="page"' : '') + '>Block ' + x + '</a>').join('') + '</nav>';
    if (!bd) { main.innerHTML = head + UI.empty('No menu for this week', 'Generate or build a weekly menu first — the prep plan is built from it.', '<a class="btn primary" href="#/menu/' + ws + '">Open Weekly Menu</a>'); return; }
    if (!bd.recipes.length) { main.innerHTML = head + UI.empty('Nothing to prep in Block ' + b, 'This block has no recipe meals planned.', '<a class="btn" href="#/menu/' + ws + '">Open Weekly Menu</a>'); return; }
    const key = ws + '|' + b; const pst = S().prep[key] || { checks: {} };
    const agg = N.aggregate(bd.recipes.map((g) => ({ recipe: g.recipe, portions: g.portions })));
    const tot = N.zero(); bd.containers.forEach((c) => { if (c.n) N.add(tot, c.n); });
    const time = bd.recipes.map((g) => N.totalMinutes(g.recipe));
    const knownMin = U.sum(time.map((t) => t.min || 0)); const unknown = time.filter((t) => !t.min).length;
    const cost = bd.recipes.map((g) => { const c = N.costPerServing(g.recipe); return c.cost === null ? null : c.cost * g.portions; });
    const costKnown = cost.filter((c) => c !== null);
    const stages = STAGES.map((s) => ({ key: s[0], label: s[1], items: bd.recipes.filter((g) => stageOf(g.recipe) === s[0]) })).filter((s) => s.items.length);
    const tasks = [];
    stages.forEach((s) => s.items.forEach((g) => tasks.push({ id: 'cook-' + g.recipe.id, label: 'Cook ' + g.recipe.name + ' — ' + U.fmt(g.portions, 2) + ' portions (batch ×' + U.fmt(g.portions / g.recipe.servings, 2) + ')' })));
    tasks.push({ id: 'cool', label: 'Cool food (within 2 hours) before sealing containers' });
    tasks.push({ id: 'portion', label: 'Portion ' + bd.containers.length + ' containers and label them' });
    const done = tasks.filter((t) => pst.checks[t.id]).length;
    const freezerCount = bd.containers.filter((c) => storageAdvice(c.recipe, c.date, bd.prepDate).where === 'freezer').length;

    main.innerHTML = head +
      '<section class="card print-area"><div class="card-head"><h2>Block ' + b + ' — prep ' + U.fmtDate(bd.prepDate, { weekday: 'long', month: 'short', day: 'numeric' }) + '</h2><div class="btn-row no-print"><button class="btn small ghost" data-action="print">' + UI.icon('print') + ' Print prep plan</button><button class="btn small ghost" data-action="labels" data-week="' + ws + '" data-b="' + b + '">Print container labels</button></div></div>' +
      '<p class="muted">Covers ' + bd.days.map((d) => U.fmtDate(d.date, { weekday: 'short' })).join(', ') + '.</p>' +
      '<div class="stats"><div class="stat"><b>' + bd.recipes.length + '</b><span>recipes</span></div><div class="stat"><b>' + bd.containers.length + '</b><span>containers</span></div><div class="stat"><b>' + (knownMin ? '~' + Math.round(knownMin / 5) * 5 + ' min' : '—') + '</b><span>listed cook time' + (unknown ? ' (' + unknown + ' not listed)' : '') + '</span></div><div class="stat"><b>' + U.fmt(tot.p) + ' g</b><span>protein prepped</span></div><div class="stat"><b>' + (costKnown.length ? U.money(U.sum(costKnown)) : '—') + '</b><span>' + (costKnown.length === cost.length && cost.length ? 'cost from your prices' : costKnown.length ? 'partial cost (' + costKnown.length + '/' + cost.length + ' priced)' : 'enter prices to see cost') + '</span></div><div class="stat"><b>' + freezerCount + '</b><span>to freeze</span></div></div>' +
      '<p class="small muted">Listed times are summed sequentially; running the oven, stovetop and no-cook stages in parallel usually takes less. Times come from each recipe and are shown as missing when a recipe doesn’t list them.</p></section>' +

      '<div class="grid-2col"><section class="card print-area"><h2 class="h-sm">Recipes to cook</h2><table class="tbl"><thead><tr><th>Recipe</th><th>Portions</th><th>Batch</th><th>Eaten on</th></tr></thead><tbody>' +
      bd.recipes.map((g) => '<tr><td><a href="#/recipes/' + g.recipe.id + '">' + U.esc(g.recipe.name) + '</a>' + (g.recipe.cookbook ? '<br><small class="muted">' + U.esc(g.recipe.cookbook) + (g.recipe.page ? ' p.' + g.recipe.page : '') + '</small>' : '') + '</td><td>' + U.fmt(g.portions, 2) + '</td><td>×' + U.fmt(g.portions / g.recipe.servings, 2) + '<br><small class="muted">recipe makes ' + U.fmt(g.recipe.servings, 2) + '</small></td><td class="small">' + g.uses.map((u) => U.fmtDate(u.date, { weekday: 'short' }) + ' ' + D.SLOT_LABEL[u.slot].toLowerCase()).join(', ') + '</td></tr>').join('') + '</tbody></table>' +
      (bd.foods.length ? '<p class="small">Also planned (no cooking): ' + bd.foods.map((f) => U.esc(f.food.name) + ' ×' + U.fmt(f.servings, 2)).join(', ') + '</p>' : '') + '</section>' +

      '<section class="card print-area"><h2 class="h-sm">Suggested cooking order</h2><p class="small muted">Grouped by equipment so hands-off steps start first and run in parallel. Based on keywords in each recipe — adjust to your kitchen.</p>' +
      stages.map((s, i) => '<h3 class="slot-h">' + (i + 1) + '. ' + U.esc(s.label) + '</h3><ul class="simple-list">' + s.items.map((g) => { const tm = N.totalMinutes(g.recipe); return '<li>' + U.esc(g.recipe.name) + ' <small class="muted">' + (tm.min ? (tm.estimated ? '~' : '') + tm.min + ' min' : 'time not listed') + '</small></li>'; }).join('') + '</ul>').join('') +
      '<h3 class="slot-h">Checklist</h3><p class="small">' + done + ' of ' + tasks.length + ' done</p><ul class="checklist">' + tasks.map((t) => '<li><label class="check"><input type="checkbox" data-change="prep-check" data-key="' + U.attr(key) + '" data-task="' + U.attr(t.id) + '"' + (pst.checks[t.id] ? ' checked' : '') + '><span>' + U.esc(t.label) + '</span></label></li>').join('') + '</ul>' +
      (done ? '<button class="btn small ghost no-print" data-action="prep-reset" data-key="' + U.attr(key) + '">Reset checklist</button>' : '') + '</section></div>' +

      '<section class="card print-area"><div class="card-head"><h2 class="h-sm">Combined ingredients for this block</h2><span class="btn-row no-print"><a class="btn small ghost" href="#/grocery/list/' + ws + '/' + b + '">Block ' + b + ' only</a><button class="btn small primary" data-action="see-grocery" data-week="' + ws + '">' + UI.icon('cart') + ' Done — see grocery list</button></span></div><p class="small muted">Scaled to the planned portions. Amounts that can’t be combined (different unit types without a density) are listed separately. Pantry amounts are shown for reference; the grocery list does the deduction.</p>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>Ingredient</th><th>Amount</th><th>In pantry</th><th>Used in</th></tr></thead><tbody>' + agg.map((row) => { const have = N.pantryAmount(row); return '<tr><td>' + U.esc(row.name) + '</td><td>' + N.fmtAmount(row.amount, row.family, row.unit) + '</td><td>' + (have ? N.fmtAmount(have, row.family, row.unit) : '<span class="muted">—</span>') + '</td><td class="small">' + row.sources.map(U.esc).join(', ') + '</td></tr>'; }).join('') + '</tbody></table></div></section>' +

      '<section class="card print-area"><h2 class="h-sm">Containers &amp; storage</h2><div class="table-wrap"><table class="tbl"><thead><tr><th>Eat on</th><th>Meal</th><th>Recipe</th><th>Portion</th><th>Macros</th><th>Storage</th></tr></thead><tbody>' +
      bd.containers.sort((a, b2) => (a.date + D.SLOTS.indexOf(a.slot)).localeCompare(b2.date + D.SLOTS.indexOf(b2.slot))).map((c) => { const st = storageAdvice(c.recipe, c.date, bd.prepDate); return '<tr><td>' + U.fmtDate(c.date, { weekday: 'short', month: 'short', day: 'numeric' }) + '</td><td>' + D.SLOT_LABEL[c.slot] + '</td><td>' + U.esc(c.recipe.name) + '</td><td>' + U.fmt(c.servings, 2) + ' serving' + (c.servings === 1 ? '' : 's') + (c.recipe.servingWeightG ? ' (≈' + U.fmt(c.recipe.servingWeightG * c.servings) + ' g)' : '') + '</td><td class="small">' + (c.n ? SP.Shared.macroLine(c.n) : '') + '</td><td class="small st-' + st.where + '">' + U.esc(st.text) + (c.recipe.reheat ? '. Reheat: ' + U.esc(c.recipe.reheat) : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<p class="small muted">Food-safety notes are general guidance, not a guarantee: refrigerate within 2 hours of cooking, keep the fridge at or below 40°F (4°C), and reheat leftovers until steaming hot (165°F / 74°C). When in doubt, throw it out.</p></section>';
  };
  // falls back to the shopping list page if the grocery module hasn't loaded yet
  A['see-grocery'] = (el) => (SP.Grocery && SP.Grocery.showSummary ? SP.Grocery.showSummary(el.dataset.week) : SP.App.go('grocery/list/' + el.dataset.week));
  A.print = () => window.print();
  A['prep-check'] = (el) => SP.App.commit('Prep checklist', (s) => { const p = s.prep[el.dataset.key] = s.prep[el.dataset.key] || { checks: {} }; p.checks[el.dataset.task] = el.checked; });
  A['prep-reset'] = (el) => SP.App.commit('Checklist reset', (s) => { delete s.prep[el.dataset.key]; }, { undo: true });
  A.labels = function (el) {
    const bd = blockData(el.dataset.week, el.dataset.b);
    const w = window.open('', '_blank');
    if (!w) return UI.toast('Allow pop-ups to print labels, or use the containers table with Print.', { type: 'warn' });
    const lab = bd.containers.map((c) => { const st = storageAdvice(c.recipe, c.date, bd.prepDate); return '<div class="lab"><b>' + U.esc(c.recipe.name) + '</b><div>' + U.esc(U.fmtDate(c.date, { weekday: 'long', month: 'short', day: 'numeric' })) + ' · ' + D.SLOT_LABEL[c.slot] + '</div><div>' + U.fmt(c.servings, 2) + ' serving(s) · ' + (c.n ? U.fmt(c.n.kcal) + ' kcal · P ' + U.fmt(c.n.p) + ' · C ' + U.fmt(c.n.c) + ' · F ' + U.fmt(c.n.f) : '') + '</div><div class="s">Prepped ' + U.esc(U.fmtShort(bd.prepDate)) + ' · ' + U.esc(st.where === 'freezer' ? 'FREEZE' : st.where === 'fridge' ? 'Fridge' : 'Check storage') + (c.recipe.reheat ? ' · ' + U.esc(c.recipe.reheat) : '') + '</div></div>'; }).join('');
    w.document.write('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Container labels</title><style>body{font:12px/1.35 Georgia,serif;color:#3E2723;margin:12px}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.lab{border:1.5px dashed #EC407A;border-radius:10px;padding:8px;break-inside:avoid}.lab b{font-size:14px;display:block;margin-bottom:3px}.s{color:#946B7B;font-size:11px;margin-top:3px}@media print{button{display:none}}</style></head><body><button onclick="print()">Print</button><div class="g">' + lab + '</div></body></html>');
    w.document.close();
  };

  SP.Views.prep = V;
})(window.SP = window.SP || {});
