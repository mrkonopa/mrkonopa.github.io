/* pole-po-navratu.test.cjs — pole, jehož hodnota patří ke stavu stránky, NESMÍ mít autocomplete (Safari ho po návratu Zpět vyprázdní).
   Safari (WebKit) vrací při návratu tlačítkem Zpět stránku z paměti (bfcache); pole s autocomplete="off" přitom VYPRÁZDNÍ, ačkoli zbytek stránky
   (JS stav, seznam výsledků, běžící odpočet) zůstane. Chromium to nedělá, takže prohlížečové testy v bráně vadu nevidí — našel ji 9. 12. 2026 skutečný
   WebKit (`node tools/safari-sonda.cjs`, mimo bránu: CI nemá WebKitWebDriver). Tady se hlídá PŘÍČINA ve zdroji:
     1) stránka Teorie, pole hledání `#hledej` — seznam výsledků zůstal, dotaz z pole zmizel,
     2) test nanečisto, pole odpovědí `cm-p-…` — napsané odpovědi zmizely z polí i z uloženého průběhu (`ulozBeh` je po chvíli přepsal prázdným stavem).
   Test se ověřuje sám: kontrola musí pole VŮBEC NAJÍT (jinak by prošla naprázdno) a sabotáž (atribut vrácený do zdroje) ji musí shodit. Čistý Node. */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let ok = 0, bad = 0;
const t = (c, m) => { if (c) ok++; else { bad++; console.log('  ❌ ' + m); } };

/* Značky <input …> ze zdroje, které odpovídají vzoru. U testu nanečisto je pole sestavené v řetězci JS, proto se čte zdroj, ne DOM. */
function pole(zdroj, vzor) {
  const out = []; let i = 0;
  while ((i = zdroj.indexOf('<input', i)) >= 0) {
    const j = zdroj.indexOf('>', i);
    if (j < 0) break;
    const znacka = zdroj.slice(i, j + 1);
    if (vzor.test(znacka)) out.push(znacka);
    i = j + 1;
  }
  return out;
}
const MA_AC = z => /\bautocomplete\s*=/.test(z);
const MISTA = [
  ['stránka Teorie: pole hledání', 'projects/teorie.html', /id="hledej"/],
  ['test nanečisto: pole odpovědí', 'projects/prijimacky-matematika/test.html', /id="cm-p-/]
];
for (const [popis, soubor, vzor] of MISTA) {
  const zdroj = fs.readFileSync(path.join(R, soubor), 'utf8');
  const p = pole(zdroj, vzor);
  t(p.length === 1, `${popis}: ve zdroji má být právě 1 takové pole, nalezeno ${p.length}`);
  p.forEach(z => t(!MA_AC(z), `${popis}: pole nesmí mít autocomplete (Safari ho po návratu Zpět vyprázdní): ${z.slice(0, 120)}`));
  // sabotáž: atribut se vrátí do zdroje — kontrola ho musí chytit
  if (p.length) {
    const sab = zdroj.replace(p[0], p[0].slice(0, -1) + ' autocomplete="off">');
    t(sab !== zdroj, `${popis}: sabotáž se aplikovala`);
    t(pole(sab, vzor).filter(MA_AC).length === 1, `${popis}: sabotáž (autocomplete="off" ve zdroji) je chycena`);
  }
}
console.log(`\n  VÝSLEDEK: ${ok} ✅ / ${bad} ❌`);
process.exit(bad ? 1 : 0);
