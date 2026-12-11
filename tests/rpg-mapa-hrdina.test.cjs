/* rpg-mapa-hrdina.test.cjs — HRDINA NA MAPĚ her 3.–9. ročníku (rpg-shared.js `mapaHrdina()`, rpg-siroke.css).
   Mapa dřív hrdinu nenesla vůbec (0 plátének, naměřeno na 9. ročníku). Teď: na široké obrazovce (≥ 900 px na šířku a ≥ 640 px na výšku)
   KARTA hrdiny v pravém sloupci nad zkušenostmi — podium se skinem, rámem a aurou, jméno v barvě z obchodu, titul a úroveň; jinde MINI
   HRDINA (poprsí 40 × 36 px) v horní liště, a to od 600 px výš; na telefonu nic a mapa je přesně jako dřív.
   Měří se SKUTEČNĚ VYKRESLENÉ věci, ne to, že funkce proběhla:
     1. široká obrazovka (7 her): karta je vidět, vpravo od oblastí a nad panelem zkušenosti; jméno = S.name (jen textContent, třída jen
        `nm-*`), titul z obchodu (bez titulu se řádek nezobrazí), úroveň ořezaná na 1–9999; hrdina na plátně karty má PIXELY V BARVÁCH
        SKINU z arény dané hry (`HERO_SKINS` přes tests/skiny-zdroj.cjs), jiný skin je jiný obraz, bez skinu žádné barvy skinu; rám je na
        plátně a po vypnutí zmizí; opakované `renderMap()` nic nezdvojí; podvržené jméno, třída a úroveň nic nerozbijí;
     2. REPRO VOJTOVY VÝTKY (11. 12. 2026: „rámeček je tlustej a překrývá hrdinu“): pro KAŽDÝ z rámů z obchodu × každou hru se vyfotí
        hrdina s rámem a bez něj a PORUŠENÝ je každý pixel hrdiny, který rám (okraj, záře, jiskry) změnil — v nové geometrii 0 (naměřeno
        nejvýš 2 úrovně), ve staré (5×, okraj 2) 8–835 pixelů a až 189 úrovní;
     3. rozměry: žádné vodorovné přetečení, tlačítka vidět bez rolování od 640 px na výšku (naměřeno 84 kombinací), hranice 899/900 px
        a 639/640 px, tablet na výšku a nízké okno mají mini hrdinu místo karty;
     4. telefon (< 600 px): karta ani mini hrdina nejsou vidět a rozměry VŠECH prvků mapy jsou stejné jako bez nich (5. ročník na 360 px
        by s mini hrdinou měl horní lištu 155 px místo 71); tablet na výšku: lišta naroste nejvýš o 4 px a LV/XP se nezalomí;
     5. bez modulu rámů se přidá jen mini hrdina a nic nespadne.
   Test se ověřuje sám: sabotáže přepisem odpovědi serveru (soubory se nemění), každá se musí uplatnit (`prepsano > 0`) a shodit aspoň
   jednu kontrolu.
   Spusť: node tests/rpg-mapa-hrdina.test.cjs   (MAPA_LADENI=1 vypíše, které kontroly sabotáže chytily; MAPA_BEZ_SAB=1 přeskočí sabotáže) */
'use strict';
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { skinyZeSpritu } = require('./skiny-zdroj.cjs');
const { nactiPisma } = require('./pisma.cjs');

const ROOT = path.join(__dirname, '..');
const HRY = [3, 4, 5, 6, 7, 8, 9];
const ARENY = {}; HRY.forEach(g => { ARENY[g] = skinyZeSpritu(g); });
const KLICE = ['2', '3', '4', 'A', 'a'];
const SKIN = 'skin-emerald', SKIN2 = 'skin-red';
const barvy = (g, s) => KLICE.map(k => ARENY[g][s][k]);
const RAMY = [...fs.readFileSync(path.join(ROOT, 'projects', 'rpg-wallet.js'), 'utf8').matchAll(/id: '(border-[a-z0-9-]+)'/g)].map(m => m[1]);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const TOL = 5;            // o kolik úrovní (ze 255) se smí pixel hrdiny změnit vlivem rámu; naměřeno v nové geometrii nejvýš 2
const MIN_PIXELU = 20;    // barva skinu se na plátně karty počítá za přítomnou od tohoto počtu pixelů; naměřeno 32–2 240, některé světy ne všechny klíče nepoužívají (akcent a: 0)
const MIN_SOUCET = 1000;  // součet pixelů v barvách skinu na kartě; naměřeno nejméně 2 016 (7. ročník), mini hrdina 5. ročníku má jen poprsí
const pritomne = r => r ? r.n.filter(k => k >= MIN_PIXELU).length : 0, soucet = r => (r ? r.n.reduce((a, b) => a + b, 0) : 0);
const penezenka = (aktivni, navic) => ({ v: 1, credits: 5, cosmetics: { owned: ['theme-default', 'victory-default', SKIN, SKIN2, 'title-mudrc', 'badge-shine'].concat(RAMY, navic || []), active: Object.assign({ theme: 'theme-default', victory: 'victory-default' }, aktivni) }, settings: {}, migrated: {}, absorbed: {}, life: {} });
const PLNY = { skin: SKIN, border: 'border-dragon', badge: 'badge-shine', title: 'title-mudrc' };

let ok = 0, bad = 0, ticho = false;
const t = (c, m) => { if (c) ok++; else { bad++; if (!ticho) console.log('  ❌ ' + m); else if (process.env.MAPA_LADENI) console.log('     · (sabotáž) ' + m.slice(0, 160)); } };

/* prepis: { 'rpg-shared.js': [hledej (text, nebo RegExp bez příznaku g), nahrad] } — odpověď serveru se přepíše; `s.prepsano` počítá, kolikrát se přepis uplatnil */
function server(prepis) {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const fp = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])));
      if (!fp.startsWith(ROOT + path.sep) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end('nf'); }
      r.writeHead(200, { 'content-type': MIME[path.extname(fp)] || 'application/octet-stream' });
      let pr = null;                                                       // hledání porovnáním, ne čtením klíče podle jména ze síťové adresy
      if (prepis) for (const [k, v] of Object.entries(prepis)) if (k === path.basename(fp)) pr = v;
      if (pr) { const x = fs.readFileSync(fp, 'utf8'); if (pr[0] instanceof RegExp ? pr[0].test(x) : x.includes(pr[0])) s.prepsano++; return r.end(x.replace(pr[0], () => pr[1])); }
      fs.createReadStream(fp).pipe(r);
    });
    s.prepsano = 0;
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

/* ── funkce, které běží V PROHLÍŽEČI (Playwright je pošle jako zdroj; nic z Node nepoužívají) ── */
/* počty pixelů přesně v zadaných barvách + otisk (plátno je pixel art bez vyhlazování); barvy z jiného než hrdinova skinu se nepočítají */
const CTI = ([sel, barvy]) => {
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const c = document.querySelector(sel); if (!c) return null;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let h = 2166136261, nepruhledne = 0; for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619) >>> 0; if (i % 4 === 3 && d[i] > 0) nepruhledne++; }
  const n = barvy.map(b => { const [R, G, B] = hex(b); let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === R && d[i + 1] === G && d[i + 2] === B && d[i + 3] === 255) k++; return k; });
  return { hash: h.toString(16), n, w: c.width, h: c.height, nepruhledne };
};
const cti = (pg, sel, b) => pg.evaluate(CTI, [sel, b]);

/* rozměry a stav mapy: všechno, co kontroly potřebují, v jednom průchodu */
const MERENI = () => {
  const q = s => document.querySelector(s);
  const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right, w: b.width, h: b.height }; };
  const viditelne = e => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
  const k = q('#map-hrdina'), mini = q('#map-mini'), nav = q('#s-map .topnav');
  const text = e => (e ? e.textContent : null);
  return {
    karta: viditelne(k), mini: viditelne(mini), kartaR: r(k), miniR: r(mini), nav: r(nav), cip: r(nav && nav.children[1]), banner: r(q('#s-map .map-banner')),
    xp: r(q('#s-map .map-xppanel')), akce: r(q('#s-map .map-actions')), grid: r(q('#map-grid')), wrap: r(q('#s-map .wrap')),
    pocetKaret: document.querySelectorAll('#map-hrdina').length, pocetMini: document.querySelectorAll('#map-mini').length,
    platenKarty: k ? k.querySelectorAll('canvas').length : 0, ramyKarty: k ? k.querySelectorAll('canvas.kos-frame').length : 0,
    jmeno: text(k && k.querySelector('.mh-jmeno')), jmenoTrida: k ? k.querySelector('.mh-jmeno').className : null, jmenoDeti: k ? k.querySelector('.mh-jmeno').children.length : -1,
    titul: text(k && k.querySelector('.mh-titul')), titulZobr: k ? getComputedStyle(k.querySelector('.mh-titul')).display : null, lv: text(k && k.querySelector('.mh-lv')),
    aria: k ? k.getAttribute('aria-hidden') : null, ariaMini: mini ? mini.getAttribute('aria-hidden') : null, ostri: k ? k.querySelectorAll('a,button,input,select,textarea,[tabindex]').length : -1,
    podium: (() => { const pc = k && k.querySelector('canvas:not(.kos-frame)'); return pc ? pc.dataset.podium || null : null; })(),
    jmenoHra: typeof S !== 'undefined' && S ? S.name : null, sw: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight,
    miniW: mini ? mini.width : 0, miniH: mini ? mini.height : 0
  };
};
/* rozměry VŠECH prvků mapy kromě karty a mini hrdiny (aby šlo ověřit, že na telefonu je mapa přesně jako bez nich) */
const OTISK_MAPY = () => Array.from(document.querySelectorAll('#s-map .wrap, #s-map .wrap *')).filter(e => !e.closest('#map-hrdina') && e.id !== 'map-mini')
  .map(e => { const b = e.getBoundingClientRect(); return [e.tagName, e.id, Math.round(b.left * 10) / 10, Math.round(b.top * 10) / 10, Math.round(b.width * 10) / 10, Math.round(b.height * 10) / 10].join(':'); }).join('|');
/* kolik pixelů HRDINY (neprůhledných pixelů sprite) se mezi snímkem s rámem a bez rámu liší o víc než tolerance */
const POROVNEJ = async ([a, b, g, tol]) => {
  const nacti = u => new Promise((hotovo, chyba) => { const i = new Image(); i.onload = () => hotovo(i); i.onerror = () => chyba(new Error('snímek se nenačetl')); i.src = u; });
  const [A, B] = await Promise.all([nacti(a), nacti(b)]);
  const cv = document.createElement('canvas'); cv.width = A.width; cv.height = A.height; const x = cv.getContext('2d', { willReadFrequently: true });
  x.drawImage(A, 0, 0); const da = x.getImageData(0, 0, cv.width, cv.height).data; x.clearRect(0, 0, cv.width, cv.height); x.drawImage(B, 0, 0); const db = x.getImageData(0, 0, cv.width, cv.height).data;
  const S = RPGKosmetika.PODIUM_S, sp = window['RPGSprites' + g];
  const m = document.createElement('canvas'); m.width = A.width; m.height = A.height; const mx = m.getContext('2d', { willReadFrequently: true }); mx.imageSmoothingEnabled = false; sp.drawHeroOn(mx, 0, 0, S, 0, false);
  const dm = mx.getImageData(0, 0, m.width, m.height).data;
  let zmenene = 0, nejvic = 0, hrdina = 0;
  for (let i = 0; i < da.length; i += 4) {
    if (dm[i + 3] === 0) continue; hrdina++;
    const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
    if (d > tol) zmenene++; if (d > nejvic) nejvic = d;
  }
  return { zmenene, nejvic, hrdina, w: A.width, h: A.height };
};

async function otevri(br, base, g, vp, penez, opt, chyby) {
  const ctx = await br.newContext(Object.assign({ viewport: vp }, opt || {}));
  await ctx.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  if (penez) await ctx.addInitScript(p => localStorage.setItem('RPG_HUB_WALLET', JSON.stringify(p)), penez);
  const pg = await ctx.newPage(); pg.setDefaultTimeout(10000);
  pg.on('pageerror', e => chyby.push(g + '. ročník: ' + String(e.message).slice(0, 120)));
  await pg.goto(base + '/projects/rpg-mat-' + g + '.html', { waitUntil: 'load' });
  await pg.waitForFunction(() => typeof startGame === 'function', null, { timeout: 15000 });
  await nactiPisma(pg);
  await pg.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });   // náběhová animace mapy by rozměry při měření posouvala
  await pg.evaluate(() => { document.getElementById('ni').value = 'Tonda'; startGame(); S.tutorialDone = true; S.xp = 640; go('map'); renderMap(); });   // úroveň si hra přepočítá z XP (640 XP = úroveň 7 ve všech sedmi hrách)
  await pg.waitForTimeout(350);
  return { ctx, pg };
}

/* ═══ 1. široká obrazovka: obsah karty, skin, rám, bezpečnost ═══ */
async function siroka(br, base, g, chyby) {
  const { ctx, pg } = await otevri(br, base, g, { width: 1400, height: 900 }, penezenka(PLNY), null, chyby);
  const pre = g + '. ročník, široká: ';
  const m = await pg.evaluate(MERENI);
  t(m.pocetKaret === 1 && m.karta, pre + 'karta hrdiny chybí nebo není vidět (počet ' + m.pocetKaret + ', vidět ' + m.karta + ')');
  if (!m.kartaR) { await ctx.close(); return; }
  t(m.xp && m.grid && m.banner, pre + 'chybí panel zkušeností, mřížka oblastí nebo pruh expedice');
  t(m.kartaR.l >= m.grid.r - 1, pre + 'karta není vpravo od mřížky oblastí (' + Math.round(m.kartaR.l) + ' < ' + Math.round(m.grid.r) + ')');
  t(m.kartaR.t >= m.banner.b - 1, pre + 'karta je nad pruhem expedice');
  t(m.kartaR.b <= m.xp.t + 1, pre + 'karta zasahuje do panelu zkušeností (' + Math.round(m.kartaR.b) + ' > ' + Math.round(m.xp.t) + ')');
  t(m.xp.b <= m.akce.t + 1, pre + 'panel zkušeností zasahuje do tlačítek');
  t(!m.mini, pre + 'mini hrdina se ukazuje i vedle karty');
  t(m.sw <= m.iw, pre + 'vodorovné přetečení (' + m.sw + ' > ' + m.iw + ')');
  t(m.aria === 'true' && m.ostri === 0, pre + 'karta je jen dekorace: aria-hidden=' + m.aria + ', ovladatelných prvků ' + m.ostri);
  t(!!m.jmeno && m.jmeno === m.jmenoHra, pre + 'jméno na kartě „' + m.jmeno + '“ ≠ jméno hrdiny „' + m.jmenoHra + '“');
  t(m.jmenoTrida === 'mh-jmeno nm-shine', pre + 'třída jména „' + m.jmenoTrida + '“ (čekáno barva z obchodu nm-shine)');
  t(m.titul === 'Mudrc' && m.titulZobr !== 'none', pre + 'titul z obchodu „' + m.titul + '“ (' + m.titulZobr + ')');
  t(m.lv === 'LV 7', pre + 'úroveň „' + m.lv + '“ (čekáno LV 7)');
  t(m.podium === '1', pre + 'hrdina na kartě nestojí na podiu');
  t(m.ramyKarty === 1 && m.platenKarty === 2, pre + 'karta má ' + m.platenKarty + ' pláten a ' + m.ramyKarty + ' rámů (čekáno 2 a 1)');

  /* hrdina na plátně karty je v barvách skinu z ARÉNY této hry (ne z kopie) */
  const cv = '#map-hrdina canvas:not(.kos-frame)';
  const s1 = await cti(pg, cv, barvy(g, SKIN));
  t(pritomne(s1) >= 3 && soucet(s1) >= MIN_SOUCET, pre + 'hrdina na kartě nenese barvy skinu ' + SKIN + ' z arény (' + (s1 && s1.n.join('/')) + ' pixelů ramp 2, 3, 4, akcent A, a; čekáno aspoň 3 barvy a součet ≥ ' + MIN_SOUCET + ')');
  const ram1 = await cti(pg, '#map-hrdina canvas.kos-frame', ['#000000']);
  t(ram1 && ram1.nepruhledne > 300, pre + 'plátno rámu je prázdné (' + (ram1 && ram1.nepruhledne) + ' pixelů)');

  /* jiný skin = jiný obraz s jinými barvami; bez skinu žádné barvy skinu; skin zase zpět */
  await pg.evaluate(s => { RPGWallet.activate(s); applyCosmetics(); renderMap(); }, SKIN2);
  const s2 = await cti(pg, cv, barvy(g, SKIN2)), s2zel = await cti(pg, cv, barvy(g, SKIN));
  t(pritomne(s2) >= 3 && soucet(s2) >= MIN_SOUCET && s2zel.hash !== s1.hash, pre + 'po výměně na ' + SKIN2 + ' se karta nezměnila (' + (s2 && s2.n.join('/')) + ')');
  t(s2zel && s2zel.n[2] === 0, pre + 'po výměně skinu zůstaly na kartě barvy původního skinu (' + (s2zel && s2zel.n[2]) + ' pixelů)');
  await pg.evaluate(() => { RPGWallet.deactivate('skin'); applyCosmetics(); renderMap(); });
  const s0 = await cti(pg, cv, barvy(g, SKIN));
  t(s0 && s0.n.slice(0, 3).every(n => n === 0) && s0.hash !== s1.hash, pre + 'bez skinu nese hrdina na kartě barvy skinu (' + (s0 && s0.n.join('/')) + ')');
  await pg.evaluate(s => { RPGWallet.activate(s); applyCosmetics(); renderMap(); }, SKIN);

  /* opakované překreslení mapy nic nezdvojí */
  for (let i = 0; i < 5; i++) await pg.evaluate(() => renderMap());
  const m2 = await pg.evaluate(MERENI);
  t(m2.pocetKaret === 1 && m2.pocetMini === 1 && m2.platenKarty === 2 && m2.ramyKarty === 1, pre + 'po 5× renderMap je karet ' + m2.pocetKaret + ', mini ' + m2.pocetMini + ', pláten ' + m2.platenKarty + ', rámů ' + m2.ramyKarty);

  /* rám a titul se dají vypnout */
  await pg.evaluate(() => { RPGWallet.deactivate('border'); RPGWallet.deactivate('title'); applyCosmetics(); renderMap(); });
  const bezRamu = await cti(pg, '#map-hrdina canvas.kos-frame', ['#000000']);
  const m3 = await pg.evaluate(MERENI);
  t(!bezRamu || bezRamu.nepruhledne === 0, pre + 'po vypnutí rámu zůstaly na plátně pixely (' + (bezRamu && bezRamu.nepruhledne) + ')');
  t(m3.titulZobr === 'none' && m3.titul === '', pre + 'bez titulu se řádek titulu zobrazuje („' + m3.titul + '“, ' + m3.titulZobr + ')');
  t(m3.karta && m3.kartaR.h > 100, pre + 'bez rámu a titulu karta zmizela nebo se zhroutila (' + (m3.kartaR && Math.round(m3.kartaR.h)) + ' px)');

  /* podvržené jméno, třída a úroveň: jen text, žádný prvek, třída jen nm-*, úroveň ořezaná */
  const bez = await pg.evaluate(() => {
    const vys = [];
    S.name = '<img src=x onerror="window.__xss=1">';
    document.getElementById('map-name').classList.add('nm-a"b', 'nm-ok');
    S.level = 'x'; mapaHrdina(); const k = document.querySelector('#map-hrdina');   // přímo: renderMap přepočítá úroveň z XP a v 9. ročníku přes applyCosmetics smaže přidané třídy
    vys.push({ deti: k.querySelector('.mh-jmeno').children.length, text: k.querySelector('.mh-jmeno').textContent, trida: k.querySelector('.mh-jmeno').className, xss: window.__xss || 0, obrazku: document.querySelectorAll('#s-map img').length, lv: k.querySelector('.mh-lv').textContent });
    for (const l of [5.9, -3, 1e12, null]) { S.level = l; mapaHrdina(); vys.push(document.querySelector('#map-hrdina .mh-lv').textContent); }
    return vys;
  });
  t(bez[0].deti === 0 && bez[0].text === '<img src=x onerror="window.__xss=1">' && !bez[0].xss && bez[0].obrazku === 0, pre + 'podvržené jméno se vložilo jako prvek (' + JSON.stringify(bez[0]) + ')');
  t(!/["<>]/.test(bez[0].trida) && /\bnm-ok\b/.test(bez[0].trida), pre + 'třída jména nese cizí znaky nebo ztratila nm-ok: „' + bez[0].trida + '“');
  t(bez[0].lv === 'LV 1' && bez[1] === 'LV 5' && bez[2] === 'LV 1' && bez[3] === 'LV 9999' && bez[4] === 'LV 1', pre + 'úroveň se neořezává na 1–9999: ' + bez[0].lv + ' / ' + bez.slice(1).join(' / ') + ' (čekáno LV 1 / LV 5 / LV 1 / LV 9999 / LV 1)');
  await ctx.close();
}

/* ═══ 2. rámy × hrdina: žádný pixel hrdiny se vlivem rámu nezmění ═══ */
async function zaplaveni(br, base, g, chyby) {
  const { ctx, pg } = await otevri(br, base, g, { width: 1400, height: 900 }, penezenka({ skin: SKIN, border: RAMY[0] }), { deviceScaleFactor: 1 }, chyby);
  const pre = g + '. ročník, rám × hrdina: ';
  await pg.addStyleTag({ content: '#map-hrdina.bez-ramu canvas.kos-frame{display:none!important}' });
  await pg.evaluate(() => { document.documentElement.classList.add('reduced-motion'); applyCosmetics(); renderMap(); });   // klidný stav: žádné jiskry v pohybu
  const ids = await pg.evaluate(() => RPGKosmetika.ids());
  t(JSON.stringify(ids.slice().sort()) === JSON.stringify(RAMY.slice().sort()), pre + 'rámy v modulu (' + ids.length + ') se liší od katalogu v peněžence (' + RAMY.length + ')');
  for (const ram of RAMY) {
    await pg.evaluate(id => { RPGWallet.activate(id); applyCosmetics(); renderMap(); document.getElementById('map-hrdina').classList.remove('bez-ramu'); }, ram);
    await pg.waitForTimeout(120);
    const info = await pg.evaluate(() => {
      const c = document.getElementById('map-hrdina-cv'), b = c.getBoundingClientRect(), S = RPGKosmetika.PODIUM_S, P = RPGKosmetika.PODIUM_PAD;
      return { aktivni: RPGWallet.activeId('border'), clip: { x: Math.round(b.left + P * S), y: Math.round(b.top + P * S), width: Math.round(b.width - 2 * P * S), height: Math.round(b.height - 2 * P * S) } };
    });
    const ramPix = await cti(pg, '#map-hrdina canvas.kos-frame', ['#000000']);
    t(info.aktivni === ram && ramPix && ramPix.nepruhledne > 300, pre + ram + ' se nezapnul nebo má prázdné plátno (aktivní ' + info.aktivni + ', pixelů ' + (ramPix && ramPix.nepruhledne) + ') — kontrola by byla prázdná');
    const a = await pg.screenshot({ clip: info.clip });
    await pg.evaluate(() => document.getElementById('map-hrdina').classList.add('bez-ramu'));
    const skryt = await pg.evaluate(() => getComputedStyle(document.querySelector('#map-hrdina canvas.kos-frame')).display);
    const b = await pg.screenshot({ clip: info.clip });
    t(skryt === 'none', pre + ram + ': rám se pro srovnání nepodařilo skrýt (' + skryt + ')');
    const r = await pg.evaluate(POROVNEJ, ['data:image/png;base64,' + a.toString('base64'), 'data:image/png;base64,' + b.toString('base64'), g, TOL]);
    t(r.hrdina > 2000, pre + ram + ': ve výřezu je jen ' + r.hrdina + ' pixelů hrdiny (kontrola by byla prázdná)');
    t(r.zmenene === 0, pre + ram + ' změnil ' + r.zmenene + ' pixelů hrdiny z ' + r.hrdina + ' (nejvíc o ' + r.nejvic + ' úrovní) — rám nebo jeho záře leží přes postavu');
  }
  await ctx.close();
}

/* ═══ 3. rozměry: přetečení, tlačítka, hranice karty a mini hrdiny ═══ */
async function rozmery(br, base, g, chyby) {
  const pre = g + '. ročník, rozměry: ';
  for (const [w, h, karta, mini] of [
    [1024, 768, true, false], [1180, 820, true, false], [1366, 1024, true, false], [1920, 1080, true, false], [2560, 1300, true, false],
    [900, 700, true, false], [899, 700, false, true], [1366, 640, true, false], [1366, 639, false, true], [900, 600, false, true],
    [1024, 1366, false, true], [820, 1180, false, true], [600, 900, false, true], [599, 900, false, false], [390, 844, false, false]
  ]) {
    const { ctx, pg } = await otevri(br, base, g, { width: w, height: h }, penezenka(PLNY), { hasTouch: true }, chyby);
    const m = await pg.evaluate(MERENI);
    const jm = pre + w + '×' + h + ': ';
    t(m.karta === karta, jm + 'karta ' + (m.karta ? 'je vidět' : 'není vidět') + ', čekáno ' + (karta ? 'vidět' : 'skrytá'));
    t(m.mini === mini, jm + 'mini hrdina ' + (m.mini ? 'je vidět' : 'není vidět') + ', čekáno ' + (mini ? 'vidět' : 'skrytý'));
    t(m.sw <= m.iw, jm + 'vodorovné přetečení (' + m.sw + ' > ' + m.iw + ')');
    if (m.akce && w >= 900 && h >= 640) t(m.akce.b <= m.ih, jm + 'tlačítka končí na ' + Math.round(m.akce.b) + ' px, okno je ' + m.ih + ' px vysoké');
    if (m.mini) t(m.nav && m.miniR.t >= m.nav.t - 1 && m.miniR.b <= m.nav.b + 1 && m.miniR.r <= m.nav.r + 1, jm + 'mini hrdina vyčnívá z horní lišty (' + JSON.stringify(m.miniR && [m.miniR.t, m.miniR.b]) + ' × ' + JSON.stringify(m.nav && [m.nav.t, m.nav.b]) + ')');
    await ctx.close();
  }
}

/* ═══ 4. tablet na výšku a telefon: lišta, LV/XP a „mapa jako dřív“ ═══ */
async function uzke(br, base, g, chyby) {
  const pre = g + '. ročník, ';
  /* tablet na výšku (mini hrdina): lišta naroste nejvýš o 4 px, LV/XP se nezalomí, hrdina je v barvách skinu */
  for (const [w, h] of [[768, 1024], [820, 1180]]) {
    const { ctx, pg } = await otevri(br, base, g, { width: w, height: h }, penezenka(PLNY), { hasTouch: true }, chyby);
    const jm = pre + w + '×' + h + ': ';
    const s = await pg.evaluate(MERENI);
    t(s.mini && !s.karta, jm + 'tablet na výšku nemá mini hrdinu místo karty (mini ' + s.mini + ', karta ' + s.karta + ')');
    t(s.miniW === 40 && s.miniH === 36 && s.ariaMini === 'true', jm + 'mini hrdina má plátno ' + s.miniW + '×' + s.miniH + ', aria-hidden=' + s.ariaMini);
    const pix = await cti(pg, '#map-mini', barvy(g, SKIN));
    t(pix && pix.n.filter(n => n >= 5).length >= 3, jm + 'mini hrdina nenese barvy skinu (' + (pix && pix.n.join('/')) + ')');
    await pg.evaluate(() => { document.getElementById('map-hrdina').remove(); document.getElementById('map-mini').remove(); });
    const b = await pg.evaluate(MERENI);
    t(s.nav.h - b.nav.h <= 4 && s.nav.h - b.nav.h >= 0, jm + 'horní lišta se s mini hrdinou změnila z ' + Math.round(b.nav.h) + ' na ' + Math.round(s.nav.h) + ' px (smí nejvýš o 4)');
    t(Math.abs(s.cip.h - b.cip.h) <= 1, jm + 'LV/XP se s mini hrdinou zalomilo (' + Math.round(b.cip.h) + ' → ' + Math.round(s.cip.h) + ' px)');
    await ctx.close();
  }
  /* telefon: karta ani mini hrdina nejsou vidět a mapa je ROZMĚR PO ROZMĚRU jako bez nich */
  for (const [w, h] of [[360, 740], [390, 844]]) {
    const { ctx, pg } = await otevri(br, base, g, { width: w, height: h }, penezenka(PLNY), { hasTouch: true, isMobile: true }, chyby);
    const jm = pre + w + '×' + h + ' (telefon): ';
    const s = await pg.evaluate(MERENI), s1 = await pg.evaluate(OTISK_MAPY);
    t(!s.karta && !s.mini, jm + 'karta (' + s.karta + ') nebo mini hrdina (' + s.mini + ') je vidět');
    t(s.pocetKaret === 1 && s.pocetMini === 1, jm + 'karta a mini hrdina se vůbec nevytvořily (' + s.pocetKaret + '/' + s.pocetMini + ') — kontrola by byla prázdná');
    await pg.evaluate(() => { document.getElementById('map-hrdina').remove(); document.getElementById('map-mini').remove(); });
    const s2 = await pg.evaluate(OTISK_MAPY);
    t(s1 === s2, jm + 'rozměry prvků mapy se s kartou a mini hrdinou liší od mapy bez nich');
    t(s.sw <= s.iw, jm + 'vodorovné přetečení (' + s.sw + ' > ' + s.iw + ')');
    await ctx.close();
  }
}

/* ═══ 5. bez modulu rámů se přidá jen mini hrdina; bez sprite modulu nic ═══ */
async function bezModulu(br, base, g, chyby) {
  const pre = g + '. ročník, bez modulu rámů: ';
  const s = await server({ ['rpg-mat-' + g + '.html']: [/<script defer src="\.\/rpg-kosmetika\.js\?v=[0-9a-z]+"><\/script>/, ''] });
  const b = 'http://127.0.0.1:' + s.address().port;
  const lokalni = [];
  const wide = await otevri(br, b, g, { width: 1400, height: 900 }, penezenka(PLNY), null, lokalni);
  const m = await wide.pg.evaluate(MERENI);
  t(s.prepsano > 0, pre + 'přepis stránky se neuplatnil (skript modulu v HTML není)');
  t(m.pocetKaret === 0 && m.pocetMini === 1, pre + 'bez modulu rámů má být jen mini hrdina (karet ' + m.pocetKaret + ', mini ' + m.pocetMini + ')');
  t(m.sw <= m.iw && m.akce && m.akce.b <= m.ih, pre + 'rozvržení bez karty je rozbité (přetečení ' + (m.sw - m.iw) + ', tlačítka končí na ' + (m.akce && Math.round(m.akce.b)) + ')');
  await wide.ctx.close();
  const uzky = await otevri(br, b, g, { width: 820, height: 1180 }, penezenka(PLNY), { hasTouch: true }, lokalni);
  const mu = await uzky.pg.evaluate(MERENI);
  t(mu.mini && !mu.karta, pre + 'na tabletu na výšku bez modulu rámů chybí mini hrdina');
  await uzky.ctx.close();
  t(lokalni.length === 0, pre + 'chyby ve stránce: ' + lokalni.join(' | '));
  s.close();
}

/* ═══ celek: která část se pouští (sabotáže pouští jen tu, které se týkají) ═══ */
async function beh(br, base, casti, hry, hryRozmery) {
  const chyby = [];
  for (const g of hry) {
    if (casti.includes('siroka')) await siroka(br, base, g, chyby);
    if (casti.includes('zaplaveni')) await zaplaveni(br, base, g, chyby);
    if (casti.includes('uzke')) await uzke(br, base, g, chyby);
  }
  for (const g of hryRozmery || []) if (casti.includes('rozmery')) await rozmery(br, base, g, chyby);
  t(chyby.length === 0, 'chyby ve stránkách: ' + chyby.slice(0, 3).join(' | '));
}

(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  const t0 = Date.now();
  const s = await server(); const base = 'http://127.0.0.1:' + s.address().port;
  console.log('── Hrdina na mapě: karta, rámy × hrdina, rozměry, telefon ──');
  await beh(br, base, ['siroka', 'zaplaveni', 'uzke', 'rozmery'], HRY, [3, 6, 9]);
  for (const g of [3, 9]) { const chyby = []; await bezModulu(br, base, g, chyby); }
  s.close();
  console.log(`   hotovo za ${Math.round((Date.now() - t0) / 1000)} s: ${ok} ✅, ${bad} ❌`);

  if (!process.env.MAPA_BEZ_SAB) {
    console.log('── Sabotáže: test musí spadnout ──');
    ticho = true;
    const sab = async (nazev, prepis, casti, hry, hryRozmery) => {
      const sv = await server(prepis); const b = 'http://127.0.0.1:' + sv.address().port;
      const o0 = ok, b0 = bad;                                                  // nálezy sabotáže se do součtu nezapočítávají
      ticho = true;
      try { await beh(br, b, casti, hry, hryRozmery); } catch (e) { bad++; if (process.env.MAPA_LADENI) console.log('     · (sabotáž) výjimka: ' + e.message.split('\n')[0]); }
      ticho = false;
      const chyceno = bad - b0; ok = o0; bad = b0; sv.close();
      t(sv.prepsano > 0, 'sabotáž „' + nazev + '“ se neuplatnila (přepis nic nenašel)');
      t(sv.prepsano === 0 || chyceno > 0, 'sabotáž „' + nazev + '“ NEBYLA chycena (' + sv.prepsano + '× uplatněna)');
      if (process.env.MAPA_LADENI) console.log('  ' + nazev + ' — uplatněna ' + sv.prepsano + '×, chyceno ' + chyceno + ' kontrol');
    };
    await sab('bez definice mapaHrdina (karta se nevytvoří)', { 'rpg-shared.js': ['window.mapaHrdina=function mapaHrdina(){', 'window.mapaHrdinaX=function mapaHrdina(){'] }, ['siroka'], [9]);
    await sab('5. ročník: renderMap nevolá mapaHrdina', { 'rpg-mat-5.html': ["if(typeof mapaHrdina==='function')mapaHrdina();", ''] }, ['siroka'], [5]);
    await sab('jméno vložené jako HTML', { 'rpg-shared.js': ["jm.textContent=String(hrac.name||'');", "jm.innerHTML=String(hrac.name||'');"] }, ['siroka'], [8]);
    await sab('třída jména bez ověření', { 'rpg-shared.js': ["filter(c=>/^nm-[a-z-]+$/.test(c))", "filter(c=>true)"] }, ['siroka'], [4]);
    await sab('úroveň bez ořezání', { 'rpg-shared.js': ["Math.max(1,Math.min(9999,Math.floor(Number(hrac.level))||1))", "(hrac.level|0)"] }, ['siroka'], [6]);
    await sab('titul se ukazuje i když žádný není', { 'rpg-shared.js': ["ti.style.display=titul?'':'none'", "ti.style.display=''"] }, ['siroka'], [7]);
    await sab('rám se na kartě nekreslí (podium bez rámu)', { 'rpg-shared.js': ["K.podium(karta.querySelector('canvas'),ram&&K.has(ram)?ram:null)", "K.podium(karta.querySelector('canvas'),null)"] }, ['siroka'], [3]);
    await sab('karta bez pravidla pro řádek v mřížce (spadne do automatického umístění)', { 'rpg-siroke.css': ['#s-map .map-hrdina{grid-row:4}', ''] }, ['siroka', 'rozmery'], [9], [9]);
    await sab('mini hrdina se ukazuje i na telefonu', { 'rpg-siroke.css': ['@media (max-width:599px){.map-mini{display:none}}', ''] }, ['uzke'], [5]);
    await sab('karta se ukazuje i v nízkém okně', { 'rpg-siroke.css': ['@media not all and (min-width:900px) and (min-height:640px) and (orientation:landscape){#s-map .map-hrdina{display:none}}', '@media not all and (min-width:900px) and (orientation:landscape){#s-map .map-hrdina{display:none}}'] }, ['rozmery'], [], [9]);
    await sab('dřívější geometrie podia (5×, okraj 2): rám leží přes hrdinu', { 'rpg-kosmetika.js': ['const PODIUM_S = 4, PODIUM_PAD = 5,', 'const PODIUM_S = 5, PODIUM_PAD = 2,'] }, ['zaplaveni'], [9]);
    await sab('okraj podia 3 místo 5 (záře rámu sahá k hrdinovi)', { 'rpg-kosmetika.js': ['const PODIUM_S = 4, PODIUM_PAD = 5,', 'const PODIUM_S = 4, PODIUM_PAD = 3,'] }, ['zaplaveni'], [3]);
    await sab('mini hrdina se nekreslí', { 'rpg-shared.js': ["x.imageSmoothingEnabled=false;sp.drawHeroOn(x,0,0,2,0,false);}catch(e){}", "x.imageSmoothingEnabled=false;}catch(e){}"] }, ['uzke'], [8]);
  }
  await br.close();
  console.log('\n' + (bad ? '❌' : '✅') + ' Hrdina na mapě: ' + ok + ' ✅, ' + bad + ' ❌');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
