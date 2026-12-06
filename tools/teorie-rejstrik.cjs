#!/usr/bin/env node
/* Generátor rejstříku teorie: projects/rpg-teorie-rejstrik.js
   Jediný zdroj pravdy o tom, jaká témata (mise) mají teorii, je dvojice
     • projects/rpg-mat-N.html  — AREAS: oblasti a mise (id, název, podtitul),
     • projects/rpg-learn-N.js  — samotná teorie (video, animace, interaktivní kresba).
   Rejstřík z nich VYRÁBÍ seznam pro stránku „Teorie“ (projects/teorie.html) a učitelskou konzoli, aby se
   seznam témat nikde nepsal ručně a nerozešel se s hrami (stejné poučení jako u seznamu stránek v testech).
   Soubor se neupravuje ručně:   node tools/teorie-rejstrik.cjs            přepíše rejstřík i fulltextový index
                                 node tools/teorie-rejstrik.cjs --kontrola  jen ověří, že oba jsou aktuální (kód 1 = zastaralý)
   Druhý výstup, projects/rpg-teorie-index.js, je FULLTEXTOVÝ INDEX: čistý text každého tématu (nadpisy, vzorce, zadání
   příkladů, úvod, odstavce a kroky příkladů, časté chyby, názvy videa a animace) pro hledání v teorii
   (projects/rpg-teorie-hledani.js). Značky se odstraňují RUČNÍM skenerem se seznamem známých značek, ne regulárním výrazem:
   v matematice je „<“ obyčejné „menší než“ („345 < 412“) a výraz na značky by ho s následujícím „>“ sežral.
   © Vojtěch Konopa */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const P = f => path.join(ROOT, 'projects', f);
const CIL = P('rpg-teorie-rejstrik.js');
const CIL_INDEX = P('rpg-teorie-index.js');

// Svět každého ročníku (jméno z úvodní obrazovky hry); stupeň 1 = 3.–5., stupeň 2 = 6.–9. ročník
const SVET = { 3: 'Kouzelný les', 4: 'Pirátská plavba', 5: 'Dračí říše', 6: 'Vesmírná expedice', 7: 'Ztracený chrám', 8: 'Matematická akademie', 9: 'NULL_BYTE' };

function nactiAreas(g) {
  const html = fs.readFileSync(P(`rpg-mat-${g}.html`), 'utf8');
  const m = html.match(/const AREAS\s*=\s*(\[[\s\S]*?\n\s*\];)/);
  if (!m) throw new Error(`g${g}: AREAS v rpg-mat-${g}.html nenalezeno`);
  // úlohy jsou funkce, které se tu nevolají; kreslicí pomocníky stačí pojmenovat
  const stub = [...new Set((html + fs.readFileSync(P(`rpg-tasks-${g}.js`), 'utf8')).match(/\bsvg[A-Z]\w*/g) || [])];
  return new Function(...stub, 'return ' + m[1].replace(/;\s*$/, ''))(...stub.map(() => () => ''));
}
function nactiTeorii(g) {
  const win = {};
  new Function('window', fs.readFileSync(P(`rpg-learn-${g}.js`), 'utf8'))(win);
  const L = win['RPG_LEARN_' + g];
  if (!L || typeof L !== 'object') throw new Error(`g${g}: rpg-learn-${g}.js nenastavil RPG_LEARN_${g}`);
  return L;
}
function vyrob() {
  const r = {};
  for (const g of [3, 4, 5, 6, 7, 8, 9]) {
    const areas = nactiAreas(g), L = nactiTeorii(g);
    r[g] = {
      cislo: g, stupen: g <= 5 ? 1 : 2, svet: SVET[g], hra: `rpg-mat-${g}.html`,
      oblasti: areas.map(a => ({
        id: a.id, nazev: String(a.name).replace(/\n/g, ' '),
        mise: a.missions.map(mi => {
          const t = L[mi.id] || null;
          return { id: mi.id, nazev: mi.name, pod: mi.sub || '', teorie: !!t,
            video: !!(t && t.video && (t.video.id || t.video.url)), anim: !!(t && t.animace), inter: !!(t && t.interaktivni) };
        })
      }))
    };
  }
  return r;
}
function zapis(r) {
  const J = JSON.stringify, L = [];
  Object.keys(r).forEach(g => {
    const x = r[g];
    L.push(`    ${g}: { cislo: ${x.cislo}, stupen: ${x.stupen}, svet: ${J(x.svet)}, hra: ${J(x.hra)}, oblasti: [`);
    x.oblasti.forEach(a => {
      L.push(`      { id: ${a.id}, nazev: ${J(a.nazev)}, mise: [`);
      a.mise.forEach(m => L.push(`        ${J(m)},`));
      L.push('      ] },');
    });
    L.push('    ] },');
  });
  return '/* GENEROVÁNO nástrojem tools/teorie-rejstrik.cjs z AREAS (rpg-mat-N.html) a rpg-learn-N.js — neupravuj ručně.\n' +
    '   Seznam všech témat s teorií po ročnících; používá ho stránka teorie.html a učitelská konzole.\n' +
    '   Příznaky: teorie (téma má výklad), video (YouTube), anim (mp4 v repu), inter (interaktivní kresba). */\n' +
    '(function (root) {\n  const R = {\n' + L.join('\n') + '\n  };\n' +
    "  root.RPG_TEORIE_REJSTRIK = R;\n  if (typeof module !== 'undefined' && module.exports) module.exports = R;\n})(typeof window !== 'undefined' ? window : globalThis);\n";
}
/* ── Fulltextový index ─────────────────────────────────────────────────────────────────────────── */
// Značky, které se v textech teorie vyskytují (změřeno 6. 12. 2026: b, br, i, sub, sup, span, tabulky a vložené SVG kresby).
// Vložené (inline) značky se nahradí NIČÍM, aby se slovo uvnitř nerozlomilo („x<sub>1</sub>“ → „x1“), ostatní mezerou.
const ZNACKY_INLINE = new Set(['b', 'i', 'u', 'em', 'strong', 'sup', 'sub', 'span', 'small', 'code', 'a', 'tspan']);
const ZNACKY = new Set([...ZNACKY_INLINE, 'br', 'p', 'div', 'ul', 'ol', 'li', 'svg', 'g', 'path', 'line', 'rect', 'circle', 'ellipse', 'polygon', 'polyline',
  'text', 'defs', 'marker', 'title', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'pre', 'h1', 'h2', 'h3', 'h4', 'center', 'details', 'summary']);
const jePismenoCislo = c => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9');
/* Odstraní značky. „<“, za kterým nestojí známá značka (a její zbytek není jen nic, lomítko nebo atributy se „=“), zůstane:
   je to „menší než“ („a <b c> d“ je matematika, ne značka). Celý blok <svg>…</svg> pryč — popisky kresby jsou v hledání šum. */
function bezZnacek(s) {
  s = String(s);
  let out = '', i = 0;
  while (i < s.length) {
    if (s[i] === '<') {
      let j = i + 1; const zaviraci = s[j] === '/'; if (zaviraci) j++;
      let k = j; while (k < s.length && jePismenoCislo(s[k])) k++;
      const jmeno = s.slice(j, k).toLowerCase();
      let konec = -1;
      if (jmeno && ZNACKY.has(jmeno)) {
        const z = s.indexOf('>', k);
        if (z >= 0) {
          const zbytek = s.slice(k, z).trim();
          if (zbytek === '' || zbytek === '/' || (zbytek.indexOf('=') >= 0 && zbytek.indexOf('<') < 0)) konec = z;
        }
      }
      if (konec >= 0) {
        if (jmeno === 'svg' && !zaviraci) { const z = s.indexOf('</svg>', konec); i = z >= 0 ? z + 6 : konec + 1; out += ' '; continue; }
        i = konec + 1; out += ZNACKY_INLINE.has(jmeno) ? '' : ' '; continue;
      }
    }
    out += s[i]; i++;
  }
  return out;
}
const ENTITY = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'", nbsp: String.fromCharCode(0xa0), ensp: String.fromCharCode(0x2002), emsp: String.fromCharCode(0x2003),
  thinsp: String.fromCharCode(0x2009), frac12: '½', frac14: '¼', frac34: '¾', times: '×', minus: '−', deg: '°', middot: '·', hellip: '…', ndash: '–', mdash: '—' };
/* Jeden průchod (žádné řetězení náhrad), takže „&amp;lt;“ zůstane „&lt;“ a nikdy z něj nevznikne „<“. */
function rozdekoduj(s) {
  let out = '', i = 0;
  while (i < s.length) {
    if (s[i] === '&') {
      const z = s.indexOf(';', i + 1);
      if (z > i + 1 && z - i <= 9) {
        const jmeno = s.slice(i + 1, z); let nahrada = null;
        if (jmeno[0] === '#') {
          const x = jmeno[1] === 'x' || jmeno[1] === 'X', n = parseInt(jmeno.slice(x ? 2 : 1), x ? 16 : 10);
          if (n > 0 && n < 0x110000 && !(n >= 0xd800 && n <= 0xdfff)) nahrada = String.fromCodePoint(n);
        } else if (Object.prototype.hasOwnProperty.call(ENTITY, jmeno)) nahrada = ENTITY[jmeno];
        if (nahrada !== null) { out += nahrada; i = z + 1; continue; }
      }
    }
    out += s[i]; i++;
  }
  return out;
}
const cisti = s => rozdekoduj(bezZnacek(s)).replace(/\s+/g, ' ').trim().normalize('NFC');
/* pole řetězců → vyčištěná pole bez prázdných a bez opakování (první výskyt zůstane, pořadí se zachová) */
const poleCisti = a => [...new Set((Array.isArray(a) ? a : []).map(x => (typeof x === 'string' ? cisti(x) : '')).filter(Boolean))];

/* Index po tématech: klíč „ročník:mise“. Prázdná pole se vynechávají. Pole: h nadpisy, f vzorce, q zadání příkladů, i úvod,
   t odstavce výkladu a kroky příkladů, c časté chyby, v název videa, a název animace. */
function vyrobIndex() {
  const idx = {};
  for (const g of [3, 4, 5, 6, 7, 8, 9]) {
    const areas = nactiAreas(g), L = nactiTeorii(g);
    areas.forEach(a => a.missions.forEach(mi => {
      const t = L[mi.id]; if (!t) return;
      const sekce = Array.isArray(t.sections) ? t.sections : [], priklady = Array.isArray(t.examples) ? t.examples : [];
      // 2. stupeň má nadpis v h a odstavce v p[]; 1. stupeň nadpis v title a odstavce v p[] nebo v body (řetězec s HTML) — renderer zná obojí
      const h = poleCisti(sekce.map(s => s && (s.h || s.title)));
      const tx = [];
      sekce.forEach(s => { if (!s) return; poleCisti(s.p).forEach(x => tx.push(x)); if (typeof s.body === 'string') poleCisti([s.body]).forEach(x => tx.push(x)); });
      priklady.forEach(e => poleCisti(e && e.s).forEach(x => tx.push(x)));
      const f = poleCisti(t.formulas);
      const q = poleCisti(priklady.map(e => e && e.q));
      const c = poleCisti((Array.isArray(t.mistakes) ? t.mistakes : []).map(m => m && [m.wrong, m.right, m.why].filter(x => typeof x === 'string' && x).join(' → ')));
      const i = typeof t.intro === 'string' ? cisti(t.intro) : '';
      const z = {};
      if (h.length) z.h = h;
      if (f.length) z.f = f;
      if (q.length) z.q = q;
      if (i) z.i = i;
      const tt = [...new Set(tx)]; if (tt.length) z.t = tt;
      if (c.length) z.c = c;
      if (t.video && typeof t.video.title === 'string' && cisti(t.video.title)) z.v = cisti(t.video.title);
      if (t.animace && typeof t.animace.title === 'string' && cisti(t.animace.title)) z.a = cisti(t.animace.title);
      idx[g + ':' + mi.id] = z;
    }));
  }
  return idx;
}
function zapisIndex(idx) {
  const J = JSON.stringify;
  const radky = Object.keys(idx).map(k => `    ${J(k)}: ${J(idx[k])}`);
  return '/* GENEROVÁNO nástrojem tools/teorie-rejstrik.cjs z rpg-learn-N.js — neupravuj ručně.\n' +
    '   Fulltextový index teorie: čistý text každého tématu (bez značek) pro hledání (rpg-teorie-hledani.js).\n' +
    '   Klíč „ročník:mise“; pole: h nadpisy, f vzorce, q zadání příkladů, i úvod, t odstavce a kroky příkladů, c časté chyby,\n' +
    '   v název videa, a název animace. Načítá se až při hledání (stránka teorie.html, učitelská konzole). */\n' +
    '(function (root) {\n  const I = {\n' + radky.join(',\n') + '\n  };\n' +
    "  root.RPG_TEORIE_INDEX = I;\n  if (typeof module !== 'undefined' && module.exports) module.exports = I;\n})(typeof window !== 'undefined' ? window : globalThis);\n";
}

if (require.main === module) {
  const novy = zapis(vyrob()), novyIndex = zapisIndex(vyrobIndex());
  if (process.argv.includes('--kontrola')) {
    const cti = f => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
    let zle = false;
    if (cti(CIL) !== novy) { console.error('rpg-teorie-rejstrik.js je ZASTARALÝ — spusť: node tools/teorie-rejstrik.cjs'); zle = true; }
    if (cti(CIL_INDEX) !== novyIndex) { console.error('rpg-teorie-index.js je ZASTARALÝ — spusť: node tools/teorie-rejstrik.cjs'); zle = true; }
    if (zle) process.exit(1);
    console.log('rpg-teorie-rejstrik.js i rpg-teorie-index.js jsou aktuální');
  } else {
    fs.writeFileSync(CIL, novy);
    fs.writeFileSync(CIL_INDEX, novyIndex);
    const r = vyrob(); let n = 0; Object.values(r).forEach(x => x.oblasti.forEach(a => n += a.mise.length));
    console.log(`zapsáno ${path.relative(ROOT, CIL)}: ${Object.keys(r).length} ročníků, ${n} témat; ${path.relative(ROOT, CIL_INDEX)}: ${(Buffer.byteLength(novyIndex) / 1024).toFixed(0)} kB`);
  }
}
module.exports = { vyrob, zapis, SVET, vyrobIndex, zapisIndex, bezZnacek, rozdekoduj, cisti };
