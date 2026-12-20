/* Mein Chaos — Surprise Me side scenarios. Standalone, spoiler-free, each with an objective, a complication,
   free response, an alternate solution, an ending and replay. Nightlife comedy never escalates romantically. */
(function (g) {
  'use strict';
  const MC = g.MC; const U = MC.U;
  const SC = MC.SC = {};
  const S = (o) => o;
  SC.LIST = [
    S({ id: 'karen', title: 'Real-World Karen', objective: 'Exchange a broken kettle at a Berlin electronics shop.', noise: 0.25,
      steps: {
        start: { text: 'Saturday, 11:40. The kettle you bought on Thursday now only makes a sad clicking noise. The clerk, whose name tag says {Herr Pawlak|Mr Pawlak}, does not look up. “{Ohne Kassenbon geht da gar nichts.|Without a receipt, nothing is possible.}”', prompt: 'Complication: you threw the receipt away. What do you say?',
          accept: [{ keys: ['karte', 'kartenzahlung', 'bank', 'kontoauszug', 'card', 'statement', 'app'], to: 'proof' }, { keys: ['ausnahme', 'exception', 'bitte', 'please', 'konnten sie', 'konnen sie'], to: 'polite' }, { keys: ['chef', 'manager', 'vorgesetzte', 'filialleiter'], to: 'manager' }],
          chips: [{ de: 'Ich habe mit Karte bezahlt. Hier ist die Buchung.', en: 'I paid by card. Here is the transaction.' }, { de: 'Könnten Sie bitte eine Ausnahme machen?', en: 'Could you please make an exception?' }],
          alt: { label: 'Alternate solution: unscrew the base and show him the scorched wire', to: 'wire' }, retry: '{Wie bitte?|Pardon?} He finally looks up, which is progress.' },
        proof: { end: 'good', text: 'He squints at your banking app, sighs like a man at the end of an epic, and hands you a new kettle. “{Nächstes Mal den Bon aufheben.|Keep the receipt next time.}” Objective complete: exchanged with proof of purchase.' },
        polite: { end: 'good', text: 'The magic word, plus Konjunktiv. He relents. “{Na gut. Weil Sie so höflich sind.|Fine. Because you’re so polite.}” Objective complete: politeness beats paperwork.' },
        manager: { end: 'mixed', text: 'The manager arrives, is far worse, and offers a voucher instead of a kettle. You win, technically. Objective partly complete.' },
        wire: { end: 'good', text: 'You flip the kettle and show him the blackened wire. He goes pale. “{Das ist ja gefährlich.|That’s actually dangerous.}” Two kettles, an apology and a free descaler. Objective complete: evidence wins.' }
      } }),
    S({ id: 'mil', title: 'Survive the Mother-in-Law', objective: 'Get through Sunday coffee with Ingrid using Sie, without agreeing to anything you didn’t mean.', noise: 0.1,
      steps: {
        start: { text: 'Ingrid pours coffee with surgical precision. “{Und Sie, meine Liebe, haben Sie vor, in Berlin zu bleiben?|And you, my dear, are you planning to stay in Berlin?}”', prompt: 'Answer politely with Sie. Complication: whatever you say, she will repeat it to the whole family.',
          accept: [{ keys: ['vielleicht', 'mal sehen', 'noch nicht', 'not sure', 'maybe'], to: 'vague' }, { keys: ['ja', 'yes', 'bleibe', 'stay'], to: 'yes' }, { keys: ['und sie', 'and you', 'warum fragen sie', 'why do you ask'], to: 'turn' }],
          chips: [{ de: 'Das weiß ich noch nicht. Und Sie, waren Sie immer in Berlin?', en: 'I don’t know yet. And you, have you always been in Berlin?' }, { de: 'Vielleicht. Mal sehen.', en: 'Maybe. We’ll see.' }],
          alt: { label: 'Alternate solution: compliment the cake and change the subject', to: 'cake' }, retry: 'Ingrid waits with a smile that could cut glass. “{Wie meinen Sie?|What do you mean?}”' },
        vague: { end: 'good', text: '“{Mal sehen,|We’ll see,}” Ingrid repeats, satisfied, as if you had signed something. You have survived. Objective complete.' },
        yes: { end: 'mixed', text: 'By Monday, three cousins have congratulated you on your move. You survived, but at what cost. Objective partly complete.' },
        turn: { end: 'good', text: 'Ingrid blinks. Nobody has asked her a question in decades. She talks for twenty minutes about 1961 and decides she likes you. Objective complete.' },
        cake: { end: 'good', text: '“{Der Kuchen ist wunderbar.|The cake is wonderful.}” Ingrid accepts the compliment like a queen accepting tribute and forgets her question entirely. Objective complete.' }
      } }),
    S({ id: 'roast', title: 'Roast Battle', objective: 'Land one roast on Axel using a comparative (älter als, schlimmer als…).', noise: 0.2, needs: { sarcasm: 30 },
      steps: {
        start: { text: 'Axel leans back, insufferably calm. “{Dein Deutsch ist wie dein Orientierungssinn. Charmant, aber falsch.|Your German is like your sense of direction. Charming, but wrong.}”', prompt: 'Roast him back. Use a comparative: “Du bist … als …”.',
          accept: [{ keys: ['als', 'than'], to: 'landed' }],
          chips: [{ de: 'Und du bist älter als dein Sofa. Und das Sofa ist antik.', en: 'And you’re older than your sofa. And the sofa is antique.' }],
          alt: { label: 'Alternate solution: say nothing and just raise one eyebrow', to: 'eyebrow' }, retry: '“{Das war kein Roast. Das war eine Beobachtung.|That wasn’t a roast. That was an observation.}” Try a comparative.' },
        landed: { end: 'good', text: 'A pause. Then Axel puts a hand over his heart. “{Treffer.|Hit.}” He loses the verbal fight, and knows it. Objective complete.' },
        eyebrow: { end: 'good', text: 'The eyebrow does the work. Axel opens his mouth, closes it, and laughs. “{Okay. Du gewinnst.|Okay. You win.}” Objective complete without a single word.' }
      } }),
    S({ id: 'tinder', title: 'Tinder Disasters', objective: 'Help Lena reply to a match who only writes in broad Bavarian.', noise: 0.3,
      steps: {
        start: { text: 'Lena shoves her phone at you. Her match, Korbinian, has written: “{Servus, mogst amoi auf a Hoibe?|Hi, fancy a half-litre (beer) some time?}” Lena is from Hamburg and is in crisis.', prompt: 'Write Lena a reply she can send: yes, no or a counter-offer.',
          accept: [{ keys: ['ja', 'gern', 'gerne', 'yes', 'sure'], to: 'yes' }, { keys: ['nein', 'no', 'lieber nicht', 'nicht'], to: 'no' }, { keys: ['kaffee', 'coffee', 'lieber', 'stattdessen', 'instead', 'wein'], to: 'counter' }],
          chips: [{ de: 'Gerne! Aber lieber auf einen Kaffee.', en: 'Gladly! But rather for a coffee.' }],
          alt: { label: 'Alternate solution: reply in fake Bavarian yourself', to: 'bavarian' }, retry: 'Lena: “{Ich versteh kein Wort. Was soll ich schreiben?|I don’t understand a word. What should I write?}”' },
        yes: { end: 'good', text: 'Korbinian replies with nine beer emojis. Lena has a date. You will be hearing about it in a voice note. Objective complete.' },
        no: { end: 'good', text: 'A polite no. Korbinian replies “{Schod. Pfiat di.|Pity. Bye.}” Clean, kind, done. Objective complete.' },
        counter: { end: 'good', text: 'Korbinian agrees to coffee and admits he only writes in dialect to scare off people from Hamburg. Lena is furious and charmed. Objective complete.' },
        bavarian: { end: 'mixed', text: 'You type “{Jo mei, freili!|Oh well, of course!}” Korbinian proposes immediately. Lena blocks him and you. Objective technically complete.' }
      } }),
    S({ id: 'drunk', title: 'Drunk German', objective: 'Get water and a pretzel for a very tipsy Lena at a Späti at 2 a.m., then sort out her key.', noise: 0.55, nightlife: true,
      steps: {
        start: { text: '02:07, a Späti in Neukölln. Lena is explaining her life to a fridge. The man behind the counter says, “{Was darf’s sein?|What’ll it be?}”', prompt: 'Order two waters and one pretzel. Prices matter: you have €5.',
          accept: [{ keys: ['wasser', 'water'], to: 'paid' }],
          chips: [{ de: 'Zwei Wasser und eine Brezel, bitte.', en: 'Two waters and a pretzel, please.' }],
          alt: { label: 'Alternate solution: point and use numbers only', to: 'paid' }, retry: '“{Hä?|Huh?}” The man waits. Lena hugs the fridge.' },
        paid: { text: '“{Vier Euro fünfzig.|Four fifty.}” You pay. Lena drinks half a bottle in one go and announces: “{Ich muss nach Hause, aber ich hab meinen Schlüssel bei dir vergessen. Ich hol schnell meine Tasche. Was soll ich mitbringen?|I have to go home, but I left my key at yours. I’ll quickly grab my bag. What should I bring?}”', prompt: 'Tell her what to bring. Make it a request.',
          accept: [{ keys: ['schlussel', 'key'], to: 'key' }, { keys: ['tasche', 'bag', 'handy', 'phone'], to: 'bag' }],
          alt: { label: 'Alternate solution: walk her home yourself', to: 'walk' }, retry: 'Lena: “{Was? Langsam. Ich bin… sehr müde.|What? Slowly. I’m… very tired.}”' },
        key: { end: 'good', text: 'Lena salutes. “{Den Schlüssel. Jawohl.|The key. Yes ma’am.}” She remembers it, mostly because you said it clearly. Objective complete: everyone gets home.' },
        bag: { end: 'mixed', text: 'Lena brings her bag. The key is still at your place. She sleeps on your sofa. Objective partly complete, friendship intact.' },
        walk: { end: 'good', text: 'You walk her home, buy a second pretzel on the way, and make sure she drinks the other water. Nobody flirts with anybody. Objective complete.' }
      } }),
    S({ id: 'bestie', title: 'Bathroom Bestie', objective: 'Help a stranger in a club bathroom fix a broken heel before her taxi comes.', noise: 0.6, nightlife: true,
      steps: {
        start: { text: 'A club toilet, bass through the walls. A woman in a silver dress holds up one shoe and its heel, separately. “{Hast du zufällig Sekundenkleber dabei?|Do you happen to have superglue on you?}”', prompt: 'Help, improvise, or ask the attendant.',
          accept: [{ keys: ['ja', 'yes', 'hier', 'here', 'kleber', 'glue'], to: 'glue' }, { keys: ['pflaster', 'tape', 'klebeband', 'haargummi', 'hair tie', 'improvise'], to: 'improv' }, { keys: ['frau', 'attendant', 'personal', 'fragen', 'ask'], to: 'attendant' }],
          chips: [{ de: 'Nein, aber ich frag die Toilettenfrau.', en: 'No, but I’ll ask the attendant.' }, { de: 'Nein, aber ich hab Pflaster.', en: 'No, but I have plasters.' }],
          alt: { label: 'Alternate solution: snap off the other heel too', to: 'snap' }, retry: 'She looks at you hopefully over a broken stiletto. “{Bitte?|Please?}”' },
        glue: { end: 'good', text: 'You actually have glue. She stares at you like you are a saint. “{Du bist meine neue beste Freundin.|You’re my new best friend.}” Objective complete. New ally: a woman who owes you forever.' },
        improv: { end: 'good', text: 'Plaster, hair tie, prayer. It holds for exactly one song. She dances the whole song. Objective complete. New ally: a fellow improviser.' },
        attendant: { end: 'good', text: 'The attendant produces glue, a needle, three hair clips and a life lesson. Objective complete. New ally: the attendant, who knows everyone.' },
        snap: { end: 'good', text: 'Crack. Two flat shoes. She screams with laughter. Objective complete, fashion destroyed, friendship sealed.' }
      } }),
    S({ id: 'vanessa', title: 'Who the F*** Is Vanessa?', objective: 'Find out who “Vanessa” is without snooping.', noise: 0.15,
      steps: {
        start: { text: 'Axel’s phone lights up on the table while he is in the kitchen. Preview: {Vanessa: Ruf mich an, sonst erzähle ich Mama alles.|Vanessa: Call me, or I’ll tell Mum everything.}', prompt: 'What do you do?',
          accept: [{ keys: ['wer ist', 'who is', 'vanessa', 'frag', 'ask'], to: 'ask' }, { keys: ['anrufen', 'call', 'ruf'], to: 'call' }],
          chips: [{ de: 'Axel? Wer ist Vanessa?', en: 'Axel? Who is Vanessa?' }],
          alt: { label: 'Alternate solution: text back “Hier ist Yira.”', to: 'text' }, retry: 'The phone buzzes again. {Vanessa: Ich mein’s ernst.|Vanessa: I mean it.}' },
        ask: { end: 'good', text: 'Axel answers straight away, without a pause: “{Meine Schwester. Die jüngere. Leider.|My sister. The younger one. Unfortunately.}” Then: “{Sie hat meine Schallplatten verkauft. Mama darf es nicht erfahren.|She sold my records. Mum mustn’t find out.}” Objective complete. Honesty: total.' },
        call: { end: 'good', text: 'A woman picks up. “{Endlich! Bist du die Yira? Ich bin die Schwester. Er hat nichts von mir erzählt, oder? Typisch.|Finally! Are you Yira? I’m the sister. He hasn’t mentioned me, has he? Typical.}” Objective complete.' },
        text: { end: 'good', text: 'Three dots, instantly. {Vanessa: OH. Hallo! Ich bin seine Schwester. Wir müssen uns treffen. Ohne ihn.|Vanessa: OH. Hi! I’m his sister. We need to meet. Without him.} From the kitchen, Axel says “{Nein.|No.}” He hasn’t seen the screen. Objective complete.' }
      } })
  ];
  SC.byId = (id) => SC.LIST.find((s) => s.id === id);
  SC.next = function (state, sliders) {
    const ok = SC.LIST.filter((s) => !s.needs || !s.needs.sarcasm || (sliders.sarcasm || 0) >= s.needs.sarcasm);
    const i = ok.findIndex((s) => s.id === state.scenarios.lastId);
    const pick = ok[(i + 1) % ok.length]; state.scenarios.lastId = pick.id; return pick;
  };
  SC.respond = function (sc, stepId, text) {
    const st = sc.steps[stepId];
    for (const a of st.accept || []) if (U.has(text, a.keys) || a.keys.some((k) => k.length > 4 && U.norm(text).indexOf(U.norm(k)) >= 0)) return { to: a.to };
    return { retry: st.retry };
  };
})(typeof window !== 'undefined' ? window : globalThis);
