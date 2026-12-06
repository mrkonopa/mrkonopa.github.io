/* prijimacky-vyklad.test.cjs — odkazy z rozboru na výklad a video.
   Čistý Node, auto-discovery v tests/run-ci.cjs.

   Hlavní úkol: hlídat KOPII. prijimacky-topics.js nese id videí opsaná
   z rpg-learn-6/7/8/9.js, protože přijímačkové stránky ty moduly nenačítají
   (~240 KB navíc jen kvůli jednomu odkazu). Kopie se může s originálem
   rozejít a nikde by to nespadlo — proto se porovnává znak po znaku.
   Stejný vzor jako rpg-hero-portraits.js. */

const path = require('path');
const ROOT = path.join(__dirname, '..');       // NIKDY natvrdo /home/user — CI má jinou cestu

global.window = {};
require(path.join(ROOT, 'projects/prijimacky-matematika/prijimacky-topics.js'));
const T = global.window.PZ_TOPICS;
const LEARN = {};
for (const g of [6, 7, 8, 9]) { require(path.join(ROOT, 'projects/rpg-learn-' + g + '.js')); LEARN[g] = global.window['RPG_LEARN_' + g]; }

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✅ ' + m); } else { fail++; console.log('  ❌ ' + m); } };

console.log('── Přijímačky: odkaz na výklad ──');

ok(typeof T.vykladProSlot === 'function' && typeof T.vykladUrl === 'function' && typeof T.videoUrl === 'function',
  'PZ_TOPICS vystavuje vykladProSlot / vykladUrl / videoUrl');

// ── posbírej všechny nabízené výklady: 16 pozic testu + 10 okruhů ──
const vyklady = [];
for (let i = 0; i < 16; i++) { const v = T.vykladProSlot(i); if (v) vyklady.push({ kde: 'pozice ' + (i + 1), v }); }
for (const t of T.list) { const v = T.vykladProOkruh(t.id); if (v) vyklady.push({ kde: 'okruh ' + t.id, v }); }

// Úlohy s vlastním tématem poznané podle názvu (útvary ve čtvercové síti → osová souměrnost).
for (const tit of Object.keys(T.vykladTitul)) { const v = T.vykladProUlohu({ no: 8, okruh: 'geometrie', title: tit }); if (v) vyklady.push({ kde: 'název „' + tit + '"', v }); }

// Pojistka proti auditu, který nic neviděl: všech 16 pozic + 10 okruhů + 2 názvy.
ok(vyklady.length === 28, 'zkontrolováno ' + vyklady.length + ' odkazů (čekáno 28 = 16 pozic + 10 okruhů + 2 názvy úloh)');
{
  const vS = T.vykladProUlohu({ no: 8, okruh: 'geometrie', title: 'Útvary ve čtvercové síti' }), vD = T.vykladProUlohu({ no: 8, okruh: 'geometrie', title: 'Dlaždice' });
  ok(vS && vS.mise === '5-1' && /souměrnost/i.test(vS.nazev), 'útvary ze čtverců vedou na výklad osové souměrnosti, ne na obvod a obsah');
  ok(vD && vD.mise !== '5-1', 'úloha bez vlastního výkladu (Dlaždice) dál padá na okruh / pozici');
  ok(T.vykladProUlohu({ no: 8, title: '__proto__' }) !== null && T.vykladProUlohu({ no: 8, title: 'constructor' }) !== null, 'název „__proto__“ ani „constructor“ výklad nezmate');
}

// ── 1) mise musí v příslušném ročníku SKUTEČNĚ existovat ──
const chybi = vyklady.filter(x => !(LEARN[x.v.hra] && LEARN[x.v.hra][x.v.mise]));
ok(chybi.length === 0, 'každý odkaz míří na existující misi výkladu' +
  (chybi.length ? ' — chybí ' + chybi.map(x => x.kde + ' → g' + x.v.hra + '/' + x.v.mise).join(', ') : ''));

// ── 2) KOPIE id videa se nesmí rozejít s originálem ──
const rozesle = [];
for (const x of vyklady) {
  const mise = LEARN[x.v.hra] && LEARN[x.v.hra][x.v.mise];
  if (!mise) continue;
  const orig = mise.video && mise.video.id;
  if (x.v.video !== orig) rozesle.push(x.kde + ': kopie „' + x.v.video + '" ≠ originál „' + orig + '" (g' + x.v.hra + '/' + x.v.mise + ')');
}
ok(rozesle.length === 0, 'id videa se shoduje s rpg-learn' + (rozesle.length ? ' — ' + rozesle.join(' | ') : ''));

// ── 3) tvar id (YouTube má 11 znaků) ──
const spatneId = vyklady.filter(x => x.v.video && !/^[A-Za-z0-9_-]{11}$/.test(x.v.video));
ok(spatneId.length === 0, 'všechna id videí mají platný tvar' + (spatneId.length ? ' — ' + spatneId[0].v.video : ''));

// ── 4) adresa výkladu vede do režimu jen-teorie (?teorie=<mise>): izolované úložiště, žákův postup se nepřepíše ──
const mimoRezim = vyklady.filter(x => !/[?&]teorie=[0-9]-[0-9]$/.test(T.vykladUrl(x.v)));
ok(mimoRezim.length === 0, 'každý odkaz na výklad jde do režimu jen-teorie (?teorie=<mise>)' +
  (mimoRezim.length ? ' — ' + mimoRezim[0].kde + ': ' + T.vykladUrl(mimoRezim[0].v) : ''));
// … a otevírá se v NOVÉM panelu: rozbor testu i rozepsané procvičování žijí jen v paměti stránky (KONTROLY #164)
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
ok(typeof T.vykladAtributy === 'function', 'PZ_TOPICS vystavuje vykladAtributy (jediné místo, kde se skládá odkaz na výklad)');
const atr = vyklady.map(x => T.vykladAtributy(x.v, esc));
ok(atr.every(a => /\btarget="_blank"/.test(a) && /\brel="noopener"/.test(a)), 'odkaz na výklad se otevírá v novém panelu (target="_blank" rel="noopener")');
ok(vyklady.every((x, i) => atr[i].indexOf('href="' + esc(T.vykladUrl(x.v)) + '"') === 0), 'atributy nesou adresu výkladu jako href');
ok(T.vykladAtributy({ hra: 8, mise: '2-1"><b>' }, esc).indexOf('"><b>') === -1, 'adresa v atributu se escapuje (hodnota „mise“ nikdy neukončí atribut)');

// ── 5) relativní cesta z /projects/prijimacky-matematika/ musí vést na ../rpg-mat-N.html ──
const spatnaCesta = vyklady.filter(x => !/^\.\.\/rpg-mat-[6789]\.html\?/.test(T.vykladUrl(x.v)));
ok(spatnaCesta.length === 0, 'cesta ke hře je ../rpg-mat-N.html (soubor je v podsložce projects/)' +
  (spatnaCesta.length ? ' — ' + T.vykladUrl(spatnaCesta[0].v) : ''));

// ── 6) obsluha ?teorie= (nový odkaz) a ?learn= (starý, v uložených stránkách) musí v rpg-cloud.js existovat a ověřovat tvar ──
const fs = require('fs');
const cloud = fs.readFileSync(path.join(ROOT, 'projects/rpg-cloud.js'), 'utf8');
ok(/params\.get\('teorie'\)/.test(cloud) && /params\.has\('teorie'\)/.test(cloud), 'rpg-cloud.js obsluhuje parametr teorie (režim jen-teorie)');
ok(/\/\^\[0-9\]-\[0-9\]\$\/\.test\(mid\)/.test(cloud), 'tvar mise z ?teorie= se ověřuje regulárním výrazem (neplatná = první téma)');
ok(/params\.get\('learn'\)/.test(cloud), 'rpg-cloud.js dál čte starý parametr learn');
ok(/\/\^\[0-9\]-\[0-9\]\$\/\.test\(learnMid\)/.test(cloud), 'tvar mise z adresy se ověřuje regulárním výrazem');
ok(/if \(preview && learnMid/.test(cloud), 'výklad se otevře JEN v preview režimu (jinak by sáhl na žákův save)');

// ── 7) pozice 16 patří geometrii ──
// Dřív nepatřila ŽÁDNÉMU okruhu, takže se neobjevovala v procvičování ani v diagnostice.
// Většina jejích obrazců je geometrie (číselné řady nesou vlastní okruh). Kdyby ze slots
// vypadla, tenhle řádek spadne.
const p16 = T.vykladProSlot(15);
ok(T.topicsForSlot(15).indexOf('geometrie') !== -1, 'pozice 16 patří okruhu geometrie');
ok(p16 !== null && /[Oo]bvod a obsah/.test(p16.nazev), 'pozice 16 dostává odkaz na výklad (' + (p16 ? p16.nazev : 'ŽÁDNÝ') + ')');

// ── 8) úloha s vlastním okruhem ──
/* Pozice 11 ostrého testu střídá tělesa, kruhové diagramy, mapu i mnohoúhelníky,
   takže úloha nese `okruh` a ten má přednost před mapováním pozice. Bez toho by
   procvičování „Tělesa" nabídlo kruhový diagram a chyba v diagramu by se v rozboru
   připsala tělesům. Kontroluje se se SKUTEČNOU bankou, ne s vymyšlenou úlohou. */
global.ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
global.gcd = function gcd(a, b) { return b ? gcd(b, a % b) : Math.abs(a); };
global.cz = n => String(n).replace('.', ',');
global.skl = (n, o, f, m) => (n === 1 ? o : (n >= 2 && n <= 4 ? f : m));
['svgTriangle', 'svgLineGraph', 'svgCylinder', 'svgCone', 'svgSphere', 'svgSimilar',
  'svgCuboid', 'svgSloupce', 'svgTezitko'].forEach(f => { global[f] = () => '<svg></svg>'; });
require(path.join(ROOT, 'projects', 'rpg-cermat-9.js'));
const BANKA = global.window.RPG_CERMAT_9, OKRUHY = new Set(T.list.map(x => x.id));
const sOkruhem = {}, bezOkruhu = {}, spatnyOkruh = new Set();
for (let i = 0; i < BANKA.slotCount(); i++) for (let b = 0; b < 400; b++) {
  const t = BANKA.genSlot(i);
  if (t.okruh === undefined) { bezOkruhu[i] = (bezOkruhu[i] || 0) + 1; continue; }
  sOkruhem[i] = (sOkruhem[i] || 0) + 1;
  if (!OKRUHY.has(t.okruh)) spatnyOkruh.add(t.title + ': „' + t.okruh + '"');
}
ok(spatnyOkruh.size === 0, 'vlastní okruh úlohy je vždy jeden z okruhů přijímaček' + (spatnyOkruh.size ? ' — ' + [...spatnyOkruh].slice(0, 3).join(', ') : ''));
// Pozice, která okruh u některé úlohy uvádí, ho musí uvádět u VŠECH — úloha bez něj
// by spadla na mapování pozice a to u smíšené pozice neplatí.
const napul = Object.keys(sOkruhem).filter(i => bezOkruhu[i]);
ok(napul.length === 0, 'pozice s vlastními okruhy je uvádějí u všech úloh' + (napul.length ? ' — chybí na pozicích ' + napul.map(i => +i + 1).join(', ') : ''));
ok((sOkruhem[10] || 0) === 400, 'všech 400 úloh pozice 11 nese okruh (naměřeno ' + (sOkruhem[10] || 0) + ')');

ok(T.topicsForTask({ no: 11, okruh: 'data' }).join() === 'data', 'okruh úlohy má přednost před pozicí');
ok(T.topicsForTask({ no: 11, okruh: '__proto__' }).join() === T.topicsForSlot(10).join() &&
  T.topicsForTask({ no: 11, okruh: 'neznamy' }).join() === T.topicsForSlot(10).join(), 'neznámý okruh (i „__proto__") se ignoruje a platí pozice');
const vD = T.vykladProUlohu({ no: 11, okruh: 'data' }), v7 = T.vykladProUlohu({ no: 7 });
ok(vD && vD.okruh === 'data' && v7 && v7.okruh === T.vykladProSlot(6).okruh, 'výklad v rozboru: podle okruhu úlohy, bez něj podle pozice');

// Procvičování okruhu nesmí sáhnout po úloze z jiného okruhu (PZ_GEN tu není, losuje se jen z pozic).
const puvodni = BANKA.genSlot;
let posledni = null, mimo = 0, polozek = 0;
BANKA.genSlot = i => (posledni = puvodni(i));
for (const id of T.list.map(x => x.id)) for (let b = 0; b < 150; b++) {
  const it = T.item(id);
  if (!it) continue;
  polozek++;
  if (T.topicsForTask(posledni).indexOf(id) === -1) mimo++;
}
BANKA.genSlot = puvodni;
ok(polozek > 1400 && mimo === 0, 'procvičování okruhu dá jen jeho úlohy (' + polozek + ' položek, mimo okruh ' + mimo + ')');

console.log('\n══════════════════════════════════════════');
console.log('  VÝSLEDEK: ' + pass + ' ✅ / ' + fail + ' ❌');
console.log('══════════════════════════════════════════');
process.exit(fail ? 1 : 0);
