/* Skiny hrdiny ze sprite souboru ročníku — zdroj pravdy je ARÉNA (`HERO_SKINS` v `projects/rpg-sprites-N.js`).
   Sdílí `rpg-portrait-sync` (kopie v modulu portrétů se musí shodovat) a `hub-skin` (hub musí kreslit arénovými barvami).
   Čte zdrojový text, nespouští sprite modul. */
'use strict';
const fs = require('fs'), path = require('path');

function skinyZeSpritu(g) {
  const s = fs.readFileSync(path.join(__dirname, '..', 'projects', `rpg-sprites-${g}.js`), 'utf8');
  const i = s.indexOf('const HERO_SKINS'), j = s.indexOf('};', i);
  if (i < 0 || j < 0) return {};
  const out = {};
  for (const m of s.slice(i, j).matchAll(/'(skin-[a-z]+)':\s*\{([^}]*)\}/g)) {
    const o = {};
    for (const c of m[2].matchAll(/([A-Za-z0-9]):\s*'(#[0-9a-fA-F]{6})'/g)) o[c[1]] = c[2];
    out[m[1]] = o;
  }
  return out;
}

/* Skiny, které prodává obchod (`skinKey` v katalogu peněženky). */
function skinyZObchodu() {
  const w = fs.readFileSync(path.join(__dirname, '..', 'projects', 'rpg-wallet.js'), 'utf8');
  return [...w.matchAll(/skinKey:\s*'([^']+)'/g)].map(m => m[1]).sort();
}

module.exports = { skinyZeSpritu, skinyZObchodu };
