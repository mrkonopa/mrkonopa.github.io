/* Zvětšený náhled obrázků oblastí (`projects/rpg-ikony.js`) a artefaktů (`projects/rpg-artefakty.js`, klíč s „a“ na začátku) a odznaků (`projects/rpg-odznaky.js`, „o:“ a klíče) — povinná prohlídka před „hotovo“.
   Vojta 21. 12. 2026: první sada prošla jen na zmenšeném přehledu a měla kladivo obráceně, čáry přes obrys a krátery jako smajlíky.
   Vady jsou vidět až na ≥ 400 px, a taky ve velikostech, ve kterých je vidí žák (64, 48, 32) a v zamčeném zešednutí.

   node tools/ikony-velke.cjs <kam.png> [klíče: vse | 6 | 6-2,7-1 | avse | a6 | a6-2,a7-1] [px = 480]
   node tools/ikony-velke.cjs <kam.png> o:vse | o:crit,boot-7,zamek-crit [px | male]
   node tools/ikony-velke.cjs <kam.png> 6 male        … skutečné velikosti 96/64/48/32 + zamčené                          */
'use strict';
const path = require('path'), { chromium } = require('playwright');
const [kam, co = 'vse', rez = '480'] = process.argv.slice(2);
if (!kam) { console.error('Použití: node tools/ikony-velke.cjs <kam.png> [vse | 6 | 6-2,7-1] [px | male]'); process.exit(2); }
const POZADI = { 3: '#16301f', 4: '#0f2a40', 5: '#2e1418', 6: '#1f1a4f', 7: '#2a1e0e', 8: '#1b1c3c', 9: '#0a2230' };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2000, height: 900 }, deviceScaleFactor: rez === 'male' ? 2 : 1 });   // 48 px má na 2× celé body, na 1× ne
  await p.setContent('<!doctype html><body style="margin:0;display:flex;flex-wrap:wrap;font:15px sans-serif;color:#fff">');
  await p.addScriptTag({ path: path.join(__dirname, '..', 'projects', 'rpg-ikony.js') });
  await p.addScriptTag({ path: path.join(__dirname, '..', 'projects', 'rpg-artefakty.js') });
  await p.addScriptTag({ path: path.join(__dirname, '..', 'projects', 'rpg-odznaky.js') });
  const n = await p.evaluate(({ co, rez, POZADI }) => {
    if (co.startsWith('o:')) { const chci = co.slice(2), kl = chci === 'vse' ? RPGOdznaky.klice().concat(['crit', 'lv5', 'star1', 'battle1'].map(i => 'zamek-' + i)) : chci.split(',');
      document.body.innerHTML = kl.map(k => { const [, z, id, g] = k.match(/^(zamek-)?(.+?)(?:-(\d))?$/), s = v => (z ? RPGOdznaky.zamek(id, 64) : RPGOdznaky.svg(id, g || 5, 64)).replace('width="64" height="64"', `width="${v}" height="${v}"`);
        return `<div style="background:#1b1c3c;padding:10px;box-sizing:border-box;text-align:center">${k}<br>${rez === 'male' ? `<div style="display:flex;gap:10px;align-items:center">${[64, 48, 32].map(s).join('')}</div>` : s(+rez)}</div>`; }).join('');
      return kl.length; }
    const art = co[0] === 'a', M = art ? RPGArtefakty : RPGIkony; co = co.replace(/(^|,)a/g, '$1');
    const klice = M.klice().filter(k => co === 'vse' || co.split(',').some(c => k === c || k[0] === c && c.length === 1));
    document.body.innerHTML = klice.map(k => { const [g, a] = k.split('-'), s = v => M.svg(g, a, 64).replace('width="64" height="64"', `width="${v}" height="${v}"`);   // svg() velikost omezuje na 512
      return `<div style="background:${POZADI[g]};padding:10px;box-sizing:border-box;text-align:center">${k}<br>${rez === 'male' ? `<div style="display:flex;gap:10px;align-items:center">${[96, 64, 48, 32].map(s).join('')}<span style="opacity:.75;filter:grayscale(.85) brightness(.75)">${s(64)}</span></div>` : s(+rez)}</div>`; }).join('');
    return klice.length; }, { co, rez, POZADI });
  const r = await p.evaluate(() => { const d = [...document.body.children].map(e => e.getBoundingClientRect()); return { x: 0, y: 0, width: Math.max(...d.map(e => e.right)), height: Math.max(...d.map(e => e.bottom)) }; });
  await p.screenshot({ path: kam, fullPage: true, clip: r }); await b.close(); console.log(`${n} obrázků → ${kam}`);
})();
