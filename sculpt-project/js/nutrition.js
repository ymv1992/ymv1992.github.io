/* The Sculpt Project — nutrition engine.
   Targets & energy math, day totals & adherence, unit conversion, recipe nutrition & scaling,
   eligibility (allergies/exclusions), categories, costs, grocery aggregation, recipe text parsing. */
(function (SP) {
  'use strict';
  const U = SP.U, D = SP.D;
  const N = {};
  const S = () => SP.Store.state;

  /* ---------------- energy ---------------- */
  N.kcal = (p, c, f) => 4 * (p || 0) + 4 * (c || 0) + 9 * (f || 0);
  N.lbToKg = (lb) => lb * 0.45359237;
  N.inToCm = (i) => i * 2.54;
  /** Mifflin-St Jeor BMR */
  N.bmr = function (profile, weightLb) {
    const w = weightLb || profile.currentWeight || profile.startWeight;
    if (!w || !profile.heightIn || !profile.age) return null;
    const base = 10 * N.lbToKg(w) + 6.25 * N.inToCm(profile.heightIn) - 5 * profile.age;
    return base + (profile.sex === 'male' ? 5 : -161);
  };
  N.ACTIVITY = [[1.2, 'Sedentary (desk job, little movement)'], [1.375, 'Lightly active'], [1.55, 'Moderately active (training 4–5×/week, 7–10k steps)'], [1.725, 'Very active'], [1.9, 'Extremely active']];
  /** TDEE = BMR × activity factor. Exercise calories are NOT added on top (factor already includes training). */
  N.tdee = function (profile, weightLb) {
    const b = N.bmr(profile, weightLb);
    return b === null ? null : b * (S().settings.activityFactor || 1.55);
  };

  /* ---------------- schedule & targets ---------------- */
  N.dayType = function (date) {
    const o = S().dayOverrides[date];
    if (o && o.dayType) return o.dayType;
    const sch = S().schedule[U.dow(date)];
    return sch ? sch.dayType : 'recovery';
  };
  N.isCommute = function (date) {
    const o = S().dayOverrides[date];
    if (o && typeof o.commute === 'boolean') return o.commute;
    const sch = S().schedule[U.dow(date)];
    return !!(sch && sch.commute);
  };
  N.targetVersion = function (date) {
    const list = S().targets.slice().sort((a, b) => (a.effective < b.effective ? -1 : 1));
    let v = list[0];
    list.forEach((t) => { if (t.effective <= date) v = t; });
    return v;
  };
  N.targetsFor = function (date, dayType) {
    const v = N.targetVersion(date);
    const dt = dayType || N.dayType(date);
    const m = v.day[dt] || v.day.recovery;
    return { p: m.p, c: m.c, f: m.f, kcal: N.kcal(m.p, m.c, m.f), fiber: v.fiber, waterOz: v.waterOz, dayType: dt, versionId: v.id };
  };
  N.weeklyTargetAvg = function (date) {
    const ws = U.weekStart(date);
    return U.mean(U.range(ws, U.addDays(ws, 6)).map((d) => N.targetsFor(d).kcal));
  };

  /* ---------------- weight ---------------- */
  N.weightOn = function (date) { // latest scale weight on or before date
    const m = S().measurements.filter((x) => x.weight && x.date <= date).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    return m ? m.weight : (S().profile.currentWeight || S().profile.startWeight);
  };
  N.avgWeight = function (endDate, days) {
    const start = U.addDays(endDate, -(days - 1));
    const v = S().measurements.filter((m) => m.weight && m.date >= start && m.date <= endDate).map((m) => m.weight);
    return { avg: U.mean(v), n: v.length };
  };

  /* ---------------- food log totals ---------------- */
  N.zero = () => ({ kcal: 0, p: 0, c: 0, f: 0, fiber: 0 });
  N.add = function (a, b, k) {
    k = k === undefined ? 1 : k;
    ['kcal', 'p', 'c', 'f', 'fiber'].forEach((x) => { a[x] = (a[x] || 0) + (Number.isFinite(b[x]) ? b[x] : 0) * k; });
    return a;
  };
  N.entryFactor = function (e) {
    if (e.status === 'consumed') return 1;
    if (e.status === 'partial') return U.clamp(U.num(e.fraction) || 0, 0, 1);
    return 0; // skipped / replaced do not count
  };
  N.entries = (date) => S().foodLog.filter((e) => e.date === date);
  N.dayTotals = function (date) {
    const t = N.zero(); let n = 0;
    N.entries(date).forEach((e) => { const k = N.entryFactor(e); if (k > 0) { N.add(t, e.n || {}, k); n++; } });
    t.entries = n;
    return t;
  };
  /** A day counts as sufficiently logged if the user marked it complete, or ≥2 eaten entries covering ≥50% of target kcal. */
  N.dayComplete = function (date) {
    const d = S().days[date];
    if (d && d.complete === true) return true;
    if (d && d.complete === false) return false;
    const t = N.dayTotals(date);
    return t.entries >= 2 && t.kcal >= 0.5 * N.targetsFor(date).kcal;
  };
  N.adherence = function (date) {
    const t = N.dayTotals(date), g = N.targetsFor(date), tol = (S().settings.tolerancePct || 10) / 100;
    const pct = (a, b) => (b ? a / b : null);
    const res = { totals: t, target: g, kcalPct: pct(t.kcal, g.kcal), pPct: pct(t.p, g.p), cPct: pct(t.c, g.c), fPct: pct(t.f, g.f) };
    res.kcalOk = Math.abs(1 - res.kcalPct) <= tol;
    res.proteinOk = res.pPct >= 1 - tol;
    res.within = res.kcalOk && res.proteinOk;
    return res;
  };
  /** Averages over the last `days` days ending at endDate, using only sufficiently logged days. */
  N.intakeAverage = function (endDate, days) {
    const dates = U.range(U.addDays(endDate, -(days - 1)), endDate);
    const done = dates.filter(N.dayComplete);
    const tot = done.map(N.dayTotals);
    return {
      days: days, logged: done.length, kcal: U.mean(tot.map((t) => t.kcal)), p: U.mean(tot.map((t) => t.p)), c: U.mean(tot.map((t) => t.c)), f: U.mean(tot.map((t) => t.f)),
      targetKcal: U.mean(done.map((d) => N.targetsFor(d).kcal)), dates: done
    };
  };

  /* ---------------- units ---------------- */
  N.MASS = { g: 1, kg: 1000, mg: 0.001, oz: 28.3495, lb: 453.592 };
  N.VOL = { ml: 1, l: 1000, tsp: 4.92892, tbsp: 14.7868, cup: 236.588, 'fl oz': 29.5735, floz: 29.5735, pint: 473.176, quart: 946.353 };
  N.COUNT = ['each', 'clove', 'slice', 'scoop', 'piece', 'can', 'serving', 'bag', 'packet', 'stick', 'sheet', 'handful', 'pinch', 'dash', 'large', 'medium', 'small'];
  N.normUnit = function (u) {
    u = String(u || '').toLowerCase().trim().replace(/\.$/, '');
    const map = { gram: 'g', grams: 'g', gr: 'g', kilogram: 'kg', ounce: 'oz', ounces: 'oz', lbs: 'lb', pound: 'lb', pounds: 'lb', teaspoon: 'tsp', teaspoons: 'tsp', t: 'tsp',
      tablespoon: 'tbsp', tablespoons: 'tbsp', tbs: 'tbsp', tbl: 'tbsp', cups: 'cup', c: 'cup', milliliter: 'ml', milliliters: 'ml', millilitre: 'ml', liter: 'l', liters: 'l', litre: 'l',
      'fluid ounce': 'fl oz', 'fluid ounces': 'fl oz', 'fl. oz': 'fl oz', 'fl oz': 'fl oz', floz: 'fl oz', cloves: 'clove', slices: 'slice', scoops: 'scoop', pieces: 'piece', cans: 'can', servings: 'serving', '': 'each', x: 'each', whole: 'each' };
    return map[u] !== undefined ? map[u] : u;
  };
  N.family = function (u) {
    u = N.normUnit(u);
    if (N.MASS[u]) return 'mass';
    if (N.VOL[u]) return 'volume';
    return 'count';
  };
  /** Convert a quantity to grams for a given DB ingredient. Never guesses density. */
  N.toGrams = function (qty, unit, ingr) {
    const u = N.normUnit(unit);
    if (!Number.isFinite(qty)) return { g: null, reason: 'no quantity' };
    if (N.MASS[u]) return { g: qty * N.MASS[u] };
    if (N.VOL[u]) {
      if (ingr && ingr.density) return { g: qty * N.VOL[u] * ingr.density };
      return { g: null, reason: 'needs a density (g per ml) to convert volume to weight' };
    }
    if (ingr && ingr.eachG) return { g: qty * ingr.eachG };
    return { g: null, reason: 'needs a weight per ' + u };
  };

  /* ---------------- ingredient matching ---------------- */
  N.ingredient = (id) => S().ingredients.find((i) => i.id === id) || null;
  const PREP_WORDS = /\b(raw|uncooked|fresh|freshly|chopped|minced|diced|sliced|thinly|finely|cubed|shredded|grated|cut into.*|to taste|optional|large|medium|small|boneless|skinless|organic|plain|of choice|your choice|or any.*|divided|packed|softened|melted|weighed raw|drained|rinsed|peeled|halved|crushed|ground(?= (cinnamon|cumin|pepper|nutmeg))|lean)\b/g;
  N.normName = function (name) {
    let s = U.norm(String(name || '').replace(/\([^)]*\)/g, ' ').split(',')[0]);
    // "X or Y" alternatives: shop for the first one
    const alt = s.split(/\s+or\s+|\s+or$/)[0]; if (alt.trim()) s = alt;
    s = s.replace(/\b\d+(\s+\d+)*\s*(oz|g|lb|lbs|ml|kg)?\b/g, ' ') // stray numbers from PDF text ("96/4 ground beef", "juice of 1.5 lemon")
      .replace(/^\s*(a\s+)?(handful|pinch|dash|splash|sprinkle|drizzle|squeeze|juice|zest|garnish)\s+(of\s+|with\s+)?/, ' ');
    s = s.replace(PREP_WORDS, ' ').replace(/\s+/g, ' ').trim();
    s = s.replace(/(berr|cherr|jell|anchov|cranberr)ies\b/g, '$1y').replace(/\b(\w{3,}[^aeiou])oes\b/g, '$1o'); // berries → berry, tomatoes → tomato
    s = s.replace(/\b(\w{4,})s\b/g, (m, w) => (/(ss|us|is)$/.test(m) ? m : w)); // naive singular
    return s.trim();
  };
  let matchCache = {};
  N.clearMatchCache = () => { matchCache = {}; };
  /** Best DB ingredient for a free-text name, with a 0..1 confidence. */
  N.matchIngredient = function (name) {
    const key = U.norm(name);
    if (matchCache[key] !== undefined) return matchCache[key];
    const nn = N.normName(name); const toks = new Set(nn.split(' ').filter((t) => t.length > 1));
    let best = null, bestScore = 0;
    S().ingredients.forEach((ing) => {
      const names = [ing.name].concat(ing.aliases || []);
      names.forEach((cand) => {
        const cn = N.normName(cand);
        if (!cn) return;
        let score;
        if (cn === nn) score = 1;
        else if ((' ' + nn + ' ').indexOf(' ' + cn + ' ') >= 0) score = 0.75 + Math.min(0.2, cn.length / 100);
        else {
          const ct = cn.split(' ').filter((t) => t.length > 1);
          const hit = ct.filter((t) => toks.has(t)).length;
          score = ct.length ? (hit / ct.length) * (hit / Math.max(toks.size, 1)) * 0.7 : 0;
        }
        if (score > bestScore) { bestScore = score; best = ing; }
      });
    });
    const res = bestScore >= 0.45 ? { ingredient: best, score: bestScore } : null;
    matchCache[key] = res;
    return res;
  };

  /* ---------------- recipe nutrition ---------------- */
  /** Totals for the whole batch computed from linked ingredients. */
  N.calcFromIngredients = function (r) {
    const tot = N.zero(); const missing = [];
    let grams = 0;
    r.ingredients.forEach((line) => {
      const ingr = line.ingredientId ? N.ingredient(line.ingredientId) : null;
      if (!ingr) { if (line.qty !== null && line.qty !== undefined) missing.push(line.name + ' (not linked to the food database)'); return; }
      const g = N.toGrams(U.num(line.qty), line.unit, ingr);
      if (g.g === null) { missing.push(line.name + ' — ' + g.reason); return; }
      grams += g.g;
      N.add(tot, ingr.per100, g.g / 100);
    });
    return { total: tot, grams: grams, missing: missing };
  };
  /** Per-serving nutrition with provenance. */
  N.recipeNutrition = function (r) {
    if (r.nutritionMode === 'calculated') {
      const c = N.calcFromIngredients(r);
      const per = N.add(N.zero(), c.total, 1 / (r.servings || 1));
      per.source = 'calculated'; per.complete = c.missing.length === 0; per.missing = c.missing; per.servingG = c.grams / (r.servings || 1);
      return per;
    }
    const n = r.nutrition || {};
    return { kcal: n.kcal, p: n.p, c: n.c, f: n.f, fiber: n.fiber, source: r.nutritionSource === 'book' ? 'book' : 'manual', complete: [n.kcal, n.p, n.c, n.f].every(Number.isFinite), missing: [] };
  };
  N.sourceLabel = { book: 'As printed in cookbook', manual: 'Entered manually', calculated: 'Calculated from ingredients (estimate)', label: 'Nutrition label', estimate: 'Estimate' };

  /* ---------------- scaling ---------------- */
  /** Return scaled ingredient lines for a factor applied to the whole batch. */
  N.scaleLines = function (r, factor) {
    return r.ingredients.map((l) => Object.assign({}, l, { qty: Number.isFinite(U.num(l.qty)) ? U.num(l.qty) * factor : l.qty }));
  };
  /** Compute a batch factor for the scaling modes. Returns {factor, portions, note}. */
  N.scaleFactor = function (r, mode, value, extra) {
    const per = N.recipeNutrition(r);
    const v = U.num(value);
    if (!Number.isFinite(v) || v <= 0) return { factor: 1, portions: r.servings, note: 'Enter a positive number.' };
    if (mode === 'servings') return { factor: v / r.servings, portions: v };
    if (mode === 'protein') { // grams of protein wanted in ONE portion -> portion size multiplier
      if (!per.p) return { factor: 1, portions: r.servings, note: 'This recipe has no protein value.' };
      return { factor: 1, portions: r.servings, portionMult: v / per.p, note: 'Eat ' + U.fmt(v / per.p, 2) + ' servings to get ' + v + ' g protein.' };
    }
    if (mode === 'calories') {
      if (!per.kcal) return { factor: 1, portions: r.servings, note: 'This recipe has no calorie value.' };
      return { factor: 1, portions: r.servings, portionMult: v / per.kcal, note: U.fmt(v / per.kcal, 2) + ' servings fit ' + v + ' kcal.' };
    }
    if (mode === 'ingredient') { // set one line's quantity (in its own unit) and scale the rest
      const line = r.ingredients.find((l) => l.id === extra);
      const q = line ? U.num(line.qty) : null;
      if (!q) return { factor: 1, portions: r.servings, note: 'Pick an ingredient that has a quantity.' };
      return { factor: v / q, portions: r.servings * v / q };
    }
    return { factor: 1, portions: r.servings };
  };
  const FRACS = [[0.125, '⅛'], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾']];
  N.fmtQty = function (q, unit) {
    if (q === null || q === undefined || !Number.isFinite(q)) return '';
    const u = N.normUnit(unit);
    if (u === 'g' || u === 'ml') return q >= 100 ? String(Math.round(q)) : String(U.round(q, q < 10 ? 1 : 0));
    const whole = Math.floor(q + 1e-9), frac = q - whole;
    if (['tsp', 'tbsp', 'cup', 'each', 'clove', 'slice', 'scoop', 'piece', 'can', 'serving', 'stick', 'sheet', 'lb'].indexOf(u) >= 0 && frac > 0.06) {
      let best = null;
      FRACS.forEach((f) => { if (Math.abs(f[0] - frac) < 0.06) best = f[1]; });
      if (best) return (whole ? whole + ' ' : '') + best;
      if (frac > 0.94) return String(whole + 1);
    }
    return String(U.round(q, q < 10 ? 2 : 1));
  };
  N.fmtLine = function (l, factor) {
    const q = Number.isFinite(U.num(l.qty)) ? U.num(l.qty) * (factor || 1) : null;
    const unit = l.unit && l.unit !== 'each' ? ' ' + l.unit : '';
    return (q !== null ? N.fmtQty(q, l.unit) + unit + ' ' : '') + l.name;
  };

  /* ---------------- allergies, exclusions, categories ---------------- */
  N.recipeText = (r) => (r.name + ' ' + r.ingredients.map((i) => i.name).join(' ')).toLowerCase();
  N.recipeAllergens = function (r) {
    const found = new Set();
    r.ingredients.forEach((l) => {
      const ingr = l.ingredientId ? N.ingredient(l.ingredientId) : null;
      if (ingr) ingr.allergens.forEach((a) => found.add(a));
      Object.keys(D.ALLERGEN_PATTERNS).forEach((a) => {
        if (D.ALLERGEN_PATTERNS[a].test(l.name) && !/dairy[- ]free|vegan|gluten[- ]free|egg[- ]free|nut[- ]free/i.test(l.name)) found.add(a);
      });
    });
    return Array.from(found);
  };
  /** Reasons a recipe is blocked by explicit allergies / excluded ingredients (always wins over ratings). */
  let blockCache = {}, catCache = {};
  N.invalidate = function () { blockCache = {}; catCache = {}; matchCache = {}; };
  N.blockedReasons = function (r) {
    if (blockCache[r.id]) return blockCache[r.id];
    return (blockCache[r.id] = N.blockedReasonsRaw(r));
  };
  N.blockedReasonsRaw = function (r) {
    const p = S().profile, out = [];
    const al = N.recipeAllergens(r);
    (p.allergies || []).forEach((a) => { if (al.indexOf(a) >= 0) out.push('Contains ' + (D.ALLERGENS[a] || a)); });
    const text = N.recipeText(r);
    (p.excluded || []).forEach((x) => { const k = String(x).toLowerCase().trim(); if (k && text.indexOf(k) >= 0) out.push('Contains excluded ingredient “' + x + '”'); });
    return out;
  };
  N.totalMinutes = function (r) {
    const t = (U.num(r.prepMin) || 0) + (U.num(r.cookMin) || 0);
    if (t > 0) return { min: t, estimated: false };
    if (U.num(r.timedStepMinutes)) return { min: U.num(r.timedStepMinutes) + 10, estimated: true };
    return { min: null, estimated: true };
  };
  N.categories = function (r) {
    if (catCache[r.id]) return catCache[r.id];
    return (catCache[r.id] = N.categoriesRaw(r));
  };
  N.categoriesRaw = function (r) {
    const set = new Set(r.tags || []);
    const n = N.recipeNutrition(r);
    (r.mealTypes || []).forEach((t) => set.add(t));
    if (Number.isFinite(n.kcal) && n.kcal > 0) {
      const pk = (n.p * 4) / n.kcal;
      if (n.c >= 45 && n.p >= 25) set.add('glute-fuel');
      if (pk >= 0.4 && n.f <= 15 && n.p >= 20) set.add('lean-protein');
      if (n.c <= 30 && n.p >= 25) set.add('recovery');
      if ((r.mealTypes || []).indexOf('dessert') >= 0 && n.p >= 8) set.add('dessert');
      if (n.c >= 30 && n.f <= 12 && n.p >= 10) set.add('pre-workout');
      if (n.p >= 25 && n.c >= 25) set.add('post-workout');
    }
    const eq = (r.equipment || []).join(' ');
    const cookText = r.name + ' ' + (r.instructions || []).join(' ');
    if (!/oven|stovetop|air fryer|waffle|slow cooker|instant pot|microwave|skillet|grill/.test(eq) && !/\b(bake[sd]?|baking|cook(ed|ing)?|roast(ed)?|fr(y|ied)|grill(ed)?|saut[eé]|simmer|boil|brown|sear|microwave|heat|toast(ed)?|preheat|air[- ]?fr|oven|skillet|pan|waffle)\b/i.test(cookText)) set.add('no-cook');
    if (r.storage && r.storage.microwave) set.add('microwave');
    if (r.storage && r.storage.portable) set.add('commute');
    if (r.freezer) set.add('freezer');
    const cost = N.costPerServing(r);
    if (cost.cost !== null && cost.cost <= 3) set.add('budget');
    const tm = N.totalMinutes(r);
    if (tm.min !== null && tm.min <= 30) set.add('under-30');
    return set;
  };

  /* ---------------- prices & cost ---------------- */
  // state.prices[key] = {price, qty, unit, source:'user', updated}; key = normalized ingredient name
  N.priceFor = (name) => S().prices[N.normName(name)] || null;
  N.lineCost = function (line, factor) {
    const pr = N.priceFor(line.name);
    const q = U.num(line.qty);
    if (!pr || !Number.isFinite(q)) return null;
    const lf = N.family(line.unit), pf = N.family(pr.unit);
    let amount = null;
    const ingr = line.ingredientId ? N.ingredient(line.ingredientId) : (N.matchIngredient(line.name) || {}).ingredient;
    if (lf === pf) {
      if (lf === 'mass') amount = q * N.MASS[N.normUnit(line.unit)] / (pr.qty * N.MASS[N.normUnit(pr.unit)]);
      else if (lf === 'volume') amount = q * N.VOL[N.normUnit(line.unit)] / (pr.qty * N.VOL[N.normUnit(pr.unit)]);
      else amount = q / pr.qty;
    } else {
      const g1 = N.toGrams(q, line.unit, ingr).g, g2 = N.toGrams(pr.qty, pr.unit, ingr).g;
      if (g1 !== null && g2) amount = g1 / g2;
    }
    return amount === null ? null : amount * pr.price * (factor || 1);
  };
  N.costPerServing = function (r) {
    if (Number.isFinite(U.num(r.costPerServing))) return { cost: U.num(r.costPerServing), complete: true, source: 'manual' };
    let total = 0, priced = 0, needed = 0;
    r.ingredients.forEach((l) => {
      if (!Number.isFinite(U.num(l.qty))) return;
      needed++;
      const c = N.lineCost(l);
      if (c !== null) { total += c; priced++; }
    });
    if (!priced) return { cost: null, complete: false, priced: 0, needed: needed };
    return { cost: total / (r.servings || 1), complete: priced === needed, priced: priced, needed: needed, source: 'user prices' };
  };

  /* ---------------- grocery aggregation ---------------- */
  N.aisleFor = function (name, ingr) {
    if (ingr && ingr.aisle) return ingr.aisle;
    for (const [aisle, re] of D.AISLE_KEYWORDS) if (re.test(name)) return aisle;
    return 'pantry';
  };
  /** items: [{recipe, portions}] where portions = number of servings eaten. Returns aggregated list. */
  /** Lines from PDF-parsed recipes that are really cooking steps, serving notes or nutrition text, not something to buy. */
  N.notShoppable = function (name) {
    const t = U.norm(String(name || '').replace(/\([^)]*(\)|$)/g, ' ')); // ignore "(I used …)" style notes
    if (!t) return true;
    if (/^(add|mix|place|cook|bake|stir|combine|serve|top|preheat|pour|whisk|fold|spread|transfer|remove|cut|slice|season|flip|air fry|fry|let|then|repeat|optional|for the|to serve|f for|minutes?|once|until|enjoy|with|from|one|this|and|or|make|use)\b/.test(t)) return true;
    if (/\b(total (fat|carbohydrate|carbs|protein)|calories|kcal|per serving|sodium \d|serving size)\b/.test(t)) return true;
    if (/\b(it is|should|mine were|you can|i used|if you|until golden)\b/.test(t)) return true;
    return t.split(' ').length > 12;
  };
  N.aggregate = function (items) {
    const map = {}; N.aggregate.skipped = 0;
    items.forEach((it) => {
      const r = it.recipe; if (!r) return;
      const factor = it.portions / (r.servings || 1);
      r.ingredients.forEach((l) => {
        const nn = N.normName(l.name);
        if (!nn || /^(water|ice|cold water|hot water|warm water)$/.test(nn) || N.notShoppable(l.name)) { if (nn && N.notShoppable(l.name)) N.aggregate.skipped++; return; }
        const linked = l.ingredientId ? N.ingredient(l.ingredientId) : null;
        const m = linked ? { ingredient: linked } : N.matchIngredient(l.name);
        const ingr = m ? m.ingredient : null;
        const q = U.num(l.qty);
        let fam = Number.isFinite(q) ? N.family(l.unit) : 'unknown';
        let amount = null, unit = N.normUnit(l.unit);
        if (fam === 'mass') amount = q * N.MASS[unit] * factor;
        else if (fam === 'volume') {
          if (ingr && ingr.density) { fam = 'mass'; amount = q * N.VOL[unit] * ingr.density * factor; }
          else amount = q * N.VOL[unit] * factor;
        } else if (fam === 'count') {
          if (ingr && ingr.eachG && ['each', 'clove', 'slice', 'scoop'].indexOf(unit) >= 0) { fam = 'mass'; amount = q * ingr.eachG * factor; }
          else amount = q * factor;
        }
        const key = nn + '|' + fam + (fam === 'count' ? '|' + unit : '');
        if (!map[key]) map[key] = { key: key, name: (ingr && N.normName(ingr.name) === nn) ? ingr.name : U.cap(nn), norm: nn, family: fam, unit: fam === 'count' ? unit : (fam === 'mass' ? 'g' : fam === 'volume' ? 'ml' : ''), amount: fam === 'unknown' ? null : 0, aisle: N.aisleFor(l.name, ingr), sources: [], ingredientId: ingr ? ingr.id : null };
        const row = map[key];
        if (amount !== null && row.amount !== null) row.amount += amount;
        if (row.sources.indexOf(r.name) < 0) row.sources.push(r.name);
      });
    });
    return Object.values(map);
  };
  /** Amount available in pantry for an aggregated row, in the row's base unit. */
  N.pantryAmount = function (row) {
    let have = 0;
    S().pantry.forEach((p) => {
      if (N.normName(p.name) !== row.norm) return;
      const q = U.num(p.qty); if (!Number.isFinite(q)) return;
      const pf = N.family(p.unit);
      const ingr = row.ingredientId ? N.ingredient(row.ingredientId) : null;
      if (row.family === 'mass') {
        if (pf === 'mass') have += q * N.MASS[N.normUnit(p.unit)];
        else { const g = N.toGrams(q, p.unit, ingr).g; if (g !== null) have += g; }
      } else if (row.family === 'volume' && pf === 'volume') have += q * N.VOL[N.normUnit(p.unit)];
      else if (row.family === 'count' && pf === 'count') have += q;
    });
    return have;
  };
  /* Typical store weights (USDA-style averages) so the shopping list can say "about 3 bananas" instead of grams.
     [pattern on the shopping name, grams each, singular, plural]. Earlier entries win. */
  const EACH = [
    [/\b(black|white|cayenne|chili|chilli|lemon) pepper\b|pepper flakes?\b|peppercorn|\b(sundried|sun dried|canned|crushed|diced|tomato paste|tomato sauce)\b|powder\b|\bdried\b|\bfrozen\b/, null], // spices, canned and frozen: not sold by the piece
    [/\bgarlic (clove|cloves)\b|\bclove garlic\b|\bgarlic\b(?! (powder|salt|paste|sauce|butter|parmesan|herb))/, 5, 'garlic clove', 'garlic cloves'],
    [/\bsweet potato\b/, 130, 'sweet potato', 'sweet potatoes'],
    [/\bpotato\b/, 213, 'potato', 'potatoes'],
    [/\bbanana\b/, 118, 'banana', 'bananas'], [/\bapple\b(?! (sauce|juice|cider|pie))/, 182, 'apple', 'apples'],
    [/\bavocado\b(?! (oil|dressing|sauce))/, 150, 'avocado', 'avocados'],
    [/\b(red |white |yellow |sweet )?onion\b(?! (powder|salt))/, 150, 'onion', 'onions'],
    [/\b(green onion|spring onion|scallion)\b/, 15, 'green onion', 'green onions'],
    [/\b(bell |red |green |yellow )?pepper\b(?! (flake|flakes|powder|jack))(?!.*\bblack\b)/, 120, 'bell pepper', 'bell peppers'],
    [/\bjalapeno\b/, 14, 'jalapeño', 'jalapeños'], [/\bcucumber\b(?! pickled)/, 300, 'cucumber', 'cucumbers'],
    [/\bzucchini\b/, 196, 'zucchini', 'zucchini'], [/\bcarrot\b(?! cake)/, 61, 'carrot', 'carrots'],
    [/\b(cherry|grape) tomato\b/, 17, 'cherry tomato', 'cherry tomatoes'],
    [/\btomato\b(?! (paste|sauce|puree|ketchup))(?!.*\b(sundried|sun dried|can|canned|diced)\b)/, 123, 'tomato', 'tomatoes'],
    [/\blemon\b(?! (juice|pepper|zest))/, 58, 'lemon', 'lemons'], [/\blime\b(?! (juice|zest))/, 44, 'lime', 'limes'],
    [/\borange\b(?! (juice|zest))/, 131, 'orange', 'oranges'],
    [/\begg\b(?! (white|whites|yolk|noodle))/, 50, 'egg', 'eggs'],
    [/\b(head of )?lettuce\b/, 600, 'head of lettuce', 'heads of lettuce'], [/\bbroccoli\b(?! slaw)(?!.*frozen)/, 300, 'head of broccoli', 'heads of broccoli'],
    [/\bcauliflower\b(?! rice)(?!.*(frozen|riced))/, 575, 'head of cauliflower', 'heads of cauliflower'], [/\bcelery\b/, 40, 'celery stalk', 'celery stalks'],
    [/\bmushroom\b/, 227, 'pack of mushrooms (8 oz)', 'packs of mushrooms (8 oz each)'], [/\bspinach\b(?!.*frozen)/, 142, 'bag of spinach (5 oz)', 'bags of spinach (5 oz each)'],
    [/\b(cilantro|coriander|parsley|basil|mint|dill)\b(?! (dried|flake))(?!.*\bdried\b)/, 60, 'bunch', 'bunches'],
    [/\bbagel\b/, 95, 'bagel', 'bagels'], [/\btortilla\b/, 45, 'tortilla', 'tortillas'], [/\b(bun|brioche bun|burger bun)\b/, 60, 'bun', 'buns']
  ];
  const LB = 453.592, OZ = 28.3495;
  /** How many whole items to buy, or null if the item isn't sold by the piece. */
  N.eachFor = function (norm, ingr) {
    const hit = EACH.find((e) => e[0].test(norm || ''));
    if (hit) return hit[1] ? { g: hit[1], one: hit[2], many: hit[3] } : null;
    if (ingr && ingr.eachG && ingr.aisle === 'produce') return { g: ingr.eachG, one: ingr.eachLabel || 'item', many: (ingr.eachLabel || 'item') + 's' };
    return null;
  };
  /** Shopping-friendly amount: whole items where it makes sense, otherwise lb / oz (US), never grams. */
  N.shopAmount = function (amount, row) {
    if (amount === null || amount === undefined) return 'as needed';
    const fam = row.family, ingr = row.ingredientId ? N.ingredient(row.ingredientId) : null;
    let grams = fam === 'mass' ? amount : null;
    if (fam === 'volume' && ingr && ingr.density) grams = amount * ingr.density;
    const each = grams !== null ? N.eachFor(row.norm || U.norm(row.name), ingr) : null;
    if (grams !== null && grams > LB * 12) return '<span class="muted">check the recipe — the amount it lists looks wrong</span>'; // PDF parse slips like "56 lb" of muffins
    if (fam === 'count') { const n = Math.ceil(amount - 0.1); n = Math.max(1, n); const u = row.unit && row.unit !== 'each' ? row.unit + (n > 1 && !/s$/.test(row.unit) ? 's' : '') : ''; return n + (u ? ' ' + u : ''); } // buy whole items: 6½ wedges → 7
    if (each && grams > 0) {
      const n = Math.max(1, Math.ceil(grams / each.g - 0.25)); // round up, but don't buy a whole extra for a sliver
      return 'about ' + n + ' ' + (n === 1 ? each.one : each.many) + (grams >= OZ * 2 && each.one.indexOf('(') < 0 ? ' <small class="muted">(' + N.shopWeight(grams) + ')</small>' : '');
    }
    if (fam === 'mass') return N.shopWeight(amount);
    if (fam === 'volume') {
      const cups = amount / 236.588;
      if (cups >= 4) return U.fmt(Math.ceil(cups / 4 * 4) / 4, 2) + ' quart' + (cups > 4 ? 's' : '') + ' <small class="muted">(' + U.fmt(cups, 1) + ' cups)</small>';
      return N.fmtAmount(amount, fam, row.unit);
    }
    return N.fmtAmount(amount, fam, row.unit);
  };
  /** 0.4 lb → "7 oz"; 1.93 lb → "about 2 lb". Rounded up to what you'd pick off a shelf. */
  N.shopWeight = function (g) {
    if (g < OZ * 0.5) return 'a small amount';
    if (g < LB) return Math.ceil(g / OZ) + ' oz';
    return 'about ' + U.fmt(Math.ceil(g / LB * 4) / 4, 2) + ' lb';
  };
  N.fmtAmount = function (amount, family, unit) {
    if (amount === null || amount === undefined) return 'as needed';
    if (family === 'mass') {
      if (amount >= 453.592 * 0.9) return U.fmt(amount / 453.592, 2) + ' lb (' + U.fmt(amount, 0) + ' g)';
      return U.fmt(amount / 28.3495, 1) + ' oz (' + U.fmt(amount, 0) + ' g)';
    }
    if (family === 'volume') {
      if (amount >= 236.588 / 4) return U.fmt(amount / 236.588, 2) + ' cup (' + U.fmt(amount, 0) + ' ml)';
      if (amount >= 14.7868) return U.fmt(amount / 14.7868, 1) + ' tbsp';
      return U.fmt(amount / 4.92892, 1) + ' tsp';
    }
    return N.fmtQty(amount, unit) + (unit && unit !== 'each' ? ' ' + unit : '');
  };

  /* ---------------- recipe text parsing ---------------- */
  const UNIT_WORDS = 'g|grams?|kg|mg|ml|milliliters?|l|liters?|oz|ounces?|fl\\.? ?oz|lbs?|pounds?|cups?|c|tsp|teaspoons?|tbsp|tablespoons?|tbs|pinch|dash|cloves?|slices?|scoops?|cans?|pieces?|sticks?|sheets?|servings?|packets?|bags?|large|medium|small|whole';
  const QTY_RE = '(\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d*\\s*[½¼¾⅓⅔⅛⅜⅝⅞⅕⅙]|\\d+(?:[.,]\\d+)?)';
  N.parseIngredientLine = function (line) {
    let s = String(line || '').replace(/^\s*(?:[•●▪◦·*\-–]|\d+[.)]\s)\s*/, '').trim();
    const re = new RegExp('^' + QTY_RE + '(?:\\s*[-–]\\s*\\d+(?:[.,]\\d+)?)?\\s*(' + UNIT_WORDS + ')?\\.?(?![a-z])\\s*(.*)$', 'i');
    const m = re.exec(s);
    if (!m) return { qty: null, unit: '', name: s, raw: line };
    let unit = N.normUnit(m[2] || '');
    let name = m[3].replace(/^\(\s*[\d.,/ ]+\s*(?:[a-z ]+)?\)\s*/i, '').replace(/^of\s+/i, '').trim();
    if (['large', 'medium', 'small'].indexOf(unit) >= 0) { name = U.cap(unit) + ' ' + name; unit = 'each'; }
    if (!m[2]) unit = 'each';
    return { qty: U.parseQty(m[1]), unit: unit, name: name || s, raw: line };
  };
  N.parseNutritionText = function (t) {
    const out = {};
    const k = /(\d+(?:\.\d+)?)\s*(?:kcal|calories|cals)\b|calories\s*:?\s*(\d+(?:\.\d+)?)/i.exec(t);
    if (k) out.kcal = +(k[1] || k[2]);
    [['p', 'protein'], ['c', 'carb(?:ohydrate)?s?'], ['f', 'fats?'], ['fiber', 'fib(?:er|re)']].forEach(([key, lab]) => {
      const m = new RegExp('(\\d+(?:\\.\\d+)?)\\s*g\\s*(?:of\\s+)?' + lab + '\\b|\\b' + lab + '\\s*:?\\s*(\\d+(?:\\.\\d+)?)\\s*g', 'i').exec(t);
      if (m) out[key] = +(m[1] || m[2]);
    });
    return out;
  };
  /** Parse pasted / uploaded plain-text or Markdown recipe. */
  N.parseRecipeText = function (text) {
    const lines = String(text || '').replace(/\r/g, '').split('\n').map((l) => l.replace(/^#+\s*/, '').trim());
    const out = { name: '', servings: null, prepMin: null, cookMin: null, ingredients: [], instructions: [], description: '', nutrition: {}, warnings: [] };
    let mode = null;
    const all = lines.join('\n');
    const sv = /(?:serves|servings?|yield|makes)\s*:?\s*(\d+)/i.exec(all); if (sv) out.servings = +sv[1];
    const pm = /prep(?:aration)?(?: time)?\s*:?\s*(\d+)\s*(?:min|m\b)/i.exec(all); if (pm) out.prepMin = +pm[1];
    const cm = /cook(?:ing)?(?: time)?\s*:?\s*(\d+)\s*(?:min|m\b)/i.exec(all); if (cm) out.cookMin = +cm[1];
    out.nutrition = N.parseNutritionText(all);
    lines.forEach((l) => {
      if (!l) return;
      if (!out.name) { out.name = l.replace(/^title\s*:\s*/i, ''); return; }
      if (/^ingredients?\b\s*:?/i.test(l) && l.length < 40) { mode = 'ing'; return; }
      if (/^(instructions?|directions?|method|steps|preparation|how to make)\b\s*:?/i.test(l) && l.length < 40) { mode = 'steps'; return; }
      if (/^(notes?|nutrition|tips?)\b\s*:?/i.test(l) && l.length < 40) { mode = 'notes'; return; }
      if (mode === 'ing') {
        if (/:$/.test(l) && l.length < 40) return; // sub-heading
        out.ingredients.push(N.parseIngredientLine(l));
      } else if (mode === 'steps') {
        const st = l.replace(/^(?:step\s*)?\d+\s*[.):]\s*/i, '');
        if (/^(?:step\s*)?\d+\s*[.):]/i.test(l) || !out.instructions.length) out.instructions.push(st);
        else out.instructions[out.instructions.length - 1] += ' ' + st;
      } else if (mode === null && !/(serves|servings|prep|cook|calories)/i.test(l)) {
        out.description += (out.description ? ' ' : '') + l;
      }
    });
    if (!out.ingredients.length) {
      // no headings: treat lines starting with a quantity as ingredients, the rest as steps
      lines.slice(1).forEach((l) => {
        if (!l) return;
        const p = N.parseIngredientLine(l);
        if (p.qty !== null && l.length < 90) out.ingredients.push(p);
        else if (l.length > 25) out.instructions.push(l.replace(/^\d+[.)]\s*/, ''));
      });
      out.warnings.push('No “Ingredients” heading was found; lines were sorted by whether they start with a quantity.');
    }
    if (!out.servings) out.warnings.push('Servings were not found; defaulted to 1.');
    return out;
  };
  /** Minimal CSV parser (handles quotes). */
  N.parseCSV = function (text) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => c.trim() !== ''));
  };
  /** CSV recipes: header row with at least "ingredient"; optional recipe, servings, quantity, unit, instruction, calories, protein, carbs, fat. */
  N.parseRecipeCSV = function (text) {
    const rows = N.parseCSV(text);
    if (rows.length < 2) throw new Error('The CSV needs a header row and at least one data row.');
    const h = rows[0].map((x) => U.norm(x));
    const col = (names) => h.findIndex((x) => names.indexOf(x) >= 0);
    const ci = { recipe: col(['recipe', 'recipe name', 'name', 'title']), serv: col(['servings', 'serves']), ing: col(['ingredient', 'ingredients', 'item']), qty: col(['quantity', 'qty', 'amount']), unit: col(['unit', 'units']), step: col(['instruction', 'instructions', 'step', 'steps', 'direction']), kcal: col(['calories', 'kcal']), p: col(['protein']), c: col(['carbs', 'carbohydrates']), f: col(['fat']) };
    if (ci.ing < 0) throw new Error('No “ingredient” column was found in the header.');
    const recipes = {};
    rows.slice(1).forEach((r) => {
      const name = (ci.recipe >= 0 ? r[ci.recipe] : '') || 'Imported recipe';
      const rec = recipes[name] = recipes[name] || { name: name, servings: null, ingredients: [], instructions: [], nutrition: {}, warnings: [] };
      if (ci.serv >= 0 && U.num(r[ci.serv])) rec.servings = U.num(r[ci.serv]);
      ['kcal', 'p', 'c', 'f'].forEach((k) => { if (ci[k] >= 0 && U.num(r[ci[k]]) !== null) rec.nutrition[k] = U.num(r[ci[k]]); });
      const ing = (r[ci.ing] || '').trim();
      if (ing) {
        if (ci.qty >= 0) rec.ingredients.push({ qty: U.parseQty(r[ci.qty]), unit: N.normUnit(ci.unit >= 0 ? r[ci.unit] : ''), name: ing, raw: [r[ci.qty], ci.unit >= 0 ? r[ci.unit] : '', ing].join(' ').trim() });
        else rec.ingredients.push(N.parseIngredientLine(ing));
      }
      if (ci.step >= 0 && (r[ci.step] || '').trim()) rec.instructions.push(r[ci.step].trim());
    });
    return Object.values(recipes);
  };
  /** schema.org Recipe from JSON-LD (object or HTML containing ld+json). */
  N.parseSchemaRecipe = function (input) {
    let objs = [];
    if (typeof input === 'string') {
      const re = /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi; let m;
      while ((m = re.exec(input))) { try { objs.push(JSON.parse(m[1].trim())); } catch (e) { /* skip */ } }
    } else objs = [input];
    const flat = [];
    const walk = (o) => { if (!o) return; if (Array.isArray(o)) o.forEach(walk); else if (typeof o === 'object') { if (o['@graph']) walk(o['@graph']); flat.push(o); } };
    walk(objs);
    const rec = flat.find((o) => { const t = o['@type']; return t === 'Recipe' || (Array.isArray(t) && t.indexOf('Recipe') >= 0); });
    if (!rec) return null;
    const dur = (s) => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?/.exec(s || ''); return m ? (+(m[1] || 0)) * 60 + (+(m[2] || 0)) : null; };
    const steps = [];
    const addStep = (s) => { if (!s) return; if (typeof s === 'string') steps.push(s); else if (s.itemListElement) s.itemListElement.forEach(addStep); else if (s.text) steps.push(s.text); };
    (Array.isArray(rec.recipeInstructions) ? rec.recipeInstructions : [rec.recipeInstructions]).forEach(addStep);
    const n = rec.nutrition || {};
    const num = (v) => U.num(String(v || '').replace(/[^\d.]/g, ''));
    return {
      name: rec.name || '', description: rec.description || '', servings: U.num(String(rec.recipeYield || '').replace(/[^\d.]/g, '').slice(0, 3)) || null,
      prepMin: dur(rec.prepTime), cookMin: dur(rec.cookTime), author: rec.author ? (rec.author.name || (Array.isArray(rec.author) ? (rec.author[0] || {}).name : '') || '') : '',
      cuisine: Array.isArray(rec.recipeCuisine) ? rec.recipeCuisine[0] : rec.recipeCuisine || '',
      ingredients: (rec.recipeIngredient || []).map(N.parseIngredientLine), instructions: steps.map((s) => String(s).replace(/<[^>]+>/g, '').trim()).filter(Boolean),
      nutrition: { kcal: num(n.calories), p: num(n.proteinContent), c: num(n.carbohydrateContent), f: num(n.fatContent), fiber: num(n.fiberContent) }, warnings: []
    };
  };

  SP.N = N;
})(window.SP = window.SP || {});
