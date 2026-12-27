/* ═══════════════════════════════════════════════════════════════════
   PROTIVNÍK U KAŽDÉ MISE V OBLASTI (26. 12. 2026; `misePortrety` v rpg-shared.js). Nakreslených bossů je 147, ale dítě je do té doby
   vidělo až v boji. Ověřuje se na všech 7 hrách × 21 misích × 5 šířkách:
     1. u každé mise stojí JEJÍ protivník (stejné body, jaké kreslí `bossObraz(mise)`; 21 různých kreseb v každé hře), v celých bodech displeje
     2. zamčená mise ukazuje jen obrys a „???“, dostupná barevnou kresbu a jméno, splněná zešedlou kresbu s ✓, které neleží přes obličej
     3. nic nevyjíždí z karty ani se nepřekrývá (název, Teorie, hvězdičky, kresba, štítek)
     4. ťuknutí na kresbu dostupné mise spustí její boj, u zamčené nic
   Sabotáže na konci (server mění soubor při podání).
   ═══════════════════════════════════════════════════════════════════ */
'use strict';
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OK = '/opt/pw-browsers/chromium', EXEC = fs.existsSync(OK) ? OK : undefined;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const OKNA = [[320, 640, 2], [390, 844, 3], [820, 1180, 2], [1180, 820, 2], [1366, 768, 1]];
let pass = 0, fail = 0;
const ok = (n, c, d) => { if (c) { pass++; console.log('  ✅ ' + n); } else { fail++; console.log('  ❌ ' + n + (d ? ' — ' + d : '')); } };
const server = zmeny => new Promise(res => { const s = http.createServer((q, r) => {
  const f = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])));
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); for (const [n, uprav] of Object.entries(zmeny || {})) if (n === path.basename(f)) b = uprav(String(b));
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }).listen(0, () => res(s)); });

/* stav: 0 = nic nesplněno (1. dostupná, 2. a 3. zamčená), 1 = první splněná (2. dostupná), 3 = všechno splněno */
const MER = ([ai, stav, g]) => {
  S.done = {}; AREAS[ai].missions.slice(0, stav).forEach(m => { for (let q = 0; q < m.tc; q++) S.done[m.id + '-' + q] = 1; });
  openArea(AREAS[ai].id); const sp = window['RPGSprites' + g], d = devicePixelRatio, out = [];
  document.querySelectorAll('#mission-list .ms-item').forEach((it, i) => {
    const m = AREAS[ai].missions[i], K = it.getBoundingClientRect(), R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
    const cv = it.querySelector('.ms-boss canvas'), ven = [], vid = e => e && e.getClientRects().length > 0;
    const casti = { kresba: cv, nazev: it.querySelector('.ms-name'), popis: it.querySelector('.ms-sub'), protivnik: it.querySelector('.ms-proti'), teorie: it.querySelector('.learn-btn'), hvezdy: it.lastElementChild };
    for (const [n, e] of Object.entries(casti)) { if (!vid(e)) { ven.push(n + ' chybí'); continue; } const r = R(e); if (r[0] < K.left - 0.5 || r[2] > K.right + 0.5 || r[1] < K.top - 0.5 || r[3] > K.bottom + 0.5) ven.push(n + ' vyjíždí'); }
    const kr = (a, b) => { const x = R(a), y = R(b); return Math.min(x[2], y[2]) - Math.max(x[0], y[0]) > 1 && Math.min(x[3], y[3]) - Math.max(x[1], y[1]) > 1; };
    const jm = Object.keys(casti).filter(n => vid(casti[n])); for (let a = 0; a < jm.length; a++) for (let b = a + 1; b < jm.length; b++) if (kr(casti[jm[a]], casti[jm[b]])) ven.push(jm[a] + ' přes ' + jm[b]);
    const cislo = it.querySelector('.ms-num'), stitek = vid(cislo) && cv ? (() => { const c = R(cv), s = R(cislo), w = c[2] - c[0], h = c[3] - c[1]; return { kryje: kr(cislo, cv), oblicej: Math.min(s[2], c[2]) - Math.max(s[0], c[0]) > w * 0.55 || (s[1] < c[1] + h * 0.5 && kr(cislo, cv)), text: cislo.textContent.trim() || (cislo.querySelector('svg,img,canvas') ? 'obrázek' : '') }; })() : null;
    const vzor = sp.bossObraz(m.id, innerWidth >= 600 ? 108 : 45), css = cv && getComputedStyle(cv);
    out.push({ id: m.id, jmeno: m.mname, tr: it.className.replace('ms-item ', '').trim(), moje: !!cv && !!vzor && cv.toDataURL() === vzor.toDataURL(), otisk: cv ? cv.toDataURL() : '', bod: cv ? cv.getBoundingClientRect().width * d / cv.width : 0, filtr: css && css.filter, vid: css && +css.opacity, text: (it.querySelector('.ms-proti') || {}).textContent || '', ven, stitek });
  });
  return out;
};
async function hra(b, base, g, okna, f, st, kratce) {
  for (const [w, h, d] of okna) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, reducedMotion: 'reduce' }); await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
    const pg = await c.newPage(), chyby = [], kde = `g${g} ${w}px`; pg.on('pageerror', e => chyby.push(e.message.split('\n')[0]));
    await pg.goto(`${base}/projects/rpg-mat-${g}.html`); await pg.waitForFunction(() => typeof startGame === 'function' && document.readyState === 'complete', null, { timeout: 20000 });
    await pg.evaluate(() => { document.getElementById('ni').value = 'Test'; startGame(); S.tutorialDone = true; });
    const otisky = new Set();
    for (let ai = 0; ai < 7; ai++) for (const stav of [0, 1, 3]) {
      const r = await pg.evaluate(MER, [ai, stav, g]); st.karet += r.length;
      r.forEach((m, i) => {
        const ma = i < stav ? 'done' : i === stav ? 'avail' : 'locked', jm = `${kde} / ${m.id} (${ma})`; otisky.add(m.otisk);
        if (m.tr !== ma) f(jm + ': stav karty', false, m.tr);
        if (!m.moje) f(jm + ': stojí tu protivník této mise', false);
        if (Math.abs(m.bod - Math.round(m.bod)) > 0.01 || m.bod < 0.99) f(jm + ': bod kresby vychází na celé body displeje', false, String(m.bod));
        if (m.ven.length) f(jm + ': karta drží pohromadě', false, m.ven.join(', '));
        const sed = /brightness\(0\)/.test(m.filtr), zes = /grayscale\(1\)/.test(m.filtr);
        if (ma === 'locked' && !(sed && m.vid < 0.4 && /\?\?\?/.test(m.text) && !m.text.includes(m.jmeno))) f(jm + ': zamčený protivník je jen obrys beze jména', false, m.filtr + ' ' + m.text);
        if (ma === 'avail' && !(m.filtr === 'none' && m.vid === 1 && m.text.includes(m.jmeno))) f(jm + ': dostupný protivník je barevný a má jméno', false, m.filtr + ' ' + m.text);
        if (ma === 'done' && !(zes && m.text.includes(m.jmeno) && m.stitek && m.stitek.text)) f(jm + ': splněný protivník je zešedlý a má ✓', false, m.filtr + ' ' + JSON.stringify(m.stitek));
        if (m.stitek && m.stitek.oblicej) f(jm + ': štítek neleží přes obličej', false);
        st.kontrol += 7;
      });
    }
    f(`${kde}: 21 misí má 21 různých protivníků`, otisky.size === 21, String(otisky.size)); st.kontrol++;
    if (!kratce && w !== 820) { await c.close(); if (chyby.length) f(kde + ': bez chyb', false, chyby[0]); continue; }
    /* na mapě se předem složí protivníci odemčených oblastí (jinak vstup do oblasti na slabém tabletu trhne) */
    await pg.evaluate(() => { S.done = {}; go('map'); renderMap(); });
    f(`${kde}: na mapě se předem složí tři protivníci odemčené oblasti`, await pg.waitForFunction(() => PREDKRESLENO.size >= 3 && ['1-1', '1-2', '1-3'].every(x => PREDKRESLENO.has(x)), null, { timeout: 6000 }).then(() => true, () => false)); st.kontrol++;
    /* skutečné ťuknutí na kresbu: zamčená nic, dostupná spustí svůj boj */
    await pg.evaluate(MER, [2, 1, g]); const kre = i => pg.locator('#mission-list .ms-item').nth(i).locator('.ms-boss canvas').click();
    await kre(2); f(`${kde}: ťuknutí na zamčeného nic nespustí`, await pg.evaluate(() => document.querySelector('.screen.active').id) === 's-area');
    await kre(1); f(`${kde}: ťuknutí na dostupného spustí jeho boj`, await pg.evaluate(() => document.querySelector('.screen.active').id + ' ' + BT.mid) === 's-battle 3-2', await pg.evaluate(() => document.querySelector('.screen.active').id + ' ' + BT.mid)); st.kontrol += 2;
    if (chyby.length) f(kde + ': bez chyb', false, chyby[0]); await c.close();
  }
}

(async () => {
  console.log('\n── Protivník u každé mise v oblasti (7 her × 21 misí × 3 stavy × 5 šířek) ──\n'); const t0 = Date.now(), jen = process.argv.includes('--sabotaze');
  const b = await chromium.launch({ executablePath: EXEC }), srv = await server(), adr = s => 'http://localhost:' + s.address().port, st = { karet: 0, kontrol: 0 }, nalezy = [], f = (n, c, d) => { if (!c) nalezy.push(n + (d ? ' — ' + d : '')); };
  const fr = jen ? [] : [3, 4, 5, 6, 7, 8, 9].map(g => () => hra(b, adr(srv), g, OKNA, f, st));
  await Promise.all([0, 1, 2].map(async () => { while (fr.length) { const u = fr.shift(); try { await u(); } catch (e) { f('výjimka', false, e.message.split('\n')[0]); } } })); srv.close();
  nalezy.slice(0, 20).forEach(n => console.log('  ⚠ ' + n));
  if (!jen) { ok(`${st.kontrol} kontrol bez nálezu (${Math.round((Date.now() - t0) / 1000)} s)`, nalezy.length === 0, nalezy.length + ' nálezů'); ok(`změřeno ${st.karet} karet (7 × 5 × 7 × 3 × 3 = 2205)`, st.karet === 2205); }

  console.log('\n── Sabotáže ──'); const cti = x => fs.readFileSync(path.join(ROOT, 'projects', x), 'utf8'), SH = 'rpg-shared.js', CSS = 'rpg-siroke.css', H = 'rpg-mat-5.html', U = [[1180, 820, 2]], T = [[320, 640, 2]];
  const sab = [['hra portréty nevolá', H, s => s.replace("if(typeof misePortrety==='function')misePortrety(ar);", ''), U, /stojí tu protivník/], ['u všech misí první boss', SH, s => s.replace('sp.bossObraz(m.id,cil)', 'sp.bossObraz(ar.missions[0].id,cil)'), U, /stojí tu protivník/],
    ['zamčený prozradí jméno', SH, s => s.replace("it.classList.contains('locked')?'Protivník: ???':", ''), U, /jen obrys beze jména/], ['zamčený je barevný', CSS, s => s.replace('.ms-item.locked .ms-boss canvas{filter:brightness(0) invert(1);opacity:.16}', ''), U, /jen obrys/],
    ['poražený nezešedne', CSS, s => s.replace('.ms-item.done .ms-boss canvas{filter:grayscale(1) brightness(.75)}', ''), U, /zešedlý/], ['✓ přes obličej', CSS, s => s.replace('#mission-list .ms-item.done .ms-boss .ms-num{right:-8px;bottom:-4px;', '#mission-list .ms-item.done .ms-boss .ms-num{right:20px;top:20px;'), U, /neleží přes obličej/],
    ['kresba přes název', CSS, s => s.replace('#mission-list .ms-boss{width:146px;padding-left:38px}', '#mission-list .ms-boss{width:60px;padding-left:38px}'), U, /drží pohromadě/], ['telefon bez zalomení', CSS, s => s.replace('#mission-list .ms-item{flex-wrap:wrap;row-gap:10px}', ''), T, /drží pohromadě/],
    ['mapa nic nepředkreslí', SH, s => s.replace("if(scr==='map')predkresliBosse();", ''), [[820, 1180, 2]], /předem složí/],
    ['zamčená mise jde spustit', H, s => s.replace('if(avail)it.onclick=', 'it.onclick='), [[820, 1180, 2]], /zamčeného nic nespustí/]];
  await Promise.all([0, 1, 2].map(async () => { while (sab.length) { const [jm, soubor, zm, okna, rx] = sab.shift(), puv = cti(soubor); ok(`sabotáž „${jm}“ se aplikovala`, zm(puv) !== puv);
    const s = await server({ [soubor]: zm }), n = [], z = (t, c, d) => { if (!c) n.push(t + (d ? ' — ' + d : '')); }; try { await hra(b, adr(s), 5, okna, z, { karet: 0, kontrol: 0 }); } catch (e) { n.push('výjimka ' + e.message.split('\n')[0]); } s.close();
    ok(`sabotáž „${jm}“ je chycena správnou kontrolou`, n.some(t => rx.test(t)), n.slice(0, 2).join(' | ') || 'prošla bez nálezu'); } }));
  await b.close(); console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`); process.exit(fail ? 1 : 0);
})();
