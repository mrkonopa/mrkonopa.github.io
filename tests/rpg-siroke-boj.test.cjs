/* ══════════════════════════════════════════════════════════════════════
   Boj a obchod na velké obrazovce (`projects/rpg-siroke.css` + zvětšení arény v `rpg-sprite-core.js`, 7 her).

   Aréna je hlavní obraz souboje, ne náhled v rohu (26. 12. 2026, Vojtova volba „všechno postupně“). Do té doby měl iPad na šířku plátno
   389 × 200 px a přes polovinu okna prázdnou tmu; velkou arénu měl jen monitor od 1400 × 861 px. Teď:
     - iPad na šířku (od 1010 px, výška od 640 px, dva body displeje na px): postavy 1,5× větší, tedy přesně tři body displeje na bod,
     - od 1240 px šířky a 640 px výšky (notebook, monitor, dataprojektor): 2× větší,
     - scéna je na vyšším okně vyšší (`--bt-vyska`, logické px), přibývá obloha; životy a předměty stojí vedle sebe pod arénou,
     - obchod od 900 px na šířku: karty vedle sebe (`auto-fill`, min. 240 px).
   Telefon, tablet na výšku a okna pod těmito mezemi zůstávají beze změny.

   Ověřuje se (rozměry a očekávané zvětšení i výška jsou v PLAN_VELKE):
     1. ZVĚTŠENÍ: plátno je přesně zvětšení × logická šířka a zvětšení × očekávaná výška, bitmapa vychází na CELÉ body displeje,
        logická šířka 340–700 px (rozmístění hrdiny a bosse je navržené pro tuto šířku)
     2. DVA SLOUPCE: aréna vlevo, úloha vpravo (aspoň 390 px; telefon na výšku má 360), mezi nimi mezera ≥ 16 px, začínají u sebe
     3. nic nepřetéká do šířky ani do výšky (stránka se v boji neroluje), ÚTĚK / ÚTOK / NÁPOVĚDA jsou v okně a nic je nezakrývá
        (`elementFromPoint`); životy a předměty jsou celé v okně a nepřekrývají se
     4. SKUTEČNÁ HRA: správná odpověď → ÚTOK (skutečný klik myší) → DÁLE je vidět, jde stisknout a posune úlohu
     5. výkon: bitmapa plátna se nepřepisuje každý snímek (počítá se zápis do `canvas.width`)
     6. BEZE ZMĚNY: okna těsně pod mezemi, 1024×1366 a telefon 390×844 mají rozměry boje i obchodu stejné jako se styly BEZ nových pravidel
        a plátno beze zvětšení (200 px)
     7. OBCHOD: od 900 px na šířku aspoň 3 sloupce karet (od 1366 px aspoň 4), karty se nepřekrývají a nepřetékají
   Sabotáže jsou na konci (server mění soubor až při podání).
   Spusť: node tests/rpg-siroke-boj.test.cjs
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');

let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else { fail++; console.log('  ❌ ' + m + (d ? ' — ' + d : '')); } };

const LAUNCH = { executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' };
/* [šířka, výška, body displeje na px, zvětšení, výška scény, plný průchod hrou]. Všech 7 her: monitor, iPad 10,2" a Air; hranice a ostatní
   rozměry jen ve hrách 3 a 9 (po jedné z každého stupně; styl je sdílený). */
const PLAN_VELKE = [[HRY_VSE(), [[1920, 1080, 1, 2, 330, true], [1080, 730, 2, 1.5, 280, true], [1180, 820, 2, 1.5, 310, false]]],
  [[3, 9], [[1440, 900, 1, 2, 290, false], [2560, 1440, 1, 2, 330, false], [1536, 730, 1.25, 2, 240, false], [1366, 650, 1, 2, 200, false], [1366, 940, 2, 2, 290, false], [1024, 690, 2, 1.5, 240, false], [1010, 640, 2, 1.5, 240, false], [1240, 640, 1, 2, 200, false]]]];
/* Beze změny (těsně pod mezemi): [hry, rozměry, porovnat i obchod]. Obchod se od 900 px NA ŠÍŘKU mění záměrně, takže se porovnává jen na výšku a na telefonu. */
const PLAN_BEZ_ZMENY = [[HRY_VSE(), [[1180, 820, 1]], false], [[3, 9], [[1239, 900, 1], [1400, 639, 1], [1009, 800, 2]], false], [[3, 9], [[1024, 1366, 2], [390, 844, 2]], true]];
function HRY_VSE() { return [3, 4, 5, 6, 7, 8, 9]; }
const CSS = 'rpg-siroke.css', JADRO = 'rpg-sprite-core.js';
const { zaklad } = require('./siroke-zaklad.cjs');
const PODLAHA_VELKE = 463, PODLAHA_BEZ = 38;                               // naměřeno (jedno měření plánu je deterministické, plán je pevný)
const ZNACKA = '/* BOJ na šířku';                                  // od ní dál jsou nová pravidla (boj + obchod)

function server(prepis) {
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json' };
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    const fp = path.normalize(path.join(ROOT, u));
    if (!fp.startsWith(ROOT + path.sep) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end(); }
    let telo = fs.readFileSync(fp), pr = null;
    for (const [k, f] of Object.entries(prepis || {})) if (k === path.basename(fp)) pr = f;
    if (pr) telo = Buffer.from(pr(telo.toString('utf8')));
    r.writeHead(200, { 'content-type': mime[path.extname(fp)] || 'application/octet-stream', 'cache-control': 'no-store' });
    r.end(telo);
  });
  return new Promise(res => srv.listen(0, '127.0.0.1', () => res(srv)));
}
const baseOf = srv => 'http://127.0.0.1:' + srv.address().port;

/* Hra v daném okně: pevné losování (stejné úlohy při každém načtení), čisté textové kolo bez minihry, počítadlo zápisů do plátna arény */
async function otevri(br, base, g, w, h, dsf) {
  const ctx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf || 1, reducedMotion: 'reduce' });
  await ctx.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  await ctx.addInitScript(() => {
    let a = 1234567;
    Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.__cvw = 0;
    const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width');
    Object.defineProperty(HTMLCanvasElement.prototype, 'width', { configurable: true, get() { return d.get.call(this); }, set(v) { if (this.id === 'bt-arena') window.__cvw++; d.set.call(this, v); } });
  });
  const p = await ctx.newPage();
  const chyby = [];
  p.on('pageerror', e => chyby.push(e.message));
  await p.goto(base + '/projects/rpg-mat-' + g + '.html');
  await p.waitForFunction(() => typeof window.startGame === 'function', null, { timeout: 20000 });
  await p.evaluate(() => { document.getElementById('ni').value = 'Vojta'; startGame(); S.tutorialDone = true; go('map'); });
  return { ctx, p, chyby };
}

async function spustBoj(p, ms) {
  await p.evaluate(() => {
    const ar = AREAS[2], mi = ar.missions.find(m => !m.mc) || ar.missions[0];
    launchBattle(ar.id, mi.id);
    const i = BT.tasks.findIndex(t => !isYN(t));
    if (i >= 0) { BT.mini[i] = null; BT.idx = i; renderTask(); }
  });
  await p.waitForTimeout(ms || 1900);                         // vstupní animace boje (700 ms) + dokreslení arény
}

const MER_BOJ = () => {
  const R = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(x => Math.round(x * 10) / 10); };
  const trefa = s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === e || e.contains(t)); };
  const vOkne = s => { const r = R(s); return !!r && r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= innerWidth + 0.5 && r[1] + r[3] <= innerHeight + 0.5; };
  const cv = document.getElementById('bt-arena');
  return {
    zoom: getComputedStyle(document.getElementById('s-battle')).getPropertyValue('--bt-zoom').trim(),
    cv: R('#bt-arena'), bmp: cv ? [cv.width, cv.height] : null, ...(() => { const k = Object.keys(window).find(x => /^RPGSprites\d$/.test(x)), i = k && window[k].hdInfo(); return i ? { lw: i.lw, k: i.k, vh: i.vh } : {}; })(), top: R('#bt-top'), ca: R('#s-battle .bt-col-arena'), ct: R('#s-battle .bt-col-task'),
    hp: R('#player-hp'), veci: R('#items-bar'), prob: R('#bt-prob'), atk: R('#attack-btn'), hint: R('#hint-btn'), esc: R('#s-battle .topnav .btn'),
    sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight,
    aktivni: document.querySelectorAll('.screen.active').length,
    trefy: { atk: trefa('#attack-btn'), hint: trefa('#hint-btn'), esc: trefa('#s-battle .topnav .btn') },
    vOkne: { atk: vOkne('#attack-btn'), hint: vOkne('#hint-btn'), esc: vOkne('#s-battle .topnav .btn') },
  };
};

const MER_OBCHOD = () => {
  go('shop'); renderShop();
  return new Promise(res => setTimeout(() => {
    const k = [...document.querySelectorAll('#s-shop .shop-grid > *')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(x => Math.round(x * 10) / 10); });
    const g = document.querySelector('#s-shop .shop-grid').getBoundingClientRect();
    res({ karty: k, mrizka: [g.left, g.width].map(x => Math.round(x * 10) / 10), sw: document.documentElement.scrollWidth, iw: innerWidth });
  }, 400));
};
const sloupcu = karty => new Set(karty.map(k => Math.round(k[0]))).size;
const prekryv = karty => { for (let i = 0; i < karty.length; i++) for (let j = i + 1; j < karty.length; j++) { const a = karty[i], b = karty[j]; if (a[0] < b[0] + b[2] - 1 && b[0] < a[0] + a[2] - 1 && a[1] < b[1] + b[3] - 1 && b[1] < a[1] + a[3] - 1) return true; } return false; };

/* tři okna naráz: každé měření má vlastní kontext, na pořadí nezáleží (sekvenčně 4 minuty) */
async function soubezne(ukoly) { await Promise.all([0, 1, 2].map(async () => { while (ukoly.length) await ukoly.shift()(); })); }

/* ── velké obrazovky: zvětšení, dva sloupce, ovladače, obchod ── */
async function velke(br, base, plan, f, smyckaBitmapy) {
  let kontrol = 0; const ukoly = [];
  for (const [hry, vel] of plan) for (const g of hry) for (const [w, h, dsf, zv, vys, hra] of vel) ukoly.push(async () => {
    const { ctx, p, chyby } = await otevri(br, base, g, w, h, dsf);
    await spustBoj(p);
    const m = await p.evaluate(MER_BOJ), jm = 'g' + g + ' ' + w + '×' + h + '@' + dsf;
    f(m.zoom === String(zv), jm + ': --bt-zoom je ' + zv, 'je „' + m.zoom + '“'); kontrol++;
    f(!!m.cv && Math.abs(m.cv[2] - zv * m.lw) <= 2 && m.cv[3] === zv * vys && m.vh === vys, jm + ': plátno je přesně zvětšení × logická šířka a výška (' + zv + ' × ' + vys + ')', 'css ' + (m.cv || []).slice(2) + ', logická šířka ' + m.lw + ', výška scény ' + m.vh); kontrol++;
    const nas = m.bmp && m.cv ? m.cv[2] * dsf / m.bmp[0] : 0, n = Math.round(nas);
    f(n >= 1 && (zv !== 1.5 || n === 2) && Math.abs(m.cv[2] * dsf - n * m.bmp[0]) <= 1 && Math.abs(m.cv[3] * dsf - n * m.bmp[1]) <= 1, jm + ': bod bitmapy vychází na celý počet bodů displeje (iPad: poloviční bitmapa, jinak klesne počet snímků)', 'bitmapa ' + m.bmp + ', na displeji ' + nas.toFixed(3) + '×'); kontrol++;
    f(!!m.hp && !!m.veci && m.hp[1] + m.hp[3] <= m.ih && m.veci[1] + m.veci[3] <= m.ih && (m.hp[0] + m.hp[2] <= m.veci[0] + 0.5 || m.hp[1] + m.hp[3] <= m.veci[1] + 0.5), jm + ': životy a předměty jsou celé v okně a nepřekrývají se', 'životy ' + m.hp + ', předměty ' + m.veci); kontrol++;
    f(m.lw >= 340 && m.lw <= 700, jm + ': logická šířka arény je 340–700 px (pro tuto šířku je navržené rozmístění)', 'je ' + m.lw); kontrol++;
    f(!!m.ca && !!m.ct && m.ca[0] + m.ca[2] + 16 <= m.ct[0] + 0.5 && m.ct[2] >= 390 && Math.abs(m.ca[1] - m.ct[1]) <= 30, jm + ': aréna vlevo, úloha vpravo (≥ 390 px), mezera ≥ 16 px, začínají u sebe', 'aréna ' + m.ca + ', úloha ' + m.ct); kontrol++;
    f(m.sw <= m.iw && m.sh <= m.ih + 1, jm + ': boj nepřetéká a nerolují (' + m.sw + '×' + m.sh + ' v ' + m.iw + '×' + m.ih + ')'); kontrol++;
    f(m.aktivni === 1, jm + ': právě jedna aktivní obrazovka', String(m.aktivni)); kontrol++;
    f(m.trefy.atk && m.trefy.hint && m.trefy.esc && m.vOkne.atk && m.vOkne.hint && m.vOkne.esc, jm + ': ÚTĚK, ÚTOK a NÁPOVĚDA jsou v okně a nic je nezakrývá', JSON.stringify(m.trefy) + JSON.stringify(m.vOkne)); kontrol++;

    /* skutečná hra (jen v 1920×1080): správná odpověď → ÚTOK klikem → DÁLE klikem posune úlohu */
    if (hra) {
    const i0 = await p.evaluate(() => BT.idx), odp = await p.evaluate(() => String(BT.tasks[BT.idx].ans));
    await p.fill('#bt-ans', odp);
    let b = await p.locator('#attack-btn').boundingBox();
    await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    const dale = await p.waitForFunction(() => { const n = document.getElementById('next-btn'); return !!n && !!n.offsetParent; }, null, { timeout: 5000 }).then(() => true, () => false);
    f(dale, jm + ': po správné odpovědi a kliknutí na ÚTOK se ukáže DÁLE'); kontrol++;
    if (dale) {
      await p.waitForTimeout(700);                                        // pojistka 400 ms proti dvojitému ťuknutí
      const d = await p.evaluate(() => { const n = document.getElementById('next-btn'), r = n.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { trefa: !!t && (t === n || n.contains(t)), povoleno: !n.disabled, v: r.bottom <= innerHeight + 0.5 && r.top >= 0 }; });
      f(d.trefa && d.povoleno && d.v, jm + ': DÁLE jde stisknout (zásah, povoleno, v okně)', JSON.stringify(d)); kontrol++;
      b = await p.locator('#next-btn').boundingBox();
      await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      const dal = await p.waitForFunction(i => BT.idx > i || !document.getElementById('s-battle').classList.contains('active'), i0, { timeout: 5000 }).then(() => true, () => false);
      f(dal, jm + ': kliknutí na DÁLE posune úlohu'); kontrol++;
    }
    }
    f(chyby.length === 0, jm + ': bez výjimek na stránce', chyby[0]); kontrol++;

    /* výkon: bitmapa se nepřepisuje každý snímek (jen jednou na jedné velikosti) */
    if (smyckaBitmapy && hra) {
      await spustBoj(p);
      const a = await p.evaluate(() => window.__cvw); await p.waitForTimeout(1000); const z = await p.evaluate(() => window.__cvw);
      f(z - a <= 2, jm + ': bitmapa arény se za sekundu přepsala nejvýš 2× (ne každý snímek)', (z - a) + '×'); kontrol++;
    }

    /* obchod */
    const o = await p.evaluate(MER_OBCHOD);
    const sl = sloupcu(o.karty), minSl = w >= 1366 ? 4 : 3;
    f(o.karty.length >= 6 && sl >= minSl && !prekryv(o.karty) && o.sw <= o.iw && Math.min(...o.karty.map(k => k[2])) >= 200, jm + ': obchod má ≥ ' + minSl + ' sloupce karet, karty se nepřekrývají a nepřetékají', sl + ' sloupců, ' + o.karty.length + ' karet, přetečení ' + (o.sw - o.iw)); kontrol++;
    await ctx.close();
  });
  await soubezne(ukoly);
  return kontrol;
}

/* ── beze změny: rozměry boje a obchodu a plátno bez zvětšení jako bez nových pravidel ── */
async function snimek(br, base, g, w, h, sObchodem, dsf) {
  const { ctx, p } = await otevri(br, base, g, w, h, dsf);
  await spustBoj(p, 1100);
  const boj = await p.evaluate(MER_BOJ), obchod = sObchodem ? await p.evaluate(MER_OBCHOD) : null;
  await ctx.close();
  return { boj, obchod };
}
async function bezZmeny(br, srvS, srvPrazdny, plan, f) {
  let kontrol = 0; const ukoly = [];
  for (const [hry, vel, sObchodem] of plan) for (const g of hry) for (const [w, h, dsf] of vel) ukoly.push(async () => {
    const [a, b] = await Promise.all([snimek(br, baseOf(srvS), g, w, h, sObchodem, dsf), snimek(br, baseOf(srvPrazdny), g, w, h, sObchodem, dsf)]), jm = 'g' + g + ' ' + w + '×' + h + '@' + dsf;
    f(JSON.stringify(a.boj) === JSON.stringify(b.boj), jm + ': rozměry boje jsou stejné jako bez nových pravidel', JSON.stringify(a.boj.ca) + ' / ' + JSON.stringify(b.boj.ca) + ' | ' + JSON.stringify(a.boj.cv) + ' / ' + JSON.stringify(b.boj.cv)); kontrol++;
    if (sObchodem) { f(JSON.stringify(a.obchod) === JSON.stringify(b.obchod), jm + ': rozměry obchodu jsou stejné jako bez nových pravidel', sloupcu(a.obchod.karty) + ' vs ' + sloupcu(b.obchod.karty) + ' sloupců'); kontrol++; }
    f(a.boj.zoom === '' && a.boj.cv && Math.abs(a.boj.cv[2] * dsf - a.boj.bmp[0]) <= 1 && a.boj.cv[3] === 200, jm + ': plátno bez zvětšení (css = bitmapa, výška 200)', 'zoom „' + a.boj.zoom + '“, css ' + (a.boj.cv || []).slice(2) + ', bitmapa ' + a.boj.bmp); kontrol++;
  });
  await soubezne(ukoly);
  return kontrol;
}

async function hlavni() {
  const br = await chromium.launch(LAUNCH);
  const srv = await server();
  const bezNovych = s => zaklad(s, ZNACKA);
  const prazdny = await server({ [CSS]: bezNovych });
  const nalezy = [];
  const f = (c, m, d) => { if (!c) nalezy.push(m + (d ? ' — ' + d : '')); };

  console.log('\n── Boj a obchod na velké obrazovce (7 her) ──\n');
  const css0 = fs.readFileSync(path.join(ROOT, 'projects', CSS), 'utf8');
  ok(css0.indexOf(ZNACKA) > 0, 'nová pravidla začínají značkou, kterou test odřezává');
  const k1 = await velke(br, baseOf(srv), PLAN_VELKE, f, true);
  const k2 = await bezZmeny(br, srv, prazdny, PLAN_BEZ_ZMENY, f);
  nalezy.slice(0, 12).forEach(n => console.log('  ⚠ ' + n));
  ok(nalezy.length === 0, 'skutečná hra projde všemi kontrolami', nalezy.slice(0, 4).join(' | '));
  ok(k1 === PODLAHA_VELKE && k2 === PODLAHA_BEZ, 'proběhl očekávaný počet měření', k1 + ' + ' + k2);
  console.log('  skutečná hra: ' + (nalezy.length ? nalezy.length + ' nálezů' : 'bez nálezu') + ' (' + (k1 + k2) + ' kontrol)');
  srv.close(); prazdny.close();

  /* ── sabotáže ── */
  const jadro0 = fs.readFileSync(path.join(ROOT, 'projects', JADRO), 'utf8');
  async function sabotaz(jm, soubor, zmena, rx, co) {
    const orig = soubor === CSS ? css0 : jadro0;
    const nove = zmena(orig), zmeneno = nove !== orig;
    ok(zmeneno, 'sabotáž „' + jm + '“ se aplikovala');
    if (!zmeneno) return;
    const sS = await server({ [soubor]: zmena }), sP = await server({ [CSS]: bezNovych });
    const n = [], ff = (c, m, d) => { if (!c) n.push(m + (d ? ' — ' + d : '')); };
    if (co === 'bez zmeny') await bezZmeny(br, sS, sP, [[[9], [[1400, 639, 1], [1009, 800, 2]], false], [[9], [[1024, 1366, 2]], true]], ff);
    else await velke(br, baseOf(sS), [[[9], co === 'ipad' ? [[1080, 730, 2, 1.5, 280, false]] : co === 'hd' ? [[1366, 940, 2, 2, 290, false]] : [[1920, 1080, 1, 2, 330, true]]]], ff, co === 'vykon');
    ok(n.length > 0 && n.some(t => rx.test(t)), 'sabotáž „' + jm + '“ je chycena', n.length ? n[0] : 'prošla bez nálezu');
    sS.close(); sP.close();
  }
  const sab = [];
  sab.push(() => sabotaz('hranice výšky 640 px pryč', CSS, s => s.replace(/and \(min-height:640px\) and \(orientation:landscape\)/g, 'and (orientation:landscape)'), /rozměry boje jsou stejné/, 'bez zmeny'));
  sab.push(() => sabotaz('hranice šířky 1010 px pryč', CSS, s => s.replace(/min-width:1010px/g, 'min-width:900px'), /rozměry boje jsou stejné/, 'bez zmeny'));
  sab.push(() => sabotaz('zlomkové zvětšení na monitoru', CSS, s => s.replace('--bt-zoom:2;', '--bt-zoom:1.5;'), /--bt-zoom je 2/));
  sab.push(() => sabotaz('monitor bez zvětšení', CSS, s => s.replace('#s-battle{--bt-zoom:2;--bt-vyska:200}', ''), /--bt-zoom je 2/));
  sab.push(() => sabotaz('jeden sloupec', CSS, s => s.replace('#s-battle .bt-cols{display:grid;', '#s-battle .bt-cols{'), /aréna vlevo, úloha vpravo/));
  sab.push(() => sabotaz('jádro bez zvětšení', JADRO, s => s.replace('z: z >= 2 ? 2 :', 'z: z >= 2 ? 1 :'), /zvětšení × logická šířka/));
  sab.push(() => sabotaz('jádro nezná 1,5', JADRO, s => s.replace('(d * 1.5) % 1 === 0', 'false'), /zvětšení × logická šířka/, 'ipad'));
  sab.push(() => sabotaz('jádro nečte výšku scény', JADRO, s => s.replace('h: h > AR.h ?', 'h: h > 9999 ?'), /zvětšení × logická šířka/, 'ipad'));
  sab.push(() => sabotaz('strop tří bodů i pro čtyři (nerovné body)', JADRO, s => s.replace('if (k > 3 && k % 2 === 0)', 'if (false)'), /celý počet bodů displeje/, 'hd'));
  sab.push(() => sabotaz('životy a předměty mimo okno', CSS, s => s.replace('--bt-vyska:280', '--bt-vyska:380'), /výška scény|životy a předměty/, 'ipad'));
  sab.push(() => sabotaz('jádro přepisuje bitmapu každý snímek', JADRO, s => s.replace('HD ? LW !== w ||', 'HD ? LW !== cv.clientWidth ||'), /bitmapa arény se za sekundu/, 'vykon'));
  sab.push(() => sabotaz('obchod dva sloupce', CSS, s => s.replace('repeat(auto-fill,minmax(240px,1fr))', 'repeat(2,1fr)'), /obchod má/));
  sab.push(() => sabotaz('obchod bez orientace', CSS, s => s.replace('@media (min-width:900px) and (orientation:landscape){\n  #s-shop', '@media (min-width:900px){\n  #s-shop'), /rozměry obchodu jsou stejné/, 'bez zmeny'));
  sab.push(() => sabotaz('iPad s plnou bitmapou', JADRO, s => s.replace('if (z === 1.5 && k === 3 &&', 'if (false &&'), /celý počet bodů displeje/, 'ipad'));
  await soubezne(sab);

  await br.close();
  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`);
  process.exit(fail ? 1 : 0);
}
hlavni().catch(e => { console.error(e); process.exit(1); });
