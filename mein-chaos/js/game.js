/* Mein Chaos — Ewig Dein: the playable Berlin series. Engine + local sample episodes 1–3.
   Text markup: {German|English} renders as German dialogue with tap-to-reveal English.
   Player-facing text never mentions anything supernatural before discovery. */
(function (g) {
  'use strict';
  const MC = g.MC; const U = MC.U;
  const GM = MC.GM = {};

  GM.SEASON1 = [
    'The man upstairs', 'The rental complaint', 'Breakfast', 'A coffee order gone wrong', 'The first real argument',
    'The Bathroom Bestie', 'Berlin After Midnight', 'Who the F*** Is Vanessa?', 'The locked basement', 'The photograph',
    'Tinder disaster', 'The missing coat', 'A second phone', 'Sunday dinner', 'The argument over du',
    'An old portrait', 'The almost-kiss', 'The witness', 'Midnight testimony', 'The revelation',
    'The family bargain', 'The return ticket', 'A first kiss', 'The visitor from Hamburg', 'A vote before dawn'
  ];
  GM.LOCAL_EPISODES = 3;
  GM.CLUES = {
    access_log: { title: 'Keypad access log', text: 'The door code was changed today at 21:14, from inside the building.' },
    receipt: { title: 'Original booking receipt', text: 'The header says Wohnung 4. The check-in instructions say Wohnung 4B. €89 per night.' },
    floorplan: { title: 'Floor plan by the door', text: 'The evacuation plan shows a 4 and a 4B. On the plan, 4B sits exactly behind your wardrobe wall.' },
    voice: { title: 'A voice in the wardrobe', text: 'A woman whispered: “Bitte nicht die Polizei.” (Please, not the police.)' },
    chair: { title: 'The chair moved', text: 'The chair you wedged against the wardrobe has shifted two inches toward the room.' },
    note4b: { title: 'Note: “4B”', text: 'A folded note under the wardrobe door. Two characters in pencil: 4B.' },
    price: { title: 'Two prices', text: 'The agency’s system shows Wohnung 4 at €119 a night. Your receipt shows 4B at €89. Someone booked you into a flat that “does not exist”.' },
    namecard: { title: 'The name card', text: 'Ingrid set a place card reading “Frau Villaman”. You only ever told her your first name.' },
    envelope: { title: 'Intercepted invitation', text: 'An envelope addressed “Für die Dame in Nummer 4”, in old-fashioned handwriting, sealed with wax.' },
    pipes: { title: '“Probably the pipes”', text: 'Axel listened at the wardrobe at 03:11 and said it was probably the pipes. He did not look like he believed it.' }
  };
  GM.CONTACTS = {
    axel_game: { name: 'Axel König', note: 'The man upstairs' },
    ingrid: { name: 'Ingrid König', note: 'Building, second floor' },
    agency: { name: 'Spree Stays (rental agency)', note: 'Hotline 08:00–20:00' },
    lena: { name: 'Lena', note: 'Met in a club bathroom' },
    vanessa: { name: 'Vanessa', note: '' }
  };

  /* ---------- slots ---------- */
  GM.newSlot = function (state, name) {
    const n = state.game.slots.length + 1;
    const slot = { id: U.uid('save'), name: name || 'Berlin · Save ' + n, created: U.now(), updated: U.now(), ep: 1, node: 'e1_door',
      flags: {}, clues: [], notes: {}, contacts: [], knows: { yira: [], axel: [], ingrid: [] }, promises: [], location: 'Outside the building, Berlin', time: '23:47',
      stage: 'strangers', duOffered: false, pending: [], log: [], history: [], recapSeen: true, missed: [] };
    state.game.slots.unshift(slot); state.game.active = slot.id; return slot;
  };
  GM.active = (state) => state.game.slots.find((s) => s.id === state.game.active) || null;
  GM.snapshot = (slot) => { const c = U.clone(slot); delete c.history; return c; };
  GM.addClue = (slot, id) => { if (slot.clues.indexOf(id) < 0) { slot.clues.push(id); return true; } return false; };
  GM.addContact = (slot, id) => { if (slot.contacts.indexOf(id) < 0) slot.contacts.push(id); };
  GM.know = (slot, who, fact) => { slot.knows[who] = slot.knows[who] || []; if (slot.knows[who].indexOf(fact) < 0) slot.knows[who].push(fact); };
  GM.pend = (slot, id, text) => { if (!slot.pending.find((p) => p.id === id)) slot.pending.push({ id: id, text: text }); };
  GM.unpend = (slot, id) => { slot.pending = slot.pending.filter((p) => p.id !== id); };
  GM.promise = (slot, who, text) => { slot.promises.push({ who: who, text: text, kept: null }); };

  /* ---------- nodes ---------- */
  const N = GM.NODES = {};
  const go = (id) => () => id;

  N.e1_door = {
    ep: 1, place: 'Outside the building, Berlin', time: '23:47',
    text: () => [
      'Berlin, 23:47. Rain trickles down the inside of your sleeve. Your suitcase has three functioning wheels. Your phone has 6% battery. The keypad outside your rental apartment has rejected the same six digits four times.',
      'On the fifth attempt a voice behind you says, “{Wenn Sie noch einmal auf die Klingel drücken, lernt meine Mutter Sie vor mir kennen.|If you press the bell one more time, my mother will meet you before I do.}”',
      'A tall man in a dark wool coat leans past you and points to a second panel. “{Das ist das Tastenfeld. Brauchen Sie Hilfe?|That’s the keypad. Do you need help?}”',
      'The intercom crackles. A woman says, “{Axel? Wer ist die Frau?|Axel? Who is the woman?}”',
      'For the first time, he looks genuinely alarmed.'
    ],
    choices: () => [
      { id: 'help', label: 'Ask for help', de: 'Ja, bitte. Der Code funktioniert nicht.', en: 'Yes, please. The code doesn’t work.', next: go('e1_help') },
      { id: 'intercom', label: 'Answer the intercom', de: 'Guten Abend. Ich bin Yira.', en: 'Good evening. I’m Yira.', next: go('e1_intercom') },
      { id: 'tease', label: 'Tease him', de: 'Haben Sie Angst vor Ihrer Mutter?', en: 'Are you afraid of your mother?', next: go('e1_tease') },
      { id: 'inspect', label: 'Inspect the booking', de: '', en: 'Check the confirmation on your phone.', next: go('e1_inspect') }
    ],
    inspect: [
      { id: 'keypad', label: 'The keypad', text: 'Brushed steel, a small display, a red LED that blinks twice every time you fail. Somebody has scratched a tiny “B” next to the 4 key.' },
      { id: 'suitcase', label: 'Your suitcase', text: 'Three wheels. The fourth is somewhere at BER, or in your heart. It lists to the left like it has opinions.' },
      { id: 'phone', label: 'Your phone', text: '6%. Your booking confirmation is still open. Your charger is in the suitcase, under everything.' }
    ],
    free: [
      { keys: ['hilfe', 'help', 'code', 'funktioniert', 'kaputt', 'broken', 'ja bitte', 'yes please'], choice: 'help' },
      { keys: ['guten abend', 'hallo', 'hello', 'ich bin', 'intercom', 'gegensprechanlage', 'mein name'], choice: 'intercom' },
      { keys: ['angst', 'mutter', 'mother', 'scared', 'afraid', 'mama'], choice: 'tease' },
      { keys: ['buchung', 'booking', 'bestatigung', 'confirmation', 'email', 'reservation', 'reservierung'], choice: 'inspect' },
      { keys: ['hotel', 'taxi', 'leave', 'weg', 'gehen'], say: 'You consider a hotel. Your phone, at 6%, considers it for you and dims the screen. The man in the coat waits, politely, as if he has all the time in the world.' }
    ]
  };
  N.e1_help = {
    ep: 1, place: 'Front door', time: '23:49',
    enter: (s) => { GM.addClue(s, 'access_log'); GM.know(s, 'axel', 'yira_code_problem'); },
    text: () => [
      'He holds out a hand for your phone, then stops and waits until you offer it. He reads the code, types it with one gloved finger. Red light.',
      'He frowns, presses something on the panel and a tiny menu scrolls past. “{Der Code wurde heute geändert. Um 21:14 Uhr. Von innen.|The code was changed today. At 21:14. From inside.}”',
      'He says it like a man reading a weather report, but his jaw tightens. He types a second code from memory and the door clicks open.',
      '“{Meine Familie verwaltet das Haus. Ich kläre das morgen.|My family manages the building. I’ll sort it out tomorrow.}”',
      'You have just gained something useful: a timestamp that someone in the building did not want you to have.'
    ],
    auto: 'e1_stairs'
  };
  N.e1_intercom = {
    ep: 1, place: 'Front door', time: '23:49',
    enter: (s) => { GM.addContact(s, 'ingrid'); s.flags.ingridInvite = true; GM.know(s, 'ingrid', 'yira_first_name'); GM.pend(s, 'breakfast', 'Breakfast with Ingrid, 09:00, second floor'); },
    text: () => [
      'You lean toward the grille. “{Guten Abend. Ich bin Yira.|Good evening. I’m Yira.}”',
      'A pause long enough to be a judgement. Then the voice warms by exactly one degree. “{Yira. Wie hübsch. Sie sind die neue Mieterin von Nummer vier. Frühstück um neun, bei mir. Axel bringt Sie hoch.|Yira. How pretty. You’re the new tenant in number four. Breakfast at nine, at mine. Axel will bring you up.}”',
      '“{Mutter, sie ist gerade erst—|Mother, she has only just—}”',
      'Click. The door buzzes open. The man beside you closes his eyes briefly, like someone who has just watched a vase fall in slow motion.',
      '“{Sie haben gerade eine Einladung angenommen, die man nicht ablehnen kann.|You’ve just accepted an invitation that cannot be declined.}”'
    ],
    auto: 'e1_stairs'
  };
  N.e1_tease = {
    ep: 1, place: 'Front door', time: '23:49',
    enter: (s) => { s.flags.jokeMother = true; GM.know(s, 'axel', 'joke_mother'); },
    text: () => [
      '“{Haben Sie Angst vor Ihrer Mutter?|Are you afraid of your mother?}”',
      'He laughs. It surprises him more than you: a short, real sound, quickly put away. “{Sie nicht? Sie haben sie noch nicht kennengelernt.|You’re not? You haven’t met her yet.}”',
      'Into the intercom, in a completely different voice, he says, “{Eine neue Mieterin, Mutter. Geh schlafen.|A new tenant, Mother. Go to sleep.}” The intercom says nothing in a way that sounds like an argument postponed.',
      'He types a code from memory and holds the door. As you pass, he murmurs, “{Das bleibt unter uns.|That stays between us.}”',
      'You have a private joke with a stranger. It feels like it will come back.'
    ],
    auto: 'e1_stairs'
  };
  N.e1_inspect = {
    ep: 1, place: 'Front door', time: '23:49',
    enter: (s) => { GM.addClue(s, 'receipt'); GM.addContact(s, 'agency'); GM.pend(s, 'complaint', 'Complaint call to the rental agency (opens 08:00)'); s.flags.receipt = true; },
    text: () => [
      'You shield the phone from the rain and scroll. The header of the confirmation says {Wohnung 4|Apartment 4}. The check-in instructions, three screens down, say {Wohnung 4B|Apartment 4B}. Same address, same name, €89 a night.',
      'The man reads over your shoulder without asking, then seems to realise and steps back half a pace. His face does something very still.',
      '“{4B gibt es nicht.|There is no 4B.}”',
      'You screenshot the receipt before the battery can argue. The agency hotline opens at eight. He types a code and the door clicks. “{Gehen Sie mit dem Beleg morgen nicht zur Hausverwaltung. Rufen Sie die Agentur an.|Don’t take that receipt to the building management tomorrow. Call the agency.}”',
      'It is an odd thing to say. You file it away.'
    ],
    auto: 'e1_stairs'
  };
  N.e1_stairs = {
    ep: 1, place: 'Stairwell', time: '23:53',
    text: (s) => {
      const p = ['The stairwell smells of rain, old wood and somebody’s expensive candle. The light timer clicks off every thirty seconds, and he touches the switch each time before you can reach for it.'];
      p.push('At the first landing he glances at your suitcase, then at you. “{Darf ich?|May I?}” He waits for an answer.');
      if (s.flags.ingridInvite) p.push('“{Um neun. Sie wird Ihnen Fragen stellen. Antworten Sie kurz.|At nine. She will ask you questions. Answer briefly.}”');
      if (s.flags.jokeMother) p.push('He is still, very faintly, amused.');
      p.push('Number four is on the third floor. There is a key in a lockbox, which works on the first try, which feels like a personal insult after the keypad. He does not come in. “{Ich wohne oben. Ganz oben.|I live upstairs. Right at the top.}”');
      return p;
    },
    choices: () => [
      { id: 'thank', label: 'Thank him', de: 'Vielen Dank. Wirklich.', en: 'Thank you very much. Really.', next: (s) => { GM.know(s, 'axel', 'yira_grateful'); s.flags.thanked = true; return 'e1_goodnight'; } },
      { id: 'name', label: 'Ask his name', de: 'Wie heißen Sie eigentlich?', en: 'What’s your name, actually?', next: (s) => { s.flags.askedName = true; GM.addContact(s, 'axel_game'); s.flags.card = true; return 'e1_goodnight'; } },
      { id: 'tea', label: 'Offer him tea', de: 'Möchten Sie einen Tee?', en: 'Would you like some tea?', next: (s) => { s.flags.offeredTea = true; GM.addContact(s, 'axel_game'); s.flags.card = true; return 'e1_goodnight'; } },
      { id: 'close', label: 'Just close the door', de: '', en: 'Nod, and close the door.', next: go('e1_flat') }
    ],
    free: [
      { keys: ['danke', 'thank', 'thanks'], choice: 'thank' },
      { keys: ['name', 'heissen', 'wer sind', 'who are you'], choice: 'name' },
      { keys: ['tee', 'tea', 'kaffee', 'coffee', 'trinken', 'drink', 'reinkommen', 'come in'], choice: 'tea' },
      { keys: ['ja', 'yes', 'gern', 'bitte'], say: 'He lifts the suitcase as if it weighs nothing, which is unreasonable, because it weighs a great deal. The broken wheel spins uselessly in the air.' },
      { keys: ['nein', 'no', 'selbst', 'myself'], say: '“{Natürlich.|Of course.}” He steps aside and lets you drag it, step by step, and pretends not to notice when it hits every single stair.' }
    ]
  };
  N.e1_goodnight = {
    ep: 1, place: 'Door of number 4', time: '23:56',
    text: (s) => {
      const p = [];
      if (s.flags.thanked) p.push('“{Gern geschehen, Frau…?|You’re welcome, Ms…?}” He leaves the gap for your surname. You give it. “{Frau Villaman. Gute Nacht.|Ms Villaman. Good night.}”');
      if (s.flags.askedName) p.push('“{König. Axel König.|König. Axel König.}” He produces a card from his coat: just a name and a number, heavy paper, no job title. “{Falls die Tür Sie wieder nicht mag.|In case the door dislikes you again.}”');
      if (s.flags.offeredTea) p.push('Something crosses his face, quick and private. “{Danke. Ich trinke keinen Tee um Mitternacht. Prinzipiell.|Thank you. I don’t drink tea at midnight. On principle.}” He hands you a card with a name, Axel König, and a number. “{Aber falls Sie etwas brauchen.|But in case you need anything.}”');
      p.push('His footsteps go up. They are very quiet for a man that size.');
      return p;
    },
    enter: (s) => { if (s.flags.thanked) GM.know(s, 'axel', 'yira_surname'); },
    auto: 'e1_flat'
  };
  N.e1_flat = {
    ep: 1, place: 'Wohnung 4', time: '00:04',
    text: (s) => [
      'The apartment is what the photos promised if the photos had been taken by someone who loved you. High ceilings, a radiator that knocks like a polite neighbour, a velvet sofa in a colour best described as “bruise”.',
      'You plug in your phone. 7%. The bedroom has a bed, a lamp and an enormous dark wardrobe, older than everything else in the room, locked, with no key.',
      'By the front door hangs a framed evacuation plan.' + (s.flags.receipt ? ' You look at it twice because of the receipt in your pocket.' : '')
    ],
    inspect: [
      { id: 'plan', label: 'Evacuation plan', text: 'Third floor: 3, 4, 4B. On the plan, 4B sits exactly behind your bedroom wall. Behind the wardrobe.', clue: 'floorplan' },
      { id: 'wardrobe', label: 'The wardrobe', text: 'Oak, carved, cold to the touch. The keyhole is clean, as if it was used recently. It does not budge.' },
      { id: 'window', label: 'The window', text: 'Rain over the courtyard. Opposite, on the top floor, one window is lit. A tall shape stands in it for a moment and then the light goes out.' },
      { id: 'fridge', label: 'The fridge', text: 'A welcome note from the agency, a bottle of water and an unopened jar of mustard with a sticky note: “Nicht anfassen. –V.” (Don’t touch. –V.)' }
    ],
    choices: () => [{ id: 'sleep', label: 'Go to bed', de: '', en: 'Turn off the lamp and sleep.', next: go('e1_knock') }],
    free: [{ keys: ['schlafen', 'sleep', 'bett', 'bed', 'lampe'], choice: 'sleep' }, { keys: ['senf', 'mustard', 'eat', 'essen'], say: 'You do not touch the mustard. You have known it for thirty seconds and you already respect it.' }]
  };
  N.e1_knock = {
    ep: 1, place: 'Wohnung 4, bedroom', time: '03:11',
    text: () => [
      '03:11. You wake without knowing why. The rain has stopped. The radiator is silent.',
      'Then: three knocks. Measured. Patient. From inside the locked wardrobe.',
      'Silence. You hold your breath long enough to wonder whether you dreamed it.',
      'One more knock. Softer. As if whoever is in there is also trying not to wake anyone.'
    ],
    choices: (s) => {
      const c = [{ id: 'investigate', label: 'Investigate', de: 'Hallo? Ist da jemand?', en: 'Hello? Is someone there?', next: (x) => { x.flags.wardrobe = 'investigate'; GM.addClue(x, 'voice'); GM.know(x, 'yira', 'someone_in_4b'); return 'e1_end'; } }];
      if (s.flags.card) c.push({ id: 'call', label: 'Text Axel', de: 'Entschuldigung. Hier klopft etwas im Schrank.', en: 'Sorry. Something is knocking in the wardrobe here.', next: (x) => { x.flags.wardrobe = 'axel'; GM.addClue(x, 'pipes'); GM.promise(x, 'axel', 'Find the wardrobe key by this evening'); GM.know(x, 'axel', 'knocking'); return 'e1_end'; } });
      else c.push({ id: 'upstairs', label: 'Go upstairs for help', de: '', en: 'Climb to the top floor and knock.', next: (x) => { x.flags.wardrobe = 'axel'; GM.addContact(x, 'axel_game'); GM.addClue(x, 'pipes'); GM.promise(x, 'axel', 'Find the wardrobe key by this evening'); GM.know(x, 'axel', 'knocking'); return 'e1_end'; } });
      c.push({ id: 'barricade', label: 'Barricade it', de: '', en: 'Wedge a chair under the handle.', next: (x) => { x.flags.wardrobe = 'barricade'; GM.addClue(x, 'chair'); return 'e1_end'; } });
      c.push({ id: 'ignore', label: 'Pretend to sleep', de: '', en: 'Pull the duvet over your head.', next: (x) => { x.flags.wardrobe = 'ignore'; GM.addClue(x, 'note4b'); return 'e1_end'; } });
      return c;
    },
    free: [
      { keys: ['hallo', 'hello', 'wer ist da', 'who', 'jemand', 'open', 'offnen', 'aufmachen'], choice: 'investigate' },
      { keys: ['axel', 'nachricht', 'text', 'call', 'anrufen', 'upstairs', 'oben', 'hilfe'], choice: (s) => (s.flags.card ? 'call' : 'upstairs') },
      { keys: ['stuhl', 'chair', 'barricade', 'block'], choice: 'barricade' },
      { keys: ['schlafen', 'sleep', 'ignore', 'ignorieren', 'decke', 'duvet'], choice: 'ignore' },
      { keys: ['polizei', 'police', '110'], say: 'Your thumb hovers over the keypad. 9% battery. Before you dial, a whisper comes through the wood, very close: “{Bitte nicht.|Please don’t.}” Then nothing.', clue: 'voice' }
    ]
  };
  N.e1_end = {
    ep: 1, end: true, place: 'Wohnung 4', time: '03:14',
    text: (s) => {
      const w = s.flags.wardrobe;
      if (w === 'investigate') return ['“{Hallo? Ist da jemand?|Hello? Is someone there?}”', 'A breath on the other side of the wood. Then a woman’s whisper, so close it must be pressed to the door: “{Bitte nicht die Polizei.|Please, not the police.}”', 'Footsteps, going away. Away into a wall that should be solid.', 'End of Episode 1.'];
      if (w === 'axel') return ['He answers in under a minute and is at your door in under two, fully dressed at three in the morning, which you decide not to think about yet.', 'He listens at the wardrobe with his whole body. Nothing. “{Wahrscheinlich die Rohre.|Probably the pipes.}” He doesn’t look like a man who believes in pipes.', '“{Ich besorge den Schlüssel. Bis heute Abend. Versprochen.|I’ll get the key. By this evening. Promise.}”', 'End of Episode 1.'];
      if (w === 'barricade') return ['You wedge the chair under the handle and sit on the bed with your phone like a weapon. No more knocks. Around five, you fall asleep sitting up.', 'End of Episode 1.'];
      return ['You pull the duvet over your head. Something slides across the wardrobe floor, papery and quiet. Then nothing, until morning.', 'End of Episode 1.'];
    },
    choices: () => [{ id: 'next', label: 'Continue to Episode 2', de: '', en: 'Morning.', next: (s) => { s.ep = 2; return 'e2_morning'; } }]
  };

  /* ---------- Episode 2: The rental complaint ---------- */
  N.e2_morning = {
    ep: 2, place: 'Wohnung 4', time: '07:58',
    text: (s) => {
      const p = ['07:58. Daylight makes the apartment look innocent. It isn’t fooling anyone.'];
      if (s.flags.wardrobe === 'barricade') p.push('The chair is still under the wardrobe handle. It has moved two inches toward the room.');
      if (s.flags.wardrobe === 'ignore') p.push('Under the wardrobe door sticks a folded scrap of paper. Two characters in pencil: 4B.');
      if (s.flags.wardrobe === 'investigate') p.push('You did not sleep much. You keep hearing that whisper. Please, not the police.');
      if (s.flags.wardrobe === 'axel') p.push('Your phone shows a message from 06:40: “{Schlüssel gefunden? Noch nicht. Ich arbeite dran. –A.|Found the key? Not yet. Working on it. –A.}”');
      p.push(s.flags.receipt ? 'At 08:00 exactly you call the agency with the receipt in front of you.' : 'At 08:00 you call the agency. Your confirmation is still open on your phone, and this time you read it properly: the header says 4, the instructions say 4B.');
      p.push('Hold music: a pan-flute cover of a song you used to like. Then: “{Spree Stays, Kundenservice, Sie sprechen mit Frau Brandt. Wie kann ich Ihnen helfen?|Spree Stays, customer service, you’re speaking with Ms Brandt. How can I help?}”');
      return p;
    },
    enter: (s) => { GM.addContact(s, 'agency'); GM.addClue(s, 'receipt'); GM.unpend(s, 'complaint'); if (s.flags.wardrobe === 'ignore') GM.addClue(s, 'note4b'); if (s.flags.wardrobe === 'barricade') GM.addClue(s, 'chair'); },
    choices: () => [
      { id: 'number', label: 'Give your booking number', de: 'Meine Buchungsnummer ist vier, sieben, elf, dreiundneunzig.', en: 'My booking number is 4-7-11-93.', next: go('e2_agent') },
      { id: 'complain', label: 'State the problem', de: 'Der Code funktioniert nicht und die Wohnung ist falsch.', en: 'The code doesn’t work and the apartment is wrong.', next: go('e2_agent') },
      { id: 'ask4b', label: 'Ask about 4B', de: 'Gibt es eine Wohnung 4B?', en: 'Is there an apartment 4B?', next: go('e2_agent') }
    ],
    free: [{ keys: ['nummer', 'number', 'vier', 'sieben', 'elf', 'dreiundneunzig', '4711', '93'], choice: 'number' }, { keys: ['4b', 'vier b'], choice: 'ask4b' }, { keys: ['code', 'problem', 'falsch', 'wrong', 'beschwerde', 'complain'], choice: 'complain' }]
  };
  N.e2_agent = {
    ep: 2, place: 'On the phone', time: '08:06',
    enter: (s) => { GM.addClue(s, 'price'); },
    text: () => [
      'Keys clatter. “{Ich sehe Ihre Buchung. Wohnung vier, hundertneunzehn Euro pro Nacht, vier Nächte.|I can see your booking. Apartment four, a hundred and nineteen euros a night, four nights.}”',
      'You read her the receipt: 4B, eighty-nine euros. A long pause.',
      '“{Eine Wohnung 4B existiert in unserem System nicht. Hat es nie gegeben.|An apartment 4B doesn’t exist in our system. There never was one.}”',
      'You have now been charged for a flat that is not yours and booked into one that does not exist. You are beginning to collect numbers like evidence. Which, it turns out, they are.'
    ],
    choices: () => [
      { id: 'refund', label: 'Ask for the difference back', de: 'Ich möchte die Differenz zurück. Das sind dreißig Euro pro Nacht.', en: 'I’d like the difference back. That’s thirty euros a night.', next: (s) => { s.flags.refund = true; return 'e2_after'; } },
      { id: 'who', label: 'Ask who changed the booking', de: 'Wer hat die Buchung geändert?', en: 'Who changed the booking?', next: (s) => { s.flags.askedWho = true; return 'e2_after'; } },
      { id: 'email', label: 'Ask for it in writing', de: 'Können Sie mir das bitte per E-Mail schicken?', en: 'Could you email me that, please?', next: (s) => { s.flags.emailProof = true; return 'e2_after'; } }
    ],
    free: [{ keys: ['geld', 'money', 'zuruck', 'refund', 'differenz', 'dreissig', 'thirty'], choice: 'refund' }, { keys: ['wer', 'who', 'geandert', 'changed'], choice: 'who' }, { keys: ['email', 'e mail', 'schriftlich', 'writing'], choice: 'email' }]
  };
  N.e2_after = {
    ep: 2, end: true, place: 'Wohnung 4', time: '08:41',
    text: (s) => {
      const p = [];
      if (s.flags.refund) p.push('Frau Brandt promises a refund of €120 “{innerhalb von zehn Werktagen|within ten working days}”. Your first German price negotiation: dreißig Euro pro Nacht, mal vier. You win it.');
      if (s.flags.askedWho) p.push('“{Die Änderung kam von der Hausverwaltung. Gestern, 21:14 Uhr.|The change came from the building management. Yesterday, 21:14.}”' + (s.clues.indexOf('access_log') >= 0 ? ' The same minute the keypad code changed.' : ' You write the time down.'));
      if (s.flags.emailProof) p.push('The email arrives while you are still on the line. In writing, an agency states that 4B does not exist, on a day you hold a receipt saying it does.');
      if (s.flags.ingridInvite) p.push('08:55. A knock at the door. Axel, in a dark sweater, looking like a man escorting a prisoner to a firing squad. “{Guten Morgen, Frau Villaman. Sie werden erwartet.|Good morning, Ms Villaman. You are expected.}”');
      else p.push('08:55. Something slides under your front door: a thick cream envelope sealed with dark red wax. Footsteps on the stairs, then a man’s voice, low and urgent: “{Nein, nein, nein.|No, no, no.}”');
      p.push('End of Episode 2.');
      return p;
    },
    choices: (s) => [{ id: 'next', label: 'Continue to Episode 3', de: '', en: s.flags.ingridInvite ? 'Go to breakfast.' : 'Pick up the envelope.', next: (x) => { x.ep = 3; return x.flags.ingridInvite ? 'e3_breakfast' : 'e3_envelope'; } }]
  };

  /* ---------- Episode 3: Breakfast with Ingrid, or an intercepted invitation ---------- */
  N.e3_breakfast = {
    ep: 3, place: 'Ingrid’s apartment, second floor', time: '09:00',
    enter: (s) => { GM.unpend(s, 'breakfast'); GM.addClue(s, 'namecard'); GM.know(s, 'ingrid', 'yira_surname'); },
    text: (s) => {
      const p = ['Ingrid König’s apartment is very clean and very quiet, like a museum after closing time. The table is laid for three. One plate has a place card in copperplate handwriting: {Frau Villaman|Ms Villaman}.',
        'You told her your first name. Only your first name.',
        'Ingrid is small, silver-haired, immaculate, and smiles the way a cat sits in a sunbeam. “{Nehmen Sie doch Platz. Kaffee? Mit Milch, nehme ich an.|Do sit down. Coffee? With milk, I presume.}” She is right, which is worse.'];
      if (s.flags.jokeMother) p.push('Across the table Axel catches your eye for half a second. You both remember the question at the door. Neither of you laughs. It takes effort.');
      p.push('“{Wie lange bleiben Sie in Berlin, Frau Villaman?|How long are you staying in Berlin, Ms Villaman?}”');
      return p;
    },
    choices: () => [
      { id: 'answer', label: 'Answer briefly', de: 'Vier Nächte. Vielleicht länger.', en: 'Four nights. Maybe longer.', next: (s) => { GM.know(s, 'ingrid', 'yira_stay_length'); s.flags.ingridPleased = true; return 'e3_end'; } },
      { id: 'surname', label: 'Ask how she knew your surname', de: 'Woher kennen Sie meinen Nachnamen?', en: 'How do you know my surname?', next: (s) => { s.flags.challengedIngrid = true; return 'e3_end'; } },
      { id: 'knock', label: 'Mention the knocking', de: 'In meinem Schrank klopft es nachts.', en: 'Something knocks in my wardrobe at night.', next: (s) => { s.flags.toldIngrid = true; GM.know(s, 'ingrid', 'knocking'); return 'e3_end'; } },
      { id: 'compliment', label: 'Compliment the table', de: 'Das sieht wunderbar aus. Danke für die Einladung.', en: 'This looks wonderful. Thank you for the invitation.', next: (s) => { s.flags.ingridPleased = true; return 'e3_end'; } }
    ],
    free: [{ keys: ['nachte', 'nights', 'tage', 'days', 'woche', 'week', 'langer'], choice: 'answer' }, { keys: ['nachname', 'surname', 'woher', 'how do you know'], choice: 'surname' }, { keys: ['schrank', 'wardrobe', 'klopf', 'knock'], choice: 'knock' }, { keys: ['wunderbar', 'schon', 'lecker', 'danke', 'beautiful', 'lovely'], choice: 'compliment' }]
  };
  N.e3_envelope = {
    ep: 3, place: 'Your front door', time: '08:56',
    enter: (s) => { GM.addClue(s, 'envelope'); },
    text: () => [
      'The envelope is addressed in old-fashioned ink: {Für die Dame in Nummer 4|For the lady in number 4}. Before you can open it, Axel is on the landing, slightly out of breath in a way that seems to annoy him personally.',
      '“{Das ist… für mich. Falsch zugestellt.|That is… for me. Wrongly delivered.}”',
      'It very obviously says Nummer 4. He very obviously knows that.'
    ],
    choices: () => [
      { id: 'give', label: 'Hand it over', de: 'Bitte. Aber ich will wissen, was drinsteht.', en: 'Here. But I want to know what it says.', next: (s) => { GM.promise(s, 'axel', 'Tell Yira what the invitation says'); s.flags.gaveEnvelope = true; return 'e3_end'; } },
      { id: 'open', label: 'Open it', de: 'Hier steht Nummer vier. Das bin ich.', en: 'It says number four. That’s me.', next: (s) => { s.flags.openedEnvelope = true; GM.addContact(s, 'ingrid'); GM.pend(s, 'sunday', 'Sunday dinner invitation, Ingrid König'); return 'e3_end'; } },
      { id: 'read', label: 'Ask him to read it aloud', de: 'Lesen Sie es mir vor.', en: 'Read it to me.', next: (s) => { s.flags.axelRead = true; GM.addContact(s, 'ingrid'); GM.pend(s, 'sunday', 'Sunday dinner invitation, Ingrid König'); GM.know(s, 'axel', 'yira_asked_honesty'); return 'e3_end'; } }
    ],
    free: [{ keys: ['geben', 'give', 'bitte', 'here', 'hier'], choice: 'give' }, { keys: ['offnen', 'open', 'aufmachen', 'nummer vier', 'number four'], choice: 'open' }, { keys: ['vorlesen', 'read', 'lesen'], choice: 'read' }]
  };
  N.e3_end = {
    ep: 3, end: true, local: true, place: 'Berlin', time: '09:20',
    text: (s) => {
      const p = [];
      if (s.flags.challengedIngrid) p.push('Ingrid’s smile does not move at all. “{Ich lese gern, Frau Villaman. Auch Gästelisten.|I like to read, Ms Villaman. Guest lists too.}” Axel puts his cup down very carefully.');
      if (s.flags.toldIngrid) p.push('Ingrid and Axel exchange a look so fast you nearly miss it. “{Das Haus ist alt,|The building is old,}” says Ingrid. “{Die Rohre,|The pipes,}” says Axel, at the same time.');
      if (s.flags.ingridPleased) p.push('“{Sehr schön,|Very nice,}” says Ingrid, and refills your cup without asking. Axel exhales like a man reprieved.');
      if (s.flags.gaveEnvelope) p.push('He takes it, hesitates, then nods. “{Heute Abend. Ich erkläre es Ihnen heute Abend.|Tonight. I’ll explain it tonight.}” Another promise. You are keeping count.');
      if (s.flags.openedEnvelope) p.push('Inside: an invitation to Sunday dinner, “{um acht Uhr, Kleidung dunkel|at eight o’clock, dress dark}”, signed Ingrid König. Axel reads it upside down and says one word in German you have not learned yet. You will.');
      if (s.flags.axelRead) p.push('He reads it aloud, every word, though it clearly costs him. Sunday dinner. Eight o’clock. “{Sie müssen nicht hingehen.|You don’t have to go.}” He means it. You notice that he means it.');
      p.push('End of the local sample (Episodes 1–3). Your choices are saved. Episode 4, “A coffee order gone wrong”, is written live by the storyteller once Live AI is connected in Settings.');
      return p;
    },
    choices: () => []
  };

  /* ---------- engine ---------- */
  GM.node = (slot) => N[slot.node];
  GM.choices = (slot) => { const n = GM.node(slot); return n && n.choices ? n.choices(slot) : []; };
  /** Apply a choice. Records a rewind snapshot, the log and follows auto transitions. */
  GM.choose = function (slot, choiceId, how) {
    const n = GM.node(slot); const ch = GM.choices(slot).find((c) => c.id === choiceId);
    if (!ch) return null;
    slot.history.push(GM.snapshot(slot)); if (slot.history.length > 40) slot.history.shift();
    slot.log.push({ node: slot.node, choice: ch.id, label: ch.label, said: how || ch.de || ch.en, at: U.now() });
    let next = ch.next(slot);
    GM.enter(slot, next);
    return slot.node;
  };
  GM.enter = function (slot, id) {
    let guard = 0;
    while (id && guard++ < 10) {
      slot.node = id; const n = N[id];
      if (!n) break;
      if (n.enter) n.enter(slot);
      if (n.place) slot.location = n.place; if (n.time) slot.time = n.time; if (n.ep) slot.ep = n.ep;
      if (n.auto) { slot.log.push({ node: id, auto: true, at: U.now() }); id = n.auto; } else id = null;
    }
    slot.updated = U.now();
  };
  /** Paragraphs for the current node including auto-passed nodes since the last choice. */
  GM.scene = function (slot) {
    const out = []; const log = slot.log;
    let i = log.length - 1; const chain = [];
    while (i >= 0 && log[i].auto) { chain.unshift(log[i].node); i--; }
    chain.concat([slot.node]).forEach((id) => { const n = N[id]; if (n) out.push.apply(out, n.text(slot)); });
    return out;
  };
  GM.inspect = function (slot, objId) {
    const n = GM.node(slot); const o = (n.inspect || []).find((x) => x.id === objId); if (!o) return null;
    slot.flags['inspected_' + objId] = true; let gained = false;
    if (o.clue) gained = GM.addClue(slot, o.clue);
    slot.updated = U.now(); return { text: o.text, clue: o.clue, gained: gained };
  };
  /** Interpret free speech / typed action. Meaning comes first: a wrong article never blocks a match. */
  GM.free = function (slot, text) {
    const n = GM.node(slot); if (!n) return { say: '' };
    const rules = n.free || [];
    for (const r of rules) {
      if (!U.has(text, r.keys) && !r.keys.some((k) => U.norm(text).indexOf(U.norm(k)) >= 0 && U.norm(k).length > 4)) continue;
      if (r.choice) { const cid = typeof r.choice === 'function' ? r.choice(slot) : r.choice; if (GM.choices(slot).find((c) => c.id === cid)) { GM.choose(slot, cid, text); return { chose: cid }; } }
      if (r.say) { slot.log.push({ node: slot.node, free: text, at: U.now() }); let gained = false; if (r.clue) gained = GM.addClue(slot, r.clue); return { say: r.say, clue: r.clue, gained: gained }; }
    }
    slot.log.push({ node: slot.node, free: text, at: U.now() });
    const generic = ['The world takes your action in its stride. Nothing breaks. Whatever you do next is still your call.', 'It doesn’t change much yet, but someone noticed. The moment waits for you.', 'You try it. Berlin shrugs, politely. The scene is still yours.'];
    return { say: generic[slot.log.length % generic.length], generic: true };
  };
  GM.rewind = function (slot) { const prev = slot.history.pop(); if (!prev) return false; const hist = slot.history; Object.keys(slot).forEach((k) => delete slot[k]); Object.assign(slot, prev, { history: hist, updated: U.now() }); return true; };
  GM.branch = function (state, slot) { const copy = U.clone(slot); copy.id = U.uid('save'); copy.name = slot.name + ' · branch'; copy.created = U.now(); state.game.slots.unshift(copy); state.game.active = copy.id; return copy; };
  GM.STAGES = { strangers: 'Strangers (Sie)', acquaintances: 'Acquaintances', friends: 'Friends (du)', almost: 'Almost something', together: 'Together' };
  /** Spoiler-free recap: what Yira did and holds, never what she has not discovered. */
  GM.recap = function (slot) {
    const lines = [];
    lines.push('Episode ' + slot.ep + ' · ' + GM.SEASON1[slot.ep - 1] + '. ' + slot.location + ', ' + slot.time + '.');
    const did = slot.log.filter((l) => l.label && l.choice !== 'next').slice(-4).map((l) => l.label.toLowerCase());
    if (did.length) lines.push('Lately you chose to ' + did.join(', then ') + '.');
    if (slot.clues.length) lines.push('You hold ' + slot.clues.length + ' piece' + (slot.clues.length > 1 ? 's' : '') + ' of evidence, most recently: ' + GM.CLUES[slot.clues[slot.clues.length - 1]].title + '.');
    const open = slot.promises.filter((p) => p.kept == null); if (open.length) lines.push('Open promise: ' + open.map((p) => (p.who === 'axel' ? 'Axel will ' : '') + p.text.charAt(0).toLowerCase() + p.text.slice(1)).join('; ') + '.');
    if (slot.pending.length) lines.push('Coming up: ' + slot.pending.map((p) => p.text).join('; ') + '.');
    lines.push('Relationship with Axel: ' + GM.STAGES[slot.stage] + '.');
    return lines;
  };
})(typeof window !== 'undefined' ? window : globalThis);
