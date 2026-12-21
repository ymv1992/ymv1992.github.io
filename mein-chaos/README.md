# Mein Chaos · Ewig Dein

A private, mobile-first German-learning romance for Yira: a fictional phone with Axel (After Dark), a playable Berlin series (Ewig Dein), a standalone adult romance library (Midnight Books) and a German Lab.

It is plain HTML, CSS and JavaScript with no build step. Everything is stored in your browser. Optional Live AI goes through a small server you deploy yourself (`server/`), so no API key ever reaches the page.

## Run it

- **Hosted:** `https://<your-pages-domain>/mein-chaos/` (GitHub Pages serves it as static files).
- **Locally:** `cd mein-chaos && python3 -m http.server 8000`, then open `http://localhost:8000/`.
- **Tests:** `node mein-chaos/tests/run-tests.js` (36 unit tests) and `node mein-chaos/tests/e2e.js` (14 browser tests, needs Playwright + Chromium).

## Add Axel's reference

Axel's character sheet ships with the app (`assets/axel-reference.webp`); the right-hand close-up is his contact and call portrait. Adjust the crop in Settings, or choose **Use my own image** to replace it on one device only (stored in localStorage). Note that the bundled sheet is published with the site.

## Hear Axel and translate the chat

Every text from Axel has **▶ Hear** (plays it like a voice note) and **Translate**; the **Translate** button in the chat header shows English under every message at once. The voice is a German voice built into the device, pitched lower and slower, with a voice picker, depth and pace in Settings → Axel’s voice (male voices such as Microsoft Conrad/Killian or Apple Markus/Yannick are chosen first when present). It is labelled as a device voice: a recorded or cloned character voice needs a separate text-to-speech service, which is not connected.

## Axel's voice styles

Settings → Axel’s voice has **Rom-com lead** (default: low, unhurried, a breath at each comma and a beat after each sentence, the last words lower and slower), **After midnight** (deepest and slowest) and **Natural**. Device voices can only change pitch, speed and pauses, so that is what a style sets; the best results come from a male neural voice (Edge's “Online (Natural)” Conrad or Killian, Apple's Enhanced/Premium German voices). It is labelled as a device voice, never a recorded actor.

## Write in English, send in German

**Phone → Tools → Translator** is a page of its own: type (or say) any English sentence and tap **Show me in German**. Nothing goes to Axel. You can hear it, copy it, save it to the Lab, or put it in your message to Axel without sending. Paste German instead and it explains the line word by word. Sources, best first: Live AI (if on); the phrasebook for a line it knows; the browser's own on-device translator where one exists (recent desktop Chrome; nothing leaves the device, and formal *Sie* is flagged); otherwise honest word help.

In the chat, the **EN→DE** button beside the message box is always there. When you type English in the chat, **Translate to German** appears above the message box (it is also offered in the private polish). Nothing is sent until you choose **Send this**, **Edit first** or **Send my English**. Offline, a phrasebook of about 170 common texting lines translates whole sentences into natural du-German, marks close matches so you can check the meaning, and for anything it doesn't cover shows the German words you can use rather than a made-up translation. With Live AI on, the server's `/translate` route returns natural and simpler versions with an English back-translation and a learning note.

## Tap any German word

Every piece of German in the app (texts from Axel, your own German messages, call captions, story dialogue, book titles, choices, vocabulary, Lab phrases) can be tapped. A small card shows that word's meaning (from an offline dictionary of every German word in the local content, with forms, contractions and compounds), the whole line in English where known, “every word in this line”, a device-voice play button and + Lab for the word or the line. Words the dictionary doesn't know, such as new Live AI text, say so honestly and still show the line's translation.

## What works offline (no setup)

| Area | Offline | Needs Live AI |
|---|---|---|
| After Dark | Opens on the 00:17 dress thread. Tap-to-reveal English, four reply chips, free text in German/English/mixed, push-to-talk, private polish (never sends a rewrite without your tap), silent “Why?” corrections, voice notes (device voice with transcript), call view, Continue as prose, Make this a book, 10 rotating conversation starters. Replies come from a labelled local script that follows your pace and honours pauses. | Open-ended conversation, prose written from the actual thread |
| Ewig Dein | Episodes 1–3 fully playable: all five opening routes, free actions, inspectable objects, the wardrobe knock, the agency call, Ingrid's breakfast or the intercepted invitation. Separate save slots, Continue / New Game, rewind, branch, evidence board with private notes, spoiler-free recap, Berlin phone (contacts appear only once met, calendar, evidence). | Episodes 4–25 and later seasons. The writer-only season notes live only in the server prompt. |
| Midnight Books | The five starter books with a full first chapter each (~900–1,000 words), each with two interactive choice points (one mid-chapter that branches and rejoins, one that ends the chapter and steers the next); choose an option, answer in your own words (typed or spoken, quietly corrected), or “choose again”; the path is saved per book and sent to the storyteller for the next chapter. “Read straight through” turns the choices off. five-pitch draws from a local pool of 30 premises with the novelty rule, pin / combine / type your own / Surprise me, My Books shelf, exact-paragraph bookmarks, bilingual / German-only / English-only views, read-aloud, vocabulary drawer, skip intimate passages. | Later chapters, unlimited new pitches. Without it, “Copy prompt” gives you a ready-made chapter prompt. |
| Lab | All eight stations with real exercises using your recent language, spaced review (later this session, then about 1/3/7/14/30 days), manual entry, per-skill estimates from real attempts, “what you can now say”, independent-use tracking. Surprise Me: 7 side scenarios with objective, complication, free response, alternate solution, ending and replay, with separate noise and speech-speed controls. | Richer German feedback |
| Settings | Presets and 0–100 sliders, per mode or global, level A1–C2, immersion, translations, correction style, pacing, voice speed, text size, reduced motion, sound, captions. Export / import / inspect / delete by scope. | — |

Honest limits: the voice is the browser's built-in German text-to-speech, labelled as such. The call view is a still portrait with that audio and captions, not a live call. Speech input is the browser's recognizer; the Pronunciation Chamber shows its transcript, not a score. Expressive stills and animation need an image service, which isn't connected.

## Turn on Live AI

1. Deploy the server: see `server/README.md` (Cloudflare Workers; the key is a Worker secret).
2. Settings → Live AI → paste the server address → **Test connection** → **Turn Live AI on…**. You'll see exactly what leaves the device before it turns on.

## Files

| Path | Purpose |
|---|---|
| `js/util.js`, `js/store.js` | Helpers; versioned localStorage state with a separate slice and id per mode, export/import/scoped delete |
| `js/german.js` | Lexicon (nouns with article and plural), rule-based silent corrections, spaced review, skill estimates, independent-use tracking |
| `js/afterdark.js` | After Dark opening, reply chips, local responder, starters, local prose |
| `js/game.js` | Ewig Dein engine and episodes 1–3 |
| `js/books-data.js`, `js/books.js` | Pitch dimensions, five starter chapters, pitch generator with the novelty rule, shelf and bookmarks |
| `js/scenarios.js`, `js/lab.js` | Surprise Me scenarios and Lab exercise generators |
| `js/voice.js`, `js/ai.js` | Device speech and recognition; Live AI client and disclosure |
| `js/ui.js`, `js/phone.js`, `js/views-*.js`, `js/app.js` | Interface |
| `server/` | Cloudflare Worker: storyteller, German feedback and continuity checker as separate calls |
