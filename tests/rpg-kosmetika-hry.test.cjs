/* ═══════════════════════════════════════════════════════════════════════
   Pixelové rámy ve hrách: profil, obchod a hub (7 her + hub).

   Čistá část (`rpg-kosmetika`) ověří kresbu; tady se ověří, že se rám SKUTEČNĚ ukáže tam, kde ho dítě hledá:
     1. profil: avatar je v obalu `.kos-av` s plátnem `.kos-frame`, které má nepřehledné pixely; starý stín
        (`av-*`) na avataru není; hrdina stojí na podiu (plátno `#pr-avatar` kreslí modul v měřítku PODIUM_S = 4×, uvnitř
        okraj PODIUM_PAD = 5 logických px, větší než nejsilnější záře rámu) a rám obepíná PŘESNĚ to plátno (šířka rámu = šířka plátna / 4 + 2b)
     2. pohyb: dva vzorky plátna po 480 ms se liší; s třídou `reduced-motion` jsou shodné s krokem 0
     3. výměna a vypnutí: jiný rám změní rozměr plátna, vypnutí (`RPGWallet.deactivate`) plátno vyčistí
     4. obchod: v kategorii rámů je nahoře pruh „náhled na tvém hrdinovi“, každá karta rámu má živý náhled,
        „VYZKOUŠET“ přepíše název v pruhu, „ZPĚT“ ho vrátí; v jiné kategorii pruh zmizí
     5. hub: avatar globálního profilu má rám a sdílený obchod má stejné karty
   Sabotáže: stránka bez modulu; stránka bez napojení obchodu.
   Spusť: node tests/rpg-kosmetika-hry.test.cjs
   ═══════════════════════════════════════════════════════════════════════ */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');

let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else { fail++; console.log('  ❌ ' + m + (d ? ' — ' + d : '')); } };

const VLASTNI = ['border-silver', 'border-cyan', 'border-gold', 'border-holo', 'border-wreath', 'border-anchor'];

function server(prepis) {
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json' };
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    const fp = path.normalize(path.join(ROOT, u));
    if (!fp.startsWith(ROOT) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end(); }
    let telo = fs.readFileSync(fp), pr = null;
    for (const [k, f] of Object.entries(prepis || {})) if (k === path.basename(fp)) pr = f;
    if (pr) telo = Buffer.from(pr(telo.toString('utf8')));
    r.writeHead(200, { 'content-type': mime[path.extname(fp)] || 'application/octet-stream' });
    r.end(telo);
  });
  return new Promise(res => srv.listen(0, '127.0.0.1', () => res(srv)));
}

/* nepřehledné pixely plátna rámu + otisk (běží ve stránce) */
const STAV = `(sel) => {
  const cv = document.querySelector(sel); if (!cv) return null;
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0, h = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 0) n++; h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7 + d[i + 3]) >>> 0; }
  return { n, h, w: cv.width, hh: cv.height };
}`;

/* rám kolem hrdiny v PROFILU (holé `.kos-av` v 3.–8. ročníku trefí první, skrytý obal na mapě) */
const PROFIL_RAM = '.kos-av:has(#pr-avatar) canvas.kos-frame';
const RK_PAD = 2; // RPGKosmetika.PAD (avatary mimo podium, náhledy v obchodě) — hlídá se i přímo níž
const RK_PODIUM_S = 4, RK_PODIUM_PAD = 5; // RPGKosmetika.PODIUM_S / PODIUM_PAD od 11. 12. 2026 (dřív 5 a 2: okraj 10 px byl menší než záře rámu, Vojtova výtka)
const stav = (page, sel) => page.evaluate('(' + STAV + ')(' + JSON.stringify(sel) + ')');

/* Nejmenší odstup (px) mezi hrdinou a vnitřním okrajem rámu: rám nesmí na postavu dosedat ani ji zakrývat (Vojtova výtka 29. 10. 2026). */
const odstup = (page, hostSel, heroSel, id) => page.evaluate(([hs, hero, i]) => {
  const host = document.querySelector(hs); if (!host) return null;
  const a = host.querySelector(hero), f = host.querySelector('canvas.kos-frame'); if (!a || !f) return null;
  const def = RPGKosmetika.FRAMES[i]; if (!def) return null;
  const A = a.getBoundingClientRect(), F = f.getBoundingClientRect(), k = F.width / f.width, b = def.b * k;
  return Math.min(A.left - (F.left + b), A.top - (F.top + b), (F.right - b) - A.right, (F.bottom - b) - A.bottom);
}, [hostSel, heroSel, id]);

/* Kde na plátně podia SKUTEČNĚ stojí hrdina: sprite se vykreslí zvlášť na průhledné plátno a jeho neprůhledné pixely se hledají na plátně profilu
   (hrdina se kreslí poslední, takže se musí shodovat přesně). Nezávisí na tom, co modul tvrdí o své poloze.
   Vrací odstupy MŘÍŽKY hrdiny (20 × 29 čtverců, bez prázdných spodních řádků) od okrajů plátna v px; null = nenalezen / nejednoznačný. */
const POLOHA = `(g) => {
  const cv = document.getElementById('pr-avatar'), sp = window['RPGSprites' + g];
  if (!cv || !sp || typeof sp.drawHeroOn !== 'function') return null;
  const S = window.RPGKosmetika.PODIUM_S, GW = 20 * S, GH = 29 * S, W = cv.width, H = cv.height;
  const m = document.createElement('canvas'); m.width = GW; m.height = GH;
  const mx = m.getContext('2d'); mx.imageSmoothingEnabled = false; sp.drawHeroOn(mx, 0, 0, S, 0, false);
  const md = mx.getImageData(0, 0, GW, GH).data;
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; const op = [];
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = (y * GW + x) * 4; if (md[i + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (md[i + 3] === 255) op.push(i); } }
  if (!op.length) return null;
  const vz = op;
  const cd = cv.getContext('2d').getImageData(0, 0, W, H).data, shody = [];
  for (let gx = -x0; gx <= W - x0; gx++) for (let gy = -y0; gy <= H - y0; gy++) {
    let dobre = true;
    for (const i of vz) {
      const px = (i / 4) % GW + gx, py = Math.floor(i / 4 / GW) + gy;
      if (px < 0 || py < 0 || px >= W || py >= H) { dobre = false; break; }
      const j = (py * W + px) * 4;
      if (cd[j] !== md[i] || cd[j + 1] !== md[i + 1] || cd[j + 2] !== md[i + 2] || cd[j + 3] !== 255) { dobre = false; break; }
    }
    if (dobre) shody.push([gx, gy]);
  }
  if (shody.length !== 1) return { nalezeno: shody.length };
  const gx = shody[0][0], gy = shody[0][1];
  return { levy: gx, pravy: W - (gx + GW), horni: gy, dolni: H - (gy + y1 + 1), W: W, H: H };
}`;

async function proverStranku(br, base, g) {
  const nalezy = []; let kontrol = 0;
  const ctx = await br.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  await ctx.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  await ctx.addInitScript(([ids]) => {
    try { localStorage.setItem('RPG_HUB_WALLET', JSON.stringify({ v: 1, credits: 900, cosmetics: { owned: ['theme-default', 'victory-default'].concat(ids), active: { border: 'border-cyan', badge: null, theme: 'theme-default', victory: 'victory-default' } }, settings: {}, migrated: {}, absorbed: {}, life: {} })); } catch (e) {}
  }, [VLASTNI]);
  const page = await ctx.newPage();
  const chyby = []; page.on('pageerror', e => chyby.push(e.message));
  const c = (cond, text) => { kontrol++; if (!cond) nalezy.push(text); };
  if (g === 'hub') {
    await page.goto(base + '/projects/rpg-matematika.html', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof window.renderGlobalProfile === 'function', null, { timeout: 15000 });
    await page.waitForTimeout(500);
    const s = await stav(page, '#gp-av canvas.kos-frame');
    c(s && s.n > 100, 'hub: avatar nemá rám (' + JSON.stringify(s) + ')');
    c(await page.evaluate(() => !document.getElementById('gp-av').className.split(/\s+/).some(x => x.startsWith('av-'))), 'hub: na avataru zůstal starý stín av-*');
    const oh = await odstup(page, '#gp-av', '#gp-av-cv', 'border-cyan');
    c(oh !== null && oh >= 3, 'hub: hrdina je od vnitřního okraje rámu ' + oh + ' px (čekáno ≥ 3)');
    await page.evaluate(() => { toggleShop(); setShopCat('border', document.querySelector('.shop-tab')); });
    await page.waitForTimeout(400);
    const info = await page.evaluate(() => ({
      pruh: !!document.getElementById('kos-try') && !document.getElementById('kos-try').hidden,
      karty: document.querySelectorAll('#shop-grid .sc').length,
      nahledy: document.querySelectorAll('#shop-grid .sc canvas.kos-frame').length
    }));
    c(info.pruh, 'hub: v kategorii rámů chybí pruh náhledu');
    c(info.karty >= 6 && info.nahledy === info.karty, 'hub: ' + info.nahledy + ' náhledů pro ' + info.karty + ' karet rámů');
  } else {
    await page.goto(base + '/projects/rpg-mat-' + g + '.html', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof window.startGame === 'function', null, { timeout: 15000 });
    await page.evaluate(() => { const ni = document.getElementById('ni'); if (ni) ni.value = 'T'; startGame(); S.tutorialDone = true; applyCosmetics(); go('profile'); renderProfile(); });
    await page.waitForTimeout(500);
    const obal = await page.evaluate(() => { const a = document.getElementById('pr-avatar'); return { obal: !!(a && a.parentNode && a.parentNode.classList.contains('kos-av')), trida: a ? a.className : null }; });
    c(obal.obal, g + '. ročník: avatar není v obalu .kos-av');
    c(!obal.trida || !/(^|\s)av-/.test(obal.trida), g + '. ročník: na avataru zůstal starý stín (' + obal.trida + ')');
    const s1 = await stav(page, PROFIL_RAM);
    c(s1 && s1.n > 100, g + '. ročník: plátno rámu je prázdné (' + JSON.stringify(s1) + ')');
    const pv = await page.evaluate(() => { const a = document.getElementById('pr-avatar'); return a ? { w: a.width, h: a.height, podium: a.dataset.podium || null } : null; });
    c(pv && pv.podium === '1' && pv.w === (20 + 2 * RK_PODIUM_PAD) * RK_PODIUM_S, g + '. ročník: hrdina nestojí na podiu (' + JSON.stringify(pv) + ', čekáno plátno ' + (20 + 2 * RK_PODIUM_PAD) * RK_PODIUM_S + ' px široké)');
    c(s1 && pv && s1.w === pv.w / RK_PODIUM_S + 2 * 5 && s1.hh === pv.h / RK_PODIUM_S + 2 * 5, g + '. ročník: rám Kyber (' + (s1 && s1.w) + '×' + (s1 && s1.hh) + ') neobepíná plátno hrdiny (' + (pv && pv.w / RK_PODIUM_S + 10) + '×' + (pv && pv.h / RK_PODIUM_S + 10) + ')');
    c(await page.evaluate(() => RPGKosmetika.PAD) === RK_PAD, g + '. ročník: RPGKosmetika.PAD se liší od ' + RK_PAD);
    c(await page.evaluate(() => RPGKosmetika.PODIUM_S + '/' + RPGKosmetika.PODIUM_PAD) === RK_PODIUM_S + '/' + RK_PODIUM_PAD, g + '. ročník: PODIUM_S/PODIUM_PAD se liší od ' + RK_PODIUM_S + '/' + RK_PODIUM_PAD);
    const zaraMax = await page.evaluate(() => Math.max(...RPGKosmetika.ids().map(i => (RPGKosmetika.FRAMES[i].glow || [0, 0, 5])[2])));
    const og = await odstup(page, '.kos-av:has(#pr-avatar)', '#pr-avatar', 'border-cyan');
    c(og !== null && Math.abs(og) < 0.6, g + '. ročník: plátno hrdiny nesedí na vnitřním okraji rámu (odstup ' + og + ' px, čekáno 0)');
    const pol = await page.evaluate('(' + POLOHA + ')(' + JSON.stringify(String(g)) + ')');
    const nejm = pol && pol.levy !== undefined ? Math.min(pol.levy, pol.pravy, pol.horni, pol.dolni) : null;
    c(nejm !== null && nejm >= zaraMax + 4, g + '. ročník: hrdina je od vnitřního okraje rámu ' + (nejm === null ? 'nenalezen (' + JSON.stringify(pol) + ')' : nejm + ' px (' + JSON.stringify(pol) + ')') + ' (čekáno ≥ ' + (zaraMax + 4) + ' = nejsilnější záře rámu ' + zaraMax + ' px + 4; rám nesmí dosedat na postavu ani ji zalévat září)');
    // pohyb: rám i aura za rámem
    const a1 = await stav(page, '#pr-avatar');
    await page.waitForTimeout(480);
    const s2 = await stav(page, PROFIL_RAM);
    const a2 = await stav(page, '#pr-avatar');
    c(s1 && s2 && s1.h !== s2.h, g + '. ročník: rám se za 480 ms nepohnul');
    c(a1 && a2 && a1.h !== a2.h, g + '. ročník: aura na podiu se za 480 ms nepohnula');
    // reduced-motion: krok 0, shodné vzorky
    await page.evaluate(() => { document.documentElement.classList.add('reduced-motion'); applyCosmetics(); });
    await page.waitForTimeout(200);
    const r1 = await stav(page, PROFIL_RAM), q1 = await stav(page, '#pr-avatar');
    await page.waitForTimeout(500);
    const r2 = await stav(page, PROFIL_RAM), q2 = await stav(page, '#pr-avatar');
    c(r1 && r2 && r1.h === r2.h, g + '. ročník: s reduced-motion se rám hýbe');
    c(q1 && q2 && q1.h === q2.h, g + '. ročník: s reduced-motion se hýbe aura na podiu');
    await page.evaluate(() => document.documentElement.classList.remove('reduced-motion'));
    // výměna a vypnutí
    await page.evaluate(() => { RPGWallet.activate('border-silver'); applyCosmetics(); });
    await page.waitForTimeout(150);
    const s3 = await stav(page, PROFIL_RAM);
    c(s3 && pv && s3.w === pv.w / RK_PODIUM_S + 2 * 4 && s3.n > 100, g + '. ročník: po výměně na stříbrný rám je plátno ' + (s3 && s3.w) + ' px široké (čekáno ' + (pv && pv.w / RK_PODIUM_S + 8) + ')');
    await page.evaluate(() => { RPGWallet.deactivate('border'); applyCosmetics(); });
    await page.waitForTimeout(150);
    const s4 = await stav(page, PROFIL_RAM);
    c(s4 && s4.n === 0, g + '. ročník: po vypnutí rámu zůstaly na plátně pixely (' + (s4 && s4.n) + ')');
    await page.evaluate(() => { RPGWallet.activate('border-gold'); applyCosmetics(); });
    // obchod
    await page.evaluate(() => { go('shop'); try { shopCat('border'); } catch (e) { setShopCat('border', document.querySelector('.shop-tab')); } });
    await page.waitForTimeout(500);
    const ob = await page.evaluate(() => {
      const st = document.getElementById('kos-try');
      const grid = document.getElementById('shop-grid') || document.getElementById('shop-content');
      const karty = Array.from(grid.children);
      return { pruh: !!st && !st.hidden, karty: karty.length, nahledy: karty.filter(k => k.querySelector('canvas.kos-frame')).length,
               tlacitka: karty.filter(k => k.querySelector('.kos-try-btn')).length };
    });
    const os = await odstup(page, '#kos-try .kos-av', 'canvas:not(.kos-frame)', 'border-gold');
    c(os !== null && os >= 5, g + '. ročník: v pruhu náhledu je hrdina od rámu ' + os + ' px (čekáno ≥ 5)');
    const ok1 = await page.evaluate(() => { const grid = document.getElementById('shop-grid') || document.getElementById('shop-content'); const av = grid.children[1].querySelector('.kos-av'); const a = av.querySelector('canvas:not(.kos-frame)'); const f = av.querySelector('canvas.kos-frame'); const A = a.getBoundingClientRect(), F = f.getBoundingClientRect(); return Math.min(A.left - F.left, A.top - F.top, F.right - A.right, F.bottom - A.bottom); });
    c(ok1 >= 17, g + '. ročník: na kartě v obchodě je hrdina od vnějšku rámu ' + ok1 + ' px (čekáno ≥ 17: vnitřní okraj 6 + nejtenčí rám 12)');
    c(ob.pruh, g + '. ročník: v kategorii rámů chybí pruh náhledu');
    c(ob.karty >= 6 && ob.nahledy === ob.karty && ob.tlacitka === ob.karty, g + '. ročník: ' + ob.nahledy + ' náhledů a ' + ob.tlacitka + ' tlačítek pro ' + ob.karty + ' karet');
    const nazev1 = await page.evaluate(() => document.getElementById('kos-try-name').textContent);
    await page.evaluate(() => { const grid = document.getElementById('shop-grid') || document.getElementById('shop-content'); grid.children[1].querySelector('.kos-try-btn').click(); });
    const nazev2 = await page.evaluate(() => document.getElementById('kos-try-name').textContent);
    const zpet = await page.evaluate(() => !document.getElementById('kos-try-off').hidden);
    c(nazev2 && nazev2 !== nazev1 && zpet, g + '. ročník: „Vyzkoušet“ nezměnilo pruh („' + nazev1 + '“ → „' + nazev2 + '“)');
    await page.evaluate(() => document.getElementById('kos-try-off').click());
    const nazev3 = await page.evaluate(() => document.getElementById('kos-try-name').textContent);
    c(nazev3 === nazev1, g + '. ročník: „Zpět“ nevrátilo původní rám („' + nazev3 + '“ ≠ „' + nazev1 + '“)');
    await page.evaluate(() => { try { shopCat('badge'); } catch (e) { setShopCat('badge', document.querySelectorAll('.shop-tab')[1]); } });
    await page.waitForTimeout(300);
    c(await page.evaluate(() => document.getElementById('kos-try').hidden), g + '. ročník: pruh náhledu zůstal i v jiné kategorii');
  }
  const skut = chyby.filter(e => !/ERR_|CERT_|net::|supabase|jsdelivr/i.test(e));
  c(skut.length === 0, g + ': JS chyby: ' + skut.join(' | '));
  await ctx.close();
  return { nalezy, kontrol };
}

(async () => {
  console.log('── Rámy avatara ve hrách (profil, obchod, hub) ──');
  const srv = await server(); const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  let kontrol = 0;
  for (const g of [3, 4, 5, 6, 7, 8, 9, 'hub']) {
    const r = await proverStranku(br, base, g); kontrol += r.kontrol;
    ok(r.nalezy.length === 0, (g === 'hub' ? 'hub' : g + '. ročník') + ': rám v profilu a obchodu (' + r.kontrol + ' kontrol)', r.nalezy.slice(0, 3).join(' | '));
  }
  ok(kontrol >= 100, 'celkem změřeno dost kontrol: ' + kontrol + ' (naměřeno viz výpis)');
  srv.close();

  console.log('── Sabotáže: test musí spadnout ──');
  const sab = async (nazev, g, soubor, f) => {
    const s = await server({ [soubor]: f }); const b = 'http://127.0.0.1:' + s.address().port;
    const orig = fs.readFileSync(path.join(ROOT, 'projects', soubor), 'utf8');
    if (f(orig) === orig) { ok(false, 'sabotáž „' + nazev + '“ se neaplikovala'); s.close(); return; }
    let r; try { r = await proverStranku(br, b, g); } catch (e) { r = { nalezy: ['výjimka: ' + e.message.split('\n')[0]] }; }
    ok(r.nalezy.length > 0, 'sabotáž „' + nazev + '“ je chycena (' + r.nalezy.length + ' nálezů)', '');
    s.close();
  };
  await sab('6. ročník bez modulu', 6, 'rpg-mat-6.html', t => t.replace(/<script defer src="\.\/rpg-kosmetika\.js\?v=[0-9a-z]+"><\/script>\n/, ''));
  await sab('7. ročník bez vnitřního okraje kolem hrdiny', 7, 'rpg-kosmetika.js', t => t.replace('const PAD = 2;', 'const PAD = 0;'));
  await sab('5. ročník bez podia (hrdina se kreslí jako dřív)', 5, 'rpg-mat-5.html', t => t.split('RPGKosmetika.podium&&RPGKosmetika.podium(').join('false&&RPGKosmetika.podium('));
  await sab('8. ročník s hrdinou přilepeným k rámu', 8, 'rpg-kosmetika.js', t => t.replace('const hx = PODIUM_PAD * S, hy = PODIUM_PAD * S, feet', 'const hx = 0, hy = 0, feet'));
  await sab('9. ročník s dřívějším okrajem podia (2 px: záře rámu zalévá hrdinu)', 9, 'rpg-kosmetika.js', t => t.replace('const PODIUM_S = 4, PODIUM_PAD = 5,', 'const PODIUM_S = 4, PODIUM_PAD = 2,'));
  await sab('4. ročník s dřívějším měřítkem podia 5×', 4, 'rpg-kosmetika.js', t => t.replace('const PODIUM_S = 4, PODIUM_PAD = 5,', 'const PODIUM_S = 5, PODIUM_PAD = 5,'));
  await sab('3. ročník bez napojení obchodu', 3, 'rpg-mat-3.html', t => t.replace('if(window.RPGKosmetika&&RPGKosmetika.shopRendered){', 'if(false){'));
  await sab('hub bez napojení avatara', 'hub', 'rpg-matematika.html', t => t.replace('if(window.RPGKosmetika&&RPGKosmetika.applyAvatar) RPGKosmetika.applyAvatar(', 'if(false) RPGKosmetika.applyAvatar('));
  await br.close();

  console.log('\n' + (fail ? '❌' : '✅') + ' Rámy ve hrách: ' + pass + ' ✅, ' + fail + ' ❌');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
