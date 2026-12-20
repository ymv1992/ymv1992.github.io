/* The Sculpt Project — shared view components: quick add, planned-meal status, replace meal,
   ratings & improvement flow, recipe picker, macro rescue, recipe cards & images. */
(function (SP) {
  'use strict';
  const U = SP.U, UI = SP.UI, N = SP.N, D = SP.D, E = SP.E;
  const S = () => SP.Store.state;
  const Sh = { actions: {} };
  const A = Sh.actions;
  const app = () => SP.App;

  /* ---------------- recipe visuals ---------------- */
  const imgUrls = {};
  Sh.thumb = function (r, cls) {
    const init = (r.name || '?').replace(/[^A-Za-z]/g, '').slice(0, 1).toUpperCase() || '·';
    const hue = Math.abs(Array.from(r.cuisine || r.name).reduce((a, c) => a * 31 + c.charCodeAt(0), 7)) % 5;
    return '<div class="thumb tone' + hue + ' ' + (cls || '') + '" data-img-id="' + (r.hasImage ? U.attr(r.id) : '') + '" aria-hidden="true"><span>' + init + '</span></div>';
  };
  Sh.hydrateImages = function (root) {
    root.querySelectorAll('[data-img-id]').forEach(async (el) => {
      const id = el.getAttribute('data-img-id'); if (!id) return;
      if (!imgUrls[id]) { const b = await SP.Store.getImage(id); if (!b) return; imgUrls[id] = URL.createObjectURL(b); }
      el.style.backgroundImage = 'url(' + imgUrls[id] + ')'; el.classList.add('has-img');
    });
  };
  Sh.dropImageCache = (id) => { if (imgUrls[id]) { URL.revokeObjectURL(imgUrls[id]); delete imgUrls[id]; } };
  /** "5¼ servings", "½ serving". */
  Sh.servingsNum = function (m) {
    const w = Math.floor(m + 1e-9), fr = Math.round((m - w) * 4) / 4, sym = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[fr] || '';
    return (w || !sym ? String(w) : '') + sym || U.fmt(m, 2);
  };
  Sh.servingsText = (m) => Sh.servingsNum(m) + ' serving' + (m <= 1 ? '' : 's');
  /** The book's own serving size, e.g. "1 serving = 5 Bagel Bites". */
  Sh.servingSizeNote = (r) => (r && r.servingSize ? '1 serving = ' + r.servingSize : '');
  Sh.macroLine = function (n, servings) {
    const k = servings || 1;
    if (!n || !Number.isFinite(n.kcal)) return '<span class="muted">nutrition missing</span>';
    return '<span class="macros"><b>' + U.fmt(n.kcal * k) + '</b> kcal · <b>' + U.fmt(n.p * k) + '</b>P · ' + U.fmt(n.c * k) + 'C · ' + U.fmt(n.f * k) + 'F</span>';
  };
  Sh.recipeCard = function (r) {
    const n = N.recipeNutrition(r); const tm = N.totalMinutes(r);
    const flags = (r.importFlags || []).length && r.needsReview ? UI.badge('Review import', 'warn') : '';
    return '<article class="rcard' + (r.archived ? ' archived' : '') + '"><a href="#/recipes/' + U.attr(r.id) + '" class="rcard-link" aria-label="' + U.attr(r.name) + '">' + Sh.thumb(r) + '</a>' +
      '<div class="rcard-body"><a href="#/recipes/' + U.attr(r.id) + '" class="rcard-title">' + U.esc(r.name) + '</a>' +
      '<div class="rcard-meta">' + U.esc(r.cuisine || '') + (tm.min ? ' · ' + (tm.estimated ? '~' : '') + tm.min + ' min' : '') + (r.cookbook ? ' · ' + U.esc(r.cookbook) + (r.page ? ' p.' + r.page : '') : '') + '</div>' +
      '<div class="rcard-macros">' + Sh.macroLine(n) + '<small class="muted"> /serving</small></div>' +
      '<div class="rcard-foot">' + UI.stars(r.rating, r.id, 'small') + (r.favorite ? '<span class="fav on" title="Favorite">' + UI.icon('heart') + '</span>' : '') + flags + (r.rotation && (r.rotation.excluded || (r.rotation.cooldownUntil && r.rotation.cooldownUntil >= U.today())) ? UI.badge('paused', 'muted') : '') + '</div></div></article>';
  };

  /* ---------------- quick add ---------------- */
  Sh.quickAdd = function (opts) {
    opts = opts || {};
    const date = opts.date || U.today(), slot = opts.slot || Sh.guessSlot();
    const tab = opts.tab || 'recipe';
    const slotSel = UI.field('Meal', 'slot', slot, { type: 'select', options: D.SLOTS.map((s) => [s, D.SLOT_LABEL[s]]) });
    const body = '<form id="qa-form" data-submit="qa-submit" data-date="' + date + '"' + (opts.planItemId ? ' data-plan-item="' + opts.planItemId + '"' : '') + '>' +
      (opts.planItemId ? '<p class="note">Logging what you ate <b>instead of</b> the planned meal. The planned meal will be marked “replaced”.</p>' : '') +
      '<div class="grid2">' + UI.field('Date', 'date', date, { type: 'date' }) + slotSel + '</div>' +
      UI.tabs([['recipe', 'Recipe'], ['food', 'Saved food'], ['ingredient', 'Ingredient'], ['estimate', 'Restaurant / estimate']], tab, 'qa-tab') +
      '<div id="qa-pane"></div></form>';
    UI.modal({ title: opts.planItemId ? 'Log a replacement meal' : 'Quick add', size: 'wide', body: body, footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" form="qa-form" type="submit">Add to log</button>', onOpen: () => Sh.qaPane(tab) });
  };
  Sh.guessSlot = function () { const h = new Date().getHours(); return h < 10 ? 'breakfast' : h < 14 ? 'lunch' : h < 17 ? 'snack' : 'dinner'; };
  Sh.qaPane = function (tab) {
    const pane = document.getElementById('qa-pane'); if (!pane) return;
    pane.dataset.tab = tab;
    document.querySelectorAll('#qa-form .tab').forEach((t) => { t.classList.toggle('active', t.dataset.value === tab); t.setAttribute('aria-selected', t.dataset.value === tab); });
    if (tab === 'estimate') {
      pane.innerHTML = '<div class="grid2">' + UI.field('What did you eat?', 'name', '', { required: true, placeholder: 'e.g. Chipotle bowl, chicken + rice' }) +
        UI.field('Type', 'etype', 'restaurant', { type: 'select', options: [['restaurant', 'Restaurant / takeout'], ['packaged', 'Packaged snack'], ['shake', 'Protein shake'], ['homemade', 'Homemade meal'], ['other', 'Other estimate']] }) + '</div>' +
        '<div class="grid5">' + UI.field('Calories', 'kcal', '', { type: 'number', min: 0 }) + UI.field('Protein g', 'p', '', { type: 'number', min: 0 }) + UI.field('Carbs g', 'c', '', { type: 'number', min: 0 }) + UI.field('Fat g', 'f', '', { type: 'number', min: 0 }) + UI.field('Fiber g', 'fiber', '', { type: 'number', min: 0 }) + '</div>' +
        '<p class="small muted">Leave calories blank to calculate them from macros (4/4/9). Values are stored as estimates unless you untick below.</p>' +
        UI.check('This is an estimate', 'estimated', true) + UI.check('Save as a reusable food', 'saveFood', false);
      return;
    }
    pane.innerHTML = '<label class="field"><span>Search</span><input type="search" id="qa-q" data-input="qa-search" placeholder="Type to search…" autocomplete="off"></label><div id="qa-list" class="pick-list" role="listbox"></div>' +
      '<div class="grid2">' + (tab === 'ingredient' ? UI.field('Amount (grams)', 'amount', 100, { type: 'number', min: 0 }) : UI.field('Servings', 'amount', 1, { type: 'number', min: 0, step: 0.25 })) + '<div id="qa-preview" class="preview-box muted">Choose an item</div></div><input type="hidden" name="pick" id="qa-pick">';
    Sh.qaSearch('');
    setTimeout(() => { const q = document.getElementById('qa-q'); if (q) q.focus(); }, 30);
  };
  Sh.qaSearch = function (q) {
    const pane = document.getElementById('qa-pane'); const tab = pane.dataset.tab; const list = document.getElementById('qa-list');
    const nq = U.norm(q); const hit = (s) => !nq || nq.split(' ').every((t) => U.norm(s).indexOf(t) >= 0);
    let items = [];
    if (tab === 'recipe') items = SP.Store.recipes.filter((r) => !r.archived && hit(r.name)).sort((a, b) => (b.rating - a.rating) || a.name.localeCompare(b.name)).slice(0, 40).map((r) => ({ id: r.id, label: r.name, sub: Sh.macroLine(N.recipeNutrition(r)) + ' / serving' }));
    if (tab === 'food') items = S().foods.filter((f) => hit(f.name + ' ' + f.brand)).slice(0, 40).map((f) => ({ id: f.id, label: f.name + (f.brand ? ' · ' + f.brand : ''), sub: U.esc(f.serving) + ' — ' + Sh.macroLine(f.n) }));
    if (tab === 'ingredient') items = S().ingredients.filter((i) => hit(i.name)).slice(0, 40).map((i) => ({ id: i.id, label: i.name, sub: 'per 100 g — ' + Sh.macroLine(i.per100) }));
    list.innerHTML = items.length ? items.map((x) => '<button type="button" class="pick" role="option" data-action="qa-pick" data-id="' + U.attr(x.id) + '"><span>' + U.esc(x.label) + '</span><small>' + x.sub + '</small></button>').join('') : '<p class="muted pad">' + (tab === 'recipe' && !SP.Store.recipes.length ? 'Your Recipe Vault is empty — import recipes first.' : 'No matches.') + '</p>';
  };
  Sh.qaPreview = function () {
    const pane = document.getElementById('qa-pane'); const id = document.getElementById('qa-pick').value; const amt = U.num(document.querySelector('#qa-form [name=amount]').value) || 0;
    const box = document.getElementById('qa-preview'); if (!id) return;
    let n = null;
    if (pane.dataset.tab === 'recipe') { const r = SP.Store.recipe(id); n = N.add(N.zero(), N.recipeNutrition(r), amt); }
    if (pane.dataset.tab === 'food') { const f = S().foods.find((x) => x.id === id); n = N.add(N.zero(), f.n, amt); }
    if (pane.dataset.tab === 'ingredient') { const i = N.ingredient(id); n = N.add(N.zero(), i.per100, amt / 100); }
    box.innerHTML = n ? Sh.macroLine(n) : ''; box.classList.remove('muted');
  };
  A['qa-tab'] = (el) => Sh.qaPane(el.dataset.value);
  A['qa-search'] = (el) => Sh.qaSearch(el.value);
  A['qa-pick'] = (el) => { document.querySelectorAll('#qa-list .pick').forEach((b) => b.classList.toggle('selected', b === el)); document.getElementById('qa-pick').value = el.dataset.id; Sh.qaPreview(); };
  document.addEventListener('input', (e) => { if (e.target.closest('#qa-form') && e.target.name === 'amount') Sh.qaPreview(); });
  A['qa-submit'] = function (form) {
    const fd = UI.formData(form); const tab = document.getElementById('qa-pane').dataset.tab;
    const date = U.parse(fd.date) ? fd.date : U.today(); const slot = fd.slot; const planItemId = form.dataset.planItem || null;
    let entry = null, newFood = null;
    if (tab === 'estimate') {
      const p = U.num(fd.p), c = U.num(fd.c), f = U.num(fd.f);
      let kcal = U.num(fd.kcal);
      if (!fd.name.trim()) return UI.toast('Please enter a name.', { type: 'warn' });
      if (kcal === null && p === null && c === null && f === null) return UI.toast('Enter calories or at least one macro.', { type: 'warn' });
      if ([kcal, p, c, f, U.num(fd.fiber)].some((x) => x !== null && x < 0)) return UI.toast('Values cannot be negative.', { type: 'warn' });
      if (kcal === null) kcal = N.kcal(p || 0, c || 0, f || 0);
      const n = { kcal: kcal, p: p || 0, c: c || 0, f: f || 0, fiber: U.num(fd.fiber) };
      entry = SP.Log.entry({ date: date, slot: slot, name: fd.name.trim(), kind: 'quick', subtype: fd.etype, n: n, estimated: !!fd.estimated });
      if (fd.saveFood) newFood = { id: U.uid('food'), name: fd.name.trim(), brand: '', serving: '1 serving', n: n, storage: 'cold', aisle: 'misc', tags: [fd.etype], convenience: fd.etype !== 'restaurant', allergens: [], estimated: !!fd.estimated };
    } else {
      const id = fd.pick; const amt = U.num(fd.amount);
      if (!id) return UI.toast('Choose an item from the list.', { type: 'warn' });
      if (!amt || amt <= 0) return UI.toast('Enter an amount greater than zero.', { type: 'warn' });
      if (tab === 'recipe') entry = SP.Log.fromRecipe(SP.Store.recipe(id), amt, { date: date, slot: slot });
      if (tab === 'food') entry = SP.Log.fromFood(S().foods.find((x) => x.id === id), amt, { date: date, slot: slot });
      if (tab === 'ingredient') entry = SP.Log.fromIngredient(N.ingredient(id), amt, { date: date, slot: slot });
    }
    UI.closeModal();
    app().commit('Added ' + entry.name, (s) => {
      if (planItemId) {
        const prev = SP.Log.forPlanItem(planItemId);
        if (prev && prev.status !== 'replaced') s.foodLog = s.foodLog.filter((e) => e.id !== prev.id);
        s.foodLog.push(SP.Log.entry({ date: date, slot: slot, name: Sh.planItemName(planItemId), kind: 'plan', planItemId: planItemId, status: 'replaced', n: N.zero() }));
      }
      s.foodLog.push(entry);
      if (newFood) s.foods.push(newFood);
    }, { undo: true });
  };
  A['quick-add'] = (el) => Sh.quickAdd({ date: el.dataset.date, slot: el.dataset.slot, tab: el.dataset.tab });

  /* ---------------- planned meal status ---------------- */
  Sh.findPlanItem = function (itemId) {
    for (const wk of Object.keys(S().plans)) for (const d of S().plans[wk].days) for (const s of Object.keys(d.slots)) { const it = d.slots[s].find((x) => x.id === itemId); if (it) return { plan: S().plans[wk], day: d, slot: s, item: it }; }
    return null;
  };
  Sh.planItemName = function (itemId) { const f = Sh.findPlanItem(itemId); if (!f) return 'Planned meal'; const r = f.item.recipeId && SP.Store.recipe(f.item.recipeId); const fo = f.item.foodId && S().foods.find((x) => x.id === f.item.foodId); return r ? r.name : fo ? fo.name : 'Planned meal'; };
  A['plan-status'] = async function (el) {
    const f = Sh.findPlanItem(el.dataset.item); if (!f) return UI.toast('That planned meal no longer exists.', { type: 'warn' });
    const status = el.dataset.status; let fraction = 1;
    if (status === 'partial') {
      const v = await UI.prompt('Partially eaten', 'About what fraction did you eat? (e.g. 0.5 for half)', '0.5', 'number');
      if (v === null) return; fraction = U.num(v);
      if (fraction === null || fraction <= 0 || fraction >= 1) return UI.toast('Enter a number between 0 and 1.', { type: 'warn' });
    }
    if (status === 'replaced') return Sh.quickAdd({ date: f.day.date, slot: f.slot, planItemId: f.item.id, tab: 'recipe' });
    const r = f.item.recipeId ? SP.Store.recipe(f.item.recipeId) : null; const food = f.item.foodId ? S().foods.find((x) => x.id === f.item.foodId) : null;
    if (!r && !food) return UI.toast('The planned recipe was deleted; log it with quick add instead.', { type: 'warn' });
    const extra = { date: f.day.date, slot: f.slot, planItemId: f.item.id, status: status, fraction: status === 'partial' ? fraction : status === 'consumed' ? 1 : 0 };
    const entry = r ? SP.Log.fromRecipe(r, f.item.servings, extra) : SP.Log.fromFood(food, f.item.servings, extra);
    const label = { consumed: 'Marked eaten', partial: 'Marked partially eaten', skipped: 'Marked skipped' }[status];
    app().commit(label + ': ' + entry.name, (s) => {
      s.foodLog = s.foodLog.filter((e) => e.planItemId !== f.item.id || e.kind !== 'recipe' && e.kind !== 'food' && e.kind !== 'plan');
      s.foodLog.push(entry);
    }, { undo: true });
    if (r && status === 'consumed' && !r.rating) setTimeout(() => UI.toast('How was “' + r.name + '”? Rate it in the Recipe Vault to improve future menus.', { ms: 5000 }), 600);
  };
  A['plan-unlog'] = function (el) {
    app().commit('Reset meal status', (s) => { s.foodLog = s.foodLog.filter((e) => e.planItemId !== el.dataset.item); }, { undo: true });
  };
  /** Planned-meal row used by Dashboard and Food Log. */
  Sh.planRow = function (it, date, slot) {
    const r = it.recipeId ? SP.Store.recipe(it.recipeId) : null, food = it.foodId ? S().foods.find((x) => x.id === it.foodId) : null;
    const name = r ? r.name : food ? food.name : 'Deleted item';
    const n = SP.E.itemNutrition(it); const logged = SP.Log.forPlanItem(it.id);
    const st = logged ? logged.status : null;
    const stLabel = { consumed: 'Eaten', partial: 'Partly eaten (' + Math.round((logged && logged.fraction || 0) * 100) + '%)', skipped: 'Skipped', replaced: 'Replaced' }[st] || 'Planned';
    return '<li class="plan-row st-' + (st || 'planned') + '"><div class="pr-main">' + (r ? '<a href="#/recipes/' + r.id + '">' + U.esc(name) + '</a>' : U.esc(name)) +
      '<small>' + Sh.servingsText(it.servings) + (r && r.servingSize ? ' (' + U.esc(Sh.servingSizeNote(r)) + ')' : '') + ' · ' + (n ? Sh.macroLine(n) : '') + '</small></div>' +
      '<span class="status-chip">' + stLabel + '</span><div class="pr-actions">' +
      (st ? '<button class="btn small ghost" data-action="plan-unlog" data-item="' + it.id + '" aria-label="Reset status of ' + U.attr(name) + '">' + UI.icon('undo') + '</button>' :
        '<button class="btn small" data-action="plan-status" data-status="consumed" data-item="' + it.id + '">' + UI.icon('check') + ' Eaten</button>' +
        '<button class="btn small ghost" data-action="plan-status" data-status="partial" data-item="' + it.id + '">Partial</button>' +
        '<button class="btn small ghost" data-action="plan-status" data-status="skipped" data-item="' + it.id + '">Skip</button>' +
        '<button class="btn small ghost" data-action="plan-status" data-status="replaced" data-item="' + it.id + '" title="Log something else you ate instead">Ate other</button>') +
      '<button class="btn small ghost" data-action="replace-meal" data-item="' + it.id + '" title="Swap this meal in your plan">' + UI.icon('swap') + ' Swap</button></div></li>';
  };

  /* ---------------- log entries ---------------- */
  Sh.logRow = function (e) {
    const k = N.entryFactor(e);
    return '<li class="log-row st-' + e.status + '"><div class="pr-main"><span>' + U.esc(e.name) + '</span><small>' +
      (e.kind === 'plan' ? 'planned meal replaced' : Sh.macroLine(N.add(N.zero(), e.n, k)) + (e.status === 'partial' ? ' (' + Math.round(e.fraction * 100) + '% eaten)' : '') + (e.status === 'skipped' ? ' (skipped — not counted)' : '')) +
      (e.estimated && e.kind !== 'plan' ? ' · <em>estimate</em>' : '') + (e.planItemId && e.kind !== 'plan' ? ' · from plan' : '') + '</small></div>' +
      '<div class="pr-actions"><button class="icon-btn" data-action="log-edit" data-id="' + e.id + '" aria-label="Edit ' + U.attr(e.name) + '">' + UI.icon('edit') + '</button>' +
      '<button class="icon-btn" data-action="log-delete" data-id="' + e.id + '" aria-label="Delete ' + U.attr(e.name) + '">' + UI.icon('trash') + '</button></div></li>';
  };
  A['log-delete'] = (el) => { const e = S().foodLog.find((x) => x.id === el.dataset.id); app().commit('Deleted ' + (e ? e.name : 'entry'), (s) => { s.foodLog = s.foodLog.filter((x) => x.id !== el.dataset.id); }, { undo: true }); };
  A['log-edit'] = function (el) {
    const e = S().foodLog.find((x) => x.id === el.dataset.id); if (!e) return;
    UI.modal({ title: 'Edit log entry', body: '<form id="le-form" data-submit="log-save" data-id="' + e.id + '">' + UI.field('Name', 'name', e.name) +
      '<div class="grid2">' + UI.field('Meal', 'slot', e.slot, { type: 'select', options: D.SLOTS.map((s) => [s, D.SLOT_LABEL[s]]) }) + UI.field('Status', 'status', e.status, { type: 'select', options: [['consumed', 'Eaten'], ['partial', 'Partially eaten'], ['skipped', 'Skipped'], ['replaced', 'Replaced']] }) + '</div>' +
      UI.field('Fraction eaten (partial only)', 'fraction', e.fraction, { type: 'number', min: 0, max: 1, step: 0.05 }) +
      '<p class="small muted">Nutrition for the full amount logged:</p><div class="grid5">' + UI.field('Calories', 'kcal', U.round(e.n.kcal, 1), { type: 'number' }) + UI.field('Protein', 'p', U.round(e.n.p, 1), { type: 'number' }) + UI.field('Carbs', 'c', U.round(e.n.c, 1), { type: 'number' }) + UI.field('Fat', 'f', U.round(e.n.f, 1), { type: 'number' }) + UI.field('Fiber', 'fiber', U.round(e.n.fiber, 1), { type: 'number' }) + '</div></form>',
      footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" form="le-form" type="submit">Save</button>' });
  };
  A['log-save'] = function (form) {
    const fd = UI.formData(form); const id = form.dataset.id;
    const vals = ['kcal', 'p', 'c', 'f'].map((k) => U.num(fd[k]));
    if (vals.some((v) => v === null || v < 0)) return UI.toast('Calories and macros must be numbers ≥ 0.', { type: 'warn' });
    UI.closeModal();
    app().commit('Edited entry', (s) => { const e = s.foodLog.find((x) => x.id === id); if (!e) return; e.name = fd.name; e.slot = fd.slot; e.status = fd.status; e.fraction = U.clamp(U.num(fd.fraction) || 0, 0, 1); e.n = { kcal: vals[0], p: vals[1], c: vals[2], f: vals[3], fiber: U.num(fd.fiber) }; }, { undo: true });
  };

  /* ---------------- ratings & improvement ---------------- */
  A.rate = async function (el) {
    const r = SP.Store.recipe(el.dataset.id); if (!r) return;
    const v = +el.dataset.value; const newV = r.rating === v ? 0 : v;
    await E.setRating(r, newV);
    app().render();
    UI.toast(newV ? 'Rated “' + r.name + '”: ' + D.RATING_LABEL[newV] : 'Rating cleared');
    if (newV && newV <= 2) Sh.improve(r);
  };
  Sh.improve = function (r) {
    const opts = [['modify', 'Modify recipe'], ['seasoning', 'Adjust seasoning'], ['ingredient', 'Replace an ingredient'], ['method', 'Change cooking method'], ['portion', 'Adjust portion size'], ['texture', 'Improve texture'], ['filling', 'Make it more filling'], ['faster', 'Reduce preparation time']];
    UI.modal({ title: 'Improve or retire “' + r.name + '”?', body: '<p>This recipe stays in your vault. ' + (r.rating === 1 ? '“Never again” recipes are permanently excluded from automatic planning unless you change the rating.' : '“Didn’t enjoy” recipes are left out of automatic planning, but you can still pick them manually.') + '</p>' +
      '<h3 class="h-sm">Make a better version</h3><p class="small muted">Edits are saved as a new version; the original is preserved.</p><div class="chip-row">' + opts.map((o) => '<button class="chip" data-action="improve-version" data-id="' + r.id + '" data-mode="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>' +
      '<h3 class="h-sm">Or</h3><div class="chip-row"><button class="chip" data-action="improve-similar" data-id="' + r.id + '">Find a nutritionally similar alternative</button><button class="chip" data-action="improve-pause" data-id="' + r.id + '" data-days="30">Remove from rotation for 30 days</button><button class="chip" data-action="improve-exclude" data-id="' + r.id + '">Permanently exclude from automatic planning</button></div>',
      footer: '<button class="btn ghost" data-close>Not now</button>' });
  };
  const HINTS = { modify: 'Edit anything you like.', seasoning: 'Tip: add acid (lime/lemon/vinegar), salt, heat, or fresh herbs at the end.', ingredient: 'Tip: swap the protein or a sauce for one you rate highly.', method: 'Tip: try air-frying, roasting or a hard sear instead.', portion: 'Tip: change servings or the size of the carb portion.', texture: 'Tip: add crunch (toasted seeds, crispy onions) or a creamy sauce.', filling: 'Tip: add vegetables, beans or extra lean protein for volume and fiber.', faster: 'Tip: use pre-cut veg, microwave rice, or batch-cook the protein.' };
  A['improve-version'] = async function (el) {
    const r = SP.Store.recipe(el.dataset.id); if (!r) return;
    const v = Sh.makeVersion(r, HINTS[el.dataset.mode]);
    await SP.Store.saveRecipe(v); UI.closeModal();
    app().go('recipes/' + v.id + '/edit');
    UI.toast('Created a new version. The original is unchanged.');
  };
  Sh.makeVersion = function (r, hint) {
    const v = U.clone(r);
    v.id = U.uid('rcp'); v.versionOf = r.versionOf || r.id; v.versionLabel = 'v' + (1 + SP.Store.recipes.filter((x) => x.versionOf === (r.versionOf || r.id)).length + 1);
    v.name = r.name.replace(/ \(v\d+\)$/, '') + ' (' + v.versionLabel + ')'; v.rating = 0; v.feedback = []; v.favorite = false; v.createdAt = new Date().toISOString(); v.hasImage = false;
    v.rotation = Object.assign({}, r.rotation, { excluded: false, cooldownUntil: null });
    v.personalNotes = (hint ? hint + '\n' : '') + (r.personalNotes || '');
    v.ingredients.forEach((i) => { i.id = U.uid('ri'); });
    return v;
  };
  A['improve-similar'] = function (el) {
    const r = SP.Store.recipe(el.dataset.id); const sim = E.similar(r, 6);
    UI.modal({ title: 'Similar to “' + r.name + '”', body: sim.length ? '<ul class="simple-list">' + sim.map((x) => '<li><a href="#/recipes/' + x.id + '" data-close>' + U.esc(x.name) + '</a> <small>' + Sh.macroLine(N.recipeNutrition(x)) + ' · ' + (x.rating ? x.rating + '★' : 'unrated') + '</small></li>').join('') + '</ul>' : '<p>No similar recipes found.</p>' });
  };
  A['improve-pause'] = async function (el) {
    const r = SP.Store.recipe(el.dataset.id); r.rotation.cooldownUntil = U.addDays(U.today(), +el.dataset.days); await SP.Store.saveRecipe(r);
    UI.closeModal(); app().render(); UI.toast('Paused until ' + U.fmtShort(r.rotation.cooldownUntil));
  };
  A['improve-exclude'] = async function (el) {
    const r = SP.Store.recipe(el.dataset.id); r.rotation.excluded = true; await SP.Store.saveRecipe(r);
    UI.closeModal(); app().render(); UI.toast('Excluded from automatic planning. You can still pick it manually.');
  };

  /* ---------------- replace meal (plan) ---------------- */
  A['replace-meal'] = function (el) {
    const f = Sh.findPlanItem(el.dataset.item); if (!f) return;
    const reason = el.dataset.reason || 'craving';
    const alts = E.alternatives(f.item, { date: f.day.date, slot: f.slot, dayType: f.day.dayType, commute: f.day.commute, reason: reason });
    const cur = SP.E.itemNutrition(f.item);
    UI.modal({ title: 'Swap ' + D.SLOT_LABEL[f.slot].toLowerCase() + ' — ' + U.fmtDate(f.day.date, { weekday: 'short', month: 'short', day: 'numeric' }), size: 'wide',
      body: '<p>Current: <b>' + U.esc(Sh.planItemName(f.item.id)) + '</b> ' + (cur ? Sh.macroLine(cur) : '') + '</p>' +
        '<label class="field"><span>Why are you swapping?</span><select data-change="replace-reason" data-item="' + f.item.id + '">' + Object.keys(D.REPLACE_REASONS).map((k) => '<option value="' + k + '"' + (k === reason ? ' selected' : '') + '>' + D.REPLACE_REASONS[k] + '</option>').join('') + '</select></label>' +
        '<p class="small muted">A temporary swap is not treated as a dislike — ratings only change when you rate a recipe.</p>' +
        (alts.length ? '<ul class="alt-list">' + alts.map((a) => '<li><div><b>' + U.esc(a.recipe.name) + '</b><small>' + Sh.servingsText(a.servings) + ' · ' + Sh.macroLine(a.n) + (a.note ? ' · ' + U.esc(a.note) : '') + ' · similarity ' + Math.round(a.sim * 100) + '%</small></div><button class="btn small primary" data-action="replace-apply" data-item="' + f.item.id + '" data-recipe="' + a.recipe.id + '" data-servings="' + a.servings + '" data-reason="' + reason + '">Use this</button></li>').join('') + '</ul>' : UI.empty('No eligible alternatives', 'No recipes passed your restrictions, ratings and cooldowns for this slot. Try another reason or add recipes.')) +
        '<p><button class="btn small ghost" data-action="replace-manual" data-item="' + f.item.id + '">Pick any recipe manually…</button></p>' });
  };
  A['replace-reason'] = (el) => A['replace-meal']({ dataset: { item: el.dataset.item, reason: el.value } });
  A['replace-apply'] = function (el) {
    const f = Sh.findPlanItem(el.dataset.item); if (!f) return;
    const from = f.item.recipeId;
    UI.closeModal();
    app().commit('Swapped meal', (s) => {
      const g = Sh.findPlanItem(el.dataset.item);
      g.item.recipeId = el.dataset.recipe; g.item.foodId = null; g.item.servings = +el.dataset.servings; g.item.auto = false; g.item.why = 'Swapped: ' + (D.REPLACE_REASONS[el.dataset.reason] || 'manual');
      s.replacements.push({ date: U.today(), planDate: g.day.date, slot: g.slot, from: from, to: el.dataset.recipe, reason: el.dataset.reason });
    }, { undo: true, toast: 'Meal swapped — totals, groceries and prep lists updated.' });
  };
  A['replace-manual'] = function (el) {
    const f = Sh.findPlanItem(el.dataset.item);
    Sh.pickRecipe({ slot: f.slot, title: 'Pick a replacement', onPick: (r, servings) => A['replace-apply']({ dataset: { item: el.dataset.item, recipe: r.id, servings: servings, reason: 'manual' } }) });
  };

  /* ---------------- recipe picker ---------------- */
  let pickCb = null;
  Sh.pickRecipe = function (opts) {
    pickCb = opts.onPick;
    UI.modal({ title: opts.title || 'Choose a recipe', size: 'wide', body: '<div class="grid2"><label class="field"><span>Search recipes</span><input type="search" id="rp-q" data-input="rp-search" data-slot="' + (opts.slot || '') + '" placeholder="Name, cuisine, book…"></label>' + UI.field('Servings', 'rp-serv', 1, { type: 'number', min: 0.25, step: 0.25 }) + '</div>' +
      '<label class="check"><input type="checkbox" id="rp-all" data-change="rp-search-all"' + (opts.slot ? '' : ' checked') + '><span>Show all meal types (not just ' + U.esc(opts.slot ? D.SLOT_LABEL[opts.slot].toLowerCase() : '') + ')</span></label><div id="rp-list" class="pick-list tall"></div>',
      onOpen: () => Sh.rpSearch('', opts.slot) });
  };
  Sh.rpSearch = function (q, slot) {
    const all = document.getElementById('rp-all') && document.getElementById('rp-all').checked;
    const nq = U.norm(q);
    const list = SP.Store.recipes.filter((r) => !r.archived && (!nq || nq.split(' ').every((t) => U.norm(r.name + ' ' + r.cuisine + ' ' + (r.cookbook || '')).indexOf(t) >= 0)) && (all || !slot || E.slotFits(r, slot)))
      .sort((a, b) => (b.rating - a.rating) || a.name.localeCompare(b.name)).slice(0, 60);
    document.getElementById('rp-list').innerHTML = list.length ? list.map((r) => { const bl = N.blockedReasons(r); return '<button class="pick" data-action="rp-pick" data-id="' + r.id + '"><span>' + U.esc(r.name) + (r.rating ? ' · ' + r.rating + '★' : '') + (bl.length ? ' ' + UI.badge(bl[0], 'warn') : '') + '</span><small>' + Sh.macroLine(N.recipeNutrition(r)) + ' / serving</small></button>'; }).join('') : '<p class="muted pad">No recipes match.</p>';
  };
  A['rp-search'] = (el) => Sh.rpSearch(el.value, el.dataset.slot);
  A['rp-search-all'] = () => { const q = document.getElementById('rp-q'); Sh.rpSearch(q.value, q.dataset.slot); };
  A['rp-pick'] = function (el) {
    const r = SP.Store.recipe(el.dataset.id); const sv = U.num(document.querySelector('[name="rp-serv"]').value) || 1;
    const bl = N.blockedReasons(r);
    const go = () => { UI.closeModal(); if (pickCb) pickCb(r, sv); };
    if (bl.length) UI.confirm('Restricted recipe', U.esc(r.name) + ': ' + U.esc(bl.join('; ')) + '. Add it anyway?', 'Add anyway', false).then((ok) => { if (ok) go(); });
    else go();
  };

  /* ---------------- macro rescue ---------------- */
  Sh.rescueHtml = function (date, opts) {
    opts = opts || {};
    const g = N.targetsFor(date), t = N.dayTotals(date);
    const rem = { kcal: g.kcal - t.kcal, p: g.p - t.p, c: g.c - t.c, f: g.f - t.f };
    if (rem.kcal < 60) return '<p class="muted">You are within about 60 kcal of today’s target — no rescue needed.</p>';
    const list = E.rescue(rem, { date: date, commute: opts.commute, limit: opts.limit || 6 });
    return '<p class="small">Remaining today: <b>' + U.fmt(rem.kcal) + ' kcal</b>, <b>' + U.fmt(Math.max(0, rem.p)) + ' g protein</b>, ' + U.fmt(Math.max(0, rem.c)) + ' g carbs, ' + U.fmt(Math.max(0, rem.f)) + ' g fat. Suggestions don’t need to be exact.</p>' +
      (list.length ? '<ul class="alt-list">' + list.map((x, i) => '<li><div><b>' + x.parts.map((p) => U.esc(p.c.name) + (p.m !== 1 ? ' ×' + p.m : '')).join(' + ') + '</b><small>' + Sh.macroLine(x.total) + ' · fit ' + Math.round(x.score * 100) + '%' + (x.parts.some((p) => p.c.type === 'food' && p.c.ref.estimated) ? ' · typical label values' : '') + '</small></div><button class="btn small" data-action="rescue-log" data-date="' + date + '" data-combo="' + U.attr(JSON.stringify(x.parts.map((p) => [p.c.type, p.c.ref.id, p.m]))) + '">Log</button></li>').join('') + '</ul>' : '<p class="muted">No recipes or foods fit the remaining budget. Add foods or recipes to get suggestions.</p>');
  };
  A['rescue-log'] = function (el) {
    const combo = JSON.parse(el.dataset.combo); const date = el.dataset.date;
    const entries = combo.map(([type, id, m]) => type === 'recipe' ? SP.Log.fromRecipe(SP.Store.recipe(id), m, { date: date, slot: Sh.guessSlot() }) : SP.Log.fromFood(S().foods.find((f) => f.id === id), m, { date: date, slot: 'snack' }));
    app().commit('Logged ' + entries.map((e) => e.name).join(' + '), (s) => { entries.forEach((e) => s.foodLog.push(e)); }, { undo: true });
  };

  SP.Shared = Sh;
})(window.SP = window.SP || {});
