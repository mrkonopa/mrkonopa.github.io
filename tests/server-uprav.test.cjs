/* ══════════════════════════════════════════════════════════════════════
   Testovací server nesmí úpravu odpovědi ČÍST podle jména z adresy a pak ji VOLAT.

   `const z = prepis[path.basename(f)]; … z(text)` hlásí CodeQL jako „Unvalidated dynamic method call“ (high):
   jméno je z adresy a `constructor` by našlo funkci objektu. `Map.get(jméno)` to nezavře. Zavře to až porovnání:
   `for (const [k, fn] of Object.entries(prepis)) if (k === path.basename(f)) …`.
   Zapsané to bylo v R-015 (docs/pamet/rpg-serie.md) a v komentářích čtyř testů, přesto se to 21. 12. 2026 zopakovalo
   v `rpg-ikony.test.cjs` a stálo další kolo CI. Tady to spadne za vteřinu.

   Číst podle jména DATA (dvojici [hledej, nahraď]) se smí — vada je až zavolání.
   Nepozná: jméno souboru uložené nejdřív do vlastní proměnné; na to zůstává CodeQL.
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✅ ' + m); } else { fail++; console.log('  ❌ ' + m); } };

/* čtení [path.basename(…)] nebo .get(path.basename(…)) do proměnné → volá se ta proměnná v dalších 600 znacích? */
function hledej(kod) {
  const out = { cteni: 0, vady: [] };
  for (const m of kod.matchAll(/\b(?:const|let|var)\s+(\w+)\s*=\s*[^;\n]*?(?:\[\s*path\.basename\([^)]*\)\s*\]|\.get\(\s*path\.basename\([^)]*\)\s*\))/g)) {
    out.cteni++;
    if (new RegExp('(?<![\\w.])' + m[1] + '\\s*\\(').test(kod.slice(m.index + m[0].length, m.index + m[0].length + 600))) out.vady.push([m.index, m[1]]);
  }
  for (const m of kod.matchAll(/(?:\[\s*path\.basename\([^)]*\)\s*\]|\.get\(\s*path\.basename\([^)]*\)\s*\))\s*\(/g)) { out.cteni++; out.vady.push([m.index, 'přímé volání']); }
  return out;
}

/* ── samotné pravidlo ── */
const Z = 'path.basename(f)';
ok(hledej(`let b = cti(f); const z = prepis[${Z}]; if (z) b = z(String(b));`).vady.length === 1, 'vadný tvar z PR 387 se pozná');
ok(hledej(`const z = upravy.get(${Z}); if (z) b = z(String(b));`).vady.length === 1, 'Map.get se pozná taky (CodeQL ho nebere)');
ok(hledej(`b = prepis[${Z}](String(b));`).vady.length === 1, 'přímé volání se pozná');
ok(hledej(`for (const [k, fn] of Object.entries(prepis)) if (k === ${Z}) b = fn(String(b));`).vady.length === 0, 'porovnání jmen je v pořádku');
ok(hledej(`const pr = prepis && prepis[${Z}]; if (pr) t = t.split(pr[0]).join(pr[1]);`).vady.length === 0, 'čtení dat bez volání je v pořádku');

/* ── všechny testy a nástroje ── */
let souboru = 0, serveru = 0, cteni = 0; const nalezy = [];
for (const slozka of ['tests', 'tools']) for (const n of fs.readdirSync(path.join(ROOT, slozka))) {
  if (!/\.c?js$/.test(n) || n === path.basename(__filename)) continue;
  const kod = fs.readFileSync(path.join(ROOT, slozka, n), 'utf8'), r = hledej(kod); souboru++; cteni += r.cteni; if (/createServer\(/.test(kod)) serveru++;
  for (const [i, v] of r.vady) nalezy.push(`${slozka}/${n}:${kod.slice(0, i).split('\n').length} (${v})`);
}
ok(souboru > 250 && serveru > 100, `prošlo ${souboru} souborů, z toho ${serveru} s vlastním serverem, ${cteni} čtení podle jména z adresy`);
ok(nalezy.length === 0, 'žádný testovací server nevolá funkci vybranou jménem z adresy' + (nalezy.length ? ' — ' + nalezy.join(' | ') + ' → hledej porovnáním přes Object.entries' : ''));
console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`);
process.exit(fail ? 1 : 0);
