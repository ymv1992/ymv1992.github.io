/* The Sculpt Project — Recipe Vault: library, detail, editor, import, satisfaction insights, learned preferences. */
(function (SP) {
  'use strict';
  const U = SP.U, UI = SP.UI, N = SP.N, D = SP.D, E = SP.E, Sh = SP.Shared;
  const S = () => SP.Store.state;
  const V = { title: 'Recipe Vault', actions: {} };
  const A = V.actions;
  const ui = () => (SP.App.ui.vault = SP.App.ui.vault || { q: '', cat: '', cuisine: '', book: '', rating: 'any', sort: 'rating', show: 48, review: false, archived: false });

  V.render = function (main, params) {
    const p0 = params[0] || '';
    if (p0 === 'new') return renderEditor(main, null);
    if (p0 && SP.Store.recipe(p0)) return params[1] === 'edit' ? renderEditor(main, SP.Store.recipe(p0)) : renderDetail(main, SP.Store.recipe(p0));
    if (p0 && ['import', 'insights', 'preferences'].indexOf(p0) < 0) { main.innerHTML = UI.empty('Recipe not found', 'It may have been deleted.', '<a class="btn" href="#/recipes">Back to the vault</a>'); return; }
    const tab = p0 || 'library';
    main.innerHTML = '<header class="page-head"><div><p class="eyebrow">Recipes</p><h1>Recipe Vault</h1><p class="muted">' + SP.Store.recipes.length + ' recipes · nutrition values show their source</p></div><div class="btn-row"><a class="btn primary" href="#/recipes/new">' + UI.icon('plus') + ' New recipe</a></div></header>' +
      '<nav class="tabs" aria-label="Recipe vault sections">' + [['library', 'Library'], ['import', 'Import'], ['insights', 'Meal satisfaction'], ['preferences', 'Learned preferences']].map((t) => '<a class="tab' + (t[0] === tab ? ' active' : '') + '" href="#/recipes' + (t[0] === 'library' ? '' : '/' + t[0]) + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + t[1] + '</a>').join('') + '</nav><div id="rv-body"></div>';
    const body = main.querySelector('#rv-body');
    ({ library: renderLibrary, import: renderImport, insights: renderInsights, preferences: renderPrefs })[tab](body);
  };

  /* ================= LIBRARY ================= */
  function filtered() {
    const f = ui(); const q = U.norm(f.q);
    let list = SP.Store.recipes.filter((r) => {
      if (!f.archived && r.archived) return false;
      if (f.archived && !r.archived) return false;
      if (f.review && !(r.needsReview && (r.importFlags || []).length)) return false;
      if (q && !q.split(' ').every((t) => U.norm(r.name + ' ' + r.cuisine + ' ' + (r.cookbook || '') + ' ' + (r.proteinSource || '') + ' ' + r.ingredients.map((i) => i.name).join(' ')).indexOf(t) >= 0)) return false;
      if (f.cat && !N.categories(r).has(f.cat)) return false;
      if (f.cuisine && r.cuisine !== f.cuisine) return false;
      if (f.book && r.cookbook !== f.book) return false;
      if (f.rating === 'unrated' && r.rating) return false;
      if (f.rating === 'fav' && !(r.rating >= 4 || r.favorite)) return false;
      if (f.rating === 'low' && !(r.rating && r.rating <= 2)) return false;
      if (f.rating === 'favorite' && !r.favorite) return false;
      return true;
    });
    const n = (r) => N.recipeNutrition(r);
    const sorters = { rating: (a, b) => (b.rating - a.rating) || (b.favorite - a.favorite) || a.name.localeCompare(b.name), name: (a, b) => a.name.localeCompare(b.name), protein: (a, b) => (n(b).p || 0) - (n(a).p || 0), density: (a, b) => ((n(b).p || 0) / (n(b).kcal || 1)) - ((n(a).p || 0) / (n(a).kcal || 1)), kcal: (a, b) => (n(a).kcal || 0) - (n(b).kcal || 0), recent: (a, b) => (a.createdAt < b.createdAt ? 1 : -1) };
    return list.sort(sorters[f.sort] || sorters.rating);
  }
  function renderLibrary(body) {
    const f = ui();
    if (!SP.Store.recipes.length) {
      body.innerHTML = UI.empty('Your vault is empty', 'Import your cookbook recipe pack, paste a recipe, upload a file, or create one from scratch.', '<a class="btn primary" href="#/recipes/import">Import recipes</a> <a class="btn" href="#/recipes/new">New recipe</a>');
      return;
    }
    const cuisines = Array.from(new Set(SP.Store.recipes.map((r) => r.cuisine).filter(Boolean))).sort();
    const books = Array.from(new Set(SP.Store.recipes.map((r) => r.cookbook).filter(Boolean))).sort();
    const list = filtered();
    const reviewCount = SP.Store.recipes.filter((r) => r.needsReview && (r.importFlags || []).length).length;
    body.innerHTML = '<section class="card filters"><div class="grid4">' +
      '<label class="field"><span>Search</span><input type="search" data-input="vf" data-key="q" value="' + U.attr(f.q) + '" placeholder="Name, ingredient, cuisine, book…"></label>' +
      UI.field('Cuisine', 'cuisine', f.cuisine, { type: 'select', options: [['', 'All cuisines']].concat(cuisines.map((c) => [c, c])) }).replace('<select', '<select data-change="vf" data-key="cuisine"') +
      UI.field('Cookbook', 'book', f.book, { type: 'select', options: [['', 'All sources']].concat(books.map((c) => [c, c])) }).replace('<select', '<select data-change="vf" data-key="book"') +
      '<div class="grid2">' + UI.field('Rating', 'rating', f.rating, { type: 'select', options: [['any', 'Any'], ['fav', '4–5★ / favorites'], ['favorite', '♥ Favorites'], ['unrated', 'Haven’t tried'], ['low', '1–2★']] }).replace('<select', '<select data-change="vf" data-key="rating"') +
      UI.field('Sort', 'sort', f.sort, { type: 'select', options: [['rating', 'Rating'], ['name', 'Name'], ['protein', 'Most protein'], ['density', 'Protein per calorie'], ['kcal', 'Fewest calories'], ['recent', 'Recently added']] }).replace('<select', '<select data-change="vf" data-key="sort"') + '</div></div>' +
      '<div class="chip-row" role="group" aria-label="Category">' + '<button class="chip' + (!f.cat ? ' on' : '') + '" data-action="vcat" data-value="">All</button>' + D.CATEGORIES.map((c) => '<button class="chip' + (f.cat === c[0] ? ' on' : '') + '" data-action="vcat" data-value="' + c[0] + '" aria-pressed="' + (f.cat === c[0]) + '">' + c[1] + '</button>').join('') + '</div>' +
      '<div class="chip-row small">' + (reviewCount ? '<label class="check"><input type="checkbox" data-change="vf-bool" data-key="review"' + (f.review ? ' checked' : '') + '><span>Needs review only (' + reviewCount + ')</span></label>' : '') + '<label class="check"><input type="checkbox" data-change="vf-bool" data-key="archived"' + (f.archived ? ' checked' : '') + '><span>Show archived</span></label></div></section>' +
      '<p class="muted small">' + list.length + ' recipe' + (list.length === 1 ? '' : 's') + '. Categories like “glute fuel” and “budget” are derived from each recipe’s nutrition, cost and time. Cost-based filters need prices entered under Groceries.</p>' +
      (list.length ? '<div class="rgrid">' + list.slice(0, f.show).map(Sh.recipeCard).join('') + '</div>' + (list.length > f.show ? '<p class="center"><button class="btn" data-action="vmore">Show more (' + (list.length - f.show) + ' remaining)</button></p>' : '') : UI.empty('No matches', 'Try clearing a filter.'));
    Sh.hydrateImages(body);
  }
  const rerenderKeepFocus = (sel) => { const a = document.activeElement; const pos = a && a.selectionStart; SP.App.render(); const n = document.querySelector(sel); if (n) { n.focus(); if (pos !== null && pos !== undefined && n.setSelectionRange) n.setSelectionRange(pos, pos); } };
  A.vf = U.debounce((el) => { ui()[el.dataset.key] = el.value; ui().show = 48; rerenderKeepFocus('[data-key="' + el.dataset.key + '"]'); }, 200);
  A['vf-bool'] = (el) => { ui()[el.dataset.key] = el.checked; SP.App.render(); };
  A.vcat = (el) => { ui().cat = el.dataset.value; ui().show = 48; SP.App.render(); };
  A.vmore = () => { ui().show += 48; SP.App.render(); };

  /* ================= DETAIL ================= */
  function renderDetail(main, r) {
    const sc = SP.App.ui.scale && SP.App.ui.scale.id === r.id ? SP.App.ui.scale : (SP.App.ui.scale = { id: r.id, mode: 'servings', value: r.servings, extra: '' });
    const res = N.scaleFactor(r, sc.mode, sc.value, sc.extra);
    const per = N.recipeNutrition(r); const cats = N.categories(r); const tm = N.totalMinutes(r); const cost = N.costPerServing(r);
    const blocked = N.blockedReasons(r); const cons = E.consumption()[r.id];
    const portionMult = res.portionMult || 1;
    const versions = SP.Store.recipes.filter((x) => x.id !== r.id && (x.versionOf === r.id || (r.versionOf && (x.id === r.versionOf || x.versionOf === r.versionOf))));
    const rot = r.rotation;
    const url = U.safeUrl(r.sourceUrl);
    main.innerHTML = '<a href="#/recipes" class="back">‹ Recipe Vault</a>' +
      '<header class="recipe-head">' + Sh.thumb(r, 'hero-thumb') + '<div class="rh-body"><p class="eyebrow">' + U.esc(r.cuisine || '') + (r.versionLabel ? ' · version ' + U.esc(r.versionLabel) : '') + '</p><h1>' + U.esc(r.name) + '</h1>' +
      (r.description ? '<p>' + U.esc(r.description) + '</p>' : '') +
      '<p class="muted small">' + [r.cookbook ? 'From <b>' + U.esc(r.cookbook) + '</b>' + (r.page ? ', page ' + r.page : '') : '', r.author ? 'by ' + U.esc(r.author) : '', url ? '<a href="' + U.attr(url) + '" target="_blank" rel="noopener noreferrer">source link</a>' : ''].filter(Boolean).join(' · ') + '</p>' +
      '<div class="rh-row">' + UI.stars(r.rating, r.id) + '<span class="muted small">' + D.RATING_LABEL[r.rating || 0] + '</span><button class="fav' + (r.favorite ? ' on' : '') + '" data-action="fav" data-id="' + r.id + '" aria-pressed="' + r.favorite + '" aria-label="Favorite">' + UI.icon('heart') + '</button></div>' +
      '<div class="chip-row small">' + Array.from(cats).map((c) => { const m = D.CATEGORIES.find((x) => x[0] === c); return m ? UI.badge(m[1]) : ''; }).join('') + '</div>' +
      (blocked.length ? '<p class="warn-text">' + UI.icon('info') + ' ' + U.esc(blocked.join('; ')) + ' — excluded from automatic planning.</p>' : '') +
      (r.needsReview && (r.importFlags || []).length ? '<div class="note warn"><b>Imported from PDF — please review.</b><ul>' + r.importFlags.map((x) => '<li>' + U.esc(x) + '</li>').join('') + '</ul><button class="btn small" data-action="mark-reviewed" data-id="' + r.id + '">Mark as reviewed</button></div>' : '') +
      '<div class="btn-row"><a class="btn small" href="#/recipes/' + r.id + '/edit">' + UI.icon('edit') + ' Edit</a><button class="btn small ghost" data-action="new-version" data-id="' + r.id + '">Save as new version</button><button class="btn small ghost" data-action="add-to-plan" data-id="' + r.id + '">' + UI.icon('calendar') + ' Add to menu</button><button class="btn small ghost" data-action="log-recipe" data-id="' + r.id + '">' + UI.icon('check') + ' Log as eaten</button>' +
      '<label class="btn small ghost file-btn">' + UI.icon('camera') + ' Photo<input type="file" accept="image/*" data-change="recipe-photo" data-id="' + r.id + '" class="sr-only"></label>' + (r.hasImage ? '<button class="btn small ghost" data-action="recipe-photo-del" data-id="' + r.id + '">Remove photo</button>' : '') +
      '<button class="btn small ghost" data-action="archive" data-id="' + r.id + '">' + (r.archived ? 'Unarchive' : 'Archive') + '</button><button class="btn small danger-ghost" data-action="recipe-del" data-id="' + r.id + '">' + UI.icon('trash') + ' Delete</button></div></div></header>' +

      '<div class="grid-2col"><section class="card"><div class="card-head"><h2>Nutrition per serving</h2>' + UI.badge(N.sourceLabel[per.source] || per.source, per.source === 'book' ? 'ok' : 'muted') + '</div>' +
      '<div class="macro-tiles"><div><b>' + U.fmt(per.kcal) + '</b><span>kcal</span></div><div><b>' + U.fmt(per.p, 1) + '</b><span>protein g</span></div><div><b>' + U.fmt(per.c, 1) + '</b><span>carbs g</span></div><div><b>' + U.fmt(per.f, 1) + '</b><span>fat g</span></div><div><b>' + U.fmt(per.fiber, 1) + '</b><span>fiber g</span></div></div>' +
      (per.missing && per.missing.length ? '<p class="warn-text small">Incomplete calculation — not included: ' + U.esc(per.missing.join('; ')) + '</p>' : '') +
      (r.altNutrition && r.altNutrition.length ? '<p class="small muted">The book also lists: ' + r.altNutrition.map((a) => U.fmt(a.kcal) + ' kcal / ' + U.fmt(a.p) + ' P / ' + U.fmt(a.c) + ' C / ' + U.fmt(a.f) + ' F').join('; ') + ' (e.g. with/without toppings).</p>' : '') +
      '<p class="small">Recipe makes <b>' + U.fmt(r.servings, 2) + '</b> serving' + (r.servings === 1 ? '' : 's') + (r.servingSize ? ' · serving size: ' + U.esc(r.servingSize) : '') + (per.servingG ? ' · ≈' + U.fmt(per.servingG) + ' g' : '') + '. Whole recipe: ' + U.fmt(per.kcal * r.servings) + ' kcal, ' + U.fmt(per.p * r.servings) + ' g protein.</p>' +
      '<p class="small">Protein density: <b>' + (per.kcal ? U.fmt(per.p * 4 / per.kcal * 100) : '—') + '%</b> of calories · Cost: ' + (cost.cost !== null ? U.money(cost.cost) + '/serving' + (cost.complete ? '' : ' (partial — ' + cost.priced + '/' + cost.needed + ' ingredients priced)') : '<span class="muted">add ingredient prices under Groceries</span>') + ' · Time: ' + (tm.min ? (tm.estimated ? '~' : '') + tm.min + ' min' + (tm.estimated ? ' (estimated from step timings)' : '') : 'not listed') + '</p></section>' +

      '<section class="card"><h2 class="h-sm">Scale this recipe</h2><form class="grid3" data-submit="scale" data-id="' + r.id + '">' +
      UI.field('Scale by', 'mode', sc.mode, { type: 'select', options: [['servings', 'Number of servings (batch)'], ['ingredient', 'Ingredient amount'], ['protein', 'Protein per portion (g)'], ['calories', 'Calorie allowance (kcal)']] }) +
      UI.field(sc.mode === 'servings' ? 'Servings' : sc.mode === 'protein' ? 'Protein (g)' : sc.mode === 'calories' ? 'Calories' : 'New amount (recipe’s unit)', 'value', sc.value, { type: 'number', min: 0 }) +
      (sc.mode === 'ingredient' ? UI.field('Ingredient', 'extra', sc.extra, { type: 'select', options: r.ingredients.filter((l) => Number.isFinite(U.num(l.qty))).map((l) => [l.id, N.fmtLine(l)]) }) : '<div></div>') +
      '<div><button class="btn small">Apply</button> <button type="button" class="btn small ghost" data-action="scale-reset" data-id="' + r.id + '">Reset</button></div></form>' +
      (res.note ? '<p class="note">' + U.esc(res.note) + (res.portionMult ? ' That portion: ' + Sh.macroLine(N.add(N.zero(), per, res.portionMult)) : '') + '</p>' : '') +
      (res.factor !== 1 ? '<p class="note">Batch ×' + U.fmt(res.factor, 2) + ' → ' + U.fmt(res.portions, 2) + ' servings. Batch total: ' + Sh.macroLine(N.add(N.zero(), per, res.portions)) + '. Per serving stays ' + U.fmt(per.kcal) + ' kcal.</p>' : '') +
      '<p class="small muted">Volume units are not converted to weight unless the ingredient has a density; “oz” means weight ounces and “fl oz” means fluid ounces.</p></section></div>' +

      '<div class="grid-2col"><section class="card"><div class="card-head"><h2>Ingredients</h2>' + (res.factor !== 1 ? UI.badge('scaled ×' + U.fmt(res.factor, 2)) : '') + '</div>' +
      (r.ingredients.length ? groupLines(r, res.factor) : '<p class="muted">No ingredients listed.</p>') + '</section>' +
      '<section class="card"><h2 class="h-sm">Instructions</h2>' + (r.instructions.length ? '<ol class="steps">' + r.instructions.map((s) => '<li>' + U.esc(s) + '</li>').join('') + '</ol>' : '<p class="muted">No instructions.</p>') +
      (r.tips && r.tips.length ? '<h3 class="h-sm">Notes from the source</h3><ul class="small">' + r.tips.map((t) => '<li>' + U.esc(t) + '</li>').join('') + '</ul>' : '') +
      '<h3 class="h-sm">Storage</h3><p class="small">Fridge: ' + (r.fridgeDays ? 'up to ' + r.fridgeDays + ' days' : 'not specified (general guidance: cooked meals 3–4 days)') + ' · Freezer: ' + (r.freezer === true ? 'yes' : r.freezer === false ? 'not recommended' : 'not specified') + (r.reheat ? ' · Reheat: ' + U.esc(r.reheat) : '') + '</p>' +
      '<p class="small">Portable: ' + (r.storage.portable ? 'yes' : 'no') + ' · Microwave-friendly: ' + (r.storage.microwave ? 'yes' : 'no') + ' · Good cold: ' + (r.storage.eatCold ? 'yes' : 'no') + (r.storage.inferred ? ' <small class="muted">(guessed from the title — edit to confirm)</small>' : '') + '</p>' +
      (r.personalNotes ? '<h3 class="h-sm">My notes</h3><p class="prewrap">' + U.esc(r.personalNotes) + '</p>' : '') + '</section></div>' +

      '<div class="grid-2col"><section class="card"><h2 class="h-sm">Rotation &amp; cooldown</h2><p class="small muted">' + (cons ? 'Last eaten ' + U.fmtDate(cons.last) + ' · ' + cons.count28 + '× in 28 days · ' + cons.total + '× total.' : 'Not logged as eaten yet.') + '</p>' +
      '<form data-submit="rotation-save" data-id="' + r.id + '">' + UI.field('How often', 'frequency', rot.frequency, { type: 'select', options: [['auto', 'Automatic (default cooldown ' + S().settings.defaultCooldownDays + ' days)'], ['weekly', 'Eat this every week'], ['biweekly', 'Every other week'], ['monthly', 'Once a month']] }) +
      '<div class="chip-row">' + UI.check('Allow repeats within a meal-prep block', 'allowBlockRepeat', rot.allowBlockRepeat !== false) + UI.check('Prevent repeats in consecutive weeks', 'preventConsecutiveWeeks', rot.preventConsecutiveWeeks) + UI.check('Only on commute days', 'commuteOnly', rot.commuteOnly) + UI.check('Exclude from automatic planning', 'excluded', rot.excluded) + '</div>' +
      '<fieldset><legend>Only on these training days (none = any)</legend><div class="chip-row">' + Object.keys(D.DAY_TYPES).map((k) => UI.check(D.DAY_SHORT[k], 'dayTypes', (rot.dayTypes || []).indexOf(k) >= 0, k, true)).join('') + '</div></fieldset>' +
      '<fieldset><legend>Only in these seasons (none = any)</legend><div class="chip-row">' + ['spring', 'summer', 'fall', 'winter'].map((k) => UI.check(U.cap(k), 'seasons', (rot.seasons || []).indexOf(k) >= 0, k, true)).join('') + '</div></fieldset>' +
      '<div class="btn-row"><button class="btn small">Save rotation</button>' + [7, 14, 30, 90].map((d) => '<button type="button" class="btn small ghost" data-action="pause" data-id="' + r.id + '" data-days="' + d + '">Pause ' + d + 'd</button>').join('') + (rot.cooldownUntil && rot.cooldownUntil >= U.today() ? '<button type="button" class="btn small ghost" data-action="pause" data-id="' + r.id + '" data-days="0">Resume now (paused until ' + U.fmtShort(rot.cooldownUntil) + ')</button>' : '') + '</div></form></section>' +

      '<section class="card"><div class="card-head"><h2>Feedback</h2><button class="btn small" data-action="feedback" data-id="' + r.id + '">Add feedback</button></div>' +
      (r.feedback.length ? '<ul class="fb-list">' + r.feedback.slice().reverse().map((f) => '<li><b>' + U.fmtDate(f.date) + '</b>' + (f.rating ? ' · ' + f.rating + '★' : '') + (f.again ? ' · would eat again: ' + f.again : '') + '<br><small>' + D.FEEDBACK_DIMS.filter((d) => f[d[0]]).map((d) => d[1] + ' ' + f[d[0]] + '/5').join(' · ') + '</small>' + (f.tags && f.tags.length ? '<div class="chip-row small">' + f.tags.map((t) => UI.badge(t)).join('') + '</div>' : '') + (f.notes ? '<p class="small">' + U.esc(f.notes) + '</p>' : '') + (f.suggestions ? '<p class="small"><i>Try next time:</i> ' + U.esc(f.suggestions) + '</p>' : '') + '</li>').join('') + '</ul>' : '<p class="muted small">No feedback yet. Detailed feedback (satiety, reheating, portability…) helps the menu generator learn what works for you.</p>') +
      (r.rating && r.rating <= 2 ? '<button class="btn small ghost" data-action="improve" data-id="' + r.id + '">Improve or replace this recipe…</button>' : '') +
      (versions.length ? '<h3 class="h-sm">Versions</h3><ul class="simple-list">' + versions.map((v) => '<li><a href="#/recipes/' + v.id + '">' + U.esc(v.name) + '</a> ' + (v.rating ? v.rating + '★' : '') + '</li>').join('') + '</ul>' : '') +
      (r.alsoIn && r.alsoIn.length ? '<p class="small muted">Also appears in: ' + r.alsoIn.map((x) => U.esc(x.cookbook) + ' p.' + x.page).join('; ') + '</p>' : '') + '</section></div>';
    Sh.hydrateImages(main);
  }
  function groupLines(r, factor) {
    const groups = U.groupBy(r.ingredients, (l) => l.section || '');
    return Object.keys(groups).map((sec) => (sec ? '<h3 class="slot-h">' + U.esc(sec) + '</h3>' : '') + '<ul class="ing-list">' + groups[sec].map((l) => {
      const ing = l.ingredientId ? N.ingredient(l.ingredientId) : null;
      return '<li><span>' + U.esc(N.fmtLine(l, factor)) + '</span>' + (ing ? '<small class="muted" title="Linked to the ingredient database">↳ ' + U.esc(ing.name) + '</small>' : '') + '</li>';
    }).join('') + '</ul>').join('');
  }
  A.scale = function (form) {
    const fd = UI.formData(form); const v = U.num(fd.value);
    if (v === null || v <= 0) return UI.toast('Enter a positive number.', { type: 'warn' });
    SP.App.ui.scale = { id: form.dataset.id, mode: fd.mode, value: v, extra: fd.extra || '' };
    SP.App.render();
  };
  document.addEventListener('change', (e) => { if (e.target.name === 'mode' && e.target.closest('form[data-submit="scale"]')) { const f = e.target.form; const r = SP.Store.recipe(f.dataset.id); SP.App.ui.scale = { id: r.id, mode: e.target.value, value: e.target.value === 'servings' ? r.servings : e.target.value === 'protein' ? 40 : e.target.value === 'calories' ? 400 : (r.ingredients.find((l) => Number.isFinite(U.num(l.qty))) || {}).qty || 1, extra: (r.ingredients.find((l) => Number.isFinite(U.num(l.qty))) || {}).id || '' }; SP.App.render(); } });
  A['scale-reset'] = (el) => { SP.App.ui.scale = null; SP.App.render(); };
  A.fav = async (el) => { const r = SP.Store.recipe(el.dataset.id); r.favorite = !r.favorite; await SP.Store.saveRecipe(r); SP.App.render(); };
  A['mark-reviewed'] = async (el) => { const r = SP.Store.recipe(el.dataset.id); r.needsReview = false; await SP.Store.saveRecipe(r); SP.App.render(); UI.toast('Marked as reviewed'); };
  A.archive = async (el) => { const r = SP.Store.recipe(el.dataset.id); r.archived = !r.archived; await SP.Store.saveRecipe(r); SP.App.render(); UI.toast(r.archived ? 'Archived — hidden from the library and planning' : 'Unarchived'); };
  A['recipe-del'] = async function (el) {
    const r = SP.Store.recipe(el.dataset.id);
    const planned = Object.values(S().plans).some((p) => p.days.some((d) => Object.values(d.slots).some((s) => s.some((it) => it.recipeId === r.id))));
    if (!(await UI.confirm('Delete “' + r.name + '”?', 'This permanently removes the recipe, its photo, ratings and feedback. Past food-log entries keep their nutrition.' + (planned ? ' It is used in a weekly menu; those slots will show “Deleted item”.' : '') + ' Consider archiving instead.'))) return;
    await SP.Store.deleteRecipes([r.id]); Sh.dropImageCache(r.id);
    SP.App.go('recipes'); UI.toast('Recipe deleted');
  };
  A['new-version'] = async (el) => { const v = Sh.makeVersion(SP.Store.recipe(el.dataset.id), ''); await SP.Store.saveRecipe(v); SP.App.go('recipes/' + v.id + '/edit'); UI.toast('New version created — the original is preserved.'); };
  A.improve = (el) => Sh.improve(SP.Store.recipe(el.dataset.id));
  A.pause = async (el) => { const r = SP.Store.recipe(el.dataset.id); const d = +el.dataset.days; r.rotation.cooldownUntil = d ? U.addDays(U.today(), d) : null; await SP.Store.saveRecipe(r); SP.App.render(); UI.toast(d ? 'Paused for ' + d + ' days' : 'Back in rotation'); };
  A['rotation-save'] = async function (form) {
    const fd = UI.formData(form); const r = SP.Store.recipe(form.dataset.id);
    Object.assign(r.rotation, { frequency: fd.frequency, allowBlockRepeat: fd.allowBlockRepeat, preventConsecutiveWeeks: fd.preventConsecutiveWeeks, commuteOnly: fd.commuteOnly, excluded: fd.excluded, dayTypes: fd.dayTypes || [], seasons: fd.seasons || [] });
    await SP.Store.saveRecipe(r); SP.App.render(); UI.toast('Rotation settings saved');
  };
  A['recipe-photo'] = async function (el) {
    const file = el.files && el.files[0]; if (!file) return;
    if (!/^image\//.test(file.type)) return UI.toast('Please choose an image file.', { type: 'warn' });
    if (!SP.Store.idbOk) return UI.toast('Photos need IndexedDB, which is unavailable in this browser mode.', { type: 'warn' });
    const blob = await U.resizeImage(file, 900, 0.8);
    const r = SP.Store.recipe(el.dataset.id);
    await SP.Store.putImage(r.id, blob); r.hasImage = true; await SP.Store.saveRecipe(r); Sh.dropImageCache(r.id);
    SP.App.render(); UI.toast('Photo saved on this device');
  };
  A['recipe-photo-del'] = async (el) => { const r = SP.Store.recipe(el.dataset.id); await SP.Store.deleteImage(r.id); r.hasImage = false; await SP.Store.saveRecipe(r); Sh.dropImageCache(r.id); SP.App.render(); };
  A['log-recipe'] = function (el) {
    const r = SP.Store.recipe(el.dataset.id);
    UI.modal({ title: 'Log “' + r.name + '”', size: 'small', body: '<form id="lr-form" data-submit="log-recipe-save" data-id="' + r.id + '">' + UI.field('Date', 'date', U.today(), { type: 'date' }) + UI.field('Meal', 'slot', Sh.guessSlot(), { type: 'select', options: D.SLOTS.map((s) => [s, D.SLOT_LABEL[s]]) }) + UI.field('Servings eaten', 'servings', 1, { type: 'number', min: 0.25, step: 0.25 }) + '</form>', footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit" form="lr-form">Log</button>' });
  };
  A['log-recipe-save'] = function (form) {
    const fd = UI.formData(form); const sv = U.num(fd.servings); if (!sv || sv <= 0 || !U.parse(fd.date)) return UI.toast('Check the date and servings.', { type: 'warn' });
    UI.closeModal(); SP.App.commit('Logged', (s) => { s.foodLog.push(SP.Log.fromRecipe(SP.Store.recipe(form.dataset.id), sv, { date: fd.date, slot: fd.slot })); }, { undo: true });
  };
  A['add-to-plan'] = function (el) {
    const r = SP.Store.recipe(el.dataset.id);
    UI.modal({ title: 'Add to weekly menu', size: 'small', body: '<form id="ap-form" data-submit="add-to-plan-save" data-id="' + r.id + '">' + UI.field('Date', 'date', U.today(), { type: 'date' }) + UI.field('Meal', 'slot', (r.mealTypes || [])[0] === 'breakfast' ? 'breakfast' : 'dinner', { type: 'select', options: D.SLOTS.map((s) => [s, D.SLOT_LABEL[s]]) }) + UI.field('Servings', 'servings', 1, { type: 'number', min: 0.25, step: 0.25 }) + UI.check('Lock (keep when regenerating)', 'locked', true) + '</form>', footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit" form="ap-form">Add</button>' });
  };
  A['add-to-plan-save'] = function (form) {
    const fd = UI.formData(form); const sv = U.num(fd.servings); if (!sv || sv <= 0 || !U.parse(fd.date)) return UI.toast('Check the date and servings.', { type: 'warn' });
    UI.closeModal();
    SP.App.commit('Added to menu', (s) => { const p = SP.Plan.ensure(s, U.weekStart(fd.date)); const d = p.days.find((x) => x.date === fd.date); d.slots[fd.slot].push(E.newItem(form.dataset.id, sv, { locked: !!fd.locked, why: 'Added manually' })); }, { undo: true, toast: 'Added to ' + U.fmtDate(fd.date, { weekday: 'long' }) });
  };
  A.feedback = function (el) {
    const r = SP.Store.recipe(el.dataset.id);
    UI.modal({ title: 'How was “' + r.name + '”?', size: 'wide', body: '<form id="fb-form" data-submit="feedback-save" data-id="' + r.id + '"><fieldset><legend>Overall rating</legend><div class="chip-row">' + [5, 4, 3, 2, 1].map((i) => '<label class="check"><input type="radio" name="rating" value="' + i + '"' + (r.rating === i ? ' checked' : '') + '><span>' + i + '★ ' + D.RATING_LABEL[i] + '</span></label>').join('') + '</div></fieldset>' +
      '<p class="small muted">Optional details (1 = poor, 5 = excellent):</p><div class="grid3">' + D.FEEDBACK_DIMS.map((d) => UI.scale(d[1], d[0], null, 1, 5)).join('') + '</div>' +
      '<fieldset><legend>Would you eat it again?</legend><div class="chip-row">' + [['yes', 'Yes'], ['maybe', 'Maybe'], ['no', 'No']].map((o) => '<label class="check"><input type="radio" name="again" value="' + o[0] + '"><span>' + o[1] + '</span></label>').join('') + '</div></fieldset>' +
      '<fieldset><legend>Quick tags</legend><div class="chip-row">' + D.FEEDBACK_TAGS.map((t) => UI.check(t, 'tags', false, t, true)).join('') + '</div></fieldset>' +
      UI.field('Notes', 'notes', '', { type: 'textarea' }) + UI.field('Suggested modifications', 'suggestions', '', { type: 'textarea', rows: 2 }) + '</form>',
      footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit" form="fb-form">Save feedback</button>' });
  };
  A['feedback-save'] = async function (form) {
    const fd = UI.formData(form); const r = SP.Store.recipe(form.dataset.id);
    const fb = { rating: U.num(fd.rating) || 0, again: fd.again || '', tags: fd.tags || [], notes: fd.notes.trim(), suggestions: fd.suggestions.trim() };
    D.FEEDBACK_DIMS.forEach((d) => { fb[d[0]] = U.num(fd[d[0]]); });
    UI.closeModal();
    await E.addFeedback(r, fb);
    E.learnPreferences(); SP.Store.save();
    SP.App.render(); UI.toast('Feedback saved');
    if (fb.rating && fb.rating <= 2) Sh.improve(r);
  };

  /* ================= EDITOR ================= */
  function blankRecipe() {
    return SP.Store.normalizeRecipe({ id: U.uid('rcp'), name: '', cuisine: '', description: '', servings: 4, ingredients: [{ id: U.uid('ri'), name: '', qty: null, unit: 'g', section: '' }], instructions: [], nutritionMode: 'calculated', nutrition: {}, mealTypes: ['lunch', 'dinner'], origin: 'manual', storage: { portable: false, microwave: false, eatCold: false, inferred: false } });
  }
  function renderEditor(main, r) {
    const st = SP.App.ui;
    if (!st.edit || st.edit.id !== (r ? r.id : st.edit.id) || (!r && st.edit.existing)) st.edit = r ? Object.assign(U.clone(r), { existing: true }) : blankRecipe();
    const e = st.edit; const ingOpts = [['', '— not linked —']].concat(S().ingredients.slice().sort((a, b) => a.name.localeCompare(b.name)).map((i) => [i.id, i.name]));
    const calc = N.recipeNutrition(Object.assign({}, e, { nutritionMode: 'calculated' }));
    main.innerHTML = '<a href="' + (r ? '#/recipes/' + r.id : '#/recipes') + '" class="back">‹ Back</a><header class="page-head"><div><h1>' + (r ? 'Edit recipe' : 'New recipe') + '</h1></div></header>' +
      '<form id="ed-form" data-submit="ed-save" class="editor">' +
      '<section class="card"><h2 class="h-sm">Basics</h2><div class="grid2">' + UI.field('Recipe name', 'name', e.name, { required: true }) + UI.field('Cuisine', 'cuisine', e.cuisine) + '</div>' + UI.field('Description', 'description', e.description, { type: 'textarea', rows: 2 }) +
      '<div class="grid4">' + UI.field('Prep time (min)', 'prepMin', e.prepMin, { type: 'number', min: 0 }) + UI.field('Cook time (min)', 'cookMin', e.cookMin, { type: 'number', min: 0 }) + UI.field('Total servings', 'servings', e.servings, { type: 'number', min: 0.25, required: true }) + UI.field('Serving weight (g)', 'servingWeightG', e.servingWeightG, { type: 'number', min: 0 }) + '</div>' +
      '<fieldset><legend>Meal types</legend><div class="chip-row">' + [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snack'], ['dessert', 'Dessert'], ['component', 'Sauce / component']].map((m) => UI.check(m[1], 'mealTypes', e.mealTypes.indexOf(m[0]) >= 0, m[0], true)).join('') + '</div></fieldset>' +
      '<fieldset><legend>Extra categories</legend><div class="chip-row">' + D.CATEGORIES.filter((c) => ['breakfast', 'lunch', 'dinner', 'snack', 'dessert', 'component'].indexOf(c[0]) < 0).map((c) => UI.check(c[1], 'tags', e.tags.indexOf(c[0]) >= 0, c[0], true)).join('') + '</div><p class="small muted">Nutrition-, time- and cost-based categories are also added automatically.</p></fieldset>' +
      '<div class="grid3">' + UI.field('Main protein', 'proteinSource', e.proteinSource) + UI.field('Flavor', 'flavor', e.flavor || 'savory', { type: 'select', options: [['savory', 'Savory'], ['sweet', 'Sweet']] }) + UI.field('Traits (comma-separated)', 'traits', (e.traits || []).join(', '), { placeholder: 'spicy, creamy, crispy' }) + '</div></section>' +
      '<section class="card"><h2 class="h-sm">Source</h2><div class="grid4">' + UI.field('Source URL', 'sourceUrl', e.sourceUrl, { type: 'url' }) + UI.field('Cookbook', 'cookbook', e.cookbook) + UI.field('Author', 'author', e.author) + UI.field('Page', 'page', e.page, { type: 'number', min: 0 }) + '</div></section>' +
      '<section class="card"><div class="card-head"><h2>Ingredients</h2><button type="button" class="btn small" data-action="ed-add-ing">' + UI.icon('plus') + ' Add ingredient</button></div><p class="small muted">Link lines to the ingredient database to calculate nutrition. Use the right form (raw vs cooked, dry vs prepared).</p>' +
      '<div class="ing-edit">' + e.ingredients.map((l, i) => '<div class="ing-row" data-idx="' + i + '">' +
        '<input name="ing_qty_' + i + '" value="' + U.attr(l.qty === null || l.qty === undefined ? '' : l.qty) + '" inputmode="decimal" aria-label="Quantity" placeholder="Qty">' +
        '<select name="ing_unit_' + i + '" aria-label="Unit">' + ['g', 'kg', 'oz', 'lb', 'ml', 'l', 'fl oz', 'tsp', 'tbsp', 'cup', 'each', 'clove', 'slice', 'scoop', 'can', 'pinch', 'dash'].concat(l.unit && ['g', 'kg', 'oz', 'lb', 'ml', 'l', 'fl oz', 'tsp', 'tbsp', 'cup', 'each', 'clove', 'slice', 'scoop', 'can', 'pinch', 'dash'].indexOf(l.unit) < 0 ? [l.unit] : []).map((u) => '<option' + (u === (l.unit || 'each') ? ' selected' : '') + '>' + u + '</option>').join('') + '</select>' +
        '<input name="ing_name_' + i + '" value="' + U.attr(l.name) + '" aria-label="Ingredient" placeholder="Ingredient">' +
        '<select name="ing_link_' + i + '" aria-label="Linked database ingredient">' + ingOpts.map((o) => '<option value="' + o[0] + '"' + (o[0] === (l.ingredientId || '') ? ' selected' : '') + '>' + U.esc(o[1]) + '</option>').join('') + '</select>' +
        '<input name="ing_sec_' + i + '" value="' + U.attr(l.section || '') + '" aria-label="Section" placeholder="Section (optional)">' +
        '<button type="button" class="icon-btn" data-action="ed-del-ing" data-idx="' + i + '" aria-label="Remove ingredient">' + UI.icon('x') + '</button></div>').join('') + '</div>' +
      '<button type="button" class="btn small ghost" data-action="ed-autolink">Auto-link unlinked lines</button></section>' +
      '<section class="card"><h2 class="h-sm">Instructions</h2>' + UI.field('One step per line', 'instructions', e.instructions.join('\n'), { type: 'textarea', rows: 8 }) + UI.field('Personal notes', 'personalNotes', e.personalNotes, { type: 'textarea', rows: 3 }) + '</section>' +
      '<section class="card"><h2 class="h-sm">Nutrition per serving</h2><div class="chip-row"><label class="check"><input type="radio" name="nutritionMode" value="calculated"' + (e.nutritionMode === 'calculated' ? ' checked' : '') + '><span>Calculate from linked ingredients</span></label><label class="check"><input type="radio" name="nutritionMode" value="manual"' + (e.nutritionMode !== 'calculated' ? ' checked' : '') + '><span>Enter manually / from a label or book</span></label></div>' +
      '<p class="small">Calculated now: ' + Sh.macroLine(calc) + (calc.missing.length ? ' <span class="warn-text">— incomplete: ' + U.esc(calc.missing.slice(0, 4).join('; ')) + (calc.missing.length > 4 ? '…' : '') + '</span>' : '') + '</p>' +
      '<div class="grid5">' + ['kcal', 'p', 'c', 'f', 'fiber'].map((k) => UI.field({ kcal: 'Calories', p: 'Protein g', c: 'Carbs g', f: 'Fat g', fiber: 'Fiber g' }[k], 'n_' + k, e.nutrition[k], { type: 'number', min: 0 })).join('') + '</div>' +
      UI.field('Manual nutrition source', 'nutritionSource', e.nutritionSource || 'manual', { type: 'select', options: [['manual', 'Entered manually'], ['book', 'As printed in cookbook'], ['label', 'Nutrition label'], ['estimate', 'Estimate']] }) + '</section>' +
      '<section class="card"><h2 class="h-sm">Cost, storage &amp; reheating</h2><div class="grid4">' + UI.field('Cost per serving ($)', 'costPerServing', e.costPerServing, { type: 'number', min: 0, hint: 'blank = from ingredient prices' }) + UI.field('Fridge life (days)', 'fridgeDays', e.fridgeDays, { type: 'number', min: 0, max: 7 }) + UI.field('Freezer-friendly', 'freezer', e.freezer === true ? 'yes' : e.freezer === false ? 'no' : '', { type: 'select', options: [['', 'Not specified'], ['yes', 'Yes'], ['no', 'No']] }) + UI.field('Equipment (comma-separated)', 'equipment', (e.equipment || []).join(', ')) + '</div>' +
      UI.field('Reheating instructions', 'reheat', e.reheat) + '<div class="chip-row">' + UI.check('Portable', 'st_portable', e.storage.portable) + UI.check('Microwave-friendly', 'st_microwave', e.storage.microwave) + UI.check('Good eaten cold', 'st_eatCold', e.storage.eatCold) + UI.check('Shelf-stable (no fridge needed)', 'st_shelfStable', e.storage.shelfStable) + '</div></section>' +
      '<div class="sticky-actions"><a class="btn ghost" href="' + (r ? '#/recipes/' + r.id : '#/recipes') + '" data-action="ed-cancel">Cancel</a><button class="btn primary">Save recipe</button></div></form>';
  }
  function syncEdit() {
    const form = document.getElementById('ed-form'); if (!form) return null;
    const fd = UI.formData(form); const e = SP.App.ui.edit;
    ['name', 'cuisine', 'description', 'sourceUrl', 'cookbook', 'author', 'reheat', 'personalNotes', 'proteinSource', 'flavor', 'nutritionSource'].forEach((k) => { e[k] = (fd[k] || '').trim(); });
    ['prepMin', 'cookMin', 'servingWeightG', 'page', 'costPerServing', 'fridgeDays'].forEach((k) => { e[k] = U.num(fd[k]); });
    e.servings = U.num(fd.servings);
    const newTypes = fd.mealTypes || [];
    if (newTypes.slice().sort().join() !== (e.mealTypes || []).slice().sort().join()) e.typesEdited = true;
    e.mealTypes = newTypes; e.tags = fd.tags || [];
    e.traits = (fd.traits || '').split(',').map((x) => x.trim()).filter(Boolean); e.equipment = (fd.equipment || '').split(',').map((x) => x.trim()).filter(Boolean);
    e.instructions = (fd.instructions || '').split('\n').map((x) => x.trim()).filter(Boolean);
    e.nutritionMode = fd.nutritionMode || 'manual';
    e.nutrition = { kcal: U.num(fd.n_kcal), p: U.num(fd.n_p), c: U.num(fd.n_c), f: U.num(fd.n_f), fiber: U.num(fd.n_fiber) };
    e.freezer = fd.freezer === 'yes' ? true : fd.freezer === 'no' ? false : null;
    e.storage = { portable: fd.st_portable, microwave: fd.st_microwave, eatCold: fd.st_eatCold, shelfStable: fd.st_shelfStable, inferred: false };
    e.ingredients = e.ingredients.map((l, i) => Object.assign({}, l, { qty: fd['ing_qty_' + i] === undefined ? l.qty : U.parseQty(fd['ing_qty_' + i]), unit: fd['ing_unit_' + i] || l.unit, name: (fd['ing_name_' + i] || '').trim(), ingredientId: fd['ing_link_' + i] || null, section: (fd['ing_sec_' + i] || '').trim() }));
    return e;
  }
  A['ed-add-ing'] = () => { syncEdit(); SP.App.ui.edit.ingredients.push({ id: U.uid('ri'), name: '', qty: null, unit: 'g', section: '' }); SP.App.render(); const rows = document.querySelectorAll('.ing-row'); const last = rows[rows.length - 1]; if (last) last.querySelector('input').focus(); };
  A['ed-del-ing'] = (el) => { syncEdit(); SP.App.ui.edit.ingredients.splice(+el.dataset.idx, 1); SP.App.render(); };
  A['ed-autolink'] = () => {
    const e = syncEdit(); let n = 0;
    e.ingredients.forEach((l) => { if (!l.ingredientId && l.name) { const m = N.matchIngredient(l.name); if (m && m.score >= 0.6) { l.ingredientId = m.ingredient.id; n++; } } });
    SP.App.render(); UI.toast(n ? 'Linked ' + n + ' line(s). Please check the matches (raw vs cooked!).' : 'No confident matches found.');
  };
  A['ed-cancel'] = () => { SP.App.ui.edit = null; };
  A['ed-save'] = async function () {
    const e = syncEdit();
    if (!e.name) return UI.toast('Recipe name is required.', { type: 'warn' });
    if (!e.servings || e.servings <= 0) return UI.toast('Servings must be greater than zero.', { type: 'warn' });
    e.ingredients = e.ingredients.filter((l) => l.name);
    if (e.nutritionMode === 'manual' && ['kcal', 'p', 'c', 'f'].some((k) => e.nutrition[k] === null || e.nutrition[k] < 0)) return UI.toast('Enter calories, protein, carbs and fat — or switch to “Calculate from linked ingredients”.', { type: 'warn' });
    if (e.nutritionMode === 'calculated' && !e.ingredients.some((l) => l.ingredientId)) return UI.toast('No ingredient lines are linked to the database, so nutrition cannot be calculated. Link lines or enter nutrition manually.', { type: 'warn' });
    if (e.sourceUrl && !U.safeUrl(e.sourceUrl)) return UI.toast('Source URL must start with http:// or https://', { type: 'warn' });
    if (e.nutritionMode === 'calculated') { const c = N.recipeNutrition(e); if (c.missing.length) UI.toast('Saved — note: ' + c.missing.length + ' line(s) are not included in calculated nutrition.', { type: 'warn', ms: 6000 }); }
    delete e.existing;
    await SP.Store.saveRecipe(e);
    SP.App.ui.edit = null; SP.App.ui.scale = null;
    SP.App.go('recipes/' + e.id); UI.toast('Recipe saved');
  };

  /* ================= IMPORT ================= */
  function renderImport(body) {
    const draft = SP.App.ui.importDraft;
    if (draft && draft.kind === 'pack') return renderPackReview(body, draft);
    if (draft && draft.kind === 'recipes') return renderDraftReview(body, draft);
    body.innerHTML = '<div class="grid-2col"><section class="card"><h2 class="h-sm">Paste a recipe</h2><p class="small muted">Paste raw text with a title, ingredients and steps. Headings like “Ingredients” and “Instructions” help. You will review everything before saving.</p>' +
      '<form data-submit="import-text"><label class="field"><span>Recipe text</span><textarea name="text" rows="10" placeholder="Chicken Burrito Bowls&#10;Serves 4&#10;&#10;Ingredients&#10;600 g chicken breast&#10;1 cup uncooked rice&#10;…&#10;&#10;Instructions&#10;1. …"></textarea></label><button class="btn primary">Parse &amp; review</button></form></section>' +
      '<section class="card"><h2 class="h-sm">Upload a file</h2><p class="small muted">TXT or Markdown (parsed like pasted text), CSV (columns: recipe, servings, ingredient, quantity, unit, instruction, calories, protein, carbs, fat), or JSON (a Sculpt recipe pack, Sculpt recipes, or schema.org Recipe data).</p>' +
      '<label class="btn file-btn">' + UI.icon('upload') + ' Choose file<input type="file" accept=".txt,.md,.markdown,.csv,.json,text/plain,text/csv,application/json" data-change="import-file" class="sr-only"></label>' +
      '<h2 class="h-sm">From a website</h2><p class="small muted">The app tries to read the page’s structured recipe data. Many sites block this from the browser (CORS); if so, copy the recipe text and use “Paste a recipe”.</p>' +
      '<form data-submit="import-url" class="inline-form"><label class="sr-only" for="imp-url">Recipe URL</label><input id="imp-url" name="url" type="url" placeholder="https://…" required><button class="btn">Fetch</button></form>' +
      '<h2 class="h-sm">Cookbook reference only</h2><p class="small muted">Save the book, page and your macros without copying the recipe text.</p><a class="btn small" href="#/recipes/new">Create recipe</a></section></div>';
  }
  A['import-text'] = function (form) {
    const text = form.text.value.trim(); if (!text) return UI.toast('Paste some recipe text first.', { type: 'warn' });
    const p = N.parseRecipeText(text);
    SP.App.ui.importDraft = { kind: 'recipes', items: [draftFrom(p, 'Pasted text')] }; SP.App.render();
  };
  A['import-file'] = async function (el) {
    const file = el.files && el.files[0]; if (!file) return;
    if (file.size > 60 * 1024 * 1024) return UI.toast('That file is too large (max 60 MB).', { type: 'warn' });
    let text;
    try { text = await U.readFile(file); } catch (e) { return UI.toast('Could not read the file: ' + e.message, { type: 'warn' }); }
    const name = file.name.toLowerCase();
    try {
      if (name.endsWith('.json')) {
        let obj; try { obj = JSON.parse(text); } catch (e) { throw new Error('This is not valid JSON (' + e.message + ').'); }
        if (obj && obj.app === 'the-sculpt-project' && obj.kind === 'recipe-pack') return packDraft(obj);
        if (obj && obj.app === 'the-sculpt-project' && obj.kind === 'backup') throw new Error('This is a full backup — restore it from Settings & Backup.');
        if (obj && obj.app === 'the-sculpt-project' && obj.kind === 'photo-backup') throw new Error('This is a photo backup — restore it from Physique Progress → Photos.');
        const schema = N.parseSchemaRecipe(obj);
        if (schema) { SP.App.ui.importDraft = { kind: 'recipes', items: [draftFrom(schema, file.name)] }; return SP.App.render(); }
        const arr = Array.isArray(obj) ? obj : obj && Array.isArray(obj.recipes) ? obj.recipes : null;
        if (!arr) throw new Error('No recipes were found in this JSON file.');
        const items = arr.filter((r) => r && (r.name || r.title)).map((r) => draftFrom({ name: r.name || r.title, servings: r.servings, ingredients: (r.ingredients || []).map((i) => (typeof i === 'string' ? N.parseIngredientLine(i) : i)), instructions: r.instructions || r.steps || [], nutrition: r.nutrition || {}, cuisine: r.cuisine, description: r.description, warnings: [] }, file.name));
        if (!items.length) throw new Error('No recipes with a name were found.');
        SP.App.ui.importDraft = { kind: 'recipes', items: items }; return SP.App.render();
      }
      if (name.endsWith('.csv')) { const recs = N.parseRecipeCSV(text); SP.App.ui.importDraft = { kind: 'recipes', items: recs.map((r) => draftFrom(r, file.name)) }; return SP.App.render(); }
      SP.App.ui.importDraft = { kind: 'recipes', items: [draftFrom(N.parseRecipeText(text), file.name)] }; SP.App.render();
    } catch (e) { UI.toast(e.message, { type: 'warn', ms: 7000 }); }
    finally { el.value = ''; }
  };
  A['import-url'] = async function (form) {
    const url = U.safeUrl(form.url.value.trim()); if (!url) return UI.toast('Enter a valid http(s) URL.', { type: 'warn' });
    let html;
    try { const res = await fetch(url, { mode: 'cors' }); if (!res.ok) throw new Error('HTTP ' + res.status); html = await res.text(); }
    catch (e) { UI.modal({ title: 'Could not access that page', body: '<p>The browser could not read <b>' + U.esc(url) + '</b> (' + U.esc(e.message || 'blocked') + '). Most recipe websites block direct access from other sites (CORS).</p><p>Nothing was imported. Open the page, copy the recipe text, and use <b>Paste a recipe</b> — the URL will be saved as the source when you add it on the review screen.</p>', footer: '<button class="btn primary" data-close>OK</button>' }); return; }
    const p = N.parseSchemaRecipe(html);
    if (!p) { UI.modal({ title: 'No structured recipe found', body: '<p>The page loaded, but it has no machine-readable recipe data, so nothing was imported. Copy the recipe text and use <b>Paste a recipe</b> instead.</p>', footer: '<button class="btn primary" data-close>OK</button>' }); return; }
    const d = draftFrom(p, url); d.sourceUrl = url;
    SP.App.ui.importDraft = { kind: 'recipes', items: [d] }; SP.App.render();
  };
  function draftFrom(p, origin) {
    const ings = (p.ingredients || []).map((l) => { const m = N.matchIngredient(l.name || ''); return { id: U.uid('ri'), qty: l.qty === undefined ? null : l.qty, unit: N.normUnit(l.unit || ''), name: (l.name || '').trim(), raw: l.raw || '', ingredientId: m && m.score >= 0.75 ? m.ingredient.id : null, section: l.section || '' }; }).filter((l) => l.name);
    const n = p.nutrition || {};
    return { id: U.uid('rcp'), name: p.name || 'Imported recipe', servings: p.servings || null, prepMin: p.prepMin || null, cookMin: p.cookMin || null, description: p.description || '', cuisine: p.cuisine || '', author: p.author || '', ingredients: ings, instructions: p.instructions || [],
      nutrition: { kcal: U.num(n.kcal), p: U.num(n.p), c: U.num(n.c), f: U.num(n.f), fiber: U.num(n.fiber) }, warnings: p.warnings || [], origin: origin, sourceUrl: '', include: true };
  }
  function renderDraftReview(body, draft) {
    const ingOpts = [['', '— not linked —']].concat(S().ingredients.slice().sort((a, b) => a.name.localeCompare(b.name)).map((i) => [i.id, i.name]));
    body.innerHTML = '<section class="card"><div class="card-head"><h2>Review before saving</h2><div class="btn-row"><button class="btn ghost" data-action="import-cancel">Discard</button><button class="btn primary" data-action="import-save">Save ' + draft.items.length + ' recipe' + (draft.items.length === 1 ? '' : 's') + '</button></div></div>' +
      '<p class="small muted">Check names, quantities, units and nutrition. Nutrition is only filled in if the source contained it; leave it blank to calculate from linked ingredients.</p></section>' +
      '<form id="dr-form">' + draft.items.map((d, k) => '<section class="card"><div class="card-head"><h2 class="h-sm">' + (k + 1) + '. <input name="d' + k + '_name" value="' + U.attr(d.name) + '" aria-label="Recipe name" class="inline-title"></h2><label class="check"><input type="checkbox" name="d' + k + '_inc"' + (d.include ? ' checked' : '') + '><span>Include</span></label></div>' +
        (d.warnings.length ? '<div class="note warn">' + d.warnings.map(U.esc).join('<br>') + '</div>' : '') +
        '<div class="grid4">' + UI.field('Servings', 'd' + k + '_serv', d.servings || 1, { type: 'number', min: 0.25 }) + UI.field('Cuisine', 'd' + k + '_cuisine', d.cuisine) + UI.field('Source URL', 'd' + k + '_url', d.sourceUrl, { type: 'url' }) + UI.field('Cookbook / page', 'd' + k + '_book', '', { placeholder: 'optional' }) + '</div>' +
        '<div class="ing-edit">' + d.ingredients.map((l, i) => '<div class="ing-row"><input name="d' + k + '_q' + i + '" value="' + U.attr(l.qty === null ? '' : U.round(l.qty, 3)) + '" aria-label="Quantity" placeholder="Qty"><input name="d' + k + '_u' + i + '" value="' + U.attr(l.unit) + '" aria-label="Unit" placeholder="unit"><input name="d' + k + '_n' + i + '" value="' + U.attr(l.name) + '" aria-label="Ingredient name"><select name="d' + k + '_l' + i + '" aria-label="Link to database">' + ingOpts.map((o) => '<option value="' + o[0] + '"' + (o[0] === (l.ingredientId || '') ? ' selected' : '') + '>' + U.esc(o[1]) + '</option>').join('') + '</select></div>').join('') + '</div>' +
        UI.field('Instructions (one per line)', 'd' + k + '_steps', d.instructions.join('\n'), { type: 'textarea', rows: 5 }) +
        '<p class="small muted">Nutrition per serving (from the source, if available):</p><div class="grid5">' + ['kcal', 'p', 'c', 'f', 'fiber'].map((x) => UI.field({ kcal: 'Calories', p: 'Protein', c: 'Carbs', f: 'Fat', fiber: 'Fiber' }[x], 'd' + k + '_' + x, d.nutrition[x], { type: 'number', min: 0 })).join('') + '</div></section>').join('') + '</form>';
  }
  A['import-cancel'] = () => { SP.App.ui.importDraft = null; SP.App.render(); };
  A['import-save'] = async function () {
    const draft = SP.App.ui.importDraft; const fd = UI.formData(document.getElementById('dr-form'));
    const out = [];
    for (let k = 0; k < draft.items.length; k++) {
      const d = draft.items[k]; if (!fd['d' + k + '_inc']) continue;
      const n = { kcal: U.num(fd['d' + k + '_kcal']), p: U.num(fd['d' + k + '_p']), c: U.num(fd['d' + k + '_c']), f: U.num(fd['d' + k + '_f']), fiber: U.num(fd['d' + k + '_fiber']) };
      const manual = ['kcal', 'p', 'c', 'f'].every((x) => n[x] !== null);
      const ings = d.ingredients.map((l, i) => ({ id: l.id, qty: U.parseQty(fd['d' + k + '_q' + i]), unit: N.normUnit(fd['d' + k + '_u' + i]), name: (fd['d' + k + '_n' + i] || '').trim(), ingredientId: fd['d' + k + '_l' + i] || null, section: l.section })).filter((l) => l.name);
      if (!manual && !ings.some((l) => l.ingredientId)) return UI.toast('“' + fd['d' + k + '_name'] + '”: enter nutrition or link at least one ingredient so nutrition can be calculated.', { type: 'warn', ms: 7000 });
      const book = (fd['d' + k + '_book'] || '').trim(); const pm = /^(.*?)(?:[,\s]+p(?:age|\.)?\s*(\d+))?$/i.exec(book);
      const url = U.safeUrl((fd['d' + k + '_url'] || '').trim());
      const sv = U.num(fd['d' + k + '_serv']);
      out.push({ id: d.id, name: (fd['d' + k + '_name'] || 'Imported recipe').trim(), servings: sv && sv > 0 ? sv : 1, cuisine: (fd['d' + k + '_cuisine'] || '').trim(), description: d.description, author: d.author, prepMin: d.prepMin, cookMin: d.cookMin, sourceUrl: url, cookbook: pm && pm[1] ? pm[1].trim() : '', page: pm && pm[2] ? +pm[2] : null,
        ingredients: ings, instructions: (fd['d' + k + '_steps'] || '').split('\n').map((x) => x.trim()).filter(Boolean), nutritionMode: manual ? 'manual' : 'calculated', nutrition: n, nutritionSource: manual ? 'manual' : undefined, mealTypes: ['lunch', 'dinner'], origin: 'import', storage: { portable: false, microwave: false, eatCold: false, inferred: true } });
    }
    if (!out.length) return UI.toast('Nothing selected to import.', { type: 'warn' });
    await SP.Store.putRecipes(out);
    SP.App.ui.importDraft = null;
    SP.App.go(out.length === 1 ? 'recipes/' + out[0].id : 'recipes');
    UI.toast('Saved ' + out.length + ' recipe(s). Set meal types and storage in the editor.');
  };
  function packDraft(obj) {
    if (!Array.isArray(obj.recipes) || !obj.recipes.length) throw new Error('This recipe pack contains no recipes.');
    const bad = obj.recipes.filter((r) => !r || !r.id || !r.name || !r.nutrition).length;
    if (bad > obj.recipes.length / 2) throw new Error('This recipe pack looks damaged (' + bad + ' invalid recipes).');
    const byBook = U.groupBy(obj.recipes.filter((r) => r && r.id && r.name), (r) => r.cookbook || 'Unknown source');
    SP.App.ui.importDraft = { kind: 'pack', pack: obj, books: Object.keys(byBook).sort().map((b) => ({ name: b, count: byBook[b].length, include: true, flagged: byBook[b].filter((r) => (r.importFlags || []).length).length })) };
    SP.App.render();
  }
  function renderPackReview(body, d) {
    const existing = new Set(SP.Store.recipes.map((r) => r.id));
    const dup = d.pack.recipes.filter((r) => existing.has(r.id)).length;
    const sample = d.pack.recipes.slice(0, 1)[0];
    body.innerHTML = '<section class="card"><div class="card-head"><h2>Recipe pack review</h2><div class="btn-row"><button class="btn ghost" data-action="import-cancel">Discard</button><button class="btn primary" data-action="pack-save">Import selected books</button></div></div>' +
      '<p>' + U.esc(d.pack.note || '') + '</p><p class="small muted">' + d.pack.recipes.length + ' recipes. Recipes stay private in this browser (IndexedDB). ' + (dup ? dup + ' recipes are already in your vault; importing again updates their text and nutrition but keeps your ratings, feedback, photos and rotation settings.' : '') + '</p>' +
      '<table class="tbl"><thead><tr><th>Include</th><th>Cookbook</th><th>Recipes</th><th>Flagged for review</th></tr></thead><tbody>' + d.books.map((b, i) => '<tr><td><input type="checkbox" data-change="pack-book" data-idx="' + i + '"' + (b.include ? ' checked' : '') + ' aria-label="Include ' + U.attr(b.name) + '"></td><td>' + U.esc(b.name) + '</td><td>' + b.count + '</td><td>' + b.flagged + '</td></tr>').join('') + '</tbody></table>' +
      (sample ? '<h3 class="h-sm">Example: ' + U.esc(sample.name) + '</h3><p class="small">' + U.esc(sample.cookbook) + ' p.' + sample.page + ' · ' + Sh.macroLine(sample.nutrition) + ' per serving (as printed) · ' + sample.ingredients.length + ' ingredients · ' + sample.instructions.length + ' steps</p><ul class="small">' + sample.ingredients.slice(0, 6).map((l) => '<li>' + U.esc(N.fmtLine(l)) + '</li>').join('') + '</ul>' : '') +
      '<p class="small muted">Each imported recipe keeps a “Review import” badge until you open it and mark it reviewed. Ingredient lists were parsed automatically from PDF layouts — compare with the book page shown on each recipe.</p></section>';
  }
  A['pack-book'] = (el) => { SP.App.ui.importDraft.books[+el.dataset.idx].include = el.checked; };
  A['pack-save'] = async function (el) {
    const d = SP.App.ui.importDraft; const books = new Set(d.books.filter((b) => b.include).map((b) => b.name));
    const list = d.pack.recipes.filter((r) => r && r.id && r.name && books.has(r.cookbook || 'Unknown source'));
    if (!list.length) return UI.toast('Select at least one book.', { type: 'warn' });
    el.disabled = true; el.textContent = 'Importing…';
    const keep = ['rating', 'favorite', 'feedback', 'rotation', 'hasImage', 'personalNotes', 'archived', 'ratedAt', 'needsReview', 'createdAt'];
    const merged = list.map((r) => { const old = SP.Store.recipe(r.id); const nr = U.clone(r); if (old) keep.forEach((k) => { if (old[k] !== undefined) nr[k] = old[k]; }); return nr; });
    try {
      for (let i = 0; i < merged.length; i += 200) await SP.Store.putRecipes(merged.slice(i, i + 200));
    } catch (e) { el.disabled = false; return UI.toast('Import stopped: ' + e.message + '. Storage may be full.', { type: 'warn', ms: 9000 }); }
    SP.App.ui.importDraft = null; SP.App.go('recipes'); UI.toast('Imported ' + merged.length + ' recipes from ' + books.size + ' book(s).', { ms: 6000 });
  };

  /* ================= INSIGHTS (meal satisfaction) ================= */
  function renderInsights(body) {
    const all = SP.Store.recipes.filter((r) => !r.archived);
    const rated = all.filter((r) => r.rating > 0);
    const cons = E.consumption();
    const top = (arr, n) => arr.slice(0, n || 10);
    const li = (r, extra) => '<li><a href="#/recipes/' + r.id + '">' + U.esc(r.name) + '</a> <small class="muted">' + (r.rating ? r.rating + '★' : 'unrated') + (extra ? ' · ' + extra : '') + '</small></li>';
    const byRating = rated.slice().sort((a, b) => b.rating - a.rating || (cons[b.id] ? cons[b.id].total : 0) - (cons[a.id] ? cons[a.id].total : 0));
    const freq = all.filter((r) => cons[r.id]).sort((a, b) => cons[b.id].total - cons[a.id].total);
    const bestOf = (type) => byRating.filter((r) => (r.mealTypes || []).indexOf(type) >= 0).slice(0, 3);
    const lowest = rated.slice().sort((a, b) => a.rating - b.rating).filter((r) => r.rating <= 2).slice(0, 8);
    const discovered = rated.filter((r) => r.rating >= 4 && r.ratedAt && r.ratedAt >= U.addDays(U.today(), -30));
    const avgBy = (fn) => { const g = {}; rated.forEach((r) => fn(r).forEach((k) => { (g[k] = g[k] || []).push(r.rating); })); return Object.keys(g).map((k) => ({ k: k, avg: U.mean(g[k]), n: g[k].length })).sort((a, b) => b.avg - a.avg); };
    const cuisines = avgBy((r) => (r.cuisine ? [r.cuisine] : []));
    const proteins = avgBy((r) => (r.proteinSource ? [r.proteinSource] : []));
    const cats = avgBy((r) => (r.mealTypes || []).filter((t) => t !== 'component'));
    const budget = byRating.filter((r) => N.categories(r).has('budget')).slice(0, 5);
    const commute = byRating.filter((r) => N.categories(r).has('commute')).slice(0, 5);
    const stale = all.filter((r) => r.rating >= 4 && (!cons[r.id] || cons[r.id].last < U.addDays(U.today(), -30))).slice(0, 8);
    const awaiting = all.filter((r) => !r.rating && cons[r.id]).slice(0, 10);
    const month = SP.App.ui.satMonth || U.today().slice(0, 7);
    const mStart = month + '-01', mEnd = U.addDays(U.toISO(new Date(+month.slice(0, 4), +month.slice(5, 7), 1)), -1);
    const eatenMonth = {}; S().foodLog.forEach((e) => { if (e.kind === 'recipe' && e.date >= mStart && e.date <= mEnd && N.entryFactor(e) > 0) eatenMonth[e.refId] = (eatenMonth[e.refId] || 0) + 1; });
    const mRecipes = Object.keys(eatenMonth).map((id) => SP.Store.recipe(id)).filter(Boolean);
    const fbMonth = []; all.forEach((r) => r.feedback.forEach((f) => { if (f.date >= mStart && f.date <= mEnd) fbMonth.push({ r: r, f: f }); }));
    const worked = mRecipes.filter((r) => r.rating >= 4).sort((a, b) => eatenMonth[b.id] - eatenMonth[a.id]);
    const fix = mRecipes.filter((r) => r.rating && r.rating <= 3);
    const fatigue = fbMonth.filter((x) => (x.f.tags || []).indexOf('Gets boring quickly') >= 0).map((x) => x.r);
    const reps = Object.keys(eatenMonth).filter((id) => eatenMonth[id] >= 6).map((id) => SP.Store.recipe(id)).filter(Boolean);
    body.innerHTML = (!rated.length ? '<div class="note">Rate recipes after you eat them to fill this dashboard. Nothing here is invented — it only summarises your ratings, feedback and food log.</div>' : '') +
      '<div class="grid-3"><section class="card"><h2 class="h-sm">Top 10 favorites</h2>' + (byRating.length ? '<ol class="simple-list">' + top(byRating.filter((r) => r.rating >= 4)).map((r) => li(r, cons[r.id] ? cons[r.id].total + '× eaten' : '')).join('') + '</ol>' : '<p class="muted">No ratings yet.</p>') + '</section>' +
      '<section class="card"><h2 class="h-sm">Most frequently eaten</h2>' + (freq.length ? '<ol class="simple-list">' + top(freq).map((r) => li(r, cons[r.id].total + '×')).join('') + '</ol>' : '<p class="muted">Log recipes as eaten to see this.</p>') + '</section>' +
      '<section class="card"><h2 class="h-sm">Highest rated by meal</h2>' + ['breakfast', 'lunch', 'dinner', 'snack'].map((t) => '<h3 class="slot-h">' + U.cap(t) + '</h3>' + (bestOf(t).length ? '<ul class="simple-list">' + bestOf(t).map((r) => li(r)).join('') + '</ul>' : '<p class="muted small">—</p>')).join('') + '</section>' +
      '<section class="card"><h2 class="h-sm">Lowest rated</h2>' + (lowest.length ? '<ul class="simple-list">' + lowest.map((r) => li(r)).join('') + '</ul>' : '<p class="muted">None.</p>') + '</section>' +
      '<section class="card"><h2 class="h-sm">Recently discovered favorites</h2>' + (discovered.length ? '<ul class="simple-list">' + discovered.map((r) => li(r)).join('') + '</ul>' : '<p class="muted">Rate new recipes 4–5★ to see them here.</p>') + '</section>' +
      '<section class="card"><h2 class="h-sm">Average satisfaction</h2><table class="tbl small"><thead><tr><th>Group</th><th>Avg</th><th>n</th></tr></thead><tbody>' + cats.map((c) => '<tr><td>' + U.cap(c.k) + '</td><td>' + U.fmt(c.avg, 1) + '★</td><td>' + c.n + '</td></tr>').join('') + '</tbody></table>' +
      '<h3 class="slot-h">Favorite cuisines</h3>' + (cuisines.length ? '<p class="small">' + cuisines.slice(0, 5).map((c) => U.esc(c.k) + ' ' + U.fmt(c.avg, 1) + '★ (' + c.n + ')').join(' · ') + '</p>' : '<p class="muted small">—</p>') +
      '<h3 class="slot-h">Preferred protein sources</h3>' + (proteins.length ? '<p class="small">' + proteins.slice(0, 5).map((c) => U.esc(c.k) + ' ' + U.fmt(c.avg, 1) + '★ (' + c.n + ')').join(' · ') + '</p>' : '<p class="muted small">—</p>') + '</section>' +
      '<section class="card"><h2 class="h-sm">Highest-rated budget meals</h2>' + (budget.length ? '<ul class="simple-list">' + budget.map((r) => li(r, U.money(N.costPerServing(r).cost))).join('') + '</ul>' : '<p class="muted small">Needs ratings and ingredient prices.</p>') + '</section>' +
      '<section class="card"><h2 class="h-sm">Highest-rated commute meals</h2>' + (commute.length ? '<ul class="simple-list">' + commute.map((r) => li(r)).join('') + '</ul>' : '<p class="muted small">—</p>') + '</section>' +
      '<section class="card"><h2 class="h-sm">Favorites not eaten recently</h2>' + (stale.length ? '<ul class="simple-list">' + stale.map((r) => li(r, cons[r.id] ? 'last ' + U.fmtShort(cons[r.id].last) : 'never logged')).join('') + '</ul>' : '<p class="muted small">—</p>') + '</section>' +
      '<section class="card"><h2 class="h-sm">Awaiting a rating</h2><p class="small muted">Eaten but not yet rated.</p>' + (awaiting.length ? '<ul class="simple-list">' + awaiting.map((r) => li(r)).join('') + '</ul>' : '<p class="muted small">All caught up.</p>') + '</section></div>' +
      '<section class="card print-area"><div class="card-head"><h2>Monthly meal satisfaction report</h2><div class="btn-row"><input type="month" value="' + month + '" data-change="sat-month" aria-label="Month"><button class="btn small ghost" data-action="print">' + UI.icon('print') + ' Print</button></div></div>' +
      '<p>' + U.esc(U.MONTHS[+month.slice(5, 7) - 1] + ' ' + month.slice(0, 4)) + ': ' + mRecipes.length + ' different recipes eaten, ' + fbMonth.length + ' feedback entries.</p>' +
      '<h3 class="h-sm">What worked best</h3>' + (worked.length ? '<ul>' + worked.slice(0, 8).map((r) => '<li>' + U.esc(r.name) + ' — ' + r.rating + '★, eaten ' + eatenMonth[r.id] + '×</li>').join('') + '</ul>' : '<p class="muted">No highly rated recipes were logged this month.</p>') +
      '<h3 class="h-sm">Consider modifying or removing</h3>' + (fix.length ? '<ul>' + fix.map((r) => '<li>' + U.esc(r.name) + ' — ' + r.rating + '★' + (r.feedback.length ? ': ' + U.esc((r.feedback[r.feedback.length - 1].tags || []).join(', ')) : '') + '</li>').join('') + '</ul>' : '<p class="muted">Nothing flagged.</p>') +
      '<h3 class="h-sm">Possible meal fatigue</h3>' + (fatigue.length || reps.length ? '<ul>' + Array.from(new Set(fatigue.concat(reps))).map((r) => '<li>' + U.esc(r.name) + (eatenMonth[r.id] ? ' — eaten ' + eatenMonth[r.id] + '×' : '') + '. Consider a longer cooldown.</li>').join('') + '</ul>' : '<p class="muted">No signs of repetition fatigue.</p>') + '</section>';
  }
  A['sat-month'] = (el) => { SP.App.ui.satMonth = el.value; SP.App.render(); };
  A.print = () => window.print();

  /* ================= PREFERENCES ================= */
  function renderPrefs(body) {
    E.learnPreferences(); SP.Store.save();
    const learned = Object.values(S().preferences.learned).sort((a, b) => Math.abs(b.delta || 0) - Math.abs(a.delta || 0));
    const pc = S().profile.preferredCuisines || [];
    const allC = Array.from(new Set(SP.Store.recipes.map((r) => r.cuisine).filter(Boolean))).sort();
    body.innerHTML = '<section class="card"><h2 class="h-sm">How learning works</h2><p class="small">Patterns are detected only after at least <b>3 rated recipes</b> share a cuisine, protein source, flavor or breakfast style and differ from your overall average by ≥0.5★. Suggested patterns influence menus at half strength; approved ones at full strength; rejected ones not at all. Nothing is ever excluded automatically — allergies and exclusions you set in Settings always take priority over ratings.</p>' +
      '<div class="btn-row"><button class="btn small ghost" data-action="prefs-reset">Reset learned preferences</button></div></section>' +
      '<section class="card"><h2 class="h-sm">Learned patterns</h2>' + (learned.length ? '<ul class="pref-list">' + learned.map((p) => '<li class="pref ' + p.status + '"><div><b>' + U.esc(p.typeLabel) + ': ' + U.esc(p.value) + '</b> ' + UI.badge(p.status) + ' ' + UI.badge(p.confidence + ' confidence', 'muted') + '<p class="small">' + U.esc(p.statement) + '</p></div>' +
        '<div class="pr-actions"><label class="small">Weight <input type="number" step="0.1" min="-1" max="1" value="' + U.fmt(p.weight, 2) + '" data-change="pref-weight" data-key="' + U.attr(p.key) + '" aria-label="Weight for ' + U.attr(p.value) + '" class="tiny"></label>' +
        '<button class="btn small" data-action="pref-set" data-key="' + U.attr(p.key) + '" data-status="approved">Approve</button><button class="btn small ghost" data-action="pref-set" data-key="' + U.attr(p.key) + '" data-status="rejected">Reject</button></div></li>').join('') + '</ul>' : '<p class="muted">No patterns yet. Rate at least a few recipes in the same cuisine or with the same protein.</p>') + '</section>' +
      '<section class="card"><h2 class="h-sm">Cuisines you know you enjoy</h2><p class="small muted">Explicit preferences add a small boost in menu generation.</p><div class="chip-row">' + allC.map((c) => '<button class="chip' + (pc.indexOf(c) >= 0 ? ' on' : '') + '" aria-pressed="' + (pc.indexOf(c) >= 0) + '" data-action="pref-cuisine" data-value="' + U.attr(c) + '">' + U.esc(c) + '</button>').join('') + '</div></section>';
  }
  A['pref-set'] = (el) => SP.App.commit('Preference updated', (s) => { const p = s.preferences.learned[el.dataset.key]; if (p) p.status = el.dataset.status; });
  A['pref-weight'] = (el) => { const v = U.num(el.value); if (v === null || v < -1 || v > 1) return UI.toast('Weight must be between −1 and 1.', { type: 'warn' }); SP.App.commit('Preference weight saved', (s) => { const p = s.preferences.learned[el.dataset.key]; if (p) { p.weight = v; p.status = 'edited'; } }); };
  A['prefs-reset'] = async () => { if (await UI.confirm('Reset learned preferences?', 'This clears learned patterns and your approve/reject decisions. Recipes, ratings and history are kept.', 'Reset')) SP.App.commit('Preferences reset', (s) => { s.preferences.learned = {}; }, { undo: true }); };
  A['pref-cuisine'] = (el) => SP.App.commit('Cuisine preference', (s) => { const a = s.profile.preferredCuisines = s.profile.preferredCuisines || []; const i = a.indexOf(el.dataset.value); if (i >= 0) a.splice(i, 1); else a.push(el.dataset.value); });

  SP.Views.recipes = V;
})(window.SP = window.SP || {});
