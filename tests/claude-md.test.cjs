/* claude-md.test.cjs — CLAUDE.md se načítá do KAŽDÉ session a znovu po každé kompaktaci, takže jeho velikost je náklad (15. 12. 2026: 396 939 B,
   z toho 94 % zápisy o nálezech). Od téhož dne je v něm chování, pravidla postupu a rejstřík (titulek + začátek + odkaz `(P-012)`); plné znění
   odrážek je DOSLOVA v `docs/pamet/*.md` pod kotvou `<a id="P-012">`. Test hlídá:
     1) rozpočet velikosti CLAUDE.md (nový zápis patří do docs/pamet/, do CLAUDE.md jen titulek a odkaz),
     2) odkaz v CLAUDE.md ↔ kotva v docs/pamet/: každý odkaz má kotvu, každá kotva právě jeden odkaz, předpona sedí na soubor,
     3) nejdůležitější pravidla (autorství, žádný AI podpis, model agenta, merge jen na pokyn, měření) zůstala v CLAUDE.md doslova.
   Test se ověřuje sám: kontrola musí kotvy VŮBEC NAJÍT a šest sabotáží (velikost, chybějící pravidlo, odkaz bez kotvy, kotva bez odkazu, dvojitá kotva,
   cizí předpona) ji musí shodit. Čistý Node. */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let ok = 0, bad = 0;
const t = (c, m) => { if (c) ok++; else { bad++; console.log('  ❌ ' + m); } };

const ROZPOCET = 125000;     // B; po zeštíhlení 109 545 B + rezerva 15 455 B (strop je moje volba, ne měření; mění se jedinou konstantou)
const SOUBORY = { T: 'co-testovat', P: 'pasti', R: 'rpg-serie', B: 'bezpecnost', S: 'rozpracovano' };
const POVINNE = ['NEPODEPISOVAT se jako AI', 'Model agenta se NIKDY nenastavuje', 'Čas, limit i počet uváděj JEN z měření', 'Mergovat jen na Vojtův pokyn',
  'Autor commitu MUSÍ být', 'Zlepšení, které jde použít na víc místech, patří VŠUDE', 'HARNESS AUTO-PŘIPOJUJE footer', 'Před každou novou prací otevři `tests/KONTROLY.md`', '## Pravidla postupu'];

/* claude: text CLAUDE.md; docs: { soubor bez přípony: text } → seznam problémů (prázdný = v pořádku) */
function zkontroluj(claude, docs) {
  const p = [];
  const B = Buffer.byteLength(claude, 'utf8');
  if (B > ROZPOCET) p.push(`CLAUDE.md má ${B} B, rozpočet je ${ROZPOCET} B — nový zápis patří do docs/pamet/ a do CLAUDE.md jen titulek a odkaz (P-nnn)`);
  for (const f of POVINNE) if (!claude.includes(f)) p.push(`v CLAUDE.md chybí povinné pravidlo „${f}“`);
  const odkazy = {};
  for (const m of claude.matchAll(/^- .*\(([TPRBS]-\d{3})\)$/gm)) odkazy[m[1]] = (odkazy[m[1]] || 0) + 1;
  const kotvy = {};
  for (const [pre, f] of Object.entries(SOUBORY)) {
    const d = docs[f];
    if (d === undefined) { p.push(`chybí docs/pamet/${f}.md`); continue; }
    for (const m of d.matchAll(/<a id="(([A-Z])-\d{3})"><\/a>/g)) {
      if (m[2] !== pre) p.push(`kotva ${m[1]} je v docs/pamet/${f}.md, ale předpona ${m[2]} patří jinému souboru`);
      kotvy[m[1]] = (kotvy[m[1]] || 0) + 1;
    }
  }
  for (const [id, n] of Object.entries(odkazy)) { if (!kotvy[id]) p.push(`odkaz (${id}) v CLAUDE.md nemá kotvu v docs/pamet/`); if (n > 1) p.push(`odkaz (${id}) je v CLAUDE.md ${n}×`); }
  for (const [id, n] of Object.entries(kotvy)) { if (!odkazy[id]) p.push(`kotva ${id} v docs/pamet/ nemá odkaz v CLAUDE.md (přidej do rejstříku titulek)`); if (n > 1) p.push(`kotva ${id} je v docs/pamet/ ${n}×`); }
  return p;
}

const claude = fs.readFileSync(path.join(R, 'CLAUDE.md'), 'utf8');
const docs = {};
for (const f of Object.values(SOUBORY)) { const c = path.join(R, 'docs/pamet', f + '.md'); docs[f] = fs.existsSync(c) ? fs.readFileSync(c, 'utf8') : undefined; }
const kotev = Object.values(docs).reduce((s, d) => s + ((d || '').match(/<a id="[A-Z]-\d{3}"><\/a>/g) || []).length, 0);
t(kotev >= 300, `kontrola našla kotvy v docs/pamet/ (${kotev}) — jinak by prošla naprázdno`);
const problemy = zkontroluj(claude, docs);
t(problemy.length === 0, 'CLAUDE.md a docs/pamet/ jsou v pořádku:\n    ' + problemy.join('\n    '));

/* sabotáže */
const chyceno = (popis, c, d, vzor) => { const pr = zkontroluj(c, d); t(pr.some(x => vzor.test(x)), `sabotáž „${popis}“ je chycena (${pr.length} problémů)`); };
{ const s = claude + '\n' + 'x'.repeat(ROZPOCET); chyceno('CLAUDE.md přeroste rozpočet', s, docs, /rozpočet/); }
{ const s = claude.replace('Model agenta se NIKDY nenastavuje', 'Model agenta se nastavuje'); t(s !== claude, 'sabotáž (pravidlo) se aplikovala'); chyceno('chybí povinné pravidlo', s, docs, /povinné pravidlo/); }
{ const id = (claude.match(/\((P-\d{3})\)$/m) || [])[1]; const s = claude.replace(`(${id})`, '(P-999)'); t(!!id && s !== claude, 'sabotáž (odkaz) se aplikovala'); chyceno('odkaz bez kotvy', s, docs, /nemá kotvu/); chyceno('kotva bez odkazu', s, docs, /nemá odkaz/); }
{ const d = Object.assign({}, docs, { pasti: docs.pasti + '\n<a id="P-998"></a>\n' }); chyceno('osiřelá kotva', claude, d, /P-998 v docs\/pamet\/ nemá odkaz/); }
{ const d = Object.assign({}, docs, { pasti: docs.pasti + '\n<a id="P-001"></a>\n' }); chyceno('dvojitá kotva', claude, d, /P-001 je v docs\/pamet\/ 2×/); }
{ const d = Object.assign({}, docs, { pasti: docs.pasti + '\n<a id="T-001"></a>\n' }); chyceno('kotva s cizí předponou', claude, d, /předpona T patří jinému souboru/); }

console.log(`\n  VÝSLEDEK: ${ok} ✅ / ${bad} ❌  (CLAUDE.md ${Buffer.byteLength(claude, 'utf8')} B z rozpočtu ${ROZPOCET} B, ${kotev} kotev)`);
process.exit(bad ? 1 : 0);
