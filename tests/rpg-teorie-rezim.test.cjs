/* rpg-teorie-rezim.test.cjs — režim jen-teorie (?teorie=<mise>, projects/rpg-teorie.js) ve všech 7 hrách.
   Playwright, auto-discovery v tests/run-ci.cjs.

   PROČ: teorie byla zamčená ve hře. Režim ji otevře rovnou, ale hra pod ním pořád běží (startGame),
   takže hrozí tři tiché vady: (1) „← ZPĚT“ vede na prázdnou obrazovku oblasti (změřeno u starého odkazu
   z přijímaček: žádná oblast není vybraná), (2) zapíše se žákův postup (režim musí jet v izolovaném úložišti),
   (3) obyčejný vstup do teorie uvnitř hry se změní (tlačítka boje zmizí i tam, kde mají být).
   Každé z toho strojově vidět není, proto test hru ovládá: otevře odkaz, ťuká na tlačítka a čte, co je vidět. */
const fs = require('fs'), path = require('path'), http = require('http');
const R = path.join(__dirname, '..');
const { chromium } = require('playwright');
let ok = 0, bad = 0;
const t = (c, m) => { if (c) ok++; else { bad++; console.log('  ❌ ' + m); } };
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.mp4': 'video/mp4', '.webmanifest': 'application/json' };
// cíl odkazu na „odkazující“ stránce nastavuje test (CIL_ZDROJE), z adresy požadavku se do HTML nevkládá nic (CodeQL: reflected XSS)
let CIL_ZDROJE = '/';
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/__zdroj.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><meta charset=utf-8><title>zdroj</title><a id="j" href="' + CIL_ZDROJE + '">jdi</a>'); }
  const fp = path.normalize(path.join(R, u));
  if (!fp.startsWith(R) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end('nf'); }
  r.writeHead(200, { 'content-type': mime[path.extname(fp)] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(r);
});

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  const ctx = await br.newContext({ viewport: { width: 1100, height: 800 } });
  await ctx.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const pg = await ctx.newPage();
  const chyby = []; pg.on('pageerror', e => chyby.push(String(e.message).slice(0, 140)));
  pg.on('dialog', d => { chyby.push('DIALOG: ' + d.message()); d.dismiss(); });
  const stav = () => pg.evaluate(() => {
    const vid = e => !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden';
    const nav = id => document.querySelector('#teorie-nav [data-rt="' + id + '"]');
    const bt = document.getElementById('learn-battle-btn');
    return {
      aktivni: [...document.querySelectorAll('.screen.active')].map(e => e.id),
      obsah: ((document.getElementById('learn-content') || {}).textContent || '').replace(/\u00A0/g, ' '), // pevné mezery („10 000“) by porovnání rozbily
      boj: vid(bt), trenink: !!bt && bt.parentElement ? [...bt.parentElement.querySelectorAll('button')].some(vid) : false,
      predchozi: nav('predchozi') && { zap: nav('predchozi').getAttribute('aria-disabled') !== 'true', txt: nav('predchozi').textContent },
      dalsi: nav('dalsi') && { zap: nav('dalsi').getAttribute('aria-disabled') !== 'true', txt: nav('dalsi').textContent },
      hra: nav('hra') && nav('hra').getAttribute('href'),
      url: location.pathname.split('/').pop() + location.search,
      trida: document.documentElement.className,
      poradi: (window.RPGTeorie ? RPGTeorie.poradi() : []).map(x => x.id + '|' + x.name)
    };
  });
  const cekej = async () => { await pg.waitForFunction(() => document.querySelector('.screen.active') && document.querySelector('#teorie-nav'), null, { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(250); };
  const nazev = (s, id) => (s.poradi.find(x => x.startsWith(id + '|')) || '').split('|').slice(1).join('|');

  const HRY = (process.env.HRY || '3,4,5,6,7,8,9').split(',').map(Number); // HRY=3,8 pro rychlý vývoj
  for (const g of HRY) {
    const hra = `/projects/rpg-mat-${g}.html`;
    // — přímý vstup —
    await pg.goto(base + hra + '?teorie=2-1'); await cekej();
    let s = await stav();
    t(s.aktivni.length === 1 && s.aktivni[0] === 's-learn', `g${g}: aktivní obrazovka ${JSON.stringify(s.aktivni)}`);
    t(s.poradi.length >= 20, `g${g}: pořadí misí má ${s.poradi.length} položek`);
    t(s.obsah.includes(nazev(s, '2-1')) && nazev(s, '2-1').length > 2, `g${g}: výklad mise 2-1 nenalezen (${nazev(s, '2-1')})`);
    t(!s.boj && !s.trenink, `g${g}: v režimu jen-teorie jsou vidět tlačítka boje (${s.boj}) nebo tréninku (${s.trenink})`);
    t(s.predchozi && s.predchozi.zap && s.dalsi && s.dalsi.zap, `g${g}: navigace předchozí/další ${JSON.stringify([s.predchozi, s.dalsi])}`);
    t(s.hra === 'rpg-mat-' + g + '.html', `g${g}: odkaz „Do hry“ ${s.hra}`);
    t(/jen-teorie/.test(s.trida), `g${g}: chybí třída jen-teorie`);
    // getItem hry je v izolovaném režimu přepsaný (čte paměť), proto se čte skutečné úložiště přes prototyp
    const ulozeno = await pg.evaluate(k => Storage.prototype.getItem.call(localStorage, k), 'RPG_MAT_' + g);
    t(ulozeno === null, `g${g}: do úložiště se zapsal postup (${String(ulozeno).slice(0, 40)})`);
    // — další a předchozí —
    const idx = s.poradi.findIndex(x => x.startsWith('2-1|'));
    const dalsiId = s.poradi[idx + 1].split('|')[0];
    await pg.click('#teorie-nav [data-rt="dalsi"]'); await pg.waitForTimeout(300);
    let s2 = await stav();
    t(s2.url.endsWith('?teorie=' + dalsiId), `g${g}: po „další“ je adresa ${s2.url}, čekáno ?teorie=${dalsiId}`);
    t(s2.obsah.includes(nazev(s2, dalsiId)) && s2.obsah !== s.obsah, `g${g}: po „další“ se výklad nezměnil`);
    await pg.click('#teorie-nav [data-rt="predchozi"]'); await pg.waitForTimeout(300);
    s2 = await stav(); t(s2.url.endsWith('?teorie=2-1') && s2.obsah === s.obsah, `g${g}: po „předchozí“ nejsme zpět (${s2.url})`);
    // — konce řady —
    await pg.goto(base + hra + '?teorie=1-1'); await cekej(); s = await stav();
    t(s.predchozi && !s.predchozi.zap && s.dalsi && s.dalsi.zap, `g${g}: první téma má mít vypnuté „předchozí“`);
    const posl = s.poradi[s.poradi.length - 1].split('|')[0];
    await pg.goto(base + hra + '?teorie=' + posl); await cekej(); s = await stav();
    t(s.dalsi && !s.dalsi.zap && s.predchozi && s.predchozi.zap, `g${g}: poslední téma (${posl}) má mít vypnuté „další“`);
    // — zpět: bez odkazujícího místa → hub; s odkazem → tam, odkud přišel —
    await pg.goto(base + hra + '?teorie=2-1'); await cekej();
    await pg.click('#learn-back-btn'); await pg.waitForTimeout(600);
    t(/teorie\.html$/.test(new URL(pg.url()).pathname), `g${g}: ZPĚT bez odkazujícího místa vede na ${new URL(pg.url()).pathname}, čekána stránka Teorie`);
    CIL_ZDROJE = hra + '?teorie=2-1'; await pg.goto(base + '/__zdroj.html'); await pg.click('#j'); await cekej();
    await pg.click('#teorie-nav [data-rt="dalsi"]'); await pg.waitForTimeout(250); // pohyb po misích nesmí zaplnit historii
    await pg.click('#learn-back-btn'); await pg.waitForTimeout(600);
    t(new URL(pg.url()).pathname === '/__zdroj.html', `g${g}: ZPĚT z odkazu vede na ${new URL(pg.url()).pathname}, čekán zdroj`);
    // — starý odkaz z přijímaček —
    CIL_ZDROJE = hra + '?preview=1&amp;learn=2-1'; await pg.goto(base + '/__zdroj.html'); await pg.click('#j'); await cekej();
    s = await stav();
    t(s.aktivni[0] === 's-learn' && s.dalsi && !!s.hra, `g${g}: starý odkaz ?preview=1&learn= nedostal nové ovládání (${JSON.stringify(s.aktivni)})`);
    await pg.click('#learn-back-btn'); await pg.waitForTimeout(600);
    t(new URL(pg.url()).pathname === '/__zdroj.html', `g${g}: starý odkaz: ZPĚT vede na ${new URL(pg.url()).pathname}`);
    // — neplatné hodnoty: první téma, žádná výjimka —
    for (const zle of ['9-9', 'abc', '', "1-1' onerror='x", '..%2F..%2Fx']) {
      await pg.goto(base + hra + '?teorie=' + zle); await cekej(); s = await stav();
      t(s.aktivni.length === 1 && s.aktivni[0] === 's-learn' && s.obsah.includes(nazev(s, '1-1')), `g${g}: ?teorie=${zle} neotevřelo první téma (${JSON.stringify(s.aktivni)})`);
    }
    // — obyčejný vstup do teorie uvnitř hry zůstává beze změny —
    await pg.goto(base + hra); await pg.waitForTimeout(500);
    await pg.evaluate(() => { const ni = document.getElementById('ni'); if (ni) ni.value = 'Test'; startGame(); startLearn('1-1'); });
    await pg.waitForTimeout(300); s = await stav();
    t(!/jen-teorie/.test(s.trida) && s.boj && s.dalsi === null, `g${g}: normální teorie ve hře se změnila (třída „${s.trida}“, boj ${s.boj}, nav ${JSON.stringify(s.dalsi)})`);
    const kam = await pg.evaluate(() => document.getElementById('learn-back-btn').getAttribute('onclick'));
    t(/go\('area'\)/.test(kam), `g${g}: ZPĚT v normální hře: ${kam}`);
  }
  // — telefon: bez přetečení, dotykové plochy —
  const tel = await br.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await tel.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const pt = await tel.newPage();
  for (const g of HRY.filter(x => x === 3 || x === 8).concat(HRY.some(x => x === 3 || x === 8) ? [] : [HRY[0]])) {
    await pt.goto(base + `/projects/rpg-mat-${g}.html?teorie=2-1`);
    await pt.waitForFunction(() => document.querySelector('#teorie-nav'), null, { timeout: 8000 }).catch(() => {}); await pt.waitForTimeout(300);
    const m = await pt.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, vys: [...document.querySelectorAll('#teorie-nav .btn')].map(b => Math.round(b.getBoundingClientRect().height)) }));
    t(m.sw <= m.iw, `[telefon] g${g}: vodorovné přetečení ${m.sw} > ${m.iw}`);
    t(m.vys.length === 3 && m.vys.every(v => v >= 44), `[telefon] g${g}: dotykové plochy navigace ${JSON.stringify(m.vys)}`);
  }
  t(chyby.length === 0, `JS chyby: ${chyby.slice(0, 4).join(' | ')}`);
  console.log(`\n  VÝSLEDEK: ${ok} ✅  /  ${bad} ❌`);
  await br.close(); srv.close();
  process.exit(bad ? 1 : 0);
})();
