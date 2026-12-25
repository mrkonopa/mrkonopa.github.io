/* ══════════════════════════════════════════════════════════════════════
   HTML a sdílený skript se po nasazení nesmí rozejít v mezipaměti prohlížeče.

   GitHub Pages posílá soubory s `max-age=600`, takže ještě deset minut po nasazení může prohlížeč
   složit NOVOU stránku se STARÝM `rpg-shared.js` (nebo naopak). Hry volají jeho funkce při ťuknutí
   (`ukazDale`, `daleZpet`, `poCase` …): chybějící funkce = ReferenceError uprostřed odpovědi, tedy
   vypnuté ÚTOK a žádné DÁLE — přesně ten „mizející“ ovladač z hodiny s dětmi (8. 10. 2026).
   Odkaz proto nese verzi (`rpg-shared.js?v=…`), kterou je potřeba ZVEDNOUT při každé změně souboru,
   a všech sedm her musí nést tutéž. Kdo sdílený skript změní a verzi nezvedne, nasazení rozjede
   mezipaměť; tenhle test hlídá aspoň to, že verze nechybí a nerozcházejí se mezi hrami.
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (n, c, d = '') => { if (c) { console.log('  ✅ ' + n); pass++; } else { console.log('  ❌ ' + n + (d ? ' — ' + d : '')); fail++; } };

console.log('\n── Verze sdíleného skriptu ve hrách ──\n');
const verze = {};
for (const g of [3, 4, 5, 6, 7, 8, 9]) {
  const html = fs.readFileSync(path.join(ROOT, 'projects', `rpg-mat-${g}.html`), 'utf8');
  const m = [...html.matchAll(/<script[^>]*\bsrc="\.\/rpg-shared\.js(\?v=([A-Za-z0-9._-]+))?"/g)];
  ok(`g${g}: načítá rpg-shared.js právě jednou`, m.length === 1, 'nalezeno ' + m.length);
  verze[g] = m[0] && m[0][2];
  ok(`g${g}: odkaz na rpg-shared.js nese verzi (?v=…)`, !!verze[g]);
}
const jedinecne = new Set(Object.values(verze));
ok('všech sedm her nese tutéž verzi (' + [...jedinecne].join(', ') + ')', jedinecne.size === 1);
/* Stejné pravidlo pro moduly kosmetiky: peněženka, rámy, mazlíčci, témata a efekty vítězství jsou ve všech sedmi hrách
   (peněženka i v hubu) a každý odkaz nese verzi. Bez ní by po nasazení mohla deset minut běžet nová stránka se starým modulem
   (např. nová hra, která hlásí mazlíčka v aréně, se starou peněženkou, jež sponku v boji neschová). */
console.log('\n── Verze modulů kosmetiky ──\n');
const MODULY = ['rpg-wallet.js', 'rpg-kosmetika.js', 'rpg-mazlicci.js', 'rpg-temata.js', 'rpg-vitezstvi.js', 'rpg-teorie.js', 'rpg-ikony.js', 'rpg-artefakty.js', 'rpg-odznaky.js', 'rpg-sprite-core.js'];
const HUB_NACITA = ['rpg-wallet.js', 'rpg-kosmetika.js', 'rpg-mazlicci.js', 'rpg-temata.js', 'rpg-vitezstvi.js', 'rpg-ikony.js', 'rpg-odznaky.js'];
const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const mod of MODULY) {
  const v = {};
  const stranky = [3, 4, 5, 6, 7, 8, 9].map(g => ['g' + g, `rpg-mat-${g}.html`]);
  if (HUB_NACITA.includes(mod)) stranky.push(['hub', 'rpg-matematika.html']);   // hub načítá všechny moduly kosmetiky (od 11. 12. 2026 i témata a efekty vítězství) a od 25. 12. 2026 odznaky
  for (const [jm, soubor] of stranky) {
    const html = fs.readFileSync(path.join(ROOT, 'projects', soubor), 'utf8');
    const m = [...html.matchAll(new RegExp('<script[^>]*\\bsrc="\\./' + esc(mod) + '(\\?v=([A-Za-z0-9._-]+))?"', 'g'))];
    ok(`${jm}: ${mod} je načtený právě jednou a nese verzi`, m.length === 1 && !!m[0][2], 'nalezeno ' + m.length + (m[0] ? ', verze ' + m[0][2] : ''));
    v[jm] = m[0] && m[0][2];
  }
  const jed = new Set(Object.values(v));
  ok(`${mod}: všude tatáž verze (${[...jed].join(', ')})`, jed.size === 1);
}
/* Kresby bossů (R-046): hra, která má soubor `rpg-bossove-<ročník>.js`, načítá malíře, kresby a svět právě jednou, v tomhle pořadí a s verzí;
   malíř má ve všech takových hrách tutéž verzi a hra volá sdílenou samoopravu. */
console.log('\n── Kresby bossů ──\n');
{
  const hry = [3, 4, 5, 6, 7, 8, 9].filter(g => fs.existsSync(path.join(ROOT, 'projects', `rpg-bossove-${g}.js`))), malir = new Set();
  ok('je co kontrolovat', hry.length >= 4, hry.join(','));
  for (const g of hry) {
    const html = fs.readFileSync(path.join(ROOT, 'projects', `rpg-mat-${g}.html`), 'utf8');
    const m = ['rpg-bossove.js', `rpg-bossove-${g}.js`, `rpg-sprites-${g}.js`].map(f => [...html.matchAll(new RegExp('<script[^>]*\\bsrc="\\./' + esc(f) + '(\\?v=([A-Za-z0-9._-]+))?"', 'g'))]);
    ok(`g${g}: malíř → kresby → svět, každý právě jednou a s verzí`, m.every(x => x.length === 1 && !!x[0][2]) && m[0][0].index < m[1][0].index && m[1][0].index < m[2][0].index, JSON.stringify(m.map(x => x.map(y => [y.index, y[2]]))));
    ok(`g${g}: volá sdílenou samoopravu doplnKresbyBossu(${g})`, html.split(`doplnKresbyBossu(${g})`).length === 2);
    if (m[0][0]) malir.add(m[0][0][2]);
  }
  ok(`malíř rpg-bossove.js: všude tatáž verze (${[...malir].join(', ')})`, malir.size === 1);
}
/* Teorie v učitelské konzoli (E5): modul záložky je v rpg-ucitel.html právě jednou a nese verzi; rejstřík témat (generovaný,
   bez verze — mění se jen s teorií) je tamtéž právě jednou a PŘED modulem, který ho čte. */
console.log('\n── Teorie v učitelské konzoli ──\n');
{
  const html = fs.readFileSync(path.join(ROOT, 'projects', 'rpg-ucitel.html'), 'utf8');
  const mk = [...html.matchAll(/<script[^>]*\bsrc="\.\/rpg-teorie-konzole\.js(\?v=([A-Za-z0-9._-]+))?"/g)];
  ok('konzole: rpg-teorie-konzole.js je načtený právě jednou a nese verzi', mk.length === 1 && !!mk[0][2], 'nalezeno ' + mk.length);
  const rj = html.indexOf('src="./rpg-teorie-rejstrik.js"'), km = html.indexOf('src="./rpg-teorie-konzole.js');
  ok('konzole: rejstřík témat je načtený před modulem záložky', rj > 0 && km > rj);
}
/* Hledání v teorii (H1–H4): stránka Teorie a horní lišta v konzoli sdílejí jádro hledání a index, lišta volá modul záložky
   (otevri, ukazStranku). Všechno je jedna rodina se SPOLEČNOU verzí — po nasazení může deset minut běžet nová stránka se starým
   modulem (nebo naopak) a volání, které stará strana nezná, by tiše nic neudělalo. */
console.log('\n── Hledání v teorii (stránka Teorie a lišta v konzoli) ──\n');
{
  const kz = fs.readFileSync(path.join(ROOT, 'projects', 'rpg-ucitel.html'), 'utf8'), tp = fs.readFileSync(path.join(ROOT, 'projects', 'teorie.html'), 'utf8');
  const li = fs.readFileSync(path.join(ROOT, 'projects', 'rpg-teorie-lista.js'), 'utf8');
  const nacti = (html, mod, pred) => { const m = [...html.matchAll(new RegExp('<script[^>]*\\bsrc="' + pred + esc(mod) + '(\\?v=([A-Za-z0-9._-]+))?"', 'g'))]; return { n: m.length, v: m[0] && m[0][2], i: html.indexOf('src="' + pred.split('\\').join('') + mod) }; };
  const a = nacti(kz, 'rpg-teorie-konzole.js', '\\./'), b = nacti(kz, 'rpg-teorie-hledani.js', '\\./'), c = nacti(kz, 'rpg-teorie-lista.js', '\\./'), d = nacti(tp, 'rpg-teorie-hledani.js', '');
  ok('hledání v teorii: každý modul je načtený právě jednou a nese verzi', [a, b, c, d].every(x => x.n === 1 && !!x.v), JSON.stringify([a.n, b.n, c.n, d.n]));
  const ix = [li, tp].map(x => (/rpg-teorie-index\.js\?v=([A-Za-z0-9._-]+)/.exec(x) || [])[1]);
  ok('hledání v teorii: index se stahuje s verzí (lišta i stránka)', ix.every(Boolean), JSON.stringify(ix));
  const jed = new Set([a.v, b.v, c.v, d.v, ...ix]);
  ok(`hledání v teorii: všude tatáž verze (${[...jed].join(', ')})`, jed.size === 1);
  const rj = kz.indexOf('src="./rpg-teorie-rejstrik.js"');
  ok('konzole: pořadí rejstřík → záložka → hledání → lišta', rj > 0 && rj < a.i && a.i < b.i && b.i < c.i, JSON.stringify([rj, a.i, b.i, c.i]));
  const rt = tp.indexOf('src="rpg-teorie-rejstrik.js"'), ht = tp.indexOf('src="rpg-teorie-hledani.js');
  ok('stránka Teorie: rejstřík je před modulem hledání', rt > 0 && ht > rt);
}
/* Pixelový hrdina v učitelské konzoli (13. 12. 2026): konzole načítá kosmetiku a portréty STEJNÉ verze jako hub (jinak by učitel viděl hrdinu
   z jiné verze modulu než děti) a vlastní modul `rpg-konzole-hrdina.js` až po nich. Peněženka se v konzoli NESMÍ načítat: `rpg-cloud.js`
   by pak začal synchronizovat peněženku učitele do cloudu (hlídá i `rpg-konzole-hrdina`). */
console.log('\n── Pixelový hrdina v učitelské konzoli ──\n');
{
  const kz = fs.readFileSync(path.join(ROOT, 'projects', 'rpg-ucitel.html'), 'utf8'), hub = fs.readFileSync(path.join(ROOT, 'projects', 'rpg-matematika.html'), 'utf8');
  const nacti = (html, mod) => { const m = [...html.matchAll(new RegExp('<script[^>]*\\bsrc="\\./' + esc(mod) + '(\\?v=([A-Za-z0-9._-]+))?"', 'g'))]; return { n: m.length, v: m[0] && m[0][2], i: html.indexOf('src="./' + mod) }; };
  const km = nacti(kz, 'rpg-kosmetika.js'), kp = nacti(kz, 'rpg-hero-portraits.js'), kh = nacti(kz, 'rpg-konzole-hrdina.js');
  const hm = nacti(hub, 'rpg-kosmetika.js'), hp = nacti(hub, 'rpg-hero-portraits.js');
  ok('konzole: rpg-kosmetika.js, rpg-hero-portraits.js a rpg-konzole-hrdina.js jsou načtené právě jednou a nesou verzi', [km, kp, kh].every(x => x.n === 1 && !!x.v), JSON.stringify([km.n, kp.n, kh.n]));
  ok(`konzole: kosmetika má stejnou verzi jako hub (${km.v} / ${hm.v})`, !!km.v && km.v === hm.v);
  ok(`konzole: portréty mají stejnou verzi jako hub (${kp.v} / ${hp.v})`, !!kp.v && kp.v === hp.v);
  ok('konzole: pořadí kosmetika → portréty → modul hrdinů', km.i > 0 && km.i < kp.i && kp.i < kh.i, JSON.stringify([km.i, kp.i, kh.i]));
  ok('konzole: peněženka se v učitelské konzoli nenačítá', !/rpg-wallet\.js/.test(kz));
}
/* Obrázky oblastí (21. 12. 2026): stránka Teorie načítá tentýž modul jako hry, takže i tutéž verzi. */
{
  const v = f => (new RegExp('src="\\./rpg-ikony\\.js\\?v=([A-Za-z0-9._-]+)"').exec(fs.readFileSync(path.join(ROOT, 'projects', f), 'utf8')) || [])[1];
  ok(`stránka Teorie: rpg-ikony.js má stejnou verzi jako hry (${v('teorie.html')} / ${v('rpg-mat-6.html')})`, !!v('teorie.html') && v('teorie.html') === v('rpg-mat-6.html'));
}
console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`);
process.exit(fail ? 1 : 0);
