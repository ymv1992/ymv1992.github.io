/* The Sculpt Project — persistence.
   - Structured app data: localStorage key "sculpt.state" (versioned schema + migrations).
   - Recipe library, recipe images and progress photos: IndexedDB "sculpt-db" (larger data).
   - Undo stack of state snapshots, export/import with validation. */
(function (SP) {
  'use strict';
  const U = SP.U, D = SP.D;
  const KEY = 'sculpt.state';
  const SCHEMA = 1;
  const Store = { SCHEMA: SCHEMA, state: null, recipes: [], idbOk: false, warnings: [] };
  let db = null;

  /* ---------------- defaults ---------------- */
  Store.defaults = function () {
    const today = U.today();
    return {
      schemaVersion: SCHEMA,
      meta: { createdAt: new Date().toISOString(), updatedAt: null, lastExport: null, onboarded: false },
      profile: {
        name: '', age: 34, sex: 'female', heightIn: 63, startWeight: 140, currentWeight: 140, goalWeight: null,
        waistCurrent: null, waistGoal: null, gluteCurrent: null, gluteGoal: null, bodyFat: null,
        goalMode: 'recomp', secondaryGoals: ['Visible abs', 'Glute hypertrophy', 'Muscle retention'],
        dietaryPrefs: '', allergies: [], excluded: [], preferredCuisines: [], groceryBudget: 100, mealsPerDay: 4,
        equipment: ['stovetop', 'oven', 'air fryer', 'microwave', 'blender'], maxCookMin: 45, prepDays: [0, 3],
        stepsMin: 7000, stepsMax: 10000, runMiles: 3, units: 'us'
      },
      goalHistory: [{ date: today, mode: 'recomp' }],
      targets: [{ id: U.uid('tgt'), effective: '2000-01-01', note: 'Starting estimates', day: { lower: { p: 145, c: 190, f: 50 }, upper: { p: 145, c: 140, f: 50 }, recovery: { p: 145, c: 110, f: 50 } }, fiber: 28, waterOz: 90 }],
      settings: {
        theme: 'light', activityFactor: 1.55, tolerancePct: 10, fiberTracking: true, hydrationTracking: true, cycleTracking: false,
        rotation: { fav: 60, mid: 20, fresh: 20 }, planMode: 'balanced', defaultCooldownDays: 7,
        planOptions: { repeatBreakfast: true, repeatLunch: true, repeatDinner: true, repeatSnack: true, varyDinners: true, lowCost: false, minimizeWaste: true, usePantry: true, snacks: true, prePost: false, desserts: true },
        blocks: { A: [0, 1, 2], B: [3, 4, 5, 6] },
        commute: { fridge: false, insulatedBag: true, microwave: true }
      },
      schedule: U.clone(D.schedule),
      dayOverrides: {},
      days: {},
      foodLog: [],
      foods: U.clone(D.foods),
      ingredients: U.clone(D.ingredients),
      plans: {},
      prep: {},
      grocery: {},
      pantry: [],
      prices: {},
      exercises: U.clone(D.exercises),
      templates: U.clone(D.templates),
      workouts: [],
      cardio: [],
      measurements: [],
      recovery: [],
      cycles: [],
      preferences: { learned: {}, lastLearnedAt: null },
      replacements: [],
      coach: { dismissed: {}, applied: [] }
    };
  };

  /* ---------------- migrations ---------------- */
  const MIGRATIONS = {
    // 0 -> 1: pre-release shape (no schemaVersion). Fill any missing top-level keys.
    0: function (s) { s.schemaVersion = 1; return s; }
  };
  Store.migrate = function (s) {
    let v = typeof s.schemaVersion === 'number' ? s.schemaVersion : 0;
    if (v > SCHEMA) throw new Error('This data was saved by a newer version of the app (schema ' + v + ').');
    while (v < SCHEMA) { s = MIGRATIONS[v](s); v = s.schemaVersion; }
    // fill in any missing keys with defaults without overwriting existing data
    const def = Store.defaults();
    Object.keys(def).forEach((k) => { if (s[k] === undefined || s[k] === null) s[k] = def[k]; });
    ['profile', 'settings', 'meta', 'preferences', 'coach'].forEach((k) => {
      Object.keys(def[k]).forEach((kk) => { if (s[k][kk] === undefined) s[k][kk] = def[k][kk]; });
    });
    Object.keys(def.settings.planOptions).forEach((k) => { if (s.settings.planOptions[k] === undefined) s.settings.planOptions[k] = def.settings.planOptions[k]; });
    return s;
  };

  /* ---------------- IndexedDB ---------------- */
  function openDB() {
    return new Promise((resolve) => {
      if (!window.indexedDB) return resolve(null);
      let req;
      try { req = indexedDB.open('sculpt-db', 1); } catch (e) { return resolve(null); }
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains('recipes')) d.createObjectStore('recipes', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('images')) d.createObjectStore('images', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    });
  }
  function tx(store, mode, fn) {
    return new Promise((resolve, reject) => {
      if (!db) return reject(new Error('Local database unavailable'));
      const t = db.transaction(store, mode);
      const os = t.objectStore(store);
      let result;
      Promise.resolve(fn(os)).then((r) => { result = r; });
      t.oncomplete = () => resolve(result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error('Transaction aborted (storage may be full)'));
    });
  }
  function getAll(store) {
    return new Promise((resolve, reject) => {
      if (!db) return resolve([]);
      const r = db.transaction(store).objectStore(store).getAll();
      r.onsuccess = () => resolve(r.result || []); r.onerror = () => reject(r.error);
    });
  }
  Store.idb = { tx: tx, getAll: getAll };

  /* ---------------- load / save ---------------- */
  Store.init = async function () {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { Store.warnings.push('Browser storage is unavailable; changes will not be saved.'); }
    if (raw) {
      try { Store.state = Store.migrate(JSON.parse(raw)); }
      catch (e) {
        Store.warnings.push('Saved data could not be read (' + e.message + '). A backup copy was kept under "sculpt.state.corrupt".');
        try { localStorage.setItem(KEY + '.corrupt', raw); } catch (e2) { /* ignore */ }
        Store.state = Store.defaults();
      }
    } else {
      Store.state = Store.defaults();
    }
    db = await openDB();
    Store.idbOk = !!db;
    if (db) {
      try { Store.recipes = await getAll('recipes'); } catch (e) { Store.warnings.push('Recipe library could not be loaded: ' + e.message); }
    } else {
      Store.warnings.push('IndexedDB is unavailable in this browser mode, so recipes and photos are kept only for this session. Use a regular (non-private) window to save them.');
    }
    Store.recipes.forEach(Store.normalizeRecipe);
    Store.saveNow();
  };

  let saveTimer = null;
  Store.save = function () { clearTimeout(saveTimer); saveTimer = setTimeout(Store.saveNow, 250); };
  Store.saveNow = function () {
    clearTimeout(saveTimer);
    try {
      Store.state.meta.updatedAt = new Date().toISOString();
      localStorage.setItem(KEY, JSON.stringify(Store.state));
      return true;
    } catch (e) {
      const msg = (e && (e.name === 'QuotaExceededError' || /quota/i.test(e.message))) ? 'Browser storage is full. Export a backup, then delete old data or photos.' : 'Saving failed: ' + (e && e.message);
      if (SP.UI) SP.UI.toast(msg, { type: 'warn', ms: 8000 });
      return false;
    }
  };
  window.addEventListener('beforeunload', () => { if (saveTimer) Store.saveNow(); });

  /* ---------------- undo ---------------- */
  const undoStack = [];
  Store.checkpoint = function (label) {
    undoStack.push({ label: label, snap: JSON.stringify(Store.state) });
    if (undoStack.length > 20) undoStack.shift();
  };
  Store.canUndo = () => undoStack.length > 0;
  Store.undo = function () {
    const last = undoStack.pop();
    if (!last) return null;
    Store.state = JSON.parse(last.snap);
    Store.saveNow();
    return last.label;
  };

  /* ---------------- recipes ---------------- */
  /* Meal-type cleanup for recipes parsed from cookbook PDFs. The PDF parser guessed meal types from
     single words in the title ("bagel" → breakfast, "bites" → dessert), which put Pizza Bagel Bites at
     breakfast and Mozzarella Sticks at lunch. These rules re-read the title. Recipes whose meal types
     you set yourself in the editor (typesEdited) are never changed. */
  const RX = {
    breakfast: /\b(breakfast|pancakes?|waffles?|oats|oatmeal|overnight|cereal|french toast|crepes?|granola|parfaits?|omelett?es?|frittatas?|scrambles?|hash ?browns?|muffins?|cinnamon rolls?|mcgriddles?|english muffin sandwich(es)?|breakfast sandwich(es)?|egg bake|eggs? benedict|yogurt bowl|smoothie bowl)\b/,
    snackShape: /(bites|sticks|\bdips?\b|\bchips\b|\bfries\b|\btots\b|\bpoppers\b|\bpopcorn\b|\bbars?\b|\bballs\b|\bpretzels?\b|\bjerky\b|\bcrackers\b|\bnachos\b|\bpuffs\b|\bclusters\b|\bbark\b|\bdunkers\b|uncrustables?|pop tarts?)/,
    dessert: /\b(cookies?|brownies?|blondies?|cakes?|cupcakes?|cheesecakes?|pies?|donuts?|doughnuts?|ice cream|fudge|cobblers?|puddings?|mousse|tiramisu|churros?|s'?mores|truffles?|crumble|cannoli|sundaes?|milkshakes?|frosting|tarts?|dessert|nice cream|cookie dough)\b/,
    notBreakfast: /\b(pizzas?|burgers?|tacos?|pasta|spaghetti|lasagna|alfredo|wings|enchiladas?|curry|stir ?fry|fried rice|mac|ramen|lo mein|meatballs?|nuggets|tenders|calzones?|bagel bites|mozzarella sticks|breadsticks|garlic bread|egg rolls?|sushi|chili|soup)\b/,
    component: /\b(sauces?|dressings?|seasonings?|spice blend|marinades?|glaze|syrup|aioli|salsa|gravy)$/,
    spread: /\b(butter|icing|frosting|spread|jam|jelly)$/,
    strongBreakfast: /\b(breakfast|pancakes?|oats|oatmeal|overnight|french toast|cereal|granola|parfaits?|mcgriddles?|muffin sandwich(es)?|crepes?|waffles?)\b/,
    mainProtein: /\b(chicken|steak|beef|shrimp|salmon|pork|turkey|meal)\b/
  };
  Store.classifyMealTypes = function (name, types) {
    const t = U.norm(name);
    const orig = (types || []).slice();
    if (orig.length === 1 && orig[0] === 'component') return orig;
    const servedWith = /\b(w|with)\b/.test(t) || RX.mainProtein.test(t);
    if (!servedWith && (RX.component.test(t) || (orig.indexOf('component') >= 0 && RX.spread.test(t)))) return ['component'];
    let out = orig.filter((x) => x !== 'component');
    // A breakfast word only counts when the title isn't a pizza/burger/etc. ("Waffle Pizza"), unless it literally says breakfast.
    const saysBreakfast = /\bbreakfast\b/.test(t);
    const breakfasty = saysBreakfast || (RX.breakfast.test(t) && !RX.notBreakfast.test(t) && !/breadsticks|waffle fries/.test(t));
    // "pancakes", "rice cakes" and "cheesecake bites" contain dessert words without being desserts on their own.
    const dessert = RX.dessert.test(t.replace(/pancakes?|rice cakes?/g, ' '));
    if (RX.snackShape.test(t) && !breakfasty) out = RX.mainProtein.test(t) ? ['lunch', 'dinner', 'snack'] : ['snack'].concat(dessert ? ['dessert'] : []);
    else if (dessert && !breakfasty) out = ['dessert', 'snack'];
    if (!/breakfast/.test(t) && RX.notBreakfast.test(t)) out = out.filter((x) => x !== 'breakfast');
    if (breakfasty && out.indexOf('breakfast') < 0) out.unshift('breakfast');
    // Clearly-breakfast dishes (pancakes, oats, McGriddles...) are not planned as lunch or dinner.
    if (saysBreakfast || (breakfasty && RX.strongBreakfast.test(t))) out = out.filter((x) => x !== 'lunch' && x !== 'dinner');
    if (!out.length) out = ['lunch', 'dinner'];
    return Array.from(new Set(out));
  };
  /** Book calorie values sometimes come out of the PDF garbled (e.g. "5" for a 134 kcal recipe). When the printed number
      is far from protein×4 + carbs×4 + fat×9, use the macro math and flag the recipe for review. */
  Store.checkBookKcal = function (r) {
    const n = r.nutrition || {}; if (r.nutritionMode !== 'manual' || ![n.kcal, n.p, n.c, n.f].every(Number.isFinite)) return;
    const mk = 4 * n.p + 4 * n.c + 9 * n.f; if (mk < 40) return;
    if (n.kcal < mk * 0.5 || n.kcal > mk * 2) {
      const msg = 'The book page gave ' + n.kcal + ' kcal, which does not match its macros (≈' + Math.round(mk) + ' kcal). The macro calculation is used; check the book page.';
      r.importFlags = Array.isArray(r.importFlags) ? r.importFlags : [];
      if (r.importFlags.indexOf(msg) < 0) r.importFlags.push(msg);
      n.kcal = Math.round(mk); r.needsReview = true;
    }
  };
  Store.normalizeRecipe = function (r) {
    if (!r.id) r.id = U.uid('rcp');
    r.name = r.name || 'Untitled recipe';
    r.ingredients = Array.isArray(r.ingredients) ? r.ingredients : [];
    r.ingredients.forEach((i) => { if (!i.id) i.id = U.uid('ri'); });
    r.instructions = Array.isArray(r.instructions) ? r.instructions : [];
    r.tips = Array.isArray(r.tips) ? r.tips : [];
    r.mealTypes = Array.isArray(r.mealTypes) ? r.mealTypes : [];
    r.tags = Array.isArray(r.tags) ? r.tags : [];
    r.traits = Array.isArray(r.traits) ? r.traits : [];
    r.equipment = Array.isArray(r.equipment) ? r.equipment : [];
    r.servings = U.num(r.servings) > 0 ? U.num(r.servings) : 1;
    r.nutritionMode = r.nutritionMode || 'manual';
    r.nutrition = r.nutrition || { kcal: null, p: null, c: null, f: null, fiber: null };
    r.rating = r.rating || 0;
    r.favorite = !!r.favorite;
    r.feedback = Array.isArray(r.feedback) ? r.feedback : [];
    r.storage = r.storage || { portable: false, microwave: false, eatCold: false, inferred: true };
    r.rotation = Object.assign({ frequency: 'auto', cooldownUntil: null, excluded: false, dayTypes: [], commuteOnly: false, seasons: [], allowBlockRepeat: true, preventConsecutiveWeeks: false }, r.rotation || {});
    r.createdAt = r.createdAt || new Date().toISOString();
    r.archived = !!r.archived;
    if (r.origin === 'pdf-import') {
      if (!r.typesEdited) r.mealTypes = Store.classifyMealTypes(r.name, r.mealTypes);
      Store.checkBookKcal(r);
    }
    return r;
  };
  Store.recipe = (id) => Store.recipes.find((r) => r.id === id) || null;
  Store.putRecipes = async function (list) {
    list.forEach(Store.normalizeRecipe);
    if (SP.N && SP.N.invalidate) SP.N.invalidate();
    list.forEach((r) => {
      const i = Store.recipes.findIndex((x) => x.id === r.id);
      if (i >= 0) Store.recipes[i] = r; else Store.recipes.push(r);
    });
    if (!db) return;
    try { await tx('recipes', 'readwrite', (os) => { list.forEach((r) => os.put(r)); }); }
    catch (e) { SP.UI && SP.UI.toast('Recipe could not be saved: ' + e.message, { type: 'warn' }); throw e; }
  };
  Store.saveRecipe = (r) => Store.putRecipes([r]);
  Store.deleteRecipes = async function (ids) {
    Store.recipes = Store.recipes.filter((r) => ids.indexOf(r.id) < 0);
    if (!db) return;
    await tx('recipes', 'readwrite', (os) => { ids.forEach((id) => os.delete(id)); });
    await tx('images', 'readwrite', (os) => { ids.forEach((id) => os.delete(id)); });
  };

  /* ---------------- images & photos ---------------- */
  Store.putImage = (id, blob) => tx('images', 'readwrite', (os) => os.put({ id: id, blob: blob }));
  Store.getImage = function (id) {
    return new Promise((resolve) => {
      if (!db) return resolve(null);
      const r = db.transaction('images').objectStore('images').get(id);
      r.onsuccess = () => resolve(r.result ? r.result.blob : null); r.onerror = () => resolve(null);
    });
  };
  Store.deleteImage = (id) => tx('images', 'readwrite', (os) => os.delete(id));
  Store.photos = () => getAll('photos');
  Store.putPhoto = (p) => tx('photos', 'readwrite', (os) => os.put(p));
  Store.deletePhoto = (id) => tx('photos', 'readwrite', (os) => os.delete(id));

  /* ---------------- export / import ---------------- */
  Store.exportAll = async function () {
    const images = [];
    if (db) {
      for (const im of await getAll('images')) {
        try { images.push({ id: im.id, dataUrl: await U.blobToDataURL(im.blob) }); } catch (e) { /* skip */ }
      }
    }
    Store.state.meta.lastExport = new Date().toISOString();
    Store.saveNow();
    return { app: 'the-sculpt-project', kind: 'backup', schemaVersion: SCHEMA, exportedAt: new Date().toISOString(), state: Store.state, recipes: Store.recipes, recipeImages: images };
  };

  const ARRAY_KEYS = ['foodLog', 'foods', 'ingredients', 'pantry', 'exercises', 'templates', 'workouts', 'cardio', 'measurements', 'recovery', 'cycles', 'targets', 'goalHistory', 'schedule', 'replacements'];
  const OBJECT_KEYS = ['profile', 'settings', 'days', 'dayOverrides', 'plans', 'prep', 'grocery', 'prices', 'preferences', 'coach', 'meta'];
  /** Validate a parsed backup object. Returns {ok, errors[], warnings[], summary} without touching data. */
  Store.validateBackup = function (obj) {
    const errors = [], warnings = [];
    if (!obj || typeof obj !== 'object') return { ok: false, errors: ['The file is not a JSON object.'], warnings: warnings };
    if (obj.app !== 'the-sculpt-project') errors.push('This file was not created by The Sculpt Project.');
    if (obj.kind !== 'backup') errors.push(obj.kind === 'recipe-pack' ? 'This is a recipe pack — import it from the Recipe Vault instead.' : obj.kind === 'photo-backup' ? 'This is a photo backup — restore it from Physique Progress → Photos.' : 'Unknown file type "' + obj.kind + '".');
    if (typeof obj.schemaVersion !== 'number') errors.push('Missing schema version.');
    else if (obj.schemaVersion > SCHEMA) errors.push('The backup is from a newer app version (schema ' + obj.schemaVersion + ').');
    const s = obj.state;
    if (!s || typeof s !== 'object') errors.push('Missing application data.');
    else {
      ARRAY_KEYS.forEach((k) => { if (s[k] !== undefined && !Array.isArray(s[k])) errors.push('"' + k + '" should be a list.'); });
      OBJECT_KEYS.forEach((k) => { if (s[k] !== undefined && (typeof s[k] !== 'object' || Array.isArray(s[k]))) errors.push('"' + k + '" should be an object.'); });
      (Array.isArray(s.foodLog) ? s.foodLog : []).forEach((e, i) => { if (!e || !e.id || !U.parse(e.date)) { if (errors.length < 30) errors.push('Food log entry #' + (i + 1) + ' is missing an id or a valid date.'); } });
      (Array.isArray(s.measurements) ? s.measurements : []).forEach((m, i) => { if (!m || !U.parse(m.date)) { if (errors.length < 30) errors.push('Measurement #' + (i + 1) + ' has no valid date.'); } });
      (Array.isArray(s.targets) ? s.targets : []).forEach((t, i) => { if (!t || !t.day || !t.day.lower) errors.push('Target set #' + (i + 1) + ' is incomplete.'); });
    }
    if (obj.recipes !== undefined && !Array.isArray(obj.recipes)) errors.push('"recipes" should be a list.');
    (Array.isArray(obj.recipes) ? obj.recipes : []).forEach((r, i) => { if (!r || !r.id || !r.name) { if (errors.length < 30) errors.push('Recipe #' + (i + 1) + ' is missing an id or a name.'); } });
    const summary = s ? {
      exportedAt: obj.exportedAt, recipes: Array.isArray(obj.recipes) ? obj.recipes.length : 0, foodLog: Array.isArray(s.foodLog) ? s.foodLog.length : 0, workouts: Array.isArray(s.workouts) ? s.workouts.length : 0,
      measurements: Array.isArray(s.measurements) ? s.measurements.length : 0, recovery: Array.isArray(s.recovery) ? s.recovery.length : 0, plans: s.plans && typeof s.plans === 'object' ? Object.keys(s.plans).length : 0, images: Array.isArray(obj.recipeImages) ? obj.recipeImages.length : 0
    } : null;
    return { ok: errors.length === 0, errors: errors, warnings: warnings, summary: summary };
  };
  Store.restoreBackup = async function (obj) {
    const v = Store.validateBackup(obj);
    if (!v.ok) throw new Error(v.errors.join(' '));
    const newState = Store.migrate(U.clone(obj.state));
    Store.checkpoint('Restore backup');
    Store.state = newState;
    Store.saveNow();
    if (db) {
      await tx('recipes', 'readwrite', (os) => { os.clear(); });
      await tx('images', 'readwrite', (os) => { os.clear(); });
    }
    Store.recipes = [];
    await Store.putRecipes(obj.recipes || []);
    for (const im of obj.recipeImages || []) {
      const b = U.dataURLToBlob(im.dataUrl); if (b && db) await Store.putImage(im.id, b);
    }
  };

  Store.wipeAll = async function () {
    try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '.corrupt'); } catch (e) { /* ignore */ }
    if (db) {
      for (const s of ['recipes', 'images', 'photos']) await tx(s, 'readwrite', (os) => { os.clear(); });
    }
    Store.recipes = [];
    Store.state = Store.defaults();
    Store.saveNow();
  };

  Store.estimate = async function () {
    if (navigator.storage && navigator.storage.estimate) {
      try { return await navigator.storage.estimate(); } catch (e) { return null; }
    }
    return null;
  };
  Store.localBytes = function () { try { return (localStorage.getItem(KEY) || '').length * 2; } catch (e) { return 0; } };

  SP.Store = Store;
})(window.SP = window.SP || {});
