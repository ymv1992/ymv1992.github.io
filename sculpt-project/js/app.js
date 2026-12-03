/* The Sculpt Project — application shell: routing, navigation, event delegation,
   state commits with undo, food-log helpers, global search, boot. */
(function (SP) {
  'use strict';
  const U = SP.U, UI = SP.UI, N = SP.N, D = SP.D;
  const App = { route: 'home', params: [], ui: {} };
  SP.Views = SP.Views || {};
  const S = () => SP.Store.state;

  App.NAV = [
    ['home', 'Home', 'home'], ['nutrition', 'Nutrition & Log', 'log'], ['recipes', 'Recipe Vault', 'book'], ['menu', 'Weekly Menu', 'calendar'],
    ['prep', 'Meal Prep', 'prep'], ['grocery', 'Groceries & Pantry', 'cart'], ['training', 'Training', 'dumbbell'], ['progress', 'Physique Progress', 'ruler'],
    ['recovery', 'Recovery', 'moon'], ['coach', 'Coach & Reports', 'spark'], ['settings', 'Settings & Backup', 'gear']
  ];
  App.MOBILE = ['home', 'nutrition', 'recipes', 'menu'];

  /* ---------------- state commits ---------------- */
  /** Mutate state, save, re-render. opts: {undo:boolean, toast:string, render:false} */
  App.commit = function (label, fn, opts) {
    opts = opts || {};
    if (opts.undo) SP.Store.checkpoint(label);
    try { fn(S()); }
    catch (e) { console.error(e); UI.toast('Something went wrong: ' + e.message, { type: 'warn' }); return; }
    N.invalidate();
    SP.Store.save();
    if (opts.render !== false) App.render();
    if (opts.toast || opts.undo) UI.toast(opts.toast || label, opts.undo ? { undo: App.undo } : {});
  };
  App.undo = function () {
    const label = SP.Store.undo();
    if (label) { N.invalidate(); App.render(); UI.toast('Undone: ' + label); }
  };

  /* ---------------- food log helpers ---------------- */
  const Log = {};
  Log.entry = function (base) {
    return Object.assign({ id: U.uid('log'), date: U.today(), slot: 'snack', name: '', kind: 'quick', refId: null, servings: 1, n: N.zero(), estimated: false, status: 'consumed', fraction: 1, planItemId: null, ts: new Date().toISOString() }, base);
  };
  Log.fromRecipe = function (r, servings, extra) {
    const per = N.recipeNutrition(r);
    const n = { kcal: (per.kcal || 0) * servings, p: (per.p || 0) * servings, c: (per.c || 0) * servings, f: (per.f || 0) * servings, fiber: Number.isFinite(per.fiber) ? per.fiber * servings : null };
    return Log.entry(Object.assign({ name: r.name, kind: 'recipe', refId: r.id, servings: servings, n: n, estimated: per.source !== 'manual', source: per.source }, extra));
  };
  Log.fromFood = function (f, servings, extra) {
    const n = {}; ['kcal', 'p', 'c', 'f', 'fiber'].forEach((k) => { n[k] = Number.isFinite(f.n[k]) ? f.n[k] * servings : null; });
    return Log.entry(Object.assign({ name: f.name + (f.brand ? ' (' + f.brand + ')' : ''), kind: 'food', refId: f.id, servings: servings, unitLabel: f.serving, n: n, estimated: !!f.estimated }, extra));
  };
  Log.fromIngredient = function (ing, grams, extra) {
    const n = {}; ['kcal', 'p', 'c', 'f', 'fiber'].forEach((k) => { n[k] = ing.per100[k] * grams / 100; });
    return Log.entry(Object.assign({ name: ing.name + ' (' + U.fmt(grams) + ' g)', kind: 'ingredient', refId: ing.id, servings: grams, unitLabel: 'g', n: n, estimated: true }, extra));
  };
  /** Latest log entry tied to a planned item (planned vs actual are kept separate). */
  Log.forPlanItem = (itemId) => S().foodLog.filter((e) => e.planItemId === itemId).sort((a, b) => (a.ts < b.ts ? 1 : -1))[0] || null;
  Log.planDay = function (date) { const p = S().plans[U.weekStart(date)]; return p ? p.days.find((d) => d.date === date) : null; };
  SP.Log = Log;

  /* ---------------- rendering ---------------- */
  App.parseHash = function () {
    const h = (location.hash || '#/home').replace(/^#\/?/, '');
    const parts = h.split('/').map(decodeURIComponent);
    App.route = SP.Views[parts[0]] ? parts[0] : 'home';
    App.params = parts.slice(1);
  };
  App.go = function (route) { if (location.hash === '#/' + route) App.render(); else location.hash = '#/' + route; };
  App.renderNav = function () {
    const side = document.getElementById('sidenav');
    side.innerHTML = App.NAV.map((n) => '<a href="#/' + n[0] + '" class="nav-link' + (App.route === n[0] ? ' active' : '') + '"' + (App.route === n[0] ? ' aria-current="page"' : '') + '>' + UI.icon(n[2]) + '<span>' + n[1] + '</span></a>').join('');
    const bottom = document.getElementById('bottomnav');
    const inMore = App.MOBILE.indexOf(App.route) < 0;
    bottom.innerHTML = App.MOBILE.map((r) => { const n = App.NAV.find((x) => x[0] === r); return '<a href="#/' + r + '" class="' + (App.route === r ? 'active' : '') + '"' + (App.route === r ? ' aria-current="page"' : '') + '>' + UI.icon(n[2]) + '<span>' + ({ home: 'Home', nutrition: 'Log', recipes: 'Recipes', menu: 'Menu' }[r] || n[1]) + '</span></a>'; }).join('') +
      '<button data-action="more-nav" class="' + (inMore ? 'active' : '') + '" aria-haspopup="dialog">' + UI.icon('menu') + '<span>More</span></button>';
  };
  App.render = function () {
    const main = document.getElementById('main');
    const view = SP.Views[App.route];
    App.renderNav();
    document.title = (view.title || 'The Sculpt Project') + ' · The Sculpt Project';
    try { view.render(main, App.params); }
    catch (e) {
      console.error(e);
      main.innerHTML = UI.empty('This section hit an error', 'Your data is safe. Details: ' + U.esc(e.message) + '. Try reloading; if it persists, export a backup from Settings.', '<button class="btn" data-action="reload">Reload</button>');
    }
    const th = S().settings.theme; document.documentElement.dataset.theme = th === 'dark' || (th === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  };

  /* ---------------- global actions ---------------- */
  App.actions = {
    reload: () => location.reload(),
    'more-nav': function () {
      const groups = [['Plan & cook', ['menu', 'prep', 'grocery']], ['Train & track', ['training', 'progress', 'recovery']], ['Insights & data', ['coach', 'settings']], ['Food', ['home', 'nutrition', 'recipes']]];
      UI.modal({ title: 'All sections', size: 'small sheet', body: groups.map((g) => '<h3 class="sheet-h">' + g[0] + '</h3><div class="sheet-grid">' + g[1].map((r) => { const n = App.NAV.find((x) => x[0] === r); return '<a href="#/' + r + '" class="sheet-link" data-close>' + UI.icon(n[2]) + '<span>' + n[1] + '</span></a>'; }).join('') + '</div>').join('') });
    },
    undo: () => App.undo(),
    'open-search': () => { const i = document.getElementById('global-search'); if (i) i.focus(); },
    'toggle-theme': () => App.commit('Theme', (s) => { s.settings.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; })
  };
  function dispatch(evt, attr) {
    const el = evt.target.closest('[' + attr + ']');
    if (!el) return;
    const name = el.getAttribute(attr);
    const view = SP.Views[App.route];
    const fn = (view && view.actions && view.actions[name]) || App.actions[name] || (SP.Shared && SP.Shared.actions[name]);
    if (!fn) { console.warn('No handler for', name); return; }
    if (attr === 'data-action' && el.tagName === 'A' && !el.getAttribute('href')) evt.preventDefault();
    if (attr === 'data-action' && el.tagName === 'BUTTON' && el.type === 'submit') evt.preventDefault();
    Promise.resolve(fn(el, evt)).catch((e) => { console.error(e); UI.toast(e.message || String(e), { type: 'warn' }); });
  }
  document.addEventListener('click', (e) => dispatch(e, 'data-action'));
  document.addEventListener('change', (e) => dispatch(e, 'data-change'));
  document.addEventListener('input', (e) => dispatch(e, 'data-input'));
  document.addEventListener('submit', (e) => { const f = e.target.closest('form[data-submit]'); if (!f) return; e.preventDefault(); const name = f.getAttribute('data-submit'); const view = SP.Views[App.route]; const fn = (view.actions && view.actions[name]) || (SP.Shared && SP.Shared.actions[name]); if (fn) Promise.resolve(fn(f, e)).catch((err) => UI.toast(err.message, { type: 'warn' })); });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && SP.Store.canUndo()) { e.preventDefault(); App.undo(); }
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); App.actions['open-search'](); }
  });

  /* ---------------- global search ---------------- */
  App.search = function (q) {
    q = U.norm(q); if (q.length < 2) return [];
    const toks = q.split(' ');
    const hit = (s) => { const t = U.norm(s); return toks.every((k) => t.indexOf(k) >= 0); };
    const out = [];
    SP.Store.recipes.forEach((r) => { if (out.length < 60 && (hit(r.name) || hit(r.cuisine + ' ' + (r.cookbook || '')))) out.push({ group: 'Recipes', label: r.name, sub: (r.cookbook || '') + (r.page ? ' p.' + r.page : ''), href: '#/recipes/' + r.id }); });
    SP.Store.recipes.forEach((r) => { if (out.filter((x) => x.group === 'Recipes by ingredient').length < 12 && !hit(r.name) && r.ingredients.some((i) => hit(i.name))) out.push({ group: 'Recipes by ingredient', label: r.name, sub: r.ingredients.filter((i) => hit(i.name)).map((i) => i.name).slice(0, 2).join(', '), href: '#/recipes/' + r.id }); });
    S().exercises.forEach((x) => { if (hit(x.name) || hit(x.group)) out.push({ group: 'Exercises', label: x.name, sub: D.MUSCLES[x.group], href: '#/training/library/' + x.id }); });
    S().foods.forEach((f) => { if (hit(f.name + ' ' + f.brand)) out.push({ group: 'Foods', label: f.name, sub: f.serving, href: '#/nutrition/foods' }); });
    S().ingredients.forEach((f) => { if (hit(f.name)) out.push({ group: 'Ingredient database', label: f.name, sub: U.fmt(f.per100.kcal) + ' kcal / 100 g', href: '#/nutrition/foods' }); });
    const seen = {};
    S().foodLog.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).forEach((e) => { if (hit(e.name) && !seen[e.date + e.name] && Object.keys(seen).length < 15) { seen[e.date + e.name] = 1; out.push({ group: 'Food log history', label: e.name, sub: U.fmtDate(e.date), href: '#/nutrition/log/' + e.date }); } });
    S().workouts.forEach((w) => { if (hit((w.name || '') + ' ' + (w.notes || '') + ' ' + (w.exercises || []).map((x) => x.notes || '').join(' '))) out.push({ group: 'Workouts', label: w.name || 'Workout', sub: U.fmtDate(w.date), href: '#/training/history' }); });
    S().measurements.forEach((m) => { if (m.notes && hit(m.notes)) out.push({ group: 'Measurements', label: m.notes, sub: U.fmtDate(m.date), href: '#/progress' }); });
    S().recovery.forEach((m) => { if (m.notes && hit(m.notes)) out.push({ group: 'Recovery notes', label: m.notes, sub: U.fmtDate(m.date), href: '#/recovery' }); });
    return out.slice(0, 120);
  };
  function bindSearch() {
    const input = document.getElementById('global-search'), box = document.getElementById('search-results');
    const run = U.debounce(() => {
      const res = App.search(input.value);
      if (!input.value.trim()) { box.hidden = true; return; }
      const groups = U.groupBy(res, (r) => r.group);
      box.innerHTML = res.length ? Object.keys(groups).map((g) => '<div class="sr-group"><h4>' + U.esc(g) + '</h4>' + groups[g].slice(0, 12).map((r) => '<a href="' + U.attr(r.href) + '" class="sr-item"><span>' + U.esc(r.label) + '</span><small>' + U.esc(r.sub || '') + '</small></a>').join('') + '</div>').join('') : '<p class="muted pad">No matches for “' + U.esc(input.value) + '”.</p>';
      box.hidden = false;
    }, 160);
    input.addEventListener('input', run);
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { input.value = ''; box.hidden = true; input.blur(); } if (e.key === 'ArrowDown') { const f = box.querySelector('a'); if (f) { e.preventDefault(); f.focus(); } } });
    box.addEventListener('click', (e) => { if (e.target.closest('a')) { box.hidden = true; input.value = ''; } });
    document.addEventListener('click', (e) => { if (!e.target.closest('.search-wrap')) box.hidden = true; });
  }

  /* ---------------- boot ---------------- */
  App.boot = async function () {
    await SP.Store.init();
    bindSearch();
    window.addEventListener('hashchange', () => { App.parseHash(); App.render(); window.scrollTo(0, 0); UI.closeModal(); });
    App.parseHash();
    App.render();
    SP.Store.warnings.forEach((w) => UI.toast(w, { type: 'warn', ms: 9000 }));
    if (window.matchMedia && !S().meta.themeChosen && window.matchMedia('(prefers-color-scheme: dark)').matches && S().settings.theme === 'light') { /* respect explicit choice only */ }
  };
  SP.App = App;
  document.addEventListener('DOMContentLoaded', () => { App.boot().catch((e) => { console.error(e); document.getElementById('main').innerHTML = '<div class="empty"><h3>The app could not start</h3><p>' + U.esc(e.message) + '</p></div>'; }); });
})(window.SP = window.SP || {});
