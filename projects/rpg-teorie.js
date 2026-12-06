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
      'html.jen-teorie .rt-skryt{display:none!important}',
      // hra pod teorií běží (startGame), ale nic z ní nesmí „vyskakovat“: denní série dává plovoucí „+5 kr“ (6.–9. ročník), odznaky toast
      'html.jen-teorie .float-txt,html.jen-teorie .ach-toast{display:none!important}',
      // projektorový režim: celé písmo se zvětší podle šířky okna (zoom = --rt-zoom, počítá ho JS), bez odkazu do hry
      'html.projektor #s-learn .wrap{zoom:var(--rt-zoom,1.4);max-width:none}',
      'html.projektor #teorie-nav .rt-hra{display:none}',
      '#teorie-napoveda{display:none;margin-top:14px;font-size:12px;color:var(--muted,#8896a6);text-align:center}',
      'html.projektor #teorie-napoveda{display:block}'
    ].join('\n');
    document.head.appendChild(s);
  }
  function jeStejnyPuvod(u) { try { return !!u && new URL(u).origin === location.origin; } catch (e) { return false; } }
  /* Z přijímaček se teorie otevírá v NOVÉM panelu (rozbor testu a rozepsané procvičování žijí jen v paměti stránky a po návratu
     bez uložené stránky zmizí): „← ZPĚT“ ten panel zavře a žák je zase tam, kde byl. Zavírá se JEN panel bez vlastní historie,
     který přišel z přijímaček — kdo teorii otevřel ze záložky nebo ručně, o panel nepřijde. Když prohlížeč zavření nepovolí,
     ukáže se aspoň přehled témat. */
  function zPrijimacek() {
    try { const r = new URL(document.referrer); return r.origin === location.origin && r.pathname.indexOf('/prijimacky-matematika/') >= 0; } catch (e) { return false; }
  }
  function zpet() {
    if (jeStejnyPuvod(document.referrer) && history.length > 1) { history.back(); return; }
    if (zPrijimacek() && history.length <= 1) {
      try { root.close(); } catch (e) {}
      setTimeout(() => { location.href = TEORIE; }, 300);   // zavřeno = tahle řádka už neběží
      return;
    }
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
    let nap = document.getElementById('teorie-napoveda');
    if (!nap) { nap = document.createElement('p'); nap.id = 'teorie-napoveda'; nav.parentElement.insertBefore(nap, nav.nextSibling); }
    nap.textContent = '← → předchozí a další téma · F celá obrazovka';
    // v projektoru je animace hned rozbalená (přehrát ji ale musí učitel, prohlížeč automatické spuštění nepouští)
    if (st.projektor) document.querySelectorAll('#learn-content .learn-anim').forEach(d => { d.open = true; });
  }
  /* ── Projektorový režim (&projektor=1): velké písmo, klávesy ← → (téma) a F (celá obrazovka) ── */
  function zoomProjektoru() {
    const z = Math.max(1.4, Math.min(2.2, root.innerWidth / 1000));   // 1920 px → 1,92; menší okno nejméně 1,4 (nejmenší text výkladu 13 px → ≥ 18 px)
    document.documentElement.style.setProperty('--rt-zoom', z.toFixed(2));
  }
  function celaObrazovka() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
    } catch (e) {}
  }
  function jdiRel(d) {
    const p = poradi(), i = p.findIndex(x => x.id === st.mid), j = i + d;
    if (i >= 0 && j >= 0 && j < p.length) { otevriMisi(p[j].id); root.scrollTo(0, 0); }
  }
  function klavesy(e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const c = e.target, tag = c && c.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'VIDEO') return; // šipky patří ovládání videa a polím
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); jdiRel(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); jdiRel(-1); }
    else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); celaObrazovka(); }
  }
  function zapniProjektor() {
    document.documentElement.classList.add('projektor');
    zoomProjektoru();
    root.addEventListener('resize', zoomProjektoru);
    document.addEventListener('keydown', klavesy);
  }
  /* Je-li stránka v rámu učitelské konzole (rpg-teorie-konzole.js), dá jí vědět, které téma se právě ukazuje: učitel ho může změnit
     uvnitř rámu (klávesy, tlačítka předchozí / další) a výběr v konzoli se musí držet s tím. Mise se jmenují stejně v každém
     ročníku, proto zpráva nese i hru — opožděná zpráva staré hry po přepnutí ročníku se přeskočí. */
  function oznam(mid) {
    try { if (root.parent && root.parent !== root) root.parent.postMessage({ rpgTeorie: 1, mid: mid, hra: souborHry() }, location.origin); } catch (e) {}
  }
  function otevriMisi(mid) {
    st.mid = mid;
    if (typeof root.startLearn === 'function') root.startLearn(mid);
    uprav(mid);
    try { history.replaceState(history.state, '', adresa(mid)); } catch (e) {}
    oznam(mid);
  }
  /* Vstup z rpg-cloud.js. Neplatná nebo neexistující mise → první téma ročníku (nikdy prázdná obrazovka). */
  function otevri(mid, opt) {
    css();
    st.projektor = !!(opt && opt.projektor);
    document.documentElement.classList.add('jen-teorie');
    if (st.projektor) zapniProjektor();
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
