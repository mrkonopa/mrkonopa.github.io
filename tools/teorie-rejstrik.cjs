#!/usr/bin/env node
/* Generátor rejstříku teorie: projects/rpg-teorie-rejstrik.js
   Jediný zdroj pravdy o tom, jaká témata (mise) mají teorii, je dvojice
     • projects/rpg-mat-N.html  — AREAS: oblasti a mise (id, název, podtitul),
     • projects/rpg-learn-N.js  — samotná teorie (video, animace, interaktivní kresba).
   Rejstřík z nich VYRÁBÍ seznam pro stránku „Teorie“ (projects/teorie.html) a učitelskou konzoli, aby se
   seznam témat nikde nepsal ručně a nerozešel se s hrami (stejné poučení jako u seznamu stránek v testech).
   Soubor se neupravuje ručně:   node tools/teorie-rejstrik.cjs            přepíše rejstřík
                                 node tools/teorie-rejstrik.cjs --kontrola  jen ověří, že je aktuální (kód 1 = zastaralý)
   © Vojtěch Konopa */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const P = f => path.join(ROOT, 'projects', f);
const CIL = P('rpg-teorie-rejstrik.js');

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
if (require.main === module) {
  const novy = zapis(vyrob());
  if (process.argv.includes('--kontrola')) {
    const stary = fs.existsSync(CIL) ? fs.readFileSync(CIL, 'utf8') : '';
    if (stary !== novy) { console.error('rpg-teorie-rejstrik.js je ZASTARALÝ — spusť: node tools/teorie-rejstrik.cjs'); process.exit(1); }
    console.log('rpg-teorie-rejstrik.js je aktuální');
  } else {
    fs.writeFileSync(CIL, novy);
    const r = vyrob(); let n = 0; Object.values(r).forEach(x => x.oblasti.forEach(a => n += a.mise.length));
    console.log(`zapsáno ${path.relative(ROOT, CIL)}: ${Object.keys(r).length} ročníků, ${n} témat`);
  }
}
module.exports = { vyrob, zapis, SVET };
