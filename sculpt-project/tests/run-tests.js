/* Unit tests for The Sculpt Project calculation modules. Run: node sculpt-project/tests/run-tests.js */
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm'); const assert = require('assert');
const root = path.join(__dirname, '..', 'js');
const store = {};
const ctx = { console, Math, Date, JSON, Promise, setTimeout, clearTimeout, Intl, Set, Map, Array, Object, Number, String, RegExp, isFinite, parseFloat, parseInt,
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
  document: { addEventListener() {}, getElementById() { return null; }, documentElement: { dataset: {} } }, navigator: {}, location: { hash: '' }, addEventListener() {} };
ctx.window = ctx; vm.createContext(ctx);
['util', 'data', 'store', 'nutrition', 'engine', 'analytics'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(root, f + '.js'), 'utf8'), ctx, { filename: f + '.js' }));
const SP = ctx.SP; const U = SP.U, N = SP.N, E = SP.E, T = SP.T, Store = SP.Store;
Store.state = Store.defaults(); Store.recipes = [];
let pass = 0, fail = 0;
const test = (name, fn) => { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + e.message); } };
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= (tol || 1e-6), (msg || '') + ' expected ' + b + ', got ' + a);
const recipe = (o) => Store.normalizeRecipe(Object.assign({ id: U.uid('rcp'), name: 'Test', servings: 4, ingredients: [], instructions: [], nutritionMode: 'manual', nutritionSource: 'book', nutrition: { kcal: 400, p: 35, c: 40, f: 10 }, mealTypes: ['lunch', 'dinner'] }, o));
const reset = () => { Store.state = Store.defaults(); Store.recipes = []; N.invalidate(); };

console.log('Energy & targets');
test('macro calories use 4/4/9', () => { assert.strictEqual(N.kcal(145, 190, 50), 1790); assert.strictEqual(N.kcal(145, 140, 50), 1590); assert.strictEqual(N.kcal(145, 110, 50), 1470); });
test('default day-type targets', () => { reset(); const d = '2026-12-07'; /* Monday */ const t = N.targetsFor(d); assert.strictEqual(t.dayType, 'lower'); assert.strictEqual(t.kcal, 1790); assert.strictEqual(N.targetsFor('2026-12-08').kcal, 1590); assert.strictEqual(N.targetsFor('2026-12-06').kcal, 1470); });
test('Mifflin-St Jeor BMR (female, 34 y, 5\'3", 140 lb)', () => { reset(); near(N.bmr(Store.state.profile, 140), 10 * 140 * 0.45359237 + 6.25 * 63 * 2.54 - 5 * 34 - 161, 0.01); });
test('TDEE = BMR × activity factor, no exercise added', () => { reset(); near(N.tdee(Store.state.profile, 140), N.bmr(Store.state.profile, 140) * 1.55, 0.01); });
test('target versions apply from their effective date only', () => { reset(); Store.state.targets.push({ id: 't2', effective: '2026-12-10', note: '', day: { lower: { p: 145, c: 210, f: 50 }, upper: { p: 145, c: 140, f: 50 }, recovery: { p: 145, c: 110, f: 50 } }, fiber: 28, waterOz: 90 }); assert.strictEqual(N.targetsFor('2026-12-07').c, 190); assert.strictEqual(N.targetsFor('2026-12-14').c, 210); });
test('day-type override changes targets for one date', () => { reset(); Store.state.dayOverrides['2026-12-07'] = { dayType: 'recovery' }; assert.strictEqual(N.targetsFor('2026-12-07').kcal, 1470); assert.strictEqual(N.targetsFor('2026-12-09').kcal, 1790); });

console.log('Units & parsing');
test('quantity parsing', () => { near(U.parseQty('1 1/2'), 1.5); near(U.parseQty('½'), 0.5); near(U.parseQty('3/4'), 0.75); near(U.parseQty('2.5'), 2.5); });
test('mass conversions', () => { near(N.toGrams(1, 'lb').g, 453.592, 0.01); near(N.toGrams(4, 'oz').g, 113.398, 0.01); });
test('volume → weight needs a density', () => { assert.strictEqual(N.toGrams(1, 'cup', { density: null }).g, null); near(N.toGrams(1, 'cup', { density: 0.5 }).g, 236.588 * 0.5, 0.1); });
test('ingredient line parsing', () => { const l = N.parseIngredientLine('1 1/2 cups uncooked white rice'); near(l.qty, 1.5); assert.strictEqual(N.normUnit(l.unit), 'cup'); assert.ok(/rice/.test(l.name)); });

console.log('Food log');
test('partial / skipped / replaced count correctly', () => {
  reset(); const n = { kcal: 400, p: 40, c: 30, f: 10, fiber: 2 };
  Store.state.foodLog = [{ id: 'a', date: '2026-12-07', n: n, servings: 1, status: 'consumed', fraction: 1 }, { id: 'b', date: '2026-12-07', n: n, servings: 1, status: 'partial', fraction: 0.5 }, { id: 'c', date: '2026-12-07', n: n, servings: 1, status: 'skipped', fraction: 0 }, { id: 'd', date: '2026-12-07', n: n, servings: 1, status: 'replaced', fraction: 0 }];
  const t = N.dayTotals('2026-12-07'); near(t.kcal, 600); near(t.p, 60);
});
test('a day counts as logged with ≥2 entries reaching ≥50% of calories', () => { reset(); const n = { kcal: 500, p: 40, c: 30, f: 10 }; Store.state.foodLog = [{ id: 'a', date: '2026-12-07', n: n, status: 'consumed', fraction: 1 }]; assert.ok(!N.dayComplete('2026-12-07')); Store.state.foodLog.push({ id: 'b', date: '2026-12-07', n: n, status: 'consumed', fraction: 1 }); assert.ok(N.dayComplete('2026-12-07')); });

console.log('Recipes & scaling');
test('book nutrition is used per serving and labelled', () => { reset(); const r = recipe({}); const n = N.recipeNutrition(r); assert.strictEqual(n.kcal, 400); assert.strictEqual(n.source, 'book'); });
test('scale to a protein target changes portion, not batch', () => { reset(); const r = recipe({}); const s = N.scaleFactor(r, 'protein', 70); near(s.portionMult, 2); assert.strictEqual(s.factor, 1); });
test('scale by servings', () => { reset(); const r = recipe({ ingredients: [{ id: 'i1', name: 'chicken breast', qty: 600, unit: 'g' }] }); const s = N.scaleFactor(r, 'servings', 8); near(s.factor, 2); });
test('calculated nutrition from linked ingredients', () => { reset(); const ing = Store.state.ingredients.find((i) => /chicken breast/i.test(i.name) && i.form !== 'cooked') || Store.state.ingredients[0]; const r = recipe({ servings: 2, nutritionMode: 'calculated', nutrition: {}, ingredients: [{ id: 'i', name: ing.name, qty: 200, unit: 'g', ingredientId: ing.id }] }); const n = N.recipeNutrition(r); near(n.p, ing.per100.p, 0.01); });
test('allergens block recipes regardless of rating', () => { reset(); Store.state.profile.allergies = ['peanut']; const r = recipe({ rating: 5, ingredients: [{ id: 'x', name: 'peanut butter', qty: 2, unit: 'tbsp' }] }); assert.ok(N.blockedReasons(r).length > 0); assert.ok(E.ineligible(r, { slot: 'lunch', date: '2026-12-07', dayType: 'lower' })); });
test('1★ and 2★ recipes are excluded from auto-planning', () => { reset(); [1, 2].forEach((x) => assert.ok(E.ineligible(recipe({ rating: x }), { slot: 'lunch', date: '2026-12-07', dayType: 'lower' }))); assert.ok(!E.ineligible(recipe({ rating: 3 }), { slot: 'lunch', date: '2026-12-07', dayType: 'lower' })); });
test('rotation buckets', () => { reset(); assert.strictEqual(E.bucket(recipe({ rating: 5 })), 'fav'); assert.strictEqual(E.bucket(recipe({ rating: 3 })), 'mid'); assert.strictEqual(E.bucket(recipe({ rating: 0 })), 'fresh'); });

console.log('Menu generator');
function seedVault() {
  reset(); const out = [];
  for (let i = 0; i < 40; i++) out.push(recipe({ id: 'r' + i, name: 'Recipe ' + i, cuisine: ['Mexican', 'Italian', 'Asian', 'American'][i % 4], rating: [5, 4, 3, 0, 0][i % 5], mealTypes: i % 3 === 0 ? ['breakfast'] : i % 7 === 0 ? ['snack', 'dessert'] : ['lunch', 'dinner'], nutrition: { kcal: 300 + (i % 5) * 40, p: 25 + (i % 4) * 5, c: 30, f: 8 } }));
  out.push(recipe({ id: 'peanut', name: 'Peanut noodles', rating: 5, ingredients: [{ id: 'p', name: 'peanut butter', qty: 2, unit: 'tbsp' }] }));
  Store.recipes = out; N.invalidate();
}
test('generation is deterministic for a seed', () => { seedVault(); const a = E.generateWeek({ weekStart: '2026-12-07', mode: 'balanced', seed: 42 }); const b = E.generateWeek({ weekStart: '2026-12-07', mode: 'balanced', seed: 42 }); assert.strictEqual(JSON.stringify(a.days.map((d) => d.slots)).replace(/pi_[a-z0-9]+/g, ''), JSON.stringify(b.days.map((d) => d.slots)).replace(/pi_[a-z0-9]+/g, '')); });
test('allergen recipes never planned', () => { seedVault(); Store.state.profile.allergies = ['peanut']; N.invalidate(); for (let s = 1; s < 6; s++) { const p = E.generateWeek({ weekStart: '2026-12-07', mode: 'comfort', seed: s }); p.days.forEach((d) => Object.values(d.slots).forEach((x) => x.forEach((it) => assert.notStrictEqual(it.recipeId, 'peanut')))); } });
test('locked items survive regeneration', () => { seedVault(); const p = E.generateWeek({ weekStart: '2026-12-07', mode: 'balanced', seed: 1 }); const it = p.days[2].slots.dinner[0]; it.locked = true; const q = E.generateWeek({ weekStart: '2026-12-07', mode: 'balanced', seed: 99, base: p }); assert.strictEqual(q.days[2].slots.dinner[0].recipeId, it.recipeId); });
test('portions use ¼-serving steps', () => { seedVault(); const p = E.generateWeek({ weekStart: '2026-12-07', mode: 'balanced', seed: 3 }); p.days.forEach((d) => Object.values(d.slots).forEach((x) => x.forEach((it) => near((it.servings * 4) % 1, 0, 1e-9, 'servings')))); });
test('alternatives: up to 5, never the same recipe', () => { seedVault(); const p = E.generateWeek({ weekStart: '2026-12-07', mode: 'balanced', seed: 5 }); Store.state.plans[p.weekStart] = p; const it = p.days[0].slots.dinner[0]; const alts = E.alternatives(it, { date: p.days[0].date, slot: 'dinner', dayType: 'lower', reason: 'craving' }); assert.ok(alts.length > 0 && alts.length <= 5); alts.forEach((a) => assert.notStrictEqual(a.recipe.id, it.recipeId)); });

console.log('Training');
test('Epley e1RM only for 1–12 reps', () => { near(T.e1rm(100, 10), 133.333, 0.01); assert.strictEqual(T.e1rm(100, 1), 100); assert.strictEqual(T.e1rm(100, 15), null); });
test('double progression: increase after all sets hit the top of the range', () => {
  reset(); Store.state.workouts = [{ id: 'w1', date: '2026-12-01', exercises: [{ exerciseId: 'hip-thrust', sets: [{ weight: 135, reps: 12, rir: 2, done: true }, { weight: 135, reps: 12, rir: 1, done: true }] }] }];
  const p = T.progression('hip-thrust'); assert.strictEqual(p.action, 'increase'); assert.strictEqual(p.weight, 145);
});
test('double progression: hold when discomfort was reported', () => { reset(); Store.state.workouts = [{ id: 'w1', date: '2026-12-01', exercises: [{ exerciseId: 'hip-thrust', discomfort: true, sets: [{ weight: 135, reps: 12, rir: 2, done: true }] }] }]; assert.strictEqual(T.progression('hip-thrust').action, 'hold'); });
test('hard sets need RIR ≤ 3', () => { assert.ok(T.isHard({ rir: 3 })); assert.ok(!T.isHard({ rir: 4 })); assert.ok(!T.isHard({ rir: null })); });

console.log('Coach');
test('no recommendation changes before enough data', () => { reset(); const a = SP.C.analyze('2026-12-07'); assert.ok(a.insights.some((i) => i.id === 'rec-wait')); assert.ok(!a.insights.some((i) => i.proposal)); });
test('every insight cites data, limitations, confidence and a reassess date', () => { reset(); SP.C.analyze('2026-12-07').insights.forEach((i) => { assert.ok(i.observed && i.action && i.confidence && i.reassess && i.limitations !== undefined, i.id); }); });
test('dizziness raises a safety flag', () => { reset(); Store.state.recovery = [{ id: 'r', date: '2026-12-06', dizziness: true }]; assert.ok(SP.C.analyze('2026-12-07').flags.some((f) => f.id === 'flag-dizzy')); });

console.log('Backups');
test('valid backup passes validation', () => { reset(); const v = Store.validateBackup({ app: 'the-sculpt-project', kind: 'backup', schemaVersion: 1, state: Store.defaults(), recipes: [] }); assert.ok(v.ok, v.errors.join('; ')); });
test('malformed backups are rejected without throwing', () => {
  [null, {}, { app: 'x' }, { app: 'the-sculpt-project', kind: 'backup', schemaVersion: 1, state: { foodLog: 'x' } }, { app: 'the-sculpt-project', kind: 'recipe-pack' }, { app: 'the-sculpt-project', kind: 'backup', schemaVersion: 99, state: {} }]
    .forEach((o) => assert.ok(!Store.validateBackup(o).ok));
});
test('migration fills missing keys', () => { const s = Store.migrate({ schemaVersion: 1, profile: { age: 40 } }); assert.strictEqual(s.profile.age, 40); assert.ok(Array.isArray(s.foodLog)); assert.ok(s.settings.rotation.fav === 60); });

console.log('Planner quality');
test('cookbook titles are re-read for meal type', () => {
  const c = (n, t) => Store.classifyMealTypes(n, t);
  assert.deepStrictEqual(c('Pizza Bagel Bites', ['breakfast', 'dessert', 'snack']), ['snack']);
  assert.deepStrictEqual(c('Mozzarella Sticks', ['lunch', 'dinner']), ['snack']);
  assert.deepStrictEqual(c('Cheesy Garlic Waffle Breadsticks', ['breakfast']), ['snack']);
  assert.ok(c('Everything Bagel Pizzas', ['breakfast', 'lunch', 'dinner']).indexOf('breakfast') < 0);
  assert.ok(c('Chicken Tenders & Fries Meal', ['lunch', 'dinner']).indexOf('dinner') >= 0);
  assert.ok(c('Protein Pancakes', ['breakfast']).indexOf('dessert') < 0);
  assert.deepStrictEqual(c('Low Cal Bang Bang Sauce', ['component']), ['component']);
});
test('edited meal types are kept', () => { const r = Store.normalizeRecipe({ name: 'Pizza Bagel Bites', origin: 'pdf-import', typesEdited: true, mealTypes: ['breakfast'] }); assert.deepStrictEqual(r.mealTypes, ['breakfast']); });
test('garbled book calories fall back to macro math', () => { const r = Store.normalizeRecipe({ name: 'X', origin: 'pdf-import', nutritionMode: 'manual', nutrition: { kcal: 5, p: 11, c: 18, f: 2 } }); assert.strictEqual(r.nutrition.kcal, 134); assert.ok(r.needsReview); });
test('portions never exceed 3 servings and prefer ≤ 2', () => {
  const tiny = { kcal: 86, p: 7 }; const m = SP.E.bestPortion(tiny, { kcal: 450, p: 35 }); assert.ok(m <= 3, 'got ' + m);
  assert.strictEqual(SP.E.bestPortion({ kcal: 220, p: 17 }, { kcal: 450, p: 35 }), 2);
});

console.log('Grocery names');
test('ingredient names are cleaned for shopping', () => {
  assert.strictEqual(N.normName('Tomatoes'), 'tomato'); assert.strictEqual(N.normName('Raspberries'), 'raspberry'); assert.strictEqual(N.normName('Cookies'), 'cookie');
  assert.strictEqual(N.normName('96/4 ground beef'), 'ground beef'); assert.strictEqual(N.normName('Flex vanilla whey protein powder or protein of choice'), 'flex vanilla whey protein powder');
});
test('steps and nutrition text are not shopping items', () => {
  ['Total Fat 8g', 'Add chicken breast into a bowl and', 'ONE SANDWICH', 'Enjoy!'].forEach((x) => assert.ok(N.notShoppable(x), x));
  ['Oats (I used Quick Oats)', 'Chicken breast', 'Light Mozzarella (I used Trader Joe’s Light'].forEach((x) => assert.ok(!N.notShoppable(x), x));
});

test('shopping amounts use whole items and US weights', () => {
  const a = (n, g) => N.shopAmount(g, { family: 'mass', name: n, norm: N.normName(n) }).replace(/<[^>]+>/g, '');
  assert.strictEqual(a('Bananas', 303), 'about 3 bananas (11 oz)');
  assert.strictEqual(a('Chicken breast, raw', 882), 'about 2 lb');
  assert.strictEqual(a('Black pepper', 2), 'a small amount');
  assert.strictEqual(a('Ground beef', 128), '5 oz');
  assert.strictEqual(N.shopAmount(6.5, { family: 'count', unit: 'wedge', name: 'Cheese wedge', norm: 'cheese wedge' }), '7 wedges');
  assert.strictEqual(N.shopAmount(1, { family: 'count', unit: 'each', name: 'Bagel', norm: 'bagel' }), '1');
  assert.ok(!/\bg\)|\d g\b/.test(a('Greek yogurt', 443)));
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
