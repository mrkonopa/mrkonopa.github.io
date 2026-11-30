/* ═══════════════════════════════════════════════════════════════════════
   mereni-fotek.js — kolik fotek a jakých stáhla stránka cesty (autor Vojtěch Konopa)
   ───────────────────────────────────────────────────────────────────────
   NEPATŘÍ do produkce a nic na stránce nemění: přečte `performance.getEntriesByType('resource')`
   a v panelu ukáže, kolik fotek z `travels/images/` se stáhlo v kterém provedení:
     náhled 640   `…/n640/…`   (mřížky všech cest)
     náhled 960   `…/n960/…`   (jen Ukrajina a ČR–BH, mají do 900 px dva velké sloupce)
     plné fotky   ostatní soubory ze `travels/images/` kromě titulních náhledů rozcestníku (`images/nahledy/`)

   Jak ji pustit (stejně jako sondu DÁLE a MĚŘENÍ z `tools/MERENI-TABLET.md`): záložka s adresou

     javascript:(function(){var s=document.createElement('script');s.src='/tools/mereni-fotek.js';document.body.appendChild(s)})()

   Otevři stránku cesty, PROJEĎ JI DOLŮ (líně načítané fotky se stahují až při rolování), klepni na záložku.
   Panel zavřeš klepnutím na něj.

   Co z čísel věřit (zjištěno na iPadu v Safari):
     • POČTY kusů v jednotlivých provedeních jsou spolehlivé — říkají, které z kandidátů v `srcset` si prohlížeč vybral.
     • MB v Safari spolehlivé NEJSOU: u 188 stažených náhledů vyšlo `transferSize` „0,0 MB“, u 2 plných fotek 0,5 MB.
       Příčinu neznám (možná mezipaměť); pro skutečný objem by šlo zkusit čisté okno (soukromé okno Safari) —
       neověřeno.
     • Paměť záznamů má strop 250 (Ukrajina jich měla 203, další stránky mohou strop překročit); nejstarší záznamy
       pak chybí a čísla jsou nižší — panel na to upozorní od 240 záznamů.
   Přesné objemy (telefon, iPad, počítač) měří test `tests/travels-nahledy.test.cjs` (`NAHLEDY_VYPIS=1`) v Chromiu
   s emulovaným zařízením, ne tahle záložka.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var R = performance.getEntriesByType('resource');
  var r = R.filter(function (e) { return /\/travels\/images\//.test(e.name) && !/\/images\/nahledy\//.test(e.name); });
  var g = { a: [0, 0], b: [0, 0], c: [0, 0] };
  r.forEach(function (e) {
    var k = /\/n640\//.test(e.name) ? 'a' : /\/n960\//.test(e.name) ? 'b' : 'c';
    g[k][0]++; g[k][1] += e.transferSize || e.encodedBodySize || 0;
  });
  function mb(x) { return (x / 1048576).toFixed(1) + ' MB'; }
  var text = 'Fotky stažené na stránce ' + location.pathname.split('/').pop() +
    '\nokno ' + innerWidth + 'x' + innerHeight + ', DPR ' + devicePixelRatio +
    '\n\nnáhled 640: ' + g.a[0] + ' ks, ' + mb(g.a[1]) +
    '\nnáhled 960: ' + g.b[0] + ' ks, ' + mb(g.b[1]) +
    '\nplné fotky: ' + g.c[0] + ' ks, ' + mb(g.c[1]) +
    '\nCELKEM: ' + r.length + ' ks, ' + mb(g.a[1] + g.b[1] + g.c[1]) +
    '\n\nzáznamů v paměti: ' + R.length + (R.length >= 240 ? ' (blízko limitu 250, čísla mohou být nižší)' : '') +
    '\n(MB v Safari nejsou spolehlivé, viz tools/mereni-fotek.js)';
  var d = document.createElement('pre');
  d.style.cssText = 'position:fixed;z-index:99999;left:8px;right:8px;top:8px;background:black;color:lime;font:16px/1.4 monospace;padding:12px;border:2px solid lime;white-space:pre-wrap';
  d.textContent = text;
  d.onclick = function () { d.remove(); };
  document.body.appendChild(d);
})();
