/* teorie-hledani.test.cjs — hledání v teorii, čistý Node.
   Hlídá DVĚ věci, které spolu drží: generovaný fulltextový index (projects/rpg-teorie-index.js, vyrábí ho
   tools/teorie-rejstrik.cjs z rpg-learn-N.js) a jádro hledání (projects/rpg-teorie-hledani.js), které z něj čte stránka
   Teorie i učitelská konzole.
   (1) Index je aktuální, má záznam o každém z 147 témat a v žádném řetězci nezbyla značka, entita ani dvojitá mezera.
   (2) Značky odstraňuje RUČNÍ skener (matematické „345 < 412“ musí přežít). (3) Normalizace dotazu zachovává DÉLKU — na tom stojí
   zvýraznění (rozsah z normalizovaného textu platí i v původním). (4) Skutečná data: diakritika a velikost písmen, ohýbání,
   střídání „e“ (úhel ↔ úhlu, válec ↔ válce), vnitřek slova, symboly („√“), horní indexy, spojovací slova. (5) Umělá data (malý
   rejstřík a index, kde je správná odpověď daná předem): pořadí podle váhy pole, fráze, všechna slova dotazu, částečná shoda,
   filtr ročníku, blízkost ročníku, limit. (6) Úryvky: zvýraznění je v mezích, seřazené, sedí na slova dotazu a úryvek je doslovná
   část textu z indexu. (7) Odolnost: klávesnicové nesmysly (závorky, lomítka, „__proto__“, 10 000 znaků, emoji…) nic nerozbijí,
   z dotazu se neskládá regulární výraz. (8) Vykreslení jen přes textNode a mark, líné načtení indexu. (9) Šestnáct sabotáží modulu (dvanáct hledání, čtyři vykreslení):
   každá musí shodit právě tu kontrolu, která na ni míří (sabotáž, která se neaplikovala, test shodí sama). */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), PRJ = path.join(ROOT, 'projects');
let ok = 0, bad = 0;
const t = (c, m) => { if (c) ok++; else { bad++; console.log('  ❌ ' + m); } };

const GEN = require(path.join(ROOT, 'tools', 'teorie-rejstrik.cjs'));
const R = require(path.join(PRJ, 'rpg-teorie-rejstrik.js'));
const I = require(path.join(PRJ, 'rpg-teorie-index.js'));
const HM = require(path.join(PRJ, 'rpg-teorie-hledani.js'));
const SRC = fs.readFileSync(path.join(PRJ, 'rpg-teorie-hledani.js'), 'utf8');
const NBSP = String.fromCharCode(0xa0);
/* nezávislá (pomalá, ale jednoduchá) normalizace pro kontroly v testu — NEpoužívá kód ze zkoušeného modulu */
const REF = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/* ── (1) Index: aktuálnost, tvar, čistota ─────────────────────────────────────────────────────────── */
const kontrola = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools', 'teorie-rejstrik.cjs'), '--kontrola'], { encoding: 'utf8' });
t(kontrola.status === 0, 'rejstřík nebo index je zastaralý — spusť: node tools/teorie-rejstrik.cjs  (' + (kontrola.stderr || '').trim() + ')');
t(fs.readFileSync(path.join(PRJ, 'rpg-teorie-index.js'), 'utf8') === GEN.zapisIndex(GEN.vyrobIndex()), 'soubor indexu se liší od toho, co generátor vyrobí teď');

const POLE = ['h', 'f', 'q', 'i', 't', 'c', 'v', 'a'];
const TEMATA = [];
Object.keys(R).forEach(g => R[g].oblasti.forEach(o => o.mise.forEach(m => TEMATA.push({ g, o, m, klic: g + ':' + m.id }))));
t(TEMATA.length === 147 && Object.keys(I).length === 147, `index má ${Object.keys(I).length} témat, rejstřík ${TEMATA.length}, čekáno 147`);
let retezcu = 0, znaku = 0, delkaNezachovana = 0, nenfc = 0;
TEMATA.forEach(x => {
  const e = I[x.klic];
  t(!!e && typeof e === 'object', `${x.klic}: v indexu chybí`);
  if (!e) return;
  t(Object.keys(e).every(k => POLE.includes(k)), `${x.klic}: neznámé pole ${Object.keys(e).join(',')}`);
  ['h', 'q', 't', 'c'].forEach(p => t(Array.isArray(e[p]) && e[p].length > 0, `${x.klic}: prázdné pole ${p}`));
  t(typeof e.i === 'string' && e.i.length > 20, `${x.klic}: bez úvodu`);
  t(x.m.video === (typeof e.v === 'string'), `${x.klic}: název videa v indexu neodpovídá příznaku video`);
  t(x.m.anim === (typeof e.a === 'string'), `${x.klic}: název animace v indexu neodpovídá příznaku animace`);
  POLE.forEach(p => { if (Array.isArray(e[p])) t(e[p].every(s => typeof s === 'string' && s) && new Set(e[p]).size === e[p].length, `${x.klic}.${p}: prázdný nebo opakovaný řetězec`); });
});
t(Object.keys(I).filter(k => !I[k].f).length <= 10, 'vzorce chybí u víc než deseti témat (naměřeno 7)');
Object.keys(I).forEach(k => POLE.forEach(p => {
  const v = I[k][p];
  (Array.isArray(v) ? v : v ? [v] : []).forEach(s => {
    retezcu++; znaku += s.length;
    t(!/<\/?[a-zA-Z][a-zA-Z0-9]*[\s/>]/.test(s), `${k}.${p}: zbyla značka v „${s.slice(0, 60)}“`);
    t(!/&(#\d+|#x[0-9a-f]+|[a-z]+);/i.test(s), `${k}.${p}: zbyla entita v „${s.slice(0, 60)}“`);
    t(s === s.trim() && !/\s{2}/.test(s) && !s.includes(NBSP) && !/[\r\n\t]/.test(s), `${k}.${p}: nepořádek v mezerách („${s.slice(0, 40)}“)`);
    if (s !== s.normalize('NFC')) nenfc++;
    if (HM.normuj(s).length !== s.length) delkaNezachovana++;
  });
}));
t(retezcu >= 3000 && retezcu <= 6000, `řetězců v indexu ${retezcu}, čekáno 3 000–6 000 (naměřeno 3 569)`);
t(znaku >= 180000 && znaku <= 300000, `znaků v indexu ${znaku}, čekáno 180 000–300 000 (naměřeno 208 131)`);
t(nenfc === 0, `${nenfc} řetězců v indexu není v NFC`);
t(delkaNezachovana === 0, `normalizace nezachovala délku u ${delkaNezachovana} řetězců indexu`);
// sekce 1. stupně nesou text v body (HTML) a nadpis v title — nesmí se ztratit (generátor se k nim chová jinak než ke 2. stupni)
{
  let tela = 0, nadpisy = 0;
  [3, 4, 5].forEach(g => {
    const win = {}; new Function('window', fs.readFileSync(path.join(PRJ, `rpg-learn-${g}.js`), 'utf8'))(win);
    Object.keys(win['RPG_LEARN_' + g]).forEach(mid => (win['RPG_LEARN_' + g][mid].sections || []).forEach(s => {
      if (typeof s.body === 'string' && GEN.cisti(s.body)) { tela++; t(I[g + ':' + mid].t.includes(GEN.cisti(s.body)), `${g}:${mid}: text z body chybí v indexu`); }
      if (s.title) { nadpisy++; t(I[g + ':' + mid].h.includes(GEN.cisti(s.title)), `${g}:${mid}: nadpis z title chybí v indexu`); }
    }));
  });
  t(tela >= 100 && nadpisy >= 140, `1. stupeň: ${tela} sekcí s body a ${nadpisy} s title, čekáno aspoň 100 a 140`);
}
// pár známých bodů (kdyby se generátor tiše přestal dívat na vzorce nebo kroky příkladů)
t(I['8:2-2'].f.includes('c² = a² + b²'), '8:2-2: vzorec c² = a² + b² chybí');
t(I['8:2-2'].t.some(s => s.startsWith('c² = 3² + 4² = 9 + 16')), '8:2-2: krok příkladu chybí');
t(I['3:1-1'].h.includes('Trojciferná čísla'), '3:1-1: nadpis 1. stupně chybí');

/* ── (2) Generátor: odstranění značek a entit ─────────────────────────────────────────────────────── */
{
  const { bezZnacek, rozdekoduj, cisti } = GEN;
  t(bezZnacek('345 < 412 a 5 > 3') === '345 < 412 a 5 > 3', 'bezZnacek: „menší než“ s mezerou musí zůstat');
  t(bezZnacek('a <b c> d') === 'a <b c> d' && bezZnacek('x<b a>y') === 'x<b a>y', 'bezZnacek: „<b c>“ bez „=“ není značka');
  t(bezZnacek('p<q a q>r') === 'p<q a q>r', 'bezZnacek: neznámá značka zůstane');
  t(cisti('<b>Pozor</b>  text') === 'Pozor text', 'cisti: tučné');
  t(cisti('x<sub>1</sub> + y<sup>2</sup>') === 'x1 + y2', 'cisti: horní a dolní index se nerozlomí');
  t(cisti('řádek<br>druhý<br/>třetí<br />čtvrtý') === 'řádek druhý třetí čtvrtý', 'cisti: br');
  t(cisti('<svg viewBox="0 0 9 9"><text x="1">skryté</text></svg>A') === 'A', 'cisti: blok svg pryč i s popisky');
  t(cisti('<svg><text>nedokončené') === 'nedokončené', 'cisti: svg bez konce nesní zbytek');
  t(cisti('<table><tr><th>a</th><td colspan="2">1</td></tr></table>') === 'a 1', 'cisti: tabulka');
  t(cisti('&lt;b&gt;x&lt;/b&gt;') === '<b>x</b>', 'cisti: entita není značka');
  t(cisti('&amp;lt;') === '&lt;', 'cisti: entity se nedekódují dvakrát');
  t(cisti('a&nbsp;b&ensp;c&emsp;d') === 'a b c d', 'cisti: pevné mezery');
  t(cisti('&frac34; ml') === '¾ ml', 'cisti: zlomek');
  t(rozdekoduj('&#65;&#x42;&bogus;&#0;&#xD800;&#1114112;') === 'AB&bogus;&#0;&#xD800;&#1114112;', 'rozdekoduj: neplatné číselné entity zůstanou');
  t(cisti('e' + String.fromCharCode(0x301)) === 'é', 'cisti: NFC');
  t(cisti('<scr<b>ipt>alert(1)</scr</b>ipt>') === '<script>alert(1)</script>', 'cisti: výstup je prostý text (do stránky se nikdy nevkládá jako HTML)');
}

/* ── (3) Jednotky modulu: normalizace a slova ─────────────────────────────────────────────────────── */
{
  const N = HM.normuj;
  t(N('Úhlopříčka — ŘEŠENÍ') === 'uhlopricka - reseni', 'normuj: diakritika, velikost písmen, pomlčka');
  t(N('a' + NBSP + 'b') === 'a b' && N('−5') === '-5' && N('a² + b³') === 'a2 + b3', 'normuj: pevná mezera, minus, horní indexy');
  t(N('🐌 hlemýžď') === '🐌 hlemyzd', 'normuj: emoji beze změny, délka zachována');
  t(HM.tokeny('a2 + b2').join() === 'a2,b2' && HM.tokeny('uhlopricka-obdelniku, ctverce.').join() === 'uhlopricka,obdelniku,ctverce', 'tokeny: slova a čísla');
  t(HM.tokeny('√ %').length === 0 && HM.tokeny('').length === 0, 'tokeny: bez písmen a číslic nic');
}

/* ── (4) Umělý rejstřík a index: správná odpověď je daná předem ──────────────────────────────────── */
function umely() {
  const radky = [
    // [ročník, oblast, id, název, podtitul, index]
    ['5', 'Oblast A', '1-1', 'Xylofon základy', '', {}],                                  // slovo v názvu (váha 100)
    ['5', 'Xylofon oblast', '2-1', 'Druhé téma', '', {}],                                  // v oblasti (40)
    ['5', 'Oblast A', '1-2', 'Třetí téma', 'Xylofon v podtitulu', {}],                     // v podtitulu (40)
    ['5', 'Oblast A', '1-3', 'Čtvrté téma', '', { v: 'Xylofon ve videu' }],                // v názvu videa (30)
    ['5', 'Oblast A', '1-4', 'Páté téma', '', { h: ['Xylofon v nadpisu'] }],               // v nadpisu (30)
    ['5', 'Oblast A', '1-5', 'Šesté téma', '', { f: ['Xylofon = vzorec'] }],               // ve vzorci (25)
    ['5', 'Oblast A', '1-6', 'Sedmé téma', '', { q: ['Příklad s xylofonem'] }],            // v zadání příkladu (20)
    ['5', 'Oblast A', '1-7', 'Osmé téma', '', { i: 'Úvod o xylofonu' }],                   // v úvodu (10)
    ['5', 'Oblast A', '1-8', 'Deváté téma', '', { t: ['Výklad o xylofonu'] }],             // ve výkladu (5)
    ['5', 'Oblast A', '1-9', 'Desáté téma', '', { c: ['Častá chyba s xylofonem'] }],       // v časté chybě (3)
    ['7', 'Oblast B', '2-1', 'Alfa beta', '', {}], ['7', 'Oblast B', '2-2', 'Beta alfa', '', {}],                       // fráze
    ['7', 'Oblast B', '2-3', 'Gama delta', '', {}], ['7', 'Oblast B', '2-4', 'Gama', '', {}],                           // všechna slova / částečná shoda
    ['5', 'Oblast A', '5-1', 'Marimba hudba', '', { c: ['Zebra a pruhy'] }],                                             // slova v různých polích téhož tématu
    ['5', 'Oblast A', '3-1', 'Sigma jedna', '', {}], ['7', 'Oblast B', '3-1', 'Sigma jedna', '', {}],                   // blízkost ročníku
    ['8', 'Oblast C', '3-1', 'Sigma jedna', '', {}], ['9', 'Oblast D', '3-1', 'Sigma jedna', '', {}]
  ];
  for (let k = 1; k <= 20; k++) radky.push(['8', 'Oblast C', '4-' + k, 'Limit ' + k, '', {}]);
  const Rm = {}, Im = {};
  radky.forEach(([g, ob, id, nazev, pod, idx]) => {
    if (!Rm[g]) Rm[g] = { cislo: Number(g), stupen: 1, svet: 'Zkušební', hra: `rpg-mat-${g}.html`, oblasti: [] };
    let o = Rm[g].oblasti.find(x => x.nazev === ob);
    if (!o) { o = { id: Rm[g].oblasti.length + 1, nazev: ob, mise: [] }; Rm[g].oblasti.push(o); }
    o.mise.push({ id, nazev, pod, teorie: true, video: false, anim: false, inter: false });
    Im[g + ':' + id] = idx;
  });
  return { Rm, Im };
}
const NAZVY = {};
TEMATA.forEach(x => { NAZVY[x.klic] = [x.m.nazev, x.o.nazev, x.m.pod || '']; });
const celyText = klic => REF(NAZVY[klic].concat(...Object.values(I[klic]).map(v => (Array.isArray(v) ? v : [v]))).join(' | '));
const DOTAZY_ZVYRAZNENI = ['pythagoras', 'úhlopříčka', 'zlomky', 'procenta', 'objem válce', 'uhlu', 'vzorce', 'co je pythagorova věta', 'trojuhelnik', '√', 'a² + b²',
  'rovnice', 'linearni funkce', 'pomer', 'obsah kruhu', 'pravy uhel', 'desetinna cisla', 'uhelnik', 'veta', 'kruh', 'obvod', 'chyba', 'nasobeni', 'zaporna cisla',
  'rozklad', 'stovky', 'procent', 'π', '%', '°', 'sin', 'x'];
let statistika = { uryvku: 0, predpona: 0, pripona: 0 };

function proved(M) {
  const f = [];
  let n = 0;
  const c = (cond, name) => { n++; if (!cond) f.push(name); };
  const h = M.vytvor(R); h.nastavIndex(I);
  const hl = (d, o) => h.hledej(d, o || { limit: 200 });
  const klice = (d, o) => hl(d, o).vysledky.map(v => v.klic);
  const soucet = a => JSON.stringify(a);

  /* tvary slova */
  const has = (w, s) => M.varianty(w).some(v => v.s === s);
  c(has('zlomku', 'zlom') && has('zlomku', 'zlomek'), 'varianty: zlomku → kmen i zlomek');
  c(has('uhel', 'uhl') && has('uhlu', 'uhel') && has('uhly', 'uhl') && has('uhly', 'uhel'), 'střídání e (varianty): úhel ↔ úhlu, úhly');
  c(has('valce', 'valec') && has('valec', 'valc') && has('vzorce', 'vzorec'), 'střídání e (varianty): válec ↔ válce, vzorce → vzorec');
  c(has('trojuhelniku', 'trojuhelni') && has('veta', 'vet'), 'varianty: dlouhé slovo → kmen o dvě písmena kratší, čtyřpísmenné na samohlásku → tři');
  c(M.varianty('sin').length === 1 && M.varianty('2023').length === 1 && M.varianty('x').length === 1 && M.varianty('obvod').every(v => v.s.length >= 2), 'varianty: krátká slova a čísla jen celá, nikdy jednoznakový tvar');

  /* diakritika, velikost písmen — skutečná data */
  const u1 = klice('úhlopříčka');
  c(u1.length >= 4 && soucet(u1) === soucet(klice('uhlopricka')) && soucet(u1) === soucet(klice('ÚHLOPŘÍČKA')), 'diakritika a velikost písmen: úhlopříčka = uhlopricka = ÚHLOPŘÍČKA');
  c(u1.slice(0, 2).includes('8:2-3') && u1.slice(0, 2).includes('8:2-2'), 'úhlopříčka: nahoře Pythagorova věta (nadpis a příklad)');
  const py = klice('pythagoras').slice(0, 5);
  c(['8:2-2', '8:2-3', '9:2-3'].every(k => py.includes(k)), 'pythagoras: v první pětce 8:2-2, 8:2-3 a 9:2-3');
  c(soucet(klice('Pythagorova věta')) === soucet(klice('pythagorova veta')) && klice('Pythagorova věta').slice(0, 2).sort().join() === '8:2-2,8:2-3', 'Pythagorova věta: nahoře 8:2-2 a 8:2-3 (s diakritikou i bez)');
  /* ohýbání a střídání e — skutečná data */
  const zl = hl('zlomku').vysledky.find(v => v.klic === '5:4-1');
  c(!!zl && zl.nazevZ.length > 0 && zl.skore >= 55, 'ohýbání: zlomku najde název „Zlomek z čísla“ (5:4-1) jako kmen (skóre aspoň 55)');
  const tr = hl('trojuhelniky').vysledky;
  c(tr.length >= 10 && tr[0].nazevZ.length > 0 && tr[0].skore >= 55, 'ohýbání: trojúhelníky najde i trojúhelníku/trojúhelníků v názvu (kmen, skóre aspoň 55)');
  const va = hl('valce').vysledky.find(v => v.klic === '8:5-2');
  c(!!va && va.nazevZ.length > 0 && va.skore >= 60, 'střídání e: valce najde název „Válec — povrch a objem“ (8:5-2)');
  c(klice('valec').includes('9:7-2') && klice('valec')[0] === '8:5-2', 'střídání e: valec najde válce a Válec je na prvním místě');
  c(klice('uhlu').includes('6:4-2') && klice('uhly').includes('6:4-1'), 'střídání e: úhlu a úhly najdou i úhel a úhlů');
  /* všechna slova dotazu — skutečná data */
  const ov = klice('objem valce');
  c(ov.length >= 4 && ov.every(k => { const x = celyText(k); return x.includes('objem') && (x.includes('valec') || x.includes('valc')); }), 'AND: každé téma pro „objem válce“ má obě slova');
  const pz = klice('pythagoras zlomky');
  c(pz.length >= 1 && pz.every(k => { const x = celyText(k); return x.includes('pythagor') && x.includes('zlom'); }), 'AND: „pythagoras zlomky“ jen témata s oběma slovy');
  const cast = hl('pythagoras zzzzqx');
  c(cast.castecne === true && cast.vysledky.length >= 3 && cast.vysledky.every(v => celyText(v.klic).includes('pythagor')), 'částečná shoda: když nic nemá všechna slova, ukáže se, co má aspoň všechna kromě jednoho (a řekne to)');
  c(hl('zzzzqx').celkem === 0 && hl('zzzzqx').castecne === false && hl('objem valce').castecne === false, 'částečná shoda: jedno neznámé slovo nic; úplná shoda se nikdy neoznačí za částečnou');
  /* začátek slova a vnitřek slova */
  c(hl('ova').celkem === 0, 'začátek slova: „ova“ (kus uprostřed „Pythagorova“) nic nenajde');
  const un = hl('uhelnik').vysledky;
  c(un.length >= 5 && un[0].nazevZ.length > 0 && REF(un[0].nazev.slice(un[0].nazevZ[0][0], un[0].nazevZ[0][1])).includes('uheln'), 'vnitřek slova: „úhelník“ najde „trojúhelník“ a zvýrazní ho');
  /* symboly, horní indexy, spojovací slova */
  const rs = hl('√');
  c(rs.celkem >= 10 && rs.tokeny.join() === '√' && rs.vysledky[0].uryvek && rs.vysledky[0].uryvek.z.length > 0 && rs.vysledky[0].uryvek.z.every(z => rs.vysledky[0].uryvek.t.slice(z[0], z[1]) === '√'), 'symboly: „√“ se hledá doslova a zvýrazní se jen on');
  const ab = hl('a² + b²');
  c(ab.tokeny.join() === 'a2,b2' && ab.vysledky[0].klic === '8:2-2' && ab.vysledky[0].uryvek.pole === 'f', 'horní indexy: „a² + b²“ jsou slova a2 a b2 a vyjde vzorec z 8:2-2');
  c(hl('co je pythagorova věta').tokeny.join() === 'pythagorova,veta', 'spojovací slova: „co je“ se z dotazu vypustí');
  const jp = hl('jak se pocita obvod');
  c(jp.castecne === false && jp.vysledky.length > 0 && jp.tokeny.includes('obvod') && !jp.tokeny.includes('jak'), 'spojovací slova: „jak se počítá obvod“ hledá jen slova s významem');
  c(hl('a').tokeny.join() === 'a' && hl('  ').celkem === 0 && hl('').celkem === 0 && hl(null).celkem === 0, 'prázdný dotaz nic; jediné jednoznakové slovo se hledá');
  /* bez indexu a výměna indexu */
  const g = M.vytvor(R);
  c(g.hledej('pythagorejske').celkem === 0 && g.hledej('pythagorejske').jenNazvy === true && g.hledej('pythagorova veta').vysledky.some(v => v.klic === '8:2-2') && g.maIndex() === false, 'bez indexu: hledá jen v názvech a řekne to (jenNazvy)');
  g.nastavIndex(I);
  c(g.hledej('pythagorejske').celkem >= 1 && g.hledej('pythagorejske').jenNazvy === false && g.maIndex() === true, 'index se dá doplnit za běhu (a hledání ho hned použije)');
  g.nastavIndex(null);
  c(g.hledej('pythagorejske').celkem === 0 && g.maIndex() === false, 'a zase odebrat');
  /* normalizace zachovává délku */
  let delky = true;
  ['Úhlopříčka', 'a² + b³', 'ŘEŠENÍ', 'x' + NBSP + 'y', '−5', '🐌 Hlemýžď', 'ǅ', 'İ', 'ß', 'Ǆ'].concat(Object.keys(I).flatMap(k => [].concat(I[k].h, I[k].f || [], I[k].t.slice(0, 3)))).forEach(s => { if (M.normuj(s).length !== s.length) delky = false; });
  c(delky, 'normalizace zachovává délku (rozsahy zvýraznění jinak ujedou)');

  /* pořadí podle váhy pole, fráze, částečná shoda, ročník, blízkost, limit — umělá data */
  const { Rm, Im } = umely();
  const s = M.vytvor(Rm); s.nastavIndex(Im);
  const sk = (d, o) => s.hledej(d, o || { limit: 200 });
  const SKUPINA = { '5:1-1': 0, '5:2-1': 1, '5:1-2': 1, '5:1-3': 2, '5:1-4': 2, '5:1-5': 3, '5:1-6': 4, '5:1-7': 5, '5:1-8': 6, '5:1-9': 7 };
  const xy = sk('xylofon').vysledky.map(v => v.klic);
  c(xy.length === 10 && xy.every(k => k in SKUPINA) && xy.every((k, i) => !i || SKUPINA[k] >= SKUPINA[xy[i - 1]]), 'váhy polí: název > oblast = podtitul > video = nadpis > vzorec > příklad > úvod > výklad > častá chyba');
  const fa = sk('alfa beta').vysledky;
  c(fa.length === 2 && fa[0].klic === '7:2-1' && fa[0].skore - fa[1].skore >= 50, 'fráze: slova těsně za sebou v názvu mají oproti obrácenému pořadí bonus aspoň 50');
  c(sk('gama delta').vysledky.map(v => v.klic).join() === '7:2-3' && sk('gama delta').castecne === false, 'AND: „gama delta“ najde jen téma s obojím');
  const go = sk('gama omega');
  c(go.castecne === true && go.vysledky.map(v => v.klic).sort().join() === '7:2-3,7:2-4' && sk('omega zeta').celkem === 0, 'částečná shoda: „gama omega“ → obě témata s „gama“ a hláška; „omega zeta“ nic');
  c(sk('marimba zebra').vysledky.map(v => v.klic).join() === '5:5-1' && sk('marimba zebra').castecne === false, 'AND: slova z různých polí téhož tématu (název + častá chyba) se najdou');
  c(sk('sigma', { limit: 200, blizko: 8 }).vysledky.map(v => v.g).join() === '8,7,9,5' && sk('sigma', { limit: 200, blizko: 5 }).vysledky.map(v => v.g).join() === '5,7,8,9' && sk('sigma').vysledky.map(v => v.g).join() === '5,7,8,9', 'blízkost: při stejném skóre dřív ročník nejblíž zadanému, jinak podle ročníku');
  c(sk('sigma', { rocnik: 7 }).vysledky.map(v => v.klic).join() === '7:3-1' && sk('sigma', { rocnik: '8' }).vysledky.length === 1 && sk('sigma', { rocnik: 10 }).celkem === 0, 'ročník: filtr (číslo i řetězec), neexistující nic');
  const li = sk('limit', { limit: 5 });
  c(li.vysledky.length === 5 && li.celkem === 20 && sk('limit', { limit: 99999 }).vysledky.length === 20 && sk('limit').vysledky.length === 20 && s.hledej('limit').vysledky.length === 20, 'limit: 5 výsledků z 20; velký limit i výchozí vrátí 20');
  let sestupne = true;
  ['xylofon', 'sigma', 'limit', 'alfa beta', 'gama omega'].forEach(d => { const r = sk(d).vysledky; for (let i = 1; i < r.length; i++) if (r[i].skore > r[i - 1].skore) sestupne = false; });
  ['zlomky', 'obvod', 'objem valce', 'pythagoras', 'veta', 'uhly'].forEach(d => { const r = hl(d).vysledky; for (let i = 1; i < r.length; i++) if (r[i].skore > r[i - 1].skore) sestupne = false; });
  c(sestupne, 'řazení: skóre nikdy neroste');

  /* zvýraznění a úryvky nad skutečnými daty */
  let zvyrOk = true, zdrojOk = true, pocetU = 0, pOkno = 0, pPripona = 0;
  DOTAZY_ZVYRAZNENI.forEach(d => {
    const r = hl(d, { limit: 60 });
    const tk = r.tokeny.map(x => M.pripravToken(x));
    const raw = HM.tokeny(HM.normuj(d)).length === 0;
    const overZ = (text, z) => {
      for (let i = 0; i < z.length; i++) {
        if (!(z[i][0] >= 0 && z[i][1] <= text.length && z[i][0] < z[i][1]) || (i && z[i][0] < z[i - 1][1])) return false;
        const ns = HM.normuj(text.slice(z[i][0], z[i][1]));
        if (!(raw ? ns === r.tokeny[0] : tk.some(k => k.vars.some(v => ns.startsWith(v.s)) || (k.vnitr && ns.includes(k.vnitr))))) return false;
      }
      return true;
    };
    r.vysledky.forEach(v => {
      if (!(overZ(v.nazev, v.nazevZ) && overZ(v.oblast, v.oblastZ) && overZ(v.pod, v.podZ))) zvyrOk = false;
      if (!v.uryvek) return;
      const u = v.uryvek; pocetU++;
      if (!overZ(u.t, u.z)) zvyrOk = false;
      if (u.t.startsWith('… ')) pOkno++;
      if (u.t.endsWith(' …')) pPripona++;
      let jadro = u.t; if (jadro.startsWith('… ')) jadro = jadro.slice(2); if (jadro.endsWith(' …')) jadro = jadro.slice(0, -2);
      const zdroje = [].concat(I[v.klic][u.pole] || []);
      if (!zdroje.some(x => x.includes(jadro)) || u.t.length > 160 || !u.z.length) zdrojOk = false;
      if (u.t === jadro && !zdroje.includes(jadro)) zdrojOk = false;
    });
  });
  c(zvyrOk, 'zvýraznění: rozsahy v mezích, seřazené, bez překryvu a každý sedí na slovo dotazu (název, oblast, podtitul i úryvek)');
  c(zdrojOk, 'úryvek: je doslovná část textu z indexu (správné pole), nejvýš 160 znaků a má aspoň jedno zvýraznění');
  c(pocetU >= 100 && pOkno >= 5 && pPripona >= 5, `úryvky: pojistka pokrytí (úryvků ${pocetU} ≥ 100, s „… “ na začátku ${pOkno} ≥ 5, s „ …“ na konci ${pPripona} ≥ 5)`);
  statistika = { uryvku: pocetU, predpona: pOkno, pripona: pPripona };
  return { f, n };
}

const skutecne = proved(HM);
ok += skutecne.n - skutecne.f.length;
skutecne.f.forEach(m => { bad++; console.log('  ❌ ' + m); });
console.log(`  (hledání: ${skutecne.n} kontrol; úryvků ${statistika.uryvku}, z toho s „… “ na začátku ${statistika.predpona} a s „ …“ na konci ${statistika.pripona})`);

/* ── (5) Odolnost proti divným vstupům, rychlost ──────────────────────────────────────────────────── */
{
  const h = HM.vytvor(R); h.nastavIndex(I);
  const tvar = r => r && Array.isArray(r.vysledky) && Array.isArray(r.tokeny) && typeof r.celkem === 'number' && typeof r.castecne === 'boolean' && typeof r.jenNazvy === 'boolean' && typeof r.dotaz === 'string'
    && r.tokeny.length <= 8 && r.dotaz.length <= 200 && r.vysledky.every(v => typeof v.klic === 'string' && typeof v.nazev === 'string' && Array.isArray(v.nazevZ) && typeof v.skore === 'number');
  const NEPRATELE = ['(', ')', '[', ']', '\\', '*', '+', '?', '.', '$', '^', '|', '{', '}', 'a(b', '[a-z', '\\d+', '(?:x)', '.*', '(a+)+$', '__proto__', 'constructor', 'prototype', 'toString',
    'hasOwnProperty', 'valueOf', '__defineGetter__', '<script>alert(1)</script>', '"; DROP TABLE saves; --', String.fromCharCode(0), '\n\t\r', '🙂', '🐌 🐌 🐌', 'e' + String.fromCharCode(0x301),
    String.fromCharCode(0x200b), '\ud800', '\udc00x', 'اختبار', '日本語', 'ΠΙΘΑΝΟΤΗΤΑ', 'x'.repeat(10000), 'ab '.repeat(500), '∞'.repeat(300), 'úhel '.repeat(60),
    null, undefined, 42, {}, [], true, NaN, () => 1, Symbol.iterator.toString()];
  let vsechnyTvar = true, vynimka = null, nejdelsi = 0;
  NEPRATELE.forEach(d => {
    try { const t0 = process.hrtime.bigint(); const r = h.hledej(d); nejdelsi = Math.max(nejdelsi, Number(process.hrtime.bigint() - t0) / 1e6); if (!tvar(r)) vsechnyTvar = false; } catch (e) { vynimka = e; }
  });
  t(vynimka === null, 'divné vstupy: výjimka ' + (vynimka && vynimka.message));
  t(vsechnyTvar, 'divné vstupy: odpověď má vždy správný tvar a omezený počet slov i délku');
  t(nejdelsi < 400, `divné vstupy: nejdelší hledání ${nejdelsi.toFixed(0)} ms (mez 400)`);
  t(Object.keys(Object.prototype).length === 0 && ({}).polluted === undefined && typeof ({}).constructor === 'function', 'divné vstupy: nic nezměnilo prototypy');
  t(h.hledej('__proto__').celkem >= 0 && h.hledej('constructor').vysledky.every(v => typeof v.klic === 'string'), '„__proto__“ a „constructor“ jsou obyčejná slova');
  // rychlost: první hledání (včetně líného zpracování indexu) a běžné
  const h2 = HM.vytvor(R); h2.nastavIndex(I);
  const t0 = process.hrtime.bigint(); h2.hledej('pythagoras'); const prvni = Number(process.hrtime.bigint() - t0) / 1e6;
  const sada = ['zlomky', 'procenta', 'objem válce', 'úhel', 'rovnice se zlomky', 'pomer', 'a² + b²', 'kruh', 'trojúhelník', 'desetinná čísla'];
  let soucetMs = 0, max = 0, pocet = 0;
  for (let k = 0; k < 20; k++) sada.forEach(d => { const s0 = process.hrtime.bigint(); h2.hledej(d); const ms = Number(process.hrtime.bigint() - s0) / 1e6; soucetMs += ms; max = Math.max(max, ms); pocet++; });
  t(prvni < 1000, `rychlost: první hledání ${prvni.toFixed(0)} ms (mez 1 000; naměřeno ~30)`);
  t(soucetMs / pocet < 40 && max < 400, `rychlost: průměr ${(soucetMs / pocet).toFixed(1)} ms, nejhorší ${max.toFixed(0)} ms (meze 40 a 400; naměřeno ~2 a ~10)`);
  console.log(`  (první hledání ${prvni.toFixed(0)} ms, ${pocet} dalších: průměr ${(soucetMs / pocet).toFixed(1)} ms, max ${max.toFixed(1)} ms; nejdelší divný vstup ${nejdelsi.toFixed(0)} ms)`);
}

/* ── (6) Zdroj modulu, vykreslení, líné načtení ───────────────────────────────────────────────────── */
const kod = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
t(!/\bRegExp\s*\(/.test(kod) && !/\beval\s*\(/.test(kod) && !/new\s+Function/.test(kod), 'zdroj: žádný RegExp(), eval ani new Function (dotaz se nikdy neskládá do výrazu)');
t(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(kod), 'zdroj: žádné vkládání HTML');
t(!/Math\.random|Date\.now|localStorage/.test(kod), 'zdroj: bez náhody, času a úložiště (hledání je čistá funkce)');
function zModulu(src) {
  const m = { exports: {} }, predtim = globalThis.RPGTeorieHledani;
  try { new Function('module', 'exports', src)(m, m.exports); } finally { globalThis.RPGTeorieHledani = predtim; }
  return m.exports;
}
function falesnyDOM() {
  const uzel = tag => ({ nodeType: 1, tagName: tag, className: '', attrs: {}, childNodes: [], get firstChild() { return this.childNodes[0] || null; }, appendChild(c) { this.childNodes.push(c); return c; },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    removeChild(c) { this.childNodes.splice(this.childNodes.indexOf(c), 1); return c; }, set textContent(v) { this.childNodes = [{ nodeType: 3, data: String(v) }]; },
    get textContent() { return this.childNodes.map(c => (c.nodeType === 3 ? c.data : c.textContent)).join(''); } });
  const doc = { createElement: tag => (tag === 'script' ? { tagName: 'script' } : uzel(tag)), createTextNode: s => ({ nodeType: 3, data: String(s) }), head: { appended: [], appendChild(s) { this.appended.push(s); return s; } } };
  return { doc, uzel };
}
const proch = (e, f) => { f(e); (e.childNodes || []).forEach(x => { if (x.nodeType === 1) proch(x, f); }); };
function provedDOM(M) {
  const f = []; let n = 0;
  const c = (cond, name) => { n++; if (!cond) f.push(name); };
  const { doc, uzel } = falesnyDOM();
  globalThis.document = doc;
  try {
    const el = uzel('div'), text = '<img src=x onerror=alert(1)> úhel a úhly & <b>tučně</b>';
    el.appendChild(doc.createTextNode('stará'));
    M.zvyrazni(el, text, [[26, 30], [33, 37], [10, 11], [5, 2]]);        // poslední dva rozsahy jsou chybné (zpět, před předchozím) a nesmí vadit
    c(el.childNodes.filter(x => x.nodeType === 1).every(x => x.tagName === 'mark') && el.textContent === text, 'zvyrazni: jen textNode a mark, text se zachová doslova (i když je v něm „HTML“)');
    c(el.childNodes.filter(x => x.nodeType === 1).map(x => x.textContent).slice(0, 2).join('|') === text.slice(26, 30) + '|' + text.slice(33, 37), 'zvyrazni: mark nese přesně zvýrazněné úseky');
    c(!el.childNodes.some(x => x.nodeType === 3 && x.data === 'stará'), 'zvyrazni: starý obsah pryč');
    M.zvyrazni(el, 'bez rozsahů', null);
    c(el.textContent === 'bez rozsahů' && el.childNodes.length === 1, 'zvyrazni: bez rozsahů prostý text');

    const h = M.vytvor(R); h.nastavIndex(I);
    const v = h.hledej('pythagorova veta').vysledky[0], u = v.uryvek;
    const a = M.vysledekEl(v, 'rpg-mat-8.html?teorie=2-2&projektor=1');
    const tagy = new Set(), marks = []; proch(a, e => { tagy.add(e.tagName); if (e.tagName === 'mark') marks.push(e); });
    const cls = (e, k) => e.childNodes.find(x => x.className === k);
    c(a.tagName === 'a' && a.className === 'th-v' && a.getAttribute('href') === 'rpg-mat-8.html?teorie=2-2&projektor=1' && a.getAttribute('data-klic') === v.klic && a.getAttribute('data-g') === v.g, 'vysledekEl: odkaz s adresou, klíčem a ročníkem');
    const hl0 = cls(a, 'th-hlava');
    c(hl0 && cls(hl0, 'th-rok').textContent === v.g + '. ročník' && cls(hl0, 'th-nm').textContent === v.nazev && cls(a, 'th-ob').textContent === v.oblast, 'vysledekEl: text: ročník, název a oblast se zobrazí doslova');
    c(!!u && cls(cls(a, 'th-u'), 'th-pole').textContent === u.popis && cls(cls(a, 'th-u'), 'th-txt').textContent === u.t, 'vysledekEl: text: úryvek s popiskem pole');
    c([...tagy].every(x => ['a', 'span', 'mark'].includes(x)) && marks.length === v.nazevZ.length + v.oblastZ.length + v.podZ.length + u.z.length && marks.length >= 3, 'vysledekEl: jen a, span a mark; zvýraznění je tolik, kolik rozsahů');
    const zlo = M.vysledekEl({ klic: 'x', g: '8', nazev: '<img src=x onerror=alert(1)>', nazevZ: [[0, 4]], oblast: '<b>o</b>', oblastZ: [], pod: '', podZ: [], uryvek: { popis: 'Výklad', t: '<svg onload=1>', z: [] }, video: true, anim: false, inter: false }, 'javascript:alert(1)');
    const tagy2 = new Set(); proch(zlo, e => tagy2.add(e.tagName));
    c([...tagy2].every(x => ['a', 'span', 'mark'].includes(x)) && zlo.textContent.includes('<img src=x onerror=alert(1)>') && zlo.textContent.includes('<svg onload=1>') && zlo.textContent.includes('video'), 'vysledekEl: text: „HTML“ z dat se zobrazí jako text');
    c(zlo.getAttribute('href') === '#', 'odkaz: javascript: se změní na „#“');
    c(['//cizi.example/x', 'https://cizi.example/', 'data:text/html,x', 'a b', '', 'x"y'].every(x => M.vysledekEl({ klic: 'x', g: '8', nazev: 'a', nazevZ: [], oblast: 'b', oblastZ: [] }, x).getAttribute('href') === '#'), 'odkaz: cizí a podivné adresy se změní na „#“');
    c(M.vysledekEl({ klic: 'x', g: '3', nazev: 'a', nazevZ: [], oblast: 'b', oblastZ: [] }, 'rpg-mat-3.html?teorie=1-1').getAttribute('href') === 'rpg-mat-3.html?teorie=1-1', 'odkaz: obyčejný relativní odkaz projde');
  } finally { delete globalThis.document; }
  return { f, n };
}
{
  const r = provedDOM(HM);
  ok += r.n - r.f.length;
  r.f.forEach(m => { bad++; console.log('  ❌ ' + m); });
}
function nacist(scenar) {
  return new Promise(hotovo => {
    const kopie = zModulu(SRC), { doc } = falesnyDOM(), predtim = globalThis.RPG_TEORIE_INDEX;
    delete globalThis.RPG_TEORIE_INDEX;
    globalThis.document = doc;
    scenar(kopie, doc, () => { delete globalThis.document; if (predtim) globalThis.RPG_TEORIE_INDEX = predtim; hotovo(); });
  });
}
const dokonci = (doc, jak) => setTimeout(() => {
  const s = doc.head.appended[doc.head.appended.length - 1];
  if (jak === 'ok') globalThis.RPG_TEORIE_INDEX = I;
  (jak === 'chyba' ? s.onerror : s.onload)();
}, 0);
async function nacitani() {
  await nacist((K, doc, konec) => {
    const p1 = K.nactiIndex('rpg-teorie-index.js?v=1'), p2 = K.nactiIndex('rpg-teorie-index.js?v=1');
    dokonci(doc, 'ok');
    Promise.all([p1, p2]).then(([a, b]) => {
      t(a === I && b === I && doc.head.appended.length === 1 && doc.head.appended[0].src === 'rpg-teorie-index.js?v=1', 'nactiIndex: dvě volání = jeden skript, výsledek je index');
      return K.nactiIndex('x.js');
    }).then(x => { t(x === I && doc.head.appended.length === 1, 'nactiIndex: už načtený index se nenačítá znovu'); konec(); }, e => { t(false, 'nactiIndex: ' + e.message); konec(); });
  });
  await nacist((K, doc, konec) => {
    const p = K.nactiIndex('a.js'); dokonci(doc, 'chyba');
    p.then(() => { t(false, 'nactiIndex: chyba načtení musí odmítnout'); konec(); }, () => {
      const p2 = K.nactiIndex('a.js'); dokonci(doc, 'ok');
      p2.then(x => { t(x === I && doc.head.appended.length === 2, 'nactiIndex: po chybě jde zkusit znovu (nový skript)'); konec(); });
    });
  });
  await nacist((K, doc, konec) => {
    const p = K.nactiIndex('a.js'); dokonci(doc, 'prazdny');
    p.then(() => { t(false, 'nactiIndex: skript bez indexu musí odmítnout'); konec(); }, () => { t(true, ''); konec(); });
  });
}

/* ── (7) Sabotáže modulu: každá musí shodit kontrolu, která na ni míří ─────────────────────────────── */
const SABOTAZE = [
  ['bez složení diakritiky', "const b = c.normalize('NFD').charAt(0).toLowerCase();", 'const b = c.toLowerCase();', 'diakritika'],
  ['nebo místo a (všechna slova dotazu)', 'if (!poc) { if (++chybi > dovol) return null; continue; }', 'if (!poc) { continue; }', 'AND'],
  ['shoda kdekoli uvnitř slova', 'while (p > 0 && jeSlovo(n[p - 1])) p = n.indexOf(s, p + 1);', '', 'začátek slova'],
  ['bez kmene', 'if (L >= 6) pridej(t.slice(0, L - 2), 0.6); else if (L === 5) pridej(t.slice(0, 4), 0.6);', 'if (false) pridej(t, 1);', 'varianty'],
  ['bez střídání e', "if (L >= 4 && samohlaska(t[L - 1]) && !samohlaska(t[L - 2]) && !samohlaska(t[L - 3])) pridej(t.slice(0, L - 2) + 'e' + t[L - 2], 0.6);", '', 'střídání e'],
  ['název nemá váhu', 'n: 100, o: 40', 'n: 1, o: 40', 'váhy polí'],
  ['zvýraznění v úryvku ujede', 'const posun = (pred ? 2 : 0) - od;', 'const posun = (pred ? 2 : 0);', 'zvýraznění'],
  ['symboly se nehledají', "const raw = sl.length ? '' : nq;", "const raw = '';", 'symboly'],
  ['spojovací slova zůstanou', 'if (vyznam.length) sl = vyznam;', '', 'spojovací slova'],
  ['žádná částečná shoda', 'if (!nalez.length && tk.length >= 2 && !raw) {', 'if (false) {', 'částečná shoda'],
  ['bez bonusu za frázi', "bonus = Math.max(bonus, ps.p === 'n' ? 60 : 25);", 'bonus = 0;', 'fráze'],
  ['horní index zabere dva znaky', "[0xb2, '2']", "[0xb2, '22']", 'zachovává délku']
];
SABOTAZE.forEach(([jmeno, stare, nove, cil]) => {
  const pocet = SRC.split(stare).length - 1;
  if (pocet !== 1) { t(false, `sabotáž „${jmeno}“: vzor se v modulu nenašel právě jednou (${pocet}×) — sabotáž se neaplikovala`); return; }
  let chyceno = [];
  try { chyceno = proved(zModulu(SRC.replace(stare, () => nove))).f; } catch (e) { chyceno = ['výjimka: ' + e.message]; }
  t(chyceno.some(m => m.includes(cil)), `sabotáž „${jmeno}“ nechytila kontrola „${cil}“ (chyceno: ${chyceno.slice(0, 4).join(' | ') || 'nic'})`);
});

const SABOTAZE_DOM = [
  ['text se vkládá jako HTML (vysledekEl)', 'if (text != null) e.textContent = text;', 'if (text != null) e.innerHTML = text;', 'text:'],
  ['text se vkládá jako HTML (zvyrazni)', "m.textContent = text.slice(r[0], r[1]);", "m.innerHTML = text.slice(r[0], r[1]);", 'zvyrazni'],
  ['odkaz bez kontroly', "a.setAttribute('href', RE_ODKAZ.test(String(href)) ? String(href) : '#');", "a.setAttribute('href', String(href));", 'odkaz:'],
  ['zvýraznění se nevykreslí', 'zvyrazni(mk(\'span\', \'th-nm\', hlava), v.nazev, v.nazevZ);', 'mk(\'span\', \'th-nm\', hlava, v.nazev);', 'vysledekEl: jen a, span a mark']
];
SABOTAZE_DOM.forEach(([jmeno, stare, nove, cil]) => {
  const pocet = SRC.split(stare).length - 1;
  if (pocet !== 1) { t(false, `sabotáž „${jmeno}“: vzor se v modulu nenašel právě jednou (${pocet}×) — sabotáž se neaplikovala`); return; }
  let chyceno = [];
  try { chyceno = provedDOM(zModulu(SRC.replace(stare, () => nove))).f; } catch (e) { chyceno = ['výjimka: ' + e.message]; }
  t(chyceno.some(m => m.includes(cil)), `sabotáž „${jmeno}“ nechytila kontrola „${cil}“ (chyceno: ${chyceno.slice(0, 4).join(' | ') || 'nic'})`);
});

nacitani().then(() => {
  console.log(`\n  VÝSLEDEK: ${ok} ✅  /  ${bad} ❌`);
  process.exit(bad ? 1 : 0);
});
