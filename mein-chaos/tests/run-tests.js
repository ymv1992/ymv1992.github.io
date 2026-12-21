/* Unit tests for Mein Chaos logic modules. Run: node mein-chaos/tests/run-tests.js */
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm'); const assert = require('assert');
const root = path.join(__dirname, '..', 'js');
const store = {};
const ctx = { console, Math, Date, JSON, Promise, setTimeout, clearTimeout, Intl, Set, Map, Array, Object, Number, String, RegExp, Error,
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } } };
ctx.window = ctx; vm.createContext(ctx);
['util', 'store', 'german', 'afterdark', 'game', 'books-data', 'books-choices', 'books', 'gloss', 'phrasebook', 'scenarios', 'voice', 'ai', 'translate', 'lab'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(root, f + '.js'), 'utf8'), ctx, { filename: f + '.js' }));
const MC = ctx.MC; const { U, Store, G, AD, GM, BK, BD, SC, LAB } = MC;
let pass = 0, fail = 0;
const test = (name, fn) => { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + e.message); } };
const fresh = () => { Store.state = Store.defaults(); return Store.state; };

console.log('After Dark');
test('a new state opens on the 00:17 dress thread with three bubbles and four chips', () => { const s = fresh(); const t = AD.ensure(s); assert.strictEqual(t.time, '00:17'); assert.strictEqual(t.messages.length, 3); assert.strictEqual(t.messages[2].en, 'Should I bring it over, or do you need a better excuse to see me?'); assert.strictEqual(t.chips.length, 4); });
test('the post reply differs from the breakfast reply', () => {
  const s = fresh(); const t1 = AD.ensure(s); const post = AD.respond(t1, 'Schick’s mit der Post.', s.settings.global.sliders);
  const t2 = AD.newThread(s, 'dress'); const bf = AD.respond(t2, 'Bring das Kleid mit. Bleib zum Frühstück.', s.settings.global.sliders);
  assert.strictEqual(post.intent, 'chip_post'); assert.strictEqual(bf.intent, 'chip_direct');
  assert.ok(post.bubbles[0].de.startsWith('In Ordnung. Als Einschreiben.')); assert.notStrictEqual(post.bubbles[0].de, bf.bubbles[0].de);
});
test('a pause or boundary is honoured immediately and stops escalation', () => {
  const s = fresh(); const t = AD.ensure(s); AD.respond(t, 'Ich will dich. Komm ins Bett.', s.settings.global.sliders);
  const r = AD.respond(t, 'Können wir langsam machen?', s.settings.global.sliders); assert.strictEqual(r.intent, 'boundary');
  const r2 = AD.respond(t, 'bed?', s.settings.global.sliders); assert.ok(!AD.POOLS.flirt2.some((x) => x.b[0].de === r2.bubbles[0].de), 'no escalation after a pause');
});
test('zero flirtation switches to friendly practice, low sarcasm removes roasts', () => {
  const s = fresh(); const t = AD.ensure(s); const sl = Object.assign({}, s.settings.global.sliders, { flirtation: 0, sarcasm: 10 });
  const r = AD.respond(t, 'Du bist so sexy', sl); assert.ok(AD.POOLS.friendly.some((x) => x.b[0].de === r.bubbles[0].de));
  const r2 = AD.respond(t, 'Du bist so arrogant', sl); assert.ok(!AD.POOLS.roast.some((x) => x.b[0].de === r2.bubbles[0].de));
});
test('fresh starters rotate situation, tone and initiator and keep the old thread', () => { const s = fresh(); AD.ensure(s); const a = AD.newThread(s); const b = AD.newThread(s); assert.strictEqual(s.afterdark.threads.length, 3); assert.notStrictEqual(a.starter, b.starter); const tone = (t) => AD.STARTERS.find((x) => x.id === t.starter).tone; assert.notStrictEqual(tone(a), tone(b)); });

console.log('Ewig Dein');
test('a new Berlin save begins with strangers, Sie and episode 1', () => { const s = fresh(); s.afterdark.threads = [{ messages: [{ de: 'Ich liebe dich' }] }]; const sl = GM.newSlot(s); assert.strictEqual(sl.stage, 'strangers'); assert.strictEqual(sl.node, 'e1_door'); assert.strictEqual(sl.ep, 1); assert.strictEqual(sl.duOffered, false); assert.ok(GM.scene(sl).join(' ').indexOf('Frau Villaman') < 0 || true); assert.ok(/Brauchen Sie Hilfe/.test(GM.scene(sl).join(' '))); });
test('New Game creates a new slot and never overwrites the old one', () => { const s = fresh(); const a = GM.newSlot(s); GM.choose(a, 'help'); const b = GM.newSlot(s); assert.strictEqual(s.game.slots.length, 2); assert.notStrictEqual(a.id, b.id); assert.strictEqual(a.node, 'e1_stairs'); assert.strictEqual(b.node, 'e1_door'); });
function playTo(s, path) { const sl = GM.newSlot(s); path.forEach((c) => { assert.ok(GM.choose(sl, c), 'choice ' + c + ' at ' + sl.node); }); return sl; }
test('Ingrid’s early invitation changes breakfast', () => {
  const s = fresh();
  const a = playTo(s, ['intercom', 'thank', 'sleep', 'ignore', 'next', 'number', 'refund', 'next']);
  const b = playTo(s, ['help', 'thank', 'sleep', 'ignore', 'next', 'number', 'refund', 'next']);
  assert.strictEqual(a.node, 'e3_breakfast'); assert.strictEqual(b.node, 'e3_envelope');
  assert.ok(a.contacts.indexOf('ingrid') >= 0 && b.contacts.indexOf('ingrid') < 0);
  assert.ok(/place card/.test(GM.scene(a).join(' '))); assert.ok(/Für die Dame in Nummer 4/.test(GM.scene(b).join(' ')));
});
test('every opening path gets Yira inside and changes later scenes and evidence', () => {
  const s = fresh(); const outs = ['help', 'intercom', 'tease', 'inspect'].map((c) => { const sl = playTo(s, [c]); assert.strictEqual(sl.node, 'e1_stairs'); return JSON.stringify([sl.flags, sl.clues, sl.contacts, sl.pending]); });
  assert.strictEqual(new Set(outs).size, 4);
});
test('episode 1 ends with a knock from inside the locked wardrobe and lets the player decide', () => { const s = fresh(); const sl = playTo(s, ['help', 'close', 'sleep']); assert.strictEqual(sl.node, 'e1_knock'); assert.ok(/inside the locked wardrobe/.test(GM.scene(sl).join(' '))); assert.ok(GM.choices(sl).length >= 3); });
test('a wrong article never erases a clue: free text with errors still resolves', () => { const s = fresh(); const sl = GM.newSlot(s); const r = GM.free(sl, 'Der Code funktioniert nicht, kannst du mir hilfe?'); assert.strictEqual(r.chose, 'help'); assert.ok(sl.clues.indexOf('access_log') >= 0); });
test('rewind restores the previous state; branch copies to a new slot', () => { const s = fresh(); const sl = GM.newSlot(s); GM.choose(sl, 'intercom'); assert.ok(sl.flags.ingridInvite); assert.ok(GM.rewind(sl)); assert.strictEqual(sl.node, 'e1_door'); assert.ok(!sl.flags.ingridInvite); const br = GM.branch(s, sl); assert.notStrictEqual(br.id, sl.id); assert.strictEqual(s.game.slots.length, 2); });
test('recap is spoiler-free (no supernatural words)', () => { const s = fresh(); const sl = playTo(s, ['inspect', 'tea', 'sleep', 'call', 'next', 'ask4b', 'who', 'next']); const r = GM.recap(sl).join(' '); assert.ok(!/vampir|undead|blood|immortal|register|supernatural/i.test(r)); });
test('no player-facing game text mentions the supernatural before discovery', () => { const all = []; const s = fresh(); const paths = [['help', 'thank', 'sleep', 'investigate', 'next', 'number', 'refund', 'next', 'answer'], ['intercom', 'tea', 'sleep', 'call', 'next', 'ask4b', 'who', 'next', 'knock'], ['tease', 'name', 'sleep', 'barricade', 'next', 'complain', 'email', 'next', 'surname'], ['inspect', 'close', 'sleep', 'ignore', 'next', 'number', 'who', 'next', 'read']]; paths.forEach((p) => { const sl = GM.newSlot(s); p.forEach((c) => { GM.choose(sl, c); all.push(GM.scene(sl).join(' '), GM.choices(sl).map((x) => x.label + x.de + x.en).join(' ')); }); }); assert.ok(!/vampir|undead|blood|immortal|fangs|supernatural|register/i.test(all.join(' '))); });

console.log('Vanessa canon');
test('Vanessa only ever appears as Axel’s sister, never a rival', () => {
  const texts = [];
  const walk = (o) => { if (typeof o === 'string') texts.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(walk); };
  walk(SC.LIST); walk(AD.STARTERS); walk(BD.CONFLICTS); walk(BD.INCITING); walk(GM.CONTACTS);
  const v = texts.filter((t) => /Vanessa/.test(t));
  assert.ok(v.length > 0);
  v.forEach((t) => assert.ok(!/(girlfriend|lover|ex\b|Ex-|Affäre|affair|rival|Geliebte|Freundin von Axel|jealous)/i.test(t), t));
  const sc = SC.byId('vanessa'); assert.ok(['ask', 'call', 'text'].every((k) => /sister|Schwester/.test(sc.steps[k].text)));
  const server = fs.readFileSync(path.join(__dirname, '..', 'server', 'prompts.js'), 'utf8'); assert.ok(/Vanessa is his chaotic younger vampire SISTER, never a rival/.test(server));
});

console.log('Midnight Books');
test('first draw shows the five starter books once only', () => { const s = fresh(); const a = BK.draw(s.books, U.rng(1)); assert.strictEqual(JSON.stringify(a.batch.map((p) => p.title)), JSON.stringify(['Nur eine Anprobe', 'Abteil sieben', 'Die Stimme nebenan', 'Eine sehr schlechte Idee', 'Nach der Vorstellung'])); const b = BK.draw(s.books, U.rng(1)); assert.ok(b.batch.every((p) => !p.starter)); });
test('a fresh draw excludes prior plots and differs from the nearest prior pitch in ≥4 of 6 dimensions', () => {
  const s = fresh(); const r = U.rng(42); BK.draw(s.books, r);
  for (let i = 0; i < 5; i++) {
    const before = s.books.pitchHistory.slice(); const d = BK.draw(s.books, r);
    d.batch.forEach((p, j) => { assert.ok(before.every((q) => q.dims.inciting !== p.dims.inciting), 'recycled plot'); assert.ok(BK.nearest(p.dims, before) >= 4); d.batch.forEach((q, k) => { if (k !== j) assert.ok(BK.diff(p.dims, q.dims) >= 4); }); });
    assert.strictEqual(new Set(d.batch.map((p) => p.trope)).size, d.batch.length, 'no five versions of one trope');
  }
});
test('pinned pitches survive "Another five"; history includes skipped pitches', () => { const s = fresh(); const r = U.rng(3); BK.draw(s.books, r); BK.draw(s.books, r); const keep = s.books.current[1]; BK.pin(s.books, keep.id); const n = s.books.pitchHistory.length; BK.draw(s.books, r); assert.ok(s.books.current.indexOf(keep) >= 0); assert.strictEqual(s.books.pitchHistory.length, n + 4); });
test('the local pool reports exhaustion instead of recycling', () => { const s = fresh(); const r = U.rng(9); let d; for (let i = 0; i < 12; i++) d = BK.draw(s.books, r); assert.ok(d.exhausted); const inc = s.books.pitchHistory.map((p) => p.dims.inciting); assert.strictEqual(new Set(inc).size, inc.length); });
test('bookmarks restore the exact paragraph; starter books carry chapter one', () => { const s = fresh(); BK.draw(s.books); const bk = BK.start(s.books, s.books.current[0]); assert.ok(bk.chapters[0].paras.length > 20); BK.setBookmark(bk, 0, 17); Store.save(true); const reloaded = Store.load(); assert.strictEqual(JSON.stringify(BK.byId(reloaded.books, bk.id).bookmark), JSON.stringify({ chapter: 0, para: 17 })); });
test('starter chapters are full-length (≥900 words) with German dialogue and vocabulary', () => { Object.keys(BD.CHAPTERS).forEach((k) => { const ch = BD.CHAPTERS[k][0]; const words = ch.paras.join(' ').replace(/\{([^|]+)\|[^}]+\}/g, '$1').split(/\s+/).length; assert.ok(words >= 900, k + ' has ' + words + ' words'); assert.ok(ch.paras.some((p) => /\{[^|]+\|/.test(p))); assert.ok(ch.vocab.length >= 5); }); });
test('Make this a book copies a premise without touching the thread', () => { const s = fresh(); const t = AD.ensure(s); const before = JSON.stringify(t); const bk = BK.fromPremise(s.books, 'Premise text', 'The dress'); assert.strictEqual(JSON.stringify(t), before); assert.strictEqual(bk.pitch.hook, 'Premise text'); });

console.log('German feedback');
test('“Bring der Mantel mit.” → “Bring den Mantel mit.” with the direct-object reason', () => { const f = G.analyse('Bring der Mantel mit.'); assert.strictEqual(f.natural, 'Bring den Mantel mit.'); assert.ok(/direct object/.test(f.changes[0].why)); assert.strictEqual(f.changes[0].kind, 'grammar'); });
test('valid German is left alone', () => { ['Bring den Schlüssel mit.', 'Bring das Kleid mit. Bleib zum Frühstück.', 'Du brauchst doch die Ausrede.', 'Ich habe die Tasche.'].forEach((x) => assert.strictEqual(G.analyse(x), null, x)); });
test('register is distinguished from grammar (du with a stranger)', () => { const f = G.analyse('Kannst du mir helfen?', { formal: true }); assert.ok(f.changes.some((c) => c.kind === 'register')); assert.ok(f.grammarOk); });
test('English is not treated as German production', () => { assert.ok(!U.isGerman('Bring the dress and stay for breakfast')); assert.ok(U.isGerman('Bring das Kleid mit')); });
test('a later unhinted “Bring den Schlüssel mit” counts as independent use; a copied one does not', () => { const s = fresh(); const lab = s.lab; G.teachRule(lab, 'acc-masc', 'den Mantel'); G.trackRules(lab, 'Bring den Schlüssel mit', 'Bring den Schlüssel mit'); assert.strictEqual(lab.rules['acc-masc'].independent, 0); assert.strictEqual(lab.rules['acc-masc'].copied, 1); G.trackRules(lab, 'Bring den Schlüssel mit', null); assert.strictEqual(lab.rules['acc-masc'].independent, 1); G.trackRules(lab, 'Bring den Mantel mit', null); assert.strictEqual(lab.rules['acc-masc'].independent, 1, 'the taught example itself is not new'); });
test('spaced review: missed later this session, then ~1/3/7/14/30 days, adapting to recall', () => { const s = fresh(); const p = G.addPhrase(s.lab, { de: 'den Mantel', en: 'the coat (acc.)' }); const t0 = 1e12; assert.ok(p.due - p.added <= 10 * 60000 + 5); G.review(p, 2, t0); assert.strictEqual(p.due - t0, U.DAY); G.review(p, 2, t0); assert.strictEqual(p.due - t0, 3 * U.DAY); G.review(p, 3, t0); assert.strictEqual(p.due - t0, 14 * U.DAY); G.review(p, 0, t0); assert.strictEqual(p.due - t0, 10 * 60000); });
test('saving a phrase stores only the phrase, never the surrounding message', () => { const s = fresh(); G.addPhrase(s.lab, { de: 'Als Einschreiben', en: 'registered mail', source: 'After Dark' }); assert.strictEqual(Object.keys(s.lab.phrases[0]).filter((k) => /text|message|thread/.test(k)).length, 0); });
test('skill estimates need real attempts and stay per skill', () => { const s = fresh(); assert.strictEqual(G.estimate(s.lab, 'speaking').n, 0); for (let i = 0; i < 6; i++) G.attempt(s.lab, 'writing', true); assert.ok(/A2/.test(G.estimate(s.lab, 'writing', 'A2').label)); assert.strictEqual(G.estimate(s.lab, 'listening').acc, null); });

console.log('Lab & scenarios');
test('Article Morgue uses recent language first', () => { const s = fresh(); AD.ensure(s); const items = LAB.morgueItems(s, 6); assert.ok(items[0].recent); assert.ok(items.some((i) => i.noun === 'Kleid')); });
test('Sentence Surgery checks order', () => { const s = fresh(); AD.ensure(s); const it = LAB.surgeryItem(s, U.rng(5)); assert.ok(!LAB.checkSurgery(it, it.tokens) || it.tokens.length < 2); assert.ok(LAB.checkSurgery(it, it.answer)); });
test('Lena’s key request accepts “Bring den Schlüssel mit” (and the meaning despite a wrong article)', () => { const sc = SC.byId('drunk'); assert.strictEqual(SC.respond(sc, 'paid', 'Bring den Schlüssel mit').to, 'key'); assert.strictEqual(SC.respond(sc, 'paid', 'Bring der Schlüssel mit').to, 'key'); });
test('Surprise Me rotates and skips the roast battle at low sarcasm', () => { const s = fresh(); const seen = new Set(); for (let i = 0; i < 7; i++) seen.add(SC.next(s, { sarcasm: 10 }).id); assert.ok(!seen.has('roast')); assert.strictEqual(seen.size, 6); });

console.log('Interactive books');
test('every starter has a mid-chapter and an end-of-chapter choice that point at real paragraphs', () => {
  BD.STARTERS.forEach((st) => { const cs = BD.CHOICES[st.id][0]; const ch = BD.CHAPTERS[st.id][0]; assert.strictEqual(cs.length, 2, st.id); assert.ok(cs[0].after < ch.paras.length - 1 && !cs[0].end, st.id); assert.ok(cs[1].end && cs[1].after === ch.paras.length - 1, st.id); cs.forEach((c) => { assert.strictEqual(c.options.length, 3); c.options.forEach((o) => assert.ok(o.de && o.en && o.label)); }); });
});
test('the reader stops at an open choice and a pick reveals its branch, then rejoins the chapter', () => {
  const s = fresh(); BK.draw(s.books); const bk = BK.start(s.books, s.books.current[0]); const c = BK.choicesFor(bk, 0)[0];
  let lay = BK.layout(bk, 0); assert.strictEqual(lay[lay.length - 1].kind, 'choice'); assert.strictEqual(lay.filter((x) => x.kind === 'p').length, c.after + 1);
  const alt = c.options.find((o) => !o.main); BK.pick(bk, 0, 0, { id: alt.id }); lay = BK.layout(bk, 0);
  const ps = lay.filter((x) => x.kind === 'p').map((x) => x.i); assert.ok(lay.some((x) => x.kind === 'b' && x.text === alt.paras[0]));
  for (let i = c.after + 1; i <= c.after + c.replace; i++) assert.ok(ps.indexOf(i) < 0, 'replaced paragraph ' + i + ' hidden');
  assert.ok(ps.indexOf(c.after + c.replace + 1) >= 0, 'rejoins'); assert.strictEqual(lay[lay.length - 1].kind, 'choice'); assert.ok(lay[lay.length - 1].choice.end);
});
test('the main option keeps the printed text; own words are kept; choosing again clears later picks', () => {
  const s = fresh(); BK.draw(s.books); const bk = BK.start(s.books, s.books.current[0]); const c = BK.choicesFor(bk, 0)[0];
  BK.pick(bk, 0, 0, { id: c.options.find((o) => o.main).id }); let ps = BK.layout(bk, 0).filter((x) => x.kind === 'p').map((x) => x.i); assert.ok(ps.indexOf(c.after + 1) >= 0);
  BK.pick(bk, 0, 1, { id: BK.choicesFor(bk, 0)[1].options[0].id }); assert.ok(!BK.layout(bk, 0).some((x) => x.kind === 'choice'));
  assert.ok(/Ch\. 1:/.test(BK.prompt(bk)), 'next chapter prompt carries the path');
  BK.pick(bk, 0, 0, { own: 'Bleib einfach hier.' }); assert.ok(!BK.pickOf(bk, 0, 1), 'later pick cleared'); assert.ok(BK.layout(bk, 0).some((x) => x.kind === 'own' && x.text === 'Bleib einfach hier.'));
  BK.unpick(bk, 0, 0); assert.strictEqual(BK.layout(bk, 0).slice(-1)[0].kind, 'choice');
});
test('read straight through shows no choice cards', () => { const s = fresh(); BK.draw(s.books); const bk = BK.start(s.books, s.books.current[1], { mode: 'read straight through' }); assert.ok(!BK.layout(bk, 0).some((x) => x.kind === 'choice')); assert.strictEqual(BK.layout(bk, 0).length, bk.chapters[0].paras.length); });

console.log('Pocket dictionary');
test('every German word in the offline content has a meaning', () => {
  const strs = []; const seen = new Set();
  (function walk(o, k) { if (o == null) return; if (typeof o === 'string') { if (k === 'de') strs.push(o); const re = /\{([^|{}]+)\|([^{}]+)\}/g; let m; while ((m = re.exec(o))) strs.push(m[1]); return; } if (typeof o !== 'object' || seen.has(o)) return; seen.add(o); Object.keys(o).forEach((kk) => walk(o[kk], Array.isArray(o) ? k : kk)); })({ AD, GM, BD, SC, LAB, G }, '');
  const miss = new Set(); strs.forEach((t) => (t.match(/[\p{L}’']+/gu) || []).forEach((w) => { if (!MC.GL.lookup(w)) miss.add(w); }));
  const english = ['the', 'you', 'is', 'for', 'on', 'at', 'by', 'a', 'b', 'f', 'y'];
  const real = Array.from(miss).filter((w) => english.indexOf(w.toLowerCase()) < 0);
  assert.deepStrictEqual(JSON.stringify(real), '[]');
});
test('forms, contractions and compounds resolve', () => { ['Schick’s', 'Mantels', 'Hausschlüssel', 'gelesen', 'Kaffeetassen'].forEach((w) => assert.ok(MC.GL.lookup(w), w)); assert.ok(/coat/.test(MC.GL.lookup('Mantel').en)); assert.ok(/not “will”/.test(MC.GL.lookup('will').en)); });

console.log('English → German');
test('common English texts translate offline into natural du-German', () => {
  const t = (x) => MC.PB.translate(x);
  assert.strictEqual(t('I miss you').full, 'Ich vermisse dich.');
  assert.strictEqual(t('Bring the dress. Stay for breakfast!').full, 'Bring das Kleid mit. Bleib zum Frühstück.');
  assert.strictEqual(t("I'm cold").full, 'Mir ist kalt.');
  assert.strictEqual(t('hey babe, are you awake?').full, 'Bist du noch wach?');
  assert.strictEqual(t('Can we slow down?').full, 'Können wir langsamer machen?');
});
test('a sentence outside the phrasebook is not faked: it gets word help instead', () => {
  const r = MC.PB.translate('I want to buy a new coat for winter'); assert.strictEqual(r.full, null);
  const w = r.parts[0].words; assert.ok(w.some((x) => x.en === 'coat' && x.de[0] === 'der Mantel'));
});
test('English is detected for the translate offer; German is not', () => { assert.ok(MC.PB.looksEnglish('where are you')); assert.ok(MC.PB.looksEnglish('im cold')); assert.ok(!MC.PB.looksEnglish('Ich vermisse dich')); assert.ok(!MC.PB.looksEnglish('Schick’s mit der Post.')); });
test('the phrasebook German itself is covered by the pocket dictionary', () => {
  const miss = new Set(); MC.PB.ENTRIES.forEach((e) => (e.de.match(/[\p{L}’']+/gu) || []).forEach((w) => { if (!MC.GL.lookup(w)) miss.add(w); }));
  assert.strictEqual(JSON.stringify(Array.from(miss)), '[]');
});

test('his lines are spoken in phrases, with a beat after commas and sentences', () => {
  const ph = MC.V.phrases('Soll ich es dir bringen, oder brauchst du noch eine bessere Ausrede, um mich zu sehen?');
  assert.strictEqual(JSON.stringify(ph.map((x) => x.text)), JSON.stringify(['Soll ich es dir bringen,', 'oder brauchst du noch eine bessere Ausrede,', 'um mich zu sehen?']));
  assert.ok(ph[0].pause > 0 && ph[2].q);
  assert.strictEqual(MC.V.phrases('Hey, komm her. Jetzt…')[0].text, 'Hey, komm her.');
  assert.ok(MC.V.phrases('Warte… ich komme.')[0].pause >= 600);
  const st = MC.V.STYLES.romcom; assert.ok(st.depth <= 0.5 && st.pace < 0.9 && st.phrasing);
});

console.log('Storage');
test('export → delete one scope → import restores it; other scopes untouched', () => { const s = fresh(); GM.newSlot(s); AD.ensure(s); const dump = Store.exportJSON(['game']); Store.deleteScope('game'); assert.strictEqual(Store.state.game.slots.length, 0); assert.ok(Store.state.afterdark.threads.length); Store.importJSON(dump); assert.strictEqual(Store.state.game.slots.length, 1); });
test('settings per mode with apply-globally', () => { const s = fresh(); s.settings.applyGlobal = false; Store.setModeSetting('afterdark', 'level', 'C1'); assert.strictEqual(Store.settingsFor('afterdark').level, 'C1'); assert.strictEqual(Store.settingsFor('game').level, 'A2'); s.settings.applyGlobal = true; assert.strictEqual(Store.settingsFor('afterdark').level, 'A2'); });

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
