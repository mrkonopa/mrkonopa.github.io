/* ═════════════════════════════════════════════════════════════════════
   Téma a efekt vítězství z obchodu v HUBU (projects/rpg-matematika.html).

   Dřív hub téma i efekty prodával, ale nenačítal `rpg-temata.js` ani `rpg-vitezstvi.js` a nevolal žádné zapojení: koupené téma se v něm
   nijak neprojevilo a v obchodě chyběla tlačítka „▶ NÁHLED 4 s“ a „▶ UKÁZKA“. Teď hub stejně jako hry nastaví `html[data-theme]`
   (barvy panelů, styly v `rpg-wallet.js`) a zapne pixelové pozadí stránky (`canvas[data-tema]`); `hubTema()` se volá po každé změně
   peněženky a po přepnutí snížení pohybu.

   Kontroly (tablet na šířku 1180 × 820 i telefon 390 × 844):
     1. zapojení: moduly jsou načtené; výchozí téma plátno nemá; po aktivaci KAŽDÉHO ze sedmi témat je na stránce právě jedno plátno daného
        tématu (`fixed`, `z-index:-1`, `pointer-events:none`, přes celé okno, nakreslené, v mřížce bodů přes okno nikdy nezachytí dotyk),
        `--panel` a `--gold` se shodují s hrami (tři původní témata) a s `rpg-wallet.js` (čtyři novější), stránka nepřetéká; téma přežije
        znovunačtení stránky; návrat na výchozí téma plátno odstraní; aktivace skutečným kliknutím na kartu v obchodě
     2. ČITELNOST textu — sdílené měřidlo `tema-kontrast-mer.cjs` (jako ve hrách): každý viditelný text hubu (obchod otevřený na záložce
        Téma, rozbalené „atributy, odznaky a nastavení“, tři polohy rolování) proti pozadí tématu a proti přebarveným panelům;
        hlásí se REGRESE od výchozího tématu (text, který tam prošel ≥ 4,5 : 1, velké písmo 3 : 1, a s tématem ne)
     3. obchod, kategorie Téma: u každého tématu s pozadím tlačítko „▶ NÁHLED 4 s“, po kliknutí se téma zapne a po 4 s se vrátí AKTIVNÍ
        téma (i kdyby dítě mezitím aktivovalo jiné); kategorie Vítězství: u každého efektu „▶ UKÁZKA“, po kliknutí plátno efektu
        (`fixed`, `z-index:107`, nechytá dotyk) a nápis „VÍTĚZSTVÍ!“ (fixed, vejde se do okna, třída efektu), po skončení nic nezůstane;
        všech sedm tříd nápisu (vc-cyber … vc-tree) má vlastní styl (jinak by nápis byl holý)
     4. snížený pohyb: přepínač v profilu hubu zastaví pozadí tématu na snímku `STILL` z modulu a po vypnutí se zase hýbe; hub otevřený
        se zapnutým snížením pohybu začne rovnou klidným snímkem
   Sabotáže (každá ověřeně aplikovaná): hub bez modulu témat, bez modulu efektů, bez volání `hubTema()` v `renderGlobalProfile` i v
   `applyHubMotionPref`, peněženka bez tří původních témat, starý světlejší panel Letních vln, nápis bez stylu, plátno nad stránkou,
   náhled s pevným návratem.
   Spusť: node tests/rpg-temata-hub.test.cjs   (HUB_TEMA_LADENI=1 vypíše průběžné údaje)
   ═════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const { nactiPisma } = require('./pisma.cjs');
const { MER, CASY } = require('./tema-kontrast-mer.cjs');
const ROOT = path.join(__dirname, '..');
const LAUNCH = { executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' };
const LADENI = !!process.env.HUB_TEMA_LADENI;

let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else { fail++; console.log('  ❌ ' + m + (d ? ' — ' + d : '')); } };

const TEMATA = ['matrix', 'blood', 'violet', 'space', 'temple', 'vanoce', 'leto'];
const VYHRY = ['victory-cyber', 'victory-neon', 'victory-coins', 'victory-fireworks'];   // legendární bomba a strom se kupují jen za životní úspěch
const TRIDY_NAPISU = ['vc-cyber', 'vc-neon', 'vc-coins', 'vc-fireworks', 'vc-bomb', 'vc-tree'];
const VELIKOSTI = [
  ['tablet', { width: 1180, height: 820 }, { hasTouch: true }],
  ['telefon', { width: 390, height: 844 }, { hasTouch: true, isMobile: true }]
];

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

/* Očekávané barvy tématu: tři původní jsou ve hrách (hub musí vypadat stejně), čtyři novější jen v rpg-wallet.js. */
const ZDROJE = ['rpg-mat-9.html', 'rpg-wallet.js'].map(f => fs.readFileSync(path.join(ROOT, 'projects', f), 'utf8'));
const OCEKAVANE = {};
for (const k of TEMATA) {
  for (const t of ZDROJE) {
    const m = new RegExp('html\\[data-theme="' + k + '"\\]\\{--gold:(#[0-9a-f]{6});--panel:(#[0-9a-f]{6});--panel2:(#[0-9a-f]{6});--blue:(#[0-9a-f]{6})\\}').exec(t);
    if (m) { OCEKAVANE[k] = { gold: m[1], panel: m[2], panel2: m[3], blue: m[4] }; break; }
  }
}

const STAV_PLATNA = () => {
  const cv = Array.from(document.querySelectorAll('canvas[data-tema]'));
  const o = { n: cv.length, tema: cv[0] ? cv[0].dataset.tema : null, html: document.documentElement.dataset.theme || '' };
  if (cv[0]) {
    const c = cv[0], cs = getComputedStyle(c), r = c.getBoundingClientRect();
    o.css = cs.position + '/' + cs.zIndex + '/' + cs.pointerEvents;
    o.sirka = r.width; o.vyska = r.height; o.okno = innerWidth + 'x' + innerHeight;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let nenul = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 0) nenul++;
    o.kresleno = nenul / (d.length / 4);
    o.zasah = 0;
    for (let x = 0.03; x < 1; x += 0.1) for (let y = 0.04; y < 1; y += 0.12) { if (document.elementFromPoint(innerWidth * x, innerHeight * y) === c) o.zasah++; }
  }
  return o;
};
const BARVY = () => { const rs = getComputedStyle(document.documentElement); return { gold: rs.getPropertyValue('--gold').trim(), panel: rs.getPropertyValue('--panel').trim(), panel2: rs.getPropertyValue('--panel2').trim(), blue: rs.getPropertyValue('--blue').trim(), sw: document.documentElement.scrollWidth }; };

async function otevri(br, base, V, o) {
  o = o || {};
  const [jm, vp, opt] = V;
  const ctx = await br.newContext(Object.assign({ viewport: vp }, opt));
  await ctx.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  await ctx.addInitScript(([vlastnosti, vlastni]) => {
    if (sessionStorage.getItem('seed')) return;   // znovunačtení nesmí přepsat to, co stránka mezitím uložila
    sessionStorage.setItem('seed', '1');
    const own = ['theme-default', 'victory-default', 'skin-emerald'].concat(vlastni.temata.map(t => 'theme-' + t), vlastni.vyhry);
    localStorage.setItem('RPG_HUB_WALLET', JSON.stringify({ v: 1, credits: 9000, cosmetics: { owned: own, active: { border: null, badge: null, theme: vlastni.aktivni || 'theme-default', victory: 'victory-default', skin: 'skin-emerald' } }, settings: vlastnosti, migrated: {}, absorbed: {}, life: {} }));
    localStorage.setItem('RPG_MAT_9', JSON.stringify({ name: 'TONDA', xp: 640, level: 7, attrs: { calc: 40, geo: 22, anal: 31, craft: 18 }, done: {}, inv: [] }));
    localStorage.setItem('RPG_MAT_6', JSON.stringify({ name: 'TONDA', xp: 120, level: 3, attrs: { calc: 10, geo: 12, anal: 11, craft: 8 }, done: {}, inv: [] }));
  }, [o.nastaveni || {}, { temata: TEMATA, vyhry: VYHRY, aktivni: o.aktivni || null }]);
  const page = await ctx.newPage();
  const chyby = []; page.on('pageerror', e => chyby.push(e.message));
  await page.goto(base + '/projects/rpg-matematika.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof renderGlobalProfile === 'function' && !!document.getElementById('gp-credits') && document.getElementById('gp-credits').textContent !== '', null, { timeout: 15000 });
  await nactiPisma(page);
  await page.waitForTimeout(250);
  return { ctx, page, chyby, jm, vp };
}
const OTEVRI_OBCHOD = k => { const b = document.getElementById('gp-shop-btn'); if (!document.getElementById('shop').classList.contains('open')) b.click(); const t = [...document.querySelectorAll('.shop-tab')].find(x => x.getAttribute('onclick').includes("'" + k + "'")); t.click(); };

/* ── 1. zapojení ── */
async function proverZapojeni(br, base, V, o) {
  o = Object.assign({ temata: TEMATA, trvani: true }, o || {});
  const nalezy = []; let kontrol = 0;
  const { ctx, page, chyby, jm, vp } = await otevri(br, base, V);
  const c = (cond, text) => { kontrol++; if (!cond) nalezy.push(jm + ': ' + text); };
  c(await page.evaluate(() => !!window.RPGTemata && !!window.RPGVitezstvi), 'moduly RPGTemata a RPGVitezstvi se v hubu nenačetly');
  const s0 = await page.evaluate(STAV_PLATNA);
  c(s0.n === 0 && s0.html === '', 'výchozí téma má plátno nebo data-theme (' + s0.n + ', „' + s0.html + '“)');
  for (const k of o.temata) {
    await page.evaluate(k => activateItem('theme-' + k), k);
    await page.waitForTimeout(220);
    const s = await page.evaluate(STAV_PLATNA);
    c(s.n === 1 && s.tema === k && s.html === k, k + ': plátno tématu není právě jedno (n=' + s.n + ', tema=' + s.tema + ', html=' + s.html + ')');
    if (s.n === 1) {
      c(s.css === 'fixed/-1/none', k + ': plátno má styl ' + s.css + ' (chci fixed/-1/none)');
      c(Math.abs(s.sirka - parseInt(s.okno, 10)) <= 1 && Math.abs(s.vyska - parseInt(s.okno.split('x')[1], 10)) <= 1, k + ': plátno ' + s.sirka + 'x' + s.vyska + ' nekryje okno ' + s.okno);
      c(s.kresleno > 0.9, k + ': plátno je skoro prázdné (' + (s.kresleno * 100).toFixed(0) + ' % nakresleno)');
      c(s.zasah === 0, k + ': plátno chytá zásah (' + s.zasah + ' bodů v mřížce)');
    }
    const b = await page.evaluate(BARVY), e = OCEKAVANE[k];
    c(!!e, k + ': v hrách ani v peněžence není styl tématu (test nemá s čím srovnat)');
    if (e) c(b.gold === e.gold && b.panel === e.panel && b.panel2 === e.panel2 && b.blue === e.blue, k + ': barvy panelů v hubu ' + JSON.stringify([b.gold, b.panel, b.panel2, b.blue]) + ' nejsou podle tématu ' + JSON.stringify([e.gold, e.panel, e.panel2, e.blue]));
    c(b.sw <= vp.width, k + ': stránka vodorovně přetéká (' + b.sw + ' > ' + vp.width + ')');
  }
  if (o.trvani) {
    /* téma přežije znovunačtení (první vykreslení hubu) a skutečné kliknutí na kartu v obchodě téma zapne */
    await page.evaluate(() => activateItem('theme-space'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof renderGlobalProfile === 'function' && document.getElementById('gp-credits').textContent !== '', null, { timeout: 15000 });
    await page.waitForTimeout(300);
    const sp = await page.evaluate(STAV_PLATNA);
    c(sp.n === 1 && sp.tema === 'space' && sp.html === 'space', 'po znovunačtení hubu se aktivní téma nezapnulo (' + JSON.stringify([sp.n, sp.tema, sp.html]) + ')');
    await page.evaluate(OTEVRI_OBCHOD, 'theme');
    await page.waitForTimeout(250);
    await page.click('#shop-grid button[onclick*="activateItem(\'theme-matrix\')"]');
    await page.waitForTimeout(250);
    const sm = await page.evaluate(STAV_PLATNA);
    c(sm.n === 1 && sm.tema === 'matrix', 'kliknutí na kartu tématu v obchodě téma nezapnulo (' + JSON.stringify([sm.n, sm.tema]) + ')');
    await page.evaluate(() => activateItem('theme-default'));
    await page.waitForTimeout(250);
    const sd = await page.evaluate(STAV_PLATNA);
    c(sd.n === 0 && sd.html === '', 'po návratu na výchozí téma zůstalo plátno nebo data-theme (' + sd.n + ', „' + sd.html + '“)');
  }
  c(chyby.length === 0, 'chyby stránky: ' + chyby.slice(0, 2).join(' | '));
  await ctx.close();
  return { nalezy, kontrol };
}

/* ── 2. čitelnost textu ── */
async function proverKontrast(br, base, V, o) {
  o = Object.assign({ temata: TEMATA, polohy: [0, 0.5, 1] }, o || {});
  const nalezy = []; let kontrol = 0, mereno = 0, plnych = 0;
  const { ctx, page, chyby, jm } = await otevri(br, base, V);
  const c = (cond, text) => { kontrol++; if (!cond) nalezy.push(jm + ': ' + text); };
  await page.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); });
  await page.evaluate(OTEVRI_OBCHOD, 'theme');
  await page.waitForTimeout(400);
  const vyska = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (const pos of o.polohy) {
    await page.evaluate(() => activateItem('theme-default'));
    await page.evaluate(y => window.scrollTo(0, y), Math.round(vyska * pos)); await page.waitForTimeout(150);
    const m0 = await page.evaluate(MER, { key: '', casy: CASY });
    for (const k of o.temata) {
      await page.evaluate(k => activateItem('theme-' + k), k);
      await page.evaluate(y => window.scrollTo(0, y), Math.round(vyska * pos)); await page.waitForTimeout(120);
      const m = await page.evaluate(MER, { key: k, casy: CASY });
      mereno += m.mereno; plnych += m.plny;
      for (const [kl, e] of Object.entries(m.prvky)) {
        const prah = e.velky ? 3 : 4.5, d = m0.prvky[kl];
        if (e.c < prah && (!d || d.c >= prah)) c(false, 'poloha ' + pos + ' ' + k + ': text „' + kl.split('|')[1] + '“ (' + kl.split('|')[0] + ') má kontrast ' + e.c + ' proti ' + (d ? d.c : 'neměřeno') + ' ve výchozím (práh ' + prah + ')');
        else kontrol++;
      }
    }
  }
  /* podlahy z měření (63 textů přímo na pozadí tématu a 3 024 na panelech na jeden rozměr): měřidlo, které nic neměří, nic neřekne */
  if (o.polohy.length === 3 && o.temata.length === TEMATA.length) {
    c(mereno >= 50, 'měřidlo změřilo jen ' + mereno + ' textů přímo na pozadí tématu (čekám přes 50)');
    c(plnych >= 2400, 'měřidlo změřilo jen ' + plnych + ' textů na panelech (čekám přes 2 400)');
  }
  if (LADENI) console.log('   ' + jm + ': kontrast změřeno ' + mereno + ' textů na pozadí, ' + plnych + ' na panelech');
  c(chyby.length === 0, 'chyby stránky: ' + chyby.slice(0, 2).join(' | '));
  await ctx.close();
  return { nalezy, kontrol };
}

/* ── 2b. text při posouvání projede přes KAŽDÉ místo pozadí (25. 12. 2026) ──
   Tři polohy výše jsou vzorek: měřidlo text mimo okno promítne podle zbytku po dělení výškou okna, takže stačilo, aby se panel odznaků
   o pár px zvětšil, a „← zpět na projekty“ se změřil zrovna nad vánočním řetězem (3,94 : 1; na CI padlo, jinde ne). Proto 40 poloh po celé výšce okna. */
async function proverPosuv(br, base, V, o) {
  o = Object.assign({ temata: TEMATA }, o || {}); const nalezy = []; let kontrol = 0;
  const { ctx, page, jm } = await otevri(br, base, V), H = await page.evaluate(() => innerHeight);
  await page.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); });
  for (const k of o.temata) { await page.evaluate(k => activateItem('theme-' + k), k); const zle = {}; let mereno = 0;
    for (let i = 0; i < 40; i++) { await page.evaluate(y => window.scrollTo(0, y), Math.round(i * H / 40)); const m = await page.evaluate(MER, { key: k, casy: CASY }); mereno += m.mereno;
      for (const [kl, e] of Object.entries(m.prvky)) if (!e.plny && e.c < (e.velky ? 3 : 4.5)) zle[kl] = Math.min(zle[kl] || 9, e.c); }
    kontrol++; if (Object.keys(zle).length || mereno < 80) nalezy.push(jm + ': posun ' + k + ': ve 40 polohách slabý kontrast ' + JSON.stringify(zle) + ' (měřeno ' + mereno + ')'); }
  await ctx.close(); return { nalezy, kontrol };
}

/* ── 3. obchod: náhled tématu a ukázka efektu ── */
async function proverObchod(br, base, V, o) {
  o = Object.assign({ cas: true, vitezstvi: true, napisy: true }, o || {});
  const nalezy = []; let kontrol = 0;
  const { ctx, page, chyby, jm, vp } = await otevri(br, base, V);
  const c = (cond, text) => { kontrol++; if (!cond) nalezy.push(jm + ' (obchod): ' + text); };
  const stav = () => page.evaluate(() => ({ tema: document.documentElement.dataset.theme || '', plat: (document.querySelector('canvas[data-tema]') || {}).dataset ? document.querySelector('canvas[data-tema]').dataset.tema : null }));
  await page.evaluate(OTEVRI_OBCHOD, 'theme');
  await page.waitForTimeout(300);
  const tl = await page.evaluate(() => ({ pocet: document.querySelectorAll('#shop-grid .kos-nahled').length, ocek: RPGWallet.items().filter(i => i.cat === 'theme' && i.cssKey && window.RPGTemata && RPGTemata.hasPage(i.cssKey)).length, texty: Array.from(document.querySelectorAll('#shop-grid .kos-nahled')).map(b => b.textContent) }));
  c(tl.pocet === tl.ocek && tl.pocet >= 5, 'tlačítek náhledu je ' + tl.pocet + ' (čekám ' + tl.ocek + ', aspoň 5)');
  c(tl.texty.every(t => /NÁHLED/.test(t)), 'text tlačítka náhledu: ' + tl.texty[0]);
  if (o.cas && tl.pocet) {
    await page.evaluate(() => { const b = document.querySelectorAll('#shop-grid .kos-nahled'); b[b.length - 1].click(); });
    await page.waitForTimeout(150);
    const s1 = await stav();
    c(!!s1.tema && s1.plat === s1.tema, 'po kliknutí na náhled se téma nezapnulo (' + JSON.stringify(s1) + ')');
    /* dítě mezitím aktivuje jiné téma → po 4 s se nesmí vrátit původní */
    await page.evaluate(() => activateItem('theme-matrix'));
    await page.waitForTimeout(4300);
    const s2 = await stav();
    c(s2.tema === 'matrix' && s2.plat === 'matrix', 'po náhledu se vrátilo zastaralé téma (' + JSON.stringify(s2) + ', čekám matrix)');
    await page.evaluate(() => activateItem('theme-default'));
    await page.evaluate(OTEVRI_OBCHOD, 'theme');
    await page.evaluate(() => document.querySelectorAll('#shop-grid .kos-nahled')[0].click());
    await page.waitForTimeout(4400);
    const s3 = await stav();
    c(s3.tema === '' && s3.plat === null, 'po 4 s se nevrátilo výchozí téma (' + JSON.stringify(s3) + ')');
  }
  if (o.vitezstvi) {
    await page.evaluate(OTEVRI_OBCHOD, 'victory');
    await page.waitForTimeout(300);
    const uk = await page.evaluate(() => ({ pocet: document.querySelectorAll('#shop-grid .kos-uk').length, ocek: RPGWallet.items().filter(i => i.cat === 'victory' && window.RPGVitezstvi && RPGVitezstvi.META[i.id]).length, ids: RPGWallet.items().filter(i => i.cat === 'victory' && window.RPGVitezstvi && RPGVitezstvi.META[i.id]).map(i => ({ id: i.id, css: i.cssKey })) }));
    c(uk.pocet === uk.ocek && uk.pocet >= 5, 'tlačítek ukázky je ' + uk.pocet + ' (čekám ' + uk.ocek + ', aspoň 5)');
    for (let i = 0; i < uk.pocet; i++) {
      await page.evaluate(i => document.querySelectorAll('#shop-grid .kos-uk')[i].click(), i);
      await page.waitForTimeout(380);
      const e = await page.evaluate(() => {
        const cv = Array.from(document.querySelectorAll('canvas[data-vitezstvi]')), b = Array.from(document.querySelectorAll('.victory-banner'));
        const o = { cv: cv.length, id: cv[0] ? cv[0].dataset.vitezstvi : null, nb: b.length };
        if (cv[0]) { const cs = getComputedStyle(cv[0]), r = cv[0].getBoundingClientRect(); o.css = cs.position + '/' + cs.zIndex + '/' + cs.pointerEvents; o.sirka = r.width; o.vyska = r.height; o.okno = innerWidth + 'x' + innerHeight; }
        if (b[0]) { const cs = getComputedStyle(b[0]); o.bcss = cs.position + '/' + cs.zIndex + '/' + cs.pointerEvents; o.tridy = b[0].className; o.text = b[0].textContent; o.sirkaNapisu = b[0].offsetWidth; o.stin = cs.textShadow; }
        return o;
      });
      const it = uk.ids[i];
      c(e.cv === 1 && e.id === it.id, it.id + ': plátno efektu není právě jedno nebo je jiné (' + e.cv + ', ' + e.id + ')');
      if (e.cv === 1) {
        c(e.css === 'fixed/107/none', it.id + ': plátno efektu má styl ' + e.css + ' (chci fixed/107/none)');
        c(Math.abs(e.sirka - parseInt(e.okno, 10)) <= 1, it.id + ': plátno efektu ' + e.sirka + ' px nekryje okno ' + e.okno);
      }
      c(e.nb === 1 && /VÍTĚZSTVÍ/.test(e.text || ''), it.id + ': nápis „VÍTĚZSTVÍ!“ není právě jeden (' + e.nb + ')');
      if (e.nb === 1) {
        c(e.bcss === 'fixed/108/none', it.id + ': nápis má styl ' + e.bcss + ' (chci fixed/108/none, tedy bez stylu v hubu)');
        c(!it.css || e.tridy.split(/\s+/).includes(it.css), it.id + ': nápis nemá třídu efektu ' + it.css + ' (' + e.tridy + ')');
        c(e.sirkaNapisu * 1.15 <= vp.width - 8, it.id + ': nápis široký ' + e.sirkaNapisu + ' px se při zvětšení na 115 % nevejde do okna ' + vp.width + ' px');
      }
    }
    /* po skončení poslední ukázky nesmí na stránce nic zůstat */
    const dur = await page.evaluate(() => (window.RPGVitezstvi ? Math.max(...Object.values(RPGVitezstvi.META).map(m => m.dur)) : 0));
    await page.waitForTimeout(dur + 1000);
    const zbytek = await page.evaluate(() => document.querySelectorAll('canvas[data-vitezstvi], .victory-banner').length);
    c(zbytek === 0, 'po skončení efektu zůstalo na stránce ' + zbytek + ' prvků (plátno nebo nápis)');
  }
  if (o.napisy) {
    /* každá třída nápisu musí mít vlastní styl: bez něj by se nápis efektu nelišil od nápisu výchozího */
    const st = await page.evaluate(tridy => {
      const v = t => { const b = document.createElement('div'); b.className = 'victory-banner' + (t ? ' ' + t : ''); b.textContent = 'x'; document.body.appendChild(b); const cs = getComputedStyle(b), r = cs.textShadow + '|' + cs.color; b.remove(); return r; };
      const zaklad = v(''); const o = {}; for (const t of tridy) o[t] = v(t) !== zaklad; return o;
    }, TRIDY_NAPISU);
    for (const t of TRIDY_NAPISU) c(st[t], 'třída nápisu ' + t + ' nemá v hubu vlastní styl');
  }
  c(chyby.length === 0, 'chyby stránky: ' + chyby.slice(0, 2).join(' | '));
  await ctx.close();
  return { nalezy, kontrol };
}

/* ── 4. snížený pohyb ── */
async function proverPohyb(br, base, V) {
  const nalezy = []; let kontrol = 0;
  const { ctx, page, chyby, jm } = await otevri(br, base, V, { aktivni: 'theme-matrix' });
  const c = (cond, text) => { kontrol++; if (!cond) nalezy.push(jm + ' (pohyb): ' + text); };
  const vzorek = () => page.evaluate(() => { const cv = document.querySelector('canvas[data-tema]'); if (!cv) return null; const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let h = 0; for (let i = 0; i < d.length; i += 7) h = (Math.imul(h, 31) + d[i]) | 0; return h; });
  const jeSTILL = () => page.evaluate(() => { const cv = document.querySelector('canvas[data-tema]'); if (!cv) return null; const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const x = o.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, o.width, o.height); RPGTemata.frame(x, cv.dataset.tema, RPGTemata.STILL, o.width, o.height); const a = o.getContext('2d').getImageData(0, 0, o.width, o.height).data, b = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let r = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) r++; return r; });
  const a1 = await vzorek(); await page.waitForTimeout(600); const a2 = await vzorek();
  c(a1 !== null && a1 !== a2, 'bez snížení pohybu se pozadí tématu nehýbe');
  await page.evaluate(() => { document.getElementById('gp-more').open = true; });
  await page.check('#gp-vfx');
  await page.waitForTimeout(400);
  const b1 = await vzorek(); await page.waitForTimeout(600); const b2 = await vzorek();
  c(b1 !== null && b1 === b2, 'po zapnutí snížení pohybu se pozadí tématu pořád hýbe');
  const rozdil = await jeSTILL();
  c(rozdil === 0, 'klidné pozadí není snímek STILL z modulu (' + rozdil + ' hodnot se liší)');
  await page.uncheck('#gp-vfx');
  await page.waitForTimeout(400);
  const d1 = await vzorek(); await page.waitForTimeout(600); const d2 = await vzorek();
  c(d1 !== d2, 'po vypnutí snížení pohybu se pozadí tématu nerozhýbalo');
  c(chyby.length === 0, 'chyby stránky: ' + chyby.slice(0, 2).join(' | '));
  await ctx.close();
  /* hub otevřený se zapnutým snížením pohybu začne klidným snímkem (pořadí: nejdřív se vykreslí profil, pak se nastaví třída) */
  const k2 = await otevri(br, base, V, { aktivni: 'theme-matrix', nastaveni: { reducedMotion: true } });
  const e1 = await k2.page.evaluate(() => { const cv = document.querySelector('canvas[data-tema]'); if (!cv) return null; const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let h = 0; for (let i = 0; i < d.length; i += 7) h = (Math.imul(h, 31) + d[i]) | 0; return h; });
  await k2.page.waitForTimeout(700);
  const e2 = await k2.page.evaluate(() => { const cv = document.querySelector('canvas[data-tema]'); if (!cv) return null; const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let h = 0; for (let i = 0; i < d.length; i += 7) h = (Math.imul(h, 31) + d[i]) | 0; return h; });
  kontrol++; if (!(e1 !== null && e1 === e2)) nalezy.push(jm + ' (pohyb): hub otevřený se sníženým pohybem má pozadí tématu v pohybu');
  await k2.ctx.close();
  return { nalezy, kontrol };
}

(async () => {
  const br = await chromium.launch(LAUNCH);
  const t0 = Date.now();
  const srv = await server();
  const base = 'http://127.0.0.1:' + srv.address().port;
  console.log('\n── Téma a efekt vítězství v hubu ──\n');
  ok(Object.keys(OCEKAVANE).length === TEMATA.length, 'test nenašel styl všech sedmi témat (' + Object.keys(OCEKAVANE).join(',') + ')');
  let celkem = 0;
  for (const V of VELIKOSTI) {
    const tv = Date.now();
    for (const f of [proverZapojeni, proverKontrast, proverPosuv, proverObchod, proverPohyb]) {
      const r = await f(br, base, V); celkem += r.kontrol;
      r.nalezy.forEach(n => ok(false, n)); pass += r.kontrol - r.nalezy.length;
    }
    console.log('  ' + V[0] + ': hotovo za ' + ((Date.now() - tv) / 1000).toFixed(0) + ' s');
  }
  srv.close();
  ok(celkem >= 3000, 'počet kontrol je podezřele nízký (' + celkem + ')');

  /* ── sabotáže: každá musí být ověřeně aplikovaná a musí ji chytit právě odpovídající kontrola ── */
  async function sab(jmeno, soubor, zmena, hledane, jak) {
    const orig = fs.readFileSync(path.join(ROOT, 'projects', soubor), 'utf8');
    if (zmena(orig) === orig) { ok(false, 'sabotáž „' + jmeno + '“ se neaplikovala'); return; }
    const s = await server({ [soubor]: zmena });
    const b = 'http://127.0.0.1:' + s.address().port;
    let n = [];
    for (const [f, o, V] of jak) n = n.concat((await f(br, b, V || VELIKOSTI[0], o)).nalezy);
    s.close();
    if (LADENI) console.log('   sabotáž „' + jmeno + '“ → ' + n.length + ' nálezů, např.: ' + (n.find(t => hledane.test(t)) || n[0] || '—').slice(0, 170));
    ok(n.length > 0 && n.some(t => hledane.test(t)), 'sabotáž „' + jmeno + '“ je chycena', n.length ? n[0] : 'prošla bez nálezu');
  }
  const kratce = { temata: ['matrix', 'leto'], trvani: false };
  await sab('hub bez modulu témat', 'rpg-matematika.html', t => t.replace(/<script src="\.\/rpg-temata\.js\?v=\d+"><\/script>\n/, ''), /nenačetly|plátno tématu není/, [[proverZapojeni, kratce]]);
  await sab('hub bez modulu efektů', 'rpg-matematika.html', t => t.replace(/<script src="\.\/rpg-vitezstvi\.js\?v=\d+"><\/script>\n/, ''), /nenačetly|tlačítek ukázky/, [[proverObchod, { cas: false, napisy: false }]]);
  await sab('renderGlobalProfile nevolá hubTema', 'rpg-matematika.html', t => t.replace('paintAvatars();\n // téma z obchodu: barvy panelů a pixelové pozadí stránky\n hubTema();', 'paintAvatars();'), /plátno tématu není/, [[proverZapojeni, { temata: ['matrix'], trvani: false }]]);
  await sab('přepínač pohybu nepřepočítá pozadí', 'rpg-matematika.html', t => t.replace(' hubTema();   // přepínač se zapisuje', ' // přepínač se zapisuje'), /pořád hýbe|nezapnul|v pohybu/, [[proverPohyb]]);
  await sab('peněženka bez tří původních témat', 'rpg-wallet.js', t => ['matrix', 'blood', 'violet'].reduce((a, k) => a.replace('html[data-theme="' + k + '"]{', 'html[data-theme="' + k + 'x"]{'), t), /barvy panelů v hubu/, [[proverZapojeni, { temata: ['matrix', 'blood', 'violet'], trvani: false }]]);
  await sab('Vánoční sníh dole zase jasný', 'rpg-temata.js', t => t.replace("'#eaf6ff', 0.08)", "'#eaf6ff', 0.3)"), /posun vanoce/, [[proverPosuv, { temata: ['vanoce'] }]]);
  await sab('Letní vlny se starým světlejším panelem', 'rpg-wallet.js', t => t.replace('--panel2:#082338', '--panel2:#0a2e4a'), /kontrast/, [[proverKontrast, { temata: ['leto'], polohy: [0] }]]);
  await sab('nápis efektu bez stylu', 'rpg-matematika.html', t => t.replace('.victory-banner{position:fixed;', '.victory-banner-x{position:fixed;'), /nápis má styl|nemá v hubu vlastní styl|nevejde/, [[proverObchod, { cas: false, vitezstvi: true, napisy: true }]]);
  await sab('plátno tématu nad stránkou', 'rpg-temata.js', t => t.replace('z-index:-1;pointer-events:none', 'z-index:5;pointer-events:auto'), /styl|zásah/, [[proverZapojeni, { temata: ['matrix'], trvani: false }]]);
  await sab('náhled s pevným návratem', 'rpg-kosmetika.js', t => t.replace('T.nahled(item.cssKey, aktivniTema, 4000)', 'T.nahled(item.cssKey, aktivniTema(), 4000)'), /zastaralé téma/, [[proverObchod, { vitezstvi: false, napisy: false }]]);

  await br.close();
  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌ (${((Date.now() - t0) / 1000).toFixed(0)} s)\n`);
  process.exit(fail ? 1 : 0);
})();
