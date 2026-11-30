/* ══════════════════════════════════════════════════════════════════════
   Trénink: ANO/NE po zodpovězené úloze (29. 11. 2026, našel to hromadný test iPadů s klávesnicí).

   `trAnswerYN` (rpg-shared.js) začíná `if (tr-ans.disabled) return;` a `trSubmit` pole po odpovědi vypíná.
   `trRender` ve 6.–9. ročníku pole zapíná pro KAŽDOU úlohu, ve 3.–5. ročníku jen v textové větvi —
   ANO/NE úloha v tréninku, která přišla po jakékoli zodpovězené úloze, měla tlačítka ANO a NE mrtvá
   (nic se nestalo, DALŠÍ ÚKOL se neukázal). Naměřeno: 33 z ~360 úloh tréninku (≈ 9 %) v 3.–5. ročníku.

   Test: v každé z 7 her odpoví na první úlohu tréninku, pak vykreslí ANO/NE úlohu a SKUTEČNÝM ťuknutím
   (touchscreen) stiskne správné tlačítko. Musí se započítat odpověď (TR.total) a ukázat DALŠÍ ÚKOL.
   Sabotáž: kód opravy se za běhu vyřízne (route), 3.–5. ročník musí spadnout.
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const EXEC = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const OPRAVA = "{const _a=document.getElementById('tr-ans');_a.value='';_a.disabled=false;}";
let pass = 0, fail = 0;
const ok = (n, c, d = '') => { if (c) { console.log('  ✅ ' + n); pass++; } else { console.log('  ❌ ' + n + (d ? ' — ' + d : '')); fail++; } };

async function zkus(b, base, g, sabotaz) {
  const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await ctx.route('**/*', async r => {
    const u = r.request().url();
    if (!u.startsWith(base) || /rpg-sprite/.test(u)) return r.abort();
    if (sabotaz && u.split('?')[0].endsWith('/rpg-mat-' + g + '.html')) { const odp = await r.fetch(); return r.fulfill({ response: odp, body: (await odp.text()).split(OPRAVA).join('') }); }
    return r.continue();
  });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  await pg.goto(base + '/projects/rpg-mat-' + g + '.html', { waitUntil: 'load' });
  await pg.fill('#ni', 'TESTER'); await pg.evaluate(() => { startGame(); S.tutorialDone = true; });
  await pg.waitForTimeout(400);
  const mid = await pg.evaluate(() => { for (const a of AREAS) for (const m of a.missions) if (!m.mc) return m.id; });
  await pg.evaluate(m => goPractice(m), mid); await pg.waitForTimeout(500);
  // 1) zodpovědět první úlohu (text: pole + OVĚŘIT; jinak přímo funkcí) — pole odpovědi se tím vypne
  await pg.evaluate(() => { const i = document.getElementById('tr-ans'); i.value = String(TR.task.ans); trSubmit(); });
  const po1 = await pg.evaluate(() => ({ total: TR.total, vypnute: document.getElementById('tr-ans').disabled }));
  // 2) další úloha je ANO/NE: vykreslit ji PŘÍMO (trNext by vylosoval náhodnou úlohu, a když je textová, pole zapne a vada se schová) a ťuknout na správné tlačítko
  await pg.evaluate(() => { TR.task = { text: 'Platí 2 + 2 = 4?', ans: 'ANO', hints: ['Sečti.', 'Je to 4.'], skill: 'calc' }; trRender(); });
  await pg.waitForTimeout(450);
  const tl = await pg.evaluate(() => { const b = [...document.querySelectorAll('#tr-yn-row button')].find(x => /ANO/.test(x.textContent)); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, vidi: !!b.offsetParent }; });
  await pg.touchscreen.tap(tl.x, tl.y); await pg.waitForTimeout(450);
  const po2 = await pg.evaluate(() => ({ total: TR.total, fb: document.getElementById('tr-fb').textContent, dale: getComputedStyle(document.getElementById('tr-next-btn')).display !== 'none' }));
  await ctx.close();
  return { po1, tl, po2, errs, mezera: po2.total - po1.total };
}

(async () => {
  console.log('\n── Trénink: ANO/NE po zodpovězené úloze (7 her) ──\n');
  const srv = http.createServer((q, r) => {
    const f = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])));
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(r => srv.listen(0, r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch({ executablePath: EXEC });
  try {
    for (const g of [3, 4, 5, 6, 7, 8, 9]) {
      const v = await zkus(b, base, g, false);
      ok(`g${g}: po první odpovědi je pole vypnuté (předpoklad scénáře) a odpověď se započítala (${v.po1.total})`, v.po1.vypnute === true && v.po1.total >= 1);
      ok(`g${g}: ťuknutí na ANO se započítá (${v.po1.total} → ${v.po2.total}) a ukáže se DALŠÍ ÚKOL`, v.mezera === 1 && v.po2.dale === true && /SPRÁVNĚ/.test(v.po2.fb), JSON.stringify(v.po2));
      ok(`g${g}: bez chyby ve stránce`, v.errs.length === 0, v.errs.join(' | '));
    }
    // citlivost: bez opravy (3.–5. ročník) musí test spadnout, 6.–9. oprava netřeba (mají vlastní)
    for (const g of [3, 4, 5]) {
      const zdroj = fs.readFileSync(path.join(ROOT, 'projects', 'rpg-mat-' + g + '.html'), 'utf8');
      ok(`g${g}: oprava je v kódu (sabotáž má co vyřezat)`, zdroj.includes(OPRAVA));
      const s = await zkus(b, base, g, true);
      ok(`g${g}: sabotáž „ANO/NE po zodpovězené úloze s vypnutým polem“ je chycena (započítáno ${s.mezera}, DALŠÍ ÚKOL ${s.po2.dale})`, s.mezera !== 1 || !s.po2.dale);
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
