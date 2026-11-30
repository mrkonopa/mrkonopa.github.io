/* ══════════════════════════════════════════════════════════════════════
   Klávesnice iPadu nesmí schovat DÁLE (Vojtovo hlášení z hodiny: iPad na šířku, po správné odpovědi
   „tlačítko dál zmizelo“; automatické měření ho dlouho nenašlo, protože klávesnici napodobovalo
   zmenšením okna, což iOS nedělá).

   Skutečná klávesnice iPadu stránku NEZMENŠÍ, jen leží přes spodek obrazovky a zkrátí `visualViewport`;
   přišpendlený spodek boje (`#s-battle` je `position:fixed; inset:0`, lišta `.bt-akce` je `sticky`) tak zůstane
   POD ní. Klepnutí na tlačítko navíc poli fokus neodebere (Safari tlačítkům fokus nedává), takže klávesnice
   po ťuknutí na ÚTOK zůstane otevřená — a DÁLE, které se po správné odpovědi ukáže v řádku s polem, leží pod ní.

   Test pouští náhodný průchod (jádro tests/nahodny-pruchod.cjs) s MODELEM klávesnice na náhodných iPadech
   (model, na výšku i na šířku, lišta Safari, Split View) a po každém druhém kroku vyžaduje použitelný ovladač:
   viditelný, povolený, nezakrytý a — to je nové — NAD klávesnicí. Dvě pravidla pro vypnuté pole:
     'zustane' — klávesnice zůstane, dokud ji nezavře blur() nebo fokus jinam (pesimistické),
     'zavre'   — vypnuté pole klávesnici zavře (optimistické).
   Které z nich iPadOS skutečně dělá, z cloudu NEVÍM; hra proto musí obstát v obou.

   Je to MODEL, ne zařízení: ověřuje, že naše rozvržení a naše volání (blur po správné odpovědi) nenechají ovladač pod
   klávesnicí, pokud se klávesnice chová, jak jsme ji popsali. Skutečný iPad ověří sonda tools/sonda-dale.js.
   Pokrytí je podmínka (0 nálezů bez vyzkoušení nic neznamená), sabotáž za běhu ověřuje, že měřidlo vadu pozná.
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spust } = require('./nahodny-pruchod.cjs');

let pass = 0, fail = 0;
const ok = (n, c, d = '') => { if (c) { console.log('  ✅ ' + n); pass++; } else { console.log('  ❌ ' + n + (d ? ' — ' + d : '')); fail++; } };
const HRY = [3, 4, 5, 6, 7, 8, 9], KROKU = 40;
/* Semínka, na kterých se vada na kódu PŘED opravou skutečně projevila (naměřeno 29. 11. 2026, 7 her × 100 náhodných iPadů,
   před opravou 119 nálezů, po opravě 0). Sabotáž se pouští jen na nich — náhodný průchod je s pevným semínkem
   i falešnými hodinami deterministický, takže se vada ukáže pokaždé. */
const SEMINKA_KLAVESNICE = { 3: [11, 36], 6: [3, 13], 9: [7, 14] };   // „DÁLE pod klávesnicí“ (pevné rozvržení na šířku)
const SEMINKA_PRESKOC = { 8: 99, 9: 77 };                             // zpožděné nextTask po předmětu „přeskoč“ (časomíra mimo boj)
const popis = v => v.nalezy.slice(0, 3).map(n => `g${n.hra} ${n.rozmer} s${n.seed}: ${n.problemy.join('; ')}`).join('  ///  ');
const instanci = v => Object.values(v.radky).reduce((s, r) => s + (+(/instancí\s+(\d+)/.exec(r) || [0, 0])[1]), 0);
const suma = (a, pred) => Object.entries(a).filter(([k]) => k.startsWith(pred)).reduce((s, [, c]) => s + c, 0);

(async () => {
  console.log('\n── Klávesnice iPadu a DÁLE (model, 7 her × náhodné iPady) ──\n');
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'klavesnice-ios-'));
  const beh = (ios, hry, od, ke, extra = {}) => spust({ hry, rozmery: ['ipad'], seedy: [od, ke], kroku: KROKU, geometrie: true, tiskni: false, ios, out, ...extra });
  const rozbijBlur = { 'rpg-shared.js': t => t.replace(/\/\*KLAV-BLUR\*\/[^\n]*\n/, '\n') };
  const rozbijPreskoc = { ...Object.fromEntries([8, 9].map(g => [`rpg-mat-${g}.html`, t => t.replace(/\{const _b=BT\._bid[^\n]*\n/, 'setTimeout(()=>nextTask(),700);\n')])) };

  // 1) pesimisticky: klávesnice zůstane po vypnutí pole (Safari tlačítkům fokus nedává)
  const zustane = await beh('zustane', HRY, 1, 5);
  ok('pesimisticky (klávesnice zůstane po vypnutí pole): žádný ovladač pod klávesnicí ani jiná slepá ulička', zustane.nalezy.length === 0, popis(zustane));
  // 2) optimisticky: vypnuté pole klávesnici zavře
  const zavre = await beh('zavre', [4, 8], 1, 3);
  ok('optimisticky (vypnuté pole klávesnici zavře): žádný nález', zavre.nalezy.length === 0, popis(zavre));
  // 3) semínka z měření: na nich se vada dřív projevila, teď nesmí
  let semNalezu = 0, semInstanci = 0;
  for (const [g, sem] of Object.entries(SEMINKA_KLAVESNICE)) for (const sd of sem) { const v = await beh('zustane', [+g], sd, sd); semNalezu += v.nalezy.length; semInstanci += instanci(v); }
  for (const [g, sd] of Object.entries(SEMINKA_PRESKOC)) { const v = await beh('zustane', [+g], sd, sd); semNalezu += v.nalezy.length; semInstanci += instanci(v); }
  ok(`semínka z měření (${semInstanci} instancí): bez nálezu`, semNalezu === 0 && semInstanci === 8, `nálezů ${semNalezu}, instancí ${semInstanci}`);

  // pokrytí: počet instancí a stavů, správné textové odpovědi s otevřenou klávesnicí, ruční otevření a zavření klávesnice
  const nInst = instanci(zustane);
  ok(`vyzkoušelo se ${nInst} instancí (7 her × 5 náhodných iPadů)`, nInst === 35);
  const zk = HRY.reduce((s, g) => s + (zustane.zaHru[g] || { usazenych: 0 }).usazenych, 0);
  ok(`usazených stavů: ${zk}`, zk >= 35 * 12);
  const akce = g => (zustane.zaHru[g] || { akce: {} }).akce;
  const textove = HRY.reduce((s, g) => s + (akce(g)['správně (text)'] || 0), 0);
  ok(`správně vyplněných textových odpovědí s klávesnicí: ${textove}`, textove >= 60);
  const klav = HRY.reduce((s, g) => s + suma(akce(g), 'klávesnice otevřena') + suma(akce(g), 'klávesnice zavřena'), 0);
  ok(`klávesnice se i ručně otevřela a zavřela: ${klav}× (naměřeno 5, podlaha 2)`, klav >= 2);

  // citlivost: bez blur() po správné odpovědi (zdroj se mění za běhu, soubory ne) musí měřidlo vadu najít
  let sab = 0, sabKl = 0;
  for (const [g, sem] of Object.entries(SEMINKA_KLAVESNICE)) for (const sd of sem) { const v = await beh('zustane', [+g], sd, sd, { prepis: rozbijBlur }); sab += v.nalezy.length; sabKl += v.nalezy.filter(n => n.problemy.some(p => /pod klávesnicí/.test(p))).length; }
  const zdroj = fs.readFileSync(path.join(__dirname, '..', 'projects', 'rpg-shared.js'), 'utf8');
  ok('sabotáž je použitelná (v rpg-shared.js je značka /*KLAV-BLUR*/)', /\/\*KLAV-BLUR\*\/[^\n]*\n/.test(zdroj));
  ok(`sabotáž „bez blur() po správné odpovědi“ měřidlo najde (${sabKl} z 6 instancí)`, sabKl >= 3, `nálezů ${sab}`);
  // citlivost: zpožděné nextTask po předmětu „přeskoč“ bez zámku (6.–9. ročník) musí měřidlo najít
  let sabP = 0;
  for (const [g, sd] of Object.entries(SEMINKA_PRESKOC)) { const v = await beh('zustane', [+g], sd, sd, { prepis: { [`rpg-mat-${g}.html`]: rozbijPreskoc[`rpg-mat-${g}.html`] } }); sabP += v.nalezy.filter(n => n.problemy.some(p => /časomíra/.test(p))).length; }
  const html8 = fs.readFileSync(path.join(__dirname, '..', 'projects', 'rpg-mat-8.html'), 'utf8');
  ok('sabotáž je použitelná (rpg-mat-8.html má zámek zpožděného nextTask)', /\{const _b=BT\._bid[^\n]*\n/.test(html8));
  ok(`sabotáž „zpožděné nextTask bez zámku“ je chycena (${sabP} z 2 instancí)`, sabP >= 1);

  fs.rmSync(out, { recursive: true, force: true });
  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
