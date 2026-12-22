/* ══════════════════════════════════════════════════════════════════════
   Sdílené jádro spritů + světy 3.–9. ročníku.

   Ročník se bere z argumentu (`node tests/rpg-sprite-core.test.cjs 7`),
   výchozí je 9. Musí být proto i v PARAM v run-ci.cjs — jinak by se roky
   kontrolovala jen devítka, přesně jak se to stalo u rpg-finderror.

   Devítka je pilot: engine je ve sdíleném rpg-sprite-core.js a soubor
   ročníku je jen popis světa. Testuje se obojí naráz, protože samostatně
   nedávají smysl — jádro bez dat nekreslí a data bez jádra se nespustí.

   Spusť: node tests/rpg-sprite-core.test.cjs
   ══════════════════════════════════════════════════════════════════════ */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..');
const PORT = 18894;
const CHROMIUM = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
/* Do 21. 12. 2026 tu bylo /^[6-9]$/: brána pouštěla test i pro 3., 4. a 5. ročník, ale ten je tiše zahodil a otestoval devítku.
   Neznámý ročník proto teď končí chybou, ne výchozí hodnotou. */
const G = process.argv[2] || '9';
if (!/^[3-9]$/.test(G)) { console.log('❌ neznámý ročník „' + G + '“ (3–9)'); process.exit(1); }

let pass = 0, fail = 0;
const ok = (c, m, d = '') => { if (c) { pass++; } else { fail++; console.log('  ❌ ' + m + (d ? ' — ' + d : '')); } };

function serve() {
  const mime = { html: 'text/html', js: 'application/javascript', css: 'text/css' };
  const srv = http.createServer((q, p) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    const fp = path.normalize(path.join(ROOT, u));
    if (!fp.startsWith(ROOT)) { p.writeHead(403); return p.end(); }
    let b = null; try { b = fs.readFileSync(fp); } catch (e) {}
    if (b === null) { p.writeHead(404); return p.end(); }
    p.writeHead(200, { 'Content-Type': mime[u.split('.').pop()] || 'application/octet-stream' });
    p.end(b);
  });
  return new Promise(r => srv.listen(PORT, () => r(srv)));
}

/* ── 1. bez jádra se svět nesmí zaregistrovat ani spadnout ──────────── */
{
  const g = {}; g.window = g;
  let spadlo = null;
  try { new Function(require('./svet-sprity.cjs').zdroj(G)).call(g); }
  catch (e) { spadlo = e.message; }
  // (spouštíme v čistém kontextu bez window.RPGSpriteCore)
  const gg = { window: {} };
  const vm = require('vm'); vm.createContext(gg);
  let pad2 = null;
  try { vm.runInContext(require('./svet-sprity.cjs').zdroj(G), gg); }
  catch (e) { pad2 = e.message; }
  ok(!pad2, 'bez jádra soubor ročníku nespadne', pad2 || '');
  ok(gg.window['RPGSprites' + G] === undefined,
    `bez jádra se RPGSprites${G} NEregistruje (hra jede na emoji)`, String(gg.window['RPGSprites' + G]));
  ok(!!gg.window['RPGSpriteWorld' + G], 'svět je i tak vystavený pro testy');
  void spadlo;
}

(async () => {
  console.log(`\n── Jádro spritů + svět ${G}. ročníku ──\n`);
  const srv = await serve();
  const browser = await chromium.launch({ headless: true, executablePath: CHROMIUM });
  const ctx = await browser.newContext({ viewport: { width: 480, height: 800 } });
  await ctx.route('**/*', r => r.request().url().startsWith('http://localhost:' + PORT) ? r.continue() : r.abort());
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${PORT}/projects/rpg-mat-${G}.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(g => typeof window['RPGSprites' + g] !== 'undefined' && typeof startGame === 'function', G, { timeout: 10000 });

  /* ── 2. mřížky: rozměry a žádná magenta ──────────────────────────── */
  const mr = await page.evaluate(g_ => {
    const RPGSprites9 = window["RPGSprites" + g_], RPGSpriteWorld9 = window["RPGSpriteWorld" + g_];
    const W = RPGSpriteWorld9, out = { hero: [], boss: [], ally: [], magenta: [] };
    const zkontroluj = (grid, pal, kde, cols, rows) => {
      const sirky = [...new Set(grid.map(r => r.length))];
      if (sirky.length !== 1 || sirky[0] !== cols) out[kde === 'ally' ? 'ally' : kde].push(`${kde}: šířky ${sirky.join('/')} ≠ ${cols}`);
      if (grid.length !== rows) out[kde === 'ally' ? 'ally' : kde].push(`${kde}: ${grid.length} řádků ≠ ${rows}`);
      grid.forEach(r => { for (const ch of r) if (ch !== '.' && ch !== 'O' && !(ch in pal)) out.magenta.push(kde + ':' + ch); });
    };
    const H = W.hero;
    [['idle0', H.grids.idle[0]], ['idle1', H.grids.idle[1]], ['windup', H.grids.windup],
     ['slash', H.grids.slash], ['cast', H.grids.cast], ['shoot', H.grids.shoot], ['hit', H.grids.hit]]
      .forEach(([nm, g]) => zkontroluj(g, H.pal, 'hero', H.cols, H.rows));
    Object.keys(W.bosses.grids).forEach(a => W.bosses.grids[a].forEach(g =>
      zkontroluj(g, Object.assign({}, W.bosses.common, W.bosses.pals[a]), 'boss', 18, 24)));
    /* Parťák se kreslí TOUTÉŽ rutinou jako boss, a ta má fallback
       `pal[ch] || COMMON[ch] || '#f0f'` — jak v jádře, tak ve starém
       enginu. Sonda šestky toho odjakživa využívá: má v mřížce 'W',
       které v PAL_COM není a bere se z COMMON. Bez započítání fallbacku
       tady test hlásil vadu na kódu, který je v pořádku — a shodu
       kroku A pixel po pixelu se starým enginem to potvrzuje. */
    W.ally.grids.forEach(g => zkontroluj(g, Object.assign({}, W.bosses.common, W.ally.pal), 'ally', 14, 14));
    return { hero: [...new Set(out.hero)], boss: [...new Set(out.boss)], ally: [...new Set(out.ally)], magenta: [...new Set(out.magenta)] };
  }, G);
  ok(mr.magenta.length === 0, 'žádný znak mimo paletu (konec magenta #f0f)', mr.magenta.join(','));
  ok(mr.hero.length === 0, 'hrdina: 20 sloupců × 29 řádků ve všech pózách', mr.hero.join(' | '));
  ok(mr.boss.length === 0, 'bossové: 18 × 24 (mřížky se ve fázi 03 nemění)', mr.boss.join(' | '));
  ok(mr.ally.length === 0, 'parťák: 14 × 14', mr.ally.join(' | '));

  /* ── 2b. stripProp nesmí nechat pahýl po předloktí ───────────────
     Rekvizita (maják / pochodeň / svitek) je ve sloupcích 16–19 a drží ji
     předloktí na řádku 13, sloupce 14–15. V pózách s mečem se rekvizita
     ruší, jenže `stripProp` maže jen sloupce 16–19 — bez druhého kroku
     zůstane po předloktí viset dvoupixelový pahýl vedle těla.

     Měří se JEN na NÁPŘAHU, a to schválně: SEKNUTÍ a STŘELBA kreslí přes
     řádek 13 zbraň (`paste(…, 13, 13, …)`), takže tam pahýl od zbraně
     nerozeznáš — u STŘELBY má dokonce oba znaky 'GG' shodné s předloktím.
     NÁPŘAH na řádek 13 nesahá, takže tam musí být prázdno. Ověřeno
     sabotáží: bez druhého kroku ve `stripProp` tahle kontrola spadne. */
  const stub = await page.evaluate(g_ => {
    const H = window["RPGSpriteWorld" + g_].hero;
    const r13 = (H.grids.windup[13] || '').slice(14, 16).replace(/\./g, '');
    return r13;
  }, G);
  ok(stub === '', 'NÁPŘAH nenechává pahýl po předloktí (řádek 13, sl. 14–15)', stub);


  /* ── 3. kontrast proti pozadí arény ──────────────────────────────── */
  const kon = await page.evaluate(g_ => {
    const RPGSprites9 = window["RPGSprites" + g_], RPGSpriteWorld9 = window["RPGSpriteWorld" + g_];
    const C = RPGSpriteCore, W = RPGSpriteWorld9;
    /* POZADÍ, proti kterému se měří. Dřív tu byl token --g9-bg (#05161c) —
       to bylo ŠPATNĚ. Plátno arény je ze 64 % průhledné (naměřeno), takže
       pod spritem prosvítá CSS gradient .bt-top i s radiálním závojem.
       Nejsvětlejší bod v pásu, kde postavy stojí, vychází na #233856
       (naměřeno se skrytým plátnem). To je nejhorší případ pro tmavé tóny,
       takže se měří proti němu. */
    const BG = '#233856';
    const pal = W.hero.pal, g = W.hero.grids.idle[0];
    const pruhledny = (r, c) => !g[r] || !g[r][c] || g[r][c] === '.';
    let siluetaOK = 0, siluetaCelkem = 0, jednicekNaSiluete = 0;
    for (let r = 0; r < g.length; r++) for (let c = 0; c < g[r].length; c++) {
      const ch = g[r][c]; if (ch === '.') continue;
      const hrana = pruhledny(r - 1, c) || pruhledny(r + 1, c) || pruhledny(r, c - 1) || pruhledny(r, c + 1);
      if (!hrana) continue;
      siluetaCelkem++;
      if (ch === '1') jednicekNaSiluete++;
      /* Silueta podle README: rim se POČÍTÁ (jádro ho dává na osvětlenou
         hranu automaticky). Pozor, tohle pravidlo samo o sobě moc
         nerozlišuje — ověřeno sabotáží: se započítaným rimem projde
         i sprite, kterému ztmavíš celý ramp, protože rim má vysoký
         kontrast z definice. Skutečnou pojistkou je kontrola palety níž. */
      const osvetlena = pruhledny(r - 1, c) || pruhledny(r, c - 1);
      const rim = C.rimColor(W.areas[1].neon);
      const barva = (ch === 'O' || (ch === 'K' && osvetlena)) ? rim : pal[ch];
      if (barva && C.contrast(barva, BG) >= 3.0) siluetaOK++;
    }
    const rimy = Object.keys(W.areas).map(a => ({
      a, k: +C.contrast(C.rimColor(W.areas[a].neon), BG).toFixed(2) }));
    return {
      podil: Math.round(100 * siluetaOK / siluetaCelkem), siluetaCelkem, jednicekNaSiluete,
      zaklad: +C.contrast(pal['3'], BG).toFixed(2),   // jen se vypisuje, neposuzuje
      svetlo: +C.contrast(pal['4'], BG).toFixed(2),
      akcent: +C.contrast(pal['A'], BG).toFixed(2),
      rimy, nejhorsiRim: Math.min(...rimy.map(x => x.k))
    };
  }, G);
  ok(kon.siluetaCelkem > 60, `silueta má dost pixelů k posouzení (${kon.siluetaCelkem})`);
  /* 3.–5. ročník kreslí v aréně vlastní NEPRŮHLEDNÉ pozadí (les, moře, jeskyně), takže #233856 pod postavou nikdy není. Do 21. 12. 2026
     se na to nepřišlo, protože test pro 3.–5. ročník tiše běžel nad devítkou. Měří se proto průměrný (geometrický) kontrast obrysu
     proti barvě pozadí hned vedle něj, v nejhorší ze 7 oblastí; pravidlo „55 % nad 3,0“ platí jen pro tmavou scénu (denní obloha
     mu bere světlý lem). Naměřeno nejhůř (MERENI=1 vypíše): 3. roč. 2,66 · 4. roč. 2,12 · 5. roč. 3,01; hrdina v barvách pozadí 1,01–1,16. */
  if (+G >= 6) ok(kon.podil >= 55, `≥ 55 % siluety má kontrast ≥ 3,0 (${kon.podil} %)`);
  else {
    const vuciScene = splyva => page.evaluate(([n, splyva]) => {
      const C = RPGSpriteCore, W = window['RPGSpriteWorld' + n], B = W.backdrop, w = 359, h = 200, g = W.hero.grids.idle[0], sc = W.hero.scale || 5, out = [];
      const hex = v => '#' + v.map(z => z.toString(16).padStart(2, '0')).join(''), pr = (r, q) => !g[r] || !g[r][q] || g[r][q] === '.';
      let last = 0; g.forEach((r, i) => { if (/[^.]/.test(r)) last = i + 1; });
      /* šířka kresby bosse je u všech stejná; klíče jsou oblasti ('1'), nebo mise ('1-1', 4. a 5. ročník) */
      const x0 = window['RPGSprites' + n].layoutX(w, Object.values(W.bosses.grids)[0][0][0].length).heroX, y0 = 186 - last * sc;
      for (let a = 1; a <= 7; a++) {
        const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
        B.paintStatic(x, { w, h, area: a, neon: W.areas[a].neon, horizon: Math.round(h * B.horizon), ground: 186, rnd: C.srnd(B.seed(a)), now: 0, animOK: false, hd: false, k: 1, rgba: () => '#000' });
        const d = x.getImageData(0, 0, w, h).data, rim = C.rimColor(W.areas[a].neon); let ln = 0, m = 0, pruhl = 0;
        const bod = (r, q) => (Math.max(0, Math.min(h - 1, Math.round(y0 + (r + 0.5) * sc))) * w + Math.max(0, Math.min(w - 1, Math.round(x0 + (q + 0.5) * sc)))) * 4, bg = i => hex([d[i], d[i + 1], d[i + 2]]);
        for (let r = 0; r < g.length; r++) for (let q = 0; q < g[r].length; q++) { const ch = g[r][q]; if (ch === '.') continue;
          const barva = splyva ? bg(bod(r, q)) : (ch === 'O' || (ch === 'K' && (pr(r - 1, q) || pr(r, q - 1)))) ? rim : W.hero.pal[ch]; if (!barva) continue;
          for (const [dr, dq] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) if (pr(r + dr, q + dq)) { const i = bod(r + dr, q + dq); if (d[i + 3] < 255) pruhl++; ln += Math.log(C.contrast(barva, bg(i))); m++; } }
        out.push({ a, k: Math.exp(ln / m), m, pruhl });
      }
      return out;
    }, [G, splyva]);
    const sc = await vuciScene(false), nej = sc.reduce((p, q) => q.k < p.k ? q : p), sab = await vuciScene(true);
    ok(sc.length === 7 && sc.every(x => x.m > 60 && x.pruhl === 0), 'pozadí arény je pod celou postavou neprůhledné (měří se skutečná scéna)', JSON.stringify(sc.map(x => [x.a, x.m, x.pruhl])));
    ok(nej.k >= 2.0, `průměrný kontrast obrysu hrdiny proti skutečné scéně ≥ 2,0 v každé oblasti (nejhůř ${nej.k.toFixed(2)}, oblast ${nej.a})`);
    ok(sab.every(x => x.k < 2.0), 'sabotáž „hrdina v barvách pozadí za sebou“ by neprošla v žádné oblasti', sab.map(x => x.k.toFixed(2)).join(' '));
    if (process.env.MERENI) console.log('  hrdina', sc.map(x => x.k.toFixed(2)).join(' '), '| sabotáž', sab.map(x => x.k.toFixed(2)).join(' '));
  }
  /* Pravidlo „základní tón ≥ 2,0" tu bylo a je ZRUŠENÉ. Proti skutečnému
     pozadí vychází u devítky 1,53 — tedy by padalo na kódu, který je
     v provozu a vypadá dobře. Tón „3" je vnitřní plocha obklopená tónem
     „4" a rimem; kontrast proti pozadí o něm nic neříká. Hodnota se jen
     vypisuje pro přehled (${kon.zaklad}).
     Skutečná pojistka je tahle dvojice — chytí ztmavení rampu bez ohledu
     na tvar siluety. Práh 3,0 NENÍ náhodné číslo: u 8. ročníku má rezervu
     jen 0,25 (naměřeno 3,25), takže kdyby se fialová někdy dolaďovala,
     spadne to tady jako první. */
  ok(kon.svetlo >= 3.0, `světlý tón „4" má kontrast ≥ 3,0 (${kon.svetlo})`);
  ok(kon.akcent >= 3.0, `akcent „A" má kontrast ≥ 3,0 (${kon.akcent})`);
  ok(kon.jednicekNaSiluete === 0,
    'nejtmavší tón „1" NENÍ na siluetě (je to jen vnitřní stín)', String(kon.jednicekNaSiluete));
  ok(kon.nejhorsiRim >= 3.0, `rim light má ve všech 7 oblastech kontrast ≥ 3,0 (nejhorší ${kon.nejhorsiRim})`);

  /* ── 4. skiny z obchodu se musí projevit ─────────────────────────── */
  const sk = await page.evaluate(g_ => {
    const RPGSprites9 = window["RPGSprites" + g_], RPGSpriteWorld9 = window["RPGSpriteWorld" + g_];
    const W = RPGSpriteWorld9, zaklad = W.hero.pal;
    const out = { ids: RPGSprites9.skins(), zmeny: {} };
    out.ids.forEach(id => {
      const s = W.hero.skins[id] || {};
      out.zmeny[id] = Object.keys(s).filter(k => s[k] !== zaklad[k]).length;
    });
    return out;
  }, G);
  ok(sk.ids.length === 5, `obchod nabízí 5 skinů (${sk.ids.length})`);
  const slabe = Object.entries(sk.zmeny).filter(([, n]) => n < 3).map(([k, n]) => `${k}:${n}`);
  ok(slabe.length === 0, 'každý skin mění aspoň 3 znaky palety', slabe.join(', '));

  /* ── 5. drawHeroOn: spodní hrana zůstává, kam ji Věž legend čeká ─── */
  const dh = await page.evaluate(g_ => {
    const RPGSprites9 = window["RPGSprites" + g_], RPGSpriteWorld9 = window["RPGSpriteWorld" + g_];
    const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200;
    const g = cv.getContext('2d');
    RPGSprites9.drawHeroOn(g, 20, 100, 3, 0, false);
    const d = g.getImageData(0, 0, 200, 200).data;
    let nejnizsi = -1;
    for (let y = 199; y >= 0 && nejnizsi < 0; y--)
      for (let x = 0; x < 200; x++) if (d[(y * 200 + x) * 4 + 3] > 0) { nejnizsi = y; break; }
    const H = RPGSprites9.heroSize();
    const pocetPokreslenych = grid => { let e = 0; for (let r = grid.length - 1; r >= 0 && /^\.+$/.test(grid[r]); r--) e++; return grid.length - e; };
    const W = RPGSpriteWorld9;
    return { nejnizsi, ocekavano: 100 + 24 * 3 - 1, painted: H.painted, legacy: H.legacyRows,
             idle0: pocetPokreslenych(W.hero.grids.idle[0]), idle1: pocetPokreslenych(W.hero.grids.idle[1]) };
  }, G);
  ok(Math.abs(dh.nejnizsi - dh.ocekavano) <= 1,
    `drawHeroOn kreslí stejnou spodní hranu jako starý sprite (${dh.nejnizsi} vs ${dh.ocekavano})`);
  ok(dh.idle0 === dh.idle1,
    `oba klidové snímky mají stejně pokreslených řádků (${dh.idle0} / ${dh.idle1}) — jinak hrdina poskakuje`);

  /* ── 5b. drawHeroSkin: hrdina v CIZÍM skinu (spolužák v žebříčku) — pixely jako drawHeroOn po setSkin, skin hráče se nemění ─── */
  const ds = await page.evaluate(g_ => {
    const RPGSprites9 = window["RPGSprites" + g_];
    const kresli = f => { const cv = document.createElement('canvas'); cv.width = 80; cv.height = 120; const g = cv.getContext('2d'); f(g); return g.getImageData(0, 0, 80, 120).data; };
    const stejne = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
    const klice = [null].concat(RPGSprites9.skins());
    const vys = { shoda: [], odlisne: 0, zlata: null, aktivniPo: [] };
    for (const k of klice) {
      RPGSprites9.setSkin(null);
      const cizi = kresli(g => RPGSprites9.drawHeroSkin(g, 10, 100, 2, 0, false, k));      // hráč nemá žádný skin
      RPGSprites9.setSkin(k);
      const vlastni = kresli(g => RPGSprites9.drawHeroOn(g, 10, 100, 2, 0, false));         // referenční cesta: aktivní skin
      vys.shoda.push([k, stejne(cizi, vlastni)]);
      if (k) { const vychozi = kresli(g => { RPGSprites9.setSkin(null); RPGSprites9.drawHeroOn(g, 10, 100, 2, 0, false); }); if (!stejne(cizi, vychozi)) vys.odlisne++; }
    }
    // skin hráče zůstane: hráč má zlatý, kreslí se spolužák v červeném
    RPGSprites9.setSkin('skin-gold');
    const zlatyPred = kresli(g => RPGSprites9.drawHeroOn(g, 10, 100, 2, 0, false));
    kresli(g => RPGSprites9.drawHeroSkin(g, 10, 100, 2, 0, false, 'skin-red'));
    const zlatyPo = kresli(g => RPGSprites9.drawHeroOn(g, 10, 100, 2, 0, false));
    vys.zlata = stejne(zlatyPred, zlatyPo);
    // neznámé hodnoty = výchozí barvy, žádná výjimka
    RPGSprites9.setSkin(null);
    const vych = kresli(g => RPGSprites9.drawHeroOn(g, 10, 100, 2, 0, false));
    vys.divne = ['skin-neexistuje', '__proto__', 'constructor', '', undefined, 5, {}].map(k => { try { return stejne(kresli(g => RPGSprites9.drawHeroSkin(g, 10, 100, 2, 0, false, k)), vych); } catch (e) { return 'výjimka'; } });
    return vys;
  }, G);
  ok(ds.shoda.length === 6 && ds.shoda.every(([, s]) => s), 'drawHeroSkin kreslí stejné pixely jako drawHeroOn po setSkin (výchozí + 5 skinů)', JSON.stringify(ds.shoda));
  ok(ds.odlisne === 5, `každý ze 5 skinů se od výchozích barev liší (${ds.odlisne}/5) — jinak by měřidlo spolužákova skinu nic nerozlišilo`);
  ok(ds.zlata === true, 'kreslení spolužáka v cizím skinu nezmění skin přihlášeného hráče (aktivní skin zůstal)');
  ok(ds.divne.every(v => v === true), 'neznámý skin, __proto__, constructor, prázdný řetězec, undefined, číslo a objekt = výchozí barvy bez výjimky', JSON.stringify(ds.divne));

  /* ── 6. strop částic ─────────────────────────────────────────────── */
  const fx = await page.evaluate(async g_ => {
    const RPGSprites9 = window["RPGSprites" + g_], RPGSpriteWorld9 = window["RPGSpriteWorld" + g_];
    localStorage.clear(); startGame('TEST'); S.tutorialDone = true;
    const ar = AREAS.find(a => a.id === 1); launchBattle(1, ar.missions[0].id);
    await new Promise(r => setTimeout(r, 300));
    let max = 0;
    for (let i = 0; i < 200; i++) { try { RPGSprites9.heroAttack(true); } catch (e) {} max = Math.max(max, RPGSprites9.fxCount()); }
    return { max, cap: RPGSpriteCore.FX_CAP };
  }, G);
  ok(fx.max <= fx.cap, `200 útoků nepřetáhne strop částic (${fx.max} ≤ ${fx.cap})`);

  /* ── 7. veřejné API ──────────────────────────────────────────────── */
  const api = await page.evaluate(g_ => {
    const RPGSprites9 = window["RPGSprites" + g_], RPGSpriteWorld9 = window["RPGSpriteWorld" + g_];
    const chce = ['attach','detach','active','spawn','heroAttack','bossAttack','defeat',
      'setProgress','setHeroHp','drawHeroOn','drawHeroSkin','setSkin','skins','heroSize','fxCount','world','version'];
    return chce.filter(k => !(k in RPGSprites9) || (k !== 'version' && typeof RPGSprites9[k] !== 'function'));
  }, G);
  ok(api.length === 0, 'veřejné API má všech 17 položek', api.join(', '));

  /* ── 8. reduced motion: scéna se nesmí hnout ─────────────────────── */
  /* Pozor na pořadí: předchozí kontrola vypálí 200 útoků a jejich částice
     ještě dobíhají. Kdyby se měřilo hned, hlásil by test pohyb, který
     s reduced-motion nesouvisí. Proto čerstvý boj se zapnutým přepínačem. */
  const rmv = await page.evaluate(async g_ => {
    const RPGSprites9 = window["RPGSprites" + g_], RPGSpriteWorld9 = window["RPGSpriteWorld" + g_];
    document.documentElement.classList.add('reduced-motion');
    try { exitBattle(); } catch (e) {}
    await new Promise(r => setTimeout(r, 400));
    const ar = AREAS.find(a => a.id === 1); launchBattle(1, ar.missions[0].id);
    await new Promise(r => setTimeout(r, 1200));
    const cv = document.querySelector('#s-battle canvas');
    if (!cv) return { chyba: 'plátno arény nenalezeno' };
    const g = cv.getContext('2d');
    const a = g.getImageData(0, 0, cv.width, cv.height).data;
    await new Promise(r => setTimeout(r, 2000));
    const b = g.getImageData(0, 0, cv.width, cv.height).data;
    let odlisnych = 0;
    for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i+1] !== b[i+1] || a[i+2] !== b[i+2]) odlisnych++;
    return { odlisnych, pixelu: a.length / 4 };
  }, G);
  ok(!rmv.chyba, 'plátno arény je k dispozici', rmv.chyba || '');
  ok(rmv.odlisnych === 0,
    `s reduced-motion se scéna po 2 s nezmění ani o pixel (${rmv.odlisnych} z ${rmv.pixelu})`);

  const realne = errs.filter(e => !/ERR_|CERT_|Failed to fetch|supabase|jsdelivr|net::/i.test(e));
  ok(realne.length === 0, 'žádné JS chyby', realne.slice(0, 2).join(' | '));

  await browser.close(); srv.close();
  console.log(`\n  Jádro spritů: ${pass} ✅ / ${fail} ❌\n`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
