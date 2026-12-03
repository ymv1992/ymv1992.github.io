/* The Sculpt Project — Training: workout logger with double progression, schedule & templates, exercise library, history/PRs, cardio. */
(function (SP) {
  'use strict';
  const U = SP.U, UI = SP.UI, D = SP.D, T = SP.T;
  const S = () => SP.Store.state;
  const V = { title: 'Training', actions: {} };
  const A = V.actions;
  const tpl = (id) => S().templates.find((t) => t.id === id) || null;

  V.render = function (main, params) {
    const tab = ['log', 'schedule', 'library', 'history', 'cardio'].indexOf(params[0]) >= 0 ? params[0] : 'log';
    main.innerHTML = '<header class="page-head"><div><p class="eyebrow">Training</p><h1>Strength &amp; Cardio</h1></div></header>' +
      '<nav class="tabs">' + [['log', 'Log workout'], ['history', 'Progress & PRs'], ['cardio', 'Cardio'], ['schedule', 'Schedule & templates'], ['library', 'Exercise library']].map((t) => '<a class="tab' + (t[0] === tab ? ' active' : '') + '" href="#/training/' + t[0] + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + t[1] + '</a>').join('') + '</nav><div id="t-body"></div>';
    const body = main.querySelector('#t-body');
    ({ log: renderLog, schedule: renderSchedule, library: renderLibrary, history: renderHistory, cardio: renderCardio })[tab](body, params.slice(1));
  };

  /* ================= LOGGER ================= */
  function renderLog(body, p) {
    const date = p[0] && U.parse(p[0]) ? p[0] : U.today();
    const ws = S().workouts.filter((w) => w.date === date);
    const w = ws.find((x) => x.id === SP.App.ui.workoutId) || ws[0];
    const sch = S().schedule[U.dow(date)];
    let html = '<div class="date-nav"><a class="icon-btn" href="#/training/log/' + U.addDays(date, -1) + '" aria-label="Previous day">‹</a><b>' + U.fmtDate(date, { weekday: 'long', month: 'short', day: 'numeric' }) + '</b><a class="icon-btn" href="#/training/log/' + U.addDays(date, 1) + '" aria-label="Next day">›</a>' + (date !== U.today() ? '<a class="btn small ghost" href="#/training/log">Today</a>' : '') + '</div>';
    if (!w) {
      html += '<section class="card"><h2 class="h-sm">Start a workout</h2><p class="muted">Scheduled: <b>' + U.esc(sch.label) + '</b>' + (sch.templateId && tpl(sch.templateId) ? ' — template “' + U.esc(tpl(sch.templateId).name) + '”' : '') + '.</p>' +
        '<form data-submit="w-start" data-date="' + date + '" class="inline-form">' + UI.field('Template', 'templateId', sch.templateId || '', { type: 'select', options: [['', 'Empty workout']].concat(S().templates.map((t) => [t.id, t.name])) }) + '<button class="btn primary">Start</button></form>' +
        (sch.dayType === 'recovery' ? '<p class="small">Recovery day — log a run or walk under <a href="#/training/cardio">Cardio</a>.</p>' : '') + '</section>';
      body.innerHTML = html; return;
    }
    const st = T.sessionStats(w);
    html += (ws.length > 1 ? '<div class="chip-row">' + ws.map((x) => '<button class="chip' + (x === w ? ' on' : '') + '" data-action="w-pick" data-id="' + x.id + '">' + U.esc(x.name) + '</button>').join('') + '</div>' : '') +
      '<section class="card"><div class="card-head"><h2>' + U.esc(w.name) + '</h2><div class="btn-row"><button class="btn small ghost" data-action="w-add-ex" data-id="' + w.id + '">' + UI.icon('plus') + ' Exercise</button><button class="btn small danger-ghost" data-action="w-del" data-id="' + w.id + '">' + UI.icon('trash') + ' Delete workout</button></div></div>' +
      '<div class="stats"><div class="stat"><b>' + st.doneSets + '/' + st.plannedSets + '</b><span>sets done</span></div><div class="stat"><b>' + st.hardSets + '</b><span>hard sets (≤3 RIR)</span></div><div class="stat"><b>' + U.fmt(st.volume) + '</b><span>volume (lb × reps)</span></div><div class="stat"><b>' + (st.completion !== null ? Math.round(st.completion * 100) + '%' : '—') + '</b><span>completion</span></div></div>' +
      (st.setsWithoutRir ? '<p class="small muted">' + st.setsWithoutRir + ' set(s) have no RIR logged, so they are not counted as hard sets.</p>' : '') +
      '<form class="grid3" data-submit="w-meta" data-id="' + w.id + '">' + UI.field('Duration (min)', 'durationMin', w.durationMin, { type: 'number', min: 0 }) + UI.field('Session energy (1–10)', 'energy', w.energy, { type: 'number', min: 1, max: 10 }) + UI.field('Notes', 'notes', w.notes) + '<div><button class="btn small ghost">Save details</button></div></form></section>' +
      (w.exercises || []).map((ex, i) => exCard(w, ex, i)).join('') +
      '<p class="small muted">RIR = reps in reserve (how many more reps you could have done). Double progression: build reps across sets to the top of the range at the same load, then increase the load and start again near the bottom. Estimated 1RM uses the Epley formula and only sets of 1–12 reps.</p>';
    body.innerHTML = html;
  }
  function exCard(w, ex, i) {
    const e = T.ex(ex.exerciseId) || { name: 'Deleted exercise', repMin: 8, repMax: 12 };
    const prev = T.history(ex.exerciseId).filter((h) => h.workoutId !== w.id && h.date <= w.date);
    const last = prev[prev.length - 1];
    const prog = progressionBefore(ex.exerciseId, w, ex.repMin, ex.repMax);
    const unit = e.timed ? 'sec' : 'reps';
    return '<section class="card ex-card"><div class="card-head"><h3>' + (i + 1) + '. <a href="#/training/library/' + ex.exerciseId + '">' + U.esc(e.name) + '</a> <small class="muted">' + (ex.plannedSets || '') + ' × ' + ex.repMin + '–' + ex.repMax + ' ' + unit + (ex.restSec ? ' · rest ' + ex.restSec + ' s' : '') + '</small></h3><div class="btn-row"><button class="icon-btn small" data-action="ex-move" data-w="' + w.id + '" data-i="' + i + '" data-d="-1" aria-label="Move up">↑</button><button class="icon-btn small" data-action="ex-move" data-w="' + w.id + '" data-i="' + i + '" data-d="1" aria-label="Move down">↓</button><button class="icon-btn small" data-action="ex-remove" data-w="' + w.id + '" data-i="' + i + '" aria-label="Remove exercise">' + UI.icon('x') + '</button></div></div>' +
      (prog ? '<p class="prog prog-' + prog.action + ' small">' + UI.icon(prog.action === 'increase' ? 'bolt' : 'info') + ' ' + U.esc(prog.text) + '</p>' : '') +
      (last ? '<p class="small muted">Last time (' + U.fmtShort(last.date) + '): ' + last.sets.map((s) => (U.num(s.weight) !== null ? s.weight + '×' : '') + s.reps + (U.num(s.rir) !== null ? ' @' + s.rir : '')).join(', ') + '</p>' : '') +
      '<table class="tbl sets"><thead><tr><th>Set</th><th>Weight (lb)</th><th>' + (e.timed ? 'Seconds' : 'Reps') + '</th><th>RIR</th><th>Done</th><th></th></tr></thead><tbody>' +
      (ex.sets || []).map((s, k) => '<tr' + (s.done ? ' class="done"' : '') + '><td>' + (k + 1) + '</td>' +
        '<td><input class="tiny" inputmode="decimal" data-change="set-in" data-w="' + w.id + '" data-i="' + i + '" data-k="' + k + '" data-f="weight" value="' + U.attr(s.weight === null || s.weight === undefined ? '' : s.weight) + '" aria-label="Set ' + (k + 1) + ' weight"></td>' +
        '<td><input class="tiny" inputmode="numeric" data-change="set-in" data-w="' + w.id + '" data-i="' + i + '" data-k="' + k + '" data-f="reps" value="' + U.attr(s.reps === null || s.reps === undefined ? '' : s.reps) + '" aria-label="Set ' + (k + 1) + ' ' + unit + '"></td>' +
        '<td><select class="tiny" data-change="set-in" data-w="' + w.id + '" data-i="' + i + '" data-k="' + k + '" data-f="rir" aria-label="Set ' + (k + 1) + ' reps in reserve"><option value="">–</option>' + [0, 1, 2, 3, 4, 5].map((r) => '<option' + (String(s.rir) === String(r) ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></td>' +
        '<td><input type="checkbox" data-change="set-done" data-w="' + w.id + '" data-i="' + i + '" data-k="' + k + '"' + (s.done ? ' checked' : '') + ' aria-label="Set ' + (k + 1) + ' done"></td>' +
        '<td><button class="icon-btn small" data-action="set-del" data-w="' + w.id + '" data-i="' + i + '" data-k="' + k + '" aria-label="Delete set ' + (k + 1) + '">' + UI.icon('x') + '</button></td></tr>').join('') + '</tbody></table>' +
      '<div class="chip-row"><button class="btn small ghost" data-action="set-add" data-w="' + w.id + '" data-i="' + i + '">' + UI.icon('plus') + ' Set</button>' +
      '<label class="check"><input type="checkbox" data-change="ex-flag" data-w="' + w.id + '" data-i="' + i + '" data-f="discomfort"' + (ex.discomfort ? ' checked' : '') + '><span>Discomfort / pain</span></label>' +
      '<label class="check"><input type="checkbox" data-change="ex-flag" data-w="' + w.id + '" data-i="' + i + '" data-f="techniqueOk"' + (ex.techniqueOk !== false ? ' checked' : '') + '><span>Technique felt solid</span></label></div>' +
      '<label class="field"><span class="sr-only">Exercise notes</span><input data-change="ex-note" data-w="' + w.id + '" data-i="' + i + '" value="' + U.attr(ex.notes || '') + '" placeholder="Notes (machine settings, cues…)"></label></section>';
  }
  /** Progression suggestion based on sessions *before* this workout. */
  function progressionBefore(exId, w, lo, hi) {
    const all = S().workouts; const keep = all.filter((x) => x.date < w.date || (x.date === w.date && x.id !== w.id && x.createdAt < w.createdAt));
    S().workouts = keep;
    try { return T.progression(exId, lo, hi); } finally { S().workouts = all; }
  }
  const W = (id) => S().workouts.find((w) => w.id === id);
  A['w-start'] = function (form) {
    const fd = UI.formData(form); const t = tpl(fd.templateId); const date = form.dataset.date;
    const w = { id: U.uid('wo'), date: date, createdAt: new Date().toISOString(), templateId: t ? t.id : null, name: t ? t.name : 'Workout', dayType: t ? t.dayType : SP.N.dayType(date), exercises: [], notes: '', durationMin: null, energy: null };
    if (t) t.items.forEach((it) => w.exercises.push(newEx(it.exerciseId, it.sets, it.repMin, it.repMax, it.restSec, w)));
    SP.App.ui.workoutId = w.id;
    SP.App.commit('Workout started', (s) => { s.workouts.push(w); });
  };
  function newEx(exId, sets, lo, hi, rest, w) {
    const tmp = { id: 'tmp', date: w.date, createdAt: w.createdAt };
    const prog = progressionBefore(exId, tmp, lo, hi);
    const last = T.history(exId).filter((h) => h.date <= w.date).pop();
    const lastW = last ? last.sets.map((s) => U.num(s.weight)).filter((x) => x !== null) : [];
    const weight = prog && prog.action === 'increase' ? prog.weight : lastW.length ? Math.max.apply(null, lastW) : null;
    return { id: U.uid('wx'), exerciseId: exId, plannedSets: sets, repMin: lo, repMax: hi, restSec: rest, discomfort: false, techniqueOk: true, notes: '', sets: Array.from({ length: sets }, () => ({ weight: weight, reps: null, rir: null, done: false })) };
  }
  A['w-pick'] = (el) => { SP.App.ui.workoutId = el.dataset.id; SP.App.render(); };
  A['w-del'] = async (el) => { if (await UI.confirm('Delete this workout?', 'All sets in this session will be removed. Undo is available right after.', 'Delete', true)) SP.App.commit('Workout deleted', (s) => { s.workouts = s.workouts.filter((w) => w.id !== el.dataset.id); }, { undo: true }); };
  A['w-meta'] = (form) => { const fd = UI.formData(form); SP.App.commit('Workout saved', () => { const w = W(form.dataset.id); w.durationMin = U.num(fd.durationMin); w.energy = U.num(fd.energy); w.notes = fd.notes.trim(); }, { toast: 'Saved' }); };
  A['set-in'] = function (el) {
    const f = el.dataset.f; let v = el.value.trim();
    if (f === 'weight') { v = v === '' ? null : U.num(v); if (v === null && el.value.trim() !== '') return UI.toast('Weight must be a number (negative = assistance).', { type: 'warn' }); }
    else if (f === 'reps') { v = v === '' ? null : U.num(v); if (v !== null && (v < 0 || v > 600)) return UI.toast('Reps out of range.', { type: 'warn' }); }
    else v = v === '' ? null : +v;
    SP.App.commit('Set', () => { const s = W(el.dataset.w).exercises[+el.dataset.i].sets[+el.dataset.k]; s[f] = v; if (f === 'reps' && v > 0 && !s.done) s.done = true; }, { render: f !== 'weight' });
  };
  A['set-done'] = (el) => SP.App.commit('Set', () => { W(el.dataset.w).exercises[+el.dataset.i].sets[+el.dataset.k].done = el.checked; });
  A['set-add'] = (el) => SP.App.commit('Set added', () => { const ex = W(el.dataset.w).exercises[+el.dataset.i]; const l = ex.sets[ex.sets.length - 1]; ex.sets.push({ weight: l ? l.weight : null, reps: null, rir: null, done: false }); });
  A['set-del'] = (el) => SP.App.commit('Set removed', () => { W(el.dataset.w).exercises[+el.dataset.i].sets.splice(+el.dataset.k, 1); }, { undo: true });
  A['ex-flag'] = (el) => SP.App.commit('Exercise flag', () => { W(el.dataset.w).exercises[+el.dataset.i][el.dataset.f] = el.checked; });
  A['ex-note'] = (el) => SP.App.commit('Note', () => { W(el.dataset.w).exercises[+el.dataset.i].notes = el.value.trim(); }, { render: false });
  A['ex-move'] = (el) => SP.App.commit('Reordered', () => { const a = W(el.dataset.w).exercises; const i = +el.dataset.i, j = i + +el.dataset.d; if (j < 0 || j >= a.length) return; const t = a[i]; a[i] = a[j]; a[j] = t; });
  A['ex-remove'] = async (el) => { if (await UI.confirm('Remove this exercise?', 'Its sets in this workout will be deleted.', 'Remove', true)) SP.App.commit('Exercise removed', () => { W(el.dataset.w).exercises.splice(+el.dataset.i, 1); }, { undo: true }); };
  A['w-add-ex'] = function (el) {
    UI.modal({ title: 'Add exercise', size: 'small', body: '<form id="ax-form" data-submit="w-add-ex-save" data-id="' + el.dataset.id + '">' + UI.field('Exercise', 'exerciseId', '', { type: 'select', options: S().exercises.slice().sort((a, b) => a.name.localeCompare(b.name)).map((e) => [e.id, e.name + ' (' + D.MUSCLES[e.group] + ')']) }) + '<div class="grid3">' + UI.field('Sets', 'sets', 3, { type: 'number', min: 1, max: 10 }) + UI.field('Rep min', 'lo', 8, { type: 'number', min: 1 }) + UI.field('Rep max', 'hi', 12, { type: 'number', min: 1 }) + '</div></form>', footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" form="ax-form">Add</button>' });
  };
  A['w-add-ex-save'] = function (form) {
    const fd = UI.formData(form); const lo = U.num(fd.lo), hi = U.num(fd.hi), n = U.num(fd.sets);
    if (!n || !lo || !hi || lo > hi) return UI.toast('Check sets and rep range.', { type: 'warn' });
    UI.closeModal(); SP.App.commit('Exercise added', () => { const w = W(form.dataset.id); w.exercises.push(newEx(fd.exerciseId, n, lo, hi, 90, w)); });
  };

  /* ================= SCHEDULE & TEMPLATES ================= */
  function renderSchedule(body) {
    const sch = S().schedule;
    body.innerHTML = '<section class="card"><h2 class="h-sm">Weekly schedule</h2><p class="small muted">The day type drives your macro targets and menu. Change it for a single day from the dashboard.</p><form data-submit="sch-save"><div class="table-wrap"><table class="tbl"><thead><tr><th>Day</th><th>Type</th><th>Template</th><th>Label</th><th>Commute</th></tr></thead><tbody>' +
      sch.map((d, i) => '<tr><td>' + ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i] + '</td><td><select name="dt' + i + '" aria-label="Day type">' + Object.keys(D.DAY_TYPES).map((k) => '<option value="' + k + '"' + (d.dayType === k ? ' selected' : '') + '>' + D.DAY_TYPES[k] + '</option>').join('') + '</select></td>' +
        '<td><select name="tp' + i + '" aria-label="Template"><option value="">None</option>' + S().templates.map((t) => '<option value="' + t.id + '"' + (d.templateId === t.id ? ' selected' : '') + '>' + U.esc(t.name) + '</option>').join('') + '</select></td><td><input name="lb' + i + '" value="' + U.attr(d.label) + '" aria-label="Label"></td><td><input type="checkbox" name="cm' + i + '"' + (d.commute ? ' checked' : '') + ' aria-label="Commute day"></td></tr>').join('') + '</tbody></table></div><button class="btn primary">Save schedule</button></form>' +
      '<p class="small">Currently: ' + ['lower', 'upper', 'recovery'].map((k) => sch.filter((d) => d.dayType === k).length + ' ' + D.DAY_SHORT[k].toLowerCase()).join(' · ') + ' days.</p></section>' +
      '<section class="card"><div class="card-head"><h2>Templates</h2><button class="btn small" data-action="tp-edit">' + UI.icon('plus') + ' New template</button></div>' +
      S().templates.map((t) => '<div class="tpl"><div class="card-head"><h3 class="h-sm">' + U.esc(t.name) + ' <small class="muted">' + D.DAY_SHORT[t.dayType] + (t.sample ? ' · sample' : '') + '</small></h3><div class="btn-row"><button class="btn small ghost" data-action="tp-edit" data-id="' + t.id + '">' + UI.icon('edit') + ' Edit</button><button class="btn small ghost" data-action="tp-del" data-id="' + t.id + '">' + UI.icon('trash') + '</button></div></div><ol class="small">' + t.items.map((it) => { const e = T.ex(it.exerciseId); return '<li>' + U.esc(e ? e.name : 'Deleted exercise') + ' — ' + it.sets + ' × ' + it.repMin + '–' + it.repMax + ', rest ' + it.restSec + ' s</li>'; }).join('') + '</ol></div>').join('') + '</section>';
  }
  A['sch-save'] = function (form) {
    const fd = UI.formData(form);
    SP.App.commit('Schedule saved', (s) => { s.schedule = s.schedule.map((d, i) => Object.assign({}, d, { dayType: fd['dt' + i], templateId: fd['tp' + i] || null, label: fd['lb' + i].trim() || D.DAY_TYPES[fd['dt' + i]], commute: !!fd['cm' + i] })); }, { undo: true, toast: 'Schedule saved — future targets and menus use it.' });
  };
  A['tp-edit'] = function (el) {
    const t = el.dataset.id ? tpl(el.dataset.id) : { name: '', dayType: 'lower', items: [] };
    const exOpts = S().exercises.slice().sort((a, b) => a.name.localeCompare(b.name)).map((e) => [e.id, e.name]);
    const rows = t.items.concat([{}, {}, {}]).slice(0, Math.max(t.items.length + 2, 6));
    UI.modal({ title: el.dataset.id ? 'Edit template' : 'New template', size: 'wide', body: '<form id="tp-form" data-submit="tp-save" data-id="' + (el.dataset.id || '') + '"><div class="grid2">' + UI.field('Name', 'name', t.name, { required: true }) + UI.field('Day type', 'dayType', t.dayType, { type: 'select', options: Object.keys(D.DAY_TYPES).map((k) => [k, D.DAY_TYPES[k]]) }) + '</div>' +
      '<table class="tbl"><thead><tr><th>Exercise</th><th>Sets</th><th>Rep min</th><th>Rep max</th><th>Rest (s)</th></tr></thead><tbody>' + rows.map((it, i) => '<tr><td><select name="e' + i + '" aria-label="Exercise ' + (i + 1) + '"><option value="">—</option>' + exOpts.map((o) => '<option value="' + o[0] + '"' + (it.exerciseId === o[0] ? ' selected' : '') + '>' + U.esc(o[1]) + '</option>').join('') + '</select></td><td><input class="tiny" name="s' + i + '" value="' + (it.sets || 3) + '" aria-label="Sets"></td><td><input class="tiny" name="lo' + i + '" value="' + (it.repMin || 8) + '" aria-label="Rep min"></td><td><input class="tiny" name="hi' + i + '" value="' + (it.repMax || 12) + '" aria-label="Rep max"></td><td><input class="tiny" name="r' + i + '" value="' + (it.restSec || 90) + '" aria-label="Rest seconds"></td></tr>').join('') + '</tbody></table><p class="small muted">Leave the exercise blank to skip a row. Save and re-open to get more rows.</p></form>',
      footer: '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" form="tp-form">Save</button>' });
  };
  A['tp-save'] = function (form) {
    const fd = UI.formData(form); if (!fd.name.trim()) return UI.toast('Name the template.', { type: 'warn' });
    const items = []; for (let i = 0; fd['e' + i] !== undefined; i++) { if (!fd['e' + i]) continue; const lo = U.num(fd['lo' + i]), hi = U.num(fd['hi' + i]); if (!lo || !hi || lo > hi) return UI.toast('Row ' + (i + 1) + ': rep min must be ≤ rep max.', { type: 'warn' }); items.push({ exerciseId: fd['e' + i], sets: U.num(fd['s' + i]) || 3, repMin: lo, repMax: hi, restSec: U.num(fd['r' + i]) || 90 }); }
    if (!items.length) return UI.toast('Add at least one exercise.', { type: 'warn' });
    UI.closeModal();
    SP.App.commit('Template saved', (s) => { const id = form.dataset.id; if (id) Object.assign(s.templates.find((t) => t.id === id), { name: fd.name.trim(), dayType: fd.dayType, items: items, sample: false }); else s.templates.push({ id: U.uid('tpl'), name: fd.name.trim(), dayType: fd.dayType, items: items }); });
  };
  A['tp-del'] = async (el) => { if (await UI.confirm('Delete template?', 'Past workouts are kept. Schedule days using it will have no template.', 'Delete', true)) SP.App.commit('Template deleted', (s) => { s.templates = s.templates.filter((t) => t.id !== el.dataset.id); s.schedule.forEach((d) => { if (d.templateId === el.dataset.id) d.templateId = null; }); }, { undo: true }); };

  /* ================= LIBRARY ================= */
  function renderLibrary(body, p) {
    const e = p[0] ? T.ex(p[0]) : null;
    if (e) {
      const pr = T.prs(e.id); const h = T.history(e.id); const prog = T.progression(e.id);
      body.innerHTML = '<a class="back" href="#/training/library">‹ Library</a><section class="card"><div class="card-head"><h2>' + U.esc(e.name) + '</h2><div class="btn-row"><button class="btn small ghost" data-action="exl-edit" data-id="' + e.id + '">' + UI.icon('edit') + ' Edit</button></div></div>' +
        '<p class="small">' + D.MUSCLES[e.group] + (e.secondary.length ? ' · also ' + e.secondary.map((g) => D.MUSCLES[g]).join(', ') : '') + (e.equipment ? ' · ' + U.esc(e.equipment) : '') + (e.unilateral ? ' · unilateral (log per side)' : '') + ' · default ' + e.repMin + '–' + e.repMax + (e.timed ? ' s' : ' reps') + (e.increment ? ' · +' + Math.abs(e.increment) + ' lb steps' : '') + '</p>' + (e.technique ? '<p class="note small">' + U.esc(e.technique) + '</p>' : '') +
        '<div class="stats"><div class="stat"><b>' + pr.sessions + '</b><span>sessions</span></div><div class="stat"><b>' + (pr.bestE1rm ? U.fmt(pr.bestE1rm, 1) + ' lb' : '—') + '</b><span>best est. 1RM</span></div><div class="stat"><b>' + (pr.bestWeight !== null ? U.fmt(pr.bestWeight, 1) + ' lb' : '—') + '</b><span>top weight</span></div><div class="stat"><b>' + T.frequency(e.id, 28) + '</b><span>sessions / 28 d</span></div></div>' +
        (prog ? '<p class="prog prog-' + prog.action + '">' + U.esc(prog.text) + '</p>' : '') + '<div id="ex-chart"></div>' +
        (h.length ? '<table class="tbl small"><thead><tr><th>Date</th><th>Sets</th><th>Volume</th><th>Est. 1RM</th></tr></thead><tbody>' + h.slice().reverse().slice(0, 20).map((x) => '<tr><td>' + U.fmtShort(x.date) + '</td><td>' + x.sets.map((s) => (U.num(s.weight) !== null ? s.weight + '×' : '') + s.reps + (U.num(s.rir) !== null ? '@' + s.rir : '')).join(', ') + (x.discomfort ? ' ⚠' : '') + '</td><td>' + U.fmt(x.volume) + '</td><td>' + (x.e1rm ? U.fmt(x.e1rm, 1) : '—') + '</td></tr>').join('') + '</tbody></table>' : '') + '</section>';
      const pts = h.filter((x) => x.e1rm || x.topWeight !== null);
      SP.Charts.line(body.querySelector('#ex-chart'), { series: [{ name: 'Est. 1RM', color: 'var(--rose)', axis: 'left', points: pts.filter((x) => x.e1rm).map((x) => ({ x: x.date, y: x.e1rm })), unit: ' lb', decimals: 1, markers: true }, { name: 'Volume', color: 'var(--lavender)', axis: 'right', points: h.map((x) => ({ x: x.date, y: x.volume })), dashed: true, markers: true }], leftLabel: 'lb', rightLabel: 'volume', height: 220, empty: 'Log this exercise to see a trend.' });
      return;
    }
    const groups = U.groupBy(S().exercises, (x) => x.group);
    body.innerHTML = '<section class="card"><div class="card-head"><h2>Exercise library</h2><button class="btn small" data-action="exl-edit">' + UI.icon('plus') + ' Add exercise</button></div>' +
      Object.keys(D.MUSCLES).filter((g) => groups[g]).map((g) => '<h3 class="slot-h">' + D.MUSCLES[g] + '</h3><ul class="simple-list">' + groups[g].map((x) => { const pr = T.prs(x.id); return '<li><a href="#/training/library/' + x.id + '">' + U.esc(x.name) + '</a> <small class="muted">' + (pr.sessions ? pr.sessions + ' sessions' + (pr.bestE1rm ? ' · e1RM ' + U.fmt(pr.bestE1rm, 0) : '') : 'not logged yet') + '</small></li>'; }).join('') + '</ul>').join('') + '</section>';
  }
  A['exl-edit'] = function (el) {
    const e = el.dataset.id ? T.ex(el.dataset.id) : { name: '', group: 'glutes', secondary: [], equipment: '', repMin: 8, repMax: 12, increment: 5, e1rm: true, timed: false, unilateral: false, technique: '' };
    UI.modal({ title: el.dataset.id ? 'Edit exercise' : 'Add exercise', body: '<form id="exl-form" data-submit="exl-save" data-id="' + (el.dataset.id || '') + '">' + UI.field('Name', 'name', e.name, { required: true }) + '<div class="grid2">' + UI.field('Primary muscle', 'group', e.group, { type: 'select', options: Object.keys(D.MUSCLES).map((k) => [k, D.MUSCLES[k]]) }) + UI.field('Equipment', 'equipment', e.equipment) + '</div>' +
      '<fieldset><legend>Secondary muscles</legend><div class="chip-row">' + Object.keys(D.MUSCLES).map((k) => UI.check(D.MUSCLES[k], 'secondary', e.secondary.indexOf(k) >= 0, k, true)).join('') + '</div></fieldset>' +
      '<div class="grid3">' + UI.field('Rep min', 'repMin', e.repMin, { type: 'number', min: 1 }) + UI.field('Rep max', 'repMax', e.repMax, { type: 'number', min: 1 }) + UI.field('Load step (lb)', 'increment', e.increment, { type: 'number', hint: 'negative for assisted' }) + '</div>' +
      '<div class="chip-row">' + UI.check('Unilateral', 'unilateral', e.unilateral) + UI.check('Timed (seconds)', 'timed', e.timed) + UI.check('Track estimated 1RM', 'e1rm', e.e1rm) + '</div>' + UI.field('Technique notes', 'technique', e.technique, { type: 'textarea', rows: 2 }) + '</form>',
      footer: (el.dataset.id ? '<button class="btn danger-ghost" data-action="exl-del" data-id="' + el.dataset.id + '">Delete</button>' : '') + '<button class="btn ghost" data-close>Cancel</button><button class="btn primary" form="exl-form">Save</button>' });
  };
  A['exl-save'] = function (form) {
    const fd = UI.formData(form); const lo = U.num(fd.repMin), hi = U.num(fd.repMax);
    if (!fd.name.trim() || !lo || !hi || lo > hi) return UI.toast('Enter a name and a valid rep range.', { type: 'warn' });
    const rec = { name: fd.name.trim(), group: fd.group, secondary: (fd.secondary || []).filter((g) => g !== fd.group), equipment: fd.equipment.trim(), repMin: lo, repMax: hi, increment: U.num(fd.increment) || 0, unilateral: fd.unilateral, timed: fd.timed, e1rm: fd.e1rm && !fd.timed, technique: fd.technique.trim(), sample: false };
    UI.closeModal();
    SP.App.commit('Exercise saved', (s) => { if (form.dataset.id) Object.assign(s.exercises.find((x) => x.id === form.dataset.id), rec); else s.exercises.push(Object.assign({ id: U.uid('ex') }, rec)); });
  };
  A['exl-del'] = async function (el) {
    const used = S().workouts.some((w) => w.exercises.some((x) => x.exerciseId === el.dataset.id)) || S().templates.some((t) => t.items.some((x) => x.exerciseId === el.dataset.id));
    UI.closeModal();
    if (used) return UI.toast('This exercise is used in workouts or templates, so it can’t be deleted. Remove it from templates first; logged history is kept.', { type: 'warn', ms: 7000 });
    if (await UI.confirm('Delete exercise?', 'This cannot be undone after you leave the page.', 'Delete', true)) SP.App.commit('Exercise deleted', (s) => { s.exercises = s.exercises.filter((x) => x.id !== el.dataset.id); }, { undo: true });
  };

  /* ================= HISTORY ================= */
  function renderHistory(body) {
    const ws = U.weekStart(U.today());
    const hs = T.weeklyHardSets(ws), hsPrev = T.weeklyHardSets(U.addDays(ws, -7));
    const prs = T.allPrEvents(U.addDays(U.today(), -60)).slice(0, 12);
    const wk = []; for (let i = 7; i >= 0; i--) { const s = U.addDays(ws, -7 * i); const list = S().workouts.filter((w) => w.date >= s && w.date <= U.addDays(s, 6)); wk.push({ label: U.fmtShort(s), value: list.length ? U.sum(list.map((w) => T.sessionStats(w).hardSets)) : null }); }
    const sessions = S().workouts.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 15);
    const lower = T.strengthChange(['glutes', 'hamstrings', 'quads'], U.addDays(U.today(), -27), U.today(), U.addDays(U.today(), -83), U.addDays(U.today(), -56));
    body.innerHTML = '<div class="grid-2col"><section class="card"><h2 class="h-sm">Hard sets per muscle — this week</h2><p class="small muted">Sets at ≤3 RIR. Secondary muscles count as half a set. Common hypertrophy guidance is roughly 10–20 hard sets per muscle per week; glutes often benefit from the higher end.</p><table class="tbl small"><thead><tr><th>Muscle</th><th>This week</th><th>Last week</th></tr></thead><tbody>' + Object.keys(D.MUSCLES).map((k) => '<tr><td>' + D.MUSCLES[k] + '</td><td>' + U.fmt(hs[k], 1) + '</td><td>' + U.fmt(hsPrev[k], 1) + '</td></tr>').join('') + '</tbody></table></section>' +
      '<section class="card"><h2 class="h-sm">Weekly hard sets</h2><div id="hs-chart"></div>' + (lower && lower.n ? '<p class="small">Lower-body strength (median change in best est. 1RM, last 4 weeks vs 8–12 weeks ago): <b>' + U.signed(lower.pct, 1) + '%</b> across ' + lower.n + ' exercise(s).</p>' : '<p class="small muted">Lower-body strength trend appears after ~8 weeks of logged lifts.</p>') + '</section></div>' +
      '<div class="grid-2col"><section class="card"><h2 class="h-sm">Recent personal records</h2>' + (prs.length ? '<ul class="simple-list">' + prs.map((p) => '<li><b>' + U.esc(p.name) + '</b> — ' + p.type + ' ' + U.fmt(p.value, 1) + ' lb <small class="muted">' + U.fmtShort(p.date) + '</small></li>').join('') + '</ul>' : '<p class="muted small">PRs appear once an exercise beats an earlier session.</p>') + '</section>' +
      '<section class="card"><h2 class="h-sm">Recent sessions</h2>' + (sessions.length ? '<ul class="simple-list">' + sessions.map((w) => { const st = T.sessionStats(w); return '<li><a href="#/training/log/' + w.date + '" data-action="w-pick" data-id="' + w.id + '">' + U.fmtDate(w.date, { weekday: 'short', month: 'short', day: 'numeric' }) + ' — ' + U.esc(w.name) + '</a> <small class="muted">' + st.doneSets + ' sets · ' + st.hardSets + ' hard · ' + U.fmt(st.volume) + ' vol</small></li>'; }).join('') + '</ul>' : '<p class="muted small">No workouts logged yet.</p>') + '</section></div>';
    SP.Charts.bars(body.querySelector('#hs-chart'), { bars: wk, aria: 'Weekly hard sets', empty: 'Log workouts to see weekly hard sets.' });
  }

  /* ================= CARDIO ================= */
  function renderCardio(body) {
    const list = S().cardio.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    const ws = U.weekStart(U.today()); const sum = T.cardioSummary(ws, U.addDays(ws, 6));
    const pr = S().profile;
    body.innerHTML = '<div class="grid-2col"><section class="card"><h2 class="h-sm">Log cardio</h2><form data-submit="cardio-save"><div class="grid3">' + UI.field('Date', 'date', U.today(), { type: 'date' }) + UI.field('Type', 'type', 'run', { type: 'select', options: [['run', 'Run'], ['walk', 'Walk'], ['incline', 'Incline walk'], ['cycle', 'Cycling'], ['stairs', 'Stair climber'], ['other', 'Other']] }) + UI.field('Miles', 'miles', '', { type: 'number', min: 0, step: 0.01 }) + UI.field('Minutes', 'minutes', '', { type: 'number', min: 0 }) + UI.field('Avg heart rate', 'avgHr', '', { type: 'number', min: 0 }) + UI.field('Effort (RPE 1–10)', 'rpe', '', { type: 'number', min: 1, max: 10 }) + '</div>' + UI.field('Notes', 'notes', '') + '<button class="btn primary">Save</button></form></section>' +
      '<section class="card"><h2 class="h-sm">This week</h2><div class="stats"><div class="stat"><b>' + sum.sessions + '</b><span>sessions</span></div><div class="stat"><b>' + U.fmt(sum.miles, 1) + '</b><span>miles</span></div><div class="stat"><b>' + U.fmt(sum.minutes) + '</b><span>minutes</span></div><div class="stat"><b>' + (sum.avgSteps !== null ? U.fmt(sum.avgSteps) : '—') + '</b><span>avg steps (' + sum.stepDays + ' days logged)</span></div></div><p class="small muted">Goal: ~' + pr.runMiles + '-mile runs and ' + U.fmt(pr.stepsMin) + '–' + U.fmt(pr.stepsMax) + ' steps/day. Log steps on the dashboard.</p></section></div>' +
      '<section class="card"><h2 class="h-sm">History</h2>' + (list.length ? '<table class="tbl small"><thead><tr><th>Date</th><th>Type</th><th>Miles</th><th>Min</th><th>Pace</th><th>HR</th><th>RPE</th><th></th></tr></thead><tbody>' + list.slice(0, 40).map((c) => '<tr><td>' + U.fmtShort(c.date) + '</td><td>' + U.cap(c.type) + '</td><td>' + U.fmt(c.miles, 2) + '</td><td>' + U.fmt(c.minutes) + '</td><td>' + (c.miles && c.minutes ? pace(c.minutes / c.miles) + '/mi' : '—') + '</td><td>' + (c.avgHr || '—') + '</td><td>' + (c.rpe || '—') + '</td><td><button class="icon-btn small" data-action="cardio-del" data-id="' + c.id + '" aria-label="Delete">' + UI.icon('trash') + '</button></td></tr>').join('') + '</tbody></table>' : '<p class="muted small">No cardio logged yet.</p>') + '</section>';
  }
  const pace = (m) => Math.floor(m) + ':' + String(Math.round((m % 1) * 60)).padStart(2, '0');
  A['cardio-save'] = function (form) {
    const fd = UI.formData(form); const mi = U.num(fd.miles), mn = U.num(fd.minutes);
    if (!U.parse(fd.date)) return UI.toast('Choose a date.', { type: 'warn' });
    if ((mi === null || mi <= 0) && (mn === null || mn <= 0)) return UI.toast('Enter miles or minutes.', { type: 'warn' });
    SP.App.commit('Cardio logged', (s) => { s.cardio.push({ id: U.uid('cd'), date: fd.date, type: fd.type, miles: mi, minutes: mn, avgHr: U.num(fd.avgHr), rpe: U.num(fd.rpe), notes: fd.notes.trim() }); }, { undo: true });
  };
  A['cardio-del'] = (el) => SP.App.commit('Cardio deleted', (s) => { s.cardio = s.cardio.filter((c) => c.id !== el.dataset.id); }, { undo: true });

  SP.Views.training = V;
})(window.SP = window.SP || {});
