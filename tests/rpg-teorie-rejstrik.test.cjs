/* rpg-teorie-rejstrik.test.cjs — rejstřík teorie (projects/rpg-teorie-rejstrik.js), čistý Node.
   Rejstřík je GENEROVANÝ (tools/teorie-rejstrik.cjs) z AREAS v rpg-mat-N.html a z rpg-learn-N.js.
   Stránka „Teorie“ a učitelská konzole z něj berou seznam témat, takže když zastará, žák uvidí
   téma, které hra už nemá (nebo naopak mu chybí nové) a odkaz povede na prázdnou obrazovku.
   Hlídá se: (1) soubor je aktuální (generátor se spustí znovu a porovná), (2) 7 ročníků × 21 témat,
   (3) každé téma má teorii a hra pro něj existuje, (4) příznaky video / animace / interaktivní kresba
   odpovídají tomu, co teorie skutečně obsahuje (druhý, nezávislý průchod modulem teorie),
   (5) název světa sedí s rozcestníkem RPG her. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
let ok = 0, bad = 0;
const t = (c, m) => { if (c) ok++; else { bad++; console.log('  ❌ ' + m); } };

// (1) aktuálnost — generátor jako samostatný proces, ne jeho funkce (aby test viděl i chybu v CLI)
const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools', 'teorie-rejstrik.cjs'), '--kontrola'], { encoding: 'utf8' });
t(r.status === 0, 'rejstřík je zastaralý — spusť: node tools/teorie-rejstrik.cjs  (' + (r.stderr || '').trim() + ')');

const R = require(path.join(ROOT, 'projects', 'rpg-teorie-rejstrik.js'));
const G = [3, 4, 5, 6, 7, 8, 9];
t(Object.keys(R).length === 7 && G.every(g => R[g]), 'rejstřík má všech sedm ročníků');

const hub = fs.readFileSync(path.join(ROOT, 'projects', 'rpg-matematika.html'), 'utf8');
let celkem = 0;
for (const g of G) {
  const x = R[g]; if (!x) continue;
  t(x.cislo === g && x.stupen === (g <= 5 ? 1 : 2), `g${g}: číslo a stupeň`);
  t(fs.existsSync(path.join(ROOT, 'projects', x.hra)) && x.hra === `rpg-mat-${g}.html`, `g${g}: soubor hry ${x.hra}`);
  // (5) svět v rozcestníku (velkými písmeny) = svět v rejstříku
  t(hub.includes("nm:'" + x.svet.toUpperCase() + "'"), `g${g}: rozcestník nemá svět „${x.svet}“`);
  // (4) nezávislý průchod modulem teorie
  const win = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'projects', `rpg-learn-${g}.js`), 'utf8'))(win);
  const L = win['RPG_LEARN_' + g] || {};
  const ids = new Set();
  x.oblasti.forEach(o => {
    t(o.nazev && o.nazev.length > 2 && !/\n/.test(o.nazev), `g${g}: oblast ${o.id} má název „${o.nazev}“`);
    o.mise.forEach(m => {
      celkem++;
      t(/^[0-9]-[0-9]$/.test(m.id) && !ids.has(m.id), `g${g}: id mise „${m.id}“ je neplatné nebo se opakuje`); ids.add(m.id);
      t(m.nazev && m.nazev.length > 2, `g${g} ${m.id}: bez názvu`);
      t(m.teorie === true && !!L[m.id], `g${g} ${m.id}: téma nemá teorii`);
      const th = L[m.id] || {};
      t(m.video === !!(th.video && (th.video.id || th.video.url)), `g${g} ${m.id}: příznak video neodpovídá teorii`);
      t(m.anim === !!th.animace, `g${g} ${m.id}: příznak animace neodpovídá teorii`);
      t(m.inter === !!th.interaktivni, `g${g} ${m.id}: příznak interaktivní neodpovídá teorii`);
      if (th.animace) t(fs.existsSync(path.join(ROOT, 'projects', th.animace.src)), `g${g} ${m.id}: soubor animace ${th.animace.src} neexistuje`);
    });
  });
  t(ids.size === Object.keys(L).length, `g${g}: rejstřík má ${ids.size} témat, teorie ${Object.keys(L).length}`);
}
t(celkem === 147, `rejstřík má ${celkem} témat, čekáno 147 (7 her × 21)`);
// známé body (kdyby se generátor tiše přestal dívat na animace)
const mise = (g, id) => R[g].oblasti.flatMap(o => o.mise).find(m => m.id === id) || {};
t(mise(8, '2-2').anim === true && mise(8, '2-2').inter === true && mise(8, '6-2').anim === true && mise(8, '6-2').inter === true, '8. ročník: 2-2 a 6-2 mají animaci i interaktivní kresbu');
t(mise(3, '1-1').anim === false && mise(3, '1-1').inter === false, '3. ročník: 1-1 žádnou nemá');

console.log(`\n  VÝSLEDEK: ${ok} ✅  /  ${bad} ❌`);
process.exit(bad ? 1 : 0);
