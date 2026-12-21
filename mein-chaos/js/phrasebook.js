/* Mein Chaos — offline English → German phrasebook for texting Axel (du, casual, natural).
   Not a machine translator: it matches whole sentences you are likely to write and says so when it can't.
   Each line: English variants separated by " / " | German | optional note. */
(function (g) {
  'use strict';
  const MC = g.MC; const PB = MC.PB = {};
  const RAW = `
hi / hey / hello / hi there|Hey.
good morning / morning|Guten Morgen.
good night / night night / sleep well|Gute Nacht. Schlaf gut.
sweet dreams|Träum was Schönes.
how are you / how are you doing / you okay|Wie geht’s dir?
i am fine / i am good / i am okay|Mir geht’s gut.
i am tired / i am so tired|Ich bin müde.|müde = tired
i am exhausted|Ich bin total fertig.|fertig also means finished
i can not sleep / i cant sleep|Ich kann nicht schlafen.
are you awake / you up / are you up|Bist du noch wach?
what are you doing / what are you up to / wyd|Was machst du gerade?
where are you|Wo bist du?
when are you coming / when will you be here|Wann kommst du?
i miss you|Ich vermisse dich.
i missed you|Ich hab dich vermisst.
i love you|Ich liebe dich.
i love you too|Ich liebe dich auch.
i want you|Ich will dich.
i need you|Ich brauche dich.
i want to see you / i want to see you tonight|Ich will dich sehen.
come over / come here / come to me|Komm rüber.
come over tonight|Komm heute Abend vorbei.
stay / stay with me|Bleib bei mir.
stay the night|Bleib über Nacht.
stay for breakfast|Bleib zum Frühstück.
bring the dress / bring my dress / bring it|Bring das Kleid mit.
bring the dress and stay for breakfast / bring the dress stay for breakfast|Bring das Kleid mit. Bleib zum Frühstück.
send it by post / mail it / just mail it / post it|Schick’s mit der Post.
you need the excuse / you are the one who needs an excuse|Du brauchst doch die Ausrede.
convince me|Überzeug mich.
voice message first / send me a voice message / send a voice note|Schick mir erst eine Sprachnachricht.
prove it|Beweis es.
make me|Dann zwing mich doch.|playful dare
you wish|Das hättest du gern.
in your dreams|Träum weiter.
nice try|Netter Versuch.
you are so arrogant / you are arrogant|Du bist so arrogant.
you are impossible|Du bist unmöglich.
you are unbelievable|Du bist unglaublich.
you are cute / you are sweet|Du bist süß.
you are hot / you are sexy|Du bist heiß.|heiß is fine for people; „mir ist heiß“ = I feel hot
you look good / you look amazing|Du siehst gut aus.
i am cold|Mir ist kalt.|not „ich bin kalt“
i am hot / i feel hot|Mir ist heiß.|„ich bin heiß“ means something else
i am hungry|Ich hab Hunger.
i am bored|Mir ist langweilig.
i am jealous|Ich bin eifersüchtig.
i am angry / i am mad at you|Ich bin sauer auf dich.
i am sorry / sorry|Tut mir leid.
i am not sorry|Es tut mir nicht leid.
it is okay / it is fine / no worries / no problem|Kein Problem.
thank you / thanks|Danke.
thank you so much / thanks a lot|Danke dir.
you are welcome|Gern geschehen.
yes / yeah / yep|Ja.
no / nope|Nein.
maybe / perhaps|Vielleicht.
of course / obviously|Natürlich.
okay / ok / alright / fine|Okay.
really|Wirklich?
seriously|Im Ernst?
why|Warum?
why not|Warum nicht?
what|Was?
what do you mean|Wie meinst du das?
i do not understand / i dont get it|Das versteh ich nicht.
say that again / say it again|Sag das noch mal.
slower please / slowly please / say it slowly|Langsamer, bitte.
what does that mean|Was heißt das?
how do you say that in german|Wie sagt man das auf Deutsch?
correct me|Korrigier mich.
i am learning german|Ich lerne Deutsch.
my german is bad|Mein Deutsch ist schlecht.
call me|Ruf mich an.
call me later|Ruf mich später an.
i will call you / i will call you later|Ich ruf dich später an.
text me / write me|Schreib mir.
answer me / reply|Antworte mir.
why are you not answering / why aren't you answering|Warum antwortest du nicht?
i am on my way / on my way|Ich bin unterwegs.
i am almost there / almost there|Ich bin gleich da.
i am here / i am outside|Ich bin da.
i am at home / i am home|Ich bin zu Hause.
i am at work|Ich bin bei der Arbeit.
wait for me|Warte auf mich.
i am waiting|Ich warte.
hurry up|Beeil dich.
take your time|Lass dir Zeit.
see you soon|Bis bald.
see you tomorrow|Bis morgen.
see you later|Bis später.
tonight|Heute Abend.
not tonight|Heute nicht.
tomorrow|Morgen.
i have to go / i need to go / gotta go|Ich muss los.
i have to work tomorrow / i work early|Ich muss morgen früh arbeiten.
i am going to bed|Ich geh ins Bett.
come to bed|Komm ins Bett.
kiss me|Küss mich.
hold me|Halt mich fest.
i want to kiss you|Ich will dich küssen.
i like you|Ich mag dich.
i like that|Das gefällt mir.
i do not like that|Das gefällt mir nicht.
that is funny / that is hilarious|Das ist lustig.
that is not funny|Das ist nicht lustig.
that is sweet|Das ist süß.
that is romantic|Das ist romantisch.
you are making me blush / stop you are making me blush|Du bringst mich zum Rotwerden.
you make me happy|Du machst mich glücklich.
i trust you|Ich vertraue dir.
do you trust me|Vertraust du mir?
are you jealous|Bist du eifersüchtig?
are you serious|Meinst du das ernst?
i was joking / just kidding / i am joking|Ich mach nur Spaß.
i knew it|Ich wusste es.
told you|Hab ich doch gesagt.
you are right|Du hast recht.
i am right|Ich hab recht.
you are wrong|Du liegst falsch.
whatever|Egal.
i do not care|Ist mir egal.
shut up|Halt die Klappe.|rude but common between partners
leave me alone|Lass mich in Ruhe.
slow down / let us slow down|Lass uns langsam machen.|a pause: he will honour it
can we slow down|Können wir langsamer machen?|a pause: he will honour it
i need a minute / give me a minute|Ich brauch kurz einen Moment.
not now|Nicht jetzt.
stop|Hör auf.
let us talk about something else / change the subject|Lass uns über was anderes reden.
tell me a story|Erzähl mir eine Geschichte.
tell me about your day|Erzähl mir von deinem Tag.
how was your day|Wie war dein Tag?
my day was long / long day|Mein Tag war lang.
my day was good|Mein Tag war gut.
i had a bad day|Ich hatte einen schlechten Tag.
what should we do|Was sollen wir machen?
let us go out|Lass uns ausgehen.
let us stay in|Lass uns zu Hause bleiben.
let us watch a movie|Lass uns einen Film schauen.
are you hungry|Hast du Hunger?
do you want coffee / coffee|Willst du einen Kaffee?
i will make breakfast|Ich mach Frühstück.
you can make breakfast|Du kannst Frühstück machen.
where did you find it / where did you find my dress|Wo hast du es gefunden?
i forgot my dress|Ich hab mein Kleid vergessen.
i did that on purpose / that was on purpose|Das war Absicht.
i did not forget it on purpose|Das war keine Absicht.
keep it|Behalt es.
it looks better on me|An mir sieht es besser aus.
do not get any ideas|Mach dir keine Hoffnungen.
we will see|Mal sehen.
i am thinking about you|Ich denk an dich.
i can not stop thinking about you|Ich muss die ganze Zeit an dich denken.
what are you wearing|Was hast du an?
guess|Rate mal.
surprise me|Überrasch mich.
show me|Zeig’s mir.
i dare you|Trau dich.
you would not dare|Das traust du dich nicht.
happy birthday|Alles Gute zum Geburtstag.
good luck|Viel Glück.
be careful|Pass auf dich auf.
are you okay|Alles okay bei dir?
i am okay now|Jetzt geht’s mir besser.
i am drunk|Ich bin betrunken.
i lost my keys / i lost my key|Ich hab meinen Schlüssel verloren.
can you pick me up|Kannst du mich abholen?
`;
  const EXP = [[/\bi'm\b|\bim\b/g, 'i am'], [/\byou're\b|\byoure\b|\bur\b/g, 'you are'], [/\bdon't\b|\bdont\b/g, 'do not'], [/\bdoesn't\b/g, 'does not'], [/\bcan't\b|\bcannot\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/\bwouldn't\b/g, 'would not'], [/\blet's\b|\blets\b/g, 'let us'], [/\bit's\b|\bits\b/g, 'it is'], [/\bthat's\b|\bthats\b/g, 'that is'], [/\bi'll\b/g, 'i will'], [/\bi've\b/g, 'i have'], [/\bi'd\b/g, 'i would'], [/\bwhat's\b/g, 'what is'], [/\bisn't\b/g, 'is not'], [/\baren't\b/g, 'are not'], [/\bdidn't\b/g, 'did not'], [/\bu\b/g, 'you'], [/\bgonna\b/g, 'going to'], [/\bwanna\b/g, 'want to'], [/\bpls\b|\bplz\b/g, 'please']];
  const FILLER = new Set(['so', 'just', 'really', 'very', 'please', 'babe', 'baby', 'honey', 'darling', 'axel', 'oh', 'well', 'um', 'lol', 'haha', 'too', 'now', 'then', 'and', 'but', 'much', 'hey', 'hi', 'sooo', 'still', 'right', 'anyway']);
  const norm = (s) => { let t = String(s || '').toLowerCase().replace(/[’`]/g, "'"); EXP.forEach(([re, to]) => { t = t.replace(re, to); }); return t.replace(/[^a-z' ]+/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim(); };
  const toks = (s) => norm(s).split(' ').filter(Boolean);
  const core = (arr) => arr.filter((w) => !FILLER.has(w));
  PB.ENTRIES = RAW.trim().split('\n').map((l) => { const [en, de, note] = l.split('|'); return { en: en.split(' / ').map((x) => x.trim()), de: de, note: note || '' }; });
  PB.ENTRIES.forEach((e) => { e.keys = e.en.map((v) => { const c = core(toks(v)); return c.length ? c : toks(v); }); });

  function sim(a, b) {
    if (!a.length || !b.length) return 0;
    const A = new Set(a), B = new Set(b); let hit = 0; A.forEach((w) => { if (B.has(w)) hit++; });
    const s = (2 * hit) / (A.size + B.size);
    return a.join(' ') === b.join(' ') ? 1 : s * (a[0] === b[0] ? 1 : 0.92);
  }
  /** Best phrasebook entry for one English sentence. */
  PB.match = function (sentence) {
    let t = core(toks(sentence)); if (!t.length) t = toks(sentence); if (!t.length) return null;
    let best = null, score = 0;
    PB.ENTRIES.forEach((e) => e.keys.forEach((k, i) => { const s = sim(t, k); if (s > score) { score = s; best = { entry: e, variant: e.en[i] }; } }));
    if (!best || score < 0.6) return null;
    return { de: best.entry.de, en: best.variant, note: best.entry.note, score: score, exact: score >= 0.86 };
  };

  // English → German words, read from the pocket dictionary, for sentences the phrasebook doesn't cover.
  let REV = null;
  function buildRev() {
    REV = {};
    const add = (en, de) => { en = en.trim().toLowerCase(); if (!en || en.split(' ').length > 2) return; (REV[en] = REV[en] || []).indexOf(de) < 0 && REV[en].push(de); };
    Object.keys(MC.GL.D).forEach((w) => {
      const v = MC.GL.D[w]; if (/^[A-Z]/.test(v) && /\(name|surname/.test(v)) return;
      const noun = v.match(/^(der|die|das) (\S+) — ([^;(]+)/);
      if (noun) { noun[3].split(',').forEach((m) => add(m.replace(/^(a|an|the) /, ''), noun[1] + ' ' + noun[2])); return; }
      const verb = v.match(/^to ([a-z ]+?)(?:[;,(]|$)/); if (verb) { add(verb[1], w); return; }
      const plain = v.replace(/\([^)]*\)/g, '').split(/[;:—]/)[0];
      if (/^[a-z][a-z ,’']*$/i.test(plain.trim())) plain.split(',').forEach((m) => add(m, w));
    });
  }
  const STOP = new Set(['i', 'you', 'me', 'my', 'your', 'a', 'an', 'the', 'is', 'am', 'are', 'to', 'it', 'and', 'of', 'in', 'on', 'do', 'not', 'that', 'this', 'for', 'with', 'be', 'so', 'just', 'we', 'us', 'he', 'she', 'was', 'have', 'will', 'can', 'at']);
  PB.words = function (sentence) {
    if (!REV) buildRev();
    const out = []; const seen = new Set();
    toks(sentence).forEach((w) => {
      if (STOP.has(w) || seen.has(w)) return; seen.add(w);
      const cand = REV[w] || REV[w.replace(/s$/, '')] || REV[w.replace(/ed$/, '')] || REV[w.replace(/ing$/, '')] || null;
      out.push({ en: w, de: cand ? cand.slice(0, 2) : [] });
    });
    return out;
  };
  /** Translate a short English message sentence by sentence. full is set only when every sentence matched. */
  PB.translate = function (text) {
    const sentences = String(text || '').split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
    const parts = sentences.map((s) => { const m = PB.match(s); return { src: s, match: m, words: m && m.exact ? [] : PB.words(s) }; });
    const allExact = parts.length && parts.every((p) => p.match && p.match.exact);
    const allMatched = parts.length && parts.every((p) => p.match);
    return { parts: parts, full: allMatched ? parts.map((p) => p.match.de).join(' ') : null, exact: !!allExact };
  };
  /** Does a draft look like English (so offer a translation)? */
  PB.looksEnglish = (s) => { const w = toks(s); if (!w.length || /[äöüß]/i.test(s)) return false; const gs = MC.U.germanShare(s); return gs < 0.4 || (gs < 0.55 && !!PB.match(s)); };
})(typeof window !== 'undefined' ? window : globalThis);
