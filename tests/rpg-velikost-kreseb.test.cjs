// Kresby mají na iPadu (2 body displeje na 1 px) stejnou velikost jako na počítači (1 bod).
//
// Od 22. do 26. 12. 2026 byly rámečky avatara v obchodě na iPadu 204 px místo 114: modul bral šířku
// plátna z bitmapy (`clientWidth || width`), a ta je při HD kreslení dvojnásobná. Žádný test to neviděl,
// protože každý měří při jednom poměru. Tenhle prochází 7 her a hub při poměru 1 a 2 a porovnává velikost
// KAŽDÉHO plátna, obrázku a rámu na každé obrazovce. Náhoda je pevná, aby obě strany losovaly totéž.
// Dovolená odchylka: mřížka 32 × 32 se kreslí v celých bodech displeje, takže obrázek oblasti má 64 px při
// poměru 1 a 48 px při poměru 2 (0,75×, záměr) a malý znak ▶ 16 a 24 px (1,5×). Vada z obchodu byla 1,79×;
// hranice jsou 0,65× a 1,6×.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ❌ ' + m); } };

const OBCHOD = n => [0, 1, 2, 3, 4, 5, 6, 7].slice(0, n);
const HRA = g => [['úvod', ''],
  ['mapa', `document.getElementById('ni').value='Test';startGame();S.tutorialDone=true;RPGWallet.earn(9000);for(const i of ['border-gold','pet-cat','title-pocitar']){RPGWallet.buy(i);RPGWallet.activate(i);}go('map');renderMap();`],
  ['oblast', 'openArea(AREAS[1].id)'],
  ['boj', `launchBattle(AREAS[2].id,AREAS[2].missions[1].id);clearInterval(BT.timer)`],
  ['trénink', `go('train');startTrain(AREAS[3].missions[1].id)`],
  ['teorie', `startLearn(AREAS[0].missions[0].id)`],
  ['profil', `S.ach={};ACH.slice(0,6).forEach(a=>S.ach[a.id]='2026-11-01');AREAS.slice(0,3).forEach(a=>a.missions.forEach(m=>S.done[m.id]=[1,1,1,1,1,1]));go('profile');renderProfile()`],
  ...OBCHOD(8).map(i => ['obchod ' + (i + 1), `go('shop');[...document.querySelectorAll('#s-shop .shop-tab')][${i}].click()`]),
  ...(g > 5 ? [['věž', `go('tower');twStart();twStopTimer()`]] : [])];
const HUB = [['hub', ''], ...OBCHOD(8).map(i => ['obchod ' + (i + 1), `${i ? '' : "RPGWallet.earn(9000);RPGWallet.buy('border-gold');RPGWallet.activate('border-gold');toggleShop();"}[...document.querySelectorAll('#shop button')][${i}].click()`])];

const MER = () => {
  const o = {}, koren = document.querySelector('.screen.active') || document.body;
  const cesta = e => { let c = ''; for (let x = e; x && x !== document.body; x = x.parentElement) c = '/' + x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + ':' + [...x.parentElement.children].indexOf(x) + c; return c; };
  for (const e of koren.querySelectorAll('canvas,svg,img,video,[class*="frame"],[class*="kos-"],px-em')) {
    if (!e.getClientRects().length || (e.tagName !== 'svg' && e.closest('svg'))) continue;
    const r = e.getBoundingClientRect(); if (r.width < 1) continue;
    o[cesta(e)] = [r.width, r.height, (e.getAttribute('class') || '')];
  }
  return o;
};

(async () => {
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, p) => {
    const fp = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])));
    if (!fp.startsWith(ROOT + path.sep) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { p.writeHead(404); return p.end(); }
    p.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' }); fs.createReadStream(fp).pipe(p);
  });
  await new Promise(r => srv.listen(0, r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch();
  const beh = async (g, pomer) => {
    const ctx = await br.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: pomer, reducedMotion: 'reduce', hasTouch: true });
    await ctx.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
    const page = await ctx.newPage(), o = [];
    await page.addInitScript(() => { let x = 12345; Math.random = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648; window.__TW_TESTNOW = '2026-05-15T10:00:00'; });
    await page.goto(base + (g ? `/projects/rpg-mat-${g}.html` : '/projects/rpg-matematika.html'), { waitUntil: 'load' });
    await page.waitForFunction(h => typeof RPGWallet !== 'undefined' && document.querySelectorAll('canvas').length > 0 && (!h || typeof window.startGame === 'function'), g, { timeout: 15000 });
    for (const [jm, k] of g ? HRA(g) : HUB) {
      try { if (k) await page.evaluate(k); } catch (e) { o.push([jm, null, e.message.slice(0, 120)]); continue; }
      await page.waitForTimeout(180);
      o.push([jm, await page.evaluate(MER)]);
    }
    await ctx.close(); return o;
  };
  let obrazovek = 0, kreseb = 0; const vady = [];
  const fronta = [0, 3, 4, 5, 6, 7, 8, 9];
  const pracuj = async () => {
    for (let g; (g = fronta.shift()) !== undefined;) {
      const [a, b] = await Promise.all([beh(g, 1), beh(g, 2)]), jmeno = g ? `${g}. ročník` : 'hub';
      a.forEach(([jm, x, ch], i) => {
        const y = b[i][1];
        ok(x && y, `${jmeno}, ${jm}: krok spadl — ${ch || b[i][2]}`); if (!x || !y) return;
        obrazovek++; let spolecnych = 0;
        for (const c in x) if (y[c]) {
          kreseb++; spolecnych++;
          const [w1, h1, t] = x[c], [w2, h2] = y[c];
          const jinak = (p, q) => Math.abs(p - q) > 3 && (q / p < 0.65 || q / p > 1.6);
          if (jinak(w1, w2) || jinak(h1, h2)) vady.push(`${jmeno}, ${jm}: ${c.split('/').slice(-2).join('/')} [${t}] ${w1.toFixed(0)}×${h1.toFixed(0)} px při poměru 1, ${w2.toFixed(0)}×${h2.toFixed(0)} px při poměru 2`);
        }
        ok(spolecnych >= Object.keys(x).length * 0.9, `${jmeno}, ${jm}: při poměru 2 chybí kresby (${spolecnych} z ${Object.keys(x).length})`);
      });
    }
  };
  await Promise.all([pracuj(), pracuj()]);
  await br.close(); srv.close();
  for (const v of vady.slice(0, 12)) console.log('  ❌ ' + v);
  ok(vady.length === 0, `kreseb, které mění velikost podle displeje: ${vady.length}`);
  console.log(`  obrazovek ${obrazovek}, porovnaných kreseb ${kreseb}`);
  ok(obrazovek === 7 * 15 + 4 + 9, `obrazovek ${obrazovek}, má být ${7 * 15 + 4 + 9}`);
  ok(kreseb >= 3300, `porovnaných kreseb jen ${kreseb}`);
  console.log(`\n  Velikost kreseb: ${pass} ✅  /  ${fail} ❌`);
  process.exit(fail ? 1 : 0);
})();
