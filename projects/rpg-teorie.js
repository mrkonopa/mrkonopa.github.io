/* rpg-teorie.js — teorie (výklad, videa, animace) MIMO herní postup.
   Režim jen-teorie: ?teorie=<mise> (např. rpg-mat-8.html?teorie=2-2). Hra se otevře rovnou na výkladu,
   v izolovaném úložišti (nic se neukládá, přihlášení netřeba) a bez ovládání boje.
   Renderer výkladu zůstává ten samý, který hra používá uvnitř mapy; tenhle modul jen obalí ovládání:
   „← ZPĚT“ vede tam, odkud žák přišel, „◀ předchozí / další ▶“ jde po misích ročníku, „Do hry“ otevře hru.
   Vstup volá rpg-cloud.js (attachGame) a starý odkaz z přijímaček (?preview=1&learn=…).
   © Vojtěch Konopa */
(function (root) {
  'use strict';
  const MISE = /^[0-9]-[0-9]$/;
  const HUB = 'rpg-matematika.html';
  const TEORIE = 'teorie.html'; // stránka s přehledem všech témat — cíl „← ZPĚT“, když výklad nikdo nezprostředkoval
  const st = { mid: null, projektor: false };

  /* Ploché pořadí misí ročníku z AREAS (globální const hry — na window není, čte se přes typeof). */
  function poradi() {
    const out = [];
    if (typeof AREAS === 'undefined' || !Array.isArray(AREAS)) return out;
    AREAS.forEach(a => (a.missions || []).forEach(m => out.push({ id: m.id, name: m.name || m.id })));
    return out;
  }
  function souborHry() {
    const m = /rpg-mat-[3-9]\.html/.exec(location.pathname);
    return m ? m[0] : HUB;
  }
  function css() {
    if (document.getElementById('rt-css')) return;
    const s = document.createElement('style'); s.id = 'rt-css';
    s.textContent = [
      '#teorie-nav{display:flex;gap:10px;flex-wrap:wrap;margin-top:22px}',
      '#teorie-nav .btn{flex:1 1 210px;min-width:0;min-height:44px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:6px}',
      '#teorie-nav .btn[aria-disabled="true"]{opacity:.35;pointer-events:none}',
      '#teorie-nav .rt-hra{flex-basis:100%}',
      'html.jen-teorie .rt-skryt{display:none!important}'
    ].join('\n');
    document.head.appendChild(s);
  }
  function jeStejnyPuvod(u) { try { return !!u && new URL(u).origin === location.origin; } catch (e) { return false; } }
  function zpet() {
    if (jeStejnyPuvod(document.referrer) && history.length > 1) { history.back(); return; }
    location.href = TEORIE;
  }
  function adresa(mid) {
    const p = new URLSearchParams(location.search);
    p.delete('learn'); p.delete('preview');
    p.set('teorie', mid);
    return location.pathname + '?' + p.toString() + location.hash;
  }
  function tl(rodic, text, atr, naKlik) {
    const e = document.createElement(atr && atr.href ? 'a' : 'button');
    e.className = 'btn sm'; if (!atr || !atr.href) e.type = 'button';
    Object.keys(atr || {}).forEach(k => e.setAttribute(k, atr[k]));
    e.textContent = text;
    if (naKlik) e.addEventListener('click', naKlik);
    rodic.appendChild(e);
    return e;
  }
  /* Překreslí ovládání kolem výkladu: skrývá boj a trénink, přepíše „zpět“, dodá navigaci po misích. */
  function uprav(mid) {
    const bt = document.getElementById('learn-battle-btn');
    if (bt && bt.parentElement) bt.parentElement.classList.add('rt-skryt');
    const zp = document.getElementById('learn-back-btn');
    if (zp) zp.onclick = zpet; // přepíše atribut onclick="go('area')" (v režimu jen-teorie žádná oblast není)
    const kon = document.getElementById('learn-content');
    if (!kon || !kon.parentElement) return;
    let nav = document.getElementById('teorie-nav');
    if (!nav) { nav = document.createElement('div'); nav.id = 'teorie-nav'; nav.setAttribute('role', 'navigation'); nav.setAttribute('aria-label', 'Další témata'); kon.parentElement.insertBefore(nav, kon.nextSibling); }
    while (nav.firstChild) nav.removeChild(nav.firstChild);
    const p = poradi(), i = p.findIndex(x => x.id === mid), pr = i > 0 ? p[i - 1] : null, dl = i >= 0 && i < p.length - 1 ? p[i + 1] : null;
    const jdi = x => () => { otevriMisi(x.id); root.scrollTo(0, 0); };
    const bp = tl(nav, pr ? '◀ ' + pr.name : '◀ první téma', { 'data-rt': 'predchozi', 'aria-disabled': pr ? 'false' : 'true', title: pr ? pr.name : '' }, pr ? jdi(pr) : null);
    const bd = tl(nav, dl ? dl.name + ' ▶' : 'poslední téma ▶', { 'data-rt': 'dalsi', 'aria-disabled': dl ? 'false' : 'true', title: dl ? dl.name : '' }, dl ? jdi(dl) : null);
    if (!pr) bp.setAttribute('tabindex', '-1'); if (!dl) bd.setAttribute('tabindex', '-1');
    tl(nav, '🎮 Do hry', { href: souborHry(), 'data-rt': 'hra', class: 'btn sm rt-hra' });
  }
  function otevriMisi(mid) {
    st.mid = mid;
    if (typeof root.startLearn === 'function') root.startLearn(mid);
    uprav(mid);
    try { history.replaceState(history.state, '', adresa(mid)); } catch (e) {}
  }
  /* Vstup z rpg-cloud.js. Neplatná nebo neexistující mise → první téma ročníku (nikdy prázdná obrazovka). */
  function otevri(mid, opt) {
    css();
    st.projektor = !!(opt && opt.projektor);
    document.documentElement.classList.add('jen-teorie');
    const p = poradi();
    if (!MISE.test(String(mid)) || (p.length && !p.some(x => x.id === mid))) mid = p.length ? p[0].id : mid;
    otevriMisi(mid);
  }
  /* ── Teorie uvnitř hry (mimo režim jen-teorie) ── */
  /* Z procvičování: výklad k právě trénované misi; ZPĚT vrací na rozpracované procvičování. */
  function zTreninku() {
    const mid = (typeof TR !== 'undefined' && TR && TR.mid) ? TR.mid : null;
    if (mid && typeof root.startLearn === 'function') root.startLearn(mid, 'trenink');
  }
  /* „← ZPĚT“ z výkladu uvnitř hry: podle toho, odkud se do něj přišlo (startLearn(mid, od) → LEARN_OD). */
  function zpetZVykladu() {
    const od = (typeof LEARN_OD !== 'undefined') ? LEARN_OD : 'area';
    if (od === 'trenink' && typeof root.go === 'function') {
      root.go('train'); // go('train') vykreslí výběr témat a procvičování schová
      const vyb = document.getElementById('train-picker'), hra = document.getElementById('train-play');
      if (vyb && hra && typeof TR !== 'undefined' && TR && TR.mid) { vyb.style.display = 'none'; hra.style.display = 'block'; } // stav i úloha zůstaly v DOM
      return;
    }
    if (od === 'vyber' && typeof root.go === 'function') { root.go('train'); return; } // výběr témat tréninku
    if (typeof root.go === 'function') root.go('area');
  }
  // Z procvičování se TRÉNOVAT v nabídce výkladu nehodí (vedlo by na výběr témat a ukončilo by procvičování)
  (function () {
    const s = document.createElement('style'); s.id = 'rt-css-base';
    s.textContent = '#s-learn[data-od="trenink"] [onclick="go(\'train\')"]{display:none}' +
      '@media(pointer:coarse){#train-play .btn.sm{min-height:44px}}'; // hlavička procvičování: Teorie i Konec na dotyk
    document.head.appendChild(s);
  })();
  root.RPGTeorie = { otevri, otevriMisi, poradi, zTreninku, zpetZVykladu, _zpet: zpet };
})(typeof window !== 'undefined' ? window : globalThis);
