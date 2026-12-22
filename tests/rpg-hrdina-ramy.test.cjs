/* rpg-hrdina-ramy.test.cjs — hrdina v rámu z obchodu na VŠECH místech, kde ho rám obepíná: mapa, profil, náhled v obchodě her (pruh i karta)
   a hub (okno profilu, hlavička, pruh i karty sdíleného obchodu).

   PROČ (Vojtova výtka 11. 12. 2026: „rámeček je tlustej a překrývá hrdinu“, tests/KONTROLY.md D55). Karta na mapě to napravila, ale stejná vada
   zůstala v náhledech obchodu (rám dosedal na boty a meč), v hubu byly rámy v obchodě PRÁZDNÉ (hub nenačítá sprite moduly her) a okno profilu
   zmenšovalo plátno 90 × 130 px na 44 px (0,49×). A při opravě se ukázalo, že dřívější měření (rpg-mapa-hrdina) mělo masku jen z 24řádkového
   výřezu, ke kterému `drawHeroOn` kotví sprite chodidly — silueta je ale 28 řádků vysoká a horní 4 řádky (hlava) vyčnívají NAD kotvu. Hlava
   byla 4 px od horního okraje podia v záři rámu a v obchodě se na plátně 18 × 24 čtverců uřízla.

   Měří se SKUTEČNĚ VYKRESLENÉ PIXELY nezávisle na modulu rámů (tests/hrdina-mer.cjs): silueta hrdiny se vykreslí z toho, co ho kreslí (sprite hry,
   v hubu mřížka portrétů), a hledá se na plátně přesnou shodou barev.
     1. zdroj: změřená silueta (výška, sloupce, o kolik řádků vyčnívá nad kotvu) sedí s tím, co hlásí modul (`heroView`) — ve všech 7 hrách i v hubu;
     2. hra, 7 her × 10 rámů × 4 místa (mapa 4×, profil 4×, pruh a karta v obchodě 3×; v 3. a 9. ročníku i telefon 2×): silueta se na plátně najde CELÁ,
        shora i zdola je od okraje přesně PODIUM_PAD × S px, zleva a zprava aspoň tolik, plátno se zobrazuje 1 : 1 (celé pixely) a rám (okraj,
        záře, jiskry) nezmění ANI JEDEN pixel hrdiny o víc než 5 úrovní;
     3. hub, 10 rámů × (okno profilu, pruh a karta v obchodě) × (1180 a 390 px): totéž, a obchod má hrdinu v každé kartě (dřív prázdné rámy);
     4. záře se zmenšuje s měřítkem rámu (3× → 0,75, 2× → 0,5 záře z katalogu), jinak by v menším rámu zalévala hrdinu;
     5. mini hrdina na mapě (poprsí 18 řádků) má celou hlavu: shoduje se pixel po pixelu s horními 18 řádky siluety; hlavička hubu je mřížka
        avataru v celém měřítku 2× (plátno 40 × 58 zobrazené 1 : 1, shoda s mřížkou pixel po pixelu).
   Test se ověřuje sám: sabotáže přepisem odpovědi serveru (soubory se nemění), každá se musí uplatnit (`prepsano > 0`) a shodit aspoň jednu kontrolu.
   Spusť: node tests/rpg-hrdina-ramy.test.cjs   (HRDINA_LADENI=1 vypíše, které kontroly sabotáže chytily; HRDINA_BEZ_SAB=1 přeskočí sabotáže;
   HRDINA_HRY=9,3 omezí hry) */
'use strict';
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const HM = require('./hrdina-mer.cjs');
const { nactiPisma } = require('./pisma.cjs');

const ROOT = path.join(__dirname, '..');
const HRY = (process.env.HRDINA_HRY || '3,4,5,6,7,8,9').split(',').map(Number);
const RAMY = [...fs.readFileSync(path.join(ROOT, 'projects', 'rpg-wallet.js'), 'utf8').matchAll(/id: '(border-[a-z0-9-]+)'/g)].map(m => m[1]);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const PAD = 5, S_PODIUM = 4, S_OBCHOD = 3, S_TELEFON = 2;     // RPGKosmetika.PODIUM_PAD / PODIUM_S, náhledy v obchodě, telefon (< 600 px); hlídá se níž i přímo
const TOL = 5;            // o kolik úrovní (ze 255) se smí pixel hrdiny změnit vlivem rámu; naměřeno nejvýš 2
const SKIN = 'skin-emerald';
const penezenka = () => ({ v: 1, credits: 5, cosmetics: { owned: ['theme-default', 'victory-default', SKIN].concat(RAMY), active: { theme: 'theme-default', victory: 'victory-default', skin: SKIN, border: RAMY[0] } }, settings: { reducedMotion: true }, migrated: {}, absorbed: {}, life: {} });

let ok = 0, bad = 0, ticho = false;
const t = (c, m) => { if (c) ok++; else { bad++; if (!ticho) console.log('  ❌ ' + m); else if (process.env.HRDINA_LADENI) console.log('     · (sabotáž) ' + m.slice(0, 170)); } };

/* prepis: { 'rpg-kosmetika.js': [hledej, nahrad] } — odpověď serveru se přepíše; `s.prepsano` počítá, kolikrát se přepis uplatnil */
function server(prepis) {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const fp = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])));
      if (!fp.startsWith(ROOT + path.sep) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end('nf'); }
      r.writeHead(200, { 'content-type': MIME[path.extname(fp)] || 'application/octet-stream' });
      let pr = null;                                                       // hledání porovnáním, ne čtením klíče podle jména ze síťové adresy
      if (prepis) for (const [k, v] of Object.entries(prepis)) if (k === path.basename(fp)) pr = v;
      if (pr) { const x = fs.readFileSync(fp, 'utf8'); if (x.includes(pr[0])) s.prepsano++; return r.end(x.replace(pr[0], () => pr[1])); }
      fs.createReadStream(fp).pipe(r);
    });
    s.prepsano = 0;
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

async function otevri(br, base, url, vp, init, chyby) {
  const ctx = await br.newContext({ viewport: vp, deviceScaleFactor: 1 });
  await ctx.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  await ctx.addInitScript(p => localStorage.setItem('RPG_HUB_WALLET', JSON.stringify(p)), penezenka());
  const pg = await ctx.newPage(); pg.setDefaultTimeout(10000);
  pg.on('pageerror', e => chyby.push(String(e.message).slice(0, 120)));
  await pg.goto(base + url, { waitUntil: 'load' });
  await init(pg);
  await nactiPisma(pg);
  await pg.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });   // klidný stav: žádné jiskry a náběhy v pohybu
  await pg.evaluate(() => document.documentElement.classList.add('reduced-motion'));
  await HM.nainstaluj(pg);
  return { ctx, pg };
}
const initHra = pg => pg.waitForFunction(() => typeof startGame === 'function', null, { timeout: 15000 })
  .then(() => pg.evaluate(() => { document.getElementById('ni').value = 'T'; startGame(); S.tutorialDone = true; S.xp = 640; go('map'); renderMap(); applyCosmetics(); renderMap(); }));
const initHub = pg => pg.waitForFunction(() => typeof renderGlobalProfile === 'function' && typeof RPGKosmetika !== 'undefined', null, { timeout: 15000 });

/* jedno místo: silueta nalezena celá, okraje, 1 : 1, rám nic nepřebarví */
async function misto(pg, sel, o, kde, ram, rows) {
  const r = await HM.prekryv(pg, sel, o, TOL);
  const pre = kde + ', ' + ram.replace('border-', '') + ': ';
  t(!r.chyba, pre + r.chyba);
  if (r.chyba) return;
  const S = o.S, [L, T, R, B] = r.okraje;
  t(r.w === (20 + 2 * PAD) * S && r.h === (rows + 2 * PAD) * S, pre + 'plátno ' + r.w + '×' + r.h + ' px, čekáno ' + (20 + 2 * PAD) * S + '×' + (rows + 2 * PAD) * S + ' (20 + 2 okraje, výška siluety ' + rows + ' + 2 okraje, měřítko ' + S + '×)');
  t(T === PAD * S && B === PAD * S, pre + 'okraj shora ' + T + ' a zdola ' + B + ' px, čekáno přesně ' + PAD * S + ' (hlava a chodidla stejně daleko od rámu; hlava nesmí ležet v záři)');
  t(L >= PAD * S && R >= PAD * S, pre + 'okraj zleva ' + L + ' a zprava ' + R + ' px, čekáno ≥ ' + PAD * S);
  t(r.css1k1, pre + 'plátno se zobrazuje v jiné velikosti než 1 : 1 — pixely by nebyly celé');
  t(r.ram, pre + 'plátno nemá rám (kontrola překryvu by byla prázdná)');
  t(r.pixelu >= 150 * S * S, pre + 'silueta má jen ' + r.pixelu + ' pixelů, tedy ' + Math.round(r.pixelu / (S * S)) + ' čtverců (kontrola by byla prázdná; naměřeno nejméně 242 čtverců u 3. ročníku)');
  t(r.zmenene === 0, pre + 'rám změnil ' + r.zmenene + ' pixelů hrdiny z ' + r.pixelu + ' (nejvíc o ' + r.nejvic + ' úrovní) — rám nebo jeho záře leží přes postavu');
}

/* ═══ 1. zdroj hrdiny: změřená silueta × to, co hlásí modul ═══ */
async function zdroj(br, base, g, chyby) {
  const { ctx, pg } = await otevri(br, base, '/projects/rpg-mat-' + g + '.html', { width: 1180, height: 820 }, initHra, chyby);
  const m = await HM.meritSiluetu(pg, 'hra', g, null);
  const v = await pg.evaluate(() => { const v = RPGKosmetika.heroView(RPGKosmetika.heroSprite()); return v && { up: v.up, rows: v.rows, x0: v.x0, x1: v.x1 }; });
  t(m && v && m.up === v.up && m.rows === v.rows && m.x0 === v.x0 && m.x1 === v.x1, g + '. ročník: silueta hrdiny podle modulu (' + JSON.stringify(v) + ') se liší od změřené (' + JSON.stringify(m) + ')');
  t(m && m.up > 0 && m.rows > 24, g + '. ročník: silueta (' + (m && m.rows) + ' řádků, ' + (m && m.up) + ' nad kotvou) nevyčnívá nad 24řádkový výřez — kontrola hlavy by byla prázdná');
  await ctx.close();
}

/* ═══ 2. hra: mapa, profil, pruh a karta v obchodě ═══ */
async function hra(br, base, g, chyby) {
  const m = {};
  let { ctx, pg } = await otevri(br, base, '/projects/rpg-mat-' + g + '.html', { width: 1400, height: 900 }, initHra, chyby);
  m.rows = (await HM.meritSiluetu(pg, 'hra', g, null)).rows;
  const o4 = { zdroj: 'hra', g, S: S_PODIUM }, o3 = { zdroj: 'hra', g, S: S_OBCHOD };
  for (const ram of RAMY) {
    await pg.evaluate(id => { RPGWallet.activate(id); applyCosmetics(); renderMap(); }, ram);
    await pg.waitForTimeout(80);
    await misto(pg, '#map-hrdina-cv', o4, g + '. ročník, karta na mapě', ram, m.rows);
  }
  await pg.evaluate(() => { go('profile'); renderProfile(); });
  for (const ram of RAMY) {
    await pg.evaluate(id => { RPGWallet.activate(id); applyCosmetics(); renderProfile(); }, ram);
    await pg.waitForTimeout(80);
    await misto(pg, '#pr-avatar', o4, g + '. ročník, profil', ram, m.rows);
  }
  const obchod = async (pg2, o, S, kde) => {
    await pg2.evaluate(() => { go('shop'); try { shopCat('border'); } catch (e) { setShopCat('border', document.querySelector('.shop-tab')); } });
    await pg2.waitForTimeout(250);
    const karet = await pg2.evaluate(() => (document.getElementById('shop-grid') || document.getElementById('shop-content')).children.length);
    t(karet >= 7, g + '. ročník, ' + kde + ': v obchodě je jen ' + karet + ' karet rámů (čekáno ≥ 7)');
    for (let i = 0; i < RAMY.length; i++) {
      const ram = RAMY[i];
      await pg2.evaluate(id => RPGKosmetika.tryOn(id), ram);
      await misto(pg2, '#kos-try canvas[data-podium]', o, g + '. ročník, ' + kde + ', pruh náhledu', ram, m.rows);
      if (i >= karet) continue;
      const ma = await pg2.evaluate(i2 => { const grid = document.getElementById('shop-grid') || document.getElementById('shop-content'); const cv = grid.children[i2] && grid.children[i2].querySelector('.kos-av canvas[data-podium]'); document.querySelectorAll('[data-hm]').forEach(e => e.removeAttribute('data-hm')); if (cv) cv.setAttribute('data-hm', 'karta'); return !!cv; }, i);
      t(ma, g + '. ročník, ' + kde + ', karta ' + ram.replace('border-', '') + ': na kartě není podium (hrdina v rámu)');
      if (ma) await misto(pg2, '[data-hm="karta"]', o, g + '. ročník, ' + kde + ', karta v obchodě', ram, m.rows);
    }
  };
  await obchod(pg, o3, S_OBCHOD, 'obchod 1400 px');
  await ctx.close();
  if (g === 3 || g === 9) {       // telefon: pruh je přilepený nahoře, proto 2×
    ({ ctx, pg } = await otevri(br, base, '/projects/rpg-mat-' + g + '.html', { width: 390, height: 844 }, initHra, chyby));
    await obchod(pg, { zdroj: 'hra', g, S: S_TELEFON }, S_TELEFON, 'obchod na telefonu');
    await ctx.close();
  }
}

/* ═══ 3. hub: okno profilu, hlavička, pruh a karty obchodu ═══ */
async function hub(br, base, chyby) {
  for (const [w, h, S] of [[1180, 820, S_OBCHOD], [390, 844, S_TELEFON]]) {
    const { ctx, pg } = await otevri(br, base, '/projects/rpg-matematika.html', { width: w, height: h }, initHub, chyby);
    const o = { zdroj: 'hub', g: 0, S, skin: SKIN };
    const mer = await HM.meritSiluetu(pg, 'hub', 0, SKIN), rows = mer.rows;
    const pre = 'hub ' + w + ' px';
    const vh0 = await pg.evaluate(() => { const v = RPGKosmetika.heroView(RPGKosmetika.heroSprite()); return v && { up: v.up, rows: v.rows, x0: v.x0, x1: v.x1 }; });
    t(vh0 && vh0.up === mer.up && vh0.rows === mer.rows && vh0.x0 === mer.x0 && vh0.x1 === mer.x1, pre + ': silueta hrdiny podle zdroje v hubu (' + JSON.stringify(vh0) + ') se liší od změřené (' + JSON.stringify(mer) + ')');
    for (const ram of RAMY) {
      await pg.evaluate(id => { RPGWallet.activate(id); }, ram);
      await pg.waitForTimeout(80);
      await misto(pg, '#gp-av-cv', o, pre + ', okno profilu', ram, rows);
    }
    // hlavička: mřížka avataru v celém měřítku 2×, plátno 40 × 58 zobrazené 1 : 1
    const hd = await pg.evaluate(() => { const c = document.getElementById('hd-avatar'), b = c.getBoundingClientRect(); return { w: c.width, h: c.height, cw: b.width, ch: b.height }; });
    t(hd.w === 40 && hd.h === 58 && Math.abs(hd.cw - 40) < 0.01 && Math.abs(hd.ch - 58) < 0.01, pre + ', hlavička: plátno ' + hd.w + '×' + hd.h + ' se zobrazuje ' + hd.cw + '×' + hd.ch + ' px (čekáno 40×58 v poměru 1 : 1, tedy 2× mřížka)');
    const vh = await HM.vyrez(pg, '#hd-avatar', { zdroj: 'hub', g: 0, S: 2, skin: SKIN });
    const vh2 = await HM.najdi(pg, '#hd-avatar', { zdroj: 'hub', g: 0, S: 2, skin: SKIN });   // HD: táž postava pixel po pixelu, jen vystředěná (zlatý avatar HD kresbu nemá)
    t(vh2.nalezeno === 1 && vh2.okraje[0] === vh2.okraje[2] && vh2.okraje.every(x => x >= 0) && vh.polopruhledne === 0, pre + ', hlavička v HD: postava ve skinu na plátně není právě jednou, není vystředěná nebo je rozmazaná (' + JSON.stringify(vh2) + ')');
    {   // vypnuté HD (`?hd=0`): hlavička je pixel po pixelu původní mřížka avataru ve skinu
      const z = await otevri(br, base, '/projects/rpg-matematika.html?hd=0', { width: w, height: h }, initHub, chyby); await HM.meritSiluetu(z.pg, 'hub', 0, SKIN);
      const v0 = await HM.vyrez(z.pg, '#hd-avatar', { zdroj: 'hub', g: 0, S: 2, skin: SKIN }); await z.ctx.close();
      t(!v0.chyba && v0.rozdil === 0 && v0.nakreslene > 800, pre + ', hlavička bez HD: plátno se liší od mřížky avataru ve skinu (' + (v0.chyba || v0.rozdil + ' pixelů z ' + v0.nakreslene) + ')');
    }
    // sdílený obchod: pruh a karta s hrdinou v každém rámu
    await pg.evaluate(() => { toggleShop(); setShopCat('border', document.querySelector('.shop-tab')); });
    await pg.waitForTimeout(250);
    const pocet = await pg.evaluate(() => ({ karet: document.querySelectorAll('#shop-grid .sc').length, podii: document.querySelectorAll('#shop-grid .sc canvas[data-podium]').length }));
    t(pocet.karet >= 6 && pocet.podii === pocet.karet, pre + ', obchod: ' + pocet.podii + ' karet s hrdinou z ' + pocet.karet + ' (dřív prázdné rámy)');
    for (let i = 0; i < RAMY.length; i++) {
      const ram = RAMY[i];
      await pg.evaluate(id => RPGKosmetika.tryOn(id), ram);
      await misto(pg, '#kos-try canvas[data-podium]', o, pre + ', obchod, pruh náhledu', ram, rows);
      if (i >= pocet.karet) continue;
      const ma = await pg.evaluate(i2 => { const cv = document.getElementById('shop-grid').children[i2] && document.getElementById('shop-grid').children[i2].querySelector('canvas[data-podium]'); document.querySelectorAll('[data-hm]').forEach(e => e.removeAttribute('data-hm')); if (cv) cv.setAttribute('data-hm', 'karta'); return !!cv; }, i);
      t(ma, pre + ', obchod, karta ' + ram.replace('border-', '') + ': chybí podium');
      if (ma) await misto(pg, '[data-hm="karta"]', o, pre + ', obchod, karta', ram, rows);
    }
    await ctx.close();
  }
}

/* ═══ 4. záře úměrná měřítku rámu ═══ */
async function zare(br, base, chyby) {
  const { ctx, pg } = await otevri(br, base, '/projects/rpg-mat-9.html', { width: 1400, height: 900 }, initHra, chyby);
  await pg.evaluate(() => { RPGWallet.activate('border-diamond'); applyCosmetics(); go('shop'); try { shopCat('border'); } catch (e) { setShopCat('border', document.querySelector('.shop-tab')); } });
  await pg.waitForTimeout(250);
  for (const [sel, S, kde] of [['#kos-try canvas[data-podium]', 3, 'pruh náhledu 3×']]) {
    await pg.evaluate(() => RPGKosmetika.tryOn('border-diamond'));
    const r = await pg.evaluate(sel2 => { const c = document.querySelector(sel2).parentNode.querySelector('canvas.kos-frame'); const px = [...c.style.filter.matchAll(/([\d.]+)px/g)].map(m => parseFloat(m[1])); return { filtr: c.style.filter, blur: px.length ? px[px.length - 1] : null, kat: RPGKosmetika.glowAt('border-diamond', 0).blur }; }, sel);
    t(r.blur !== null && Math.abs(r.blur - r.kat * S / 4) < 0.06, 'záře: ' + kde + ' má ' + r.blur + ' px, čekáno ' + (r.kat * S / 4).toFixed(2) + ' (katalog ' + r.kat.toFixed(2) + ' px × ' + S + '/4)');
  }
  await ctx.close();
  const h = await otevri(br, base, '/projects/rpg-matematika.html', { width: 390, height: 844 }, initHub, chyby);
  await h.pg.evaluate(() => RPGWallet.activate('border-diamond'));
  await h.pg.waitForTimeout(100);
  const r2 = await h.pg.evaluate(() => { const c = document.querySelector('#gp-av-cv').parentNode.querySelector('canvas.kos-frame'); const px = [...c.style.filter.matchAll(/([\d.]+)px/g)].map(m => parseFloat(m[1])); return { blur: px.length ? px[px.length - 1] : null, kat: RPGKosmetika.glowAt('border-diamond', 0).blur }; });
  t(r2.blur !== null && Math.abs(r2.blur - r2.kat * 2 / 4) < 0.06, 'záře: okno profilu v hubu na telefonu (2×) má ' + r2.blur + ' px, čekáno ' + (r2.kat * 0.5).toFixed(2));
  await h.ctx.close();
}

/* ═══ 5. mini hrdina na mapě: celá hlava ═══ */
async function mini(br, base, g, chyby) {
  const { ctx, pg } = await otevri(br, base, '/projects/rpg-mat-' + g + '.html', { width: 820, height: 1180 }, initHra, chyby);
  const s = await pg.evaluate(() => { const c = document.getElementById('map-mini'); if (!c) return null; const b = c.getBoundingClientRect(); return { w: c.width, h: c.height, viditelny: getComputedStyle(c).display !== 'none' && b.width > 0 }; });
  t(s && s.viditelny && s.w === 40 && s.h === 36, g + '. ročník: mini hrdina není vidět / nemá plátno 40×36 (' + JSON.stringify(s) + ')');
  if (s) {
    const v = await HM.vyrez(pg, '#map-mini', { zdroj: 'hra', g, S: 2 });
    t(!v.chyba && v.rozdil === 0 && v.nakreslene > 300, g + '. ročník: mini hrdina se liší od horních 18 řádků celé siluety (' + (v.chyba || v.rozdil + ' pixelů z ' + v.nakreslene + ' nakreslených') + ') — hlava je uříznutá nebo posunutá');
  }
  await ctx.close();
}

async function celek(br, base, casti) {
  const chyby = [];
  if (casti.includes('zdroj')) for (const g of HRY) await zdroj(br, base, g, chyby);
  if (casti.includes('hra')) for (const g of HRY) await hra(br, base, g, chyby);
  if (casti.includes('hub')) await hub(br, base, chyby);
  if (casti.includes('zare')) await zare(br, base, chyby);
  if (casti.includes('mini')) for (const g of HRY) await mini(br, base, g, chyby);
  t(chyby.length === 0, 'žádná JS chyba: ' + chyby.slice(0, 3).join(' | '));
}

(async () => {
  const srv = await server(), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  console.log('\n── Hrdina v rámu: mapa, profil, obchod, hub ──\n');
  const t0 = Date.now();
  await celek(br, base, ['zdroj', 'hra', 'hub', 'zare', 'mini']);
  srv.close();
  console.log('  (měření bez sabotáží: ' + Math.round((Date.now() - t0) / 1000) + ' s, ' + (ok + bad) + ' kontrol)');
  t(ok + bad >= 3000, 'změřeno dost kontrol: ' + (ok + bad) + ' (naměřeno 3 198; méně znamená, že se část míst neměřila)');

  /* Sabotáže: odpověď serveru se přepíše (soubory se nemění); každá musí shodit aspoň jednu kontrolu své části. [popis, části, hry, soubor, přepis] */
  const SAB = [
    ['hlava se kreslí bez posunu o řádky nad kotvou (jako před opravou)', ['hra'], [9], 'rpg-kosmetika.js', ['draw: (ctx, px, py, S) => sp.drawHeroOn(ctx, px, py + up * S, S, 0, false), drawAs:', 'draw: (ctx, px, py, S) => sp.drawHeroOn(ctx, px, py, S, 0, false), drawAs:']],
    ['okraj podia 2 místo 5 (záře sahá k hrdinovi)', ['hra'], [9], 'rpg-kosmetika.js', ['const PODIUM_S = 4, PODIUM_PAD = 5,', 'const PODIUM_S = 4, PODIUM_PAD = 2,']],
    ['záře se se měřítkem rámu nezmenšuje', ['zare'], [9], 'rpg-kosmetika.js', ['const k = Math.min(1, m.u / GLOW_U);', 'const k = 1;']],
    ['obchod her kreslí starý náhled (výřez 18 × 24 čtverců) místo podia', ['hra'], [3], 'rpg-kosmetika.js', ['const av = podium(cv, item.id, { S: shopS() }) ? cv.parentNode', 'const av = false ? cv.parentNode']],
    ['hub nemá zdroj hrdiny pro podium (rámy zůstanou prázdné)', ['hub'], [], 'rpg-matematika.html', ["RPGKosmetika.setHeroSource(RPGHeroPortrait.source('avatar',hubSkin));", 'void 0;']],
    ['hlavička hubu v neceločíselném měřítku (0,3×)', ['hub'], [], 'rpg-matematika.html', ['.head .hd-por canvas{width:40px;height:58px;', '.head .hd-por canvas{width:27px;height:39px;']],
    ['mini hrdina bez posunu o řádky nad kotvou (uříznutá hlava)', ['mini'], [9, 3], 'rpg-shared.js', ['sp.drawHeroOn(x,0,up*2,2,0,false);', 'sp.drawHeroOn(x,0,0,2,0,false);']],
    ['hlavička hubu se kreslí v automatickém měřítku (ne 2×)', ['hub'], [], 'rpg-matematika.html', ["{shadow:false,scale:2}", '{shadow:false}']]
  ];
  for (const [popis, casti, hry, soubor, prepis] of (process.env.HRDINA_BEZ_SAB ? [] : SAB)) {
    const s = await server({ [soubor]: prepis }), b = 'http://127.0.0.1:' + s.address().port;
    const ok0 = ok, bad0 = bad; let vyjimka = '';
    if (process.env.HRDINA_LADENI) console.log('  — sabotáž „' + popis + '“:');
    ticho = true;
    const hry0 = HRY.slice(); if (hry.length) HRY.splice(0, HRY.length, ...hry.filter(g => hry0.includes(g)));
    try { await celek(br, b, casti); } catch (e) { vyjimka = String(e.message).slice(0, 80); }
    HRY.splice(0, HRY.length, ...hry0);
    ticho = false;
    const zachyceno = bad - bad0 + (vyjimka ? 1 : 0);
    ok = ok0; bad = bad0;                                              // kontroly sabotovaného běhu nepatří do výsledku testu
    t(s.prepsano > 0, 'sabotáž „' + popis + '“ se aplikovala (přepis uplatněn ' + s.prepsano + '×)');
    t(zachyceno > 0, 'sabotáž „' + popis + '“ je chycena (' + zachyceno + ' nálezů)');
    s.close();
  }
  await br.close();
  console.log('\n' + (bad ? '❌' : '✅') + ' Hrdina v rámu: ' + ok + ' ✅ / ' + bad + ' ❌\n');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
