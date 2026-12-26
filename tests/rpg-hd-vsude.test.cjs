/* ════════════════════════════════════════════════════════════════════════
   HD MIMO ARÉNU (19. 12. 2026, Vojta: „rozšířit všude“) — `?hd=1` (pamatuje se v localStorage `RPG_HD`).
   Aréna kreslila HD od 16. 12. 2026 (tests/rpg-hd-arena.test.cjs), ale všude jinde zůstaly původní mřížky v CSS pixelech: úvod hry,
   mini hrdina a karta na mapě, podium v profilu a obchodě, Věž legend, avatar v žebříčku a čekárně, karty a profil v hubu, řádky
   v učitelské konzoli. Teď se tam s HD kreslí v BODECH DISPLEJE (bitmapa kx× větší, CSS rozměr stejný) a hrdina 3.–7. ročníku
   z ručně dokreslené 2× mřížky (hub a konzole z kopie v `rpg-hero-portraits.js`, shodu hlídá tests/rpg-portrait-sync.test.cjs).

   Co se hlídá (prohlížeč, HD zapnuté přes `?hd=1`, poměr pixelů 1,25 / 2 / 3)
     úvod   bitmapa = CSS × poměr; hrdina bez rozmazání (žádný poloprůhledný bod), nedotýká se okraje plátna, výška 0,85–1,03 cíle
            (bod původní mřížky × poměr) — větší by se u hlavy ořízl; „zrnko“ (největší jednobarevný čtverec kresby) = bod HD kresby,
            tedy HD kresba je opravdu vidět (od 20. 12. 2026 všech 7 ročníků)
     mini   bitmapa = 40 × 36 CSS × poměr, hlava u horního okraje (poprsí; menší bod ji nesmí posunout dolů), zrnko = bod HD kresby
     podium karta na mapě: bitmapa = CSS × poměr, zrnko hrdiny = bod HD kresby
     Věž    7. ročník při poměru 2: bitmapa = CSS × 2 a hrdina se kreslí přes `drawHeroPx`
     hub    karty ročníků při poměru 2: HD kresba v bodě 3 (všech 7 ročníků), zrnko to potvrzuje, hrdina se
            nedotkne boku ani vršku, karta je nejvýš o 5 px vyšší; při 1,25 původní mřížka ostře v bodě 3; hlavička a podium profilu
            v bodech displeje
     rámy   rám z obchodu obepíná hrdinu stejně ze všech stran, nezasahuje do sousedního ani z okna (obchod, mapa a profil 7 her a obchod
            hubu; poměr 2 na tabletu a 3 na telefonu) — od 22. do 26. 12. 2026 byl na iPadu skoro dvojnásobný a ležel přes sousední karty
     řádky  avatar v řádku (žebříček, čekárna, konzole) ze zdroje portrétů při poměru 2: bitmapa 64 × 64, zrnko 1 (HD kresba)
     výchozí bez `?hd` je HD ZAPNUTÉ (22. 12. 2026) ve hře, hubu i řádcích stejně jako s `?hd=1`; uložené vypnutí platí i bez parametru;
             když úložiště nejde číst, platí výchozí
     vypnuto s `?hd=0` se nic nemění proti původní kresbě: bitmapy = CSS rozměr, karty bez `data-hd`, řádek 32 × 32
   Sabotáže (v paměti serveru, soubory se nemění; každá se musí aplikovat a chytit): HD kresba se mimo arénu nepoužije, bod přeroste
   cíl, mini kotví u chodidel, úvod bez bodů displeje, řádek bez bodů displeje, podium bez bodů displeje, hub bez `drawPx`, portréty
   bez HD kreseb, výchozí HD jen ve hře / jen v hubu, uložené vypnutí ignorované, `?hd=0` v hubu bez účinku, Věž bez bodů displeje, karta kreslená před vložením do stránky, kresba na kartě nevystředěná,
   karta nesmí povyrůst.
   Spusť: node tests/rpg-hd-vsude.test.cjs   (MERENI=1 vypíše naměřené hodnoty)
   ════════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const CORE = '/projects/rpg-sprite-core.js', SHARED = '/projects/rpg-shared.js', KOS = '/projects/rpg-kosmetika.js',
      POR = '/projects/rpg-hero-portraits.js', HUB = '/projects/rpg-matematika.html', G7 = '/projects/rpg-mat-7.html';
const MERENI = !!process.env.MERENI;
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else { fail++; console.log('  ❌ ' + m + (d ? ' — ' + d : '')); } };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

/* stránka s avatary v řádku ze zdroje portrétů (jako konzole a hub): g3–g9 bez rámu */
const RADKY = `<!doctype html><meta charset="utf-8"><body style="background:#0a0d16;margin:8px">
<script src="/projects/rpg-kosmetika.js"></script><script src="/projects/rpg-hero-portraits.js"></script><div id="o"></div><script>
window.RADKY = ['g3','g4','g5','g6','g7','g8','g9'].map(k => { RPGKosmetika.setHeroSource(RPGHeroPortrait.source(k, () => null));
  const c = RPGKosmetika.rowAvatar({}); if (c) { c.dataset.k = k; document.getElementById('o').appendChild(c); } return k; });
</script>`;

function server(prepis) {
  const s = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/__radky.html') { r.writeHead(200, { 'content-type': MIME['.html'] }); return r.end(RADKY); }
    const p = path.normalize(path.join(ROOT, u));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
    let body = fs.readFileSync(p);
    // úprava se hledá POROVNÁNÍM při procházení, ne čtením klíčem z adresy (CodeQL „Unvalidated dynamic method call“, R-015)
    let pr = null;
    if (prepis) for (const [k, f] of Object.entries(prepis)) if (k === u) pr = f;
    if (pr) { const t = body.toString('utf8'), n = pr(t); if (n !== t) s.zmeneno = (s.zmeneno || 0) + 1; body = Buffer.from(n); }
    r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(body);
  });
  s.zmeneno = 0; return s;
}

/* Rozbor kresby na plátně (běží ve stránce). Pozadí řádku = bod ve sloupci 0 (průhledné plátno, jednobarevná dlaždice, svislý
   přechod podia); kresba = vše, co se od něj liší. `podil` = jaký horní díl kresby se počítá (hlava a trup; chodidla mají stín).
   alfa  = počet poloprůhledných bodů v tom pásu (rozmazání)
   zrnko = největší s ≤ 32, při kterém je každý čtverec s × s zarovnaný na levý a horní okraj kresby jednobarevný = bod kresby */
const ROZBOR = `(cv, podil) => {
  const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data, V = new Float64Array(w * h);
  const px = i => d[i] * 16777216 + d[i + 1] * 65536 + d[i + 2] * 256 + d[i + 3];
  // od pozadí řádku se kresba liší víc než o šum přechodu (Skia přechod podia rozptyluje o 1–2 úrovně)
  const jine = (i, j) => Math.abs(d[i] - d[j]) + Math.abs(d[i + 1] - d[j + 1]) + Math.abs(d[i + 2] - d[j + 2]) + Math.abs(d[i + 3] - d[j + 3]) > 8;
  let t = 1e9, b = -1, l = 1e9, r = -1;
  for (let y = 0; y < h; y++) { const j = y * w * 4; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, on = jine(i, j); V[y * w + x] = on ? px(i) : -1; if (on) { if (y < t) t = y; if (y > b) b = y; if (x < l) l = x; if (x > r) r = x; } } }
  if (r < 0) return { w, h, prazdne: true };
  const y1 = t + Math.max(1, Math.floor((b - t + 1) * podil));
  l = 1e9; for (let y = t; y < y1; y++) for (let x = 0; x < w; x++) if (V[y * w + x] !== -1 && x < l) l = x;   // levý okraj jen v pásu (stín u chodidel je jinde)
  let alfa = 0; for (let y = t; y < y1; y++) for (let x = 0; x < w; x++) { const a = d[(y * w + x) * 4 + 3]; if (a > 0 && a < 255) alfa++; }
  let zrnko = 1;
  for (let s = 32; s >= 2 && zrnko === 1; s--) {
    let jedno = true;
    for (let cy = t; cy < y1 && jedno; cy += s) for (let cx = l % s; cx < w && jedno; cx += s) {
      const v0 = V[cy * w + cx];
      for (let yy = cy; yy < Math.min(cy + s, y1) && jedno; yy++) for (let xx = cx; xx < Math.min(cx + s, w); xx++) if (V[yy * w + xx] !== v0) { jedno = false; break; }
    }
    if (jedno) zrnko = s;
  }
  return { w, h, t, b, l, r, alfa, zrnko, cw: cv.clientWidth, ch: cv.clientHeight };   // rozměr v rozvržení (bez transformace animace)
}`;
/* Očekávaný bod mimo arénu (pravidlo z `drawHeroPx`): q = největší bod původní mřížky, který cíl (scale × poměr) nepřeroste o víc
   než 3 %; HD kresba v ⌊q/2⌋, je-li nejvýš o 12 % menší. Vrací zrnko, které má kresba mít. */
const bodPx = (scale, k, maHD) => { const q = Math.max(1, Math.floor(scale * k * 1.03 + 1e-9)), p = Math.floor(q / 2); return maHD && p >= 1 && 2 * p >= q * 0.88 ? p : q; };
const HD_ROC = g => g >= 3 && g <= 9;               // ročníky s HD kresbou hrdiny (8. a 9. od 20. 12. 2026)

async function cekej(pg, fn, co) {
  try { await pg.waitForFunction(fn, null, { timeout: 10000 }); } catch (e) { throw new Error('nedočkal jsem se: ' + co + ' (' + pg.url() + ')'); }
}
async function kontext(b, dsf, w) {
  const ctx = await b.newContext({ viewport: { width: w || 1280, height: 800 }, deviceScaleFactor: dsf }), pg = await ctx.newPage();
  pg.chyby = []; pg.on('pageerror', e => pg.chyby.push(e.message));
  await pg.route(/supabase|googleapis|gstatic/, r => r.abort());
  return { ctx, pg };
}

/* Jedno měření; `jen` = které části pustit (sabotáž pouští jen tu, kterou má chytit). */
async function mer(b, base, jen) {
  const R = {}, chce = k => !jen || jen.includes(k);
  if (chce('hra')) {
    R.hra = [];
    for (const [g, d] of [[5, 1.25], [7, 2], [3, 3], [9, 2]]) {
      const { ctx, pg } = await kontext(b, d);
      await pg.goto(`${base}/projects/rpg-mat-${g}.html?hd=1`, { waitUntil: 'load' });
      await cekej(pg, () => document.querySelector('.intro-hrdina'), "document.querySelector('.intro-hrdina')");
      const z = { g, d };
      z.uvod = await pg.evaluate(`(${ROZBOR})(document.querySelector('.intro-hrdina'), 0.6)`);
      z.rows = await pg.evaluate(`RPGKosmetika.heroView(window.RPGSprites${g}).rows`);
      await pg.evaluate(`document.getElementById('ni').value='Test'; startGame(); S.tutorialDone=true; go('map');`);
      await cekej(pg, () => document.getElementById('map-mini') && document.getElementById('map-hrdina-cv'), "document.getElementById('map-mini') && document.getEle");
      z.mini = await pg.evaluate(`(${ROZBOR})(document.getElementById('map-mini'), 0.6)`);
      z.miniCss = await pg.evaluate(`[parseFloat(document.getElementById('map-mini').style.width) || 40, parseFloat(document.getElementById('map-mini').style.height) || 36]`);
      z.podium = await pg.evaluate(`(${ROZBOR})(document.getElementById('map-hrdina-cv'), 0.6)`);
      if (g === 7) {
        z.vez = await pg.evaluate(`(() => { let n = 0; const sp = window.RPGSprites7, f = sp.drawHeroPx; sp.drawHeroPx = function () { n++; return f.apply(this, arguments); };
          go('tower'); try { twStart(); } catch (e) {} try { twDrawCanvas(); } catch (e) {} sp.drawHeroPx = f;
          const cv = document.getElementById('tw-canvas'); return { w: cv.width, h: cv.height, cw: cv.clientWidth, ch: cv.clientHeight, volani: n }; })()`);
      }
      z.chyby = pg.chyby.slice(); R.hra.push(z); await ctx.close();
    }
  }
  if (chce('hub')) {
    R.hub = [];
    for (const d of [2, 1.25]) {
      const { ctx, pg } = await kontext(b, d);
      await pg.addInitScript(() => { try { for (let g = 3; g <= 9; g++) localStorage.setItem('RPG_MAT_' + g, JSON.stringify({ name: 'Test', xp: 120, level: 2, attrs: { calc: 2, geo: 1, anal: 1, craft: 1 }, done: {}, inv: [] })); } catch (e) {} });
      await pg.goto(`${base}${HUB}?hd=1`, { waitUntil: 'load' });
      await cekej(pg, () => document.querySelectorAll('.cpor canvas').length >= 3, 'karty ročníků v hubu');
      const z = { d, karty: [] };
      for (const st of [1, 2]) {
        await pg.evaluate(n => setStupen(n), st);
        z.karty.push(...await pg.evaluate(`[...document.querySelectorAll('.card')].filter(c => c.offsetParent && c.querySelector('.cpor canvas')).map(c => {
          const cv = c.querySelector('.cpor canvas'), a = c.querySelector('a.btn'), m = a && /rpg-mat-(\\d)/.exec(a.getAttribute('href') || '');
          return Object.assign({ g: m ? +m[1] : 0, hd: cv.getAttribute('data-hd') }, (${ROZBOR})(cv, 0.6)); })`));
      }
      z.hlavicka = await pg.evaluate(`Object.assign({ hd: document.getElementById('hd-avatar').getAttribute('data-hd') }, (${ROZBOR})(document.getElementById('hd-avatar'), 0.6))`);
      z.profil = await pg.evaluate(`(() => { const c = document.getElementById('gp-av-cv'); return { w: c.width, h: c.height, cw: c.clientWidth, ch: c.clientHeight }; })()`);
      z.chyby = pg.chyby.slice(); R.hub.push(z); await ctx.close();
    }
  }
  /* Rámy z obchodu proti hrdinovi, kterého obepínají: koupený a nasazený rám, pak obchod / mapa / profil (tablet i telefon). */
  if (chce('ramy')) {
    R.ramy = []; R.ramyChyby = [];
    for (const [d, w] of jen ? [[2, 820]] : [[2, 820], [3, 390]]) for (const g of jen ? [9] : [3, 4, 5, 6, 7, 8, 9, 0]) {
      const { ctx, pg } = await kontext(b, d, w);
      if (!g) await pg.addInitScript(() => { try { localStorage.setItem('RPG_MAT_5', JSON.stringify({ name: 'Test', xp: 120, level: 2, attrs: { calc: 2, geo: 1, anal: 1, craft: 1 }, done: {}, inv: [] })); } catch (e) {} });
      await pg.goto(base + (g ? `/projects/rpg-mat-${g}.html` : HUB) + '?hd=1', { waitUntil: 'load' });
      if (g) { await cekej(pg, () => document.querySelector('.intro-hrdina'), 'hrdina na úvodu'); await pg.evaluate(`document.getElementById('ni').value='Test'; startGame(); S.tutorialDone=true;`); }
      else await cekej(pg, () => document.querySelectorAll('.cpor canvas').length >= 3, 'karty ročníků v hubu');
      const id = await pg.evaluate(() => { const r = RPGWallet.items().filter(i => i.cat === 'border' && RPGKosmetika.has(i.id)).sort((x, y) => x.price - y.price)[0]; RPGWallet.earn(r.price); RPGWallet.buy(r.id); RPGWallet.activate(r.id); return RPGWallet.activeId('border'); });
      for (const ob of g ? ['shop', 'map', 'profile'] : ['shop']) {
        await pg.evaluate(o => { if (typeof go === 'function') go(o); else { toggleShop(); [...document.querySelectorAll('#shop button')].find(b => /Rám/.test(b.textContent)).click(); } }, ob);
        await pg.waitForTimeout(150);
        R.ramy.push({ d, w, g, ob, id, m: await pg.evaluate(() => [...document.querySelectorAll('.kos-frame')].filter(c => c.getClientRects().length && c.width).map(c => {
          const r = c.getBoundingClientRect(), h = c.parentElement.getBoundingClientRect(), z = v => Math.round(v * 10) / 10;
          return { l: z(h.left - r.left), p: z(r.right - h.right), n: z(h.top - r.top), s: z(r.bottom - h.bottom), x: z(r.left), y: z(r.top + scrollY), w: z(r.width), v: z(r.height), h: z(h.width) }; })) });
      }
      R.ramyChyby.push(...pg.chyby); await ctx.close();
    }
  }
  if (chce('radky')) {
    const { ctx, pg } = await kontext(b, 2, 600);
    await pg.goto(`${base}/__radky.html?hd=1`, { waitUntil: 'load' });
    R.radky = await pg.evaluate(`[...document.querySelectorAll('#o canvas')].map(c => Object.assign({ k: c.dataset.k }, (${ROZBOR})(c, 0.6)))`);
    R.radkyChyby = pg.chyby.slice(); await ctx.close();
  }
  /* Hra, hub a řádky s daným parametrem; `priprava` běží před skripty stránky (uložená volba, úložiště, které nejde číst). */
  const stranky = async (q, priprava) => {
    const z = {};
    { const { ctx, pg } = await kontext(b, 2); if (priprava) await pg.addInitScript(priprava);
      await pg.goto(`${base}/projects/rpg-mat-5.html${q}`, { waitUntil: 'load' });
      await cekej(pg, () => document.querySelector('.intro-hrdina'), "document.querySelector('.intro-hrdina')");
      z.uvod = await pg.evaluate(`(${ROZBOR})(document.querySelector('.intro-hrdina'), 0.6)`);
      await pg.evaluate(`document.getElementById('ni').value='Test'; startGame(); S.tutorialDone=true; go('map');`);
      await cekej(pg, () => document.getElementById('map-hrdina-cv'), "document.getElementById('map-hrdina-cv')");
      z.mini = await pg.evaluate(`[document.getElementById('map-mini').width, document.getElementById('map-mini').height]`);
      z.podium = await pg.evaluate(`(() => { const c = document.getElementById('map-hrdina-cv'); return { w: c.width, cw: c.clientWidth }; })()`);
      await ctx.close(); }
    { const { ctx, pg } = await kontext(b, 2); if (priprava) await pg.addInitScript(priprava);
      await pg.addInitScript(() => { try { localStorage.setItem('RPG_MAT_5', JSON.stringify({ name: 'Test', xp: 120, level: 2, attrs: { calc: 2, geo: 1, anal: 1, craft: 1 }, done: {}, inv: [] })); } catch (e) {} });
      await pg.goto(`${base}${HUB}${q}`, { waitUntil: 'load' });
      await cekej(pg, () => document.querySelectorAll('.cpor canvas').length >= 3, 'karty ročníků v hubu');
      z.karty = [];
      for (const st of [1, 2]) { await pg.evaluate(n => setStupen(n), st); z.karty.push(...await pg.evaluate(`[...document.querySelectorAll('.cpor canvas')].filter(c => c.offsetParent).map(c => [c.width, c.height, c.getAttribute('data-hd')])`)); }
      z.hlavicka = await pg.evaluate(`[document.getElementById('hd-avatar').width, document.getElementById('hd-avatar').height]`);
      z.profil = await pg.evaluate(`(() => { const c = document.getElementById('gp-av-cv'); return { w: c.width, cw: c.clientWidth }; })()`);
      await ctx.close(); }
    { const { ctx, pg } = await kontext(b, 2, 600); if (priprava) await pg.addInitScript(priprava);
      await pg.goto(`${base}/__radky.html${q}`, { waitUntil: 'load' });
      z.radky = await pg.evaluate(`[...document.querySelectorAll('#o canvas')].map(c => c.width)`);
      await ctx.close(); }
    return z;
  };
  if (chce('vyp')) R.vyp = await stranky('?hd=0');                                                         // vypnuté HD: vše jako dřív
  if (chce('vych')) {                                                                                       // výchozí (od 22. 12. 2026): zapnuto
    R.vych = await stranky(''); R.zap = await stranky('?hd=1');
    R.ulozeno = await stranky('', () => { try { localStorage.setItem('RPG_HD', '0'); } catch (e) {} });     // vypnutí si zařízení pamatuje
    R.bezUloziste = await stranky('', () => { const g = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { if (k === 'RPG_HD') throw new Error('nejde číst'); return g.call(this, k); }; });
  }
  return R;
}

/* Kontroly: [klíč části, splněno, popis, detail] */
function kontroly(R) {
  const K = [], p = (k, c, t, d) => K.push([k, !!c, t, d]);
  if (R.hra) for (const z of R.hra) {
    const k = Math.min(3, z.d), u = z.uvod, m = z.mini, pd = z.podium, tag = `${z.g}. roč. při ${z.d}`;
    const cil = z.rows * 7 * k, vys = (u.b - u.t + 1) / cil;
    p('uvod', Math.abs(u.w - Math.round(u.cw * k)) <= 1 && Math.abs(u.h - Math.round(u.ch * k)) <= 1, `${tag}: úvod — bitmapa v bodech displeje (CSS × ${k})`, `${u.w}×${u.h} proti ${u.cw}×${u.ch}`);
    p('uvod', u.alfa === 0, `${tag}: úvod — hrdina ostře (žádný poloprůhledný bod)`, String(u.alfa));
    p('uvod', u.t >= 1 && u.l >= 1 && u.r <= u.w - 2, `${tag}: úvod — hrdina se nedotkne okraje plátna`, `y${u.t} x${u.l}–${u.r} z ${u.w}`);
    p('uvod', vys >= 0.85 && vys <= 1.03, `${tag}: úvod — výška hrdiny 0,85–1,03 cíle`, vys.toFixed(3));
    p('uvod', u.zrnko === bodPx(7, k, HD_ROC(z.g)), `${tag}: úvod — zrnko kresby = bod ${HD_ROC(z.g) ? 'HD kresby' : 'původní mřížky'} (${bodPx(7, k, HD_ROC(z.g))})`, String(u.zrnko));
    p('mini', m.w === Math.round(z.miniCss[0] * k) && m.h === Math.round(z.miniCss[1] * k), `${tag}: mini hrdina — bitmapa 40 × 36 × ${k}`, `${m.w}×${m.h}`);
    p('mini', m.t === 0 && m.alfa === 0, `${tag}: mini hrdina — hlava u horního okraje, ostře`, `y${m.t} alfa ${m.alfa}`);
    p('mini', m.zrnko === bodPx(2, k, HD_ROC(z.g)), `${tag}: mini hrdina — zrnko = ${bodPx(2, k, HD_ROC(z.g))}`, String(m.zrnko));
    p('podium', Math.abs(pd.w - Math.round(pd.cw * k)) <= 1, `${tag}: karta na mapě — bitmapa podia v bodech displeje`, `${pd.w} proti ${pd.cw}`);
    p('podium', pd.zrnko === bodPx(4, k, HD_ROC(z.g)), `${tag}: karta na mapě — zrnko hrdiny = ${bodPx(4, k, HD_ROC(z.g))}`, String(pd.zrnko));
    if (z.vez) p('vez', z.vez.w === Math.round(z.vez.cw * 2) && z.vez.volani > 0, `${tag}: Věž — bitmapa CSS × 2 a hrdina přes drawHeroPx`, JSON.stringify(z.vez));
    p('hra', !z.chyby.length, `${tag}: žádná chyba stránky`, z.chyby.join(' | '));
  }
  if (R.hub) for (const z of R.hub) {
    const k = z.d, tag = `hub při ${k}`;
    p('hub', z.karty.length === 7 && new Set(z.karty.map(c => c.g)).size === 7, `${tag}: změřeno 7 karet ročníků`, z.karty.map(c => c.g).join(','));
    for (const c of z.karty) {
      const ceka = k === 2 ? (HD_ROC(c.g) ? 'hd3' : 'px5') : 'px3', zr = +ceka.slice(2);
      p('hub', c.hd === ceka && c.zrnko === zr, `${tag}, ${c.g}. roč.: karta ${ceka} a zrnko to potvrzuje`, `${c.hd} zrnko ${c.zrnko}`);
      p('hub', c.w === Math.round(c.cw * k) && c.alfa === 0, `${tag}, ${c.g}. roč.: bitmapa = CSS × ${k}, ostře`, `${c.w} proti ${c.cw}, alfa ${c.alfa}`);
      p('hub', c.l >= 1 && c.r <= c.w - 2 && c.t >= 1, `${tag}, ${c.g}. roč.: hrdina se nedotkne boku ani vršku karty`, `x${c.l}–${c.r} z ${c.w}, y${c.t}`);
      p('hub', c.ch <= 60 * 160 / 110 + 5, `${tag}, ${c.g}. roč.: portrét nejvýš o 5 px vyšší než dřív (87,3 px)`, c.ch.toFixed(1));
    }
    const h = z.hlavicka, hz = k === 2 ? 4 : 2;
    p('hub', h.w === Math.round(40 * k) && h.hd === 'px' + hz && h.zrnko === hz && h.alfa === 0, `${tag}: hlavička — bitmapa 40 × ${k}, avatar ostře v bodě ${hz}`, `${h.w} ${h.hd} zrnko ${h.zrnko} alfa ${h.alfa}`);
    p('hub', Math.abs(z.profil.w - Math.round(z.profil.cw * k)) <= 1, `${tag}: podium profilu v bodech displeje`, `${z.profil.w} proti ${z.profil.cw}`);
    p('hub', !z.chyby.length, `${tag}: žádná chyba stránky`, z.chyby.join(' | '));
  }
  if (R.ramy) {
    for (const z of R.ramy) {
      const kde = `${z.g ? z.g + '. roč.' : 'hub'} při ${z.d} (${z.w} px), ${z.ob}`, krivy = z.m.filter(f => Math.abs(f.l - f.p) > 1 || Math.abs(f.n - f.s) > 1 || f.l < 0 || f.l > 24 || f.n > 24), ven = z.m.filter(f => f.x < 0 || f.x + f.w > z.w);
      const pres = z.m.some((a, i) => z.m.some((c, j) => j > i && a.x < c.x + c.w - 1 && c.x < a.x + a.w - 1 && a.y < c.y + c.v - 1 && c.y < a.y + a.v - 1));
      p('ramy', !!z.id && z.m.length >= (z.ob === 'shop' ? 6 : z.ob === 'profile' ? 1 : z.w >= 900 ? 1 : 0), `${kde}: rámy jsou na obrazovce`, `${z.id}: ${z.m.length}`);
      p('ramy', !krivy.length && !ven.length && !pres, `${kde}: rám obepíná hrdinu stejně ze všech stran, nepřesahuje přes jiný rám ani z okna`, JSON.stringify((krivy[0] || ven[0] || 'přes jiný rám')));
    }
    p('ramy', !R.ramyChyby.length, 'rámy: žádná chyba stránky', R.ramyChyby.join(' | '));
  }
  if (R.radky) {
    p('radky', R.radky.length === 7, 'řádky: 7 avatarů (3.–9. ročník)', String(R.radky.length));
    for (const r of R.radky) {
      const g = +r.k.slice(1), zr = HD_ROC(g) ? 1 : 2;
      p('radky', r.w === 64 && r.h === 64 && r.zrnko === zr && r.alfa === 0, `řádek ${g}. roč. při 2: bitmapa 64 × 64, zrnko ${zr}, ostře`, `${r.w}×${r.h} zrnko ${r.zrnko} alfa ${r.alfa}`);
    }
    p('radky', !R.radkyChyby.length, 'řádky: žádná chyba stránky', R.radkyChyby.join(' | '));
  }
  if (R.vych) {
    const j = z => JSON.stringify([z.uvod.w, z.uvod.h, z.mini, z.podium, z.karty, z.hlavicka, z.profil, z.radky]), v = R.vych;
    p('vych', v.uvod.w === 296 && v.uvod.h === 422 && v.podium.w === v.podium.cw * 2, 'výchozí: hra kreslí v HD bez parametru (poměr 2)', `${v.uvod.w}×${v.uvod.h}`);
    p('vych', v.karty.length >= 7 && v.karty.every(c => c[2] !== null && c[0] > 110) && v.hlavicka[0] === 80 && v.radky.every(w => w === 64), 'výchozí: hub a řádky (konzole) kreslí v HD bez parametru', JSON.stringify([v.karty, v.hlavicka, v.radky]));
    p('vych', j(v) === j(R.zap), 'výchozí = totéž co ?hd=1 na všech místech', j(v) + ' ≠ ' + j(R.zap));
    p('vych', R.ulozeno.uvod.w === 148 && R.ulozeno.karty.every(c => c[2] === null) && R.ulozeno.radky.every(w => w === 32), 'uložené vypnutí platí i bez parametru (hra, hub, řádky)', j(R.ulozeno));
    p('vych', j(R.bezUloziste) === j(v), 'když uloženou volbu nejde číst, platí výchozí = HD', j(R.bezUloziste));
  }
  if (R.vyp) {
    const v = R.vyp;
    p('vyp', v.uvod.w === 148 && v.uvod.h === 211, 'vypnuto: úvod 148 × 211 jako dřív', `${v.uvod.w}×${v.uvod.h}`);
    p('vyp', v.mini[0] === 40 && v.mini[1] === 36, 'vypnuto: mini hrdina 40 × 36', v.mini.join('×'));
    p('vyp', v.podium.w === v.podium.cw, 'vypnuto: podium = CSS rozměr', `${v.podium.w} proti ${v.podium.cw}`);
    p('vyp', v.karty.length >= 7 && v.karty.every(c => c[0] === 110 && c[1] === 160 && c[2] === null), 'vypnuto: karty hubu 110 × 160 bez data-hd', JSON.stringify(v.karty));
    p('vyp', v.hlavicka[0] === 40 && v.hlavicka[1] === 58, 'vypnuto: hlavička 40 × 58', v.hlavicka.join('×'));
    p('vyp', v.profil.w === v.profil.cw, 'vypnuto: podium profilu = CSS rozměr', `${v.profil.w} proti ${v.profil.cw}`);
    p('vyp', v.radky.length === 7 && v.radky.every(w => w === 32), 'vypnuto: avatar v řádku 32 × 32', v.radky.join(','));
  }
  return K;
}

const SAB = [
  ['HD kresba se mimo arénu nepoužije', CORE, t => t.replace('return maHD && p >= 1 && 2 * p >= q * 0.88 ? { f: 2, p } : { f: 1, p: q };', 'return { f: 1, p: q };'), ['hra'], ['uvod', 'mini', 'podium']],
  ['bod mimo arénu přeroste cíl', CORE, t => t.replace('Math.floor(scale * kx * 1.03 + 1e-9)', 'Math.round(scale * kx * 1.1)'), ['hra'], ['uvod']],
  ['mini hrdina kotví u chodidel', CORE, t => t.replace('nahore ? (y - dy) * kx + bm.height * b.p :', 'false ? 0 :'), ['hra'], ['mini']],
  ['úvod bez bodů displeje', SHARED, t => t.replace("const kx=typeof sp.hdKX==='function'&&typeof sp.drawHeroPx==='function'?Math.max(1,Number(sp.hdKX())||1):1;", 'const kx=1;'), ['hra'], ['uvod']],
  ['avatar v řádku bez bodů displeje', KOS, t => t.replace('const q = v.drawPx ? Math.round(kxOf(sp, v)) : 1;', 'const q = 1;'), ['radky'], ['radky']],
  ['podium bez bodů displeje', KOS, t => t.replace('h = (v.rows + 2 * PODIUM_PAD) * S, kx = kxOf(sp, v);', 'h = (v.rows + 2 * PODIUM_PAD) * S, kx = 1;'), ['hra'], ['podium']],
  ['velikost rámu z bitmapy plátna (na iPadu dvojnásobná)', KOS, t => t.replace('{ u: S, flush: true, aw: w / S, ah: h / S }', '{ u: S, flush: true }'), ['ramy'], ['ramy']],
  ['zdroj portrétů bez drawPx (hub, konzole)', KOS, t => t.replace('drawPx: typeof sp.drawPx === \'function\' ? (ctx, x, y, S, kx, skin) => sp.drawPx(ctx, x, y, S, kx, skin) : null };', 'drawPx: null };'), ['radky'], ['radky']],
  ['portréty bez HD kreseb', POR, t => t.replace('if (HERO_ART[k].hd) HDG.set(', 'if (false) HDG.set('), ['hub', 'radky'], ['hub', 'radky']],
  ['výchozí HD jen ve hře, hub a konzole bez něj', POR, t => t.replace("return localStorage.getItem('RPG_HD') !== '0';", "return localStorage.getItem('RPG_HD') === '1';"), ['vych'], ['vych']],
  ['výchozí HD jen v hubu, hra bez něj', CORE, t => t.replace('HD0 : AR.hd !== false;', 'HD0 : !!AR.hd;'), ['vych'], ['vych']],
  ['uložené vypnutí se ve hře ignoruje', CORE, t => t.replace("s === '0' ? false : null;", 'null;'), ['vych'], ['vych']],
  ['?hd=0 v hubu nic nedělá', POR, t => t.replace("return m[1] === '1'; }", 'return true; }'), ['vyp'], ['vyp']],
  ['Věž bez bodů displeje', G7, t => t.replace('_k=Number.isInteger(_kk)&&_kk>1?_kk:1;', '_k=1;'), ['hra'], ['vez']],
  ['karta se kreslí před vložením do stránky', HUB, t => t.replace("  grid.appendChild(div);\n  paintCard(div.querySelector('.cpor canvas'),g.pk,!!S);", "  paintCard(div.querySelector('.cpor canvas'),g.pk,!!S);\n  grid.appendChild(div);"), ['hub'], ['hub']],
  ['kresba na kartě nevystředěná', POR, t => t.replace('bunky(ctx, b.hd ? hd : g, pal, b.p, W / 2, by, o.silhouette, true);', 'bunky(ctx, b.hd ? hd : g, pal, b.p, W / 2, by, o.silhouette, false);'), ['hub'], ['hub']],
  ['karta nesmí povyrůst', POR, t => t.replace('if (o.roste) H = Math.max(', 'if (false) H = Math.max('), ['hub'], ['hub']]
];

(async () => {
  console.log('A) prohlížeč');
  const srv = server(null); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port, b = await chromium.launch();
  const R = await mer(b, base);
  if (MERENI) console.log(JSON.stringify(R, null, 1).slice(0, 12000));
  const K = kontroly(R);
  ok(K.length >= 219, 'kontrola vyhodnotila všech 219 bodů (naměřeno 219)', String(K.length));
  K.forEach(([, c, t, d]) => ok(c, t, d));
  srv.close();

  console.log('B) sabotáže');
  for (const [nazev, soubor, fn, jen, chytit] of SAB) {
    const s = server({ [soubor]: fn }); await new Promise(r => s.listen(0, '127.0.0.1', r));
    const rs = await mer(b, 'http://127.0.0.1:' + s.address().port, jen), ks = kontroly(rs);
    ok(s.zmeneno > 0, `sabotáž „${nazev}“ se aplikovala`, 'změněných odpovědí: ' + s.zmeneno);
    ok(ks.some(k => !k[1] && chytit.includes(k[0])), `sabotáž „${nazev}“ je chycena`, JSON.stringify(ks.filter(k => !k[1]).map(k => k[0] + ': ' + k[2]).slice(0, 3)));
    s.close();
  }
  await b.close();
  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CHYBA', e); process.exit(1); });
