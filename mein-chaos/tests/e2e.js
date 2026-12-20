/* Browser tests for Mein Chaos (Playwright + Chromium). Run: node mein-chaos/tests/e2e.js */
'use strict';
const http = require('http'); const fs = require('fs'); const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('Playwright is not installed; skipping browser tests.'); process.exit(0); }
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let pass = 0, fail = 0;
async function test(name, fn) { try { await fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + '\n      ' + String(e.message).split('\n')[0]); } }
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };

(async () => {
  await new Promise((r) => server.listen(0, r)); const URL = 'http://localhost:' + server.address().port + '/';
  const browser = await chromium.launch();
  const page = async (opts) => { const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 844 } }, opts || {})); await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort()); const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(URL); await p.waitForSelector('#thread'); return p; };
  const fast = async (p) => p.evaluate(() => { MC.Store.state.settings.global.pacing = 'instant'; MC.Store.save(true); });

  await test('a first visit opens Axel’s text at 00:17 with the four replies and the three destinations', async () => {
    const p = await page();
    ok(await p.isVisible('#thread'), 'thread visible'); ok((await p.textContent('.daymark')).includes('00:17'));
    ok(await p.locator('.bubble.them').count() === 3); ok(await p.locator('#chips .chip').count() === 4);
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
