/* ═════════════════════════════════════════════════════════════════
   Zápisky z cest: při otevření stránky se NESMÍ stáhnout celá galerie.

   Naměřeno 26. 10. 2026 (390 px, lokální server, bez proscrollování): Ukrajina 2017 stáhla při otevření
   188 fotek / 58,5 MB a ČR–BH 2018 67 fotek / 19,8 MB, protože fotky byly `background-image` na
   `div.img` — CSS pozadí se líně nenačítá. Ostatních šest zápisků mělo `<img loading="lazy">` a
   stáhlo při otevření 1 fotku (0,2–0,4 MB). Teď mají lazy všechny.

   Hlídá se dvojí:
     • ze zdroje: žádná fotka v galerii není inline `background-image` (jediná smí být titulní `.hero`, `div` nebo `section`)
       a každé `<img>` s fotkou z `images/` mimo titulní má `loading="lazy"`;
     • skutečným načtením v prohlížeči: při otevření nesmí přijít víc než MAX_FOTEK fotek a MAX_MB
       (podlaha z měření: 1 fotka, 0,2–0,4 MB; strop má rezervu na úvodní obrazovku, ne na galerii).
   Rozcestník cest (`index.html`): osm titulních fotek byly plné snímky ⌀ 350 kB (3,1 MB, na 1,6 Mbps načtení 15,4 s) pro
   karty široké ~400 px. Od 26. 10. 2026 jsou to náhledy 800 × 600 z `travels/images/nahledy/` (⌀ 90 kB, dohromady ~0,72 MB;
   `tools/nahledy-titulni.py`). Naměřeno 19. 11. 2026: karty ale leží POD první obrazovkou (první karta má vršek na
   1 043 px na telefonu, 1 322 px na iPadu, 1 805 px na počítači — nad nimi je hlavička a mapa) a fotky byly CSS pozadí,
   takže se stáhlo všech 8 (720 kB) při každém otevření. Teď je titulní fotka `<img loading="lazy">` v `.cover`
   (`object-fit: cover` místo `background-size`): při otevření se načtou jen karty blízko okna — telefon 3 fotky / 289 kB,
   iPad 6 / 505 kB, počítač 3 / 289 kB (4G); načtení na pomalé lince (1,6 Mbps, 150 ms, CPU 4×) 5,4 s → 3,2 s.
   Test hlídá ze zdroje, že každá karta má `<img loading="lazy">` z `images/nahledy/` a žádné `background-image`, a skutečným
   načtením na telefonu s emulovanou sítí 4G, že rozcestník při otevření nestáhne víc než MAX_INDEX_FOTEK fotek a MAX_INDEX_MB.
   Práh vychází z toho, že vzdálenost, ze které Chromium líné fotky načítá, závisí na typu sítě (4G 1 250 px, bez údaje o síti
   asi 2 500 px — naměřeno v Chromiu 141) a v novější verzi se může změnit; proto se síť emuluje a strop má rezervu (6 ze 8).
   Sabotáže (přepis odpovědi serveru, soubory se nemění): vypnutí `loading="lazy"` u Ukrajiny, vrácení
   `background-image` u ČR–BH, vrácení plných fotek na rozcestník a vypnutí `loading="lazy"` na rozcestníku — test musí
   všechny čtyři chytit.
   ═════════════════════════════════════════════════════════════════ */
'use strict';
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const EXEC = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const ZAPISKY = ['ukraine-2017', 'cr-bh-2018', 'romania-2019', 'yugoslavia-2020', 'spain-france-2021', 'italy-2022', 'baltic-2023', 'kosovo-2024'];
const MAX_FOTEK = 6, MAX_MB = 2;      // naměřeno 1 fotka a 0,2–0,4 MB; viz hlavička
const MAX_INDEX_FOTEK = 6, MAX_INDEX_MB = 0.7;   // rozcestník: 8 náhledů, líně; naměřeno 3 / 0,29 MB (4G), 8 / 0,72 MB bez lazy; viz hlavička
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✅ ' + m); } else { fail++; console.log('  ❌ ' + m + (d ? ' — ' + d : '')); } };

function server(prepis) {
  /* úprava se hledá porovnáním jména, ne čtením `prepis[jméno]` (CodeQL: unvalidated dynamic method call) */
  const upravy = Object.entries(prepis || {});
  return new Promise(res => {
    const s = http.createServer((q, p) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      const fp = path.normalize(path.join(ROOT, u));
      if (!fp.startsWith(ROOT + path.sep) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { p.writeHead(404); return p.end('nf'); }
      const jmeno = path.basename(fp); let pr = null; for (const [k, f] of upravy) if (k === jmeno) pr = f;
      if (pr) { const t = fs.readFileSync(fp, 'utf8'), n = pr(t); if (n !== t) s.prepsano++; p.writeHead(200, { 'Content-Type': 'text/html' }); return p.end(n); }
      const st = fs.statSync(fp);
      p.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Content-Length': st.size });
      fs.createReadStream(fp).pipe(p);
    });
    s.prepsano = 0;
    s.listen(0, () => res(s));
  });
}

/* ── ze zdroje ───────────────────────────────────────────────────── */
function zZdroje(html) {
  const v = [];
  /* titulní fotka stránky (.hero) smí být pozadí, jediná */
  const bgMimoHero = (html.match(/<[a-z]+\b[^>]*style="[^"]*background-image\s*:\s*url\([^"]*images\//g) || []).filter(t => !/class="hero"/.test(t)).length;
  if (bgMimoHero) v.push(bgMimoHero + '× fotka jako inline background-image mimo titulní .hero (nenačítá se líně)');
  const imgs = html.match(/<img\b[^>]*>/g) || [];
  const fotky = imgs.filter(t => /src="[^"]*images\//.test(t));
  const bezLazy = fotky.filter(t => !/loading="lazy"/.test(t)).length;
  if (bezLazy > 1) v.push(bezLazy + '× <img> s fotkou bez loading="lazy" (smí být nejvýš jedna titulní)');
  return { v, fotek: fotky.length };
}

(async () => {
  console.log('\n── Zápisky z cest: líné načítání fotek ──\n');
  let celkem = 0;
  for (const z of ZAPISKY) {
    const r = zZdroje(fs.readFileSync(path.join(ROOT, 'travels', z + '.html'), 'utf8'));
    celkem += r.fotek;
    ok(r.v.length === 0 && r.fotek > 50, z + ': ze zdroje ' + r.fotek + ' <img> s fotkou, vše lazy, žádné pozadí mimo titulní', r.v.join(' | ') || 'málo fotek v <img> (' + r.fotek + ')');
  }
  ok(celkem >= 1400, 'dohromady ' + celkem + ' fotek v <img> (podlaha 1 400; naměřeno 1 577, tolik je i souborů v travels/images)');

  const idx = fs.readFileSync(path.join(ROOT, 'travels', 'index.html'), 'utf8');
  const karty = [...idx.matchAll(/<div class="cover(?: [^"]*)?"[^>]*>(<img\b[^>]*>)?/g)].map(m => m[1] || '');
  const kryty = karty.map(t => (t.match(/\bsrc="([^"]+)"/) || [])[1]).filter(Boolean);
  ok(kryty.length === 8 && kryty.every(u => /^\.\/images\/nahledy\//.test(u)), 'rozcestník: všech ' + kryty.length + ' titulních fotek je z images/nahledy/ (osm karet)', kryty.filter(u => !/nahledy/.test(u)).join(', '));
  ok(karty.length === 8 && karty.every(t => /\bloading="lazy"/.test(t)), 'rozcestník: každá z ' + karty.length + ' karet má <img loading="lazy"> (pod první obrazovkou, nic se nemá stahovat předem)', karty.filter(t => !/\bloading="lazy"/.test(t)).length + ' bez lazy');
  ok(!/<div class="cover[^"]*"[^>]*background-image/.test(idx), 'rozcestník: titulní fotka není CSS pozadí (pozadí se líně nenačítá)');
  const bezSouboru = kryty.filter(u => !fs.existsSync(path.join(ROOT, 'travels', decodeURIComponent(u))));
  ok(bezSouboru.length === 0, 'rozcestník: soubory náhledů existují', bezSouboru.join(', '));
  /* videa: cizí přehrávač (youtube-nocookie) se nesmí načítat při otevření zápisku. Itálie ho dlouho měla bez loading="lazy"
     (zbylé dva ano) — naměřeno mereni-stranek.cjs: při otevření jediná cizí žádost na webu právě tam. Zdrojová kontrola:
     každý <iframe> má loading="lazy" a referrerpolicy; pokrytí: aspoň tři videa (Ukrajina, ČR–BH, Itálie). */
  const iframy = [];
  for (const z of ZAPISKY) for (const m of fs.readFileSync(path.join(ROOT, 'travels', z + '.html'), 'utf8').matchAll(/<iframe\b[^>]*>/g)) iframy.push([z, m[0]]);
  const vadneIframy = pole => pole.filter(([, t]) => !/\bloading="lazy"/.test(t) || !/\breferrerpolicy="/.test(t)).map(([z]) => z);
  ok(iframy.length >= 3 && vadneIframy(iframy).length === 0, 'videa: všech ' + iframy.length + ' <iframe> má loading="lazy" a referrerpolicy', vadneIframy(iframy).join(', '));
  ok(vadneIframy(iframy.map(([z, t]) => [z, t.replace(/\sloading="lazy"/, '')])).length === iframy.length, 'zdrojová kontrola videí pozná iframe bez loading="lazy"');
  const browser = await chromium.launch({ headless: true, executablePath: EXEC });
  async function otevri(base, z, sit4g) {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
    const p = await c.newPage(); let img = 0, bytes = 0;
    if (sit4g) {   /* typ sítě určuje, jak daleko pod oknem se líná fotka načte (viz hlavička) — bez emulace by to záleželo na verzi Chromia */
      const cdp = await c.newCDPSession(p); await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 10e6 / 8, uploadThroughput: 5e6 / 8 });
    }
    p.on('response', r => { const u = r.url(); if (u.startsWith(base) && /\/images\/.*\.(jpg|jpeg|png|webp)$/i.test(u)) { img++; bytes += +(r.headers()['content-length'] || 0); } });
    await p.goto(base + '/travels/' + z + '.html', { waitUntil: 'load' }); await p.waitForTimeout(1200);
    await c.close(); return { img, mb: bytes / 1e6 };
  }
  const srv = await server(), base = 'http://127.0.0.1:' + srv.address().port;
  for (const z of ZAPISKY) {
    const o = await otevri(base, z);
    ok(o.img >= 1 && o.img <= MAX_FOTEK && o.mb <= MAX_MB, z + ': při otevření ' + o.img + ' fotek, ' + o.mb.toFixed(1) + ' MB (strop ' + MAX_FOTEK + ' fotek, ' + MAX_MB + ' MB)',
      o.img < 1 ? 'žádná fotka se nenačetla (měřidlo nic nevidí)' : undefined);
  }
  const oi = await otevri(base, 'index', true);
  ok(oi.img >= 1 && oi.img <= MAX_INDEX_FOTEK && oi.mb <= MAX_INDEX_MB, 'rozcestník: při otevření ' + oi.img + ' fotek, ' + oi.mb.toFixed(2) + ' MB (strop ' + MAX_INDEX_FOTEK + ' fotek, ' + MAX_INDEX_MB + ' MB)');
  srv.close();

  /* ── sabotáže ─────────────────────────────────────────────────── */
  const SAB = [
    ['Ukrajina bez loading="lazy"', 'ukraine-2017', { 'ukraine-2017.html': t => t.replace(/ loading="lazy"/g, '') }],
    ['ČR–BH s fotkami jako pozadí', 'cr-bh-2018', { 'cr-bh-2018.html': t => t.replace(/<div class="img"><img src="([^"]+)" alt="" loading="lazy" decoding="async"(?: srcset="[^"]*" sizes="[^"]*")?><\/div>/g, (m, u) => `<div class="img" style="background-image:url('${u}');"></div>`) }]
  ];
  for (const [popis, z, prepis] of SAB) {
    const s = await server(prepis), b = 'http://127.0.0.1:' + s.address().port;
    const o = await otevri(b, z);
    ok(s.prepsano > 0, 'sabotáž „' + popis + '“ se aplikovala (přepis uplatněn ' + s.prepsano + '×)');
    ok(o.img > MAX_FOTEK || o.mb > MAX_MB, 'sabotáž „' + popis + '“ je chycena (' + o.img + ' fotek, ' + o.mb.toFixed(1) + ' MB při otevření)', 'test prošel i nad rozbitou stránkou');
    s.close();
  }
  {
    const PLNE = { 'ua_sk-0209-29.07.2017_web.jpg': 'ua_2017/', 'cr_bh_pano_0007_04.07.2018_web.jpg': 'cr_bh_2018/', 'ro_fagaras_0219_24.07.19_web.jpg': 'romania_2019/', 'yugoslavia_0095_20200708%20-%20kopie%20%282%29_web.jpg': 'yugoslavia_2020/', 'spain_france_0640_18.08.2021_web.jpg': 'spain_france_2021/', 'italy_jpg_0380_26.07.2022_web.jpg': 'italy_2022/', 'balt_0360_06.07.2023_web.jpg': 'baltic_2023/', 'k0100.jpg': 'kosovo_2024/' };
    const s = await server({ 'index.html': t => t.replace(/src="\.\/images\/nahledy\/([^"]+)"/g, (m, f) => 'src="./images/' + (PLNE[f] || '') + f + '"') }), b = 'http://127.0.0.1:' + s.address().port;
    const o = await otevri(b, 'index', true);
    ok(s.prepsano > 0, 'sabotáž „plné fotky na rozcestníku“ se aplikovala (přepis uplatněn ' + s.prepsano + '×)');
    ok(o.mb > MAX_INDEX_MB, 'sabotáž „plné fotky na rozcestníku“ je chycena (' + o.img + ' fotek, ' + o.mb.toFixed(2) + ' MB při otevření)', 'test prošel i nad rozbitou stránkou');
    s.close();
  }
  {
    const s = await server({ 'index.html': t => t.replace(/ loading="lazy"/g, '') }), b = 'http://127.0.0.1:' + s.address().port;
    const o = await otevri(b, 'index', true);
    ok(s.prepsano > 0, 'sabotáž „rozcestník bez loading=lazy“ se aplikovala (přepis uplatněn ' + s.prepsano + '×)');
    ok(o.img > MAX_INDEX_FOTEK || o.mb > MAX_INDEX_MB, 'sabotáž „rozcestník bez loading=lazy“ je chycena (' + o.img + ' fotek, ' + o.mb.toFixed(2) + ' MB při otevření)', 'test prošel i nad rozbitou stránkou');
    s.close();
  }
  /* totéž pro zdrojovou kontrolu: pozadí v ČR–BH musí zdrojová kontrola poznat */
  const rozbitaZdroj = fs.readFileSync(path.join(ROOT, 'travels', 'cr-bh-2018.html'), 'utf8').replace(/<div class="img"><img src="([^"]+)" alt="" loading="lazy" decoding="async"(?: srcset="[^"]*" sizes="[^"]*")?><\/div>/g, (m, u) => `<div class="img" style="background-image:url('${u}');"></div>`);
  ok(zZdroje(rozbitaZdroj).v.some(x => /background-image/.test(x)), 'zdrojová kontrola pozná fotky vrácené do pozadí');

  await browser.close();
  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
