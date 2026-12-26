/* Zvětšený náhled pixelových emoji (`projects/rpg-emoji.js`) — povinná prohlídka před „hotovo“, smysl kresby žádný test nepozná.
   node tools/emoji-velke.cjs <kam.png> [vse | ⭐🔥…] [px = 128]     … každá ve velikosti px, 32 a 16 vedle systémového znaku                         */
'use strict';
const path = require('path'), { chromium } = require('playwright');
const [kam, co = 'vse', px = '128'] = process.argv.slice(2);
if (!kam) { console.error('Použití: node tools/emoji-velke.cjs <kam.png> [vse | znaky] [px]'); process.exit(2); }
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1320, height: 400 } });
  await p.setContent('<!doctype html><body style="margin:0;background:#1c2740;color:#fff;font:12px monospace;display:flex;flex-wrap:wrap">');
  await p.addScriptTag({ path: path.join(__dirname, '..', 'projects', 'rpg-emoji.js') });
  const n = await p.evaluate(({ co, px }) => { const l = RPGEmoji.znaky().filter(z => co === 'vse' || co.includes(z));
    for (const z of l) { const d = document.createElement('div'); d.style.cssText = 'padding:7px;display:flex;gap:5px;align-items:flex-end;border:1px solid #2c3a5a';
      const t = document.createElement('textarea'); t.value = z; t.style.cssText = 'width:30px;height:30px;font-size:20px;border:0;background:none;color:#fff;padding:0;resize:none;overflow:hidden'; d.append(t);   // vstup se nenahrazuje → systémový znak
      for (const v of [px, 32, 16]) { const o = document.createElement('div'), u = RPGEmoji.obraz(z); o.style.cssText = `width:${v}px;height:${v}px;` + (RPGEmoji.jednobarevna(z) ? `background:currentColor;-webkit-mask:${u} 0 0/100% 100%;mask:${u} 0 0/100% 100%` : `background:${u} 0 0/100% 100%`); d.append(o); } document.body.append(d); }
    return l.length; }, { co, px: +px });
  await p.screenshot({ path: kam, fullPage: true }); await b.close(); console.log(`${n} kreseb → ${kam}`);
})();
