/* Mein Chaos — After Dark: Yira and Axel are already lovers. Local scripted responder used when Live AI is off.
   It follows the player's pace: it only escalates after she does, and a pause or change of subject is honoured at once. */
(function (g) {
  'use strict';
  const MC = g.MC; const U = MC.U;
  const AD = MC.AD = {};

  AD.OPENING = [
    { de: 'Ich hab dein Kleid gefunden.', en: 'I found your dress.' },
    { de: 'Die schlechte Nachricht? Ich hab jetzt wieder genau vor Augen, wie du mich vorhin angesehen hast.', en: 'The bad news? Now I can picture exactly how you looked at me earlier.' },
    { de: 'Soll ich es dir bringen, oder brauchst du noch eine bessere Ausrede, um mich zu sehen?', en: 'Should I bring it over, or do you need a better excuse to see me?' }
  ];
  AD.CHIPS = [
    { tone: 'Cocky', de: 'Du brauchst doch die Ausrede.', en: 'You’re the one who needs the excuse.', intent: 'chip_cocky' },
    { tone: 'Direct', de: 'Bring das Kleid mit. Bleib zum Frühstück.', en: 'Bring the dress. Stay for breakfast.', intent: 'chip_direct' },
    { tone: 'Teasing', de: 'Erst eine Sprachnachricht. Überzeug mich.', en: 'Voice message first. Convince me.', intent: 'chip_tease' },
    { tone: 'Petty', de: 'Schick’s mit der Post.', en: 'Send it by post.', intent: 'chip_post' }
  ];

  const B = (de, en, extra) => Object.assign({ de: de, en: en }, extra || {});
  // Each response: { b:[bubbles], flirt:0-3 (minimum flirtation needed), roast:bool, facts:[] }
  const R = {
    chip_cocky: [{ b: [B('Ich brauche keine Ausrede.', 'I don’t need an excuse.'), B('Ich habe ein Beweisstück. Schwarz, Seide, Reißverschluss halb offen. So hast du es liegen lassen.', 'I have evidence. Black, silk, zip half open. That’s how you left it.'), B('Aber gut. Wenn du darauf bestehst: Ich bin in zwanzig Minuten da, rein dienstlich.', 'But fine. If you insist: I’ll be there in twenty minutes, strictly on business.')], flirt: 1, facts: ['dress'] }],
    chip_direct: [{ b: [B('Frühstück.', 'Breakfast.'), B('Du weißt, dass ich nicht frühstücke.', 'You know I don’t eat breakfast.'), B('Ich komme trotzdem. Ich bringe Croissants für dich und eine sehr ehrliche Meinung über deinen Toaster.', 'I’m coming anyway. I’ll bring croissants for you and a very honest opinion about your toaster.')], flirt: 1, facts: ['dress', 'breakfast'] }],
    chip_tease: [{ b: [B('Ich hab dir gerade was geschickt.', 'I just sent you something.'), B('Ich könnte jetzt behaupten, ich sei zufällig wach. Das wäre gelogen. Ich sitze hier seit einer Stunde mit deinem Kleid über der Stuhllehne und tue so, als würde ich lesen. Sag einfach ja, Yira. Ich mach den Rest.', 'I could claim I just happen to be awake. That would be a lie. I’ve been sitting here for an hour with your dress over the back of the chair, pretending to read. Just say yes, Yira. I’ll take care of the rest.', { voice: true })], flirt: 1, facts: ['voice'] }],
    chip_post: [{ b: [B('In Ordnung. Als Einschreiben. Dann musst du wenigstens für irgendwas unterschreiben.', 'Fine. Registered mail. Then at least you’ll have to sign for something.'), B('Absender: der Mann, den du vorhin so angesehen hast. Die Post wird wissen, was gemeint ist.', 'Sender: the man you looked at like that earlier. The post office will know what that means.')], roast: true, facts: ['post'] }],
    boundary: [
      { b: [B('Okay. Wir machen langsam.', 'Okay. We’ll take it slow.'), B('Ich bin trotzdem hier.', 'I’m still here.')] },
      { b: [B('Verstanden. Kein Thema.', 'Understood. No problem.'), B('Erzähl mir lieber, wie dein Tag war. Die echte Version.', 'Tell me about your day instead. The real version.')] },
      { b: [B('Alles gut. Worüber willst du reden?', 'All good. What do you want to talk about?')] }
    ],
    voice: [
      { b: [B('Na gut. Hör zu.', 'Fine. Listen.'), B('Du hast mich gebeten, dich zu überzeugen. Ich bin seit dreihundert Jahren überzeugend, Liebling, aber bei dir funktioniert nichts davon. Du schaust mich einfach an, und ich vergesse, was ich sagen wollte. Das ist sehr unprofessionell.', 'You asked me to convince you. I’ve been persuasive for three hundred years, darling, but none of it works on you. You just look at me and I forget what I was going to say. It’s very unprofessional.', { voice: true })], flirt: 1 },
      { b: [B('Guten Morgen, oder gute Nacht. Ich weiß nicht mehr, welche Uhrzeit bei dir gerade ist. Ich weiß nur, dass ich deine Stimme hören will und du schon wieder tippst.', 'Good morning, or good night. I no longer know what time it is for you. I only know I want to hear your voice and you’re typing again.', { voice: true })] }
    ],
    call: [{ b: [B('Ich ruf dich an.', 'I’m calling you.')], call: true }, { b: [B('Gib mir zehn Sekunden.', 'Give me ten seconds.')], call: true }],
    morning: [
      { b: [B('Du schläfst noch. Ich weiß das, weil du schnarchst. Leise. Fast elegant.', 'You’re still asleep. I know because you’re snoring. Quietly. Almost elegantly.'), B('Kaffee steht auf dem Herd. Ich habe deinen Toaster gerettet. Frag nicht.', 'Coffee’s on the stove. I rescued your toaster. Don’t ask.')], facts: ['morning'] },
      { b: [B('Morgen, mein Herz.', 'Morning, my heart.'), B('Dein Kissen riecht nach mir. Ich halte das für einen Erfolg.', 'Your pillow smells like me. I consider that a success.')], flirt: 1, facts: ['morning'] }
    ],
    come: [
      { b: [B('Bin unterwegs.', 'On my way.'), B('Das Kleid kommt mit. Ich überlege noch, ob ich es dir gebe oder einfach behalte.', 'The dress is coming with me. I’m still deciding whether I give it back or just keep it.')], flirt: 1 },
      { b: [B('Ich stehe vor deiner Tür.', 'I’m outside your door.'), B('Nein, das war gelogen. Ich bin noch drei Straßen weg. Aber ich wollte sehen, wie schnell du antwortest.', 'No, that was a lie. I’m still three streets away. But I wanted to see how fast you’d answer.')], flirt: 1, roast: true }
    ],
    miss: [
      { b: [B('Ich dich auch.', 'Me too.'), B('Mehr als vernünftig ist. Ich habe vorhin deine Kaffeetasse nicht gespült, damit sie noch ein bisschen nach dir aussieht. Das bleibt unter uns.', 'More than is reasonable. Earlier I didn’t wash your coffee cup so it would still look a bit like you. That stays between us.')] },
      { b: [B('Gut.', 'Good.'), B('Dann bin ich nicht der Einzige, der sich lächerlich macht.', 'Then I’m not the only one making a fool of myself.')], roast: true }
    ],
    love: [
      { b: [B('…', '…'), B('Ich liebe dich auch. Ich habe es nur gerade drei Mal getippt und wieder gelöscht, weil keine Version gut genug klang.', 'I love you too. I just typed it three times and deleted it, because no version sounded good enough.')] },
      { b: [B('Ich weiß.', 'I know.'), B('Das war arrogant. Ich korrigiere: Ich liebe dich auch, und ich bin seit Wochen unerträglich deswegen.', 'That was arrogant. Correction: I love you too, and I’ve been unbearable about it for weeks.')], roast: true }
    ],
    flirt1: [
      { b: [B('Vorsicht.', 'Careful.'), B('Ich habe ein sehr gutes Gedächtnis, und du hast gerade etwas angefangen.', 'I have a very good memory, and you just started something.')], flirt: 1 },
      { b: [B('Sag das noch mal.', 'Say that again.'), B('Langsamer diesmal.', 'Slower this time.')], flirt: 1 },
      { b: [B('Du weißt genau, was du tust.', 'You know exactly what you’re doing.'), B('Ich finde es unverschämt. Mach weiter.', 'I find it outrageous. Keep going.')], flirt: 1, roast: true }
    ],
    flirt2: [
      { b: [B('Ich denke gerade an deinen Hals. An die Stelle unter dem Ohr, bei der du immer so tust, als wäre nichts.', 'I’m thinking about your neck right now. The spot under your ear where you always pretend nothing’s happening.')], flirt: 2 },
      { b: [B('Wenn ich jetzt bei dir wäre, würde ich gar nichts sagen.', 'If I were with you right now, I wouldn’t say anything at all.'), B('Ich würde dich nur ansehen, bis du als Erste nachgibst.', 'I’d just look at you until you gave in first.')], flirt: 2 },
      { b: [B('Du machst es mir sehr schwer, hier sitzen zu bleiben.', 'You’re making it very hard for me to stay sitting here.'), B('Ich sag dir, was ich will. Aber nur, wenn du mir zuerst sagst, was du willst.', 'I’ll tell you what I want. But only if you tell me what you want first.')], flirt: 2 }
    ],
    friendly: [
      { b: [B('Gute Frage. Ich denke drüber nach, während ich Tee mache.', 'Good question. I’ll think about it while I make tea.')] },
      { b: [B('Erzähl weiter. Ich höre zu.', 'Go on. I’m listening.')] }
    ],
    roast: [
      { b: [B('Das sagt die Frau, die gestern „die Kaffee“ bestellt hat.', 'Says the woman who ordered “die Kaffee” yesterday.'), B('Der Barista hat sich davon nie erholt. Ich auch nicht. Es war bezaubernd.', 'The barista never recovered. Neither did I. It was adorable.')], roast: true },
      { b: [B('Eingebildet? Ich?', 'Conceited? Me?'), B('Ich bin einfach seit sehr langer Zeit sehr oft im Recht.', 'I’ve simply been right very often for a very long time.')], roast: true }
    ],
    soft: [{ b: [B('Hm. Vielleicht hast du recht.', 'Hm. Maybe you’re right.'), B('Sag’s aber niemandem.', 'Don’t tell anyone, though.')] }],
    question: [
      { b: [B('Ehrliche Antwort?', 'Honest answer?'), B('Ja. Und ich hasse deine Lampe trotzdem. Sie sieht aus wie ein verwirrter Pilz.', 'Yes. And I still hate your lamp. It looks like a confused mushroom.')], roast: true },
      { b: [B('Ja.', 'Yes.'), B('Ich habe nur kurz überlegt, ob ich lügen sollte, damit du nachfragst.', 'I just thought briefly about lying so you’d ask again.')] },
      { b: [B('Frag mich das morgen noch mal, wenn ich dir dabei ins Gesicht sehen kann.', 'Ask me again tomorrow when I can look you in the face.')], flirt: 1 }
    ],
    english: [
      { b: [B('Ich hab’s verstanden. Ich antworte trotzdem auf Deutsch. Du magst das, auch wenn du so tust, als nicht.', 'I understood. I’ll answer in German anyway. You like it, even if you pretend you don’t.')] },
      { b: [B('Mhm.', 'Mhm.'), B('Auf Deutsch klingt das bei dir noch besser. Nur so als Hinweis.', 'It sounds even better from you in German. Just a tip.')], flirt: 1 }
    ],
    help: [{ b: [B('Willst du es wissen, oder willst du, dass ich es dir langsam erkläre?', 'Do you want to know, or do you want me to explain it to you slowly?'), B('Tipp oben auf „Why?“. Ich bin dein Freund, nicht dein Lehrer.', 'Tap “Why?” above. I’m your boyfriend, not your teacher.')], flirt: 1 }],
    fallback: [
      { b: [B('Hm.', 'Hm.'), B('Ich lese das jetzt zum dritten Mal und lächle wie ein Idiot.', 'I’m reading that for the third time and smiling like an idiot.')] },
      { b: [B('Das merke ich mir.', 'I’m remembering that.')] },
      { b: [B('Du bist unmöglich.', 'You’re impossible.'), B('Ich mag das sehr.', 'I like that a lot.')], roast: true },
      { b: [B('Ich hab gerade laut gelacht. Die Nachbarn denken jetzt, ich hätte einen Fernseher.', 'I just laughed out loud. Now the neighbours think I own a television.')] },
      { b: [B('Erzähl mir mehr. Ich hab Zeit. Sehr viel Zeit.', 'Tell me more. I have time. A great deal of time.')] }
    ]
  };
  AD.POOLS = R;

  AD.detect = function (text) {
    const t = String(text || ''); const n = U.norm(t);
    const chip = AD.CHIPS.find((c) => U.norm(c.de) === n); if (chip) return chip.intent;
    if (U.has(t, ['stop', 'stopp', 'halt', 'pause', 'langsam', 'slow down', 'slower', 'not now', 'nicht jetzt', 'too much', 'zu viel', 'change the subject', 'anderes thema', 'was anderes', 'something else', 'can we talk about', 'i m tired', 'bin müde', 'nein danke', 'no thanks']) || /^(no|nein|stop|stopp)\.?$/i.test(t.trim())) return 'boundary';
    if (U.has(t, ['sprachnachricht', 'voice note', 'voice message', 'voice memo', 'sag es mir', 'say it', 'ich will deine stimme', 'your voice', 'deine stimme'])) return 'voice';
    if (U.has(t, ['ruf mich an', 'call me', 'anrufen', 'ruf an', 'phone me', 'facetime'])) return 'call';
    if (U.has(t, ['guten morgen', 'good morning', 'morgen fruh', 'next morning', 'cut to morning', 'its morning', 'morning'])) return 'morning';
    if (U.has(t, ['komm vorbei', 'komm her', 'come over', 'come here', 'bring it', 'bring es', 'bring das kleid', 'ja komm', 'komm', 'come'])) return 'come';
    if (U.has(t, ['ich liebe dich', 'love you', 'lieb dich', 'hab dich lieb'])) return 'love';
    if (U.has(t, ['vermisse', 'vermiss', 'miss you', 'missing you'])) return 'miss';
    if (U.has(t, ['was heisst', 'what does', 'how do you say', 'wie sagt man', 'what s the german', 'auf deutsch'])) return 'help';
    if (U.has(t, ['idiot', 'arrogant', 'eingebildet', 'dramatic', 'dramatisch', 'blod', 'dumm', 'nervig', 'annoying', 'cocky', 'smug', 'full of yourself'])) return 'roast';
    if (U.has(t, ['bett', 'bed', 'kuss', 'kuess', 'kiss', 'kuessen', 'will dich', 'want you', 'need you', 'brauch dich', 'hals', 'neck', 'lippen', 'lips', 'naked', 'nackt', 'touch', 'beruhr', 'anfassen', 'zieh', 'undress', 'ausziehen', 'heiss', 'hot', 'sexy', 'turn me on', 'tonight', 'heute nacht'])) return 'flirt';
    if (U.has(t, ['wunderschon', 'beautiful', 'handsome', 'gut aussehend', 'cute', 'suss', 'suess', 'wink', 'tease', 'frech', 'naughty'])) return 'flirt';
    if (/\?\s*$/.test(t)) return 'question';
    if (!U.isGerman(t) && U.germanShare(t) < 0.35) return 'english';
    return 'fallback';
  };
  AD.flirtLevel = (text) => (U.has(text, ['bett', 'bed', 'naked', 'nackt', 'undress', 'ausziehen', 'touch', 'anfassen', 'want you', 'will dich', 'need you', 'hals', 'neck', 'lips', 'lippen', 'heute nacht', 'tonight']) ? 2 : 1);

  /** Pick a response for the thread. Uses sliders: low sarcasm removes roasts, zero flirtation switches to friendly practice. */
  AD.respond = function (thread, text, sliders) {
    sliders = sliders || {};
    let intent = AD.detect(text);
    thread.mem = thread.mem || { used: {}, heat: 0, paused: false, facts: [] };
    const mem = thread.mem;
    if (intent === 'boundary') { mem.paused = true; mem.heat = 0; }
    else if (intent === 'flirt') { if (mem.paused) { mem.paused = false; mem.heat = 1; } else mem.heat = Math.max(mem.heat, AD.flirtLevel(text)); }
    const flirtOk = (sliders.flirtation == null ? 90 : sliders.flirtation) > 0 && !mem.paused;
    const roastOk = (sliders.sarcasm == null ? 90 : sliders.sarcasm) >= 30;
    let pool;
    if (intent === 'flirt') pool = flirtOk ? (mem.heat >= 2 && sliders.flirtation >= 50 ? R.flirt2 : R.flirt1) : R.friendly;
    else if (intent === 'roast') pool = roastOk ? R.roast : R.soft;
    else pool = R[intent] || R.fallback;
    let cands = pool.filter((r) => (!r.roast || roastOk) && (!r.flirt || flirtOk));
    if (!cands.length) cands = (flirtOk ? R.fallback : R.friendly).filter((r) => !r.roast || roastOk);
    const key = intent;
    mem.used[key] = mem.used[key] || [];
    let fresh = cands.filter((r) => mem.used[key].indexOf(pool.indexOf(r)) < 0);
    if (!fresh.length) { mem.used[key] = []; fresh = cands; }
    const r = fresh[0];
    mem.used[key].push(pool.indexOf(r));
    (r.facts || []).forEach((f) => { if (mem.facts.indexOf(f) < 0) mem.facts.push(f); });
    // a callback, once, when an old fact becomes relevant again
    let bubbles = r.b.map((x) => U.clone(x));
    if (intent === 'morning' && mem.facts.indexOf('post') >= 0 && !mem.postCallback) { mem.postCallback = true; bubbles.push(B('PS: Das Einschreiben liegt übrigens auf deinem Küchentisch. Ich habe für dich unterschrieben.', 'PS: The registered letter is on your kitchen table, by the way. I signed for you.')); }
    return { intent: intent, bubbles: bubbles, call: !!r.call };
  };

  /* ---------- fresh conversation starters (rotate situation, initiator, tone, format) ---------- */
  AD.STARTERS = [
    { id: 'dress', title: 'The dress', initiator: 'axel', tone: 'teasing', format: 'text', time: '00:17', bubbles: AD.OPENING, chips: AD.CHIPS },
    { id: 'airport', title: 'Delayed flight', initiator: 'yira', tone: 'tender', format: 'text', time: '05:40', setup: 'Your flight home is delayed three hours. The gate is freezing. You start this one.', chips: [{ tone: 'Tender', de: 'Mein Flug hat Verspätung. Rede mit mir.', en: 'My flight is delayed. Talk to me.' }, { tone: 'Petty', de: 'Ich hab deinen Pullover geklaut. Er bleibt bei mir.', en: 'I stole your sweater. It’s staying with me.' }] },
    { id: 'voice', title: 'Voice note at 02:03', initiator: 'axel', tone: 'intense', format: 'voice', time: '02:03', bubbles: [{ de: 'Ich kann nicht schlafen. Das ist bei mir kein Problem, normalerweise. Heute schon. Dein Kopfkissen ist auf meiner Seite gelandet und ich weigere mich, es zurückzulegen.', en: 'I can’t sleep. Normally that’s not a problem for me. Tonight it is. Your pillow ended up on my side and I refuse to put it back.', voice: true }], chips: [{ tone: 'Soft', de: 'Behalt es. Ich komm es holen.', en: 'Keep it. I’ll come and get it.' }, { tone: 'Cocky', de: 'Du vermisst mich. Gib’s zu.', en: 'You miss me. Admit it.' }] },
    { id: 'ingrid', title: 'Mother has opinions', initiator: 'axel', tone: 'chaotic', format: 'text', time: '23:02', bubbles: [{ de: 'Notfall.', en: 'Emergency.' }, { de: 'Meine Mutter hat gefragt, ob du Fisch isst. Sie hat dabei gelächelt. Ich wiederhole: Sie hat gelächelt.', en: 'My mother asked whether you eat fish. She smiled while she asked. I repeat: she smiled.' }], chips: [{ tone: 'Brave', de: 'Sag ihr, ich esse alles.', en: 'Tell her I eat everything.' }, { tone: 'Teasing', de: 'Hast du Angst vor deiner Mutter?', en: 'Are you scared of your mother?' }] },
    { id: 'morning', title: 'Morning after', initiator: 'axel', tone: 'tender', format: 'text', time: '08:12', bubbles: [{ de: 'Ich bin vor Sonnenaufgang gegangen. Nicht freiwillig.', en: 'I left before sunrise. Not voluntarily.' }, { de: 'Auf dem Küchentisch liegt etwas für dich. Lies den Zettel zuerst.', en: 'There’s something for you on the kitchen table. Read the note first.' }], chips: [{ tone: 'Curious', de: 'Was steht auf dem Zettel?', en: 'What does the note say?' }, { tone: 'Petty', de: 'Du hast meinen Kaffee getrunken.', en: 'You drank my coffee.' }] },
    { id: 'photo', title: 'A photo you didn’t ask for', initiator: 'axel', tone: 'comedy', format: 'photo', time: '19:45', bubbles: [{ de: '[Foto: ein Sofa in Senfgelb, beschrieben, nicht angehängt]', en: '[Photo: a mustard-yellow sofa, described, not attached]' }, { de: 'Vanessa will das in unsere Bibliothek stellen. Ich brauche eine zweite Meinung, bevor ich sie enterbe.', en: 'Vanessa wants to put this in our library. I need a second opinion before I disinherit her.' }], chips: [{ tone: 'Chaotic', de: 'Ich liebe es. Kauf zwei.', en: 'I love it. Buy two.' }, { tone: 'Loyal', de: 'Enterb sie. Ich helfe.', en: 'Disinherit her. I’ll help.' }] },
    { id: 'rain', title: 'Rain on the window', initiator: 'yira', tone: 'intense', format: 'text', time: '01:30', setup: 'It’s pouring in Berlin. He’s across town. You can’t sleep. You start this one.', chips: [{ tone: 'Direct', de: 'Ich kann nicht schlafen.', en: 'I can’t sleep.' }, { tone: 'Teasing', de: 'Rate mal, was ich gerade anhabe.', en: 'Guess what I’m wearing right now.' }] },
    { id: 'fight', title: 'After the argument', initiator: 'yira', tone: 'tender', format: 'text', time: '22:50', setup: 'You argued about something stupid at dinner. You were right. You start this one.', chips: [{ tone: 'Proud', de: 'Ich hatte recht.', en: 'I was right.' }, { tone: 'Soft', de: 'Bist du noch sauer?', en: 'Are you still mad?' }] },
    { id: 'call', title: 'Missed call', initiator: 'axel', tone: 'teasing', format: 'call', time: '00:58', bubbles: [{ de: '[Verpasster Anruf: Axel]', en: '[Missed call: Axel]' }, { de: 'Ich hab aus Versehen angerufen.', en: 'I called by accident.' }, { de: 'Nein. Hab ich nicht.', en: 'No. I didn’t.' }], chips: [{ tone: 'Direct', de: 'Ruf mich an.', en: 'Call me.' }, { tone: 'Cocky', de: 'Ich wusste es.', en: 'I knew it.' }] },
    { id: 'lena', title: 'Lena’s date report', initiator: 'axel', tone: 'chaotic', format: 'text', time: '23:40', bubbles: [{ de: 'Deine Freundin Lena hat mir gerade eine Sprachnachricht geschickt. Sieben Minuten. Es geht um einen Mann namens Torben und ein Fondue.', en: 'Your friend Lena just sent me a voice message. Seven minutes. It’s about a man called Torben and a fondue.' }, { de: 'Ich habe Fragen. Du hast Antworten. Wir treffen uns in der Mitte.', en: 'I have questions. You have answers. Let’s meet in the middle.' }], chips: [{ tone: 'Gossip', de: 'Erzähl mir alles.', en: 'Tell me everything.' }, { tone: 'Loyal', de: 'Ich hab nichts gesagt. Niemals.', en: 'I said nothing. Ever.' }] }
  ];
  AD.newThread = function (state, starterId) {
    const ad = state.afterdark;
    let st = starterId ? AD.STARTERS.find((s) => s.id === starterId) : null;
    if (!st) {
      const lastId = ad.threads.length ? ad.threads[0].starter : null;
      const lastTone = ad.threads.length ? (AD.STARTERS.find((s) => s.id === lastId) || {}).tone : null;
      const lastInit = ad.threads.length ? (AD.STARTERS.find((s) => s.id === lastId) || {}).initiator : null;
      let cands = AD.STARTERS.filter((s) => s.id !== lastId && ad.usedStarters.indexOf(s.id) < 0 && s.tone !== lastTone);
      if (!cands.length) { ad.usedStarters = []; cands = AD.STARTERS.filter((s) => s.id !== lastId && s.tone !== lastTone); }
      const flip = cands.filter((s) => s.initiator !== lastInit);
      st = (flip.length ? flip : cands)[0];
    }
    if (ad.usedStarters.indexOf(st.id) < 0) ad.usedStarters.push(st.id);
    const t = { id: U.uid('thr'), starter: st.id, title: st.title, time: st.time, created: U.now(), messages: [], draft: '', chips: st.chips || [], setup: st.setup || '', mem: { used: {}, heat: 0, paused: false, facts: [] }, prose: [] };
    (st.bubbles || []).forEach((b) => t.messages.push({ id: U.uid('m'), from: 'axel', de: b.de, en: b.en, voice: !!b.voice, at: U.now() }));
    ad.threads.unshift(t); ad.active = t.id;
    if (ad.threads.length > 20) ad.threads.length = 20;
    return t;
  };
  AD.ensure = function (state) { const ad = state.afterdark; if (!ad.threads.length) AD.newThread(state, 'dress'); if (!ad.active || !ad.threads.find((t) => t.id === ad.active)) ad.active = ad.threads[0].id; return ad.threads.find((t) => t.id === ad.active); };

  /** Local prose continuation: a short labelled sample scene built from the actual last lines. */
  AD.prose = function (thread) {
    const last = thread.messages.slice(-4);
    const her = last.filter((m) => m.from === 'yira').pop();
    const mem = thread.mem || { facts: [] };
    const quote = her ? '“' + her.text + '”' : 'nothing at all';
    const p = [];
    if (thread.callEnded || last.some((m) => m.call)) p.push('The call ends, but neither of you hangs up straight away. You can hear him breathing, the slow rhythm of someone who doesn’t technically need to, and then the rain on his side of the city.');
    p.push('Your last message still sits on the screen: ' + quote + '. Somewhere across Berlin, Axel reads it twice. You know he reads it twice because the dots appear, vanish, and appear again, which is the closest a three-hundred-year-old man comes to blushing.');
    if (mem.facts.indexOf('dress') >= 0) p.push('Twenty minutes later there is a knock. Not the buzzer. A knock, three times, very polite, very him. When you open the door he is holding your dress folded over one arm like a waiter with a towel, and he looks at you exactly the way he told you not to remember.');
    else p.push('When he finally answers, it is one word, and it is enough to keep you awake for another hour.');
    if (mem.facts.indexOf('breakfast') >= 0) p.push('“Croissants,” he says, lifting a paper bag. “And for the record, your toaster is a crime.”');
    if (mem.paused) p.push('He keeps it light. He tells you about the neighbour’s cat and a lamp he hates, and he doesn’t push, because you asked him not to, and he listens.');
    return p;
  };
})(typeof window !== 'undefined' ? window : globalThis);
