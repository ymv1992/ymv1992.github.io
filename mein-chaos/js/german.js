/* Mein Chaos — German feedback (local, rule-based), lexicon, spaced review and skill estimates.
   The feedback engine is deliberately separate from the storyteller: it never changes what a character understood. */
(function (g) {
  'use strict';
  const MC = g.MC; const U = MC.U;
  const G = MC.G = {};

  /* ---------- lexicon: nouns with article, plural, English ---------- */
  // [noun, gender m/f/n, plural, english]
  const NOUNS = [
    ['Mantel', 'm', 'die Mäntel', 'coat'], ['Schlüssel', 'm', 'die Schlüssel', 'key'], ['Kleid', 'n', 'die Kleider', 'dress'], ['Tasche', 'f', 'die Taschen', 'bag'],
    ['Kaffee', 'm', 'die Kaffees', 'coffee'], ['Frühstück', 'n', 'die Frühstücke', 'breakfast'], ['Wohnung', 'f', 'die Wohnungen', 'apartment'], ['Code', 'm', 'die Codes', 'code'],
    ['Klingel', 'f', 'die Klingeln', 'doorbell'], ['Koffer', 'm', 'die Koffer', 'suitcase'], ['Handy', 'n', 'die Handys', 'mobile phone'], ['Brief', 'm', 'die Briefe', 'letter'],
    ['Post', 'f', '—', 'mail / post office'], ['Wein', 'm', 'die Weine', 'wine'], ['Tür', 'f', 'die Türen', 'door'], ['Schrank', 'm', 'die Schränke', 'wardrobe, cupboard'],
    ['Kleiderschrank', 'm', 'die Kleiderschränke', 'wardrobe'], ['Rechnung', 'f', 'die Rechnungen', 'bill, invoice'], ['Zimmer', 'n', 'die Zimmer', 'room'], ['Bett', 'n', 'die Betten', 'bed'],
    ['Schuh', 'm', 'die Schuhe', 'shoe'], ['Absatz', 'm', 'die Absätze', 'heel (of a shoe)'], ['Kleber', 'm', 'die Kleber', 'glue'], ['Ausrede', 'f', 'die Ausreden', 'excuse'],
    ['Sprachnachricht', 'f', 'die Sprachnachrichten', 'voice message'], ['Nachricht', 'f', 'die Nachrichten', 'message'], ['Zug', 'm', 'die Züge', 'train'], ['Buch', 'n', 'die Bücher', 'book'],
    ['Stadt', 'f', 'die Städte', 'city'], ['Abend', 'm', 'die Abende', 'evening'], ['Nacht', 'f', 'die Nächte', 'night'], ['Mutter', 'f', 'die Mütter', 'mother'],
    ['Schwester', 'f', 'die Schwestern', 'sister'], ['Bruder', 'm', 'die Brüder', 'brother'], ['Telefon', 'n', 'die Telefone', 'telephone'], ['Ticket', 'n', 'die Tickets', 'ticket'],
    ['Quittung', 'f', 'die Quittungen', 'receipt'], ['Buchung', 'f', 'die Buchungen', 'booking'], ['Bier', 'n', 'die Biere', 'beer'], ['Wasser', 'n', 'die Wasser', 'water'],
    ['Hotel', 'n', 'die Hotels', 'hotel'], ['Taxi', 'n', 'die Taxis', 'taxi'], ['Tastenfeld', 'n', 'die Tastenfelder', 'keypad'], ['Regen', 'm', '—', 'rain'],
    ['Akku', 'm', 'die Akkus', 'battery'], ['Ladegerät', 'n', 'die Ladegeräte', 'charger'], ['Hausverwaltung', 'f', 'die Hausverwaltungen', 'property management'], ['Beschwerde', 'f', 'die Beschwerden', 'complaint'],
    ['Croissant', 'n', 'die Croissants', 'croissant'], ['Kuss', 'm', 'die Küsse', 'kiss'], ['Hals', 'm', 'die Hälse', 'neck'], ['Hand', 'f', 'die Hände', 'hand'],
    ['Stimme', 'f', 'die Stimmen', 'voice'], ['Lippe', 'f', 'die Lippen', 'lip'], ['Kette', 'f', 'die Ketten', 'chain, necklace'], ['Treppe', 'f', 'die Treppen', 'staircase'],
    ['Keller', 'm', 'die Keller', 'basement'], ['Foto', 'n', 'die Fotos', 'photo'], ['Einladung', 'f', 'die Einladungen', 'invitation'], ['Umschlag', 'm', 'die Umschläge', 'envelope'],
    ['Tisch', 'm', 'die Tische', 'table'], ['Stuhl', 'm', 'die Stühle', 'chair'], ['Löffel', 'm', 'die Löffel', 'spoon'], ['Tee', 'm', 'die Tees', 'tea'],
    ['Herz', 'n', 'die Herzen', 'heart'], ['Name', 'm', 'die Namen', 'name'], ['Freund', 'm', 'die Freunde', 'friend, boyfriend'], ['Freundin', 'f', 'die Freundinnen', 'friend, girlfriend'],
    ['Wagen', 'm', 'die Wagen', 'car'], ['Mund', 'm', 'die Münder', 'mouth'], ['Morgen', 'm', 'die Morgen', 'morning'], ['Pullover', 'm', 'die Pullover', 'sweater']
  ];
  G.NOUNS = NOUNS.map((n) => ({ noun: n[0], g: n[1], plural: n[2], en: n[3], art: { m: 'der', f: 'die', n: 'das' }[n[1]] }));
  const NOUN_BY = {}; G.NOUNS.forEach((n) => { NOUN_BY[n.noun.toLowerCase()] = n; });
  G.noun = (w) => NOUN_BY[String(w || '').toLowerCase()] || null;

  // Verbs that take an accusative object (stems as they appear in casual messages)
  const ACC_VERBS = ['bring', 'bringe', 'bringst', 'bringt', 'hab', 'habe', 'hast', 'hat', 'brauche', 'brauchst', 'braucht', 'such', 'suche', 'suchst', 'nimm', 'nehme', 'nimmst', 'finde', 'findest', 'kaufe', 'kaufst', 'möchte', 'möchtest', 'will', 'willst', 'sehe', 'siehst', 'trink', 'trinke', 'trinkst', 'mag', 'magst', 'schick', 'schicke', 'schickst', 'hol', 'hole', 'holst', 'gib', 'gebe', 'kenne', 'kennst', 'liebe', 'vermisse', 'öffne', 'mach', 'mache'];
  const ACC_PREPS = ['für', 'durch', 'gegen', 'ohne', 'um'];
  const DAT_PREPS = ['mit', 'aus', 'bei', 'nach', 'seit', 'von', 'zu', 'zum', 'zur', 'gegenüber'];
  const ACC_MASC = { der: 'den', ein: 'einen', kein: 'keinen', mein: 'meinen', dein: 'deinen', sein: 'seinen', ihr: 'ihren', unser: 'unseren' };
  const NOM_FOR = { m: 'der', f: 'die', n: 'das' };

  function matchCase(src, word) { return src[0] === src[0].toUpperCase() ? word[0].toUpperCase() + word.slice(1) : word; }

  /**
   * Analyse one German utterance. Returns null when nothing is worth mentioning.
   * { original, natural, changes:[{from,to,why,kind}], conveyed }
   * kind: grammar | register | regional | spelling
   */
  G.analyse = function (text, ctx) {
    ctx = ctx || {};
    const original = String(text || '').trim();
    if (!original || !U.isGerman(original)) return null;
    const changes = [];
    const tokens = original.split(/(\s+|[.,!?;:…"“”„]+)/);
    const lower = tokens.map((t) => t.toLowerCase());
    let accusativeZone = false, prep = null;
    for (let i = 0; i < tokens.length; i++) {
      const t = lower[i];
      if (!t.trim() || /^[.,!?;:…"“”„]+$/.test(t)) { if (/[.!?;]/.test(t)) { accusativeZone = false; prep = null; } continue; }
      if (ACC_VERBS.indexOf(t) >= 0) { accusativeZone = true; prep = null; continue; }
      if (ACC_PREPS.indexOf(t) >= 0) { prep = 'acc'; continue; }
      if (DAT_PREPS.indexOf(t) >= 0) { prep = 'dat'; continue; }
      // article + noun ?
      const nextIdx = nextWord(tokens, i);
      if (nextIdx < 0) continue;
      const n = G.noun(tokens[nextIdx]);
      if (!n) continue;
      const art = t;
      // wrong gender in nominative/definite (e.g. "die Mantel")
      const defArts = ['der', 'die', 'das', 'den', 'dem'];
      if (defArts.indexOf(art) < 0 && !(art in ACC_MASC) && ['eine', 'einen', 'keine', 'keinen', 'meine', 'meinen', 'deine', 'deinen'].indexOf(art) < 0) continue;
      let want = null, why = '';
      const objectCase = prep === 'acc' || (prep !== 'dat' && accusativeZone);
      if (prep === 'dat') { continue; } // dative is out of scope for silent notes
      if (objectCase) {
        if (n.g === 'm') {
          const base = { der: 'der', den: 'der', ein: 'ein', einen: 'ein', kein: 'kein', keinen: 'kein', mein: 'mein', meinen: 'mein', dein: 'dein', deinen: 'dein', die: 'der', das: 'der', eine: 'ein', meine: 'mein', deine: 'dein', keine: 'kein' }[art];
          want = base ? ACC_MASC[base] : null;
          if (want && want !== art) why = (n.noun) + ' is masculine and it is the direct object here, so ' + art + ' becomes ' + want + '.';
        } else {
          const nf = { f: { der: 'die', den: 'die', das: 'die', einen: 'eine', meinen: 'meine', deinen: 'deine', keinen: 'keine' }, n: { der: 'das', den: 'das', die: 'das', einen: 'ein', eine: 'ein', meinen: 'mein', meine: 'mein', deinen: 'dein', deine: 'dein', keinen: 'kein', keine: 'kein' } }[n.g];
          want = nf[art] || null;
          if (want) why = n.noun + ' is ' + (n.g === 'f' ? 'feminine' : 'neuter') + ' (' + n.art + ' ' + n.noun + '), so the article is ' + want + '. Only masculine nouns change in the accusative.';
        }
        if (want && n.g === 'm' && !why) want = null;
      } else if (defArts.indexOf(art) >= 0 && (art === 'der' || art === 'die' || art === 'das')) {
        want = NOM_FOR[n.g];
        if (want !== art) why = 'It is ' + n.art + ' ' + n.noun + ' (' + { m: 'masculine', f: 'feminine', n: 'neuter' }[n.g] + '). Plural: ' + n.plural + '.';
        else want = null;
      }
      if (want && want !== art) {
        changes.push({ from: tokens[i] + ' ' + tokens[nextIdx], to: matchCase(tokens[i], want) + ' ' + n.noun, why: why, kind: 'grammar' });
        tokens[i] = matchCase(tokens[i], want);
      }
      // capitalised noun
      if (tokens[nextIdx] !== n.noun && tokens[nextIdx].toLowerCase() === n.noun.toLowerCase()) {
        changes.push({ from: tokens[nextIdx], to: n.noun, why: 'German capitalises every noun.', kind: 'spelling' }); tokens[nextIdx] = n.noun;
      }
      accusativeZone = false; prep = null;
    }
    let natural = tokens.join('');
    // false friends & idioms
    const IDIOMS = [
      [/\bich bin (so )?kalt\b/i, (m) => 'mir ist ' + (m[1] || '') + 'kalt', '“Ich bin kalt” describes your personality (cold). For feeling cold, say “Mir ist kalt.”', 'grammar'],
      [/\bich bin (so )?heiß(?![\p{L}])/iu, (m) => 'mir ist ' + (m[1] || '') + 'heiß', '“Ich bin heiß” means “I’m hot” as in sexy, or “I’m keen”. For temperature: “Mir ist heiß.” Keep the original if that was the point.', 'register'],
      [/\bich bekomme (müde|hungrig|wütend|nervös)\b/i, (m) => 'ich werde ' + m[1], '“bekommen” means to receive, not to become. Use “werden”.', 'grammar'],
      [/\bich vermisse für dich\b/i, () => 'ich vermisse dich', '“vermissen” takes a direct object: “Ich vermisse dich.”', 'grammar'],
      [/\bich bin fertig mit dir\b/i, (m) => m[0], '“Ich bin fertig mit dir” means “I’m done with you” (breaking up), not “I’m ready for you” (“Ich bin bereit für dich”).', 'register'],
      [/\bwie geht es dir\?? ?ich bin gut\b/i, () => 'wie geht es dir? Mir geht es gut', 'Answer with “Mir geht’s gut”. “Ich bin gut” sounds like “I’m good at it”.', 'grammar'],
      [/\bschick['’]s\b/i, (m) => m[0], '“Schick’s” is fine colloquial German. In writing many people write “Schicks” or “Schick es”. No change needed.', 'regional']
    ];
    IDIOMS.forEach(([re, fix, why, kind]) => {
      const m = natural.match(re); if (!m) return;
      const to = fix(m);
      if (to === m[0]) { if (ctx.explainRegister) changes.push({ from: m[0], to: m[0], why: why, kind: kind }); return; }
      const rep = matchCase(m[0], to);
      changes.push({ from: m[0], to: rep, why: why, kind: kind }); natural = natural.replace(re, rep);
    });
    // register: Sie/du consistency when the relationship is formal
    if (ctx.formal && /\b(du|dich|dir|dein|deine)\b/i.test(natural) && !ctx.duOffered) {
      changes.push({ from: 'du', to: 'Sie', why: 'You haven’t been offered “du” yet. With a stranger, “Sie” is the polite default. This is register, not grammar: “du” is correct German, just forward.', kind: 'register' });
    }
    const real = changes.filter((c) => c.from !== c.to);
    if (!changes.length) return null;
    return { original: original, natural: real.length ? natural : original, changes: changes, grammarOk: !changes.some((c) => c.kind === 'grammar' && c.from !== c.to) };
  };
  function nextWord(tokens, i) { for (let j = i + 1; j < tokens.length; j++) { if (!tokens[j].trim()) continue; if (/^[.,!?;:…"“”„]+$/.test(tokens[j])) return -1; return j; } return -1; }

  /** Nouns (with article) that appear in a text: used to feed the Lab with recent language. */
  G.nounsIn = function (text) { const out = []; U.words(text).forEach((w) => { const n = Object.values(NOUN_BY).find((x) => U.norm(x.noun) === w); if (n && out.indexOf(n) < 0) out.push(n); }); return out; };

  /* ---------- phrases & spaced review ---------- */
  G.INTERVALS = [10 * 60000, 1 * U.DAY, 3 * U.DAY, 7 * U.DAY, 14 * U.DAY, 30 * U.DAY];
  G.addPhrase = function (lab, p) {
    const de = String(p.de || '').trim(); if (!de) return null;
    const ex = lab.phrases.find((x) => U.norm(x.de) === U.norm(de)); if (ex) return ex;
    const item = { id: U.uid('ph'), de: de, en: String(p.en || '').trim(), note: p.note || '', source: p.source || 'manual', added: U.now(), stage: 0, due: U.now() + G.INTERVALS[0], reviews: [], lapses: 0, independentUses: 0, copiedUses: 0, missed: !!p.missed };
    lab.phrases.unshift(item); return item;
  };
  /** Grade a review. quality: 0 forgot, 1 hard, 2 good, 3 easy. Adapts the interval to recall. */
  G.review = function (item, quality, now) {
    now = now || U.now();
    item.reviews.push({ at: now, q: quality });
    if (quality === 0) { item.lapses++; item.stage = Math.max(0, item.stage - 2); item.due = now + G.INTERVALS[0]; return item; }
    let step = quality === 3 ? 2 : 1;
    if (quality === 1) step = 0;
    item.stage = U.clamp(item.stage + step, 0, G.INTERVALS.length - 1);
    let iv = G.INTERVALS[item.stage];
    if (quality === 1) iv = Math.max(G.INTERVALS[0], iv * 0.5);
    item.due = now + iv; return item;
  };
  G.due = (lab, now) => lab.phrases.filter((p) => p.due <= (now || U.now())).sort((a, b) => a.due - b.due);
  /** Detect independent use of saved phrases in a new message. hinted = text that was on screen as a hint. */
  G.trackUse = function (lab, text, hinted) {
    const n = U.norm(text); const hits = [];
    lab.phrases.forEach((p) => {
      const core = U.norm(p.core || p.de); if (core.length < 4 || n.indexOf(core) < 0) return;
      const wasHinted = hinted && U.norm(hinted).indexOf(core) >= 0;
      if (wasHinted) p.copiedUses++; else p.independentUses++;
      hits.push({ phrase: p, independent: !wasHinted });
    });
    return hits;
  };
  G.canSay = (lab) => lab.phrases.filter((p) => p.independentUses > 0 || p.stage >= 3);

  /* ---------- skill estimates from actual attempts ---------- */
  G.SKILLS = ['reading', 'writing', 'listening', 'speaking'];
  G.attempt = function (lab, skill, ok, meta) { const a = lab.attempts[skill]; a.push({ at: U.now(), ok: !!ok, m: meta || '' }); if (a.length > 400) a.splice(0, a.length - 400); };
  const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  G.LEVELS = LEVELS;
  G.estimate = function (lab, skill, setLevel) {
    const a = lab.attempts[skill].slice(-40); const n = a.length;
    if (n < 5) return { n: n, label: 'Not enough attempts yet', acc: null };
    const acc = a.filter((x) => x.ok).length / n;
    let idx = LEVELS.indexOf(setLevel || 'A2'); if (idx < 0) idx = 1;
    if (acc >= 0.9 && n >= 15) idx = Math.min(5, idx + 1); else if (acc < 0.5) idx = Math.max(0, idx - 1);
    return { n: n, acc: acc, label: 'around ' + LEVELS[idx] + ' (' + Math.round(acc * 100) + '% of ' + n + ' recent attempts)' };
  };
})(typeof window !== 'undefined' ? window : globalThis);
/* rule-level tracking: correct accusative masculine use (e.g. "Bring den Schlüssel mit") */
(function (g) {
  'use strict';
  const MC = g.MC, G = MC.G, U = MC.U;
  G.RULES = { 'acc-masc': 'Masculine direct objects take den / einen / keinen / meinen' };
  G.ruleHits = function (text) {
    const hits = []; const re = /\b(den|einen|keinen|meinen|deinen|seinen|ihren)\s+([A-ZÄÖÜa-zäöüß]+)/g; let m;
    while ((m = re.exec(text))) { const n = G.noun(m[2]); if (n && n.g === 'm') hits.push({ rule: 'acc-masc', chunk: m[1] + ' ' + n.noun }); }
    return hits;
  };
  /** Count independent use of rules the player has been taught. hinted: text shown on screen as a hint/chip. */
  G.trackRules = function (lab, text, hinted) {
    lab.rules = lab.rules || {};
    const out = [];
    G.ruleHits(text).forEach((h) => {
      const r = lab.rules[h.rule]; if (!r) return;           // only rules she was actually shown
      const copied = hinted && U.norm(hinted).indexOf(U.norm(h.chunk)) >= 0;
      if (copied) r.copied++; else if (r.taughtWith.indexOf(U.norm(h.chunk)) < 0) { r.independent++; r.examples.push(h.chunk); } else r.repeats++;
      out.push({ rule: h.rule, chunk: h.chunk, independent: !copied && r.taughtWith.indexOf(U.norm(h.chunk)) < 0 });
    });
    return out;
  };
  G.teachRule = function (lab, rule, chunk) {
    lab.rules = lab.rules || {};
    const r = lab.rules[rule] = lab.rules[rule] || { taughtAt: U.now(), taughtWith: [], independent: 0, copied: 0, repeats: 0, examples: [] };
    if (chunk && r.taughtWith.indexOf(U.norm(chunk)) < 0) r.taughtWith.push(U.norm(chunk));
    return r;
  };
  G.ruleOf = (change) => (/direct object/.test(change.why) && /masculine/.test(change.why) ? 'acc-masc' : null);
})(typeof window !== 'undefined' ? window : globalThis);
