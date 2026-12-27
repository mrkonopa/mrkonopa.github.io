/* ═══════════════════════════════════════════════════════════════════
   ARTEFAKTY — odměna za oblast (`projects/rpg-artefakty.js`, 24. 12. 2026)
   A) modul: každý ročník z HOTOVE má 7 mřížek 32 × 32 (od 25. 12. 2026 pixely), měří je `tests/ikony-mer.cjs` (tentýž metr jako obrázky oblastí);
      artefakt se liší od obrázku své oblasti (je to věc, kterou si dítě odnese, ne místo)
   B) skutečná cesta ve všech 7 hrách: poslední úloha oblasti zodpovězená ťuknutím → okno „OBLAST SPLNĚNA!“ s OBRÁZKEM.
      Do 24. 12. 2026 tam ve všech hrách stálo velké anglické slovo („egg“, „map“, „key“): `showModal` dělal `textContent=ic`
      a `rpg-icon-text` to neviděl, protože okno odměny nikdy neotevřel. Dál inventář v profilu a hlavička oblasti.
   C) řádek mise na telefonu: u splněné mise vyjely hvězdičky z karty (360 px 15 ze 147, 320 px 110 ze 147)
   D) bez modulu hra ukáže pixelovou ikonu a nespadne
   E) sabotáže (soubory se mění při podání)
   ═══════════════════════════════════════════════════════════════════ */
'use strict';
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), { merSadu, zdroj, cele } = require('./ikony-mer.cjs');
const ROOT = path.join(__dirname, '..'), OK = '/opt/pw-browsers/chromium', EXEC = fs.existsSync(OK) ? OK : undefined, HRY = [3, 4, 5, 6, 7, 8, 9];
const HOTOVE = [3, 4, 5, 6, 7, 8, 9];   // ročníky s barevnými artefakty (od 24. 12. 2026 všechny)
const KLICE = HOTOVE.flatMap(g => [1, 2, 3, 4, 5, 6, 7].map(a => g + '-' + a));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
let pass = 0, fail = 0;
const ok = (n, c, d) => { if (c) { pass++; console.log('  ✅ ' + n); } else { fail++; console.log('  ❌ ' + n + (d ? ' — ' + d : '')); } };
const server = (prepis = {}) => new Promise(res => { const upravy = Object.entries(prepis), s = http.createServer((q, r) => {
  const f = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])));
  if (q.url === '/prazdna') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<!doctype html><meta charset="utf-8"><title>x</title>'); }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); for (const [jmeno, uprav] of upravy) if (jmeno === path.basename(f)) b = uprav(String(b));   // porovnání, ne čtení podle jména (CodeQL)
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }).listen(0, () => res(s)); });
const adr = s => 'http://localhost:' + s.address().port;

/* ── A) modul ── */
async function modul(b, base, f) {
  const p = await b.newPage(); await p.goto(base + '/prazdna'); for (const j of ['rpg-ikony.js', 'rpg-artefakty.js']) await p.addScriptTag({ url: base + '/projects/' + j });
  const z = zdroj(await p.evaluate(u => fetch(u).then(x => x.text()), base + '/projects/rpg-artefakty.js')), r = await merSadu(p, 'RPGArtefakty', KLICE), n = await p.evaluate(() => RPGArtefakty.klice().length);
  const spolu = await p.evaluate(k => k.filter(x => { const [g, a] = x.split('-'), s = RPGArtefakty.svg(g, a, 64); return !s || s === RPGIkony.svg(g, a, 64); }), KLICE); await p.close();
  f(`modul: ${KLICE.length} mřížek 32 × 32, každé písmeno má barvu a každá barva použití`, z.klice.join() === KLICE.join() && z.chyby.length === 0, z.klice.length + '; ' + z.chyby.slice(0, 4).join(' | '));
  f(`modul: ${KLICE.length} obrázků, jen plné čtverečky bez přechodů a mlhy`, r.pocet === KLICE.length && n === KLICE.length && r.chyby.length === 0, `${r.pocet}/${n}; ` + r.chyby.slice(0, 4).join(' | '));
  f('modul: každé dva artefakty se liší aspoň v polovině bodů', r.nejbliz[0] >= .5, JSON.stringify(r.nejbliz));
  f('modul: nejmíň 8 barev v každém obrázku', r.barvy >= 8, String(r.barvy));
  f('modul: cizí ročník, oblast i velikost bezpečně', r.cizi);
  f('modul: artefakt není obrázek své oblasti', spolu.length === 0, spolu.join());
  return r;
}
/* ── B) skutečná cesta ── */
async function hra(b, base, g, [jr, w, h, dpr], f, st, barevne = HOTOVE.includes(g)) {
  const kde = `g${g} ${jr}`, c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true, isMobile: w < 900 }); await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  const p = await c.newPage(), chyby = []; p.setDefaultTimeout(12000); p.on('pageerror', e => chyby.push(e.message.split('\n')[0]));
  await p.goto(`${base}/projects/rpg-mat-${g}.html`); await p.waitForFunction(() => typeof startGame === 'function'); await p.fill('#ni', 'Test');
  const oblast = 1 + (g % 7), slovo = await p.evaluate(ai => { startGame(); S.tutorialDone = true; window.adaptMaybeSwap = () => {}; const ar = AREAS[ai - 1];
    for (const m of ar.missions) for (let i = 0; i < m.tc; i++) S.done[m.id + '-' + i] = 1; S.inv = AREAS.slice(0, 4).map(a => a.art.id).filter(x => x !== ar.art.id);
    for (const m of ar.missions) { launchBattle(ar.id, m.id); if (BT.mcMode) continue; const posl = BT.tasks.length - 1; delete S.done[m.id + '-' + posl];
      BT.tasks[posl] = { text: 'Kolik je 2 + 3?', ans: 5, hints: ['', '', ''] }; BT.mini = {}; BT.tasks.forEach((_, i) => BT.mini[i] = null); BT.idx = posl; renderTask(); return ar.art.ic; } return ''; }, oblast);
  await p.waitForTimeout(800); await p.waitForFunction(() => !document.getElementById('bt-ans').disabled && !document.getElementById('attack-btn').disabled); await p.fill('#bt-ans', '5'); await p.tap('#attack-btn');
  await p.waitForSelector('#modal.show');
  await p.waitForFunction(() => !document.getElementById('modal').getAnimations({ subtree: true }).some(a => a.playState === 'running' && a.effect.getComputedTiming().iterations !== Infinity));   // okno se objevuje zvětšením, měří se až doběhne
  const o = await p.evaluate(() => { const e = document.getElementById('modal-ic'), v = e.querySelector('svg'), q = v && v.getBoundingClientRect(), k = document.querySelector('#modal .modal-box').getBoundingClientRect(), t = document.getElementById('modal-title').getBoundingClientRect();
    return { text: e.textContent.trim(), nova: !!v && v.classList.contains('ik-obl'), vel: q ? q.width : 0, uvnitr: !!q && q.left >= k.left && q.right <= k.right && q.top >= k.top && q.bottom <= t.top, stred: q ? Math.abs((q.left + q.right) - (k.left + k.right)) / 2 : 99, popis: document.getElementById('modal-txt').innerText }; });
  st.oken++; const sedi = (v, cil) => barevne ? cele(v, dpr, cil) : Math.round(v) === cil;   // stará jednobarevná ikona (12 × 12) má pevnou velikost
  f(`${kde}: okno odměny má obrázek 96 px uprostřed, ne slovo „${slovo}“`, !!slovo && o.text === '' && sedi(o.vel, 96) && o.uvnitr && o.stred <= 1, JSON.stringify(o));
  f(`${kde}: okno odměny ${barevne ? 'barevný artefakt' : 'pixelová ikona'} a jméno artefaktu`, o.nova === barevne && /Získal jsi artefakt:\n\S/.test(o.popis), JSON.stringify([o.nova, o.popis.slice(0, 40)]));
  await p.tap('#modal .btn');
  const q = await p.evaluate(ai => { const st = document.createElement('style'); st.textContent = '*{animation:none!important;transition:none!important}'; document.head.appendChild(st); exitBattle(); go('profile'); const m = [];
    for (const s of document.querySelectorAll('#pr-inv .inv-slot')) { if (!s.getClientRects().length) continue; const v = s.querySelector('svg'), k = s.getBoundingClientRect(), r = v && v.getBoundingClientRect(); m.push({ mam: s.classList.contains('have'), nova: !!v && v.classList.contains('ik-obl'), vel: r ? r.width : 0, uvnitr: !!r && r.left >= k.left && r.right <= k.right && r.top >= k.top && r.bottom <= k.bottom, filtr: v ? getComputedStyle(v).filter : '' }); }
    openArea(AREAS[ai - 1].id); const h = document.querySelectorAll('#area-head svg')[1], hr = h && h.getBoundingClientRect(); return { m, hl: h ? [h.classList.contains('ik-obl'), hr.width] : null }; }, oblast);
  const mam = q.m.filter(x => x.mam), nemam = q.m.filter(x => !x.mam); st.slotu += mam.length;
  f(`${kde}: v profilu mají získané artefakty obrázek 48 px uvnitř políčka`, mam.length >= 4 && mam.every(x => sedi(x.vel, 48) && x.uvnitr && x.nova === barevne && x.filtr === 'none'), JSON.stringify(mam.find(x => !sedi(x.vel, 48) || !x.uvnitr || x.nova !== barevne || x.filtr !== 'none') || mam.length));
  if (g < 6 && barevne) f(`${kde}: artefakty, které dítě ještě nemá, jsou zešedlé`, nemam.length >= 2 && nemam.every(x => x.nova && /grayscale/.test(x.filtr)), JSON.stringify(nemam.map(x => x.filtr)));
  const cilHl = barevne && w > h && w >= 900 ? 96 : 48;                    // na šířku je karta oblasti plakát (26. 12. 2026)
  f(`${kde}: hlavička oblasti má artefakt ${cilHl} px`, !!q.hl && q.hl[0] === barevne && sedi(q.hl[1], cilHl), JSON.stringify(q.hl));
  f(kde + ': bez chyb na stránce', chyby.length === 0, chyby.slice(0, 2).join(' | ')); await c.close();
}
/* ── C) řádky misí ── */
async function radky(b, base, g, f, st) {
  const c = await b.newContext({ viewport: { width: 360, height: 740 } }), p = await c.newPage(); await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  await p.goto(`${base}/projects/rpg-mat-${g}.html`); await p.waitForFunction(() => typeof startGame === 'function', null, { timeout: 15000 });
  await p.evaluate(async () => { await document.fonts.ready; document.getElementById('ni').value = 'T'; startGame(); S.tutorialDone = true; for (const a of AREAS) for (const m of a.missions) for (let i = 0; i < m.tc; i++) S.done[m.id + '-' + i] = 1; });
  for (const w of [320, 360, 390, 480, 820]) { await p.setViewportSize({ width: w, height: 740 });
    const r = await p.evaluate(() => { const v = []; let n = 0; for (const a of AREAS) { openArea(a.id); for (const e of document.querySelectorAll('#mission-list > .ms-item')) { const k = e.getBoundingClientRect(); if (!k.width) continue; n++;
      const pr = Math.max(...[...e.querySelectorAll('*')].map(x => x.getBoundingClientRect()).filter(x => x.width).map(x => x.right)) - (k.right - parseFloat(getComputedStyle(e).borderRightWidth)); if (pr > .5) v.push(Math.round(pr) + ' px ' + e.innerText.replace(/\s+/g, ' ').slice(0, 40)); } } return { n, v }; });
    st.radku += r.n; f(`g${g} ${w} px: 21 splněných misí, nic nevyjede z karty`, r.n === 21 && r.v.length === 0, r.n + '; ' + r.v.slice(0, 2).join(' | ')); }
  await c.close();
}
const ROZMERY = [['telefon', 390, 844, 3], ['iPad na šířku', 1080, 810, 2]];
(async () => {
  console.log('\n── Artefakty (modul, skutečná cesta k odměně v 7 hrách, řádky misí) ──\n'); const t0 = Date.now(), b = await chromium.launch({ executablePath: EXEC }), st = { oken: 0, slotu: 0, radku: 0 }; let kontrol = 0; const nalezy = [];
  const f = (n, c, d) => { kontrol++; if (!c) nalezy.push(n + (d ? ' — ' + d : '')); }, srv = await server(), base = adr(srv);
  const r = await modul(b, base, f); console.log(`  nejpodobnější dvojice ${r.nejbliz[1]}: ${(r.nejbliz[0] * 100).toFixed(0)} % odlišných bodů; ${r.bodu} plných bodů, nejmenší kresba ${r.nejmin}; ${r.barvy}–${r.nejvic} barev`);
  const bezModulu = s => s.replace(/<script defer src="\.\/rpg-artefakty\.js[^>]*><\/script>/, ''), holy = await server(Object.fromEntries(HOTOVE.map(g => [`rpg-mat-${g}.html`, bezModulu])));
  const fr = []; for (const g of HRY) { for (const v of ROZMERY) fr.push(() => hra(b, base, g, v, f, st)); fr.push(() => radky(b, base, g, f, st)); } for (const g of HOTOVE) fr.push(() => hra(b, adr(holy), g, ['bez modulu', 1080, 810, 2], f, { oken: 0, slotu: 0 }, false));
  await Promise.all([0, 1, 2].map(async () => { while (fr.length) { const u = fr.shift(); try { await u(); } catch (e) { f('výjimka', false, e.message.split('\n')[0]); } } })); srv.close(); holy.close();
  nalezy.slice(0, 15).forEach(n => console.log('  ⚠ ' + n));
  ok(`${kontrol} kontrol bez nálezu (${Math.round((Date.now() - t0) / 1000)} s)`, nalezy.length === 0, nalezy.length + ' nálezů');
  ok(`otevřeno ${st.oken} oken odměny (7 her × 2 rozměry = 14), ${st.slotu} získaných artefaktů v profilu, ${st.radku} řádků misí (7 × 21 × 5 = 735)`, st.oken === 14 && st.slotu >= 56 && st.radku === 735);

  console.log('\n── Sabotáže ──'); const cti = n => fs.readFileSync(path.join(ROOT, 'projects', n), 'utf8'), G = HOTOVE[0], H = `rpg-mat-${G}.html`;
  const sab = [
    ['okno odměny vypíše název ikony jako slovo', 'rpg-shared.js', s => s.replace("getElementById('modal-ic').innerHTML=obrazek", "getElementById('modal-ic').textContent=obrazek"), 'hra', /ne slovo/],
    ['hra pošle do okna jen název', H, s => s.replace("showModal(obrazArtefaktu(ar,96),'OBLAST", "showModal(ar.art.ic,'OBLAST"), 'hra', /ne slovo/],
    ['profil kreslí staré ikony', H, s => s.replace('<div class="ic">${obrazArtefaktu(ar,48)}', '<div class="ic">${RPGIcons.svg(ar.art.ic,24)}'), 'hra', /v profilu/],
    ['hlavička oblasti kreslí starou ikonu', H, s => s.replace('line-height:0;color:var(--gold)">${obrazArtefaktu(ar,48)}', 'line-height:0;color:var(--gold)">${RPGIcons.svg(ar.art.ic,24)}'), 'hra', /hlavička oblasti/],
    ['nezískané artefakty barevné', 'rpg-siroke.css', s => s.replace('filter:grayscale(1) brightness(.7)', 'filter:none'), 'hra', /zešedlé/],
    ['řádek mise v jedné řadě', 'rpg-siroke.css', s => s.replace('@media (max-width:480px){\n#mission-list', '@media (max-width:1px){\n#mission-list'), 'radky', /nevyjede z karty/],
    ['chybí jeden artefakt', 'rpg-artefakty.js', s => s.replace(`'${G}-4': [`, `'${G}-9': [`), 'modul', /mřížek 32/],
    ['artefakt je kopie obrázku oblasti', 'rpg-artefakty.js', s => s.replace('window.RPGArtefakty = RPGIkony.sada(A)', `window.RPGArtefakty = RPGIkony.sada(A); const sv = RPGArtefakty.svg; RPGArtefakty.svg = (g, a, px) => Number(a) === 2 ? RPGIkony.svg(g, a, px) : sv(g, a, px)`), 'modul', /není obrázek své oblasti/],
    ['barva, kterou nikdo nepoužije', 'rpg-artefakty.js', s => s.replace(new RegExp(`('${G}-2': \\['[^']*)'`), "$1 123456'"), 'modul', /každá barva použití/],
    ['malíř přidá poloprůhledný odlesk', 'rpg-ikony.js', s => s.replace("cesty(kresba) + '</svg>'", "cesty(kresba) + '<path fill=\"#ffffff\" opacity=\".4\" d=\"M9 9h4v1h-4z\"/></svg>'"), 'modul', /bez přechodů a mlhy/]
  ];
  await Promise.all([0, 1, 2].map(async () => { while (sab.length) { const [jm, soubor, zm, co, rx] = sab.shift(), Z = cti(soubor); ok(`sabotáž „${jm}“ se aplikovala`, zm(Z) !== Z); const s = await server({ [soubor]: zm }), n = [], z = (t, c, d) => { if (!c) n.push(t + ' — ' + d); };
    try { if (co === 'modul') await modul(b, adr(s), z); else if (co === 'radky') await radky(b, adr(s), G, z, { radku: 0 }); else await hra(b, adr(s), G, ROZMERY[1], z, { oken: 0, slotu: 0 }); } catch (e) { n.push('výjimka ' + e.message.split('\n')[0]); } s.close();
    ok(`sabotáž „${jm}“ je chycena správnou kontrolou`, n.some(t => rx.test(t)), n.slice(0, 2).join(' | ') || 'prošla bez nálezu');
  } }));
  await b.close(); console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`); process.exit(fail ? 1 : 0);
})();
