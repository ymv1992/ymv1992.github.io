/* Mein Chaos — interactive choice points for the five starter chapters.
   A choice sits after paragraph `after`. Option `main` keeps the printed text; other options replace the
   next `replace` paragraphs with their own and rejoin the chapter. `own` is used when you answer in your own words.
   An `end` choice closes the chapter and steers chapter two (`next` is passed to the storyteller). */
(function (g) {
  'use strict';
  const MC = g.MC; const BD = MC.BD;
  const O = (id, label, de, en, paras, extra) => Object.assign({ id: id, label: label, de: de, en: en, paras: paras || [] }, extra || {});

  BD.CHOICES = {
    anprobe: [[
      { after: 23, replace: 2, prompt: 'He won’t read it, because then he won’t leave. What do you say?',
        options: [
          O('dare', 'Dare him', 'Dann bleiben Sie eben.', 'Then stay.', [], { main: true }),
          O('self', 'Read it yourself', 'Dann lese ich ihn selbst.', 'Then I’ll read it myself.', [
            '“{Dann lese ich ihn selbst,|Then I’ll read it myself,}” you say, and turn the page towards the lamp.',
            'You can read the shape of your own hand, the loops and the uphill last word, but not the words themselves. The letters are the old German script, all spikes and hooks, a hand nobody has taught in a hundred years. Your own handwriting, and you cannot read a line of it. “{Ich kann es nicht lesen,|I can’t read it,}” you admit. “{Ich weiß,|I know,}” he says, very gently. “{Damals konnten Sie es.|Back then you could.}”'
          ]),
          O('clock', 'Do the maths', 'Sonnenaufgang ist um sieben. Sie haben Zeit.', 'Sunrise is at seven. You have time.', [
            '“{Sonnenaufgang ist um sieben,|Sunrise is at seven,}” you say, and nod at the clock above the cutting table. “{Sie haben Zeit.|You have time.}”',
            'He looks at the clock as if it has insulted him personally, then back at you. “{Sie rechnen schneller als ich.|You do the maths faster than I do.}” “{Ich bin Schneiderin,|I’m a dressmaker,}” you say. “{Ich rechne immer.|I’m always calculating.}” For the first time, something in his shoulders lets go.'
          ])
        ],
        own: ['Whatever you expected him to do with your answer, it is not what he does. He glances at the door, then at the clock, then at you, the way a man checks every exit and finds he does not want any of them.'] },
      { after: 32, end: true, prompt: 'The needle is halfway through the silk and you know the next sentence. What now?',
        options: [
          O('recite', 'Say it before he does', 'Ich weiß, was als Nächstes kommt.', 'I know what comes next.', [
            '“{Ich weiß, was als Nächstes kommt,|I know what comes next,}” you say. He lowers the letter. “{Dann sagen Sie es.|Then say it.}”',
            'You say a sentence you have never read, in a German older than your teacher’s, and he closes his eyes at the third word and does not open them until you are finished.'
          ], { next: 'Yira recites the rest of the 1891 letter from memory; Axel has to decide how much to tell her.' }),
          O('who', 'Ask who you were', 'Wer war ich?', 'Who was I?', [
            '“{Wer war ich?|Who was I?}” you ask. He folds the letter along its old creases, very carefully, as if it might still feel it.',
            '“{Das erzähle ich Ihnen bei Sonnenaufgang,|I’ll tell you at sunrise,}” he says. “{Wenn Sie dann noch fragen wollen.|If you still want to ask by then.}”'
          ], { next: 'Axel promises to tell Yira at sunrise who wrote the letter; the chapter is the night of waiting.' }),
          O('finish', 'Finish the coat and send him off', 'Ihr Mantel ist fertig.', 'Your coat is ready.', [
            'You tie off the thread, bite it, and hold the coat out to him. “{Ihr Mantel ist fertig.|Your coat is ready.}”',
            'He doesn’t take it. “{Dann komme ich morgen wieder,|Then I’ll come back tomorrow,}” he says. “{Mit einem neuen Riss.|With a new tear.}”'
          ], { next: 'Axel keeps returning to the atelier with deliberately torn clothes; Yira pretends not to notice.' })
        ] }
    ]],
    abteil: [[
      { after: 16, replace: 1, prompt: 'The first memory is gone. He asks what’s wrong.',
        options: [
          O('ask', 'Ask him to tell it again', 'Erzähl mir noch mal, wie wir uns kennengelernt haben.', 'Tell me again how we met.', [], { main: true }),
          O('hide', 'Keep playing the game', 'Nichts. Spiel weiter.', 'Nothing. Keep playing.', [
            '“{Nichts. Spiel weiter,|Nothing. Keep playing,}” you say, and smile like a stranger. It is a terrible smile.',
            '“{Du lügst schlechter als eine Fremde,|You lie worse than a stranger,}” he says. The game falls off his face like a coat off a hook. You give in. “{Erzähl mir, wie wir uns kennengelernt haben.|Tell me how we met.}”'
          ]),
          O('truth', 'Tell him straight', 'Ich habe etwas vergessen. Etwas Wichtiges.', 'I’ve forgotten something. Something important.', [
            '“{Ich habe etwas vergessen,|I’ve forgotten something,}” you say. “{Etwas Wichtiges.|Something important.}”',
            '“{Was?|What?}” “{Dich. Den Anfang.|You. The beginning.}” You make yourself hold his eyes. “{Erzähl ihn mir noch mal.|Tell it to me again.}”'
          ])
        ],
        own: ['He listens to what you say, and to what you don’t, and understands the second part first.'] },
      { after: 33, end: true, prompt: 'He looks at you like a stranger. “Do we know each other?”',
        options: [
          O('play', 'Play along', 'Noch nicht. Aber Sie lernen mich gerade kennen.', 'Not yet. But you’re getting to know me right now.', [
            '“{Noch nicht,|Not yet,}” you say, and sit up, and hold out your hand. “{Aber Sie lernen mich gerade kennen.|But you’re getting to know me right now.}”',
            'He takes your hand. His thumb finds the centre of your palm without being told where it is.'
          ], { next: 'Yira courts Axel all over again between Prague and Vienna while his body remembers what his mind does not.' }),
          O('menu', 'Show him the menu', 'Lesen Sie das. Sie haben es selbst geschrieben.', 'Read this. You wrote it yourself.', [
            'You take the folded menu from your jacket and hold it out. “{Lesen Sie das.|Read this.}” Then: “{Sie haben es selbst geschrieben.|You wrote it yourself.}”',
            'He unfolds it. He reads his own careful hand. His face does not change, but his fingers start to shake.'
          ], { next: 'Axel reads the list of memories in his own handwriting and has to trust a stranger who knows him.' }),
          O('name', 'Say his name', 'Du bist Axel. Ich bin Yira. Und jemand stiehlt uns.', 'You’re Axel. I’m Yira. And someone is stealing us.', [
            '“{Du bist Axel,|You’re Axel,}” you say. “{Ich bin Yira.|I’m Yira.}” And, because it is true and because the shadow is back on the frosted glass: “{Und jemand stiehlt uns.|And someone is stealing us.}”',
            'In the corridor, the shadow stops.'
          ], { next: 'Yira, the only one who still remembers, has to catch the thief on the train before Vienna.' })
        ] }
    ]],
    stimme: [[
      { after: 18, replace: 3, prompt: '“What do you look like?” he asks through the wall.',
        options: [
          O('rule', 'Refuse and make a rule', 'Nein. Das ist gegen die Regeln.', 'No. That’s against the rules.', [], { main: true }),
          O('first', 'Make him go first', 'Du zuerst.', 'You first.', [
            '“{Du zuerst,|You first,}” you say.',
            'A pause. “{Groß. Müde. Zu alt für dieses Hotel.|Tall. Tired. Too old for this hotel.}” You smile at the wallpaper. “{Gut. Mehr will ich nicht wissen. Kein Licht. Wir reden nur, solange der Strom weg ist.|Good. I don’t want to know more. No light. We only talk while the power is out.}”'
          ]),
          O('door', 'Dare him to open the door', 'Mach die Tür auf und finde es heraus.', 'Open the door and find out.', [
            '“{Mach die Tür auf und finde es heraus,|Open the door and find out,}” you say, and regret it, and don’t.',
            '“{Nein,|No,}” he says, so fast it surprises you both. “{Wenn ich dich sehe, kann ich nie wieder senden, ohne an dein Gesicht zu denken.|If I see you, I can never broadcast again without thinking of your face.}” “{Dann kein Licht,|Then no light,}” you say. “{Wir reden nur, solange der Strom weg ist.|We only talk while the power is out.}”'
          ])
        ],
        own: ['He laughs, low, through the plaster. Before he can push, you add the only rule that matters: “{Kein Licht. Wir reden nur, solange der Strom weg ist.|No light. We only talk while the power is out.}”'] },
      { after: 33, end: true, prompt: '“Say that again,” he says. “But quieter.”',
        options: [
          O('again', 'Say it again, quieter', 'Weil du der Einzige bist, der dann wach ist.', 'Because you’re the only one awake then.', [
            'You put your mouth almost against the plaster. “{Weil du der Einzige bist, der dann wach ist,|Because you’re the only one awake then,}” you whisper.',
            'On the other side of the wall, something heavy and careful rests against the same spot. You would swear it is his forehead.'
          ], { next: 'The power stays out until dawn; they talk through the wall all night and nearly break the no-light rule.' }),
          O('come', 'Invite him over, in the dark', 'Komm rüber. Ohne Licht.', 'Come over. Without the light.', [
            '“{Komm rüber,|Come over,}” you say. “{Ohne Licht.|Without the light.}”',
            'Silence. Then a door opens in the corridor, very quietly, and footsteps stop outside yours, and he knocks once, and waits for you to decide.'
          ], { next: 'They meet in total darkness and keep the rule: no light, only voices and hands.' }),
          O('radio', 'Make him wait for tomorrow’s show', 'Morgen. Im Radio. Wenn du dich traust.', 'Tomorrow. On the radio. If you dare.', [
            '“{Morgen,|Tomorrow,}” you say. “{Im Radio. Wenn du dich traust.|On the radio. If you dare.}”',
            'He laughs, the real one. “{Dann spiele ich zwei Stunden Schlager,|Then I’ll play two hours of Schlager,}” he says, “{nur für dich.|just for you.}”'
          ], { next: 'The next night’s broadcast: Axel says on air what he would not say through the wall.' })
        ] }
    ]],
    idee: [[
      { after: 25, replace: 3, prompt: 'His mother has produced a 260-year-old engagement contract. What do you do?',
        options: [
          O('tease', 'Tease him about “insurance”', 'Versicherungen. Etwas Langweiliges.', 'Insurance. Something boring.', [], { main: true }),
          O('sign', 'Ask where to sign', 'Wo soll ich unterschreiben?', 'Where do I sign?', [
            '“{Wo soll ich unterschreiben?|Where do I sign?}” you ask Ingrid, sweetly. Her eyebrows rise by exactly one millimetre, which you suspect is the highest compliment she gives.',
            '“{Yira,|Yira,}” says Axel. “{Das ist ein echter Vertrag.|This is a real contract.}” “{Und ich bin eine echte Verlobte,|And I’m a real fiancée,}” you say, and take his hand. “{Für drei Tage.|For three days.}” He holds on rather tightly.'
          ]),
          O('small', 'Ask about the small print', 'Frau König, was steht im Kleingedruckten?', 'Mrs König, what does the small print say?', [
            '“{Frau König, was steht im Kleingedruckten?|Mrs König, what does the small print say?}” you ask. Ingrid looks at you properly for the first time. “{Endlich jemand, der Verträge liest.|Finally someone who reads contracts.}”',
            'She taps a line with one fingernail. “{Paragraf drei: Er frühstückt jeden Sonntag mit seiner Mutter.|Clause three: he has breakfast with his mother every Sunday.}” “{Mutter,|Mother,}” says Axel. You take his hand, mostly to stop him leaving.'
          ])
        ],
        own: ['Ingrid looks at you as if you have just passed a test she did not tell you she was setting. Axel looks at you as if you have just walked into traffic for him. You take his hand.'] },
      { after: 32, end: true, prompt: 'Ingrid holds out the fountain pen.',
        options: [
          O('pen', 'Take the pen', 'Gib mir den Füller.', 'Give me the pen.', [
            '“{Gib mir den Füller,|Give me the pen,}” you say. Ingrid gives it to you as if handing over a sword.',
            'Axel’s hand closes over yours before the nib touches the paper. “{Nicht für drei Tage,|Not for three days,}” he says. “{Wenn, dann richtig.|If we do it, we do it properly.}”'
          ], { next: 'The contract is half-signed; Yira and Axel have to agree on what they actually want before the wedding ends.' }),
          O('waltz', 'Dance first', 'Nach dem Walzer.', 'After the waltz.', [
            '“{Nach dem Walzer,|After the waltz,}” you tell Ingrid, and pull your fake fiancé onto the terrace.',
            'He dances like someone who learned it when it was new. “{Sie retten mich,|You’re rescuing me,}” he murmurs. “{Noch nicht,|Not yet,}” you say.'
          ], { next: 'A waltz that becomes a negotiation; the family watches; the contract waits on the table.' }),
          O('story', 'Demand the whole story', 'Erst will ich die ganze Geschichte hören.', 'First I want to hear the whole story.', [
            '“{Erst will ich die ganze Geschichte hören,|First I want to hear the whole story,}” you say.',
            'Ingrid smiles for the first time all evening. “{Endlich,|Finally,}” she says, and pulls out a chair.'
          ], { next: 'Ingrid tells Yira about 1764 while Axel suffers; Yira learns why he never signed.' })
        ] }
    ]],
    vorstellung: [[
      { after: 19, replace: 1, prompt: 'The building wants a truth. Which one do you give it first?',
        options: [
          O('cabinet', 'Confess the stolen cabinet', 'Ich hab dein Kabinett gestohlen.', 'I stole your cabinet.', [], { main: true }),
          O('hate', 'Admit you don’t hate him', 'Ich hasse dich nicht.', 'I don’t hate you.', [
            'You turn back to him. You put your hands on your hips, which is a mistake, because your costume is mostly sequins and conviction. “{Gut. Dann sag ich sie. Ich hasse dich nicht.|Fine. Then I’ll say it. I don’t hate you.}”'
          ]),
          O('munich', 'Admit his trick was better', 'Dein Trick in München war besser als meiner.', 'Your trick in Munich was better than mine.', [
            'You turn back to him and lift your chin, because if you are going to say it you will say it like a headliner. “{Gut. Dann sag ich sie. Dein Trick in München war besser als meiner.|Fine. Then I’ll say it. Your trick in Munich was better than mine.}”'
          ])
        ],
        own: ['You turn back to him and say it to his face, and to eleven hundred strangers, in your own words.'] },
      { after: 33, end: true, prompt: 'The lock clicks once. The building is waiting.',
        options: [
          O('first', 'Tell your truth first', 'Der Teil, in dem ich dich gehasst habe.', 'The part where I hated you.', [
            '“{Der Teil, in dem ich dich gehasst habe,|The part where I hated you,}” you say, before he can. “{Der war gespielt.|That part was an act.}”',
            'Somewhere in the dark, the first door unlocks.'
          ], { next: 'One door opens; the building demands his truth before the rest will.' }),
          O('him', 'Make him go first', 'Sag du es zuerst. Du bist älter.', 'You say it first. You’re older.', [
            '“{Sag du es zuerst,|You say it first,}” you tell him. “{Du bist älter.|You’re older.}”',
            'The gallery laughs. The chandeliers laugh. He doesn’t. “{Viel älter,|Much older,}” he says quietly, and begins.'
          ], { next: 'Axel tells the whole truth in front of eleven hundred people, starting with how old he is.' }),
          O('trick', 'Finish the trick together', 'Erst holen wir sie zurück. Zusammen.', 'First we bring her back. Together.', [
            '“{Erst holen wir sie zurück,|First we bring her back,}” you say, nodding at the empty air where the woman from the front row should be. “{Zusammen.|Together.}”',
            'He holds out his hand, palm up, the way partners do at the end of an act. You have never once taken it on stage.'
          ], { next: 'Rivals perform one illusion together to bring back the vanished woman; the truth comes out mid-trick.' })
        ] }
    ]]
  };
})(typeof window !== 'undefined' ? window : globalThis);
