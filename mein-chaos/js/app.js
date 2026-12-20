/* Mein Chaos — shell: tabs, rendering, one delegated click handler, mobile keyboard handling, preferences, boot. */
(function (g) {
  'use strict';
  const MC = g.MC; const UI = MC.UI;
  const App = MC.App = {};
  const S = () => MC.Store.state;
  const VIEWS = { game: () => MC.Game, books: () => MC.Books, lab: () => MC.Lab, settings: () => MC.Settings };

  App.setTab = function (tab) {
    S().ui.tab = tab; if (tab !== 'phone') S().ui.stage = tab;
    MC.Store.save(); App.render();
    const pane = document.getElementById(tab === 'phone' ? 'phone' : 'stage');
    const sc = pane.querySelector('.scroll'); if (sc && tab !== 'phone' && tab !== S().ui._lastTab) sc.scrollTop = 0;
    S().ui._lastTab = tab;
  };
  App.render = function () {
    const tab = S().ui.tab || 'phone';
    document.body.dataset.tab = tab;
    document.querySelectorAll('.dock button').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
    const stageView = tab === 'phone' ? (S().ui.stage || 'game') : tab;
    const phone = document.getElementById('phone'); const stage = document.getElementById('stage');
    // keep focus and scroll where the user was
    const active = document.activeElement; const activeId = active && active.id; const selStart = active && active.selectionStart;
    const ps = phone.querySelector('.scroll'); const pTop = ps ? ps.scrollTop : 0;
    const ss = stage.querySelector('.scroll'); const sTop = ss ? ss.scrollTop : 0;
    MC.Phone.render(phone);
    const desktop = g.matchMedia && g.matchMedia('(min-width: 960px)').matches;
    if (tab !== 'phone' || desktop) { (VIEWS[stageView] || VIEWS.game)().render(stage); }
    const ps2 = phone.querySelector('.scroll'); if (ps2) ps2.scrollTop = pTop;
    const ss2 = stage.querySelector('.scroll'); if (ss2 && stage.dataset.view === stageView && !App._jump) ss2.scrollTop = sTop;
    stage.dataset.view = stageView; App._jump = false;
    if (activeId) { const el = document.getElementById(activeId); if (el && el !== document.activeElement) { el.focus(); try { if (selStart != null) el.setSelectionRange(selStart, selStart); } catch (e) { /* not a text field */ } } }
  };
  App.applyPrefs = function () {
    const s = S().settings;
    document.documentElement.style.setProperty('--scale', s.textScale || 1);
    document.body.classList.toggle('reduce-motion', !!s.reducedMotion);
    if (!s.sound) MC.V.stop();
  };

  function onClick(e) {
    const el = e.target.closest('[data-act], .dock button'); if (!el) return;
    if (el.matches('.dock button')) { App.setTab(el.dataset.tab); return; }
    const act = el.dataset.act;
    if (act === 'tab') { document.getElementById('overlay').innerHTML = ''; App.setTab(el.dataset.tab); return; }
    if (act === 'upload-portrait') { UI.uploadPortrait(); return; }
    if (act === 'close-overlay') { document.getElementById('overlay').innerHTML = ''; return; }
    if (act === 'game-new' || act === 'game-continue') { App._jump = true; }
    if (act === 'books-new') { App._jump = true; }
    for (const v of [MC.Phone, MC.Game, MC.Books, MC.Lab, MC.Settings]) { const r = v.act(act, el); if (r) { if (r && r.then) r.catch((err) => { console.error(err); UI.toast('Something went wrong: ' + err.message); }); return; } }
  }
  function onChange(e) {
    const el = e.target.closest('[data-act-change]'); if (!el) return;
    const act = el.dataset.actChange;
    for (const v of [MC.Books, MC.Lab]) if (v.change && v.change(act, el)) return;
  }

  /* Mobile keyboard: keep the composer and the route buttons above it. */
  function watchKeyboard() {
    const vv = g.visualViewport; if (!vv) return;
    const update = () => {
      const kb = g.innerHeight - vv.height > 140 && /^(TEXTAREA|INPUT)$/.test((document.activeElement || {}).tagName || '');
      document.body.classList.toggle('kb', kb);
      document.querySelector('.app').style.height = kb ? vv.height + 'px' : '';
      if (kb) { const th = document.getElementById('thread'); if (th) th.scrollTop = th.scrollHeight; }
    };
    vv.addEventListener('resize', update); vv.addEventListener('scroll', update);
    document.addEventListener('focusin', () => setTimeout(update, 60)); document.addEventListener('focusout', () => setTimeout(update, 60));
  }

  App.boot = function () {
    MC.Store.load();
    const st = S();
    st.lab.sessions = (st.lab.sessions || 0) + 1;
    // A first visit always opens Axel's text thread.
    if (!st.ui.tab || st.ui.firstVisitDone !== true) { st.ui.tab = 'phone'; st.ui.firstVisitDone = true; }
    MC.AD.ensure(st);
    MC.Store.save(true);
    App.applyPrefs();
    UI.bindDialogue(document.body);
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    g.addEventListener('pagehide', () => MC.Store.flush());
    document.addEventListener('visibilitychange', () => { if (document.hidden) MC.Store.flush(); });
    let rt = null; g.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(App.render, 150); });
    watchKeyboard();
    App.render();
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', App.boot); else App.boot();
})(typeof window !== 'undefined' ? window : globalThis);
