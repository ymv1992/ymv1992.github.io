/* The Sculpt Project — Groceries & Pantry: aisle-sorted list from the menu, pantry deduction, user-entered prices, budget & spend. */
(function (SP) {
  'use strict';
  const U = SP.U, UI = SP.UI, N = SP.N, D = SP.D;
  const S = () => SP.Store.state;
  const V = { title: 'Groceries', actions: {} };
  const A = V.actions;
  const ui = () => (SP.App.ui.grocery = SP.App.ui.grocery || { scope: 'week', hideHave: false });

  function planItems(ws, scope) {
    const plan = S().plans[ws]; if (!plan) return [];
    const idx = scope === 'A' || scope === 'B' ? S().settings.blocks[scope] : [0, 1, 2, 3, 4, 5, 6];
    const by = {};
    idx.forEach((i) => { const d = plan.days[i]; if (!d) return; D.SLOTS.forEach((s) => (d.slots[s] || []).forEach((it) => { if (it.recipeId) { const r = SP.Store.recipe(it.recipeId); if (r) { by[r.id] = by[r.id] || { recipe: r, portions: 0 }; by[r.id].portions += it.servings; } } })); });
    return Object.values(by);
  }
  function foodItems(ws, scope) {
    const plan = S().plans[ws]; if (!plan) return [];
    const idx = scope === 'A' || scope === 'B' ? S().settings.blocks[scope] : [0, 1, 2, 3, 4, 5, 6];
    const by = {};
    idx.forEach((i) => { const d = plan.days[i]; if (!d) return; D.SLOTS.forEach((s) => (d.slots[s] || []).forEach((it) => { if (it.foodId) { const f = S().foods.find((x) => x.id === it.foodId); if (f) { by[f.id] = by[f.id] || { food: f, n: 0 }; by[f.id].n += it.servings; } } })); });
    return Object.values(by);
  }
  const gstate = (s, ws) => (s.grocery[ws] = s.grocery[ws] || { items: {}, custom: [], spent: [] });
  /** Price estimate for an aggregated row, only from user-entered prices. */
  function rowCost(row, need) {
    const pr = N.priceFor(row.name) || N.priceFor(row.norm); if (!pr || need === null) return null;
    const pf = N.family(pr.unit); const ingr = row.ingredientId ? N.ingredient(row.ingredientId) : null;
    let unitAmt = null;
    if (row.family === 'mass') unitAmt = pf === 'mass' ? pr.qty * N.MASS[N.normUnit(pr.unit)] : N.toGrams(pr.qty, pr.unit, ingr).g;
    else if (row.family === 'volume' && pf === 'volume') unitAmt = pr.qty * N.VOL[N.normUnit(pr.unit)];
    else if (row.family === 'count' && pf === 'count') unitAmt = pr.qty;
    if (!unitAmt) return null;
    return { cost: need / unitAmt * pr.price, packs: Math.ceil(need / unitAmt - 1e-9) };
  }

  V.render = function (main, params) {
    const tab = ['list', 'pantry', 'prices', 'spend'].indexOf(params[0]) >= 0 ? params[0] : 'list';
    const ws = params[1] && U.parse(params[1]) ? U.weekStart(params[1]) : U.weekStart(U.today());
    if (['week', 'A', 'B'].indexOf(params[2]) >= 0) ui().scope = params[2];
    main.innerHTML = '<header class="page-head"><div><p class="eyebrow">Planning</p><h1>Groceries &amp; Pantry</h1></div><div class="date-nav"><a class="icon-btn" href="#/grocery/' + tab + '/' + U.addDays(ws, -7) + '" aria-label="Previous week">‹</a><b>Week of ' + U.fmtDate(ws, { month: 'short', day: 'numeric' }) + '</b><a class="icon-btn" href="#/grocery/' + tab + '/' + U.addDays(ws, 7) + '" aria-label="Next week">›</a></div></header>' +
      '<nav class="tabs">' + [['list', 'Shopping list'], ['pantry', 'Pantry'], ['prices', 'My prices'], ['spend', 'Budget & spend']].map((t) => '<a class="tab' + (t[0] === tab ? ' active' : '') + '" href="#/grocery/' + t[0] + '/' + ws + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + t[1] + '</a>').join('') + '</nav><div id="g-body"></div>';
    ({ list: renderList, pantry: renderPantry, prices: renderPrices, spend: renderSpend })[tab](main.querySelector('#g-body'), ws);
  };

  /** Every row of the shopping list for a week (recipes, planned foods, items you added), with pantry deduction and prices. */
  function listRows(ws, scope) {
    const items = planItems(ws, scope); const foods = foodItems(ws, scope);
    const g = S().grocery[ws] || { items: {}, custom: [], spent: [] };
    const rows = N.aggregate(items).map((row) => {
      const have = N.pantryAmount(row);
      const need = row.amount === null ? null : Math.max(0, row.amount - have);
      return Object.assign(row, { have: have, need: need, cost: rowCost(row, need) });
    });
    foods.forEach((x) => rows.push({ key: 'food|' + x.food.id, name: x.food.name, norm: N.normName(x.food.name), family: 'count', unit: 'serving', amount: x.n, need: x.n, have: 0, aisle: x.food.storage === 'cold' ? 'dairy' : 'pantry', sources: ['planned convenience food'], cost: x.food.cost ? { cost: x.food.cost * x.n } : null }));
    (g.custom || []).forEach((c) => rows.push({ key: 'custom|' + c.id, custom: c, name: c.name, family: 'text', amountText: c.qty, need: 1, aisle: c.aisle || 'misc', sources: ['added by you'], cost: c.price ? { cost: c.price } : null }));
    return { rows: rows, items: items, foods: foods, g: g, skipped: N.aggregate.skipped || 0 };
  }
  function renderList(body, ws) {
    const f = ui(); const L = listRows(ws, f.scope); const rows = L.rows, items = L.items, foods = L.foods, g = L.g;
    if (g.done) {
      body.innerHTML = '<section class="card"><div class="empty"><h2 class="h-sm">' + UI.icon('check') + ' Shopping done</h2><p class="muted">You cleared this week’s list on ' + U.esc(U.fmtDate(g.done.slice(0, 10))) + '. It comes back automatically when you generate a new menu for this week.</p>' +
        '<div class="btn-row"><button class="btn" data-action="g-restore" data-week="' + ws + '">Bring the list back</button><a class="btn ghost" href="#/grocery/pantry/' + ws + '">View pantry</a></div></div></section>';
      return;
    }
    const shown = rows.filter((r) => !(f.hideHave && r.need === 0));
    const byAisle = U.groupBy(shown, (r) => r.aisle || 'pantry');
    const checked = rows.filter((r) => g.items[r.key]).length;
    const priced = rows.filter((r) => r.need !== 0 && r.cost).map((r) => r.cost.cost); const needed = rows.filter((r) => r.need !== 0).length;
    body.innerHTML = '<section class="card no-print"><div class="grid3">' + UI.field('List covers', 'scope', f.scope, { type: 'select', options: [['week', 'Whole week'], ['A', 'Block A only'], ['B', 'Block B only']] }).replace('<select', '<select data-change="g-scope"') +
      '<label class="check"><input type="checkbox" data-change="g-hide"' + (f.hideHave ? ' checked' : '') + '><span>Hide items fully covered by pantry</span></label>' +
      '<div class="btn-row end"><button class="btn small ghost" data-action="print">' + UI.icon('print') + ' Print</button><button class="btn small ghost" data-action="g-custom" data-week="' + ws + '">' + UI.icon('plus') + ' Add item</button>' + (checked ? '<button class="btn small" data-action="g-stock" data-week="' + ws + '">Add checked to pantry</button><button class="btn small ghost" data-action="g-uncheck" data-week="' + ws + '">Uncheck all</button>' : '') + '</div></div></section>' +
      (!items.length && !foods.length && !(g.custom || []).length ? UI.empty('Nothing on the list', 'The list is built from this week’s menu. Generate a menu or add items yourself.', '<a class="btn primary" href="#/menu/' + ws + '">Open Weekly Menu</a> <button class="btn" data-action="g-custom" data-week="' + ws + '">Add item</button>') :
        '<section class="card print-area"><div class="card-head"><h2>Shopping list</h2><span class="muted small">' + checked + ' of ' + rows.length + ' checked</span></div>' +
        '<div class="g-progress no-print" role="progressbar" aria-label="Items checked" aria-valuemin="0" aria-valuemax="' + rows.length + '" aria-valuenow="' + checked + '"><span style="width:' + (rows.length ? Math.round(checked / rows.length * 100) : 0) + '%"></span></div>' +
        '<div class="btn-row no-print"><button class="btn primary small" data-action="g-done" data-week="' + ws + '">' + UI.icon('check') + ' Done shopping</button></div>' +
        '<p class="small">Estimated cost: <b>' + (priced.length ? U.money(U.sum(priced)) : '—') + '</b>' + (priced.length < needed ? ' <span class="muted">(' + priced.length + ' of ' + needed + ' items have a price you entered — <a href="#/grocery/prices/' + ws + '">add prices</a>; no store prices are guessed)</span>' : '') + ' · Weekly budget: ' + U.money(S().profile.groceryBudget) + '</p>' +
        Object.keys(D.AISLES).filter((a) => byAisle[a]).map((a) => '<h3 class="slot-h">' + D.AISLES[a] + '</h3><ul class="glist">' + byAisle[a].sort((x, y) => x.name.localeCompare(y.name)).map((r) => {
          const ck = !!g.items[r.key];
          const amt = r.family === 'text' ? U.esc(r.amountText || '') : r.amount === null ? 'amount not specified' : r.need === 0 ? 'covered by pantry' : N.fmtAmount(r.need, r.family, r.unit) + (r.have ? ' <small class="muted">(need ' + N.fmtAmount(r.amount, r.family, r.unit) + ', have ' + N.fmtAmount(r.have, r.family, r.unit) + ')</small>' : '');
          return '<li class="' + (ck ? 'done' : '') + (r.need === 0 ? ' covered' : '') + '"><label class="check"><input type="checkbox" data-change="g-check" data-week="' + ws + '" data-key="' + U.attr(r.key) + '"' + (ck ? ' checked' : '') + '><span><b>' + U.esc(r.name) + '</b> — ' + amt + '</span></label><small class="muted">' + (r.cost ? U.money(r.cost.cost) + (r.cost.packs ? ' (' + r.cost.packs + ' pack' + (r.cost.packs > 1 ? 's' : '') + ')' : '') + ' · ' : '') + U.esc(r.sources.slice(0, 3).join(', ')) + (r.sources.length > 3 ? '…' : '') + '</small>' + (r.custom ? '<button class="icon-btn small no-print" data-action="g-custom-del" data-week="' + ws + '" data-id="' + r.custom.id + '" aria-label="Remove ' + U.attr(r.name) + '">' + UI.icon('x') + '</button>' : '') + '</li>';
        }).join('') + '</ul>').join('') + '</section>');
  }
  /** Shown after a menu is generated: the week's shopping list, sorted by aisle. */
  V.showAfterGenerate = function (ws) {
    const L = listRows(ws, 'week'); const rows = L.rows; const need = rows.filter((r) => r.need !== 0);
    if (!rows.length) return;
    const covered = rows.length - need.length;
    const byAisle = U.groupBy(need, (r) => r.aisle || 'pantry');
    const amt = (r) => r.family === 'text' ? U.esc(r.amountText || '') : r.amount === null ? '<span class="muted">amount not specified</span>' : N.fmtAmount(r.need, r.family, r.unit);
    const priced = need.filter((r) => r.cost).map((r) => r.cost.cost);
    UI.modal({ title: 'Your grocery list is ready', body:
      '<p class="small">' + need.length + ' item' + (need.length === 1 ? '' : 's') + ' to buy for the week of ' + U.esc(U.fmtDate(ws)) + (covered ? ' · ' + covered + ' already covered by your pantry' : '') +
      (priced.length ? ' · estimated ' + U.money(U.sum(priced)) + (priced.length < need.length ? ' for the ' + priced.length + ' items you have prices for' : '') : '') + '.</p>' +
      '<label class="check small"><input type="checkbox" data-change="g-autoshow"' + (S().settings.groceryAfterGen !== false ? ' checked' : '') + '><span>Show the grocery list every time I generate a menu</span></label>' +
      '<div class="glist-summary">' + Object.keys(D.AISLES).filter((a) => byAisle[a]).map((a) => '<h3 class="slot-h">' + D.AISLES[a] + '</h3><ul class="simple-list small">' +
        byAisle[a].sort((x, y) => x.name.localeCompare(y.name)).map((r) => '<li><b>' + U.esc(r.name) + '</b> — ' + amt(r) + '</li>').join('') + '</ul>').join('') + '</div>' +
      (L.skipped ? '<p class="small muted">' + L.skipped + ' recipe line' + (L.skipped === 1 ? ' was' : 's were') + ' left out because they read like cooking steps or nutrition text from the book, not groceries.</p>' : ''),
      footer: '<button class="btn ghost" data-close>Close</button><a class="btn primary" href="#/grocery/list/' + ws + '" data-close>Open shopping list</a>' });
  };
  SP.Grocery = { rows: listRows, showAfterGenerate: V.showAfterGenerate };
  // the summary opens from the Weekly Menu, so its toggle lives in the shared actions
  SP.Shared.actions['g-autoshow'] = (el) => SP.App.commit('Grocery list setting', (s) => { s.settings.groceryAfterGen = el.checked; }, { render: false, toast: el.checked ? 'The grocery list will show after each menu generation.' : 'Turned off. Find the list any time under Groceries & Pantry.' });
  A.print = () => window.print();
  A['g-scope'] = (el) => { ui().scope = el.value; SP.App.render(); };
  A['g-hide'] = (el) => { ui().hideHave = el.checked; SP.App.render(); };
  A['g-check'] = (el) => SP.App.commit('Grocery item', (s) => { const g = gstate(s, el.dataset.week); if (el.checked) g.items[el.dataset.key] = true; else delete g.items[el.dataset.key]; });
  A['g-uncheck'] = (el) => SP.App.commit('Unchecked all', (s) => { gstate(s, el.dataset.week).items = {}; }, { undo: true });
  A['g-custom'] = function (el) {
    UI.modal({ title: 'Add an item', size: 'small', body: '<form id="gc-form" data-submit="g-custom-save" data-week="' + el.dataset.week + '">' + UI.field('Item', 'name', '', { required: true }) + UI.field('Quantity (free text)', 'qty', '', { placeholder: 'e.g. 2 lb, 1 bag' }) + UI.field('Aisle', 'aisle', 'misc', { type: 'select', options: Object.keys(D.AISLES).map((a) => [a, D.AISLES[a]]) }) + UI.field('Price you expect ($, optional)', 'price', '', { type: 'number', min: 0, step: 0.01 }) + '</form>', footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" form="gc-form">Add</button>' });
  };
  A['g-custom-save'] = function (form) { const fd = UI.formData(form); if (!fd.name.trim()) return UI.toast('Enter an item name.', { type: 'warn' }); UI.closeModal(); SP.App.commit('Item added', (s) => { gstate(s, form.dataset.week).custom.push({ id: U.uid('gc'), name: fd.name.trim(), qty: fd.qty.trim(), aisle: fd.aisle, price: U.num(fd.price) }); }); };
  A['g-custom-del'] = (el) => SP.App.commit('Item removed', (s) => { const g = gstate(s, el.dataset.week); g.custom = g.custom.filter((c) => c.id !== el.dataset.id); delete g.items['custom|' + el.dataset.id]; }, { undo: true });
  A['g-done'] = function (el) {
    const ws = el.dataset.week; const g = S().grocery[ws] || { items: {} }; const n = Object.keys(g.items || {}).length;
    UI.modal({ title: 'Done shopping?', size: 'small', body: '<p>This clears the shopping list for this week so it doesn’t stay on your screen. You can bring it back later, and it comes back when you generate a new menu.</p>' +
      (n ? '<label class="check"><input type="checkbox" id="g-done-stock" checked><span>Add the ' + n + ' checked item' + (n === 1 ? '' : 's') + ' to my pantry first</span></label>' : ''),
      footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" data-action="g-done-ok" data-week="' + ws + '">Clear list</button>' });
  };
  A['g-done-ok'] = function (el) {
    const ws = el.dataset.week; const box = document.getElementById('g-done-stock'); const stock = box && box.checked;
    const g0 = S().grocery[ws] || { items: {} };
    const toAdd = stock ? N.aggregate(planItems(ws, 'week')).filter((r) => g0.items[r.key] && r.amount !== null).map((r) => ({ name: r.name, qty: U.round(Math.max(0, r.amount - N.pantryAmount(r)), 1), unit: r.unit || 'each', aisle: r.aisle })).filter((x) => x.qty > 0) : [];
    UI.closeModal();
    SP.App.commit('Shopping done', (s) => { toAdd.forEach((x) => addPantry(s, x)); const g = gstate(s, ws); g.done = new Date().toISOString(); g.items = {}; g.custom = []; },
      { undo: true, toast: 'List cleared' + (toAdd.length ? ' · ' + toAdd.length + ' item' + (toAdd.length === 1 ? '' : 's') + ' added to your pantry' : '') });
  };
  A['g-restore'] = (el) => SP.App.commit('List restored', (s) => { delete gstate(s, el.dataset.week).done; }, { undo: true, toast: 'Shopping list is back' });
  A['g-stock'] = async function (el) {
    const ws = el.dataset.week; const g = S().grocery[ws]; const rows = N.aggregate(planItems(ws, ui().scope));
    const toAdd = rows.filter((r) => g.items[r.key] && r.amount !== null).map((r) => ({ name: r.name, qty: U.round(Math.max(0, r.amount - N.pantryAmount(r)), 1), unit: r.unit || 'each', aisle: r.aisle })).filter((x) => x.qty > 0);
    if (!toAdd.length) return UI.toast('No checked items with measurable amounts to add.', { type: 'warn' });
    if (!(await UI.confirm('Add to pantry?', 'Adds the needed amounts of ' + toAdd.length + ' checked item(s) to your pantry so meal prep can deduct them later. Exact package sizes aren’t known — edit the pantry afterwards if you bought more.', 'Add'))) return;
    SP.App.commit('Stocked pantry', (s) => { toAdd.forEach((x) => addPantry(s, x)); }, { undo: true });
  };
  function addPantry(s, x) {
    const ex = s.pantry.find((p) => N.normName(p.name) === N.normName(x.name) && N.family(p.unit) === N.family(x.unit));
    if (ex) { const conv = convert(x.qty, x.unit, ex.unit); if (conv !== null) { ex.qty = U.round(U.num(ex.qty) + conv, 2); ex.updated = U.today(); return; } }
    s.pantry.push({ id: U.uid('pan'), name: x.name, qty: x.qty, unit: x.unit, aisle: x.aisle || 'pantry', updated: U.today() });
  }
  function convert(q, from, to) {
    const f1 = N.family(from), f2 = N.family(to); if (f1 !== f2) return null;
    if (f1 === 'mass') return q * N.MASS[N.normUnit(from)] / N.MASS[N.normUnit(to)];
    if (f1 === 'volume') return q * N.VOL[N.normUnit(from)] / N.VOL[N.normUnit(to)];
    return N.normUnit(from) === N.normUnit(to) ? q : null;
  }

  /* ---------- pantry ---------- */
  function renderPantry(body, ws) {
    const list = S().pantry.slice().sort((a, b) => (a.aisle || '').localeCompare(b.aisle || '') || a.name.localeCompare(b.name));
    body.innerHTML = '<section class="card"><div class="card-head"><h2>Pantry</h2><div class="btn-row"><button class="btn small" data-action="pan-edit">' + UI.icon('plus') + ' Add</button>' + (S().plans[ws] ? '<button class="btn small ghost" data-action="pan-deduct" data-week="' + ws + '" data-b="A">Deduct cooked Block A</button><button class="btn small ghost" data-action="pan-deduct" data-week="' + ws + '" data-b="B">Deduct cooked Block B</button>' : '') + '</div></div>' +
      '<p class="small muted">Pantry amounts reduce the shopping list. After you cook a prep block, deduct it — amounts never go below zero, and anything not matched by name is left unchanged.</p>' +
      (list.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>Item</th><th>Amount</th><th>Aisle</th><th>Updated</th><th></th></tr></thead><tbody>' + list.map((p) => '<tr' + (U.num(p.qty) === 0 ? ' class="muted"' : '') + '><td>' + U.esc(p.name) + '</td><td>' + U.fmt(p.qty, 2) + ' ' + U.esc(p.unit) + '</td><td>' + (D.AISLES[p.aisle] || '') + '</td><td class="small">' + (p.updated ? U.fmtShort(p.updated) : '') + '</td><td class="nowrap"><button class="icon-btn small" data-action="pan-edit" data-id="' + p.id + '" aria-label="Edit ' + U.attr(p.name) + '">' + UI.icon('edit') + '</button><button class="icon-btn small" data-action="pan-del" data-id="' + p.id + '" aria-label="Delete ' + U.attr(p.name) + '">' + UI.icon('trash') + '</button></td></tr>').join('') + '</tbody></table></div>' : UI.empty('Pantry is empty', 'Add staples you already have (rice, oats, spices…) so they’re subtracted from your shopping list.'));
    body.innerHTML += '</section>';
  }
  A['pan-edit'] = function (el) {
    const p = el.dataset.id ? S().pantry.find((x) => x.id === el.dataset.id) : { name: '', qty: '', unit: 'g', aisle: 'pantry' };
    UI.modal({ title: el.dataset.id ? 'Edit pantry item' : 'Add pantry item', size: 'small', body: '<form id="pan-form" data-submit="pan-save" data-id="' + (el.dataset.id || '') + '">' + UI.field('Item', 'name', p.name, { required: true, hint: 'Use the same name as in recipes (e.g. “rolled oats”) so it matches.' }) + '<div class="grid2">' + UI.field('Amount', 'qty', p.qty, { type: 'number', min: 0, step: 'any' }) + UI.field('Unit', 'unit', p.unit, { type: 'select', options: ['g', 'kg', 'oz', 'lb', 'ml', 'l', 'fl oz', 'cup', 'tbsp', 'tsp', 'each', 'can', 'slice', 'scoop'].map((u) => [u, u]) }) + '</div>' + UI.field('Aisle', 'aisle', p.aisle, { type: 'select', options: Object.keys(D.AISLES).map((a) => [a, D.AISLES[a]]) }) + '</form>', footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" form="pan-form">Save</button>' });
  };
  A['pan-save'] = function (form) {
    const fd = UI.formData(form); const q = U.num(fd.qty);
    if (!fd.name.trim()) return UI.toast('Enter a name.', { type: 'warn' });
    if (q === null || q < 0) return UI.toast('Amount must be zero or more.', { type: 'warn' });
    UI.closeModal();
    SP.App.commit('Pantry saved', (s) => { const id = form.dataset.id; const rec = { name: fd.name.trim(), qty: q, unit: fd.unit, aisle: fd.aisle, updated: U.today() }; if (id) Object.assign(s.pantry.find((x) => x.id === id), rec); else s.pantry.push(Object.assign({ id: U.uid('pan') }, rec)); });
  };
  A['pan-del'] = async (el) => { const p = S().pantry.find((x) => x.id === el.dataset.id); if (await UI.confirm('Remove ' + p.name + '?', 'It will be removed from your pantry.', 'Remove', true)) SP.App.commit('Pantry item removed', (s) => { s.pantry = s.pantry.filter((x) => x.id !== el.dataset.id); }, { undo: true }); };
  A['pan-deduct'] = async function (el) {
    const rows = N.aggregate(planItems(el.dataset.week, el.dataset.b));
    const changes = [];
    rows.forEach((row) => {
      if (row.amount === null) return; let left = row.amount;
      S().pantry.forEach((p) => {
        if (left <= 0 || N.normName(p.name) !== row.norm) return;
        const ingr = row.ingredientId ? N.ingredient(row.ingredientId) : null;
        let perUnit = null; const pf = N.family(p.unit);
        if (row.family === 'mass') perUnit = pf === 'mass' ? N.MASS[N.normUnit(p.unit)] : N.toGrams(1, p.unit, ingr).g;
        else if (row.family === 'volume' && pf === 'volume') perUnit = N.VOL[N.normUnit(p.unit)];
        else if (row.family === 'count' && pf === 'count' && N.normUnit(p.unit) === row.unit) perUnit = 1;
        if (!perUnit) return;
        const avail = U.num(p.qty) * perUnit; const use = Math.min(avail, left); left -= use;
        changes.push({ id: p.id, name: p.name, from: U.num(p.qty), to: U.round(Math.max(0, (avail - use) / perUnit), 2), unit: p.unit });
      });
    });
    if (!changes.length) return UI.toast('No pantry items match this block’s ingredients.', { type: 'warn' });
    if (!(await UI.confirm('Deduct Block ' + el.dataset.b + ' from pantry?', '<ul>' + changes.map((c) => '<li>' + U.esc(c.name) + ': ' + U.fmt(c.from, 2) + ' → ' + U.fmt(c.to, 2) + ' ' + U.esc(c.unit) + '</li>').join('') + '</ul>', 'Deduct'))) return;
    SP.App.commit('Pantry deducted', (s) => { changes.forEach((c) => { const p = s.pantry.find((x) => x.id === c.id); if (p) { p.qty = c.to; p.updated = U.today(); } }); }, { undo: true });
  };

  /* ---------- prices ---------- */
  function renderPrices(body) {
    const pr = S().prices; const keys = Object.keys(pr).sort();
    body.innerHTML = '<section class="card"><div class="card-head"><h2>My prices</h2><button class="btn small" data-action="price-edit">' + UI.icon('plus') + ' Add price</button></div>' +
      '<p class="small muted">The app never guesses store prices. Enter what you actually pay (e.g. chicken breast $11.99 per 3 lb). Recipe cost, budget estimates and the “budget” category use only these prices.</p>' +
      (keys.length ? '<table class="tbl"><thead><tr><th>Item</th><th>Price</th><th>For</th><th>Unit price</th><th>Where</th><th></th></tr></thead><tbody>' + keys.map((k) => { const p = pr[k]; return '<tr><td>' + U.esc(p.label || k) + '</td><td>' + U.money(p.price) + '</td><td>' + U.fmt(p.qty, 2) + ' ' + U.esc(p.unit) + '</td><td class="small">' + U.money(p.price / p.qty) + '/' + U.esc(p.unit) + '</td><td class="small">' + U.esc(p.source || '') + (p.date ? ' · ' + U.fmtShort(p.date) : '') + '</td><td class="nowrap"><button class="icon-btn small" data-action="price-edit" data-key="' + U.attr(k) + '" aria-label="Edit price">' + UI.icon('edit') + '</button><button class="icon-btn small" data-action="price-del" data-key="' + U.attr(k) + '" aria-label="Delete price">' + UI.icon('trash') + '</button></td></tr>'; }).join('') + '</tbody></table>' : UI.empty('No prices yet', 'Add prices for the items you buy most to see recipe and weekly costs.')) + '</section>';
  }
  A['price-edit'] = function (el) {
    const k = el.dataset.key; const p = k ? S().prices[k] : { label: '', price: '', qty: 1, unit: 'lb', source: '' };
    UI.modal({ title: k ? 'Edit price' : 'Add price', size: 'small', body: '<form id="pr-form" data-submit="price-save" data-key="' + U.attr(k || '') + '">' + UI.field('Item (as named in recipes)', 'label', p.label || k, { required: true }) + '<div class="grid3">' + UI.field('Price ($)', 'price', p.price, { type: 'number', min: 0, step: 0.01 }) + UI.field('For amount', 'qty', p.qty, { type: 'number', min: 0, step: 'any' }) + UI.field('Unit', 'unit', p.unit, { type: 'select', options: ['lb', 'oz', 'g', 'kg', 'each', 'dozen', 'fl oz', 'l', 'ml', 'cup', 'can', 'scoop', 'slice'].map((u) => [u, u]) }) + '</div>' + UI.field('Store (optional)', 'source', p.source) + '</form>', footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" form="pr-form">Save</button>' });
  };
  A['price-save'] = function (form) {
    const fd = UI.formData(form); const price = U.num(fd.price), qty = U.num(fd.qty);
    if (!fd.label.trim() || price === null || price < 0 || !qty || qty <= 0) return UI.toast('Enter an item, a price and an amount greater than zero.', { type: 'warn' });
    let unit = fd.unit, q = qty; if (unit === 'dozen') { unit = 'each'; q = qty * 12; }
    UI.closeModal();
    SP.App.commit('Price saved', (s) => { if (form.dataset.key) delete s.prices[form.dataset.key]; s.prices[N.normName(fd.label)] = { label: fd.label.trim(), price: price, qty: q, unit: unit, source: fd.source.trim(), date: U.today() }; });
  };
  A['price-del'] = (el) => SP.App.commit('Price deleted', (s) => { delete s.prices[el.dataset.key]; }, { undo: true });

  /* ---------- budget & spend ---------- */
  function renderSpend(body, ws) {
    const budget = S().profile.groceryBudget; const g = S().grocery;
    const weeks = []; for (let i = 7; i >= 0; i--) weeks.push(U.addDays(ws, -7 * i));
    const spentOf = (w) => U.sum(((g[w] || {}).spent || []).map((x) => x.amount));
    const cur = (g[ws] || {}).spent || [];
    body.innerHTML = '<div class="grid-2col"><section class="card"><h2 class="h-sm">This week</h2><div class="stats"><div class="stat"><b>' + U.money(spentOf(ws)) + '</b><span>spent</span></div><div class="stat"><b>' + U.money(budget) + '</b><span>budget</span></div><div class="stat"><b class="' + (spentOf(ws) > budget ? 'warn-text' : 'ok-text') + '">' + U.money(budget - spentOf(ws)) + '</b><span>' + (spentOf(ws) > budget ? 'over' : 'remaining') + '</span></div></div>' +
      '<form class="inline-form" data-submit="spend-add" data-week="' + ws + '"><label class="sr-only" for="sp-amt">Amount</label><input id="sp-amt" name="amount" type="number" min="0" step="0.01" placeholder="Receipt total $" required><label class="sr-only" for="sp-store">Store</label><input id="sp-store" name="store" placeholder="Store (optional)"><input name="date" type="date" value="' + U.today() + '" aria-label="Date"><button class="btn">Add receipt</button></form>' +
      (cur.length ? '<ul class="simple-list">' + cur.map((x) => '<li>' + U.fmtShort(x.date) + ' · ' + U.money(x.amount) + (x.store ? ' · ' + U.esc(x.store) : '') + ' <button class="icon-btn small" data-action="spend-del" data-week="' + ws + '" data-id="' + x.id + '" aria-label="Delete receipt">' + UI.icon('x') + '</button></li>').join('') + '</ul>' : '<p class="muted small">No receipts logged this week.</p>') +
      '<form class="inline-form" data-submit="budget-save"><label for="bud">Weekly budget $</label><input id="bud" name="budget" type="number" min="0" step="1" value="' + budget + '"><button class="btn small ghost">Save</button></form></section>' +
      '<section class="card"><h2 class="h-sm">Last 8 weeks</h2><div id="spend-chart"></div><p class="small muted">Actual spend from receipts you logged. Weeks without receipts show no bar.</p></section></div>';
    SP.Charts.bars(body.querySelector('#spend-chart'), { bars: weeks.map((w) => ({ label: U.fmtShort(w), value: spentOf(w) || null, target: budget })), yLabel: '$', aria: 'Weekly grocery spend vs budget', empty: 'No receipts logged yet.' });
  }
  A['spend-add'] = function (form) { const fd = UI.formData(form); const a = U.num(fd.amount); if (a === null || a < 0) return UI.toast('Enter an amount.', { type: 'warn' }); SP.App.commit('Receipt added', (s) => { gstate(s, form.dataset.week).spent.push({ id: U.uid('sp'), amount: a, store: fd.store.trim(), date: fd.date || U.today() }); }); };
  A['spend-del'] = (el) => SP.App.commit('Receipt removed', (s) => { const g = gstate(s, el.dataset.week); g.spent = g.spent.filter((x) => x.id !== el.dataset.id); }, { undo: true });
  A['budget-save'] = function (form) { const b = U.num(form.budget.value); if (b === null || b < 0) return UI.toast('Enter a budget.', { type: 'warn' }); SP.App.commit('Budget saved', (s) => { s.profile.groceryBudget = b; }); };

  SP.Views.grocery = V;
})(window.SP = window.SP || {});
