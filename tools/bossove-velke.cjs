/* Zvětšený náhled bossů (`projects/rpg-bossove-<ročník>.js`) — povinná prohlídka před „hotovo“ (pravidlo z 21. 12. 2026:
   každou kresbu zvlášť na ≥ 400 px, hledat vady, opravené projít znovu).

   node tools/bossove-velke.cjs <kam.png> <ročník> [mise: vse | 4 | 4-1,4-2] [hd | lo | oba] [px na bod = 12] [barva pozadí = #157a6c]
   hd = HD kresba, oba snímky pohybu · lo = hrubá verze 18 × 24 (obrazovky 100 % a ?hd=0) · oba = HD a hrubá vedle sebe */
'use strict';
const path = require('path'), { chromium } = require('playwright');
const [kam, rocnik, co = 'vse', druh = 'hd', px = '12', pozadi = '#157a6c'] = process.argv.slice(2);
if (!kam || !rocnik) { console.error('Použití: node tools/bossove-velke.cjs <kam.png> <ročník> [vse | 4 | 4-1,4-2] [hd | lo | oba] [px]'); process.exit(2); }
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1560, height: 900 } });
  await p.setContent('<!doctype html><body style="margin:0;background:' + pozadi + ';color:#fff;font:15px sans-serif"><div id="o" style="display:flex;flex-wrap:wrap;gap:12px;padding:10px;width:1540px;box-sizing:border-box"></div>');
  for (const f of ['rpg-bossove.js', `rpg-bossove-${rocnik}.js`]) await p.addScriptTag({ path: path.join(__dirname, '..', 'projects', f) });
  const n = await p.evaluate(({ rocnik, co, druh, px }) => {
    const s = RPGBossove.svet(rocnik), spol = { K: '#0a0c12', W: '#e8ecf5', R: '#ff3355' };
    const klice = Object.keys(s.grids).filter(m => co === 'vse' || co.split(',').some(c => m === c || m[0] === c && c.length === 1));
    for (const m of klice) {
      const pal = Object.assign({}, spol, s.pals[m]);
      const kresby = druh === 'lo' ? s.grids[m].map(g => [g, px * 2]) : druh === 'oba' ? [[s.hd[m][0], px], [s.grids[m][0], px * 2]] : s.hd[m].map(g => [g, px]);
      kresby.forEach(([g, v], i) => {
        const c = document.createElement('canvas'); c.width = g[0].length * v; c.height = g.length * v;
        const x = c.getContext('2d');
        g.forEach((r, y) => [...r].forEach((z, k) => { if (z !== '.') { x.fillStyle = pal[z] || '#f0f'; x.fillRect(k * v, y * v, v, v); } }));
        const d = document.createElement('div'); d.textContent = m + ' / ' + i; d.append(document.createElement('br'), c); document.getElementById('o').append(d);
      });
    }
    return klice.length;
  }, { rocnik, co, druh, px: +px });
  await (await p.$('#o')).screenshot({ path: kam }); await b.close(); console.log(`${n} bossů → ${kam}`);
})();
