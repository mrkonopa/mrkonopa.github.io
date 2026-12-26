/* rpg-teorie-konzole.js — záložka „📖 TEORIE“ v učitelské konzoli: výklad, videa a animace k promítání při hodině.
   Učitel vybere ročník a téma (seznam z generovaného rejstříku rpg-teorie-rejstrik.js) a teorie se otevře v rámu
   v projektorovém režimu hry (rpg-mat-N.html?teorie=<mise>&projektor=1): bez herního postupu, nic se neukládá.
   Přepínání témat ve stejné hře jde bez znovunačtení (rám je ze stejného původu, volá se RPGTeorie.otevriMisi).
   Ovládání z klávesnice: ← → téma, F celá obrazovka. Odkaz pro žáky (bez &projektor=1) se dá zkopírovat.
   Zvenčí (horní lišta s hledáním, rpg-teorie-lista.js): otevri(g, mid) otevře téma, ukazStranku(dotaz) promítne stránku Teorie,
   kde děti najdou vše (teorie.html, volitelně s hledáním).
   © Vojtěch Konopa */
(function (root) {
  'use strict';
  const KLIC = 'RPG_UCITEL_TEORIE';
  let R = null, hotovo = false;
  const st = { g: '8', mid: null, rezim: 'tema', dotaz: '' };   // rezim: 'tema' = výklad jednoho tématu, 'stranka' = stránka Teorie pro děti

  const el = (tag, attr, rodic, text) => {
    const e = document.createElement(tag);
    Object.keys(attr || {}).forEach(k => e.setAttribute(k, attr[k]));
    if (text != null) e.textContent = text;
    if (rodic) rodic.appendChild(e);
    return e;
  };
  const q = id => document.getElementById(id);
  const jeRocnik = g => !!R && Object.prototype.hasOwnProperty.call(R, String(g));
  const ploche = g => R[g].oblasti.flatMap(o => o.mise.map(m => Object.assign({ oblast: o.nazev }, m)));
  const adresa = (g, mid, projektor) => R[g].hra + '?teorie=' + encodeURIComponent(mid) + (projektor ? '&projektor=1' : '');
  const absolutni = rel => new URL(rel, location.href).href;
  const adresaStranky = projektor => { const p = new URLSearchParams(); if (st.dotaz) p.set('hledej', st.dotaz); if (projektor) p.set('projektor', '1'); const s = p.toString(); return 'teorie.html' + (s ? '?' + s : ''); };
  const nacti = () => { try { const [g, m] = String(localStorage.getItem(KLIC) || '').split('|'); return jeRocnik(g) ? { g, m } : null; } catch (e) { return null; } };
  const uloz = () => { try { localStorage.setItem(KLIC, st.g + '|' + st.mid); } catch (e) {} };

  function tlacitkaRocniku() {
    const k = q('th-rocniky'); while (k.firstChild) k.removeChild(k.firstChild);
    Object.keys(R).forEach(g => {
      const b = el('button', { type: 'button', class: 'mini', 'data-rocnik': g, 'aria-pressed': String(g === st.g), 'aria-label': g + '. ročník, ' + R[g].svet }, k, g + '.');
      b.addEventListener('click', () => { st.g = g; st.rezim = 'tema'; st.mid = ploche(g)[0].id; vybery(); zobraz(); });
    });
  }
  function vybery() {
    q('th-rocniky').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute('data-rocnik') === st.g)));
    const sel = q('th-tema'); while (sel.firstChild) sel.removeChild(sel.firstChild);
    R[st.g].oblasti.forEach(o => {
      const og = el('optgroup', { label: o.nazev }, sel);
      o.mise.forEach(m => el('option', { value: m.id }, og, m.nazev + (m.inter ? ' · kresba' : m.anim ? ' · animace' : '')));
    });
    sel.value = st.mid;
  }
  function stavTlacitek() {
    const p = ploche(st.g), i = p.findIndex(x => x.id === st.mid);
    q('th-pred').disabled = i <= 0; q('th-dalsi').disabled = i < 0 || i >= p.length - 1;
    q('th-tema').value = st.mid;
    if (st.rezim === 'stranka') {
      q('th-nove').setAttribute('href', adresaStranky(true));
      q('th-odkaz').value = absolutni(adresaStranky(false));
      q('th-nazev').textContent = 'Stránka Teorie pro děti' + (st.dotaz ? ' · hledání „' + st.dotaz + '“' : '');
      return;
    }
    q('th-nove').setAttribute('href', adresa(st.g, st.mid, true));
    q('th-odkaz').value = absolutni(adresa(st.g, st.mid, false));
    q('th-nazev').textContent = R[st.g].svet + ' · ' + (p[i] ? p[i].nazev : '');
  }
  /* Rám: pokud už ukazuje tutéž hru a stránka je načtená, jen se přepne téma (bez znovunačtení hry). */
  function zobraz() {
    uloz(); stavTlacitek();
    const f = q('th-iframe'), cil = adresa(st.g, st.mid, true), hra = R[st.g].hra;
    if (st.rezim === 'stranka') { const c = adresaStranky(true); if (f.getAttribute('src') !== c) f.setAttribute('src', c); return; }
    try {
      const w = f.contentWindow;
      if (w && w.location && w.location.pathname.endsWith('/' + hra) && w.RPGTeorie && typeof w.RPGTeorie.otevriMisi === 'function' && w.document.getElementById('learn-content')) {
        w.RPGTeorie.otevriMisi(st.mid); w.scrollTo(0, 0); return;
      }
    } catch (e) { /* jiný původ nebo rám ještě není hotový → načte se znovu */ }
    f.setAttribute('src', cil);
  }
  function jdi(d) {
    const p = ploche(st.g), i = p.findIndex(x => x.id === st.mid), j = i + d;
    if (i < 0 || j < 0 || j >= p.length) return;
    st.mid = p[j].id; st.rezim = 'tema'; zobraz();
  }
  function celaObrazovka() {
    const w = q('th-okno-wrap');
    try { if (document.fullscreenElement) document.exitFullscreen(); else if (w.requestFullscreen) w.requestFullscreen(); } catch (e) {}
  }
  function klavesy(e) {
    const panel = q('t-teorie');
    if (!panel || panel.classList.contains('hidden')) return;
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowRight') { e.preventDefault(); jdi(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); jdi(-1); }
    else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); celaObrazovka(); }
  }
  function kopirovat() {
    const i = q('th-odkaz'), z = q('th-zprava');
    const hotovoMsg = () => { z.textContent = 'Odkaz pro žáky je zkopírovaný.'; };
    const zaloha = () => { i.focus(); i.select(); z.textContent = 'Označeno — zkopíruj klávesami Ctrl+C.'; };
    try { navigator.clipboard.writeText(i.value).then(hotovoMsg, zaloha); } catch (e) { zaloha(); }
  }
  function init() {
    if (hotovo) return;
    R = root.RPG_TEORIE_REJSTRIK;
    const panel = q('t-teorie');
    if (!R || !panel) { if (panel) panel.textContent = 'Rejstřík teorie se nenačetl (rpg-teorie-rejstrik.js).'; return; }
    hotovo = true;
    const u = nacti();
    st.g = u ? u.g : '8';
    st.mid = u && ploche(st.g).some(x => x.id === u.m) ? u.m : ploche(st.g)[0].id;
    tlacitkaRocniku(); vybery();
    q('th-tema').addEventListener('change', () => { st.mid = q('th-tema').value; st.rezim = 'tema'; zobraz(); });
    q('th-pred').addEventListener('click', () => jdi(-1));
    q('th-dalsi').addEventListener('click', () => jdi(1));
    q('th-cela').addEventListener('click', celaObrazovka);
    q('th-kopirovat').addEventListener('click', kopirovat);
    document.addEventListener('keydown', klavesy);
    /* téma změněné uvnitř rámu (klávesy, tlačítka předchozí / další): zpráva nese hru i téma, cizí a opožděné zprávy se přeskočí */
    root.addEventListener('message', e => {
      const f = q('th-iframe');
      if (!f || e.source !== f.contentWindow || e.origin !== location.origin) return;
      const d = e.data;
      if (d && d.rpgTeorie === 1 && st.rezim === 'stranka') {      // dítě (nebo učitel) v promítnuté stránce Teorie klikl na téma: rám je teď ve hře, konzole se srovná
        const g2 = Object.keys(R).find(k => R[k].hra === d.hra);
        if (g2 && typeof d.mid === 'string' && R[g2].oblasti.some(o => o.mise.some(m => m.id === d.mid))) { st.g = g2; st.mid = d.mid; st.rezim = 'tema'; uloz(); vybery(); stavTlacitek(); }
        return;
      }
      if (!d || d.rpgTeorie !== 1 || d.hra !== R[st.g].hra || typeof d.mid !== 'string' || !ploche(st.g).some(x => x.id === d.mid)) return;
      if (d.mid !== st.mid) { st.mid = d.mid; uloz(); stavTlacitek(); }
    });
    document.addEventListener('fullscreenchange', () => { q('th-cela').textContent = document.fullscreenElement ? '✕ Zavřít celou obrazovku' : '⛶ Celá obrazovka'; });
    zobraz();
  }
  /* Z horní lišty s hledáním: otevře téma (ročník g, mise mid) v záložce Teorie; false, když takové téma není. */
  function otevri(g, mid) {
    R = R || root.RPG_TEORIE_REJSTRIK;
    g = String(g);
    if (!R || !jeRocnik(g) || !R[g].oblasti.some(o => o.mise.some(m => m.id === mid))) return false;
    if (!hotovo) { try { localStorage.setItem(KLIC, g + '|' + mid); } catch (e) {} }          // první otevření načte hned správné téma, ne to naposledy zapamatované
    const tab = document.querySelector('.tab[data-tab="teorie"]');
    if (tab && !tab.classList.contains('on')) tab.click();
    init();
    if (!hotovo) return false;
    if (st.g !== g || st.mid !== mid || st.rezim !== 'tema') { st.g = g; st.mid = mid; st.rezim = 'tema'; vybery(); zobraz(); }
    return true;
  }
  /* Promítne stránku Teorie pro děti (teorie.html), s hledáním, když nějaké je; stránka v projektorovém režimu napíše svou adresu. */
  function ukazStranku(dotaz) {
    R = R || root.RPG_TEORIE_REJSTRIK;
    if (!R) return false;
    st.rezim = 'stranka'; st.dotaz = String(dotaz || '').trim().slice(0, 200);          // dřív než init(), ať se první otevření nenačte dvakrát
    const tab = document.querySelector('.tab[data-tab="teorie"]');
    if (tab && !tab.classList.contains('on')) tab.click();
    init();
    if (!hotovo) return false;
    zobraz();                                                                            // stejná adresa rámu se znovu nenačítá
    return true;
  }
  root.RPGTeorieKonzole = { init, otevri, ukazStranku, _stav: st };
})(typeof window !== 'undefined' ? window : globalThis);
