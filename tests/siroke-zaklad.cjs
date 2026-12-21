/* Srovnávací („stará“) verze `projects/rpg-siroke.css` pro testy, že se telefon a tablet na výšku širokými pravidly nezměnily.
   Oddíl OBRÁZKY OBLASTÍ (21. 12. 2026) platí schválně na VŠECH šířkách (velikost, zešednutí zamčených), takže musí být v obou variantách;
   co má dělat, měří `rpg-ikony.test.cjs`. Všechno ostatní se porovnává dál: prosáklé široké pravidlo oddíl nezakryje.
   Jedno místo pro rpg-siroke, rpg-siroke-obrazovky, rpg-siroke-boj a rpg-profil-uvod. */
'use strict';
const ZNACKA = '/* OBRÁZKY OBLASTÍ';
/* css do značky nového oddílu (bez značky = prázdný začátek) + oddíl obrázků; chybějící značka je chyba, ne tiché prázdno */
function zaklad(css, doZnacky) {
  const o = css.indexOf(ZNACKA); if (o < 0) throw new Error('v rpg-siroke.css chybí oddíl „' + ZNACKA + '“');
  let i = 0; if (doZnacky) { i = css.indexOf(doZnacky); if (i < 0) throw new Error('v rpg-siroke.css chybí značka ' + doZnacky); }
  return css.slice(0, Math.min(i, o)) + '\n' + css.slice(o);
}
module.exports = { zaklad };
