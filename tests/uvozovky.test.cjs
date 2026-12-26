/* uvozovky.test.cjs — česká přímá řeč a citace v textech celého webu končí “, ne rovnou " (25. 12. 2026: 281 míst ve 21 souborech
   her, teorie, konzole a přijímaček začínalo „ a končilo "; 26. 12. 2026 dalších 9 v únikovkách, podmínkách, soukromí a zápisku z cest). Měřidlo je v uvozovky.cjs, tady se pustí na všechny
   soubory (seznam se bere ze složky) a ověří se, že vadu opravdu vidí: na malých případech a na KAŽDÉ správné uvozovce,
   která v souborech je — rozbijí se v paměti všechny a počet nálezů musí přesně sedět. Čistý Node.
   © Vojtěch Konopa */
'use strict';
const fs = require('fs'), path = require('path');
const { najdi, soubor, soubory } = require('./uvozovky.cjs');
let pass = 0, fail = 0;
const ok = (n, c, d = '') => { if (c) { console.log('  ✅ ' + n); pass++; } else { console.log('  ❌ ' + n + (d ? ' — ' + d : '')); fail++; } };

console.log('\n── Měřidlo na malých případech ──\n');
const D = (src, html) => najdi(src, html).nalezy.map(x => x.druh).join();
const PRIPADY = [
  ['rovná na konci', `x='„Ahoj," řekl';`, 'rovná'],
  ['správná česká', `x='„Ahoj,“ řekl';`, ''],
  ['anglická ”', `x='„Ahoj” řekl';`, 'anglická'],
  ['nezavřená', `x='„Ahoj řekl';`, 'neuzavřená'],
  ['skládaný řetězec', `x='Smazat „'+jm+'"?';`, 'rovná'],
  ['skládaný řetězec správně', `x='Smazat „'+jm+'“?';`, ''],
  ['šablona s výrazem', 'x=`U „${a[b({c:1})]}" je`;', 'rovná'],
  ['šablona ve výrazu šablony', 'x=`U ${a ? `„${b}"` : \'\'} je`;', 'rovná'],
  ['řetězec ve dvojitých uvozovkách', `x="„Ahoj\\" řekl";`, 'rovná'],
  ['zápis \\u201e', `x='\\u201eAhoj" řekl';`, 'rovná'],
  ['uvozovky atributu uvnitř citace', `x='„<b class="k">Ahoj</b>“';`, ''],
  ['uvozovky atributu a rovná na konci', `x='„<b class="k">Ahoj</b>"';`, 'rovná'],
  ['atribut s výrazem', 'x=`„<i style="color:${c}">Ahoj</i>“ a "`;', ''],
  ['„<“ jako menší než', `x='„3 < 5" platí';`, 'rovná'],
  ['druhá citace v témže textu', `x='„a“ a „b"';`, 'rovná'],
  ['komentář na řádku', `x=1; // „Ahoj" řekl`, ''],
  ['blokový komentář', `/* „Ahoj" řekl */ x=1;`, ''],
  ['regulární výraz', `x=s.replace(/„[^"]*"/g,'')`, ''],
  ['dělení není regulární výraz', `x=a[0]/2;y='„Ahoj"';z=b/2;`, 'rovná'],
  ['HTML: text', `<p title="a">„Ahoj" řekl</p>`, 'rovná', true],
  ['HTML: text přes značku', `<p>„<b class="k">Ahoj</b>" řekl</p>`, 'rovná', true],
  ['HTML: správně přes značku', `<p>„<b class="k">Ahoj</b>“ řekl</p>`, '', true],
  ['HTML: textový atribut', `<p title="„Ahoj&quot; řekl">x</p>`, 'rovná', true],
  ['HTML: komentář a styl', `<!-- „Ahoj" --><style>/* „Ahoj" */</style><p>x</p>`, '', true],
  ['HTML: skript', `<p>x</p><script>/* „a" */ y='„Ahoj"';</script>`, 'rovná', true],
];
for (const [jm, src, ceka, html] of PRIPADY) { const d = D(src, html); ok(jm + ': ' + (ceka || 'v pořádku'), d === ceka, 'vyšlo „' + d + '“'); }

console.log('\n── Všechny soubory ──\n');
const S = soubory(), jm = f => path.relative(path.join(__dirname, '..'), f).split(path.sep).join('/');
let otevreno = 0, kousku = 0, rozbito = 0; const vady = [], nechycene = [];
for (const f of S) {
  const src = fs.readFileSync(f, 'utf8'), html = /\.html$/.test(f), r = najdi(src, html);
  otevreno += r.otevreno; kousku += r.kousku;
  r.nalezy.forEach(x => vady.push(`${jm(f)}:${x.radek} ${x.druh}: ${x.text}`));
  // sabotáž v paměti: všechny správné “ tohoto souboru se změní na rovné (\\" projde v každém druhu řetězce, v HTML je to &quot;)
  let zly = src; for (const i of [...r.zavreno].reverse()) zly = zly.slice(0, i) + (html && !vSkriptu(src, i) ? '&quot;' : '\\"') + zly.slice(i + 1);
  const n = najdi(zly, html).nalezy.filter(x => x.druh === 'rovná').length, ceka = r.zavreno.length + r.nalezy.filter(x => x.druh === 'rovná').length;
  rozbito += r.zavreno.length; if (n !== ceka) nechycene.push(`${jm(f)}: ${n} z ${ceka}`);
}
function vSkriptu(src, i) { return src.lastIndexOf('<script', i) > src.lastIndexOf('</script', i); }
ok(`citace a přímá řeč končí “ (${S.length} souborů, ${otevreno} otevřených uvozovek)`, vady.length === 0, vady.length + '×');
vady.slice(0, 20).forEach(v => console.log('        • ' + v));
ok(`každá z ${rozbito} správných uvozovek, změněná na rovnou, se ohlásí`, nechycene.length === 0, nechycene.join(' | '));

/* Pojistky proti planému běhu. Naměřeno 26. 12. 2026: 115 175 kousků textu a 552 otevřených uvozovek ve 131 souborech; počty jsou přesné, nic se nelosuje. */
const maSoubor = re => S.filter(f => re.test(path.basename(f))).length;
/* Zápisky z cest jsou anglicky: tam „ nepatří vůbec, ani zavřená česky (správně je “war port”). */
const EN = S.filter(f => /^travels\/.*\.html$/.test(jm(f)) && /<html[^>]*\blang="en"/.test(fs.readFileSync(f, 'utf8'))), ceske = EN.filter(f => soubor(f).otevreno > 0);
ok(`anglické zápisky z cest nemají česky otevřenou uvozovku „ (${EN.length} stránek)`, EN.length >= 9 && ceske.length === 0, EN.length + ' stránek; ' + ceske.map(jm).join(', '));
const { STRANKY } = require('./stranky.cjs'), chybi = STRANKY.filter(x => !S.some(f => '/' + jm(f) === x.url.split(/[?#]/)[0]));
ok(`kontroluje se každá stránka ze společného seznamu auditů (${STRANKY.length})`, STRANKY.length >= 40 && chybi.length === 0, chybi.map(x => x.url).join(', '));
ok('v seznamu je všech 7 her, teorií, bank úloh a bank souboje, konzole, hub a stránky přijímaček',
  [/^rpg-mat-[3-9]\.html$/, /^rpg-learn-[3-9]\.js$/, /^rpg-tasks-[3-9]\.js$/, /^rpg-battle-[3-9]\.js$/].every(re => maSoubor(re) === 7)
  && ['rpg-ucitel.html', 'rpg-matematika.html', 'teorie.html', 'rpg-cermat-9.js', 'test.html', 'prijimacky-core.js', 'prijimacky-gen.js'].every(n => S.some(f => path.basename(f) === n)));
ok('teorie každého ročníku má v textech uvozovky (čte se obsah, ne prázdno)', [3, 4, 5, 6, 7, 8, 9].every(g => soubor(S.find(f => f.endsWith(`rpg-learn-${g}.js`))).otevreno > 0));
ok(`přečetlo se dost textu (${kousku} kousků, ${otevreno} uvozovek)`, kousku >= 108000 && otevreno >= 520, 'čekáno ≥ 108 000 a ≥ 520');

console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌`);
process.exitCode = fail ? 1 : 0;
