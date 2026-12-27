/* The Sculpt Project — deterministic recommendation engine (no external AI).
   Weighted, explainable recipe scoring; rotation/cooldowns; preference learning;
   weekly menu generation with portion fitting; replacements; macro rescue; emergency meals. */
(function (SP) {
  'use strict';
  const U = SP.U, D = SP.D, N = SP.N;
  const E = {};
  const S = () => SP.Store.state;
  const R = () => SP.Store.recipes;

  /* ---------------- consumption history ---------------- */
  E.consumption = function (asOf) {
    asOf = asOf || U.today();
    const idx = {};
    S().foodLog.forEach((e) => {
      if (e.kind !== 'recipe' || !e.refId || N.entryFactor(e) <= 0 || e.date > asOf) return;
      const x = idx[e.refId] = idx[e.refId] || { last: null, count28: 0, count90: 0, total: 0, dates: [] };
      x.total++;
      if (!x.last || e.date > x.last) x.last = e.date;
      const ago = U.diffDays(e.date, asOf);
      if (ago < 28) x.count28++;
      if (ago < 90) x.count90++;
      x.dates.push(e.date);
    });
    return idx;
  };

  /* ---------------- ratings & feedback ---------------- */
  E.bucket = function (r) {
    if (r.rating >= 4 || (r.favorite && r.rating !== 1 && r.rating !== 2)) return 'fav';
    if (r.rating === 3) return 'mid';
    if (!r.rating) return 'fresh';
    return 'excluded';
  };
  E.setRating = async function (r, rating) {
    r.rating = rating;
    r.ratedAt = U.today();
    await SP.Store.saveRecipe(r);
  };
  E.addFeedback = async function (r, fb) {
    fb.id = U.uid('fb'); fb.date = fb.date || U.today();
    r.feedback.push(fb);
    if (fb.rating) { r.rating = fb.rating; r.ratedAt = fb.date; }
    await SP.Store.saveRecipe(r);
  };
  E.avgFeedback = function (r, dim) {
    const v = r.feedback.map((f) => U.num(f[dim])).filter(Number.isFinite);
    return v.length ? U.mean(v) : null;
  };

  /* ---------------- preference learning ---------------- */
  const FEATURE_FNS = [
    ['cuisine', 'Cuisine', (r) => (r.cuisine ? [r.cuisine] : [])],
    ['protein', 'Protein source', (r) => (r.proteinSource ? [r.proteinSource] : [])],
    ['trait', 'Flavor / texture', (r) => r.traits || []],
    ['breakfast', 'Breakfast style', (r) => ((r.mealTypes || []).indexOf('breakfast') >= 0 ? [(r.flavor || 'savory') + ' breakfast'] : [])]
  ];
  /** Rebuild learned-preference suggestions from ratings & feedback. Keeps user decisions (approved/rejected/edited). */
  E.learnPreferences = function () {
    const rated = R().filter((r) => r.rating > 0);
    const learned = S().preferences.learned;
    const overall = U.mean(rated.map((r) => r.rating));
    const seen = {};
    if (rated.length >= 3) {
      FEATURE_FNS.forEach(([type, label, fn]) => {
        const groups = {};
        rated.forEach((r) => fn(r).forEach((v) => { (groups[v] = groups[v] || []).push(r.rating); }));
        Object.keys(groups).forEach((v) => {
          const arr = groups[v];
          if (arr.length < 3) return; // repeated evidence required
          const avg = U.mean(arr), delta = avg - overall;
          if (Math.abs(delta) < 0.5) return;
          const key = type + ':' + v.toLowerCase();
          seen[key] = true;
          const prev = learned[key] || {};
          learned[key] = {
            key: key, type: type, typeLabel: label, value: v, n: arr.length, avg: U.round(avg, 2), delta: U.round(delta, 2),
            confidence: arr.length >= 8 ? 'high' : arr.length >= 5 ? 'moderate' : 'low',
            statement: (delta > 0 ? 'You tend to rate ' : 'You tend to rate fewer stars for ') + v + (type === 'trait' ? ' dishes' : type === 'protein' ? ' recipes' : type === 'cuisine' ? '-style recipes' : 's') + ' (' + U.fmt(avg, 1) + '★ avg vs ' + U.fmt(overall, 1) + '★ overall, ' + arr.length + ' rated).',
            weight: prev.status === 'edited' ? prev.weight : U.clamp(delta / 2, -1, 1), status: prev.status || 'suggested', updated: U.today()
          };
        });
      });
      // reheating feedback by protein source
      const rh = {};
      R().forEach((r) => r.feedback.forEach((f) => { if (U.num(f.reheat) && r.proteinSource) (rh[r.proteinSource] = rh[r.proteinSource] || []).push(U.num(f.reheat)); }));
      Object.keys(rh).forEach((p) => {
        const arr = rh[p]; if (arr.length < 3 || U.mean(arr) > 2.5) return;
        const key = 'reheat:' + p; seen[key] = true;
        const prev = learned[key] || {};
        learned[key] = { key: key, type: 'reheat', typeLabel: 'Reheating', value: p, n: arr.length, avg: U.round(U.mean(arr), 2), delta: null, confidence: arr.length >= 5 ? 'moderate' : 'low',
          statement: 'Reheated ' + p + ' dishes score low for reheating quality (' + U.fmt(U.mean(arr), 1) + '/5 over ' + arr.length + ' reviews). Planning may prefer them on cook-fresh days.', weight: prev.status === 'edited' ? prev.weight : -0.5, status: prev.status || 'suggested', updated: U.today() };
      });
    }
    // drop stale suggestions that the user never acted on
    Object.keys(learned).forEach((k) => { if (!seen[k] && learned[k].status === 'suggested') delete learned[k]; });
    S().preferences.lastLearnedAt = new Date().toISOString();
    return learned;
  };
  E.statusFactor = { approved: 1, edited: 1, suggested: 0.5, rejected: 0 };
  /** Preference score in [-1, 1] with the matched preferences listed. */
  E.prefScore = function (r, ctx) {
    const learned = S().preferences.learned; let s = 0; const hits = [];
    FEATURE_FNS.forEach(([type, label, fn]) => fn(r).forEach((v) => {
      const p = learned[type + ':' + v.toLowerCase()];
      if (p) { const w = p.weight * (E.statusFactor[p.status] || 0); if (w) { s += w; hits.push(p.value + (w > 0 ? ' +' : ' ') + U.fmt(w, 2)); } }
    }));
    const rh = learned['reheat:' + r.proteinSource];
    if (rh && ctx && ctx.prepAhead) { const w = rh.weight * (E.statusFactor[rh.status] || 0); s += w; if (w) hits.push('reheat ' + U.fmt(w, 2)); }
    const pc = (S().profile.preferredCuisines || []).map((x) => x.toLowerCase());
    if (r.cuisine && pc.indexOf(r.cuisine.toLowerCase()) >= 0) { s += 0.5; hits.push('preferred cuisine +0.5'); }
    return { score: U.clamp(s, -1, 1), hits: hits };
  };

  /* ---------------- eligibility ---------------- */
  E.storageOk = function (r, commute) {
    const c = S().settings.commute; const st = r.storage || {};
    if (!st.portable) return { ok: false, why: 'not marked portable' };
    if (c.microwave && st.microwave) return { ok: true };
    const cold = c.fridge || c.insulatedBag;
    if (st.eatCold && (cold || st.shelfStable)) return { ok: true };
    if (st.shelfStable) return { ok: true };
    return { ok: false, why: !c.microwave && st.microwave && !st.eatCold ? 'needs a microwave' : 'needs cold storage' };
  };
  const SLOT_TYPES = { breakfast: ['breakfast'], lunch: ['lunch', 'dinner'], dinner: ['dinner', 'lunch'], snack: ['snack', 'dessert'], pre: ['snack', 'breakfast'], post: ['snack', 'lunch', 'dinner', 'dessert'] };
  E.slotFits = function (r, slot) {
    const types = r.mealTypes || [];
    if (types.length === 1 && types[0] === 'component') return false;
    if (slot === 'snack' && types.indexOf('dessert') >= 0 && !S().settings.planOptions.desserts) return types.indexOf('snack') >= 0;
    return SLOT_TYPES[slot].some((t) => types.indexOf(t) >= 0);
  };
  /** Hard rules for automatic planning. Returns null when eligible, else a reason string. */
  E.ineligible = function (r, ctx) {
    if (r.archived) return 'archived';
    const blocked = N.blockedReasons(r); if (blocked.length) return blocked[0];
    if (r.rating === 1) return 'rated “Never again”';
    if (r.rating === 2) return 'rated “Didn’t enjoy” (manual selection only)';
    const rot = r.rotation || {};
    if (rot.excluded) return 'excluded from automatic planning';
    if (rot.cooldownUntil && rot.cooldownUntil >= ctx.date) return 'paused until ' + U.fmtShort(rot.cooldownUntil);
    const n = N.recipeNutrition(r); if (!Number.isFinite(n.kcal) || !Number.isFinite(n.p) || !n.kcal) return 'missing nutrition';
    if (ctx.slot && !E.slotFits(r, ctx.slot)) return 'not a ' + ctx.slot + ' recipe';
    if (rot.dayTypes && rot.dayTypes.length && ctx.dayType && rot.dayTypes.indexOf(ctx.dayType) < 0) return 'limited to ' + rot.dayTypes.join('/') + ' days';
    if (rot.commuteOnly && !ctx.commute) return 'commute days only';
    if (rot.seasons && rot.seasons.length && rot.seasons.indexOf(U.season(ctx.date)) < 0) return 'out of season';
    if (ctx.commute && (ctx.slot === 'lunch' || ctx.slot === 'snack')) { const so = E.storageOk(r); if (!so.ok) return 'commute day: ' + so.why; }
    const tm = N.totalMinutes(r);
    if ((ctx.busy || ctx.commute || ctx.mode === 'busy') && tm.min !== null && tm.min > (S().profile.maxCookMin || 45) && !ctx.prepAhead) return 'too long for a busy day';
    // frequency / cooldown
    const last = ctx.lastUse ? ctx.lastUse(r.id) : null;
    if (last && ctx.date) {
      const gap = U.diffDays(last.date, ctx.date);
      const sameBlock = last.block && last.block === ctx.block && rot.allowBlockRepeat !== false;
      const freq = rot.frequency || 'auto';
      const minGap = freq === 'weekly' ? 6 : freq === 'biweekly' ? 13 : freq === 'monthly' ? 27 : (S().settings.defaultCooldownDays || 7);
      if (!sameBlock && gap >= 0 && gap < minGap && !(ctx.allowRepeat && last.planned)) return 'cooldown (' + gap + ' days since last)';
      if (rot.preventConsecutiveWeeks && last.week && last.week === U.addDays(ctx.weekStart, -7)) return 'not repeated in consecutive weeks';
    }
    return null;
  };

  /* ---------------- scoring ---------------- */
  const BASE_W = { rating: 3, macro: 3, recency: 1.5, frequency: 1, prefs: 1.5, cost: 0.5, time: 0.5, training: 1, pantry: 0.5, satisfaction: 1, overlap: 0.5, novelty: 0.3 };
  const MODE_W = {
    comfort: { rating: 5, novelty: 0, recency: 0.8 }, balanced: {}, foodie: { novelty: 2.5, rating: 2, prefs: 1 },
    budget: { cost: 3 }, busy: { time: 3 }, mealprep: { overlap: 3, satisfaction: 1.5 }, surprise: { novelty: 1.5, rating: 2 },
    restaurant: { rating: 4, time: 0, satisfaction: 1.5 }
  };
  E.MODE_QUOTAS = { comfort: { fav: 80, mid: 15, fresh: 5 }, foodie: { fav: 30, mid: 20, fresh: 50 }, surprise: { fav: 34, mid: 33, fresh: 33 } };
  E.quotasFor = (mode) => E.MODE_QUOTAS[mode] || S().settings.rotation;
  E.weights = function (mode) {
    const w = Object.assign({}, BASE_W, MODE_W[mode] || {});
    if (S().settings.planOptions.lowCost) w.cost = Math.max(w.cost, 2);
    if (S().settings.planOptions.usePantry) w.pantry = Math.max(w.pantry, 1.5);
    if (S().settings.planOptions.minimizeWaste) w.overlap = Math.max(w.overlap, 2);
    return w;
  };
  E.LABELS = { rating: 'Your rating', macro: 'Macro fit', recency: 'Not eaten recently', frequency: 'Low recent frequency', prefs: 'Learned preferences', cost: 'Cost', time: 'Prep time', training: 'Training-day fit', pantry: 'Pantry ingredients', satisfaction: 'Past satisfaction', overlap: 'Ingredient overlap', novelty: 'Variety / novelty' };
  /** Portion cap: auto-planning never goes past 3 servings of one recipe, so a tiny snack recipe isn't blown up into a meal. */
  E.MAX_SERVINGS = 3;
  E.maxServings = () => E.MAX_SERVINGS;
  /** Dish family from the title (pizza, burger, taco...), used to keep a week from being five pizzas. */
  const FAMILIES = [['pizza', /\bpizzas?\b/], ['burger', /\b(burgers?|cheeseburgers?|sliders?)\b/], ['taco', /\b(tacos?|burritos?|quesadillas?|enchiladas?|nachos)\b/], ['pasta', /\b(pasta|mac|spaghetti|alfredo|lasagna|penne|ramen|lo mein|noodles?)\b/],
    ['sandwich', /\b(sandwich(es)?|subs?|melts?|wraps?|crunch ?wraps?)\b/], ['bowl', /\bbowls?\b/], ['fries', /\b(fries|tots|chips)\b/], ['oats', /\b(oats|oatmeal)\b/], ['pancake', /\b(pancakes?|waffles?|french toast)\b/], ['salad', /\bsalads?\b/]];
  E.dishFamily = function (r) { const t = U.norm(r.name); const f = FAMILIES.find((x) => x[1].test(t)); return f ? f[0] : null; };
  /** Soft penalty for portions above 2 servings, so a recipe that already fits the slot wins over one that has to be multiplied. */
  E.portionPenalty = (m) => (m > 2 ? 0.2 * (m - 2) : 0) + (m < 0.75 ? 0.1 : 0);
  /** Best portion multiplier for a slot target (steps of 0.25). */
  E.bestPortion = function (n, target) {
    let best = 1, bestErr = Infinity;
    for (let m = 0.5; m <= E.maxServings(n) + 1e-9; m += 0.25) {
      const ep = target.p ? (m * n.p - target.p) / target.p : 0, ek = target.kcal ? (m * n.kcal - target.kcal) / target.kcal : 0;
      const err = 0.6 * Math.abs(ep) + 0.4 * Math.abs(ek) + (m * n.kcal > target.kcal * 1.25 ? 0.5 : 0) + E.portionPenalty(m);
      if (err < bestErr) { bestErr = err; best = m; }
    }
    return best;
  };
  E.score = function (r, ctx) {
    const w = ctx.weights || E.weights(ctx.mode);
    const n = N.recipeNutrition(r); const parts = {};
    parts.rating = ({ 5: 1, 4: 0.85, 3: 0.6, 0: 0.55 })[r.rating || 0] || 0.3;
    if (r.favorite) parts.rating = Math.min(1, parts.rating + 0.1);
    const m = ctx.target ? E.bestPortion(n, ctx.target) : 1;
    if (ctx.target) {
      const pE = ctx.target.p ? Math.min(1, Math.abs(m * n.p - ctx.target.p) / ctx.target.p) : 0;
      const kE = ctx.target.kcal ? Math.min(1, Math.abs(m * n.kcal - ctx.target.kcal) / ctx.target.kcal) : 0;
      parts.macro = U.clamp(1 - 0.6 * pE - 0.4 * kE - E.portionPenalty(m), 0, 1);
    } else parts.macro = 0.5;
    const cons = ctx.consumption ? ctx.consumption[r.id] : null;
    const last = ctx.lastUse ? ctx.lastUse(r.id) : null;
    const lastDate = [cons && cons.last, last && last.date].filter(Boolean).sort().pop();
    parts.recency = lastDate ? U.clamp(Math.abs(U.diffDays(lastDate, ctx.date || U.today())) / 28, 0, 1) : 1;
    parts.frequency = cons ? 1 / (1 + cons.count28 * 0.5) : 1;
    const pref = E.prefScore(r, ctx); parts.prefs = (pref.score + 1) / 2;
    const cost = N.costPerServing(r);
    const perMeal = (S().profile.groceryBudget || 100) / (7 * (S().profile.mealsPerDay || 4));
    parts.cost = cost.cost === null ? 0.5 : U.clamp(1 - (cost.cost * m) / (perMeal * 1.5), 0, 1);
    const tm = N.totalMinutes(r);
    parts.time = tm.min === null ? 0.5 : U.clamp(1 - tm.min / Math.max(20, (S().profile.maxCookMin || 45) * 1.5), 0, 1);
    const carbShare = n.kcal ? (n.c * 4) / n.kcal : 0.4;
    if (ctx.slot && ['lunch', 'dinner', 'pre', 'post', 'breakfast'].indexOf(ctx.slot) >= 0 && ctx.dayType) {
      parts.training = ctx.dayType === 'lower' ? U.clamp(carbShare / 0.5, 0, 1) : ctx.dayType === 'recovery' ? U.clamp(1 - carbShare / 0.55, 0, 1) : 0.6;
    } else parts.training = 0.5;
    if (ctx.pantryNames && ctx.pantryNames.size) {
      const names = r.ingredients.filter((l) => l.qty !== null).map((l) => N.normName(l.name));
      parts.pantry = names.length ? names.filter((x) => ctx.pantryNames.has(x)).length / names.length : 0;
    } else parts.pantry = 0;
    const sat = [E.avgFeedback(r, 'satiety'), E.avgFeedback(r, 'portion')].filter((x) => x !== null);
    const again = r.feedback.filter((f) => f.again === 'yes').length - r.feedback.filter((f) => f.again === 'no').length;
    parts.satisfaction = sat.length ? U.clamp((U.mean(sat) - 1) / 4 + again * 0.05, 0, 1) : 0.5;
    if (ctx.blockNames && ctx.blockNames.size) {
      const names = Array.from(new Set(r.ingredients.map((l) => N.normName(l.name)).filter(Boolean)));
      parts.overlap = names.length ? names.filter((x) => ctx.blockNames.has(x)).length / names.length : 0;
    } else parts.overlap = 0;
    parts.novelty = ctx.usedCuisines ? (ctx.usedCuisines.has(r.cuisine) ? 0.3 : 1) : 0.5;
    if (!r.rating) parts.novelty = Math.min(1, parts.novelty + 0.2);
    if (ctx.mode === 'restaurant' && (r.traits || []).some((t) => t === 'crispy' || t === 'creamy')) parts.novelty = Math.max(parts.novelty, 0.8);
    let tot = 0, wsum = 0; const list = [];
    Object.keys(w).forEach((k) => { if (!w[k]) return; tot += w[k] * parts[k]; wsum += w[k]; list.push({ key: k, label: E.LABELS[k], value: parts[k], weight: w[k] }); });
    return { total: wsum ? tot / wsum : 0, parts: list, portion: m, n: n, prefHits: pref.hits };
  };

  /* ---------------- weekly menu generator ---------------- */
  E.slotsFor = function (dayType) {
    const o = S().settings.planOptions; const slots = ['breakfast'];
    const training = dayType === 'lower' || dayType === 'upper';
    if (o.prePost && training) slots.push('pre');
    slots.push('lunch');
    if (o.snacks) slots.push('snack');
    if (o.prePost && training) slots.push('post');
    slots.push('dinner');
    return slots;
  };
  E.shares = function (slots) {
    const base = { breakfast: 0.25, pre: 0.08, lunch: 0.3, snack: 0.13, post: 0.1, dinner: 0.3 };
    const tot = U.sum(slots.map((s) => base[s]));
    const out = {}; slots.forEach((s) => { out[s] = base[s] / tot; }); return out;
  };
  E.blockOf = function (dayIndex) { const b = S().settings.blocks; return b.A.indexOf(dayIndex) >= 0 ? 'A' : b.B.indexOf(dayIndex) >= 0 ? 'B' : 'B'; };
  E.newItem = (recipeId, servings, extra) => Object.assign({ id: U.uid('pi'), recipeId: recipeId, servings: servings, locked: false }, extra || {});
  E.itemNutrition = function (it) {
    if (it.recipeId) { const r = SP.Store.recipe(it.recipeId); if (!r) return null; return N.add(N.zero(), N.recipeNutrition(r), it.servings || 1); }
    if (it.foodId) { const f = S().foods.find((x) => x.id === it.foodId); return f ? N.add(N.zero(), f.n, it.servings || 1) : null; }
    return null;
  };
  E.dayPlanTotals = function (day) {
    const t = N.zero(); let missing = 0;
    Object.keys(day.slots).forEach((s) => day.slots[s].forEach((it) => { const n = E.itemNutrition(it); if (n) N.add(t, n); else missing++; }));
    t.missing = missing; return t;
  };
  /** Coordinate-descent portion fitting for one plan day. Locked items keep their servings. */
  E.fitPortions = function (day, target) {
    const items = []; Object.keys(day.slots).forEach((s) => day.slots[s].forEach((it) => { if (it.recipeId) { const r = SP.Store.recipe(it.recipeId); if (r) items.push({ it: it, n: N.recipeNutrition(r) }); } }));
    const cost = () => {
      const t = N.zero(); items.forEach((x) => N.add(t, x.n, x.it.servings));
      Object.keys(day.slots).forEach((s) => day.slots[s].forEach((it) => { if (it.foodId) { const n = E.itemNutrition(it); if (n) N.add(t, n); } }));
      const e = (a, b) => (b ? (a - b) / b : 0);
      return 3 * Math.pow(Math.min(0, e(t.p, target.p)), 2) + 1.2 * Math.pow(Math.max(0, e(t.p, target.p)), 2) + 2 * Math.pow(e(t.kcal, target.kcal), 2) + Math.pow(e(t.c, target.c), 2) + Math.pow(e(t.f, target.f), 2);
    };
    for (let pass = 0; pass < 5; pass++) {
      let changed = false;
      items.forEach((x) => {
        if (x.it.locked) return;
        const orig = Math.min(x.it.servings, E.maxServings(x.n)); x.it.servings = orig; let best = orig, bestC = cost() + 0.04 * Math.max(0, orig - 2);
        for (let m = 0.5; m <= E.maxServings(x.n) + 1e-9; m += 0.25) { x.it.servings = m; const c = cost() + 0.04 * Math.max(0, m - 2); if (c < bestC - 1e-9) { bestC = c; best = m; } }
        x.it.servings = best; if (best !== orig) changed = true;
      });
      if (!changed) break;
    }
  };
  E.dayConflicts = function (day, target) {
    const t = E.dayPlanTotals(day), tol = (S().settings.tolerancePct || 10) / 100, out = [];
    if (t.p < target.p * (1 - tol)) out.push('Protein is ' + U.fmt(target.p - t.p) + ' g below target. The eligible recipes for this day are not protein-dense enough; consider adding a protein shake or Greek yogurt as a snack, or rating more high-protein recipes.');
    if (t.kcal > target.kcal * (1 + tol)) out.push('Calories are ' + U.fmt(t.kcal - target.kcal) + ' above target even at the smallest practical portions.');
    if (t.kcal < target.kcal * (1 - tol)) out.push('Calories are ' + U.fmt(target.kcal - t.kcal) + ' below target with the portions available; add a snack or increase a portion.');
    return out;
  };

  /** Build a weekly plan. opts: {weekStart, mode, seed, base (existing plan to keep locked items), copyFrom} */
  E.generateWeek = function (opts) {
    const st = S(); const weekStart = opts.weekStart; const mode = opts.mode || st.settings.planMode;
    const seed = opts.seed || Math.floor(Math.random() * 1e9);
    const rand = U.rng(seed);
    const o = st.settings.planOptions; const w = E.weights(mode);
    const consumption = E.consumption(U.addDays(weekStart, -1));
    const pantryNames = new Set(st.pantry.map((p) => N.normName(p.name)));
    const base = opts.base;
    const uses = {}; // recipeId -> [{date, block, planned, week}]
    const lastUse = (id) => { const a = uses[id]; return a && a.length ? a[a.length - 1] : (consumption[id] ? { date: consumption[id].last } : null); };
    // previous week's plan counts as history for consecutive-week rules
    const prev = st.plans[U.addDays(weekStart, -7)];
    if (prev) prev.days.forEach((d) => Object.keys(d.slots).forEach((s) => d.slots[s].forEach((it) => { if (it.recipeId) (uses[it.recipeId] = uses[it.recipeId] || []).push({ date: d.date, block: null, planned: true, week: prev.weekStart }); })));
    const plan = { id: U.uid('plan'), weekStart: weekStart, mode: mode, seed: seed, generatedAt: new Date().toISOString(), days: [], conflicts: [], notes: [] };
    const recipes = R();
    const quotas = E.quotasFor(mode);
    // count auto slots
    const dates = U.range(weekStart, U.addDays(weekStart, 6));
    const daySlots = dates.map((d) => E.slotsFor(N.dayType(d)));
    let autoTotal = 0;
    daySlots.forEach((slots, i) => slots.forEach((s) => { const locked = base && base.days[i] && (base.days[i].slots[s] || []).some((it) => it.locked); if (!locked) autoTotal++; }));
    const want = { fav: autoTotal * quotas.fav / 100, mid: autoTotal * quotas.mid / 100, fresh: autoTotal * quotas.fresh / 100 };
    const got = { fav: 0, mid: 0, fresh: 0 }; let repeats = 0;
    const usedCuisines = new Set(); const weekNames = new Set(); const blockNames = { A: weekNames, B: weekNames }; // overlap counts across the whole week so both blocks share ingredients
    const dinnersUsed = new Set(); const famWeek = {};
    const blockFirst = { A: {}, B: {} };
    const temp = mode === 'surprise' ? 1.5 : 4; const topK = mode === 'surprise' ? 12 : 6;
    const recordUse = (r, date, block) => {
      (uses[r.id] = uses[r.id] || []).push({ date: date, block: block, planned: true, week: weekStart });
      if (r.cuisine) usedCuisines.add(r.cuisine);
      r.ingredients.forEach((l) => { const nn = N.normName(l.name); if (nn) blockNames[block].add(nn); });
    };
    dates.forEach((date, i) => {
      const dayType = N.dayType(date), commute = N.isCommute(date), block = E.blockOf(i);
      const target = N.targetsFor(date, dayType);
      const slots = daySlots[i]; const shares = E.shares(slots);
      const day = { date: date, dayType: dayType, commute: commute, slots: {} };
      const baseDay = base ? base.days.find((d) => d.date === date) : null;
      const usedToday = new Set();
      const nameKey = (r) => U.norm(r.name);
      const usedNames = new Set(), famToday = new Set(); const useToday = (r) => { usedToday.add(r.id); usedNames.add(nameKey(r)); const f = E.dishFamily(r); if (f) { famToday.add(f); famWeek[f] = (famWeek[f] || 0) + 1; } };
      // keep locked items first
      D.SLOTS.forEach((s) => {
        const keep = baseDay && baseDay.slots[s] ? baseDay.slots[s].filter((it) => it.locked) : [];
        day.slots[s] = keep.map((it) => Object.assign({}, it));
        keep.forEach((it) => { const r = it.recipeId && SP.Store.recipe(it.recipeId); if (r) { recordUse(r, date, block); useToday(r); } });
      });
      slots.forEach((slot) => {
        if (day.slots[slot].length) return; // locked
        const slotTarget = { kcal: target.kcal * shares[slot], p: target.p * shares[slot] };
        // intentional repetition inside a prep block
        const REPEAT_OPT = { breakfast: 'repeatBreakfast', lunch: 'repeatLunch', dinner: 'repeatDinner', snack: 'repeatSnack', pre: 'repeatSnack', post: 'repeatSnack' };
        const repeatKey = o[REPEAT_OPT[slot]] ? slot : null;
        if (repeatKey && blockFirst[block][slot]) {
          const r = SP.Store.recipe(blockFirst[block][slot]);
          const ctx0 = { date: date, slot: slot, dayType: dayType, commute: commute, block: block, weekStart: weekStart, mode: mode, lastUse: lastUse, allowRepeat: true, prepAhead: true };
          if (r && !usedToday.has(r.id) && !usedNames.has(nameKey(r)) && !E.ineligible(r, Object.assign({}, ctx0, { lastUse: null }))) {
            day.slots[slot].push(E.newItem(r.id, E.bestPortion(N.recipeNutrition(r), slotTarget), { auto: true, why: 'Repeated within meal-prep block ' + block }));
            recordUse(r, date, block); useToday(r); repeats++; return;
          }
        }
        const ctx = { date: date, slot: slot, dayType: dayType, commute: commute, block: block, weekStart: weekStart, mode: mode, lastUse: lastUse, consumption: consumption, pantryNames: pantryNames, blockNames: blockNames[block], usedCuisines: usedCuisines, target: slotTarget, weights: w, prepAhead: slot === 'lunch' };
        const cands = [];
        recipes.forEach((r) => {
          if (usedToday.has(r.id) || usedNames.has(nameKey(r))) return;
          if (slot === 'dinner' && o.varyDinners && dinnersUsed.has(r.id)) return;
          if (E.ineligible(r, ctx)) return;
          const b = E.bucket(r); if (b === 'excluded') return;
          const sc = E.score(r, ctx); const fam = E.dishFamily(r);
          // variety: same dish family twice in a day is heavily discounted, and each earlier use this week halves the score
          if (fam) { const k = (famToday.has(fam) ? 0.2 : 1) * Math.pow(0.5, famWeek[fam] || 0); if (k < 1) { sc.total *= k; sc.variety = fam; } }
          cands.push({ r: r, b: b, sc: sc });
        });
        if (!cands.length) {
          plan.conflicts.push({ date: date, slot: slot, msg: 'No eligible ' + D.SLOT_LABEL[slot].toLowerCase() + ' recipes' + (commute && (slot === 'lunch' || slot === 'snack') ? ' for a commute day (needs portable meals that suit your storage settings)' : '') + '. Import or rate more recipes, relax cooldowns, or use the emergency meal builder.' });
          return;
        }
        // bucket choice: largest remaining deficit among buckets that have candidates
        const avail = { fav: cands.some((c) => c.b === 'fav'), mid: cands.some((c) => c.b === 'mid'), fresh: cands.some((c) => c.b === 'fresh') };
        let bucket = null, bestDef = -Infinity;
        ['fav', 'mid', 'fresh'].forEach((b) => { if (!avail[b]) return; const def = (want[b] - got[b]) / Math.max(want[b], 0.5); if (def > bestDef) { bestDef = def; bucket = b; } });
        const pool = cands.filter((c) => c.b === bucket).sort((a, b) => b.sc.total - a.sc.total).slice(0, topK);
        const pick = U.weightedPick(pool.map((c) => ({ item: c, w: Math.pow(c.sc.total, temp) })), rand);
        got[bucket]++;
        const top = pick.sc.parts.slice().sort((a, b) => b.value * b.weight - a.value * a.weight).slice(0, 3).map((p) => p.label.toLowerCase());
        day.slots[slot].push(E.newItem(pick.r.id, pick.sc.portion, { auto: true, score: U.round(pick.sc.total, 3), bucket: bucket, why: ({ fav: 'Favorite rotation', mid: 'Moderate rotation', fresh: 'New / unrated discovery' })[bucket] + ' · strongest factors: ' + top.join(', ') }));
        recordUse(pick.r, date, block); useToday(pick.r);
        if (slot === 'dinner') dinnersUsed.add(pick.r.id);
        if (repeatKey && !blockFirst[block][slot]) blockFirst[block][slot] = pick.r.id;
      });
      E.fitPortions(day, target);
      E.dayConflicts(day, target).forEach((msg) => plan.conflicts.push({ date: date, slot: null, msg: msg }));
      plan.days.push(day);
    });
    const picked = got.fav + got.mid + got.fresh; const unfilled = autoTotal - picked - repeats;
    plan.notes.push('Rotation mix requested: ' + quotas.fav + '% favorites / ' + quotas.mid + '% moderate / ' + quotas.fresh + '% new. Selected: ' + got.fav + ' favorites / ' + got.mid + ' moderate / ' + got.fresh + ' new' + (repeats ? ', plus ' + repeats + ' intentional repeat' + (repeats === 1 ? '' : 's') + ' within prep blocks' : '') + ' (' + autoTotal + ' automatic slots' + (unfilled > 0 ? ', ' + unfilled + ' left empty — see planning notes' : '') + '). When a group has no eligible recipes, its slots go to the other groups; 1–2★ and excluded recipes are never used.' + (!got.fav && !got.mid ? ' You haven’t rated recipes yet, so everything counts as “new” — ratings unlock the favorites rotation.' : ''));
    return plan;
  };
  E.copyWeek = function (fromPlan, weekStart) {
    const p = U.clone(fromPlan); p.id = U.uid('plan'); p.weekStart = weekStart; p.generatedAt = new Date().toISOString(); p.copiedFrom = fromPlan.weekStart; p.conflicts = []; p.notes = ['Copied from the week of ' + U.fmtShort(fromPlan.weekStart) + '.'];
    p.days.forEach((d, i) => { d.date = U.addDays(weekStart, i); d.dayType = N.dayType(d.date); d.commute = N.isCommute(d.date); Object.keys(d.slots).forEach((s) => d.slots[s].forEach((it) => { it.id = U.uid('pi'); })); });
    return p;
  };

  /* ---------------- replacement ---------------- */
  E.alternatives = function (item, ctx) {
    const cur = item.recipeId ? SP.Store.recipe(item.recipeId) : null;
    const targetN = E.itemNutrition(item) || N.zero();
    const reason = ctx.reason;
    const consumption = E.consumption(ctx.date);
    const pantryNames = new Set(S().pantry.map((p) => N.normName(p.name)));
    const out = [];
    R().forEach((r) => {
      if (cur && r.id === cur.id) return;
      const why = E.ineligible(r, { date: ctx.date, slot: ctx.slot, dayType: ctx.dayType, commute: ctx.commute, busy: reason === 'time' });
      if (why) return;
      if (reason === 'disliked' && cur && r.rating && cur.rating && r.rating < cur.rating) return;
      const n = N.recipeNutrition(r);
      const m = E.bestPortion(n, { p: targetN.p, kcal: targetN.kcal });
      const d = (a, b) => (b ? Math.abs(a - b) / b : 0);
      const sim = U.clamp(1 - (0.4 * d(m * n.p, targetN.p) + 0.3 * d(m * n.kcal, targetN.kcal) + 0.15 * d(m * n.c, targetN.c) + 0.15 * d(m * n.f, targetN.f)), 0, 1);
      let rs = 0.5; let note = '';
      const tm = N.totalMinutes(r); const cost = N.costPerServing(r);
      const last = consumption[r.id] ? consumption[r.id].last : null;
      if (reason === 'craving' || reason === 'recent') { rs = cur && r.cuisine !== cur.cuisine ? 0.9 : 0.5; rs *= last ? U.clamp(U.diffDays(last, ctx.date) / 21, 0.2, 1) : 1; note = r.cuisine ? r.cuisine : ''; }
      if (reason === 'ingredients') { const names = r.ingredients.filter((l) => l.qty !== null).map((l) => N.normName(l.name)); rs = names.length ? names.filter((x) => pantryNames.has(x)).length / names.length : 0; note = Math.round(rs * 100) + '% of ingredients in pantry'; }
      if (reason === 'time') { rs = tm.min === null ? 0.4 : U.clamp(1 - tm.min / 45, 0, 1); note = tm.min ? '~' + tm.min + ' min' + (tm.estimated ? ' (est.)' : '') : 'time not listed'; }
      if (reason === 'expensive') { const cc = cost.cost; const c0 = cur ? N.costPerServing(cur).cost : null; rs = cc === null ? 0.3 : (c0 ? U.clamp(1 - cc / c0, 0, 1) : 0.6); note = cc === null ? 'no prices entered' : U.money(cc * m) + ' per portion'; }
      if (reason === 'disliked') { rs = (r.rating || 2.5) / 5; note = r.rating ? r.rating + '★' : 'unrated'; }
      if (reason === 'filling') { const fs = E.avgFeedback(r, 'satiety'); rs = U.clamp(((n.p + (n.fiber || 0) * 2) * m) / Math.max(targetN.p + (targetN.fiber || 0) * 2, 1) * 0.6 + (fs ? fs / 5 * 0.4 : 0.2), 0, 1); note = U.fmt(n.p * m) + ' g protein' + (n.fiber ? ', ' + U.fmt(n.fiber * m) + ' g fiber' : ''); }
      if (reason === 'sweet' || reason === 'savory') { rs = (r.flavor === reason || (reason === 'sweet' && (r.mealTypes || []).indexOf('dessert') >= 0)) ? 1 : 0.1; }
      out.push({ recipe: r, servings: m, n: N.add(N.zero(), n, m), score: 0.55 * sim + 0.3 * rs + 0.15 * (({ 5: 1, 4: 0.85, 3: 0.6, 0: 0.55 })[r.rating || 0] || 0.3), sim: sim, note: note });
    });
    return out.sort((a, b) => b.score - a.score).slice(0, 5);
  };

  /* ---------------- macro rescue ---------------- */
  E.rescue = function (remaining, opts) {
    opts = opts || {};
    const date = opts.date || U.today();
    const pantryNames = new Set(S().pantry.map((p) => N.normName(p.name)));
    const cands = [];
    R().forEach((r) => {
      if (r.archived || N.blockedReasons(r).length || r.rating === 1 || r.rating === 2) return;
      if ((r.mealTypes || []).length === 1 && r.mealTypes[0] === 'component') return;
      const n = N.recipeNutrition(r); if (!Number.isFinite(n.kcal) || !n.kcal || !Number.isFinite(n.p)) return;
      if (opts.commute && !E.storageOk(r).ok) return;
      const names = r.ingredients.filter((l) => l.qty !== null).map((l) => N.normName(l.name));
      const pantry = names.length ? names.filter((x) => pantryNames.has(x)).length / names.length : 0;
      const tm = N.totalMinutes(r);
      cands.push({ type: 'recipe', ref: r, name: r.name, n: n, rating: r.rating, pantry: pantry, time: tm.min, cost: N.costPerServing(r).cost });
    });
    S().foods.forEach((f) => {
      if ((f.allergens || []).some((a) => (S().profile.allergies || []).indexOf(a) >= 0)) return;
      const ex = (S().profile.excluded || []).some((x) => x && f.name.toLowerCase().indexOf(String(x).toLowerCase()) >= 0); if (ex) return;
      cands.push({ type: 'food', ref: f, name: f.name + (f.brand ? ' (' + f.brand + ')' : ''), n: f.n, rating: 0, pantry: 0.5, time: 2, cost: null });
    });
    const remK = Math.max(0, remaining.kcal), remP = Math.max(0, remaining.p);
    if (remK < 30) return [];
    const evalCombo = (parts) => {
      const t = N.zero(); parts.forEach((p) => N.add(t, p.c.n, p.m));
      if (t.kcal > remK * 1.1 + 20) return null;
      const pFit = remP > 0 ? U.clamp(t.p / remP, 0, 1.2) : 1;
      const kFit = 1 - Math.abs(remK - t.kcal) / Math.max(remK, 1);
      const pref = U.mean(parts.map((p) => ({ 5: 1, 4: 0.85, 3: 0.6, 0: 0.55 })[p.c.rating || 0]));
      const pantry = U.mean(parts.map((p) => p.c.pantry)); const time = U.mean(parts.map((p) => (p.c.time === null ? 0.5 : U.clamp(1 - p.c.time / 60, 0, 1))));
      const score = 0.45 * Math.min(pFit, 1) + 0.2 * kFit + 0.15 * pref + 0.1 * pantry + 0.1 * time - (parts.length - 1) * 0.03;
      return { parts: parts, total: t, score: score };
    };
    const singles = [];
    cands.forEach((c) => {
      const steps = c.type === 'food' ? [1, 2] : [0.5, 0.75, 1, 1.5, 2];
      steps.forEach((m) => { const e = evalCombo([{ c: c, m: m }]); if (e) singles.push(e); });
    });
    singles.sort((a, b) => b.score - a.score);
    const best = {}; singles.forEach((s) => { const k = s.parts[0].c.name; if (!best[k]) best[k] = s; });
    const uniq = Object.values(best).sort((a, b) => b.score - a.score);
    const pairs = [];
    const topS = uniq.slice(0, 18);
    topS.forEach((a, i) => topS.slice(i + 1).forEach((b) => {
      const e = evalCombo([{ c: a.parts[0].c, m: a.parts[0].m > 1 ? 1 : a.parts[0].m }, { c: b.parts[0].c, m: b.parts[0].m > 1 ? 1 : b.parts[0].m }]);
      if (e) pairs.push(e);
    }));
    const all = uniq.concat(pairs).sort((a, b) => b.score - a.score);
    const out = []; const seen = new Set();
    all.forEach((x) => { const k = x.parts.map((p) => p.c.name).sort().join('+'); if (!seen.has(k) && out.length < (opts.limit || 6)) { seen.add(k); out.push(x); } });
    return out;
  };

  /* ---------------- emergency meal builder ---------------- */
  E.emergency = function (remaining, cond) {
    cond = cond || S().settings.commute;
    const cold = cond.fridge || cond.insulatedBag;
    const foods = S().foods.filter((f) => (f.storage === 'shelf' || (f.storage === 'cold' && cold)) && !(f.allergens || []).some((a) => (S().profile.allergies || []).indexOf(a) >= 0));
    const remP = Math.max(0, remaining.p), remK = Math.max(0, remaining.kcal);
    const target = { p: Math.min(remP, 45) || 30, kcal: Math.min(remK, 650) || 450 };
    const chosen = []; const t = N.zero();
    for (let k = 0; k < 4; k++) {
      let best = null, bestS = -Infinity;
      foods.forEach((f) => {
        if (chosen.some((c) => c.id === f.id)) return;
        if (t.kcal + f.n.kcal > target.kcal * 1.15) return;
        const needP = Math.max(0, target.p - t.p), needK = Math.max(0, target.kcal - t.kcal);
        const s = (needP > 5 ? Math.min(f.n.p, needP) / Math.max(f.n.kcal, 1) * 10 : 0) + (needP <= 5 ? Math.min(f.n.kcal, needK) / Math.max(needK, 1) : 0) + (f.n.fiber || 0) * 0.02;
        if (s > bestS) { bestS = s; best = f; }
      });
      if (!best || bestS <= 0.05) break;
      chosen.push(best); N.add(t, best.n);
      if (t.p >= target.p - 5 && t.kcal >= target.kcal * 0.8) break;
    }
    return { items: chosen, total: t, target: target, coldAvailable: cold };
  };

  /* ---------------- similar recipes ---------------- */
  E.similar = function (r, limit) {
    const n = N.recipeNutrition(r); if (!Number.isFinite(n.kcal)) return [];
    return R().filter((x) => x.id !== r.id && !x.archived && x.rating !== 1 && !N.blockedReasons(x).length && (x.mealTypes || []).some((t) => (r.mealTypes || []).indexOf(t) >= 0))
      .map((x) => { const m = N.recipeNutrition(x); const d = Math.abs(m.p - n.p) / Math.max(n.p, 1) + Math.abs(m.kcal - n.kcal) / Math.max(n.kcal, 1) * 0.7; return { r: x, d: d }; })
      .filter((x) => Number.isFinite(x.d)).sort((a, b) => a.d - b.d).slice(0, limit || 5).map((x) => x.r);
  };

  SP.E = E;
})(window.SP = window.SP || {});
