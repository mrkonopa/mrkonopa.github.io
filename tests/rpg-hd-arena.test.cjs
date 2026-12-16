/* ═══════════════════════════════════════════════════════════════════════════════════════════════
   HD aréna (pilot 16. 12. 2026, Vojtovo zadání „obrázky u misí jsou moc pixelované“) — `?hd=1`.
   Změřeno před úpravou (iPad 10,2″ na šířku): bitmapa arény 359×200 (3.–5. ročník 351×200) = CSS rozměr, na Retině ji prohlížeč
   jen zdvojí; buňka spritu 5 px (parťák 4 px) = 10 bodů displeje; kreslení stálo ≈ 1 038 volání plátna na snímek (5. ročník, klid).
   HD režim (výchozí VYPNUTO, zapíná ho jen `?hd=1`): bitmapa ve fyzických pixelech, sprity vyhlazené Scale2x ×2 a upečené do bitmapy,
   u 5. ročníku bohatší pozadí (`paintStaticHD` + `paintAnimHD`). Naměřeno: ≈ 51–54 volání na snímek.

   Co se hlídá
     A) Node: `RPGSpriteCore.scale2x` — rozměr, plná plocha, izolovaný bod, zaoblení schodu, zrcadlová souměrnost, žádné nové barvy.
     B) Prohlížeč (5. a 9. ročník, iPad na šířku, DPR 1 a 2):
        1. mimo HD se NIC nemění: ve všech 7 hrách je bitmapa = CSS rozměr i na DPR 2 (`hd: false`, `k: 1`); `?hd=0` HD vypne,
        2. s `?hd=1`: bitmapa = CSS × DPR, logické souřadnice hrdiny a bosse (`pos()`) jsou STEJNÉ jako mimo HD,
        3. kreslení je levné: ≤ ¼ volání na snímek proti režimu bez HD a žádné nové plátno za snímek (ani s aktivním skinem),
        4. pozadí 5. ročníku: statická vrstva jednou, pohyblivá každý snímek, pod reduced-motion žádná pohyblivá,
        5. vyhlazení opravdu proběhlo (víc odstínů v okně hrdiny s filtrem než bez) a skin se v HD přebarví,
        6. 9. ročník (bez HD pozadí): okna hrdiny, bosse i pozadí mají v HD skoro stejnou průměrnou barvu jako mimo HD,
        7. jas HD pozadí za postavami není proti původnímu horší (medián +0,005, 99. percentil +0,010; naměřeno ≤ +0,001 a +0,005),
        8. `setHd(false)` vrátí původní bitmapu, změna šířky okna přepočte plátno, žádná chyba stránky.
   Sabotáže (v paměti, soubory se nemění; každá musí „zabrat“ a chytit se): pečení spritů vypnuto, příznak ignorován, rozložení
   z bitmapy místo z logické šířky, chybějící transformace do bodů bitmapy, chybějící podpis palety, příliš světlé pozadí,
   porušené pravidlo Scale2x.
   Spusť: node tests/rpg-hd-arena.test.cjs   (MERENI=1 vypíše naměřené hodnoty)
   ═══════════════════════════════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const CORE = '/projects/rpg-sprite-core.js', SPR5 = '/projects/rpg-sprites-5.js';
const MERENI = !!process.env.MERENI;
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else { fail++; console.log('  ❌ ' + m + (d ? ' — ' + d : '')); } };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

/* ── A) Scale2x v Node ───────────────────────────────────────────────────────────────────── */
function jadro(zdroj) {
  const win = { addEventListener() {}, document: {}, RPGSpriteCore: null }; win.window = win;
  const c = Object.assign(win, { console, Math, Date, Object, Array, String, Number, JSON, performance: { now: () => 0 } });
  vm.createContext(c); vm.runInContext(zdroj, c);
  return win.RPGSpriteCore;
}
function scaleKontroly(core) {
  const s = core.scale2x, R = [], arr = a => Array.from(a);
  R.push(['rozměr 3×3 → 6×6', arr(s(new Uint32Array(9), 3, 3)).length === 36]);
  R.push(['plná plocha zůstane', arr(s(new Uint32Array(9).fill(7), 3, 3)).every(v => v === 7)]);
  const iso = new Uint32Array(25).fill(1); iso[12] = 2;
  const o3 = arr(s(iso, 5, 5));
  R.push(['izolovaný bod zůstane čtvercem 2×2 a nerozleze se', [44, 45, 54, 55].every(i => o3[i] === 2) && o3.filter(v => v === 2).length === 4]);
  const st = Uint32Array.from([0, 0, 1, 0, 1, 1, 1, 1, 1]), o4 = arr(s(st, 3, 3));
  R.push(['roh schodu se zaoblí (levý horní podbod středu je pozadí, ostatní tři ne)', o4[14] === 0 && o4[15] === 1 && o4[20] === 1 && o4[21] === 1]);
  let seed = 12345; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  let sym = true, nove = false;
  for (let k = 0; k < 20; k++) {
    const w = 12, h = 10, img = new Uint32Array(w * h).map(() => 1 + Math.floor(rnd() * 3));
    const zr = (a, W, H) => { const o = new Uint32Array(a.length); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o[y * W + x] = a[y * W + (W - 1 - x)]; return o; };
    const a = arr(zr(s(img, w, h), 2 * w, 2 * h)), b = arr(s(zr(img, w, h), w, h));
    if (a.some((v, i) => v !== b[i])) sym = false;
    if (arr(s(img, w, h)).some(v => v < 1 || v > 3)) nove = true;
  }
  R.push(['zrcadlová souměrnost na 20 náhodných obrázcích', sym]);
  R.push(['žádné nové barvy', !nove]);
  return R;
}

/* ── B) prohlížeč ────────────────────────────────────────────────────────────────────────── */
function server(prepis) {
  const s = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), p = path.normalize(path.join(ROOT, u));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
    let body = fs.readFileSync(p);
    // úprava se hledá POROVNÁNÍM při procházení, ne čtením klíčem z adresy: `prepis[u](t)` CodeQL hlásí jako „Unvalidated dynamic method call“ (high)
    // a `Map.get(u)` ho nezavře (R-015); hodnota z procházení od adresy nezávisí
    let pr = null;
    if (prepis) for (const [k, f] of Object.entries(prepis)) if (k === u) pr = f;
    if (pr) { const t = body.toString('utf8'), n = pr(t); if (n !== t) s.zmeneno = (s.zmeneno || 0) + 1; body = Buffer.from(n); }
    r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(body);
  });
  s.zmeneno = 0; return s;
}
async function otevri(b, base, o) {
  const ctx = await b.newContext({ viewport: { width: o.w || 1080, height: 810 }, deviceScaleFactor: o.dsf || 1 }), pg = await ctx.newPage();
  pg.chyby = []; pg.on('pageerror', e => pg.chyby.push(e.message));
  await pg.route(/supabase|googleapis|gstatic/, r => r.abort());
  await pg.goto(`${base}/projects/rpg-mat-${o.g}.html${o.q || ''}`, { waitUntil: 'load' });
  await pg.evaluate(`document.getElementById('ni').value='Test'; startGame(); S.tutorialDone=true; ${o.rm ? "document.documentElement.classList.add('reduced-motion');" : ''} go('map');`);
  await pg.evaluate(`const ar = AREAS[2], mi = ar.missions.find(m => !m.mc) || ar.missions[0]; launchBattle(ar.id, mi.id);`);
  await pg.waitForFunction(() => { const c = document.getElementById('bt-arena'); return !!c && c.width > 0; }, null, { timeout: 10000 });
  if (o.rm) await klid(pg);
  return { pg, ctx };
}
async function klid(pg) {                // čeká na PODMÍNKU: dva po sobě jdoucí snímky plátna jsou stejné (jen pod reduced-motion)
  await pg.evaluate(() => { window.__ld = null; });
  await pg.waitForFunction(() => { const c = document.getElementById('bt-arena'); if (!c) return false; const d = c.toDataURL(); const stejne = window.__ld === d; window.__ld = d; return stejne; }, null, { timeout: 10000, polling: 300 });
}
/* CSS rozměr z `clientWidth/Height` (rozložení), NE z getBoundingClientRect: ten počítá i běžící CSS animaci vstupu boje (zmenšený box 354×197 místo 359×200 ve 2. stupni) */
const infoFn = g => `(() => { const c = document.getElementById('bt-arena'), A = window.RPGSprites${g}; return { hd: A.isHd(), k: A.hdInfo().k, bitmap: A.hdInfo().bitmap, css: [c.clientWidth, c.clientHeight], pos: A.pos(), obr: getComputedStyle(c).imageRendering }; })()`;
const oknoFn = g => `(() => {            // hrdina / boss / kus pozadí: průměrná barva a počet různých barev v bitmapě
  const c = document.getElementById('bt-arena'), A = window.RPGSprites${g}, k = A.hdInfo().k, p = A.pos(), hs = A.heroSize(), cx = c.getContext('2d'), W = A.world().bosses.scale;
  const win = (x, y, w, h) => { x = Math.round(x * k); y = Math.round(y * k); w = Math.round(w * k); h = Math.round(h * k); const d = cx.getImageData(x, y, w, h).data, set = new Set(); let r = 0, g = 0, b = 0, n = w * h; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; set.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); } return { m: [r / n, g / n, b / n], barev: set.size }; };
  return { hrdina: win(p.hero.x, p.hero.y, hs.cols * hs.scale, hs.painted * hs.scale), boss: win(p.boss.x, p.boss.y, p.boss.cols * W, p.boss.rows * W), pozadi: win(150, 20, 60, 50) };
})()`;
const rozdil = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

async function volani(pg, ms) {            // volání plátna a nová plátna na snímek v klidu
  await pg.evaluate(() => {
    if (!window.__nast) {
      window.__nast = true; window.__calls = 0; window.__frames = 0; window.__on = false; window.__noveCv = 0;
      ['fillRect', 'drawImage', 'fill', 'stroke', 'arc', 'ellipse', 'putImageData'].forEach(n => { const o = CanvasRenderingContext2D.prototype[n]; CanvasRenderingContext2D.prototype[n] = function () { if (window.__on) window.__calls++; return o.apply(this, arguments); }; });
      const ce = document.createElement; document.createElement = function (t) { if (window.__on && String(t).toLowerCase() === 'canvas') window.__noveCv++; return ce.apply(document, arguments); };
      (function f() { if (window.__on) window.__frames++; requestAnimationFrame(f); })();
    }
    window.__calls = 0; window.__frames = 0; window.__noveCv = 0; window.__on = true;
  });
  await pg.waitForTimeout(ms);
  return pg.evaluate(() => { window.__on = false; return { snimku: window.__frames, naSnimek: window.__calls / Math.max(1, window.__frames), noveCv: window.__noveCv }; });
}

async function ustalit(pg) {               // čeká na PODMÍNKU: 500ms okno, ve kterém se nevytvořilo žádné nové plátno (nejvýš 12 oken)
  for (let i = 0; i < 12; i++) if ((await volani(pg, 500)).noveCv === 0) return;
}

const JAS = `(() => {
  const W = RPGSpriteWorld5, srnd = RPGSpriteCore.srnd, out = [];
  const lum = (r, g, b) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  for (let a = 1; a <= 7; a++) {
    const row = { a };
    for (const [nm, hd] of [['puvodni', false], ['hd', true]]) {
      const c = document.createElement('canvas'); c.width = 351; c.height = 200; const g = c.getContext('2d');
      const env = { w: 351, h: 200, area: a, neon: '#fff', horizon: 148, ground: 186, rnd: srnd(W.backdrop.seed(a)), now: 0, animOK: false, hd, k: 1, rgba: x => x };
      (hd ? W.backdrop.paintStaticHD : W.backdrop.paintStatic)(g, env);
      const d = g.getImageData(0, 0, 351, 200).data, ls = [];
      for (let y = 30; y < 186; y++) for (let x = 0; x < 351; x++) { if (Math.abs(x - 288) < 45 && y < 75) continue; const i = (y * 351 + x) * 4; ls.push(lum(d[i], d[i + 1], d[i + 2])); }
      ls.sort((p, q) => p - q); row[nm] = { p50: ls[Math.floor(ls.length * 0.5)], p99: ls[Math.floor(ls.length * 0.99)] };
    }
    out.push(row);
  }
  return out;
})()`;

/* Jedno měření; `jen` = které části pustit (sabotáže pouští jen tu, kterou mají chytit). */
async function mer(b, base, jen) {
  const R = {}, chci = n => !jen || jen.includes(n);
  if (chci('vel')) {
    R.vel = {};
    for (const [nm, q, dsf] of [['bez', '', 2], ['hd1', '?hd=1', 1], ['hd2', '?hd=1', 2], ['hd0', '?hd=0', 2]]) {
      const { pg, ctx } = await otevri(b, base, { g: 5, q, dsf, rm: true });
      R.vel[nm] = await pg.evaluate(infoFn(5)); R.vel[nm].chyby = pg.chyby.length; await ctx.close();
    }
  }
  if (chci('nic')) {                       // mimo HD se nic nemění: všech 7 her, DPR 2
    R.nic = {};
    for (const g of [3, 4, 5, 6, 7, 8, 9]) { const { pg, ctx } = await otevri(b, base, { g, dsf: 2 }); R.nic[g] = await pg.evaluate(infoFn(g)); await ctx.close(); }
  }
  if (chci('volani') || chci('pozadi') || chci('skin') || chci('toggle')) {
    const { pg, ctx } = await otevri(b, base, { g: 5, q: '?hd=1', dsf: 2 });
    if (chci('volani')) {
      await ustalit(pg);                       // sprity se pečou při prvním zobrazení každého snímku animace; měří se až v ustáleném stavu
      R.volaniHd = await volani(pg, 1500);
      const o = await otevri(b, base, { g: 5, dsf: 2 }); R.volaniBez = await volani(o.pg, 1500); await o.ctx.close();
    }
    if (chci('pozadi')) {
      await pg.evaluate(() => { const B = RPGSpriteWorld5.backdrop; window.__p = { st: 0, an: 0 }; const s = B.paintStaticHD, a = B.paintAnimHD; B.paintStaticHD = function () { window.__p.st++; return s.apply(this, arguments); }; B.paintAnimHD = function () { window.__p.an++; return a.apply(this, arguments); }; });
      await pg.waitForTimeout(1200);
      R.pozadiAnim = await pg.evaluate(() => Object.assign({}, window.__p));
      await pg.evaluate(() => { document.documentElement.classList.add('reduced-motion'); window.__p = { st: 0, an: 0 }; });
      await pg.waitForTimeout(800);
      R.pozadiRm = await pg.evaluate(() => Object.assign({}, window.__p));
      await pg.evaluate(() => document.documentElement.classList.remove('reduced-motion'));
    }
    if (chci('skin')) {
      await pg.evaluate(() => document.documentElement.classList.add('reduced-motion')); await klid(pg);
      const w0 = await pg.evaluate(oknoFn(5));
      const sk = await pg.evaluate(() => RPGSprites5.skins()); R.skinu = sk.length;
      let nej = 0;
      for (const kl of sk) { await pg.evaluate(k => RPGSprites5.setSkin(k), kl); await klid(pg); const w1 = await pg.evaluate(oknoFn(5)); nej = Math.max(nej, rozdil(w0.hrdina.m, w1.hrdina.m)); }
      R.skinRozdil = nej;
      await pg.evaluate(k => RPGSprites5.setSkin(k), sk[0]); await klid(pg);
      R.skinVolani = await volani(pg, 800);
      await pg.evaluate(() => RPGSprites5.setSkin(null));
    }
    if (chci('toggle')) {
      await pg.evaluate(() => RPGSprites5.setHd(false)); await pg.waitForTimeout(200);
      R.vypnuto = await pg.evaluate(infoFn(5));
      await pg.evaluate(() => RPGSprites5.setHd(true)); await pg.waitForTimeout(200);
      await pg.setViewportSize({ width: 900, height: 810 });
      await pg.waitForFunction(() => { const c = document.getElementById('bt-arena'), I = RPGSprites5.hdInfo(); return Math.round(c.getBoundingClientRect().width) === I.lw; }, null, { timeout: 8000 });
      R.zmena = await pg.evaluate(infoFn(5)); R.zmena.lw = await pg.evaluate(() => RPGSprites5.hdInfo().lw);
    }
    R.chyby = pg.chyby.slice(); await ctx.close();
  }
  if (chci('barvy')) {
    R.barvy = {};
    for (const [nm, q] of [['filtr', '?hd=1&hds=1'], ['ostre', '?hd=1&hds=0']]) { const { pg, ctx } = await otevri(b, base, { g: 5, q, dsf: 2, rm: true }); R.barvy[nm] = (await pg.evaluate(oknoFn(5))).hrdina.barev; await ctx.close(); }
  }
  if (chci('strany')) {
    R.strany = {};
    for (const [nm, q] of [['bez', ''], ['hd', '?hd=1']]) { const { pg, ctx } = await otevri(b, base, { g: 9, q, dsf: 2, rm: true }); R.strany[nm] = await pg.evaluate(oknoFn(9)); await ctx.close(); }
  }
  if (chci('jas')) {
    const { pg, ctx } = await otevri(b, base, { g: 5, q: '?hd=1', dsf: 1, rm: true }); R.jas = await pg.evaluate(JAS); await ctx.close();
  }
  return R;
}

/* Vyhodnocení: pole [id, splněno, popis, podrobnosti] */
function kontroly(R) {
  const K = [], p = (id, c, t, d) => K.push([id, !!c, t, d]);
  if (R.vel) {
    const v = R.vel;
    p('vel', !v.bez.hd && JSON.stringify(v.bez.bitmap) === JSON.stringify(v.bez.css) && v.bez.k === 1, 'bez HD je bitmapa = CSS rozměr i na DPR 2', JSON.stringify(v.bez));
    p('vel', !v.hd0.hd && JSON.stringify(v.hd0.bitmap) === JSON.stringify(v.hd0.css), '?hd=0 HD vypne', JSON.stringify(v.hd0));
    p('vel', v.hd1.hd && JSON.stringify(v.hd1.bitmap) === JSON.stringify(v.hd1.css) && v.hd1.k === 1, '?hd=1 na DPR 1: bitmapa = CSS, k = 1', JSON.stringify(v.hd1));
    p('vel', v.hd2.hd && v.hd2.k === 2 && v.hd2.bitmap[0] === v.hd2.css[0] * 2 && v.hd2.bitmap[1] === v.hd2.css[1] * 2, '?hd=1 na DPR 2: bitmapa = 2× CSS rozměr', JSON.stringify(v.hd2));
    p('pos', JSON.stringify(v.bez.pos) === JSON.stringify(v.hd2.pos) && JSON.stringify(v.bez.pos) === JSON.stringify(v.hd1.pos), 'logické souřadnice hrdiny a bosse jsou v HD stejné jako mimo HD', JSON.stringify([v.bez.pos, v.hd2.pos]));
    p('vel', v.hd2.obr === 'pixelated', 'celé násobky se zvětšují bez rozmazání (image-rendering: pixelated)', v.hd2.obr);
    p('chyby', !v.bez.chyby && !v.hd1.chyby && !v.hd2.chyby && !v.hd0.chyby, 'žádná chyba stránky při otevření');
  }
  if (R.nic) { const bad = Object.entries(R.nic).filter(([g, i]) => i.hd || i.k !== 1 || JSON.stringify(i.bitmap) !== JSON.stringify(i.css)); p('nic', Object.keys(R.nic).length === 7 && !bad.length, 'mimo HD se ve všech 7 hrách nic nemění (bitmapa = CSS rozměr, k = 1)', JSON.stringify(bad)); }
  if (R.volaniHd) {
    p('volani', R.volaniHd.snimku >= 20 && R.volaniBez.snimku >= 20, 'měření proběhlo nad dostatkem snímků', JSON.stringify([R.volaniHd.snimku, R.volaniBez.snimku]));
    p('volani', R.volaniHd.naSnimek <= R.volaniBez.naSnimek / 4, 'HD kreslí nejvýš ¼ volání na snímek proti režimu bez HD', `HD ${R.volaniHd.naSnimek.toFixed(1)} · bez ${R.volaniBez.naSnimek.toFixed(1)}`);
    p('volani', R.volaniHd.noveCv === 0, 'HD nevytváří nové plátno za snímek (bitmapy sprite se pamatují)', String(R.volaniHd.noveCv));
  }
  if (R.pozadiAnim) {
    p('pozadi', R.pozadiAnim.st <= 2 && R.pozadiAnim.an >= 30, 'HD pozadí: statická vrstva jednou (keš), pohyblivá každý snímek', JSON.stringify(R.pozadiAnim));
    p('pozadi', R.pozadiRm.an === 0, 'pod reduced-motion se pohyblivá vrstva nekreslí', JSON.stringify(R.pozadiRm));
  }
  if (R.skinRozdil != null) {
    p('skin', R.skinu >= 3, 'svět má skiny k ověření', String(R.skinu));
    p('skin', R.skinRozdil >= 15, 'skin v HD přebarví hrdinu (největší rozdíl průměrné barvy ≥ 15; naměřeno 45,9)', R.skinRozdil.toFixed(1));
    p('skin', R.skinVolani.noveCv === 0 && R.skinVolani.snimku >= 10, 'ani s aktivním skinem se bitmapa nepeče znovu každý snímek', JSON.stringify(R.skinVolani));
  }
  if (R.vypnuto) {
    p('toggle', !R.vypnuto.hd && JSON.stringify(R.vypnuto.bitmap) === JSON.stringify(R.vypnuto.css) && R.vypnuto.obr === 'pixelated', 'setHd(false) vrátí původní bitmapu', JSON.stringify(R.vypnuto));
    p('toggle', R.zmena.hd && R.zmena.bitmap[0] === Math.round(R.zmena.lw * R.zmena.k), 'změna šířky okna přepočte plátno (bitmapa = logická šířka × k)', JSON.stringify(R.zmena));
    p('chyby', !R.chyby.length, 'žádná chyba stránky v HD (úder, přepínání, změna šířky)', JSON.stringify(R.chyby));
  }
  if (R.barvy) p('barvy', R.barvy.filtr >= R.barvy.ostre * 3, 'vyhlazení proběhlo: v okně hrdiny je s filtrem aspoň 3× víc odstínů než bez (naměřeno 5,5×: 2 754 proti 502)', JSON.stringify(R.barvy));
  if (R.strany) {
    for (const o of ['hrdina', 'boss', 'pozadi']) { const d = rozdil(R.strany.bez[o].m, R.strany.hd[o].m); p('strany', d <= 8, `9. ročník: průměrná barva okna „${o}“ se v HD liší o ≤ 8 (naměřeno ≤ 3,8)`, d.toFixed(1)); }
  }
  if (R.jas) {
    const w = R.jas.map(r => [r.a, r.hd.p50 - r.puvodni.p50, r.hd.p99 - r.puvodni.p99]).filter(x => x[1] > 0.005 || x[2] > 0.010);
    p('jas', R.jas.length === 7 && !w.length, 'jas HD pozadí za postavami není horší (medián +0,005, 99. percentil +0,010) ve všech 7 oblastech', JSON.stringify(w));
  }
  return K;
}

const SAB = [
  ['pečení spritů vypnuto (kreslí se po buňkách)', CORE, t => t.replace('drawSpriteHD(g, grid, pal, x, y, sc, flip, flash, rim); return;', 'spriteCells(g, grid, pal, x, y, sc, flip, flash, rim); return;'), ['volani', 'barvy'], ['volani']],
  ['příznak ?hd=1 se ignoruje', CORE, t => t.replace("return m ? m[1] === '1' : null;", 'return null;'), ['vel'], ['vel']],
  ['rozložení čte šířku bitmapy místo logické', CORE, t => t.replace('const lw = () => (HD ? LW : cv.width);', 'const lw = () => cv.width;'), ['vel'], ['pos']],
  ['chybí transformace do bodů bitmapy', CORE, t => t.replace('ctx.setTransform(KX, 0, 0, KX, 0, 0);', ';'), ['strany'], ['strany']],
  ['chybí podpis palety v klíči (skin se nepřebarví)', CORE, t => t.replace("'|' + palSig(pal);", "'|';"), ['skin'], ['skin']],
  ['HD pozadí příliš světlé', SPR5, t => t.replace('mixc(den.sky, den.glow, 0.45)', 'mixc(den.sky, den.glow, 0.95)'), ['jas'], ['jas']],
];

(async () => {
  console.log('A) Scale2x (Node)');
  const core0 = fs.readFileSync(path.join(ROOT, CORE), 'utf8'), cj = jadro(core0);
  ok(typeof cj.scale2x === 'function', 'jádro vystavuje scale2x');
  scaleKontroly(cj).forEach(([t, c]) => ok(c, 'Scale2x: ' + t));
  const sabA = core0.replace('if (C === A && C !== D && A !== B) e0 = A;', '');
  ok(sabA !== core0, 'sabotáž Scale2x se aplikovala'); ok(scaleKontroly(jadro(sabA)).some(([, c]) => !c), 'sabotáž (porušené pravidlo Scale2x) je chycena');

  console.log('B) prohlížeč');
  const srv = server(null); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port, b = await chromium.launch();
  const R = await mer(b, base);
  if (MERENI) console.log(JSON.stringify(R, null, 1).slice(0, 6000));
  const K = kontroly(R);
  ok(K.length >= 24, 'kontrola vyhodnotila všech 24 bodů (naměřeno 24)', String(K.length));
  K.forEach(([, c, t, d]) => ok(c, t, d));
  srv.close();

  console.log('C) sabotáže');
  for (const [nazev, soubor, fn, jen, chytit] of SAB) {
    const s = server({ [soubor]: fn }); await new Promise(r => s.listen(0, '127.0.0.1', r));
    const rs = await mer(b, 'http://127.0.0.1:' + s.address().port, jen), ks = kontroly(rs);
    ok(s.zmeneno > 0, `sabotáž „${nazev}“ se aplikovala`, 'změněných odpovědí: ' + s.zmeneno);
    ok(ks.some(k => !k[1] && chytit.includes(k[0])), `sabotáž „${nazev}“ je chycena`, JSON.stringify(ks.filter(k => !k[1]).map(k => k[0])));
    s.close();
  }
  await b.close();
  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CHYBA', e); process.exit(1); });
