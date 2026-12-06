/* rpg-teorie-lista.js — horní vyhledávací lišta učitelské konzole: v jakékoli záložce projde veškerou teorii
   (jádro rpg-teorie-hledani.js; celý text se stáhne až při prvním hledání) a vybrané téma otevře k promítání v záložce
   📖 TEORIE (RPGTeorieKonzole.otevri). Tlačítko „Ukázat dětem“ promítne stránku Teorie, kde děti najdou vše
   (RPGTeorieKonzole.ukazStranku), s hledáním, které je právě v liště.
   Klávesy: / nebo Ctrl+K zaostří hledání; Enter otevře první výsledek; ↓ ↑ chodí po výsledcích; Esc zavře seznam (podruhé smaže hledání).
   Vykreslení jde jen přes textNode a mark (RPGTeorieHledani.vysledekEl), nic z dat se nevkládá jako HTML.
   © Vojtěch Konopa */
(function (root) {
  'use strict';
  const INDEX = 'rpg-teorie-index.js?v=20261210', MAX = 12;   // v rozbalovacím seznamu je nejvýš 12 výsledků, zbytek na stránce Teorie
  const q = id => document.getElementById(id);
  const slovoTema = n => (n === 1 ? 'téma' : n >= 2 && n <= 4 ? 'témata' : 'témat');
  let H = null, hl = null, vstup = null, panel = null, stavEl = null, bar = null, hotovo = false, nacitam = false, chyba = false;

  const dotaz = () => vstup.value.slice(0, 200);
  const otevrena = () => !!panel && !panel.hidden;
  const zavri = () => { if (panel) panel.hidden = true; };
  const konzoleViditelna = () => { const c = q('console'); return !!c && !c.classList.contains('hidden'); };
  const blizko = () => { const k = root.RPGTeorieKonzole; return (k && k._stav && Number(k._stav.g)) || 8; };

  function pripravIndex() {
    if (!hl || hl.maIndex() || nacitam || chyba) return;
    nacitam = true;
    H.nactiIndex(INDEX).then(I => { hl.nastavIndex(I); nacitam = false; if (dotaz().trim()) vykresli(); },
      () => { nacitam = false; chyba = true; if (dotaz().trim()) vykresli(); });
  }
  function vykresli() {
    while (panel.firstChild) panel.removeChild(panel.firstChild);
    const d = dotaz();
    if (!d.trim()) { zavri(); stavEl.textContent = ''; return; }
    if (!hl) { zavri(); stavEl.textContent = 'Hledání se nenačetlo. Obnov stránku.'; return; }
    const r = hl.hledej(d, { limit: MAX, blizko: blizko() });
    let s;
    if (!r.celkem) s = 'Nic nenalezeno. Zkus jiné nebo kratší slovo (třeba „zlomek“ místo „zlomků“).';
    else s = (r.castecne ? 'Žádné téma nemá všechna slova — ukazuji ta, která mají aspoň některá: ' : 'Nalezeno ') + r.celkem + ' ' + slovoTema(r.celkem) + '.';
    if (r.jenNazvy) s += nacitam ? ' Načítám celý text…' : chyba ? ' Celý text se nenačetl, hledám jen v názvech.' : '';
    stavEl.textContent = s;
    if (!r.celkem) { zavri(); return; }
    const ul = document.createElement('ul');
    ul.setAttribute('aria-label', 'Výsledky hledání v teorii');
    r.vysledky.forEach(v => {
      const li = document.createElement('li');
      li.appendChild(H.vysledekEl(v, v.hra + '?teorie=' + encodeURIComponent(v.id) + '&projektor=1'));
      ul.appendChild(li);
    });
    panel.appendChild(ul);
    const p = document.createElement('a');
    p.className = 'th-patka'; p.setAttribute('target', '_blank'); p.setAttribute('rel', 'noopener');
    p.setAttribute('href', 'teorie.html?hledej=' + encodeURIComponent(d.trim()));
    p.textContent = (r.celkem > r.vysledky.length ? 'Zobrazit všech ' + r.celkem + ' výsledků' : 'Otevřít hledání') + ' na stránce Teorie ↗';
    panel.appendChild(p);
    panel.hidden = false;
  }
  /* Výběr výsledku: téma se otevře v záložce Teorie (projektorový režim), seznam se zavře. */
  function vyber(a) {
    const klic = String(a.getAttribute('data-klic') || '').split(':'), k = root.RPGTeorieKonzole;
    if (!k || klic.length !== 2 || !k.otevri(klic[0], klic[1])) return;
    const nm = a.querySelector('.th-nm');
    zavri();
    stavEl.textContent = 'Otevřeno v záložce Teorie: ' + (nm ? nm.textContent : '') + '.';
  }
  function init() {
    if (hotovo) return;
    vstup = q('th-hledej'); panel = q('th-vysl'); stavEl = q('th-stav'); bar = q('th-bar');
    if (!vstup || !panel || !stavEl || !bar) return;
    hotovo = true;
    H = root.RPGTeorieHledani;
    const R = root.RPG_TEORIE_REJSTRIK;
    hl = H && R ? H.vytvor(R) : null;
    vstup.addEventListener('input', () => { pripravIndex(); vykresli(); });
    vstup.addEventListener('focus', () => { pripravIndex(); if (dotaz().trim() && !otevrena()) vykresli(); });
    vstup.addEventListener('keydown', e => {
      if (e.isComposing) return;
      const a = panel.querySelector('a.th-v');
      if (e.key === 'Enter') { if (a) { e.preventDefault(); vyber(a); } }
      else if (e.key === 'ArrowDown' && a && otevrena()) { e.preventDefault(); a.focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); if (otevrena()) zavri(); else { vstup.value = ''; stavEl.textContent = ''; } }
    });
    panel.addEventListener('keydown', e => {
      const a = e.target.closest ? e.target.closest('a') : null;
      if (!a) return;
      const vse = [...panel.querySelectorAll('a')], i = vse.indexOf(a);
      if (e.key === 'ArrowDown') { if (vse[i + 1]) { e.preventDefault(); vse[i + 1].focus(); } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); (i === 0 ? vstup : vse[i - 1]).focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); zavri(); vstup.focus(); }
    });
    panel.addEventListener('click', e => {
      const a = e.target.closest ? e.target.closest('a.th-v') : null;
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;                // Ctrl/Cmd/Shift + klik a prostřední tlačítko otevřou odkaz normálně (nové okno)
      e.preventDefault(); vyber(a);
    });
    document.addEventListener('click', e => { if (!bar.contains(e.target)) zavri(); });
    bar.addEventListener('focusout', e => { if (e.relatedTarget && !bar.contains(e.relatedTarget)) zavri(); });
    document.addEventListener('keydown', e => {
      if (e.defaultPrevented || !konzoleViditelna() || e.altKey) return;
      const lomitko = e.key === '/' && !e.shiftKey && !e.ctrlKey && !e.metaKey;
      const ctrlK = (e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K');
      if (!lomitko && !ctrlK) return;
      const c = e.target, tag = c && c.tagName;
      if (lomitko && (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (c && c.isContentEditable))) return;
      e.preventDefault(); vstup.focus(); vstup.select();
    });
    const deti = q('th-deti');
    if (deti) deti.addEventListener('click', () => {
      const d = dotaz().trim(), k = root.RPGTeorieKonzole;
      if (!k || !k.ukazStranku(d)) return;
      zavri();
      stavEl.textContent = 'Promítá se stránka Teorie pro děti' + (d ? ' s hledáním „' + d + '“' : '') + '.';
    });
  }
  root.RPGTeorieLista = { init };
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init(); }
})(typeof window !== 'undefined' ? window : globalThis);
