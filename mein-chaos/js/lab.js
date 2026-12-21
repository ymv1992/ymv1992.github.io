/* Mein Chaos — German Lab: exercise generators. Each station starts a real exercise using recent language when it exists. */
(function (g) {
  'use strict';
  const MC = g.MC; const U = MC.U; const G = MC.G;
  const L = MC.LAB = {};
  L.STATIONS = [
    { id: 'morgue', name: 'Article Morgue', blurb: 'der, die or das, plus the plural. Nouns from your recent scenes first.' },
    { id: 'surgery', name: 'Sentence Surgery', blurb: 'Put the sentence back together. Drag, or use the keyboard.' },
    { id: 'pron', name: 'Pronunciation Chamber', blurb: 'Hear it, then say it. Shows the browser’s transcript. No fake scores.' },
    { id: 'double', name: 'Double Meaning Detector', blurb: 'Phrases that mean something very different from what you think.' },
    { id: 'profanity', name: 'Profanity Department', blurb: 'How strong is it, and where can you say it?' },
    { id: 'tone', name: 'Tone Lab', blurb: 'Sie or du, polite or blunt: pick the line that fits the person.' },
    { id: 'listen', name: 'Listening Booth', blurb: 'Dictation with separate speech speed and background noise.' },
    { id: 'crypt', name: 'Memory Crypt', blurb: 'Your saved phrases, due for review. Add your own.' }
  ];
  L.DOUBLE = [
    { de: 'Ich bin heiß.', q: 'You walk out of a sauna and say this. What do people hear?', opts: ['I am hot (sexy / keen).', 'I feel hot (temperature).'], a: 0, why: 'For temperature say “Mir ist heiß.”' },
    { de: 'Ich bin voll.', q: 'After dinner you say this. What does it usually mean?', opts: ['I’m drunk.', 'I’m full.'], a: 0, why: 'Full from food: “Ich bin satt.”' },
    { de: 'Das Gift', q: 'Your friend says “Das ist Gift für mich.”', opts: ['It’s poison for me.', 'It’s a gift for me.'], a: 0, why: 'A present is “das Geschenk”.' },
    { de: 'Ich bekomme ein Steak.', q: 'In a restaurant this means…', opts: ['I’ll have a steak.', 'I’m becoming a steak.'], a: 0, why: '“bekommen” = to get/receive. To become = “werden”.' },
    { de: 'Er ist geil.', q: 'Your teenage cousin says this about a song.', opts: ['It’s awesome (slang).', 'Only “aroused”.'], a: 0, why: 'Colloquially “geil” = awesome, but it also means horny. Not for Ingrid.' },
    { de: 'Ich bin fertig.', q: 'After a long night, Lena says this.', opts: ['I’m exhausted / done in.', 'I’m ready to go out.'], a: 0, why: 'Also “finished”. Ready = “bereit” or “fertig zum Gehen”.' },
    { de: 'Bekommst du einen Kater?', q: 'The morning after, Axel asks this.', opts: ['Are you getting a hangover?', 'Are you getting a cat?'], a: 0, why: '“der Kater” = tomcat and hangover.' },
    { de: 'Er hat einen Vogel.', q: 'Vanessa says this about her brother.', opts: ['He’s a bit crazy.', 'He has a bird.'], a: 0, why: 'Also the gesture of tapping your forehead.' },
    { de: 'Ich will dich vernaschen.', q: 'A late text says this.', opts: ['I want to devour you (playfully, sexy).', 'I want to snack with you.'], a: 0, why: '“naschen” = to snack on sweets. “vernaschen” is flirtatious.' },
    { de: 'Na, du?', q: 'Lena greets you with this.', opts: ['Hey you (casual, friendly).', 'Well, you again (annoyed).'], a: 0, why: 'Tone decides, but usually affectionate.' }
  ];
  L.PROFANITY = [
    { de: 'Mist!', lvl: 1, en: 'Darn!', ok: 'Anywhere, even with Ingrid.' },
    { de: 'Mensch!', lvl: 1, en: 'Man! / Jeez!', ok: 'Anywhere.' },
    { de: 'Verdammt!', lvl: 2, en: 'Damn!', ok: 'Friends, work at a push.' },
    { de: 'So ein Quatsch!', lvl: 1, en: 'What nonsense!', ok: 'Anywhere.' },
    { de: 'Scheiße!', lvl: 3, en: 'Shit!', ok: 'Friends, never at Sunday dinner.' },
    { de: 'Halt die Klappe!', lvl: 3, en: 'Shut up!', ok: 'Siblings and close friends only.' },
    { de: 'Leck mich!', lvl: 4, en: 'Screw you!', ok: 'Only if you mean it. Vanessa says it to Axel weekly.' },
    { de: 'Arschloch', lvl: 5, en: 'Asshole', ok: 'Insult. Can end a friendship or start a fight.' },
    { de: 'Verpiss dich!', lvl: 5, en: 'Piss off!', ok: 'Hostile. Use to end a conversation for good.' },
    { de: 'Spinnst du?', lvl: 2, en: 'Are you crazy?', ok: 'Friends, playful or annoyed.' }
  ];
  L.TONE = [
    { who: 'Ingrid, at your first breakfast', opts: ['Kannst du mir die Butter geben?', 'Könnten Sie mir bitte die Butter reichen?', 'Butter, bitte.'], a: 1, why: 'A stranger and an elder: Sie plus Konjunktiv. “Butter, bitte” is fine at a bakery counter, curt at her table.' },
    { who: 'Lena, in the club bathroom', opts: ['Hast du zufällig ein Pflaster?', 'Haben Sie zufällig ein Pflaster?', 'Ich verlange ein Pflaster.'], a: 0, why: 'Same age, nightlife: du is natural. Sie would sound cold.' },
    { who: 'The rental agency hotline', opts: ['Hey, die Wohnung ist kaputt.', 'Guten Tag, ich möchte eine Beschwerde machen.', 'Ihr seid Betrüger.'], a: 1, why: 'Polite and clear gets a refund faster.' },
    { who: 'Axel, before he offered du', opts: ['Danke, Axel. Du bist süß.', 'Vielen Dank, Herr König.', 'Danke, Alter.'], a: 1, why: 'Until du is offered, Sie and the surname. “Alter” is for mates.' },
    { who: 'Axel, years later, at 00:17', opts: ['Vielen Dank, Herr König.', 'Danke, Schatz.', 'Sehr geehrter Herr König,'], a: 1, why: 'Established lovers: du, nicknames welcome.' },
    { who: 'A waiter in Vienna', opts: ['Zahlen, bitte!', 'Gib mir die Rechnung.', 'Ich will zahlen, jetzt.'], a: 0, why: '“Zahlen, bitte!” is standard and polite in a café.' }
  ];
  L.LISTEN = ['Ich hab dein Kleid gefunden.', 'Bring den Mantel mit.', 'Der Code funktioniert nicht.', 'Frühstück um neun, bei mir.', 'Vier Euro fünfzig, bitte.', 'Das bleibt unter uns.', 'Wenn Sie noch einmal klingeln, lernt meine Mutter Sie kennen.', 'Die nächste Fähre geht am Dienstag.', 'Hast du zufällig Sekundenkleber dabei?', 'Ich ruf dich gleich an.'];

  /** Recent German from the player's world: After Dark, current game scene, current book, saved phrases. */
  L.recentGerman = function (state) {
    const out = [];
    const t = state.afterdark.threads[0]; if (t) t.messages.slice(-12).forEach((m) => { if (m.de) out.push(m.de); if (m.from === 'yira' && m.text && U.isGerman(m.text)) out.push(m.text); });
    state.lab.phrases.slice(0, 20).forEach((p) => out.push(p.de));
    const slot = MC.GM && MC.GM.active(state);
    if (slot) MC.GM.scene(slot).forEach((p) => { const re = /\{([^|{}]+)\|/g; let m; while ((m = re.exec(p))) out.push(m[1]); });
    return out.filter((x, i) => x && out.indexOf(x) === i);
  };
  L.morgueItems = function (state, n, rnd) {
    const recent = []; L.recentGerman(state).forEach((s) => G.nounsIn(s).forEach((x) => { if (recent.indexOf(x) < 0) recent.push(x); }));
    const rest = U.shuffle(G.NOUNS.filter((x) => recent.indexOf(x) < 0), rnd);
    return recent.concat(rest).slice(0, n || 8).map((x) => ({ noun: x.noun, art: x.art, plural: x.plural, en: x.en, recent: recent.indexOf(x) >= 0 }));
  };
  L.surgeryItem = function (state, rnd) {
    const cands = L.recentGerman(state).filter((s) => { const w = s.split(/\s+/).length; return w >= 3 && w <= 9; });
    const src = cands.length ? U.pick(cands.slice(0, 8), rnd) : U.pick(L.LISTEN, rnd);
    const words = src.replace(/[„“”"]/g, '').split(/\s+/);
    let shuffled = U.shuffle(words, rnd); let guard = 0; while (shuffled.join(' ') === words.join(' ') && guard++ < 6) shuffled = U.shuffle(words, rnd);
    return { answer: words, tokens: shuffled, src: src, recent: cands.length > 0 };
  };
  L.checkSurgery = (item, order) => order.join(' ') === item.answer.join(' ');
  /** Compare a transcript with a target: word-level overlap only, honestly labelled. */
  L.wordMatch = function (target, heard) {
    const t = U.words(target), h = U.words(heard); let hit = 0; const marks = t.map((w) => { const ok = h.indexOf(w) >= 0; if (ok) hit++; return { w: w, ok: ok }; });
    return { marks: marks, ratio: t.length ? hit / t.length : 0 };
  };
  L.dictationScore = (target, typed) => L.wordMatch(target, typed);
})(typeof window !== 'undefined' ? window : globalThis);
