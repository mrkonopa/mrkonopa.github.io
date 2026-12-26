// Teorie mise patří k misi: vysvětluje to, na co se mise ptá, a mluví v ní protivník, který je nakreslený.
//
// Když dítě v boji prohraje, nabídne mu hra „Teorii“ TÉTO mise. Do 26. 12. 2026 v ní mise 7/4-2
// (přímá a nepřímá úměrnost) nepřímou úměrnost neměla — výklad ležel u vedlejší mise o měřítku mapy.
// V 6/7-2 se na obvod a obsah trojúhelníku ptalo 58 % úloh a výklad o nich mlčel. A v 8. ročníku
// mluvil z bubliny u portrétu trolla „Mlžný archivář“. Každý kus zvlášť byl v pořádku, jen nepatřily k sobě.
//
//   1) pojem z POJMY, který je aspoň v 12 % úloh mise, musí být ve výkladu téže mise
//      (souhrnné mise = opakování všeho, ty se neposuzují);
//   2) pojem z POSTUPY (počítá se podle něj) musí být ve vzorci nebo příkladu; nadpis nestačí —
//      7/4-2 měla nadpis „Jak poznat přímou a nepřímou úměrnost“ a postup jen pro přímou;
//   3) úvod teorie obsahuje jméno protivníka mise.
const fs = require('fs'), path = require('path');
const { loadGrade, GRADES } = require('./ulohy-nacti.cjs');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ❌ ' + m); } };
const Z = s => ' ' + String(s).replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]*>/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() + ' ';

const POJMY = {
  'nepřímá úměrnost': /neprim/, 'měřítko': /meritk|1 ?: ?\d{2,}|na (mape|planu)/, 'aritmetický průměr': /prumern|aritmetick\w* prumer/, 'průměr kruhu': /prumer/, 'medián': /median/, 'modus': /\bmodus/,
  'NSD': /\bnsd\b|spolecn\w+ delitel/, 'NSN': /\bnsn\b|spolecn\w+ nasobek/, 'obvod': /obvod/, 'obsah': /obsah/, 'objem': /objem/, 'povrch': /povrch/, 'úhlopříčka': /uhloprick/,
  'těžiště': /tezist/, 'těžnice': /teznic/, 'osa souměrnosti': /os\w* soumern|osov/, 'středová souměrnost': /stredov\w* soumern/, 'procenta': /%|procent/, 'promile': /promil|‰/,
  'sleva': /slev|zlevn|snizen/, 'zdražení': /zdraz|zvysen/, 'smíšené číslo': /smisen/, 'zaokrouhlení': /zaokrouhl/, 'odmocnina': /odmocn|√/, 'přepona': /prepon/, 'odvěsna': /odvesn/,
  'poměr': /pomer/, 'soustava rovnic': /soustav|\bx [+−-] y/, 'funkce': /funkc/, 'směrnice': /smernic/, 'vedlejší úhel': /vedlejs/, 'vrcholový úhel': /vrcholov/, 'zbytek': /zbytek|zbyde|zbude/,
  'rychlost': /rychlost|km\/h/, 'směs a koncentrace': /smes|roztok|koncentrac/, 'absolutní hodnota': /absolutn\w* hodnot/, 'kruh': /\bkruh/, 'válec': /valec|valc/, 'kužel': /kuzel/, 'jehlan': /jehlan/,
  'hranol': /hranol/, 'mezikruží': /mezikruz/, 'lichoběžník': /lichobezni/, 'rovnoběžník': /rovnobezni/, 'kosočtverec': /kosoctver/, 'Thaletova věta': /thal/, 'vytýkání': /vytk|vytyk/,
  'dělitelnost': /delitel/, 'prvočíslo': /prvocis/, 'souřadnice': /souradn|\[ ?[−-]?\d+ ?[;,] ?[−-]?\d+ ?\]/, 'shodnost': /shodn/, 'podobnost': /podobn/, 'převrácené číslo': /prevracen/,
};
const POSTUPY = ['nepřímá úměrnost', 'měřítko', 'NSD', 'NSN', 'obvod', 'obsah', 'objem', 'povrch', 'poměr', 'soustava rovnic', 'procenta', 'odmocnina'];
const SOUHRN = /^(\d\/7-3|8\/7-[12])$/;   // finální duely a v 8. ročníku celá poslední oblast
const PRAH = 0.12, LOSU = Number(process.env.LOSU || 40);
/* Posouzené výjimky: pojem je v úloze jen jako prostředí, dítě ho z výkladu nepotřebuje. */
const VYJIMKY = {
  '9/5-2': ['obsah'],   // „kolik soli roztok obsahuje“, ne obsah obrazce
};

const vyklad = (l, jen) => Z(JSON.stringify(jen
  ? [l.formulas, (l.examples || []).map(e => [e.q, e.s])]
  : [l.intro, l.sections, l.formulas, l.examples, l.mistakes]));
const kmen = w => w.length > 6 ? w.slice(0, -3) : w.length > 4 ? w.slice(0, -2) : w.slice(0, Math.max(3, w.length - 1));
const mluvi = (uvod, jmeno) => { const T = Z(uvod); return Z(jmeno).split(/[^a-z0-9]+/).filter(w => w.length > 2).some(w => T.includes(kmen(w))); };

/* co mise zkouší: podíl úloh, ve kterých se pojem objeví v zadání nebo nápovědě */
function pojmyMise(polozky) {
  let n = 0; const c = {};
  for (const it of polozky) for (let i = 0; i < LOSU; i++) {
    let a; try { a = it.gen() || []; } catch (e) { continue; }
    for (const t of a) { n++; const s = Z(t.text + ' ' + (t.hints || []).join(' ')); for (const k in POJMY) if (POJMY[k].test(s)) c[k] = (c[k] || 0) + 1; }
  }
  return { n, c };
}
function vady(mis, l, klic) {
  const v = [], T = vyklad(l), H = vyklad(l, true);
  for (const k in mis.c) {
    const p = mis.c[k] / mis.n;
    if (p < PRAH || (VYJIMKY[klic] || []).includes(k)) continue;
    if (!POJMY[k].test(T)) v.push(`„${k}“ je v ${Math.round(p * 100)} % úloh a výklad o něm mlčí`);
    else if (POSTUPY.includes(k) && !POJMY[k].test(H)) v.push(`„${k}“ je v ${Math.round(p * 100)} % úloh, ale chybí k němu vzorec i příklad`);
  }
  return v;
}

// ── 0) kontrola vidí ──
const zkus = (text, l) => vady(pojmyMise([{ gen: () => [{ text, hints: [] }] }]), l, 'x').length;
ok(zkus('4 dělníci … (nepřímá úměrnost)', { sections: [{ h: 'Přímá a nepřímá úměrnost', p: ['Nepřímá: víc lidí, méně času.'] }] }) === 1, 'kontrola přehlédla pojem, který výklad jen zmiňuje');
ok(zkus('Jaký je obvod trojúhelníku?', { sections: [{ h: 'Těžnice', p: ['…'] }] }) === 1, 'kontrola přehlédla pojem, o kterém výklad mlčí');
ok(zkus('Jaký je obvod trojúhelníku?', { sections: [{ h: 'Obvod trojúhelníku', p: ['…'] }], formulas: ['Obvod: O = a + b + c'] }) === 0, 'kontrola hlásí dobrý výklad');
ok(!mluvi('Mlžný archivář ukazuje svitky.', 'TROLL ZLOMKŮ') && mluvi('Troll zlomků hlídá most.', 'TROLL ZLOMKŮ'), 'kontrola jména protivníka nefunguje');

// ── 1) všech 147 misí ──
let misi = 0, uloh = 0, posouzeno = 0;
for (const g of GRADES) {
  const w = {}; new Function('window', fs.readFileSync(path.join(__dirname, `../projects/rpg-learn-${g}.js`), 'utf8'))(w);
  const L = w['RPG_LEARN_' + g], podle = {};
  for (const it of loadGrade(g)) (podle[it.mid] = podle[it.mid] || []).push(it);
  for (const mid of Object.keys(podle)) {
    misi++;
    const boss = podle[mid][0].mname;
    ok(mluvi(L[mid].intro, boss), `${g}/${mid}: úvod teorie nemluví o protivníkovi „${boss}“: ${L[mid].intro}`);
    if (SOUHRN.test(g + '/' + mid)) continue;
    const m = pojmyMise(podle[mid]); uloh += m.n;
    posouzeno += Object.values(m.c).filter(x => x / m.n >= PRAH).length;
    const v = vady(m, L[mid], g + '/' + mid);
    ok(!v.length, `${g}/${mid}: ${v.join('; ')}`);
  }
}
console.log(`  misí ${misi}, úloh ${uloh}, posouzených dvojic mise × pojem ${posouzeno}`);
ok(misi === 147, `misí ${misi}, má být 147`);
ok(uloh >= LOSU * 1500 && posouzeno >= 125, `kontrola viděla málo: úloh ${uloh}, dvojic ${posouzeno} (naměřeno 2 060 na jedno losování a 141)`);
console.log(`\n  Teorie patří k misi: ${pass} ✅  /  ${fail} ❌`);
process.exitCode = fail ? 1 : 0;
