/* pole-po-navratu.test.cjs — pole, jehož hodnota patří ke stavu stránky, NESMÍ mít autocomplete (Safari ho po návratu Zpět vyprázdní).
   Safari (WebKit) vrací při návratu tlačítkem Zpět stránku z paměti (bfcache); pole s autocomplete="off" přitom VYPRÁZDNÍ, ačkoli zbytek stránky
   (JS stav, seznam výsledků, běžící odpočet) zůstane. Chromium to nedělá, takže prohlížečové testy v bráně vadu nevidí — našel ji 9. 12. 2026 skutečný
   WebKit (`node tools/safari-sonda.cjs`, mimo bránu: CI nemá WebKitWebDriver). Tady se hlídá PŘÍČINA ve zdroji:
     1) pole, jehož hodnota patří ke stavu stránky, nemá autocomplete:
          – stránka Teorie, pole hledání `#hledej` — seznam výsledků zůstal, dotaz z pole zmizel,
          – test nanečisto, pole odpovědí `cm-p-…` — napsané odpovědi zmizely z polí i z uloženého průběhu (`ulozBeh` je po chvíli přepsal prázdným stavem),
          – Cesta peněz, jméno na certifikátu — certifikát dál ukazoval jméno, pole pod ním bylo prázdné (15. 12. 2026),
          – goniometrie, jméno na certifikátu — jméno je jen v poli, po návratu zmizelo (15. 12. 2026),
          – učitelská konzole, hledání v teorii — seznam výsledků zůstal otevřený, pole prázdné (15. 12. 2026),
     2) KAŽDÉ zbylé pole s autocomplete="off" v repozitáři je jmenovitě povolené i s důvodem. Naměřeno 15. 12. 2026 ve WebKitu 2.52.6, že se po Zpět
        vyprázdní všechna: text, číslo, hledání, e-mail, psaná i skriptem nastavená hodnota, skrytá a skriptem vytvořená pole (`autocomplete="name"`
        a neplatná hodnota hodnotu nechají). U povolených polí na vyprázdnění nezávisí nic dalšího (rozepsaná odpověď, jednorázový kód, jméno hrdiny
        na úvodu), proto zůstávají. NOVÉ pole s autocomplete="off" test shodí: je třeba změřit `node tools/safari-sonda.cjs co=zpet` a rozhodnout.
   Test se ověřuje sám: kontrola musí pole VŮBEC NAJÍT (jinak by prošla naprázdno) a sabotáže (atribut vrácený do zdroje, nové pole, odebraný atribut
   u povoleného pole) ji musí shodit. Čistý Node. */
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
  ['test nanečisto: pole odpovědí', 'projects/prijimacky-matematika/test.html', /id="cm-p-/],
  ['Cesta peněz: jméno na certifikátu', 'projects/cesta_penez.html', /id="cert-name-input"/],
  ['goniometrie: jméno na certifikátu', 'projects/goniometrie.html', /id="cert-name"/],
  ['učitelská konzole: hledání v teorii', 'projects/rpg-ucitel.html', /id="th-hledej"/]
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

/* ───── 2) zbylá pole s autocomplete="off": jmenovitě povolená, každé s důvodem ───── */
const KOD = 'jednorázový kód: po Zpět zůstane jen stará hláška, pole se čte až po kliknutí na tlačítko';
const ODP = 'rozpracovaná odpověď: stav úlohy zůstane, prázdné odeslání nic neudělá, dítě ji napíše znovu';
const JMENO = 'jméno hrdiny na úvodu: hra ho čte až při startu, nic jiného ho nezobrazuje';
const POVOLENO = {
  'projects/cesta_penez.html': { 'code-input-hub': KOD, 'code-input-intro': KOD, 'm-ans': ODP },
  'projects/goniometrie.html': { 'code-input': KOD, 'code-input-hub': KOD },
  'projects/procenta_priklady.html': { ans: ODP },
  'projects/prijimacky-matematika/procvicovani.html': { 'pr-input': ODP },
  'projects/prijimacky-matematika/diagnostika.html': { 'dg-input': ODP },
  'projects/rpg-battle-ui.js': { 'rpgb-codein': KOD, 'rpgb-invmail': 'koncept e-mailu drží modul (_invDraft) a při každém překreslení čekárny ho vrací do pole' }
};
for (const g of [3, 4, 5, 6, 7, 8, 9]) POVOLENO['projects/rpg-mat-' + g + '.html'] = Object.assign({ ni: JMENO, 'tr-ans': ODP, 'bt-ans': ODP }, g >= 6 ? { 'tw-ans': ODP } : {});

const OFF = /\bautocomplete\s*=\s*["']?off\b/i;
const najdiOff = zdroj => pole(zdroj, /./).filter(z => OFF.test(z)).map(z => (/\bid="([^"]+)"/.exec(z) || [0, '(bez id)'])[1]);
const PRESKOC = new Set(['node_modules', '.git', '.github', '.claude', 'tests', 'tools', 'docs', 'wiki', 'vendor', 'fonts', 'pdfs', 'images']);
function soubory(dir, out = []) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (f.isDirectory()) { if (!PRESKOC.has(f.name)) soubory(path.join(dir, f.name), out); }
    else if (/\.(html|js)$/.test(f.name)) out.push(path.join(dir, f.name));
  }
  return out;
}
/* nalezeno: { soubor: [id, …] }, povoleno: { soubor: { id: důvod } } → seznam problémů (prázdný = v pořádku) */
function porovnej(nalezeno, povoleno) {
  const p = [];
  for (const f of new Set([...Object.keys(nalezeno), ...Object.keys(povoleno)])) {
    const n = nalezeno[f] || [], v = Object.keys(povoleno[f] || {});
    for (const id of n) if (!v.includes(id)) p.push(`${f}: pole #${id} má autocomplete="off" a není povolené — změř „node tools/safari-sonda.cjs co=zpet“; patří-li jeho hodnota ke stavu stránky, atribut odstraň, jinak pole zapiš do POVOLENO s důvodem`);
    for (const id of v) if (!n.includes(id)) p.push(`${f}: pole #${id} je v POVOLENO, ale autocomplete="off" už nemá (nebo neexistuje) — odeber výjimku`);
    if (n.length !== new Set(n).size) p.push(`${f}: víc polí se stejným id s autocomplete="off"`);
  }
  return p;
}
const nalezeno = {};
for (const f of soubory(R)) {
  const ids = najdiOff(fs.readFileSync(f, 'utf8'));
  if (ids.length) nalezeno[path.relative(R, f).split(path.sep).join('/')] = ids;
}
const celkem = Object.values(nalezeno).reduce((s, a) => s + a.length, 0);
t(Object.keys(nalezeno).length >= 10 && celkem >= 30, `sken našel pole s autocomplete="off" (${celkem} v ${Object.keys(nalezeno).length} souborech) — jinak by prošel naprázdno`);
const problemy = porovnej(nalezeno, POVOLENO);
t(problemy.length === 0, 'všechna pole s autocomplete="off" jsou jmenovitě povolená:\n    ' + problemy.join('\n    '));
for (const [f, m] of Object.entries(POVOLENO)) for (const [id, duvod] of Object.entries(m)) t(typeof duvod === 'string' && duvod.length >= 30, `${f} #${id}: výjimka musí mít důvod (aspoň 30 znaků)`);

/* sabotáže skenu: (a) nové pole v HTML, (b) nové pole v řetězci JS, (c) povolené pole přišlo o atribut, (d) komentář se zmínkou o atributu NENÍ pole */
const ctiZdroj = f => fs.readFileSync(path.join(R, f), 'utf8');
{
  const f = 'projects/rpg-ucitel.html', z = ctiZdroj(f);
  const sab = z.replace('<input id="th-hledej" type="search"', '<input id="th-hledej" autocomplete="off" type="search"');
  t(sab !== z, 'sabotáž (a) se aplikovala');
  t(porovnej(Object.assign({}, nalezeno, { [f]: najdiOff(sab) }), POVOLENO).length === 1, 'sabotáž (a): nové pole s autocomplete="off" v HTML je chyceno');
}
{
  const f = 'projects/prijimacky-matematika/procvicovani.html', z = ctiZdroj(f);
  const sab = z + "\n<script>var h = '<input type=\"text\" id=\"nove-pole\" autocomplete=\"off\">';</script>\n";
  t(najdiOff(sab).includes('nove-pole'), 'sabotáž (b): pole sestavené v řetězci JS se najde');
  t(porovnej(Object.assign({}, nalezeno, { [f]: najdiOff(sab) }), POVOLENO).length === 1, 'sabotáž (b): nové pole v řetězci JS je chyceno');
}
{
  const f = 'projects/rpg-mat-9.html', z = ctiZdroj(f);
  const sab = z.replace('id="bt-ans" aria-label="Odpověď" class="bt-input" type="text" placeholder="?" autocomplete="off"', 'id="bt-ans" aria-label="Odpověď" class="bt-input" type="text" placeholder="?"');
  t(sab !== z, 'sabotáž (c) se aplikovala');
  const p = porovnej(Object.assign({}, nalezeno, { [f]: najdiOff(sab) }), POVOLENO);
  t(p.length === 1 && /už nemá/.test(p[0]), 'sabotáž (c): povolené pole bez atributu (zbytečná výjimka) je chyceno');
}
t(najdiOff('<p>…</p>\n// BEZ autocomplete="off": Safari vyprázdní pole\n<input id="x" type="text">').length === 0, 'komentář se zmínkou o atributu není pole s autocomplete="off"');
t(najdiOff('<input class="answer" id="ans" type="number"\n   placeholder="?" autocomplete="off" autofocus>').join() === 'ans', 'značka rozdělená na víc řádků se čte celá');
t(najdiOff('<input type="text" autocomplete="name" id="a"><input id="b" autocomplete="nope">').length === 0, 'autocomplete="name" ani neplatná hodnota nejsou „off“');

console.log(`\n  VÝSLEDEK: ${ok} ✅ / ${bad} ❌`);
process.exit(bad ? 1 : 0);
