/* The Sculpt Project — Settings & Backup: profile, goals, versioned targets, schedule-related settings, rotation, restrictions, tracking, theme, export/import, deletion, privacy. */
(function (SP) {
  'use strict';
  const U = SP.U, UI = SP.UI, N = SP.N, D = SP.D;
  const S = () => SP.Store.state;
  const V = { title: 'Settings', actions: {} };
  const A = V.actions;
  const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  V.render = function (main, params) {
    const tab = ['profile', 'targets', 'planning', 'data', 'privacy'].indexOf(params[0]) >= 0 ? params[0] : 'profile';
    main.innerHTML = '<header class="page-head"><div><p class="eyebrow">Settings</p><h1>Settings &amp; Backup</h1></div></header><nav class="tabs">' + [['profile', 'Profile & goals'], ['targets', 'Macro targets'], ['planning', 'Planning & tracking'], ['data', 'Backup & data'], ['privacy', 'Privacy & about']].map((t) => '<a class="tab' + (t[0] === tab ? ' active' : '') + '" href="#/settings/' + t[0] + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + t[1] + '</a>').join('') + '</nav><div id="s-body"></div>';
    const body = main.querySelector('#s-body');
    ({ profile: renderProfile, targets: renderTargets, planning: renderPlanning, data: renderData, privacy: renderPrivacy })[tab](body);
  };

  /* ---------- profile ---------- */
  function renderProfile(body) {
    const p = S().profile; const ft = Math.floor(p.heightIn / 12), inch = U.round(p.heightIn - ft * 12, 1);
    const bmr = N.bmr(p, N.weightOn(U.today())), tdee = N.tdee(p, N.weightOn(U.today()));
    body.innerHTML = '<form data-submit="profile-save"><section class="card"><h2 class="h-sm">About you</h2><div class="grid4">' + UI.field('Name (optional)', 'name', p.name) + UI.field('Age', 'age', p.age, { type: 'number', min: 14, max: 100 }) + UI.field('Sex (for BMR formula)', 'sex', p.sex, { type: 'select', options: [['female', 'Female'], ['male', 'Male']] }) + '<div class="grid2">' + UI.field('Height ft', 'ft', ft, { type: 'number', min: 3, max: 8 }) + UI.field('in', 'in', inch, { type: 'number', min: 0, max: 11.9 }) + '</div>' +
      UI.field('Starting weight (lb)', 'startWeight', p.startWeight, { type: 'number', min: 50 }) + UI.field('Current weight (lb)', 'currentWeight', p.currentWeight, { type: 'number', min: 50, hint: 'used when no weigh-in is logged' }) + UI.field('Goal weight (lb, optional)', 'goalWeight', p.goalWeight, { type: 'number', min: 50 }) + UI.field('Body fat % (optional, from a device)', 'bodyFat', p.bodyFat, { type: 'number', min: 3, max: 70 }) +
      UI.field('Waist now (in)', 'waistCurrent', p.waistCurrent, { type: 'number', min: 0 }) + UI.field('Waist goal (in)', 'waistGoal', p.waistGoal, { type: 'number', min: 0 }) + UI.field('Glutes now (in)', 'gluteCurrent', p.gluteCurrent, { type: 'number', min: 0 }) + UI.field('Glute goal (in)', 'gluteGoal', p.gluteGoal, { type: 'number', min: 0 }) + '</div>' +
      '<p class="small">Estimated BMR (Mifflin-St Jeor): <b>' + (bmr ? U.fmt(bmr) + ' kcal' : '—') + '</b> · TDEE at activity factor ' + S().settings.activityFactor + ': <b>' + (tdee ? U.fmt(tdee) + ' kcal' : '—') + '</b>. These are population estimates (±10% or more for individuals).</p></section>' +
      '<section class="card"><h2 class="h-sm">Goal</h2><div class="grid2">' + UI.field('Primary goal mode', 'goalMode', p.goalMode, { type: 'select', options: Object.keys(D.GOAL_MODES).map((k) => [k, D.GOAL_MODES[k]]) }) + UI.field('Secondary goals (comma-separated)', 'secondaryGoals', (p.secondaryGoals || []).join(', ')) + '</div>' +
      '<p class="small muted">Changing the goal mode doesn’t change targets automatically — adjust targets on the Macro targets tab. Goal history: ' + S().goalHistory.map((g) => U.esc(D.GOAL_MODES[g.mode] || g.mode) + ' (' + U.fmtShort(g.date) + ')').join(' → ') + '</p></section>' +
      '<section class="card"><h2 class="h-sm">Activity &amp; food</h2><div class="grid3">' + UI.field('Activity factor (TDEE)', 'activityFactor', S().settings.activityFactor, { type: 'select', options: N.ACTIVITY.map((a) => [a[0], a[0] + ' — ' + a[1]]) }) + UI.field('Daily steps from', 'stepsMin', p.stepsMin, { type: 'number', min: 0 }) + UI.field('to', 'stepsMax', p.stepsMax, { type: 'number', min: 0 }) + UI.field('Typical run (miles)', 'runMiles', p.runMiles, { type: 'number', min: 0, step: 0.1 }) + UI.field('Meals per day', 'mealsPerDay', p.mealsPerDay, { type: 'number', min: 2, max: 8 }) + UI.field('Max cooking time (min)', 'maxCookMin', p.maxCookMin, { type: 'number', min: 5 }) + '</div>' +
      '<p class="small muted">The activity factor already includes your training and steps — exercise calories are not added again.</p>' +
      '<fieldset><legend>Allergies (always excluded, overriding ratings)</legend><div class="chip-row">' + Object.keys(D.ALLERGENS).map((k) => UI.check(D.ALLERGENS[k], 'allergies', p.allergies.indexOf(k) >= 0, k, true)).join('') + '</div><p class="small muted">Allergen detection matches ingredient names — always double-check labels.</p></fieldset>' +
      UI.field('Excluded ingredients (comma-separated)', 'excluded', (p.excluded || []).join(', '), { placeholder: 'e.g. mushrooms, cilantro' }) + UI.field('Dietary preferences / notes', 'dietaryPrefs', p.dietaryPrefs) +
      '<fieldset><legend>Kitchen equipment</legend><div class="chip-row">' + ['stovetop', 'oven', 'air fryer', 'microwave', 'blender', 'slow cooker', 'pressure cooker', 'grill', 'ninja creami', 'waffle maker'].map((e) => UI.check(U.cap(e), 'equipment', (p.equipment || []).indexOf(e) >= 0, e, true)).join('') + '</div></fieldset></section>' +
      '<div class="sticky-actions"><button class="btn primary">Save profile</button></div></form>';
  }
  A['profile-save'] = function (form) {
    const fd = UI.formData(form); const num = (k) => U.num(fd[k]);
    const h = (num('ft') || 0) * 12 + (num('in') || 0);
    if (!num('age') || num('age') < 14 || h < 48 || h > 96 || !num('startWeight') || !num('currentWeight')) return UI.toast('Check age, height and weights.', { type: 'warn' });
    if (num('stepsMin') !== null && num('stepsMax') !== null && num('stepsMin') > num('stepsMax')) return UI.toast('Step range: “from” must be ≤ “to”.', { type: 'warn' });
    SP.App.commit('Profile saved', (s) => {
      const p = s.profile;
      if (fd.goalMode !== p.goalMode) s.goalHistory.push({ date: U.today(), mode: fd.goalMode });
      Object.assign(p, { name: fd.name.trim(), age: num('age'), sex: fd.sex, heightIn: h, startWeight: num('startWeight'), currentWeight: num('currentWeight'), goalWeight: num('goalWeight'), bodyFat: num('bodyFat'), waistCurrent: num('waistCurrent'), waistGoal: num('waistGoal'), gluteCurrent: num('gluteCurrent'), gluteGoal: num('gluteGoal'),
        goalMode: fd.goalMode, secondaryGoals: fd.secondaryGoals.split(',').map((x) => x.trim()).filter(Boolean), stepsMin: num('stepsMin'), stepsMax: num('stepsMax'), runMiles: num('runMiles'), mealsPerDay: num('mealsPerDay'), maxCookMin: num('maxCookMin'),
        allergies: fd.allergies || [], excluded: fd.excluded.split(',').map((x) => x.trim()).filter(Boolean), dietaryPrefs: fd.dietaryPrefs.trim(), equipment: fd.equipment || [] });
      s.settings.activityFactor = +fd.activityFactor;
    }, { undo: true, toast: 'Profile saved' });
  };

  /* ---------- targets ---------- */
  function renderTargets(body) {
    const cur = N.targetVersion(U.today()); const hist = S().targets.slice().sort((a, b) => (a.effective < b.effective ? 1 : -1));
    const bmr = N.bmr(S().profile, N.weightOn(U.today())); const tdee = N.tdee(S().profile, N.weightOn(U.today()));
    const wk = N.weeklyTargetAvg(U.today());
    const wt = N.weightOn(U.today());
    body.innerHTML = '<section class="card"><h2 class="h-sm">Current targets</h2><p class="small muted">Effective since ' + (cur.effective === '2000-01-01' ? 'the start' : U.fmtDate(cur.effective)) + (cur.note ? ' · ' + U.esc(cur.note) : '') + '. Calories are calculated from macros (4 kcal/g protein and carbs, 9 kcal/g fat).</p>' +
      '<form data-submit="targets-save"><table class="tbl"><thead><tr><th>Day type</th><th>Protein g</th><th>Carbs g</th><th>Fat g</th><th>Calories</th><th>Protein / lb</th></tr></thead><tbody>' + Object.keys(D.DAY_TYPES).map((k) => { const d = cur.day[k]; return '<tr><td>' + D.DAY_TYPES[k] + '</td><td><input class="tiny" name="' + k + '_p" value="' + d.p + '" inputmode="numeric" aria-label="' + D.DAY_SHORT[k] + ' protein"></td><td><input class="tiny" name="' + k + '_c" value="' + d.c + '" inputmode="numeric" aria-label="' + D.DAY_SHORT[k] + ' carbs"></td><td><input class="tiny" name="' + k + '_f" value="' + d.f + '" inputmode="numeric" aria-label="' + D.DAY_SHORT[k] + ' fat"></td><td><b>' + U.fmt(N.kcal(d.p, d.c, d.f)) + '</b></td><td>' + (wt ? U.fmt(d.p / wt, 2) + ' g' : '—') + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<div class="grid3">' + UI.field('Fiber target (g)', 'fiber', cur.fiber, { type: 'number', min: 0 }) + UI.field('Water target (fl oz)', 'waterOz', cur.waterOz, { type: 'number', min: 0 }) + UI.field('Note for this change', 'note', '', { placeholder: 'e.g. coach suggestion, diet break' }) + '</div>' +
      UI.field('Applies from', 'effective', U.today(), { type: 'date', hint: 'past days keep the targets that applied then' }) + '<button class="btn primary">Save as new target version</button></form>' +
      (wk ? '<p class="small">Weekly average with your schedule: <b>' + U.fmt(wk) + ' kcal/day</b>' + (tdee ? ' vs estimated TDEE ' + U.fmt(tdee) + ' (≈' + U.fmt(tdee - wk) + ' kcal/day difference, ±10% uncertainty)' : '') + (bmr ? '. BMR ≈ ' + U.fmt(bmr) + '.' : '.') + '</p>' : '') + '</section>' +
      presetCard() +
      '<section class="card"><h2 class="h-sm">Target history</h2><table class="tbl small"><thead><tr><th>From</th><th>Lower</th><th>Upper</th><th>Recovery</th><th>Note</th><th></th></tr></thead><tbody>' + hist.map((t) => '<tr><td>' + (t.effective === '2000-01-01' ? 'Start' : U.fmtShort(t.effective)) + '</td>' + ['lower', 'upper', 'recovery'].map((k) => '<td>' + t.day[k].p + '/' + t.day[k].c + '/' + t.day[k].f + ' <small class="muted">' + U.fmt(N.kcal(t.day[k].p, t.day[k].c, t.day[k].f)) + '</small></td>').join('') + '<td>' + U.esc(t.note || '') + '</td><td>' + (hist.length > 1 && t.effective !== '2000-01-01' ? '<button class="icon-btn small" data-action="target-del" data-id="' + t.id + '" aria-label="Delete this version">' + UI.icon('trash') + '</button>' : '') + '</td></tr>').join('') + '</tbody></table><p class="small muted">P/C/F in grams. Deleting a version makes the previous one apply again from that date.</p></section>' +
      '<section class="card"><h2 class="h-sm">Tolerance</h2><form class="inline-form" data-submit="tol-save"><label for="tol">Menu flexibility (± % of targets)</label><input id="tol" name="tol" type="number" min="3" max="25" value="' + S().settings.tolerancePct + '"><button class="btn small ghost">Save</button></form></section>';
  }
  /* ---------- phased plan preset: aggressive cut from Dec 27 to May, with one maintenance week ---------- */
  const CUT_PLAN = {
    start: '2026-12-27', breakStart: '2027-02-22', breakEnd: '2027-02-28',
    day: { lower: { p: 145, c: 165, f: 45 }, upper: { p: 145, c: 115, f: 45 }, recovery: { p: 145, c: 90, f: 45 } },
    note: 'Cut to May (~1.1 lb/week)', breakNote: 'Maintenance week (diet break)', resumeNote: 'Cut to May (resumed after break)'
  };
  const sameDay = (a, b) => ['lower', 'upper', 'recovery'].every((k) => ['p', 'c', 'f'].every((x) => a[k][x] === b[k][x]));
  function cutPlanApplied() { return S().targets.some((t) => t.effective === CUT_PLAN.start && sameDay(t.day, CUT_PLAN.day)); }
  function presetCard() {
    const P = CUT_PLAN, kc = (k) => U.fmt(N.kcal(P.day[k].p, P.day[k].c, P.day[k].f));
    const done = cutPlanApplied();
    return '<section class="card"><h2 class="h-sm">Plan preset: cut to May</h2>' +
      '<p class="small">Aims for about 1.1 lb of fat loss a week (≈0.8% of body weight) while keeping protein high to protect muscle. It adds three target versions:</p><ul class="small">' +
      '<li><b>' + U.fmtDate(P.start) + '</b> — cut: lower ' + kc('lower') + ' · upper ' + kc('upper') + ' · recovery ' + kc('recovery') + ' kcal (protein 145 g, fat 45 g every day).</li>' +
      '<li><b>' + U.fmtDate(P.breakStart) + ' – ' + U.fmtDate(P.breakEnd) + '</b> — maintenance week at the targets you have before the cut.</li>' +
      '<li><b>' + U.fmtDate(U.addDays(P.breakEnd, 1)) + '</b> — cut resumes until you change it.</li></ul>' +
      '<p class="small muted">Add back about 100 kcal/day if you lose more than ~1.4 lb a week for 2+ weeks, your cycle changes, or you feel dizzy or drained. The coach flags these too. Past days are never changed.</p>' +
      (done ? '<p class="note small">This plan is set up. See it in the target history below.</p>' : '<button class="btn primary" data-action="apply-cut-plan">Set up this plan</button>') + '</section>';
  }
  A['apply-cut-plan'] = async function () {
    const P = CUT_PLAN; const before = N.targetVersion(U.addDays(P.start, -1));
    if (!(await UI.confirm('Set up the cut-to-May plan?', 'Adds a cut from ' + U.esc(U.fmtDate(P.start)) + ', a maintenance week ' + U.esc(U.fmtShort(P.breakStart)) + '–' + U.esc(U.fmtShort(P.breakEnd)) + ' (back to your current targets), and the cut again from ' + U.esc(U.fmtShort(U.addDays(P.breakEnd, 1))) + '. Your current targets stay in effect until then, and you can undo or delete any version.', 'Set up plan'))) return;
    const clone = (d) => JSON.parse(JSON.stringify(d));
    const resume = U.addDays(P.breakEnd, 1), dates = [P.start, P.breakStart, resume];
    SP.App.commit('Cut plan set up', (s) => {
      s.targets = s.targets.filter((t) => dates.indexOf(t.effective) < 0);
      s.targets.push({ id: U.uid('tgt'), effective: P.start, note: P.note, day: clone(P.day), fiber: before.fiber, waterOz: before.waterOz });
      s.targets.push({ id: U.uid('tgt'), effective: P.breakStart, note: P.breakNote, day: clone(before.day), fiber: before.fiber, waterOz: before.waterOz });
      s.targets.push({ id: U.uid('tgt'), effective: resume, note: P.resumeNote, day: clone(P.day), fiber: before.fiber, waterOz: before.waterOz });
    }, { undo: true, toast: 'Cut plan set: starts ' + U.fmtDate(P.start) });
  };
  A['targets-save'] = function (form) {
    const fd = UI.formData(form); const day = {};
    for (const k of Object.keys(D.DAY_TYPES)) { day[k] = { p: U.num(fd[k + '_p']), c: U.num(fd[k + '_c']), f: U.num(fd[k + '_f']) }; if (['p', 'c', 'f'].some((x) => day[k][x] === null || day[k][x] < 0 || day[k][x] > 600)) return UI.toast('Enter valid gram targets for every day type.', { type: 'warn' }); }
    if (!U.parse(fd.effective)) return UI.toast('Choose a date.', { type: 'warn' });
    const kcals = Object.keys(day).map((k) => N.kcal(day[k].p, day[k].c, day[k].f)); const bmr = N.bmr(S().profile, N.weightOn(U.today()));
    SP.App.commit('Targets saved', (s) => { s.targets = s.targets.filter((t) => t.effective !== fd.effective); s.targets.push({ id: U.uid('tgt'), effective: fd.effective, note: fd.note.trim() || 'Edited manually', day: day, fiber: U.num(fd.fiber), waterOz: U.num(fd.waterOz) }); }, { undo: true, toast: 'New targets apply from ' + U.fmtDate(fd.effective) });
    if (bmr && Math.min.apply(null, kcals) < bmr) setTimeout(() => UI.toast('Note: one day type is below your estimated BMR (' + U.fmt(bmr) + ' kcal). Very low intakes can affect energy, training and cycle health.', { type: 'warn', ms: 8000 }), 400);
  };
  A['target-del'] = async (el) => { if (await UI.confirm('Delete this target version?', 'Days from its start date will use the previous version.', 'Delete', true)) SP.App.commit('Target version deleted', (s) => { s.targets = s.targets.filter((t) => t.id !== el.dataset.id); }, { undo: true }); };
  A['tol-save'] = (form) => { const v = U.num(form.tol.value); if (!v || v < 3 || v > 25) return UI.toast('Use 3–25%.', { type: 'warn' }); SP.App.commit('Tolerance saved', (s) => { s.settings.tolerancePct = v; }, { toast: 'Saved' }); };

  /* ---------- planning & tracking ---------- */
  function renderPlanning(body) {
    const st = S().settings; const r = st.rotation;
    const blockOpts = (b) => [0, 1, 2, 3, 4, 5, 6].map((i) => UI.check(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i], 'block' + b, st.blocks[b].indexOf(i) >= 0, String(i), true)).join('');
    body.innerHTML = '<form data-submit="planning-save"><section class="card"><h2 class="h-sm">Rotation mix (Balanced mode)</h2><p class="small muted">How menu slots are split between favorites (4–5★), moderate (3★ or neutral) and new/unrated recipes. Must add up to 100. 1–2★ recipes are never auto-planned.</p><div class="grid3">' + UI.field('Favorites %', 'fav', r.fav, { type: 'number', min: 0, max: 100 }) + UI.field('Moderate %', 'mid', r.mid, { type: 'number', min: 0, max: 100 }) + UI.field('New %', 'fresh', r.fresh, { type: 'number', min: 0, max: 100 }) + '</div>' +
      UI.field('Default cooldown after eating a recipe (days)', 'cooldown', st.defaultCooldownDays, { type: 'number', min: 0, max: 60 }) + '</section>' +
      '<section class="card"><h2 class="h-sm">Meal-prep blocks</h2><p class="small muted">Weeks start on Monday. Default: Block A = Mon–Wed (prep Sunday), Block B = Thu–Sun (prep Wednesday).</p><fieldset><legend>Block A days</legend><div class="chip-row">' + blockOpts('A') + '</div></fieldset><fieldset><legend>Block B days</legend><div class="chip-row">' + blockOpts('B') + '</div></fieldset>' +
      '<fieldset><legend>Prep days</legend><div class="chip-row">' + DOW.map((d, i) => UI.check(d.slice(0, 3), 'prepDays', S().profile.prepDays.indexOf(i) >= 0, String(i), true)).join('') + '</div></fieldset></section>' +
      '<section class="card"><h2 class="h-sm">Commute days</h2><p class="small muted">Which days are commute days is set in Training → Schedule. Storage available on commute days:</p><div class="chip-row">' + UI.check('Fridge at work', 'c_fridge', st.commute.fridge) + UI.check('Insulated bag / ice pack', 'c_bag', st.commute.insulatedBag) + UI.check('Microwave available', 'c_micro', st.commute.microwave) + '</div></section>' +
      '<section class="card"><h2 class="h-sm">Tracking</h2><div class="chip-row">' + UI.check('Track fiber', 'fiberTracking', st.fiberTracking) + UI.check('Track water', 'hydrationTracking', st.hydrationTracking) + UI.check('Optional cycle tracking', 'cycleTracking', st.cycleTracking) + UI.check('Show grocery list after generating a menu', 'groceryAfterGen', st.groceryAfterGen !== false) + '</div>' +
      UI.field('Theme', 'theme', st.theme, { type: 'select', options: [['light', 'Powder pink (light)'], ['dark', 'Dark rose'], ['auto', 'Match my device']] }) + '</section>' +
      '<div class="sticky-actions"><button class="btn primary">Save</button></div></form>' +
      '<section class="card"><h2 class="h-sm">Reset the recommendation engine</h2><p class="small">Clears learned preferences and recipe cooldowns. Ratings, feedback and history are kept.</p><button class="btn small ghost" data-action="engine-reset">Reset engine</button></section>';
  }
  A['planning-save'] = function (form) {
    const fd = UI.formData(form); const fav = U.num(fd.fav), mid = U.num(fd.mid), fresh = U.num(fd.fresh);
    if ([fav, mid, fresh].some((x) => x === null || x < 0) || fav + mid + fresh !== 100) return UI.toast('Rotation percentages must add up to 100 (now ' + ((fav || 0) + (mid || 0) + (fresh || 0)) + ').', { type: 'warn' });
    const A1 = (fd.blockA || []).map(Number), B1 = (fd.blockB || []).map(Number);
    if (!A1.length || !B1.length || A1.some((x) => B1.indexOf(x) >= 0)) return UI.toast('Each block needs at least one day, and a day can only be in one block.', { type: 'warn' });
    SP.App.commit('Planning settings saved', (s) => {
      Object.assign(s.settings, { groceryAfterGen: !!fd.groceryAfterGen, rotation: { fav: fav, mid: mid, fresh: fresh }, defaultCooldownDays: U.num(fd.cooldown) || 0, blocks: { A: A1.sort(), B: B1.sort() }, commute: { fridge: fd.c_fridge, insulatedBag: fd.c_bag, microwave: fd.c_micro }, fiberTracking: fd.fiberTracking, hydrationTracking: fd.hydrationTracking, cycleTracking: fd.cycleTracking, theme: fd.theme });
      s.profile.prepDays = (fd.prepDays || []).map(Number);
    }, { undo: true, toast: 'Saved' });
  };
  A['engine-reset'] = async function () {
    if (!(await UI.confirm('Reset the recommendation engine?', 'Learned preferences and recipe pauses/cooldowns are cleared. Ratings, feedback, recipes and logs are kept.', 'Reset'))) return;
    SP.App.commit('Engine reset', (s) => { s.preferences = { learned: {}, lastLearnedAt: null }; }, { undo: true });
    for (const r of SP.Store.recipes) if (r.rotation.cooldownUntil) { r.rotation.cooldownUntil = null; await SP.Store.saveRecipe(r); }
    UI.toast('Engine reset');
  };

  /* ---------- data ---------- */
  async function renderData(body) {
    const st = S(); const est = await SP.Store.estimate();
    const lastExp = st.meta.lastExport;
    const samples = { foods: st.foods.filter((x) => x.sample).length, ingredients: st.ingredients.filter((x) => x.sample).length, exercises: st.exercises.filter((x) => x.sample).length, templates: st.templates.filter((x) => x.sample).length };
    body.innerHTML = '<div class="grid-2col"><section class="card"><h2 class="h-sm">Export a backup</h2><p class="small">Downloads everything except progress photos — profile, logs, workouts, measurements, menus, recipes and recipe photos — as one JSON file. ' + (lastExp ? 'Last export: ' + U.fmtDate(lastExp.slice(0, 10)) + '.' : '<span class="warn-text">You haven’t exported a backup yet.</span>') + '</p><button class="btn primary" data-action="export">' + UI.icon('download') + ' Export backup</button>' +
      '<h2 class="h-sm">Restore from a backup</h2><p class="small">The file is checked first; nothing changes until you confirm. Restoring replaces current data (photos are kept).</p><label class="btn file-btn">' + UI.icon('upload') + ' Choose backup file<input type="file" accept=".json,application/json" data-change="import-backup" class="sr-only"></label></section>' +
      '<section class="card"><h2 class="h-sm">Storage on this device</h2><p class="small">App data: ' + U.fmt(SP.Store.localBytes() / 1024) + ' KB (localStorage) · ' + SP.Store.recipes.length + ' recipes in IndexedDB' + (est ? ' · browser storage used ≈ ' + U.fmt(est.usage / 1048576, 1) + ' MB of ' + U.fmt(est.quota / 1048576) + ' MB available' : '') + '.</p>' + (SP.Store.warnings.length ? '<p class="warn-text small">' + SP.Store.warnings.map(U.esc).join('<br>') + '</p>' : '') +
      '<p class="small muted">Browsers can clear site data (e.g. Safari after weeks of not visiting, or “clear browsing data”). Export regularly.</p>' + (navigator.storage && navigator.storage.persist ? '<button class="btn small ghost" data-action="persist">Ask the browser to keep data persistent</button>' : '') + '</section></div>' +
      '<section class="card"><h2 class="h-sm">Sample data</h2><p class="small">The app ships with editable starter data: ' + samples.foods + ' convenience foods, ' + samples.ingredients + ' ingredients (generic per-100 g estimates), ' + samples.exercises + ' exercises and ' + samples.templates + ' workout templates. There are no sample logs or measurements.</p>' +
      '<form data-submit="samples-del"><div class="chip-row">' + UI.check('Convenience foods', 'foods', false) + UI.check('Ingredients not used by any recipe', 'ingredients', false) + UI.check('Exercises not used in workouts or templates', 'exercises', false) + UI.check('Workout templates', 'templates', false) + '</div><button class="btn small ghost">Delete selected sample data</button></form></section>' +
      '<section class="card danger-zone"><h2 class="h-sm">Delete data</h2><div class="btn-row"><button class="btn danger-ghost" data-action="del-logs">Delete food logs only</button><button class="btn danger-ghost" data-action="del-recipes">Delete all recipes</button><button class="btn danger" data-action="wipe">Delete everything on this device</button></div><p class="small muted">Deleting everything removes all data, recipes and photos from this browser and restores the starting profile. It cannot be undone — export first.</p></section>';
  }
  A.export = async function () {
    const data = await SP.Store.exportAll();
    U.download('sculpt-backup-' + U.today() + '.json', JSON.stringify(data), 'application/json');
    UI.toast('Backup downloaded. Store it somewhere safe and private.'); SP.App.render();
  };
  A['import-backup'] = async function (el) {
    const file = el.files[0]; el.value = ''; if (!file) return;
    let obj; try { obj = JSON.parse(await U.readFile(file)); } catch (e) { return UI.modal({ title: 'Can’t read this file', body: '<p>It is not valid JSON, so nothing was changed.</p>', footer: '<button class="btn primary" data-close>OK</button>' }); }
    const v = SP.Store.validateBackup(obj);
    if (!v.ok) return UI.modal({ title: 'Backup not restored', body: '<p>The file didn’t pass validation, so nothing was changed:</p><ul>' + v.errors.slice(0, 12).map((e) => '<li>' + U.esc(e) + '</li>').join('') + '</ul>', footer: '<button class="btn primary" data-close>OK</button>' });
    const s = v.summary;
    if (!(await UI.confirm('Restore this backup?', 'Exported ' + (s.exportedAt ? U.esc(U.fmtDate(s.exportedAt.slice(0, 10))) : 'at an unknown date') + ': ' + s.recipes + ' recipes, ' + s.foodLog + ' food-log entries, ' + s.workouts + ' workouts, ' + s.measurements + ' measurement entries, ' + s.recovery + ' check-ins, ' + s.plans + ' weekly menus. <b>This replaces all current data</b> (progress photos are kept).', 'Restore', true))) return;
    try { await SP.Store.restoreBackup(obj); } catch (e) { return UI.toast('Restore failed: ' + e.message, { type: 'warn', ms: 8000 }); }
    N.invalidate(); SP.App.go('home'); UI.toast('Backup restored');
  };
  A.persist = async () => { const ok = await navigator.storage.persist(); UI.toast(ok ? 'The browser will keep this data unless you clear it.' : 'The browser declined; keep exporting backups.', { type: ok ? 'ok' : 'warn' }); };
  A['samples-del'] = async function (form) {
    const fd = UI.formData(form); if (!fd.foods && !fd.ingredients && !fd.exercises && !fd.templates) return UI.toast('Select what to delete.', { type: 'warn' });
    if (!(await UI.confirm('Delete selected sample data?', 'Items you created or edited are kept. Undo is available right after.', 'Delete', true))) return;
    const usedIng = new Set(); SP.Store.recipes.forEach((r) => r.ingredients.forEach((l) => { if (l.ingredientId) usedIng.add(l.ingredientId); }));
    SP.App.commit('Sample data deleted', (s) => {
      if (fd.foods) s.foods = s.foods.filter((x) => !x.sample);
      if (fd.ingredients) s.ingredients = s.ingredients.filter((x) => !x.sample || usedIng.has(x.id));
      if (fd.templates) { s.templates = s.templates.filter((x) => !x.sample); s.schedule.forEach((d) => { if (d.templateId && !s.templates.some((t) => t.id === d.templateId)) d.templateId = null; }); }
      if (fd.exercises) { const used = new Set(); s.workouts.forEach((w) => w.exercises.forEach((x) => used.add(x.exerciseId))); s.templates.forEach((t) => t.items.forEach((x) => used.add(x.exerciseId))); s.exercises = s.exercises.filter((x) => !x.sample || used.has(x.id)); }
    }, { undo: true });
  };
  A['del-logs'] = async () => { if (await UI.confirm('Delete all food logs?', 'Every food-log entry, step and water record is removed. Undo is available right after.', 'Delete', true)) SP.App.commit('Food logs deleted', (s) => { s.foodLog = []; s.days = {}; }, { undo: true }); };
  A['del-recipes'] = async function () {
    const n = SP.Store.recipes.length; if (!n) return UI.toast('There are no recipes.');
    const typed = await UI.prompt('Delete all ' + n + ' recipes?', 'Type DELETE to confirm. Ratings, feedback and recipe photos are removed too. This cannot be undone.', '');
    if (typed === null) return; if (typed.trim() !== 'DELETE') return UI.toast('Nothing deleted.');
    await SP.Store.deleteRecipes(SP.Store.recipes.map((r) => r.id)); N.invalidate(); SP.App.render(); UI.toast('All recipes deleted');
  };
  A.wipe = async function () {
    const typed = await UI.prompt('Delete everything?', 'This removes all data, recipes and photos from this browser. Type DELETE to confirm.', '');
    if (typed === null) return; if (typed.trim() !== 'DELETE') return UI.toast('Nothing deleted.');
    await SP.Store.wipeAll(); N.invalidate(); SP.App.go('home'); UI.toast('All data deleted from this device');
  };

  /* ---------- privacy ---------- */
  function renderPrivacy(body) {
    body.innerHTML = '<section class="card prose"><h2 class="h-sm">Privacy</h2><ul><li>Everything you enter is stored only in this browser on this device (localStorage and IndexedDB). There is no account, server, analytics or tracking.</li><li>The app makes no network requests except: loading web fonts (if online), and fetching a recipe page only when you use “Import from URL”.</li><li>Progress photos never leave the device unless you export a photo backup yourself.</li><li>Backups are plain JSON files — anyone with the file can read them. Store them privately.</li><li>Clearing your browser’s site data deletes everything; export backups regularly.</li></ul>' +
      '<h2 class="h-sm">How the numbers work</h2><ul><li><b>Calories</b> = protein × 4 + carbs × 4 + fat × 9.</li><li><b>BMR</b>: Mifflin-St Jeor. <b>TDEE</b> = BMR × your activity factor; exercise calories are not added again.</li><li><b>Averages</b> use only “sufficiently logged” days (marked complete, or ≥2 entries reaching ≥50% of the calorie target).</li><li><b>Recipe nutrition</b> comes from the cookbook, a label, your manual entry, or a calculation from linked ingredients — each recipe shows which. Ingredient values are generic estimates; packaged foods vary.</li><li><b>Estimated 1RM</b>: Epley formula, sets of 1–12 reps only.</li><li><b>Coach</b>: fixed rules with thresholds shown on each insight. Recommendations need ≥14 days with ≥10 logged days and are never applied without your approval. Calorie reductions are never proposed automatically.</li><li><b>Menu generator</b>: transparent weighted scoring (rating, macro fit, recency, frequency, preferences, cost, time, pantry, training day, satisfaction, ingredient overlap, novelty), a favorites/moderate/new rotation quota, then portion fitting in ¼-serving steps.</li></ul>' +
      '<h2 class="h-sm">Limitations</h2><ul><li>Not medical or dietetic advice. Talk to a qualified professional about health concerns, especially dizziness, missed periods or rapid weight loss.</li><li>Body-composition interpretations are possibilities based on weight, tape measurements and strength — not measured fat or muscle.</li><li>Recipes imported from PDFs were parsed automatically; check flagged recipes against the book.</li><li>Allergen detection is keyword-based and can miss ingredients. Always read labels.</li><li>Prices and costs use only prices you enter.</li></ul></section>';
  }

  SP.Views.settings = V;
})(window.SP = window.SP || {});
