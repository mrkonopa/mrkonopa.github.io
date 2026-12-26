// Jedna věc se všude jmenuje stejně: hra × hub × učitelská konzole × infocentrum × teorie — čistý Node.
//
// Názvy misí, oblastí, her, atributů a odznaků žijí na pěti místech. 26. 12. 2026 se rozešly:
// konzole ukazovala misi 3/5-3 jako „Úsečky a osy“ (ve hře „Úsečky a obrazce“), atribut „Zručnost“
// jako „Instinkt“ a infocentrum odznak „Sedm dní v řadě“ jako „Týden v řadě“. Nikde to nespadne,
// jen učitel a dítě mluví o téže věci jinak. Názvy ze hry sem jdou přes rejstřík teorie
// (`rpg-teorie-rejstrik.js` se generuje z `AREAS` her a hlídá ho `teorie-rejstrik`).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const cti = f => fs.readFileSync(path.join(ROOT, 'projects', f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ❌ ' + m); } };
const N = s => String(s).replace(/\s+/g, ' ').trim().toLocaleUpperCase('cs');

/* Vytáhne `const JMENO=[…]` nebo `{…}` ze zdrojáku podle párování závorek mimo řetězce. */
function konst(txt, jmeno) {
  const m = new RegExp('const ' + jmeno + '\\s*=\\s*([\\[{])').exec(txt);
  if (!m) throw new Error('nenašel jsem const ' + jmeno);
  let i = m.index + m[0].length - 1, d = 0, v = '';
  const od = i;
  for (; i < txt.length; i++) {
    const z = txt[i];
    if (v) { if (z === '\\') i++; else if (z === v) v = ''; continue; }
    if (z === "'" || z === '"' || z === '`') v = z;
    else if (z === '[' || z === '{') d++;
    else if (z === ']' || z === '}') { d--; if (!d) break; }
  }
  return new Function('return ' + txt.slice(od, i + 1))();
}

const kon = cti('rpg-ucitel.html'), hub = cti('rpg-matematika.html');
const REJ = require(path.join(ROOT, 'projects/rpg-teorie-rejstrik.js'));
const INFO = require(path.join(ROOT, 'projects/rpg-infocentrum.js'));
const kGames = konst(kon, 'GAMES'), hGames = konst(hub, 'GAMES'), obl = konst(kon, 'AREA_NAMES');

let n = 0;
for (let g = 3; g <= 9; g++) {
  const K = 'RPG_MAT_' + g, R = REJ[g];
  const kg = kGames.find(x => x.key === K), hg = hGames.find(x => x.key === K);
  ok(N(kg.nm) === N(R.svet) && N(hg.nm) === N(R.svet), `${g}: název hry — hra „${R.svet}“, konzole „${kg.nm}“, hub „${hg.nm}“`);
  ok(kg.file === R.hra && hg.file === R.hra, `${g}: soubor hry — ${R.hra}, konzole ${kg.file}, hub ${hg.file}`);
  ok(kg.emoji === hg.emoji, `${g}: znak hry — konzole ${kg.emoji}, hub ${hg.emoji}`);
  const mise = konst(kon, 'MISSIONS_' + g), zHry = R.oblasti.flatMap(o => o.mise);
  ok(mise.length === 21 && zHry.length === 21, `${g}: misí v konzoli ${mise.length}, ve hře ${zHry.length}`);
  zHry.forEach((m, i) => { n++; ok(mise[i] && mise[i].id === m.id && mise[i].name === m.nazev, `${g}/${m.id}: ve hře „${m.nazev}“, v konzoli „${(mise[i] || {}).name}“`); });
  R.oblasti.forEach((o, i) => { n++; const k = obl[K][i] || ''; ok(N(k.slice(k.indexOf(' ') + 1)) === N(o.nazev), `${g}: oblast ${i + 1} — ve hře „${o.nazev}“, v konzoli „${k}“`); });
}
ok(n === 7 * 28, `porovnaných misí a oblastí ${n}, má být ${7 * 28}`);

// odznaky: hub × infocentrum názvem, hub × hry pořadím
const hAch = konst(hub, 'ACH');
ok(hAch.length >= 22, `odznaků v hubu ${hAch.length}`);
for (const a of hAch) ok(INFO.ODZNAKY[a.id] === a.nm, `odznak ${a.id}: hub „${a.nm}“, infocentrum „${INFO.ODZNAKY[a.id]}“`);
for (let g = 3; g <= 9; g++) {
  const ids = konst(cti(`rpg-mat-${g}.html`), 'ACH').map(a => a.id).join(' ');
  ok(ids === hAch.map(a => a.id).join(' '), `${g}: pořadí odznaků ve hře a v hubu se liší:\n     hra ${ids}\n     hub ${hAch.map(a => a.id).join(' ')}`);
}

// atributy: hub × konzole
const hA = konst(hub, 'ATTR').map(([k, e, t]) => `${k} ${e} ${t}`), kA = konst(kon, 'ATTR').map(([k, t]) => `${k} ${t}`);
ok(hA.length === 4 && hA.join('|') === kA.join('|'), `atributy: hub „${hA.join('|')}“, konzole „${kA.join('|')}“`);

console.log(`\n  Stejné názvy všude: ${pass} ✅  /  ${fail} ❌`);
process.exitCode = fail ? 1 : 0;
