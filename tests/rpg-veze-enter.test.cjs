/* ══════════════════════════════════════════════════════════════════════
   Věž legend: klávesa Enter (30. 11. 2026, našel to hromadný test iPadů s klávesnicí).

   Globální obsluha Enteru měla větev pro Věž (`s-tower`) jen v 9. ročníku; 6., 7. a 8. ročník ji neměly,
   takže Enter ve Věži nedělal nic — neodeslal odpověď ani nepustil dál po chybě. Na iPadu s klávesnicí je
   přitom Enter (klávesa „Hotovo“) často jediná cesta k tlačítku VÝŠ ⬆ / DÁLE ⬆, které leží pod klávesnicí.
   Naměřeno hromadným testem (20 náhodných iPadů × 16 pater, textové úlohy): 6. ročník 13 z 34, 7. ročník 5,
   8. ročník 7 případů „po chybě se DÁLE neukázalo“, 9. ročník 0.

   Test v každé hře 2. stupně: textová úloha ve Věži → špatná odpověď → Enter musí odeslat (životy −1, DÁLE vidět),
   druhý Enter musí pustit na další úlohu, správná odpověď + Enter patro zvedne. Sabotáž: větev `s-tower` se za běhu
   vypne (route) a test musí ve všech čtyřech hrách spadnout.
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const EXEC = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const VETEV = "if(active.id==='s-tower'){";
let pass = 0, fail = 0;
const ok = (n, c, d = '') => { if (c) { console.log('  ✅ ' + n); pass++; } else { console.log('  ❌ ' + n + (d ? ' — ' + d : '')); fail++; } };

async function zkus(b, base, g, sabotaz) {
  const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce' });
  await ctx.route('**/*', async r => {
    const u = r.request().url();
    if (!u.startsWith(base) || /rpg-sprite/.test(u)) return r.abort();
    if (sabotaz && u.split('?')[0].endsWith('/rpg-mat-' + g + '.html')) { const odp = await r.fetch(); return r.fulfill({ response: odp, body: (await odp.text()).split(VETEV).join("if(false){") }); }
    return r.continue();
  });
  await ctx.addInitScript('window.__TW_TESTNOW="2026-05-15T10:00:00";');   // věž je o prázdninách zavřená
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  await pg.goto(base + '/projects/rpg-mat-' + g + '.html', { waitUntil: 'load' });
  await pg.fill('#ni', 'TESTER'); await pg.evaluate(() => { startGame(); S.tutorialDone = true; });
  await pg.waitForTimeout(400);
  await pg.evaluate(() => { go('tower'); twStart(); }); await pg.waitForTimeout(400);
  // textová (ne výběrová) úloha: patro, jehož mise nemá `mc`; úloha se doplní pevná, ať o výsledku nerozhoduje los
  await pg.evaluate(() => {
    const mids = twMids(); const f = mids.findIndex(id => { for (const a of AREAS) for (const m of a.missions) if (m.id === id) return !m.mc; return false; }) + 1;
    TW.floor = f; twDrawTask(); twStopTimer();
    TW.task = { text: 'Kolik je 6 · 7?', ans: '42', hints: ['', ''], skill: 'calc' }; twRenderTask(); twStopTimer();
  });
  const stav = () => pg.evaluate(() => { const n = document.getElementById('tw-next-btn'); return { patro: TW.floor, zivoty: TW.lives, dale: getComputedStyle(n).display !== 'none', pole: !document.getElementById('tw-ans').disabled, fb: document.getElementById('tw-fb').textContent }; });
  const pred = await stav();
  await pg.fill('#tw-ans', 'xxx'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  const poChybe = await stav();
  await pg.waitForTimeout(300);   // DÁLE je prvních 400 ms vypnuté (pojistka proti dvojitému ťuknutí, ukazDale v rpg-shared.js)
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  const poDale = await stav();
  // další úloha po DÁLE je los (textová, nebo ANO/NE se skrytým polem) — pro krok „správně + Enter“ se znovu vykreslí pevná textová úloha
  await pg.evaluate(() => { TW.task = { text: 'Kolik je 6 · 7?', ans: '42', hints: ['', ''], skill: 'calc' }; twRenderTask(); twStopTimer(); });
  await pg.fill('#tw-ans', '42'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  const poSpravne = await stav();
  await ctx.close();
  return { pred, poChybe, poDale, poSpravne, errs };
}

(async () => {
  console.log('\n── Věž legend: klávesa Enter (6.–9. ročník) ──\n');
  const srv = http.createServer((q, r) => {
    const f = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])));
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(r => srv.listen(0, r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch({ executablePath: EXEC });
  try {
    for (const g of [6, 7, 8, 9]) {
      const v = await zkus(b, base, g, false);
      ok(`g${g}: výchozí stav — 3 životy, pole povolené, DÁLE skryté`, v.pred.zivoty === 3 && v.pred.pole && !v.pred.dale, JSON.stringify(v.pred));
      ok(`g${g}: Enter odešle špatnou odpověď (životy 3 → ${v.poChybe.zivoty}) a ukáže DÁLE`, v.poChybe.zivoty === 2 && v.poChybe.dale && /Špatně/.test(v.poChybe.fb), JSON.stringify(v.poChybe));
      ok(`g${g}: druhý Enter pustí na další úlohu (DÁLE skryté, pole povolené, patro ${v.poDale.patro})`, !v.poDale.dale && v.poDale.pole && v.poDale.patro === v.pred.patro, JSON.stringify(v.poDale));
      ok(`g${g}: správná odpověď + Enter zvedne patro (${v.pred.patro} → ${v.poSpravne.patro})`, v.poSpravne.patro === v.pred.patro + 1 && /SPRÁVNĚ/.test(v.poSpravne.fb), JSON.stringify(v.poSpravne));
      ok(`g${g}: bez chyby ve stránce`, v.errs.length === 0, v.errs.join(' | '));
    }
    // citlivost: bez větve `s-tower` v obsluze Enteru musí test spadnout v každé hře
    for (const g of [6, 7, 8, 9]) {
      const zdroj = fs.readFileSync(path.join(ROOT, 'projects', 'rpg-mat-' + g + '.html'), 'utf8');
      ok(`g${g}: větev Enteru pro Věž je v kódu (sabotáž má co vypnout)`, zdroj.split(VETEV).length === 2);
      const s = await zkus(b, base, g, true);
      ok(`g${g}: sabotáž „Enter ve Věži nic nedělá“ je chycena (životy ${s.poChybe.zivoty}, DÁLE ${s.poChybe.dale})`, s.poChybe.zivoty !== 2 || !s.poChybe.dale);
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
