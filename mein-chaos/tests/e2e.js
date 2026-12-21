/* Browser tests for Mein Chaos (Playwright + Chromium). Run: node mein-chaos/tests/e2e.js */
'use strict';
const http = require('http'); const fs = require('fs'); const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('Playwright is not installed; skipping browser tests.'); process.exit(0); }
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let pass = 0, fail = 0;
async function test(name, fn) { try { await fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + String(e.message).split('\n')[0]); } }
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };

(async () => {
  await new Promise((r) => server.listen(0, r)); const URL = 'http://localhost:' + server.address().port + '/';
  const browser = await chromium.launch();
  const page = async (opts) => { const o = Object.assign({}, opts || {}); delete o.init; const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 844 } }, o)); await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort()); const p = await ctx.newPage(); if (opts && opts.init) await p.addInitScript(opts.init); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(URL); await p.waitForSelector('#thread'); return p; };
  const fast = async (p) => p.evaluate(() => { MC.Store.state.settings.global.pacing = 'instant'; MC.Store.save(true); });

  await test('a first visit opens Axel’s text at 00:17 with the four replies and the three destinations', async () => {
    const p = await page();
    ok(await p.isVisible('#thread'), 'thread visible'); ok((await p.textContent('.daymark')).includes('00:17'));
    ok(await p.locator('.bubble.them').count() === 3); ok(await p.locator('#chips .chip[data-act=chip]').count() === 4);
    const routes = await p.locator('.routes button').allTextContents(); ok(routes.length === 3 && /After Dark/.test(routes[0]) && /Ewig Dein/.test(routes[1]) && /Midnight Books/.test(routes[2]), routes.join('|'));
    ok(p.errors.length === 0, p.errors.join('; ')); await p.context().close();
  });
  await test('tap-to-reveal English on a bubble', async () => {
    const p = await page(); ok(!(await p.isVisible('.bubble.them >> nth=2 >> .en'))); await p.click('.bubble.them >> nth=2 >> [data-act=reveal]');
    ok((await p.textContent('.bubble.them.show-en .en')).includes('better excuse to see me')); await p.context().close();
  });
  await test('the post reply gets a different response from breakfast', async () => {
    const a = await page(); await fast(a); await a.click('#chips .chip >> nth=3'); await a.waitForFunction(() => document.querySelectorAll('.bubble.them').length >= 5);
    const post = await a.locator('.bubble.them >> nth=3').textContent(); await a.context().close();
    const b = await page(); await fast(b); await b.click('#chips .chip >> nth=1'); await b.waitForFunction(() => document.querySelectorAll('.bubble.them').length >= 5);
    const bf = await b.locator('.bubble.them >> nth=3').textContent(); await b.context().close();
    ok(post.includes('Als Einschreiben'), post); ok(!bf.includes('Einschreiben') && bf.includes('Frühstück'), bf);
  });
  await test('silent corrections preserve immersion: the sent text is kept and Axel follows the intent', async () => {
    const p = await page(); await fast(p);
    await p.fill('#draft', 'Bring der Mantel mit.'); await p.click('#composer button[type=submit]');
    await p.waitForFunction(() => document.querySelectorAll('.bubble.them').length >= 4);
    ok((await p.textContent('.bubble.me')).trim() === 'Bring der Mantel mit.', 'original kept');
    ok(!(await p.isVisible('.why')), 'no correction shown until asked');
    await p.waitForSelector('[data-act=why]'); await p.click('[data-act=why]');
    const why = await p.textContent('.why'); ok(why.includes('Bring den Mantel mit.') && /direct object/.test(why), why);
    await p.context().close();
  });
  await test('a saved phrase reaches the Lab', async () => {
    const p = await page(); await p.click('.bubble.them >> nth=0 >> [data-act=save-bubble]');
    await p.click('.dock button[data-tab=lab]'); await p.click('[data-act=lab-open][data-id=crypt]');
    ok((await p.textContent('#stage')).includes('Ich hab dein Kleid gefunden.')); await p.context().close();
  });
  await test('denied microphone access leaves typing functional', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(() => { window.SpeechRecognition = function () { this.start = () => setTimeout(() => this.onerror && this.onerror({ error: 'not-allowed' }), 10); }; });
    const p = await ctx.newPage(); await p.goto(URL); await p.waitForSelector('#thread'); await fast(p);
    await p.click('[data-act=mic]'); await p.waitForFunction(() => /denied/.test(document.getElementById('toast').textContent));
    await p.fill('#draft', 'Ich tippe einfach.'); await p.click('#composer button[type=submit]');
    await p.waitForFunction(() => document.querySelectorAll('.bubble.them').length >= 4);
    ok((await p.textContent('.bubble.me')).includes('Ich tippe einfach.')); await ctx.close();
  });
  await test('a new Berlin save begins with strangers and Sie', async () => {
    const p = await page(); await p.click('.routes [data-act=game-new]');
    const t = await p.textContent('#story'); ok(t.includes('Brauchen Sie Hilfe?') && !/Schatz|Liebling/.test(t));
    ok(await p.evaluate(() => MC.GM.active(MC.Store.state).stage) === 'strangers'); await p.context().close();
  });
  await test('Ingrid’s early invitation changes breakfast (played through the UI)', async () => {
    const run = async (first) => { const p = await page(); await p.click('.routes [data-act=game-new]');
      for (const id of [first, 'thank', 'sleep', 'ignore', 'next', 'number', 'refund', 'next']) await p.click('[data-act=game-choose][data-id=' + id + ']');
      const t = await p.textContent('#story'); await p.context().close(); return t; };
    const a = await run('intercom'); const b = await run('help');
    ok(a.includes('Frau Villaman') && a.includes('place card'), 'breakfast'); ok(b.includes('Für die Dame in Nummer 4'), 'intercepted');
  });
  await test('the game survives a refresh mid-scene and shows a spoiler-free recap', async () => {
    const p = await page(); await p.click('.routes [data-act=game-new]'); await p.click('[data-act=game-choose][data-id=inspect]');
    await p.fill('#free-in', 'unsent idea'); await p.waitForTimeout(200); await p.reload(); await p.waitForSelector('#dock');
    await p.click('.dock button[data-tab=phone]'); await p.click('.routes [data-act=game-continue]'); const t = await p.textContent('#stage');
    ok(t.includes('Previously') && t.includes('Original booking receipt'), 'recap'); ok(await p.inputValue('#free-in') === 'unsent idea', 'draft kept'); await p.context().close();
  });
  await test('a fresh book draw excludes prior plots', async () => {
    const p = await page(); await p.click('.routes [data-act=books-new]'); await p.waitForSelector('.pitch');
    const first = await p.locator('.pitch h3').allTextContents(); await p.click('[data-act=books-draw]');
    const second = await p.locator('.pitch h3').allTextContents(); ok(first.length === 5 && second.length === 5); ok(second.every((t) => first.indexOf(t) < 0), second.join('|'));
    await p.context().close();
  });
  await test('resuming restores the bookmark to the exact paragraph', async () => {
    const p = await page(); await p.click('.routes [data-act=books-new]'); await p.waitForSelector('.pitch');
    await p.click('[data-act=pitch-choose] >> nth=0'); await p.click('[data-act=book-start]'); await p.waitForSelector('#reader');
    await p.evaluate(() => { const sc = document.getElementById('read-scroll'); const t = document.querySelector('[data-p="14"]'); sc.scrollTop = t.offsetTop - 80; sc.dispatchEvent(new Event('scroll')); });
    await p.waitForTimeout(500); const saved = await p.evaluate(() => MC.Store.state.books.shelf[0].bookmark.para); ok(saved >= 13 && saved <= 15, 'saved ' + saved);
    await p.reload(); await p.waitForSelector('#dock'); await p.click('.dock button[data-tab=phone]'); await p.click('.routes-sub [data-act=books-tab-shelf]'); await p.click('[data-act=book-open]'); await p.waitForSelector('#reader'); await p.waitForTimeout(200);
    const vis = await p.evaluate((n) => { const sc = document.getElementById('read-scroll'); const t = document.querySelector('[data-p="' + n + '"]'); return Math.abs((t.offsetTop - 80) - sc.scrollTop) < 40; }, saved); ok(vis, 'scrolled back to paragraph');
    await p.context().close();
  });
  await test('the book is interactive: choices branch the chapter, can be changed, and accept your own words', async () => {
    const p = await page(); await p.click('.routes [data-act=books-new]'); await p.waitForSelector('.pitch');
    await p.click('[data-act=pitch-choose] >> nth=0'); await p.click('[data-act=book-start]'); await p.waitForSelector('#reader .bookchoice');
    ok(await p.locator('[data-act=book-nextch], [data-act=book-copy]').count() === 0, 'no skipping past an open choice');
    await p.click('.bookchoice [data-act=book-pick][data-id=self]'); await p.waitForSelector('.branch');
    ok((await p.textContent('#reader')).includes('Damals konnten Sie es'), 'branch text'); ok(await p.isVisible('.bookchoice'), 'end-of-chapter choice now open');
    await p.click('.bookchoice [data-act=book-pick][data-id=who]'); await p.waitForSelector('[data-act=book-copy]');
    ok((await p.textContent('#reader')).includes('bei Sonnenaufgang'), 'ending follows the choice');
    await p.click('[data-act=book-unpick][data-k="0"]'); await p.waitForSelector('.bookchoice textarea');
    await p.fill('#own-0', 'Ich bleibe hier, bis Sie lesen.'); await p.click('.bookchoice[data-k="0"] button[type=submit]'); await p.waitForSelector('.branch.own');
    ok((await p.textContent('.branch.own')).includes('Ich bleibe hier'), 'own words kept');
    const picks = await p.evaluate(() => MC.Store.state.books.shelf[0].picks); ok(picks['0-0'].own && !picks['0-1'], 'path saved, later pick cleared');
    ok(p.errors.length === 0, p.errors.join('; ')); await p.context().close();
  });
  await test('tapping any German word shows what it means (thread, book, lookup closes)', async () => {
    const p = await page();
    const at = async (sel, word) => p.evaluate(([sel, word]) => { const el = document.querySelector(sel); el.scrollIntoView({ block: 'center' }); const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const i = n.textContent.indexOf(word); if (i >= 0) { const r = document.createRange(); r.setStart(n, i + 1); r.setEnd(n, i + 2); const b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; } } return null; }, [sel, word]);
    let pt = await at('.bubble.them .de', 'Kleid'); await p.mouse.click(pt.x, pt.y); await p.waitForSelector('.lookup');
    let t = await p.textContent('.lookup'); ok(/Kleid/.test(t) && /dress/.test(t), t); ok(/I found your dress/.test(t), 'whole line too');
    await p.mouse.click(5, 5); ok(await p.locator('.lookup').count() === 0, 'closes');
    await p.click('.routes [data-act=books-new]'); await p.waitForSelector('.pitch'); await p.click('[data-act=pitch-choose] >> nth=0'); await p.click('[data-act=book-start]'); await p.waitForSelector('#reader');
    pt = await at('#reader .dl', 'Verzeihung'); await p.mouse.click(pt.x, pt.y); await p.waitForSelector('.lookup');
    t = await p.textContent('.lookup'); ok(/excuse me/i.test(t), t); ok(await p.locator('#reader .dl.open').count() === 1, 'line translation opened too');
    pt = await at('.eyebrow [lang=de]', 'Anprobe'); await p.mouse.click(pt.x, pt.y); await p.waitForSelector('.lookup'); ok(/fitting/.test(await p.textContent('.lookup')), 'book title words too');
    await p.click('.lookup [data-lk=save-w]'); ok(await p.evaluate(() => MC.Store.state.lab.phrases.some((x) => x.de === 'Anprobe')), 'word saved to Lab');
    ok(p.errors.length === 0, p.errors.join('; ')); await p.context().close();
  });
  await test('Translate shows English under every message; Hear plays his text in a deep device voice', async () => {
    const p = await page({ init: () => { window.__spoken = []; const fake = { speaking: false, getVoices: () => [{ name: 'Google Deutsch', lang: 'de-DE' }, { name: 'Microsoft Conrad Online (Natural) - German (Germany)', lang: 'de-DE' }], cancel() {}, speak(u) { window.__spoken.push({ text: u.text, pitch: u.pitch, rate: u.rate, voice: u.voice && u.voice.name }); setTimeout(() => u.onend && u.onend(), 400); } };
      Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; } });
    ok(!(await p.isVisible('.bubble.them >> nth=0 >> .en')), 'English hidden at first');
    await p.click('[data-act=translate-all]'); ok(await p.isVisible('.bubble.them >> nth=0 >> .en') && await p.isVisible('.bubble.them >> nth=2 >> .en'), 'all translated');
    ok((await p.textContent('[data-act=translate-all]')).includes('English on'));
    await p.click('[data-act=translate-all]'); ok(!(await p.isVisible('.bubble.them >> nth=1 >> .en')), 'toggle back');
    ok(await p.locator('.bubble.them .hear').count() === 3, 'a Hear button on every text');
    await p.click('.bubble.them >> nth=0 >> .hear'); ok((await p.textContent('.bubble.them >> nth=0 >> .hear')).includes('Stop'), 'shows playing');
    const sp = await p.evaluate(() => window.__spoken[0]); ok(sp.text === 'Ich hab dein Kleid gefunden.', sp.text); ok(sp.pitch <= 0.7, 'deep pitch ' + sp.pitch); ok(/Conrad/.test(sp.voice), 'male voice picked: ' + sp.voice);
    await p.waitForTimeout(600); ok((await p.textContent('.bubble.them >> nth=0 >> .hear')).includes('Hear'), 'resets after playing');
    await p.evaluate(() => { window.__spoken = []; }); await p.click('.bubble.them >> nth=2 >> .hear'); await p.waitForFunction(() => window.__spoken.length >= 3, null, { timeout: 5000 });
    const ph = await p.evaluate(() => window.__spoken.map((x) => x.text)); ok(ph[0] === 'Soll ich es dir bringen,' && ph.length === 3, 'phrased: ' + ph.join(' | '));
    await p.click('[data-tab=settings]'); await p.click('[data-act=voice-style][data-k=midnight]');
    ok(await p.evaluate(() => MC.Store.state.settings.voice.depth) === 0.4, 'style sets depth');
    ok(p.errors.length === 0, p.errors.join('; ')); await p.context().close();
  });
  await test('typing English offers a German translation that is only sent when chosen', async () => {
    const p = await page(); await fast(p);
    ok(!(await p.isVisible('#tr-hint')), 'no offer before typing');
    await p.fill('#draft', 'I want to buy a new coat for winter'); ok(await p.isVisible('#tr-hint'), 'offer appears for English');
    await p.click('[data-act=translate-draft]'); await p.waitForSelector('.trans .tr-part');
    let t = await p.textContent('.trans'); ok(/Not in the offline phrasebook/.test(t) && /der Mantel/.test(t), 'honest word help: ' + t.slice(0, 120));
    await p.click('[data-act=tr-close]'); await p.fill('#draft', 'I miss you'); await p.click('[data-act=translate-draft]'); await p.waitForSelector('.trans .tr-opt');
    ok((await p.textContent('.trans .tr-de')).includes('Ich vermisse dich.'));
    ok(await p.locator('.bubble.me').count() === 0, 'nothing sent yet');
    await p.click('[data-act=tr-edit][data-k="0"]'); ok(await p.inputValue('#draft') === 'Ich vermisse dich.', 'edit first puts it in the message box');
    await p.fill('#draft', 'where are you'); await p.click('[data-act=translate-draft]'); await p.click('[data-act=tr-send][data-k="0"]');
    await p.waitForSelector('.bubble.me'); ok((await p.textContent('.bubble.me')).includes('Wo bist du?'), 'German sent');
    await p.waitForFunction(() => document.querySelectorAll('.bubble.them').length > 3); ok(await p.locator('.trans').count() === 0, 'panel closed after sending');
    ok(p.errors.length === 0, p.errors.join('; ')); await p.context().close();
  });
  await test('the Translator shows any English sentence in German, using the browser’s translator when there is one', async () => {
    const p = await page({ init: () => { window.Translator = { availability: async () => 'available', create: async () => ({ translate: async (t) => (/coat/.test(t) ? 'Ich möchte einen neuen Mantel für den Winter kaufen.' : 'Können Sie mir helfen?') }) }; } });
    ok(await p.isVisible('.composer [data-act=translate-draft]'), 'EN→DE always in the message box');
    await p.click('[data-act=phone-contacts]'); await p.click('[data-act=open-translator]'); await p.waitForSelector('#tool-in');
    await p.fill('#tool-in', 'I miss you'); await p.click('#tool-form button[type=submit]'); await p.waitForSelector('.tr-opt');
    ok((await p.textContent('.tr-opt')).includes('Ich vermisse dich.') && /phrasebook/i.test(await p.textContent('.tr-opt')), 'phrasebook line first');
    await p.fill('#tool-in', 'I want to buy a new coat for winter'); await p.click('#tool-form button[type=submit]'); await p.waitForFunction(() => /Mantel für den Winter/.test(document.querySelector('.tr-opt')?.textContent || ''));
    ok(/browser’s translation/.test(await p.textContent('.tr-opt')), 'labelled as the browser’s translation');
    await p.fill('#tool-in', 'Can you help me'); await p.click('#tool-form button[type=submit]'); await p.waitForFunction(() => /Können Sie/.test(document.body.textContent));
    ok(/formal “Sie”/.test(await p.textContent('.phone, #phone, body')), 'flags formal Sie');
    await p.fill('#tool-in', 'Ich vermisse dich'); await p.click('#tool-form button[type=submit]'); await p.waitForSelector('.tr-wordlist');
    ok(/I miss you/.test(await p.textContent('.tr-opt')) && /vermissen/.test(await p.textContent('.tr-wordlist')), 'German gets explained');
    await p.fill('#tool-in', 'where are you'); await p.click('#tool-form button[type=submit]'); await p.waitForSelector('[data-act=tr-use]'); await p.click('[data-act=tr-use]');
    await p.waitForSelector('#draft'); ok(await p.inputValue('#draft') === 'Wo bist du?', 'goes into the message, unsent'); ok(await p.locator('.bubble.me').count() === 0);
    ok(p.errors.length === 0, p.errors.join('; ')); await p.context().close();
  });
  await test('without Live AI or a browser translator, an unknown sentence gets honest word help', async () => {
    const p = await page(); await p.click('[data-act=phone-contacts]'); await p.click('[data-act=open-translator]');
    await p.fill('#tool-in', 'I want to buy a new coat for winter'); await p.click('#tool-form button[type=submit]'); await p.waitForSelector('.tr-part');
    const t = await p.textContent('#phone'); ok(/Not in the offline phrasebook/.test(t) && /der Mantel/.test(t) && /needs Live AI/.test(t), t.slice(0, 200));
    ok(p.errors.length === 0, p.errors.join('; ')); await p.context().close();
  });
  await test('desktop keeps the current scene visible beside the phone', async () => {
    const p = await page({ viewport: { width: 1400, height: 900 } }); await p.click('.routes [data-act=game-new]'); await p.click('.dock button[data-tab=phone]');
    ok(await p.isVisible('#story') && await p.isVisible('#thread')); await p.context().close();
  });
  await test('keyboard-only Sentence Surgery: pick a word with Enter and move it with arrows', async () => {
    const p = await page(); await p.click('.dock button[data-tab=lab]'); await p.click('[data-act=lab-open][data-id=surgery]');
    const before = await p.locator('.token').allTextContents(); await p.focus('.token >> nth=0'); await p.keyboard.press('Enter'); await p.keyboard.press('ArrowRight');
    const after = await p.locator('.token').allTextContents(); ok(before[0] === after[1] && before[1] === after[0], before + ' → ' + after); await p.context().close();
  });
  await test('no console errors across every tab', async () => {
    const p = await page(); for (const t of ['game', 'books', 'lab', 'settings', 'phone']) { await p.click('.dock button[data-tab=' + t + ']'); await p.waitForTimeout(80); }
    await p.click('[data-act=call-start]'); await p.waitForSelector('.call'); await p.click('[data-c=hang]');
    ok(p.errors.length === 0, p.errors.join('; ')); await p.context().close();
  });
  await browser.close(); server.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
