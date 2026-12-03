/* The Sculpt Project — analytics.
   SP.T: training calculations (volume, hard sets, e1RM, PRs, double progression).
   SP.C: transparent rule-based coach (interpretations, recommendations, flags, smart card, reports). */
(function (SP) {
  'use strict';
  const U = SP.U, D = SP.D, N = SP.N;
  const S = () => SP.Store.state;

  /* =================== TRAINING =================== */
  const T = {};
  T.ex = (id) => S().exercises.find((e) => e.id === id) || null;
  T.e1rm = function (w, reps) { // Epley, only meaningful for loaded sets of 1–12 reps
    if (!Number.isFinite(w) || !Number.isFinite(reps) || w <= 0 || reps <= 0 || reps > 12) return null;
    return reps === 1 ? w : w * (1 + reps / 30);
  };
  T.doneSets = (ex) => (ex.sets || []).filter((s) => s.done !== false && Number.isFinite(U.num(s.reps)) && U.num(s.reps) > 0);
  T.isHard = (s) => { const r = U.num(s.rir); return r !== null && r <= 3; };
  T.sessionStats = function (w) {
    let vol = 0, hard = 0, noRir = 0, planned = 0, done = 0;
    (w.exercises || []).forEach((ex) => {
      planned += U.num(ex.plannedSets) || (ex.sets || []).length;
      T.doneSets(ex).forEach((s) => {
        done++;
        const wt = U.num(s.weight), reps = U.num(s.reps);
        if (Number.isFinite(wt) && wt > 0) vol += wt * reps;
        if (T.isHard(s)) hard++; else if (U.num(s.rir) === null) noRir++;
      });
    });
    return { volume: vol, hardSets: hard, setsWithoutRir: noRir, completion: planned ? done / planned : null, doneSets: done, plannedSets: planned };
  };
  /** Per-session history for one exercise. */
  T.history = function (exId) {
    const out = [];
    S().workouts.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((w) => {
      (w.exercises || []).forEach((ex) => {
        if (ex.exerciseId !== exId) return;
        const sets = T.doneSets(ex); if (!sets.length) return;
        let best = null, topW = null, vol = 0, reps = 0;
        sets.forEach((s) => {
          const wt = U.num(s.weight), r = U.num(s.reps);
          reps += r; if (Number.isFinite(wt)) { vol += Math.max(0, wt) * r; topW = topW === null ? wt : Math.max(topW, wt); }
          const e = T.e1rm(wt, r); if (e !== null && (best === null || e > best)) best = e;
        });
        out.push({ date: w.date, workoutId: w.id, sets: sets, e1rm: best, topWeight: topW, volume: vol, reps: reps, discomfort: !!ex.discomfort, techniqueOk: ex.techniqueOk !== false, notes: ex.notes || '' });
      });
    });
    return out;
  };
  T.prs = function (exId) {
    const h = T.history(exId); let bestE = null, bestW = null; const events = [];
    h.forEach((s) => {
      if (s.e1rm !== null && (bestE === null || s.e1rm > bestE + 0.01)) { if (bestE !== null) events.push({ date: s.date, type: 'e1RM', value: s.e1rm, exerciseId: exId }); bestE = s.e1rm; }
      if (s.topWeight !== null && (bestW === null || s.topWeight > bestW)) { if (bestW !== null) events.push({ date: s.date, type: 'Top weight', value: s.topWeight, exerciseId: exId }); bestW = s.topWeight; }
    });
    return { bestE1rm: bestE, bestWeight: bestW, events: events, sessions: h.length };
  };
  T.allPrEvents = function (since) {
    const out = [];
    S().exercises.forEach((e) => T.prs(e.id).events.forEach((ev) => { if (!since || ev.date >= since) out.push(Object.assign({ name: e.name }, ev)); }));
    return out.sort((a, b) => (a.date < b.date ? 1 : -1));
  };
  T.weeklyHardSets = function (weekStart) {
    const end = U.addDays(weekStart, 6); const m = {}; Object.keys(D.MUSCLES).forEach((k) => { m[k] = 0; });
    S().workouts.filter((w) => w.date >= weekStart && w.date <= end).forEach((w) => (w.exercises || []).forEach((ex) => {
      const e = T.ex(ex.exerciseId); if (!e) return;
      const hard = T.doneSets(ex).filter(T.isHard).length;
      m[e.group] = (m[e.group] || 0) + hard;
      (e.secondary || []).forEach((g) => { m[g] = (m[g] || 0) + hard * 0.5; });
    }));
    return m;
  };
  T.frequency = function (exId, days, endDate) {
    const end = endDate || U.today(), start = U.addDays(end, -(days - 1));
    return S().workouts.filter((w) => w.date >= start && w.date <= end && (w.exercises || []).some((x) => x.exerciseId === exId && T.doneSets(x).length)).length;
  };
  T.recentRecovery = function () {
    const r = S().recovery.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 3);
    return { recovery: U.mean(r.map((x) => U.num(x.recovery))), soreness: U.mean(r.map((x) => U.num(x.soreness))), n: r.length };
  };
  /** Double-progression suggestion for the next session of an exercise. */
  T.progression = function (exId, repMin, repMax) {
    const e = T.ex(exId); if (!e) return null;
    const lo = repMin || e.repMin, hi = repMax || e.repMax;
    const h = T.history(exId); const last = h[h.length - 1];
    if (!last) return { action: 'start', text: 'No history yet — choose a weight you can lift for ' + lo + '–' + hi + ' reps with 1–3 reps in reserve.' };
    const sets = last.sets; const reps = sets.map((s) => U.num(s.reps)); const wts = sets.map((s) => U.num(s.weight)).filter(Number.isFinite);
    const w = wts.length ? Math.max.apply(null, wts) : null;
    const rec = T.recentRecovery();
    const unit = e.timed ? 's' : ' reps';
    if (last.discomfort) return { action: 'hold', text: 'Discomfort was reported last time. Keep the load at ' + (w !== null ? w + ' lb' : 'the same level') + ' or reduce it, and progress only once it feels comfortable. Persistent pain is worth checking with a qualified professional.' };
    if (!last.techniqueOk) return { action: 'hold', text: 'Technique was flagged last session. Repeat ' + (w !== null ? w + ' lb' : 'the same load') + ' and focus on clean reps before adding weight.' };
    if (rec.n >= 2 && rec.recovery !== null && rec.recovery <= 4) return { action: 'hold', text: 'Recent recovery ratings are low (' + U.fmt(rec.recovery, 1) + '/10). Hold the current load and reps until recovery improves.' };
    const allTop = reps.every((r) => r >= hi);
    const rirs = sets.map((s) => U.num(s.rir)).filter((x) => x !== null);
    const lowRir = rirs.length && Math.min.apply(null, rirs) === 0;
    if (allTop && !lowRir && w !== null && e.increment) {
      const nw = e.increment < 0 ? Math.min(0, w - e.increment) : w + e.increment;
      return { action: 'increase', weight: nw, text: 'All sets reached ' + hi + unit + '. Next time try ' + nw + ' lb' + (e.increment < 0 ? ' (less assistance)' : '') + ' and aim for ' + lo + '+' + unit + ', building back up to ' + hi + '.' };
    }
    if (allTop && (!e.increment || w === null)) return { action: 'progress', text: 'You hit the top of the range. Progress with a harder variation, a slower tempo, a pause, or extra reps.' };
    if (allTop && lowRir) return { action: 'hold', text: 'You hit the top of the range but at 0 reps in reserve. Repeat this load once more and confirm it feels solid before increasing.' };
    if (reps.some((r) => r < lo)) return { action: 'hold', text: 'Some sets fell below ' + lo + unit + '. Keep ' + (w !== null ? w + ' lb' : 'this load') + ' and build reps; reduce by ~5–10% if it repeats.' };
    return { action: 'reps', text: 'Keep ' + (w !== null ? w + ' lb' : 'the same load') + ' and add 1–2 reps per set, working toward ' + hi + unit + ' on every set before increasing weight.' };
  };
  /** Lower-body strength index: mean % change of best e1RM per lower-body exercise between two windows. */
  T.strengthChange = function (groups, recentStart, recentEnd, baseStart, baseEnd) {
    const changes = [];
    S().exercises.filter((e) => groups.indexOf(e.group) >= 0 && e.e1rm).forEach((e) => {
      const h = T.history(e.id).filter((x) => x.e1rm !== null);
      const rec = h.filter((x) => x.date >= recentStart && x.date <= recentEnd).map((x) => x.e1rm);
      const base = h.filter((x) => x.date >= baseStart && x.date <= baseEnd).map((x) => x.e1rm);
      if (rec.length && base.length) changes.push({ name: e.name, pct: (Math.max.apply(null, rec) - Math.max.apply(null, base)) / Math.max.apply(null, base) * 100 });
    });
    return { pct: changes.length ? U.median(changes.map((c) => c.pct)) : null, n: changes.length, detail: changes };
  };
  T.cardioSummary = function (start, end) {
    const c = S().cardio.filter((x) => x.date >= start && x.date <= end);
    const steps = U.range(start, end).map((d) => (S().days[d] || {}).steps).filter((x) => Number.isFinite(U.num(x))).map(Number);
    return { sessions: c.length, miles: U.sum(c.map((x) => U.num(x.miles) || 0)), minutes: U.sum(c.map((x) => U.num(x.minutes) || 0)), avgSteps: U.mean(steps), stepDays: steps.length };
  };
  SP.T = T;

  /* =================== COACH =================== */
  const C = {};
  const conf = (score) => (score >= 0.75 ? 'High' : score >= 0.45 ? 'Moderate' : 'Low');
  C.metricSeries = function (key, start, end) {
    return S().measurements.filter((m) => Number.isFinite(U.num(m[key])) && m.date >= start && m.date <= end).sort((a, b) => (a.date < b.date ? -1 : 1)).map((m) => ({ date: m.date, v: U.num(m[key]) }));
  };
  /** Change in a measurement over the window (first vs last). Requires ≥2 values ≥14 days apart. */
  C.metricChange = function (key, days, end) {
    end = end || U.today();
    const s = C.metricSeries(key, U.addDays(end, -days), end);
    if (s.length < 2 || U.diffDays(s[0].date, s[s.length - 1].date) < 14) return { change: null, n: s.length };
    return { change: s[s.length - 1].v - s[0].v, n: s.length, from: s[0], to: s[s.length - 1], span: U.diffDays(s[0].date, s[s.length - 1].date) };
  };
  /** Weekly average weight change (% of body weight per week) using first vs last 7-day averages. */
  C.weightTrend = function (days, end) {
    end = end || U.today();
    const a = N.avgWeight(U.addDays(end, -(days - 7)), 7), b = N.avgWeight(end, 7);
    if (a.n < 2 || b.n < 2) return { pctPerWeek: null, n: a.n + b.n };
    const weeks = (days - 7) / 7;
    return { pctPerWeek: ((b.avg - a.avg) / a.avg * 100) / weeks, change: b.avg - a.avg, from: a.avg, to: b.avg, n: a.n + b.n, weeks: weeks };
  };
  C.recoveryTrend = function (key, end) {
    end = end || U.today();
    const rec = S().recovery.filter((r) => Number.isFinite(U.num(r[key])));
    const last7 = rec.filter((r) => r.date > U.addDays(end, -7) && r.date <= end).map((r) => U.num(r[key]));
    const base = rec.filter((r) => r.date > U.addDays(end, -28) && r.date <= U.addDays(end, -7)).map((r) => U.num(r[key]));
    return { recent: U.mean(last7), base: U.mean(base), nRecent: last7.length, nBase: base.length, persistent: last7.length >= 4 && base.length >= 5 };
  };
  C.cycleInfo = function () {
    const c = S().cycles.slice().sort((a, b) => (a.start < b.start ? -1 : 1));
    const lengths = []; for (let i = 1; i < c.length; i++) lengths.push(U.diffDays(c[i - 1].start, c[i].start));
    const last = c[c.length - 1];
    const day = last ? U.diffDays(last.start, U.today()) + 1 : null;
    const irregular = lengths.length >= 2 && (lengths.some((l) => l < 21 || l > 35) || Math.max.apply(null, lengths) - Math.min.apply(null, lengths) > 9);
    const missed = last && lengths.length && day > Math.max(35, U.mean(lengths) + 10);
    return { cycles: c.length, lengths: lengths, avg: U.mean(lengths), day: day, irregular: irregular, missed: !!missed, last: last };
  };

  /** Full analysis: returns {insights[], flags[], stats} — every item cites its data. */
  C.analyze = function (end) {
    end = end || U.today();
    const st = S(); const insights = [], flags = [];
    const intake14 = N.intakeAverage(end, 14), intake28 = N.intakeAverage(end, 28);
    const wt28 = C.weightTrend(28, end), wt14 = C.weightTrend(14, end);
    const waist = C.metricChange('waistNavel', 42, end), waistNat = C.metricChange('waistNatural', 42, end), glute = C.metricChange('glutes', 56, end);
    const lower = T.strengthChange(['glutes', 'hamstrings', 'quads'], U.addDays(end, -13), end, U.addDays(end, -41), U.addDays(end, -14));
    const allStr = T.strengthChange(Object.keys(D.MUSCLES), U.addDays(end, -13), end, U.addDays(end, -41), U.addDays(end, -14));
    const hunger = C.recoveryTrend('hunger', end), fatigue = C.recoveryTrend('fatigue', end), recov = C.recoveryTrend('recovery', end), sleep = C.recoveryTrend('sleepQuality', end), energy = C.recoveryTrend('energy', end);
    const bmr = N.bmr(st.profile, N.weightOn(end));
    const reassess = (d) => U.addDays(end, d);
    const stats = { intake14: intake14, intake28: intake28, wt28: wt28, waist: waist, glute: glute, lower: lower, bmr: bmr };
    const fmtIn = (x) => U.signed(x, 2) + ' in';
    const waistUse = waist.change !== null ? waist : waistNat;

    /* ---- safety flags (always shown, never prescriptive) ---- */
    const recent14 = st.recovery.filter((r) => r.date > U.addDays(end, -14) && r.date <= end);
    const dizzy = recent14.filter((r) => r.dizziness);
    if (dizzy.length) flags.push({ id: 'flag-dizzy', kind: 'flag', severity: 'concern', title: 'Dizziness was reported', observed: 'Dizziness was logged on ' + U.plural(dizzy.length, 'day') + ' in the last 14 days.', data: dizzy.map((r) => U.fmtShort(r.date)), amount: recent14.length + ' recovery entries in 14 days', limitations: 'The app cannot determine the cause.', action: 'Review whether you are eating and drinking enough, especially around training, and talk with a qualified healthcare professional if it continues or is severe.', confidence: 'High', reassess: reassess(3) });
    if (fatigue.persistent && fatigue.recent >= 7) flags.push({ id: 'flag-fatigue', kind: 'flag', severity: 'concern', title: 'Persistent fatigue', observed: 'Average fatigue was ' + U.fmt(fatigue.recent, 1) + '/10 over the last 7 days (previous 3 weeks: ' + U.fmt(fatigue.base, 1) + ').', data: [fatigue.nRecent + ' recent entries, ' + fatigue.nBase + ' baseline entries'], amount: fatigue.nRecent + fatigue.nBase + ' entries', limitations: 'Fatigue has many causes (sleep, stress, illness, training load, under-fueling).', action: 'Review fueling, sleep and training workload before adding intensity. If it persists, seek guidance from a qualified professional.', confidence: conf(Math.min(1, (fatigue.nRecent + fatigue.nBase) / 14)), reassess: reassess(7) });
    if (wt14.pctPerWeek !== null && wt14.pctPerWeek < -1 && wt28.pctPerWeek !== null && wt28.pctPerWeek < -1) flags.push({ id: 'flag-rapid', kind: 'flag', severity: 'concern', title: 'Weight is dropping quickly', observed: 'Average weight is changing by about ' + U.fmt(wt28.pctPerWeek, 2) + '% of body weight per week over 4 weeks.', data: ['7-day average ' + U.fmt(wt28.from, 1) + ' → ' + U.fmt(wt28.to, 1) + ' lb'], amount: wt28.n + ' weigh-ins', limitations: 'Water and glycogen shifts can exaggerate short-term changes.', action: 'Losses faster than ~1%/week make muscle retention harder. Review whether intake is too low for your training, and consider professional guidance.', confidence: conf(Math.min(1, wt28.n / 12)), reassess: reassess(7) });
    if (lower.pct !== null && lower.pct < -5 && lower.n >= 2) flags.push({ id: 'flag-perf', kind: 'flag', severity: 'attention', title: 'Lower-body performance is declining', observed: 'Median best estimated 1RM across ' + lower.n + ' lower-body lifts is ' + U.fmt(lower.pct, 1) + '% vs the previous 4 weeks.', data: lower.detail.map((d) => d.name + ' ' + U.signed(d.pct, 1) + '%'), amount: lower.n + ' exercises with data in both windows', limitations: 'Exercise selection, technique changes, cycle phase and fatigue all affect single-session numbers.', action: 'Review fueling (especially training-day carbohydrates), sleep and recovery before pushing intensity.', confidence: conf(Math.min(1, lower.n / 4)), reassess: reassess(14) });
    if (st.settings.cycleTracking) {
      const ci = C.cycleInfo();
      if (ci.irregular || ci.missed) flags.push({ id: 'flag-cycle', kind: 'flag', severity: 'concern', title: 'Menstrual cycle changes noted', observed: ci.missed ? 'It has been ' + ci.day + ' days since the last logged period start.' : 'Logged cycle lengths vary (' + ci.lengths.join(', ') + ' days).', data: ['Cycles logged: ' + ci.cycles], amount: ci.cycles + ' cycle starts', limitations: 'Logging gaps can look like irregularity.', action: 'Menstrual changes during a calorie deficit can be a sign of low energy availability. Review fueling and talk with a qualified healthcare professional.', confidence: conf(Math.min(1, ci.cycles / 4)), reassess: reassess(14) });
    }
    if (bmr && intake14.logged >= 7 && intake14.kcal < bmr) flags.push({ id: 'flag-lowintake', kind: 'flag', severity: 'attention', title: 'Logged intake is below estimated BMR', observed: 'Average logged intake (' + U.fmt(intake14.kcal) + ' kcal) is below your estimated BMR (' + U.fmt(bmr) + ' kcal).', data: [intake14.logged + ' sufficiently logged days of the last 14'], amount: intake14.logged + ' days', limitations: 'BMR is an equation-based estimate; logging may be incomplete.', action: 'Review whether the deficit is larger than intended for your training load.', confidence: conf(intake14.logged / 14), reassess: reassess(7) });

    /* ---- progress interpretations (possibilities, not verified body-composition changes) ---- */
    const strOk = lower.pct !== null; const waistOk = waistUse.change !== null; const wOk = wt28.pctPerWeek !== null;
    const dataScore = (k) => U.clamp(k, 0, 1);
    if (waistOk && strOk && wOk && waistUse.change <= -0.5 && lower.pct >= 2.5 && Math.abs(wt28.change / wt28.from * 100) <= 1) {
      insights.push({ id: 'int-recomp', kind: 'interpretation', severity: 'positive', title: 'Possible positive recomposition', observed: 'Waist is down while lower-body strength is up and scale weight is relatively stable.', data: ['Waist ' + fmtIn(waistUse.change) + ' over ' + waistUse.span + ' days', 'Lower-body strength ' + U.signed(lower.pct, 1) + '% (median of ' + lower.n + ' lifts)', 'Weight ' + U.signed(wt28.change, 1) + ' lb (7-day averages)'], amount: waistUse.n + ' waist measurements, ' + wt28.n + ' weigh-ins, ' + lower.n + ' tracked lifts', limitations: 'Tape measurements vary by ±0.25 in; the app cannot verify muscle or fat mass changes.', action: 'Continue the current approach and keep logging consistently.', confidence: conf(dataScore((waistUse.n / 4 + wt28.n / 10 + lower.n / 3) / 3)), reassess: reassess(14) });
    } else if (waistOk && wOk && strOk && wt28.change < 0 && waistUse.change < 0 && lower.pct >= -2.5) {
      insights.push({ id: 'int-retention', kind: 'interpretation', severity: 'positive', title: 'Possible muscle retention during fat loss', observed: 'Scale weight and waist are both decreasing while strength is holding steady.', data: ['Weight ' + U.signed(wt28.change, 1) + ' lb', 'Waist ' + fmtIn(waistUse.change), 'Lower-body strength ' + U.signed(lower.pct, 1) + '%'], amount: wt28.n + ' weigh-ins, ' + waistUse.n + ' waist measurements, ' + lower.n + ' lifts', limitations: 'Stable strength is consistent with, but does not prove, muscle retention.', action: 'Keep protein consistent and training intensity high.', confidence: conf(dataScore((waistUse.n / 4 + wt28.n / 10 + lower.n / 3) / 3)), reassess: reassess(14) });
    }
    if (glute.change !== null && glute.change >= 0.25 && glute.span >= 28 && strOk && lower.pct > 0) {
      insights.push({ id: 'int-glute', kind: 'interpretation', severity: 'positive', title: 'Possible glute development', observed: 'Glute measurement and lower-body strength have both increased over a sustained period.', data: ['Glutes ' + fmtIn(glute.change) + ' over ' + glute.span + ' days', 'Lower-body strength ' + U.signed(lower.pct, 1) + '%'], amount: glute.n + ' glute measurements, ' + lower.n + ' lifts', limitations: 'Glute circumference also changes with body fat, bloating and tape placement.', action: 'Keep progressive overload on hip thrusts, RDLs and split squats; keep training-day carbs adequate.', confidence: conf(dataScore((glute.n / 4 + lower.n / 3) / 2)), reassess: reassess(28) });
    }
    if (strOk && lower.pct < -2.5 && ((hunger.recent !== null && hunger.recent >= 7) || (fatigue.recent !== null && fatigue.recent >= 6.5) || (recov.recent !== null && recov.recent <= 4.5))) {
      insights.push({ id: 'int-fuel', kind: 'interpretation', severity: 'attention', title: 'Possible recovery or fueling concern', observed: 'Strength is declining alongside high hunger, fatigue or poor recovery.', data: ['Lower-body strength ' + U.signed(lower.pct, 1) + '%', 'Hunger ' + U.fmt(hunger.recent, 1) + '/10, fatigue ' + U.fmt(fatigue.recent, 1) + '/10, recovery ' + U.fmt(recov.recent, 1) + '/10 (7-day averages)'], amount: hunger.nRecent + ' recent recovery entries', limitations: 'One hard week can look like this; it needs to persist to be meaningful.', action: 'Review whether the deficit is excessive and whether training-day carbohydrates and sleep are adequate.', confidence: conf(dataScore((lower.n / 3 + hunger.nRecent / 5) / 2)), reassess: reassess(7) });
    }
    if (wOk && waistOk && intake28.logged >= 20 && Math.abs(wt28.change / wt28.from * 100) < 0.5 && Math.abs(waistUse.change) < 0.25 && st.profile.goalMode !== 'maintain') {
      insights.push({ id: 'int-plateau', kind: 'interpretation', severity: 'info', title: 'Possible plateau', observed: 'Weight and waist have been relatively unchanged for about 4 weeks despite consistent logging.', data: ['Weight ' + U.signed(wt28.change, 1) + ' lb', 'Waist ' + fmtIn(waistUse.change), intake28.logged + ' of 28 days logged'], amount: intake28.logged + ' logged days', limitations: 'Recomposition can keep weight stable while body shape changes; strength and photos add context.', action: strOk && lower.pct > 0 ? 'Strength is still improving, so this may be recomposition rather than a stall. Keep going and compare progress photos.' : 'Check logging accuracy, step count and sleep. If you decide to change targets, make one small change at a time — the app will not lower targets automatically.', confidence: conf(intake28.logged / 28), reassess: reassess(14) });
    }
    if (!insights.length) {
      const need = [];
      if (!wOk) need.push('at least 2 weigh-ins in each of two 7-day windows four weeks apart');
      if (!waistOk) need.push('2+ waist measurements at least 14 days apart');
      if (!strOk) need.push('lower-body sessions in both the last 2 weeks and the 4 weeks before');
      insights.push({ id: 'int-insufficient', kind: 'interpretation', severity: 'info', title: need.length ? 'Not enough information yet' : 'No clear trend yet', observed: need.length ? 'There is not enough consistent data to interpret progress.' : 'Your data does not match a clear pattern yet.', data: ['Logged days (28): ' + intake28.logged, 'Weigh-ins: ' + st.measurements.filter((m) => m.weight).length, 'Workouts: ' + st.workouts.length], amount: 'See above', limitations: 'Interpretations need several weeks of measurements, training and nutrition data.', action: need.length ? 'Collect: ' + need.join('; ') + '.' : 'Keep logging; trends usually become clearer after 3–4 weeks.', confidence: 'Low', reassess: reassess(7) });
    }

    /* ---- nutrition recommendations (require ≥14 days with ≥10 sufficiently logged) ---- */
    const enough = intake14.logged >= 10;
    if (!enough) {
      insights.push({ id: 'rec-wait', kind: 'recommendation', severity: 'info', title: 'Keep current targets while data builds', observed: 'Only ' + intake14.logged + ' of the last 14 days are sufficiently logged.', data: ['A day counts when you mark it complete, or it has 2+ eaten entries covering half your calorie target.'], amount: intake14.logged + ' days', limitations: 'Calorie adjustments are only suggested after 14–28 days of reasonably complete data.', action: 'Maintain your current intake and log consistently. Single meals or weigh-ins are not a reason to change targets.', confidence: 'Low', reassess: reassess(7) });
    } else {
      const pTarget = U.mean(intake14.dates.map((d) => N.targetsFor(d).p));
      const pDays = intake14.dates.filter((d) => N.dayTotals(d).p >= N.targetsFor(d).p * 0.9).length;
      if (intake14.p < pTarget * 0.9 || pDays / intake14.logged < 0.7) {
        insights.push({ id: 'rec-protein', kind: 'recommendation', severity: 'attention', title: 'Review protein consistency', observed: 'Protein averaged ' + U.fmt(intake14.p) + ' g vs a ' + U.fmt(pTarget) + ' g target; ' + pDays + ' of ' + intake14.logged + ' logged days reached ≥90%.', data: ['≈' + U.fmt(intake14.p / N.weightOn(end), 2) + ' g per lb body weight'], amount: intake14.logged + ' logged days', limitations: 'Based on logged foods only.', action: 'Use Macro Rescue in the evening, or add a high-protein snack to your plan. Spreading protein over 3–5 meals is easier than one large serving.', confidence: conf(intake14.logged / 14), reassess: reassess(14) });
      }
      const fuelConcern = (lower.pct !== null && lower.pct < -2.5) || (energy.recent !== null && energy.recent <= 4.5 && energy.nRecent >= 4);
      const fastLoss = wt28.pctPerWeek !== null && wt28.pctPerWeek < -1;
      if (fastLoss || (fuelConcern && hunger.recent !== null && hunger.recent >= 7) || (bmr && intake14.kcal < bmr)) {
        insights.push({ id: 'rec-deficit', kind: 'recommendation', severity: 'attention', title: 'Review whether the calorie deficit is excessive', observed: [fastLoss ? 'Weight is dropping ~' + U.fmt(-wt28.pctPerWeek, 2) + '%/week' : null, fuelConcern ? 'training energy/performance is down' : null, hunger.recent >= 7 ? 'hunger is high (' + U.fmt(hunger.recent, 1) + '/10)' : null, bmr && intake14.kcal < bmr ? 'intake is below estimated BMR' : null].filter(Boolean).join('; ') + '.', data: ['Average intake ' + U.fmt(intake14.kcal) + ' kcal vs target ' + U.fmt(intake14.targetKcal) + ' kcal', 'Estimated TDEE ' + U.fmt(N.tdee(st.profile, N.weightOn(end))) + ' kcal'], amount: intake14.logged + ' logged days, ' + wt28.n + ' weigh-ins', limitations: 'TDEE is an estimate; weight trends include water.', action: 'Consider a modest increase in training-day carbohydrates (proposed below). This needs your approval.', confidence: conf((intake14.logged / 14 + Math.min(1, wt28.n / 10)) / 2), reassess: reassess(14), proposal: { label: '+20 g carbs on lower-body days (+80 kcal)', change: { lower: { c: 20 } } } });
      } else if (fuelConcern) {
        insights.push({ id: 'rec-carbs', kind: 'recommendation', severity: 'attention', title: 'Consider a modest increase in training-day carbohydrates', observed: 'Training energy or lower-body performance has dipped while other markers look stable.', data: ['Lower-body strength ' + (lower.pct === null ? 'n/a' : U.signed(lower.pct, 1) + '%'), 'Gym energy ' + U.fmt(energy.recent, 1) + '/10 (7-day)'], amount: lower.n + ' lifts, ' + energy.nRecent + ' energy ratings', limitations: 'Sleep, stress and cycle phase can also affect performance.', action: 'Try +15–20 g carbohydrate around lower-body sessions for two weeks and compare.', confidence: conf((lower.n / 3 + energy.nRecent / 5) / 2), reassess: reassess(14), proposal: { label: '+15 g carbs on lower-body days (+60 kcal)', change: { lower: { c: 15 } } } });
      }
      if (sleep.nRecent >= 4 && ((sleep.recent !== null && sleep.recent <= 5) || (recov.recent !== null && recov.recent <= 5))) {
        insights.push({ id: 'rec-recovery', kind: 'recommendation', severity: 'attention', title: 'Improve recovery before increasing training volume', observed: 'Sleep quality ' + U.fmt(sleep.recent, 1) + '/10 and recovery ' + U.fmt(recov.recent, 1) + '/10 over the last week.', data: [sleep.nRecent + ' sleep ratings'], amount: sleep.nRecent + ' entries', limitations: 'Self-ratings are subjective; trends matter more than single days.', action: 'Hold training volume steady, prioritise sleep timing and stress management, and keep training-day fueling adequate.', confidence: conf(sleep.nRecent / 7), reassess: reassess(7) });
      }
      const positive = insights.some((i) => i.severity === 'positive');
      if (positive && !insights.some((i) => i.id === 'rec-deficit' || i.id === 'rec-carbs')) {
        insights.push({ id: 'rec-continue', kind: 'recommendation', severity: 'positive', title: 'Continue the current plan', observed: 'Measurements and strength are moving in the right direction.', data: ['Average intake ' + U.fmt(intake14.kcal) + ' kcal (' + intake14.logged + ' logged days)'], amount: intake14.logged + ' days', limitations: 'Progress is rarely linear.', action: 'Maintain current calorie intake and training. Reassess in two weeks.', confidence: conf(intake14.logged / 14), reassess: reassess(14) });
      } else if (!insights.some((i) => i.kind === 'recommendation')) {
        insights.push({ id: 'rec-maintain', kind: 'recommendation', severity: 'info', title: 'Maintain current calorie intake', observed: 'No data-supported reason to change targets right now.', data: ['Average intake ' + U.fmt(intake14.kcal) + ' kcal vs target ' + U.fmt(intake14.targetKcal) + ' kcal'], amount: intake14.logged + ' logged days', limitations: 'Absence of a signal is not proof that nothing is changing.', action: 'Keep logging and reassess in two weeks.', confidence: conf(intake14.logged / 14), reassess: reassess(14) });
      }
      if (st.profile.goalMode === 'reverse' && wt14.pctPerWeek !== null && wt14.pctPerWeek < 0.35) {
        insights.push({ id: 'rec-reverse', kind: 'recommendation', severity: 'info', title: 'Gradual calorie increase step', observed: 'You are in post-deficit increase mode and weight is stable (' + U.signed(wt14.pctPerWeek, 2) + '%/week).', data: [intake14.logged + ' logged days'], amount: wt14.n + ' weigh-ins', limitations: 'Expect a small scale increase from food volume and glycogen.', action: 'Optionally add ~60 kcal per day through carbohydrates and reassess in 1–2 weeks.', confidence: conf(intake14.logged / 14), reassess: reassess(10), proposal: { label: '+15 g carbs on every day type (+60 kcal)', change: { lower: { c: 15 }, upper: { c: 15 }, recovery: { c: 15 } } } });
      }
    }
    if (st.settings.cycleTracking) {
      const ci = C.cycleInfo();
      if (ci.day && ci.day <= 40) insights.push({ id: 'ctx-cycle', kind: 'context', severity: 'info', title: 'Cycle context', observed: 'Today is about day ' + ci.day + ' of your logged cycle.', data: ci.avg ? ['Average logged length ' + U.fmt(ci.avg, 0) + ' days'] : [], amount: ci.cycles + ' cycle starts', limitations: 'Individual responses vary widely; the app does not change targets or workouts based on cycle phase.', action: ci.day >= 20 || ci.day <= 5 ? 'Around the days before and during a period, water retention, appetite and bloating changes are common and can mask progress on the scale.' : 'Use this as context when reviewing weight, appetite and training notes.', confidence: 'Moderate', reassess: reassess(7) });
    }
    const dismissed = st.coach.dismissed || {};
    return { flags: flags, insights: insights.filter((i) => !dismissed[i.id] || dismissed[i.id] < U.addDays(end, -14)), stats: stats };
  };

  /** Apply an approved target proposal as a new target version effective today (history preserved). */
  C.applyProposal = function (insight) {
    const st = S(); const cur = N.targetVersion(U.today());
    const next = U.clone(cur); next.id = U.uid('tgt'); next.effective = U.today(); next.note = 'Approved coach suggestion: ' + insight.proposal.label;
    Object.keys(insight.proposal.change).forEach((dt) => Object.keys(insight.proposal.change[dt]).forEach((k) => { next.day[dt][k] = (next.day[dt][k] || 0) + insight.proposal.change[dt][k]; }));
    st.targets = st.targets.filter((t) => !(t.effective === next.effective && t.id !== cur.id));
    if (cur.effective === next.effective) st.targets = st.targets.filter((t) => t.id !== cur.id);
    st.targets.push(next);
    st.coach.applied.push({ date: U.today(), id: insight.id, label: insight.proposal.label });
  };

  /** Smart coach card message for the dashboard (one concise, data-supported message). */
  C.smartCard = function (date) {
    const st = S(); date = date || U.today();
    const a = C.analyze(date);
    if (a.flags.length) { const f = a.flags[0]; return { tone: 'concern', title: f.title, text: f.observed + ' ' + f.action }; }
    const tgt = N.targetsFor(date), tot = N.dayTotals(date);
    const remP = tgt.p - tot.p, remK = tgt.kcal - tot.kcal;
    const hour = new Date().getHours();
    if (tot.entries >= 1 && remP >= 20 && remK > 120 && (hour >= 14 || tot.entries >= 2)) {
      const sug = SP.E.rescue({ p: remP, kcal: remK, c: tgt.c - tot.c, f: tgt.f - tot.f }, { date: date, limit: 3 });
      return { tone: 'info', title: 'Protein check', text: 'You have ' + U.fmt(remP) + ' g of protein and ' + U.fmt(remK) + ' kcal remaining today.' + (sug.length ? ' These could help:' : ' Add recipes or foods to get suggestions.'), suggestions: sug };
    }
    const tom = U.addDays(date, 1); const plan = st.plans[U.weekStart(tom)];
    if (N.dayType(tom) === 'lower' && plan) {
      const d = plan.days.find((x) => x.date === tom);
      if (d) { const t = SP.E.dayPlanTotals(d), g = N.targetsFor(tom); if (t.c < g.c * 0.9) return { tone: 'attention', title: 'Tomorrow is a lower-body day', text: 'Your meal plan for tomorrow has ' + U.fmt(t.c) + ' g carbohydrates vs a ' + U.fmt(g.c) + ' g target. Consider a larger portion of a carb-rich meal or a pre-workout snack.' }; }
    }
    const pos = a.insights.find((i) => i.severity === 'positive' && i.kind === 'interpretation');
    if (pos) return { tone: 'positive', title: pos.title, text: pos.observed + ' Continue monitoring your current approach.' };
    const rec = C.recoveryTrend('recovery', date);
    if (rec.persistent && rec.recent !== null && rec.base !== null && rec.recent <= rec.base - 1.5) return { tone: 'attention', title: 'Recovery has declined', text: 'Your recovery ratings averaged ' + U.fmt(rec.recent, 1) + '/10 this week vs ' + U.fmt(rec.base, 1) + ' before. Review sleep, fueling and training workload before increasing intensity.' };
    if (!tot.entries) return { tone: 'info', title: 'Today', text: 'Nothing logged yet today. Mark planned meals as eaten from “Today’s meals”, or use quick add.' };
    return { tone: 'info', title: 'On track', text: 'You have ' + U.fmt(Math.max(0, remK)) + ' kcal and ' + U.fmt(Math.max(0, remP)) + ' g protein left today. There is no specific recommendation based on your current data.' };
  };

  /* ---------------- reports ---------------- */
  C.report = function (start, end, label) {
    const st = S(); const days = U.range(start, end);
    const logged = days.filter(N.dayComplete);
    const tot = logged.map((d) => ({ d: d, t: N.dayTotals(d), g: N.targetsFor(d) }));
    const avgK = U.mean(tot.map((x) => x.t.kcal)), avgP = U.mean(tot.map((x) => x.t.p));
    const pHit = tot.filter((x) => x.t.p >= x.g.p * 0.9).length;
    const byType = {}; ['lower', 'upper', 'recovery'].forEach((dt) => { const xs = tot.filter((x) => x.g.dayType === dt); byType[dt] = { n: xs.length, kcalPct: U.mean(xs.map((x) => x.t.kcal / x.g.kcal * 100)), pPct: U.mean(xs.map((x) => x.t.p / x.g.p * 100)), cPct: U.mean(xs.map((x) => x.t.c / x.g.c * 100)) }; });
    const workouts = st.workouts.filter((w) => w.date >= start && w.date <= end);
    const scheduled = days.filter((d) => N.dayType(d) !== 'recovery').length;
    const cardio = T.cardioSummary(start, end);
    const wStart = N.avgWeight(U.addDays(start, 6), 7), wEnd = N.avgWeight(end, 7);
    const ch = (key) => { const s = C.metricSeries(key, start, end); const prev = C.metricSeries(key, U.addDays(start, -60), U.addDays(start, -1)); const a = prev.length ? prev[prev.length - 1] : s[0]; const b = s[s.length - 1]; return a && b && a !== b ? { change: b.v - a.v, from: a, to: b } : null; };
    const waist = ch('waistNavel') || ch('waistNatural'), glute = ch('glutes');
    const prs = T.allPrEvents(start).filter((p) => p.date <= end);
    const rk = ['sleepQuality', 'energy', 'recovery', 'hunger', 'stress'];
    const recNow = {}, recPrev = {};
    const len = days.length;
    rk.forEach((k) => {
      recNow[k] = U.mean(st.recovery.filter((r) => r.date >= start && r.date <= end).map((r) => U.num(r[k])));
      recPrev[k] = U.mean(st.recovery.filter((r) => r.date >= U.addDays(start, -len) && r.date < start).map((r) => U.num(r[k])));
    });
    const weeks = []; for (let d = U.weekStart(start); d <= end; d = U.addDays(d, 7)) weeks.push(d);
    const spent = U.sum(weeks.map((w) => U.num((st.grocery[w] || {}).spent) || 0));
    const budget = (st.profile.groceryBudget || 0) * weeks.length;
    const prepKeys = Object.keys(st.prep).filter((k) => { const w = k.split('|')[0]; return w >= U.weekStart(start) && w <= end; });
    const prepPct = prepKeys.length ? U.mean(prepKeys.map((k) => { const p = st.prep[k]; const tot2 = p.total || 0; return tot2 ? Object.values(p.checks || {}).filter(Boolean).length / tot2 * 100 : null; })) : null;
    const worked = [], attention = [], cont = [], adjust = [], priorities = [];
    if (logged.length >= days.length * 0.7) worked.push('Consistent logging: ' + logged.length + ' of ' + days.length + ' days.');
    else attention.push('Logging covered ' + logged.length + ' of ' + days.length + ' days, so averages are less reliable.');
    if (logged.length && pHit / logged.length >= 0.7) worked.push('Protein reached ≥90% of target on ' + pHit + ' of ' + logged.length + ' logged days.');
    else if (logged.length) attention.push('Protein reached ≥90% of target on ' + pHit + ' of ' + logged.length + ' logged days.');
    if (scheduled && workouts.length >= scheduled * 0.8) worked.push(workouts.length + ' strength sessions completed (' + scheduled + ' scheduled).');
    else if (scheduled) attention.push(workouts.length + ' of ' + scheduled + ' scheduled strength sessions were logged.');
    if (prs.length) worked.push(U.plural(prs.length, 'strength record') + ': ' + prs.slice(0, 3).map((p) => p.name).join(', ') + (prs.length > 3 ? '…' : '') + '.');
    if (waist && waist.change < 0) worked.push('Waist ' + U.signed(waist.change, 2) + ' in.');
    if (glute && glute.change > 0) worked.push('Glutes ' + U.signed(glute.change, 2) + ' in.');
    if (recNow.sleepQuality !== null && recNow.sleepQuality <= 5) attention.push('Sleep quality averaged ' + U.fmt(recNow.sleepQuality, 1) + '/10.');
    if (recNow.hunger !== null && recNow.hunger >= 7) attention.push('Hunger averaged ' + U.fmt(recNow.hunger, 1) + '/10.');
    if (budget && spent > budget * 1.1) attention.push('Grocery spending ' + U.money(spent) + ' vs budget ' + U.money(budget) + '.');
    if (byType.lower.n && byType.lower.cPct < 85) attention.push('Lower-body days averaged ' + U.fmt(byType.lower.cPct) + '% of the carbohydrate target.');
    worked.forEach((w2) => { if (/logging|Protein|sessions/.test(w2)) cont.push(w2.split(':')[0].replace(/\.$/, '')); });
    if (!cont.length) cont.push('Keep the routines that are working and log what you can.');
    const a = C.analyze(end);
    a.insights.filter((i) => i.kind === 'recommendation').forEach((i) => adjust.push(i.title + ' — ' + i.action));
    a.flags.forEach((f) => adjust.unshift(f.title + ' — ' + f.action));
    if (attention.some((x) => /Protein/.test(x))) priorities.push('Plan a protein source at every meal and use Macro Rescue in the evening.');
    if (attention.some((x) => /Sleep/.test(x))) priorities.push('Protect sleep: consistent bed and wake times.');
    if (attention.some((x) => /sessions/.test(x))) priorities.push('Schedule the training sessions you intend to complete for next week.');
    if (attention.some((x) => /Logging/.test(x))) priorities.push('Log meals as they happen — even estimates help.');
    if (!priorities.length) priorities.push('Repeat what worked this period; prep Block A and B meals on your prep days.');
    return {
      label: label, start: start, end: end, days: days.length, logged: logged.length, avgKcal: avgK, avgP: avgP, proteinHit: pHit, byType: byType,
      workouts: workouts.length, scheduled: scheduled, cardio: cardio, weight: { from: wStart.avg, to: wEnd.avg }, waist: waist, glute: glute, prs: prs, recovery: { now: recNow, prev: recPrev },
      spent: spent, budget: budget, prepPct: prepPct, sections: { worked: worked, attention: attention, cont: cont, adjust: adjust, priorities: priorities }
    };
  };

  SP.C = C;
})(window.SP = window.SP || {});
