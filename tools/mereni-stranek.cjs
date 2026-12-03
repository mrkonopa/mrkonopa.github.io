/* Ruční nástroj: kolik která stránka webu stáhne při OTEVŘENÍ (autor Vojtěch Konopa).
   Seznam stránek je jediný zdroj `tests/stranky.cjs`. Nic na webu nemění, jen měří.

   node tools/mereni-stranek.cjs [zarizeni=telefon|pocitac|oba] [sit=4g|bez] [out=cesta.json] [jen=id1,id2]

   Metoda (aby se čísla dala porovnávat mezi běhy):
     * lokální server komprimuje textové soubory (html, css, js, json, svg) gzipem jako GitHub Pages — bez toho jsou
       čísla 2–3× nadsazená (zkušenost z měření cest); obrázky a písma se neposílají komprimovaně;
     * přenesené bajty = `encodedDataLength` z CDP (`Network.loadingFinished`), tedy to, co by šlo po drátě;
     * měří se jen OTEVŘENÍ stránky (událost load + 1,5 s), bez rolování a klikání — líně načítané obrázky a to,
       co se stáhne až po akci žáka, se nepočítá;
     * `sit=4g` zapíná emulaci 10 Mbps / 40 ms (jako `travels-lazy`), `bez` nechá lokální rychlost — pak jsou časy
       jen orientační, bajty stejné;
     * `blokuje` = styly a skripty v <head> bez `defer`/`async`/`type=module`, tedy to, na co čeká první vykreslení;
     * cizí domény: jakýkoli požadavek mimo lokální server se jen zaznamená (a zablokuje), kam by šel, nestahuje se.
   Čas načtení v bezhlavém Chromiu na vytíženém stroji kolísá — porovnávej bajty a počty, čas jen mezi běhy ve stejných
   podmínkách. Výsledek se píše do JSON (`out`), v konzoli je tabulka od nejtěžší stránky. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const { chromium } = require('playwright');
const { STRANKY } = require('../tests/stranky.cjs');
const ROOT = path.join(__dirname, '..');
const arg = (k, d) => { const a = process.argv.slice(2).find(x => x.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d; };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml', '.txt': 'text/plain' };
const TEXT = new Set(['.html', '.js', '.css', '.json', '.svg', '.webmanifest', '.xml', '.txt']);

const ZARIZENI = {
  telefon: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  pocitac: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 },
};

// <head> bez defer/async: počet blokujících stylů a skriptů (jednoduchý rozbor značek, žádná regulární past na HTML uvnitř textu)
function blokujici(html) {
  const h = html.slice(0, Math.max(0, html.toLowerCase().indexOf('</head>')) || html.length);
  let styly = 0, skripty = 0, i = 0;
  while (i < h.length) {
    const a = h.indexOf('<', i); if (a < 0) break;
    const b = h.indexOf('>', a); if (b < 0) break;
    const znacka = h.slice(a + 1, b).trim(), nazev = znacka.split(/\s/)[0].toLowerCase(); i = b + 1;
    if (nazev === 'link' && /rel\s*=\s*["']?stylesheet/i.test(znacka) && !/media\s*=\s*["']?print/i.test(znacka)) styly++;
    if (nazev === 'script' && /\ssrc\s*=/.test(znacka) && !/\s(defer|async)\b/i.test(znacka) && !/type\s*=\s*["']?module/i.test(znacka)) skripty++;
    if (nazev === 'script' && !/\ssrc\s*=/.test(znacka)) { const k = h.toLowerCase().indexOf('</script>', i); if (k > 0) i = k + 9; }
  }
  return { styly, skripty };
}

async function main() {
  const zar = arg('zarizeni', 'oba'), sit = arg('sit', '4g'), jen = (arg('jen', '') || '').split(',').filter(Boolean);
  const srv = http.createServer((q, r) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    const f = path.normalize(path.join(ROOT, u));
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    const ext = path.extname(f), hlavicky = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'max-age=600' };
    const data = fs.readFileSync(f);
    if (TEXT.has(ext) && /\bgzip\b/.test(q.headers['accept-encoding'] || '')) { const z = zlib.gzipSync(data, { level: 6 }); hlavicky['Content-Encoding'] = 'gzip'; hlavicky['Content-Length'] = z.length; r.writeHead(200, hlavicky); return r.end(z); }
    hlavicky['Content-Length'] = data.length; r.writeHead(200, hlavicky); r.end(data);
  });
  await new Promise(r => srv.listen(0, r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch();
  const vysledky = [];
  try {
    for (const jmenoZar of (zar === 'oba' ? ['telefon', 'pocitac'] : [zar])) {
      for (const st of STRANKY) {
        if (jen.length && !jen.includes(st.id)) continue;
        const ctx = await b.newContext({ ...ZARIZENI[jmenoZar], serviceWorkers: 'block' });
        const cizi = [];
        await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith(base) || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); cizi.push(u.slice(0, 120)); return r.abort(); });
        const pg = await ctx.newPage();
        const cdp = await ctx.newCDPSession(pg);
        await cdp.send('Network.enable');
        if (sit === '4g') await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 10e6 / 8, uploadThroughput: 5e6 / 8 });
        const pozadavky = new Map();
        cdp.on('Network.requestWillBeSent', e => { if (e.request.url.startsWith(base)) pozadavky.set(e.requestId, { url: e.request.url.slice(base.length), typ: e.type || '?', bajtu: 0 }); });
        cdp.on('Network.loadingFinished', e => { const p = pozadavky.get(e.requestId); if (p) p.bajtu = e.encodedDataLength; });
        const t0 = Date.now(); let chyba = null;
        try { await pg.goto(base + st.url, { waitUntil: 'load', timeout: 45000 }); await pg.waitForTimeout(1500); } catch (e) { chyba = e.message.split('\n')[0]; }
        const dobaLoad = Date.now() - t0;
        const html = fs.existsSync(path.join(ROOT, st.url)) ? fs.readFileSync(path.join(ROOT, st.url), 'utf8') : '';
        const radky = [...pozadavky.values()];
        const soucet = fil => radky.filter(fil).reduce((s, p) => s + p.bajtu, 0);
        const typy = {}; for (const p of radky) { typy[p.typ] = typy[p.typ] || { n: 0, b: 0 }; typy[p.typ].n++; typy[p.typ].b += p.bajtu; }
        const nej = radky.slice().sort((a, c) => c.bajtu - a.bajtu).slice(0, 5).map(p => ({ url: p.url, typ: p.typ, kB: +(p.bajtu / 1024).toFixed(1) }));
        vysledky.push({ id: st.id, url: st.url, zarizeni: jmenoZar, pozadavku: radky.length, kB: +(soucet(() => true) / 1024).toFixed(1), typy: Object.fromEntries(Object.entries(typy).map(([k, v]) => [k, { n: v.n, kB: +(v.b / 1024).toFixed(1) }])), blokuje: blokujici(html), cizi: cizi.length, ciziPrvni: cizi.slice(0, 3), loadMs: dobaLoad, nejtezsi: nej, chyba });
        await ctx.close();
      }
    }
  } finally { await b.close(); srv.close(); }
  const out = arg('out', path.join(__dirname, '..', 'tmp-mereni-stranek.json'));
  fs.writeFileSync(out, JSON.stringify({ metoda: { sit, gzip: 'gzip -6 pro text', zmereno: new Date().toISOString().slice(0, 10) }, vysledky }, null, 1));
  for (const jmenoZar of [...new Set(vysledky.map(v => v.zarizeni))]) {
    console.log(`\n== ${jmenoZar} (od nejtěžší; kB přenesené při otevření, požadavků, blokující styly/skripty v <head>, cizí domény)`);
    for (const v of vysledky.filter(x => x.zarizeni === jmenoZar).sort((a, c) => c.kB - a.kB)) console.log(`${String(v.kB).padStart(8)} kB ${String(v.pozadavku).padStart(3)}×  blok ${v.blokuje.styly}/${v.blokuje.skripty}  cizí ${v.cizi}  ${String(v.loadMs).padStart(5)} ms  ${v.id}${v.chyba ? '  CHYBA ' + v.chyba : ''}`);
  }
  console.log('\nPodrobnosti: ' + out);
}
main().catch(e => { console.error(e); process.exit(1); });
