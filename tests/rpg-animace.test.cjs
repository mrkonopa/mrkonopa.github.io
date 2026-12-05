/* rpg-animace.test.cjs — vlastní animace (mp4 v repu) v teorii 8. ročníku.
   Playwright + Node, auto-discovery v tests/run-ci.cjs.

   PROČ: animace se nevyrábějí v repu, ale přivezou se jako soubory z Mathify, takže se
   mohou rozbít tiše: špatná cesta (video se nenačte a žák uvidí černý obdélník), příliš těžký
   soubor (stránka se otevírá z telefonu), moov za mdat (video se rozjede až po stažení celého),
   nebo tlačítko bez ovládání dotykem. Proto se hlídá SOUBOR (existuje, je to mp4, je lehký,
   rychlý start), ZDROJ (každé `animace:` v rpg-learn-N.js ukazuje na existující soubor) a
   SKUTEČNÁ HRA (tlačítko jde rozbalit dotykem, video se načte, má správnou délku a přehraje se).
   Mise bez animace žádné tlačítko nedostane. Videa jsou bez zvuku a spouští je až žák (preload none). */
const fs = require('fs'), path = require('path'), http = require('http');
const R = path.join(__dirname, '..');
const { chromium } = require('playwright');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.mp4': 'video/mp4' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const fp = path.normalize(path.join(R, u));
  if (!fp.startsWith(R) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end('nf'); }
  const st = fs.statSync(fp), ct = mime[path.extname(fp)] || 'application/octet-stream';
  const rg = q.headers.range;
  if (rg) {
    const m = /bytes=(\d*)-(\d*)/.exec(rg); const a = m[1] ? +m[1] : 0, b = m[2] ? +m[2] : st.size - 1;
    r.writeHead(206, { 'content-type': ct, 'content-range': `bytes ${a}-${b}/${st.size}`, 'accept-ranges': 'bytes', 'content-length': b - a + 1 });
    return fs.createReadStream(fp, { start: a, end: b }).pipe(r);
  }
  r.writeHead(200, { 'content-type': ct, 'content-length': st.size, 'accept-ranges': 'bytes' });
  fs.createReadStream(fp).pipe(r);
});
let ok = 0, bad = 0;
const t = (c, m) => { if (c) ok++; else { bad++; console.log('  ❌ ' + m); } };
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));

  // ── 1) SOUBORY A ZDROJ ──
  const zdroje = fs.readdirSync(path.join(R, 'projects')).filter(f => /^rpg-learn-\d\.js$/.test(f));
  let pocet = 0;
  for (const f of zdroje) {
    const txt = fs.readFileSync(path.join(R, 'projects', f), 'utf8');
    for (const m of txt.matchAll(/animace:\s*\{\s*src:\s*'([^']+)'/g)) {
      pocet++;
      const fp = path.join(R, 'projects', m[1]);
      t(fs.existsSync(fp), `${f}: ${m[1]} neexistuje`);
      if (!fs.existsSync(fp)) continue;
      const b = fs.readFileSync(fp);
      t(b.slice(4, 8).toString() === 'ftyp', `${m[1]}: není mp4`);
      t(b.length > 100000 && b.length <= 2 * 1024 * 1024, `${m[1]}: velikost ${b.length} B mimo 0,1–2 MB`);
      const moov = b.indexOf('moov'), mdat = b.indexOf('mdat');
      t(moov > 0 && mdat > 0 && moov < mdat, `${m[1]}: moov není před mdat (video se nerozjede hned)`);
      t(!/\.\./.test(m[1]), `${m[1]}: cesta s ..`);
    }
  }
  t(pocet >= 3, `animací v teorii je ${pocet}, čekány aspoň 3 (2-2, 2-3, 6-2)`);
  const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  for (const [dev, w, h, mob] of [['telefon 360', 360, 740, 1], ['tablet 820', 820, 1180, 1], ['počítač 1440', 1440, 900, 0]]) {
    const ctx = await br.newContext({ viewport: { width: w, height: h }, isMobile: !!mob, hasTouch: !!mob });
    await ctx.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    const pg = await ctx.newPage();
    const chyby = [];
    pg.on('pageerror', e => chyby.push(String(e.message).slice(0, 120)));
    await pg.goto(base + '/projects/rpg-mat-8.html');
    await pg.waitForTimeout(600);
    for (const [mid, soubor, ocek] of [['2-2', 'pythagorova-veta.mp4', 41.8], ['2-3', 'pythagorova-veta.mp4', 41.8], ['6-2', 'thaletova-kruznice.mp4', 54.7], ['1-1', null, 0]]) {
      await pg.evaluate(m => { startLearn(m); }, mid);
      await pg.waitForTimeout(300);
      const s = await pg.evaluate(() => {
        const d = document.querySelector('#learn-content .learn-anim');
        const v = d && d.querySelector('video');
        const sum = d && d.querySelector('summary');
        const r = sum && sum.getBoundingClientRect();
        return { maD: !!d, src: v && v.getAttribute('src'), sumH: r && Math.round(r.height), sumFont: sum && parseFloat(getComputedStyle(sum).fontSize),
          sw: document.documentElement.scrollWidth, iw: window.innerWidth, aria: v && v.getAttribute('aria-label'), preload: v && v.preload };
      });
      if (soubor) {
        t(s.maD, `[${dev}] ${mid}: animace chybí`);
        if (!s.maD) continue; // bez prvku nemá smysl ťukat dál (a test nesmí spadnout výjimkou)
        t(s.src === 'animace/' + soubor, `[${dev}] ${mid}: src ${s.src}`);
        t(s.sumFont >= 12, `[${dev}] ${mid}: písmo tlačítka ${s.sumFont} px`);
        t(!mob || s.sumH >= 40, `[${dev}] ${mid}: výška tlačítka ${s.sumH} px`);
        t(s.sw <= s.iw, `[${dev}] ${mid}: vodorovné přetečení ${s.sw} > ${s.iw}`);
        t(s.preload === 'none', `[${dev}] ${mid}: preload ${s.preload}`);
        // skutečné rozbalení tlačítkem + načtení + přehrání
        const sel = '#learn-content .learn-anim summary';
        const el = await pg.$(sel); await el.scrollIntoViewIfNeeded();
        const b = await el.boundingBox();
        if (mob) await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
        await pg.waitForTimeout(200);
        const o = await pg.evaluate(() => { const d = document.querySelector('#learn-content .learn-anim'); const v = d.querySelector('video'); const r = v.getBoundingClientRect(); return { open: d.open, w: Math.round(r.width), h: Math.round(r.height), vis: r.width > 0 }; });
        t(o.open, `[${dev}] ${mid}: rozbalení nefunguje`);
        t(o.w <= w && o.vis, `[${dev}] ${mid}: video ${o.w}×${o.h} v okně ${w}`);
        const dur = await pg.evaluate(async () => { const v = document.querySelector('#learn-content .learn-anim video'); v.load(); await new Promise(res => { v.onloadedmetadata = res; v.onerror = res; setTimeout(res, 5000); }); return { d: v.duration, err: v.error && v.error.code, w: v.videoWidth }; });
        t(Math.abs(dur.d - ocek) < 0.5 && dur.w === 1280, `[${dev}] ${mid}: metadata ${JSON.stringify(dur)}`);
        // přehrání (muted kvůli politice autoplay) a posun času
        const pl = await pg.evaluate(async () => { const v = document.querySelector('#learn-content .learn-anim video'); v.muted = true; try { await v.play(); } catch (e) { return { chyba: String(e.message) }; } await new Promise(r => setTimeout(r, 1200)); return { t: v.currentTime, p: v.paused }; });
        t(pl.t > 0.5 && !pl.p, `[${dev}] ${mid}: nepřehrává ${JSON.stringify(pl)}`);
        await pg.evaluate(() => document.querySelector('#learn-content .learn-anim video').pause());
      } else {
        t(!s.maD, `[${dev}] ${mid}: animace by tu být neměla`);
      }
    }
    t(chyby.length === 0, `[${dev}] JS chyby: ${chyby.join(' | ')}`);
    await ctx.close();
  }
  console.log(`\n${ok} ✅ / ${bad} ❌`);
  await br.close(); srv.close();
  process.exit(bad ? 1 : 0);
})();
