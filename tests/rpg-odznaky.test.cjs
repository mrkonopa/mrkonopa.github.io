/* ═══════════════════════════════════════════════════════════════════
   ODZNAKY — barevné medailony (`projects/rpg-odznaky.js`, 25. 12. 2026)
   A) modul: 28 kreseb (21 odznaků společných všem ročníkům + „první úkol“ podle světa 7×) a 4 zamčené medailony, měří je `tests/ikony-mer.cjs`
      (tentýž metr jako obrázky oblastí a artefakty). Navíc MEZERA MEZI ZNAKEM A RÁMEM z pixelů: v první verzi ležel znak na rámu nebo
      k němu byl blíž než 1 jednotka u 21 z 22 nových kreseb. Každé `id` z `ACH` všech 7 her i hubu má kresbu.
   B) skutečná cesta v 7 hrách: první správná odpověď ťuknutím → hláška „ODZNAK ODEMČEN“ s medailonem svého ročníku na JEDEN řádek nadpisu;
      profil přes tlačítko: získané barevně, zamčené v šedé se zámkem, řada malých zámků ve tvaru svých druhů
   C) hub: 22 odznaků po 36/40 px, žádný přes druhý, popis pro čtečku; kresby jsou `defer`, takže se panel musí po načtení překreslit
   D) hlášky, které odznak nejsou: odměna za souboj (pixelová ikona) a životní úspěch (emoji; do 25. 12. 2026 vyjížděla BEZ obrázku)
   E) bez modulu hry i hub ukážou pixelové ikony a nespadnou
   F) sabotáže (soubory se mění při podání)
   ═══════════════════════════════════════════════════════════════════ */
'use strict';
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), { merSadu } = require('./ikony-mer.cjs');
const ROOT = path.join(__dirname, '..'), OK = '/opt/pw-browsers/chromium', EXEC = fs.existsSync(OK) ? OK : undefined, HRY = [3, 4, 5, 6, 7, 8, 9];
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
const cti = n => fs.readFileSync(path.join(ROOT, 'projects', n), 'utf8');
/* id odznaků tak, jak je mají hry a hub (ne z modulu — jinak by chybějící kresba nechyběla nikomu) */
const idZ = soubor => { const s = cti(soubor), i = s.indexOf('const ACH=['), k = s.indexOf('\n];', i); return [...s.slice(i, k).matchAll(/\bid:\s*'([a-z0-9]+)'/g)].map(m => m[1]); };
const POCET = 22, KLID = '*,*::before,*::after{animation:none!important;transition:none!important}';
const cista = async (b, base, w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 900 }); await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  const p = await c.newPage(), chyby = []; p.setDefaultTimeout(12000); p.on('pageerror', e => chyby.push(e.message.split('\n')[0])); return { c, p, chyby }; };

/* ── A) modul ── */
async function modul(b, base, f) {
  const p = await b.newPage(); await p.goto(base + '/prazdna'); for (const j of ['rpg-ikony.js', 'rpg-odznaky.js']) await p.addScriptTag({ url: base + '/projects/' + j });
  // metr bere klíče „číslo-číslo“, odznak má klíč slovem → adaptér podle pořadí
  const jmena = await p.evaluate(() => { const rozloz = k => { const m = k.match(/^(.+?)(?:-(\d))?$/); return [m[1], m[2] || 5]; }, zam = ['crit', 'boot', 'master1', 'battlewin'];
    window.SEZ = RPGOdznaky.klice().map(k => px => RPGOdznaky.svg(...rozloz(k), px)).concat(zam.map(i => px => RPGOdznaky.zamek(i, px)));
    window.OZ = { svg: (g, a, px) => g === 1 && Number.isInteger(a) && SEZ[a] ? SEZ[a](px) : '' };
    return RPGOdznaky.klice().concat(zam.map(i => 'zámek ' + RPGOdznaky.druh(i))); });
  const r = await merSadu(p, 'OZ', jmena.map((_, i) => '1-' + i)), pojmenuj = t => t.replace(/\b1-(\d+)\b/g, (_, i) => jmena[i]);
  f('modul: 28 kreseb a 4 zámky, platné SVG bez vad', jmena.length === 32 && r.pocet === 32 && r.chyby.length === 0, `${r.pocet}; ` + r.chyby.slice(0, 4).map(pojmenuj).join(' | '));
  f('modul: každé dva obrázky se liší aspoň ve 12 % bodů', r.nejbliz[0] >= .12, r.nejbliz[0] + ' ' + pojmenuj(r.nejbliz[1]));
  f('modul: nejmíň 6 barev v každém obrázku', r.barvy >= 6, String(r.barvy));
  // znak proti rámu: vykreslí se jen znak a jen pole (vnitřní tvar bez svého obrysu 0,75 a s mezerou 0,5); přes pole nesmí čouhat ani bod
  const pres = await p.evaluate(async jm => { const N = 5, c = document.createElement('canvas'); c.width = c.height = 64 * N; const x = c.getContext('2d', { willReadFrequently: true }), ven = []; let bodu = 0;
    const bmp = async s => { const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(s); await im.decode(); x.clearRect(0, 0, c.width, c.width); x.drawImage(im, 0, 0, c.width, c.width); return x.getImageData(0, 0, c.width, c.width).data; };
    for (let i = 0; i < 28; i++) { const d = new DOMParser().parseFromString(SEZ[i](64).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('width="64" height="64"', `width="${64 * N}" height="${64 * N}"`), 'image/svg+xml'), root = d.documentElement, znak = d.querySelector('g.znak'), pole = [...d.querySelectorAll('path')].find(e => /p\)$/.test(e.getAttribute('fill') || ''));
      if (!znak || !pole) { ven.push(jm[i] + ': chybí znak nebo pole'); continue; }
      const P = await bmp(`<svg xmlns="http://www.w3.org/2000/svg" width="${64 * N}" height="${64 * N}" viewBox="0 0 64 64"><rect width="64" height="64" fill="#fff"/><path d="${pole.getAttribute('d')}" fill="#000" stroke="#fff" stroke-width="2.5"/></svg>`);
      [...root.children].forEach(e => { if (e !== znak && e.tagName !== 'defs') e.remove(); }); const Z = await bmp(new XMLSerializer().serializeToString(root)); let v = 0;
      for (let q = 0; q < Z.length; q += 4) if (Z[q + 3] > 60) { bodu++; if (P[q] > 128) v++; } if (v) ven.push(jm[i] + ': ' + v + ' bodů'); }
    return { ven, bodu }; }, jmena);
  f('modul: žádný znak nesahá na rám medailonu', pres.ven.length === 0 && pres.bodu > 28 * 8000, pres.bodu + '; ' + pres.ven.slice(0, 5).join(' | '));
  const zdroje = [...HRY.map(g => [g, idZ(`rpg-mat-${g}.html`)]), ['hub', idZ('rpg-matematika.html')]];
  const chybi = await p.evaluate(z => z.flatMap(([g, ids]) => ids.filter(i => !RPGOdznaky.obraz(i, g === 'hub' ? 9 : g, true, 48) || !RPGOdznaky.obraz(i, g, false, 48) || !RPGOdznaky.druh(i)).map(i => g + ':' + i)), zdroje);
  f(`modul: ${zdroje.length} × ${POCET} odznaků ze seznamů her a hubu má kresbu i zámek`, chybi.length === 0 && zdroje.every(z => z[1].length === POCET), zdroje.map(z => z[1].length).join() + ' ' + chybi.slice(0, 5).join());
  const jine = await p.evaluate(() => { const t = v => v.replace(/ik\d+_/g, ''), b = [3, 4, 5, 6, 7, 8, 9].map(g => t(RPGOdznaky.svg('boot', g, 48)));
    return { boot: new Set(b).size, cizi: [RPGOdznaky.svg('constructor', 5, 48), RPGOdznaky.svg('boot', 2, 48), RPGOdznaky.svg('boot', '', 48), RPGOdznaky.svg(null, null, 48), RPGOdznaky.zamek('__proto__', 48), RPGOdznaky.obraz('gach-tasks-1k', 5, true, 48), RPGOdznaky.obraz('b', 5, false, 48)].filter(Boolean).length }; });
  f('modul: „první úkol“ má v každém ročníku jinou kresbu', jine.boot === 7, String(jine.boot)); f('modul: neznámé odznaky vrátí prázdno', jine.cizi === 0, String(jine.cizi));
  await p.close(); return { ...r, nejbliz: [r.nejbliz[0], pojmenuj(r.nejbliz[1])] };
}
/* ── B, D) hra ── */
async function hra(b, base, g, [jr, w, h], f, st, barevne = true) {
  const kde = `g${g} ${jr}`, { c, p, chyby } = await cista(b, base, w, h);
  await p.goto(`${base}/projects/rpg-mat-${g}.html`); await p.waitForFunction(() => typeof startGame === 'function'); await p.addStyleTag({ content: KLID }); await p.fill('#ni', 'Test');
  await p.evaluate(() => { startGame(); S.tutorialDone = true; S.ach = {}; window.adaptMaybeSwap = () => {}; const ar = AREAS[0];
    for (const m of ar.missions) { launchBattle(ar.id, m.id); if (BT.mcMode) continue; BT.tasks[0] = { text: 'Kolik je 2 + 3?', ans: 5, hints: ['', '', ''] }; BT.mini = {}; BT.tasks.forEach((_, i) => BT.mini[i] = null); BT.idx = 0; renderTask(); return; } });
  await p.waitForFunction(() => !document.getElementById('bt-ans').disabled && !document.getElementById('attack-btn').disabled); await p.fill('#bt-ans', '5');
  // `rust` = getComputedStyle spolehlivě říká, na kolik řádků nadpis vyšel; měří se dřív, než hláška po 2,2 s odjede
  const hlaska = () => p.waitForFunction(() => { const t = document.querySelector('.ach-toast.show'); if (!t || t.dataset.zmereno) return null; t.dataset.zmereno = 1;
    const q = t.getBoundingClientRect(), v = t.querySelector('.ach-toast-ic svg'), r = v && v.getBoundingClientRect(), n = t.querySelector('.ach-toast-h'), rad = document.createRange(); rad.selectNodeContents(n);
    return { svg: v ? v.outerHTML.replace(/ik\d+_/g, '') : '', ic: t.querySelector('.ach-toast-ic').textContent.trim(), vel: r ? Math.round(r.width) : 0, uvnitr: q.left >= 0 && q.right <= innerWidth && q.top >= 0, radku: new Set([...rad.getClientRects()].map(e => Math.round(e.top))).size, jmeno: t.querySelector('.ach-toast-n').textContent, dotyk: getComputedStyle(t).pointerEvents }; }).then(h => h.jsonValue());
  const cekam = hlaska(); await p.tap('#attack-btn'); const t1 = await cekam; st.hlasek++;
  const ma = await p.evaluate(g => ({ svg: window.RPGOdznaky ? RPGOdznaky.svg('boot', g, 48).replace(/ik\d+_/g, '') : '', jmeno: ACH.find(a => a.id === 'boot').nm }), g);
  const norm = s => s.replace(/\s+/g, ' ').replace(/\/>|><\/\w+>/g, '>');
  f(`${kde}: hláška po prvním úkolu má ${barevne ? 'medailon svého ročníku 48 px' : 'pixelovou ikonu'}`, t1.jmeno === ma.jmeno && t1.ic === '' && (barevne ? t1.vel === 48 && await p.evaluate(([a, b]) => { const d = s => { const e = document.createElement('div'); e.innerHTML = s; return e.innerHTML; }; return d(a) === d(b); }, [t1.svg, ma.svg]) : t1.vel === 24 && !/ik-obl/.test(t1.svg)), JSON.stringify([t1.jmeno, t1.ic, t1.vel]) + norm(t1.svg).slice(0, 60));
  f(`${kde}: hláška je celá v okně, nadpis na jeden řádek, dotyk propouští`, t1.uvnitr && t1.radku === 1 && t1.dotyk === 'none', JSON.stringify([t1.uvnitr, t1.radku, t1.dotyk]));
  // hlášky, které odznak nejsou
  await p.evaluate(() => { _achQ.length = 0; document.querySelectorAll('.ach-toast').forEach(e => e.remove()); _achBusy = false; achToast({ ic: 'swords', nm: 'Odměna za souboj' }); }); const t2 = await hlaska();
  await p.evaluate(() => { _achQ.length = 0; document.querySelectorAll('.ach-toast').forEach(e => e.remove()); _achBusy = false; wBump('tasks', 1000); }); const t3 = await hlaska(); st.hlasek += 2;
  f(`${kde}: odměna za souboj má pixelovou ikonu`, t2.vel === 24 && !/ik-obl/.test(t2.svg) && t2.ic === '', JSON.stringify([t2.vel, t2.ic]));
  f(`${kde}: životní úspěch má v hlášce svůj obrázek (emoji)`, t3.jmeno === 'Znalec' && t3.ic === '📚', JSON.stringify([t3.jmeno, t3.ic]));
  // profil přes tlačítko; získané: každý třetí a první
  await p.evaluate(() => { S.ach = {}; ACH.forEach((a, i) => { if (i % 3 === 0) S.ach[a.id] = '2026-12-25'; }); saveS(); exitBattle(); go('map'); });
  await p.evaluate(() => document.querySelectorAll('.ach-toast').forEach(e => e.remove())); await p.tap('#s-map [onclick*="profile"]'); await p.waitForSelector('#s-profile.active, #s-profile.on, #s-profile', { state: 'visible' });
  const q = await p.evaluate(() => { const m = [], tv = s => (s.match(/<path d="([^"]+)"/) || ['', ''])[1];   // první cesta = vnější tvar medailonu
    for (const s of document.querySelectorAll('#pr-ach .ach-slot')) { const v = s.querySelector('.ach-ic svg'), vid = s.getClientRects().length > 0, k = s.getBoundingClientRect(), r = v && v.getBoundingClientRect(), nm = s.querySelector('.ach-nm').getBoundingClientRect();
      m.push({ id: s.dataset.ach, mam: s.classList.contains('have'), vid, nova: !!v && v.classList.contains('ik-obl'), znak: !!v && !!v.querySelector('g.znak'), vel: r ? Math.round(r.width) : 0, uvnitr: !!r && r.left >= k.left && r.right <= k.right && r.top >= k.top && r.bottom <= nm.top + .5, kryti: +getComputedStyle(s).opacity }); }
    const cip = [...document.querySelectorAll('#pr-ach + .pz-rada .pz-cip')].map(e => { const v = e.querySelector('svg'); return { nova: !!v && v.classList.contains('ik-obl'), vel: v ? Math.round(v.getBoundingClientRect().width) : 0, tvar: tv(v ? v.outerHTML : '') }; });
    const maji = window.RPGOdznaky ? [...document.querySelectorAll('#pr-ach .ach-slot')].filter(s => !s.getClientRects().length).map(s => tv(RPGOdznaky.zamek(s.dataset.ach, 36))) : [];
    return { m, cip, tvary: maji, sirka: document.documentElement.scrollWidth - innerWidth }; });
  const mam = q.m.filter(x => x.mam), vidZam = q.m.filter(x => !x.mam && x.vid), skryte = q.m.filter(x => !x.mam && !x.vid); st.slotu += mam.length; st.cipu += q.cip.length;
  const VEL = barevne ? 48 : 24, spatne = (l, znak) => l.find(x => x.nova !== barevne || x.vel !== VEL || !x.uvnitr || (barevne && x.znak !== znak));
  f(`${kde}: ${mam.length} získaných odznaků ${barevne ? 'barevně 48 px' : 'pixelově'} uvnitř políčka nad jménem`, q.m.length === POCET && mam.length === 8 && mam.every(x => x.vid) && !spatne(mam, true), JSON.stringify(spatne(mam, true) || [q.m.length, mam.length]));
  if (vidZam.length) f(`${kde}: zamčené odznaky mají šedý medailon se zámkem a čtou se (krytí ≥ 0,8)`, !spatne(vidZam, false) && vidZam.every(x => x.kryti >= .8), JSON.stringify(spatne(vidZam, false) || vidZam[0]));
  f(`${kde}: 1. stupeň ukazuje první 4 zamčené, 2. stupeň je schová`, vidZam.length === (g < 6 ? 4 : 0), String(vidZam.length));
  f(`${kde}: řada zámků ${barevne ? 've tvaru svých druhů po 36 px' : 'pixelově'}, tolik, kolik je schovaných`, q.cip.length === skryte.length && q.cip.length >= 10 && q.cip.every(x => x.nova === barevne && x.vel === (barevne ? 36 : 24)) && (!barevne || (q.cip.every((x, i) => x.tvar && x.tvar === q.tvary[i]) && new Set(q.tvary).size >= 3)), JSON.stringify([q.cip.length, skryte.length, new Set(q.tvary).size, q.cip[0]]));
  f(`${kde}: profil nejde posunout do strany`, q.sirka <= 0, String(q.sirka));
  f(kde + ': bez chyb na stránce', chyby.length === 0, chyby.slice(0, 2).join(' | ')); await c.close();
}
/* ── C) hub ── */
async function hub(b, base, [w, h], f, st, barevne = true) {
  const kde = `hub ${w} px`, { c, p, chyby } = await cista(b, base, w, h);
  await p.goto(base + '/prazdna'); await p.evaluate(() => { const s = ach => JSON.stringify({ name: 'TEST', xp: 10, level: 1, attrs: { calc: 0, geo: 0, anal: 0, craft: 0 }, done: {}, inv: [], ach }); localStorage.setItem('RPG_MAT_4', s({ crit: '2026-12-01' })); localStorage.setItem('RPG_MAT_6', s({ boot: '2026-12-01', lv5: '2026-12-02' })); localStorage.setItem('RPG_MAT_9', s({ boot: '2026-12-03', battle10: '2026-12-03' })); });
  await p.goto(base + '/projects/rpg-matematika.html'); await p.waitForLoadState('load'); await p.addStyleTag({ content: KLID }); await p.tap('#gp-more > summary');
  const q = await p.evaluate(() => { const pan = document.querySelector('.gprofile').getBoundingClientRect(), m = [...document.querySelectorAll('#gp-ach > span')].map(e => { const v = e.querySelector('svg'), r = v ? v.getBoundingClientRect() : new DOMRect(); return { nova: !!v && v.classList.contains('ik-obl'), znak: !!v && !!v.querySelector('g.znak'), vel: Math.round(r.width), x: r.left, y: r.top, r: r.right, b: r.bottom, uv: r.left >= pan.left && r.right <= pan.right, popis: e.getAttribute('aria-label') || '', role: e.getAttribute('role'), svg: v ? v.outerHTML.replace(/ik\d+_/g, '') : '' }; });
    let pres = 0; m.forEach((a, i) => m.slice(i + 1).forEach(z => { if (a.x < z.r - .5 && z.x < a.r - .5 && a.y < z.b - .5 && z.y < a.b - .5) pres++; }));
    const d = s => { const e = document.createElement('div'); e.innerHTML = s; return e.innerHTML; };
    return { m, pres, boot6: !!window.RPGOdznaky && d(m[0].svg) === d(RPGOdznaky.svg('boot', 6, 36).replace(/ik\d+_/g, '')), text: document.getElementById('gp-ach').textContent.trim(), cnt: document.getElementById('gp-ach-cnt').textContent, sirka: document.documentElement.scrollWidth - innerWidth }; });
  const VEL = barevne ? (w < 600 ? 40 : 36) : (w < 600 ? 40 : 24), mam = q.m.filter(x => !/zatím zamčeno/.test(x.popis)); st.hub += q.m.length;
  f(`${kde}: ${POCET} odznaků ${barevne ? 'barevně' : 'pixelově'} po ${VEL} px uvnitř panelu, žádný přes druhý`, q.m.length === POCET && q.pres === 0 && q.m.every(x => x.nova === barevne && x.vel === VEL && x.uv), JSON.stringify([q.m.length, q.pres, (q.m.find(x => x.nova !== barevne || x.vel !== VEL || !x.uv) || {}).vel]));
  f(`${kde}: získané jsou 4 a mají znak, ostatní zámek`, mam.length === 4 && q.cnt === `4/${POCET} ODZNAKŮ` && (!barevne || q.m.every(x => x.znak === !/zatím zamčeno/.test(x.popis))), mam.length + ' ' + q.cnt);
  if (barevne) f(`${kde}: „první úkol“ má kresbu nejnižšího ročníku, kde ho dítě získalo (6.)`, q.boot6);
  f(`${kde}: každý odznak má popis pro čtečku a žádné slovo navíc`, q.m.every(x => x.role === 'img' && x.popis.length > 3) && q.text === '', q.text.slice(0, 40));
  f(`${kde}: stránka se neposouvá do strany a nemá chyby`, q.sirka <= 0 && chyby.length === 0, q.sirka + ' ' + chyby[0]); await c.close();
}
const ROZMERY = [['telefon', 360, 740], ['iPad na šířku', 1080, 810]], HUBY = [[360, 740], [1180, 820]];
(async () => {
  console.log('\n── Odznaky (modul, hláška a profil v 7 hrách, hub) ──\n'); const t0 = Date.now(), b = await chromium.launch({ executablePath: EXEC }), st = { hlasek: 0, slotu: 0, cipu: 0, hub: 0 }; let kontrol = 0; const nalezy = [];
  const f = (n, c, d) => { kontrol++; if (!c) nalezy.push(n + (d ? ' — ' + d : '')); }, srv = await server(), base = adr(srv);
  const r = await modul(b, base, f); console.log(`  nejpodobnější dvojice ${r.nejbliz[1]}: ${(r.nejbliz[0] * 100).toFixed(0)} % odlišných bodů; nejblíž okraji ${(r.okraj / 4).toFixed(2)} jednotky; ${r.stinu} stínů a odlesků; nejmíň ${r.barvy} barev`);
  const bezModulu = s => s.replace(/<script defer src="\.\/rpg-odznaky\.js[^>]*><\/script>/, ''), holy = await server(Object.fromEntries([...HRY.map(g => `rpg-mat-${g}.html`), 'rpg-matematika.html'].map(n => [n, bezModulu]))), ZT = () => ({ hlasek: 0, slotu: 0, cipu: 0, hub: 0 });
  const fr = []; for (const g of HRY) for (const v of ROZMERY) fr.push(() => hra(b, base, g, v, f, st)); for (const v of HUBY) { fr.push(() => hub(b, base, v, f, st)); fr.push(() => hub(b, adr(holy), v, (n, c, d) => f('bez modulu, ' + n, c, d), ZT(), false)); }
  for (const g of [3, 9]) fr.push(() => hra(b, adr(holy), g, ['bez modulu', 1080, 810], f, ZT(), false));
  await Promise.all([0, 1, 2].map(async () => { while (fr.length) { const u = fr.shift(); try { await u(); } catch (e) { f('výjimka', false, e.message.split('\n')[0]); } } })); srv.close(); holy.close();
  nalezy.slice(0, 15).forEach(n => console.log('  ⚠ ' + n));
  ok(`${kontrol} kontrol bez nálezu (${Math.round((Date.now() - t0) / 1000)} s)`, nalezy.length === 0, nalezy.length + ' nálezů');
  ok(`prošlo ${st.hlasek} hlášek (7 her × 2 rozměry × 3 = 42), ${st.slotu} získaných odznaků (14 × 8 = 112), ${st.cipu} malých zámků (6 × 10 + 8 × 14 = 172), ${st.hub} odznaků v hubu (44)`, st.hlasek === 42 && st.slotu === 112 && st.cipu === 172 && st.hub === 44);

  console.log('\n── Sabotáže ──');
  const M = 'rpg-odznaky.js', SH = 'rpg-shared.js', HU = 'rpg-matematika.html';
  const sab = [
    ['chybí jeden odznak', M, s => s.replace(/^ {4}train50: \[/m, '    train51: ['), 'modul', /má kresbu i zámek/],
    ['znak přes rám', M, s => s.replace(/^( {4}root: \[.*), \[\.74, 0, 1\]\]/m, '$1, [.95, 0, 1]]'), 'modul', /nesahá na rám/],
    ['odlesk přes obrys (bez ořezu)', M, s => s.replace('window.RPGOdznaky = {', "const st = Z.crit[1]; Z.crit[1] = (t, p, o) => st(t, p, o) + pl('#fff', 'M20 20h20v4h-20z', .4); window.RPGOdznaky = {"), 'modul', /platné SVG bez vad/],
    ['dva ročníky se stejným prvním odznakem', M, s => s.replace('window.RPGOdznaky = {', "Z['boot-8'] = Z['boot-6']; window.RPGOdznaky = {"), 'modul', /jinou kresbu/],
    ['hláška kreslí starou ikonu', SH, s => s.replace('${obrazOdznaku(a,true,48)}', '${RPGIcons.svg(a.ic,24)}'), 'hra', /medailon svého ročníku/],
    ['životní úspěch zase bez obrázku', SH, s => s.replace("a.ic||'')?a.ic:'')", "a.ic||'')?'':'')"), 'hra', /životní úspěch/],
    ['hláška jen na půlku okna', SH, s => s.replace('translate(-50%,-170%);width:max-content}', 'translate(-50%,-170%)}'), 'telefon', /na jeden řádek/],
    ['profil kreslí staré ikony', 'rpg-mat-5.html', s => s.replace('${obrazOdznaku(a,!!(S.ach&&S.ach[a.id]),48)}', "${RPGIcons.svg((S.ach&&S.ach[a.id])?a.ic:'lock',24)}"), 'hra', /získaných odznaků/],
    ['zamčený odznak ukáže barevnou kresbu', M, s => s.replace('return mam ? this.svg(id, g, px) : this.zamek(id, px);', 'return this.svg(id, g, px);'), 'hra', /šedý medailon se zámkem/],
    ['malé zámky bez druhů', 'rpg-mat-5.html', s => s.replace(' data-ach="${a.id}"', ''), 'hra', /řada zámků/],
    ['hub se po načtení kreseb nepřekreslí', HU, s => s.replace('try{setStupen(_stupen);}catch(e){}', ''), 'hub', /barevně/],
    ['hub bere první odznak z posledního ročníku', HU, s => s.replace('if(!prvni&&S.ach.boot)', 'if(S.ach.boot)'), 'hub', /nejnižšího ročníku/],
    ['hub: osm sloupců na telefonu', HU, s => s.replace('grid-template-columns:repeat(6,1fr);gap:8px 5px', 'grid-template-columns:repeat(8,1fr);gap:8px 5px'), 'hub', /žádný přes druhý/]
  ];
  await Promise.all([0, 1, 2].map(async () => { while (sab.length) { const [jm, soubor, zm, co, rx] = sab.shift(), puv = cti(soubor); ok(`sabotáž „${jm}“ se aplikovala`, zm(puv) !== puv); const s = await server({ [soubor]: zm }), n = [], z = (t, c, d) => { if (!c) n.push(t + ' — ' + d); };
    try { if (co === 'modul') await modul(b, adr(s), z); else if (co === 'hub') await hub(b, adr(s), HUBY[0], z, ZT()); else await hra(b, adr(s), 5, ROZMERY[co === 'telefon' ? 0 : 1], z, ZT()); } catch (e) { n.push('výjimka ' + e.message.split('\n')[0]); } s.close();
    ok(`sabotáž „${jm}“ je chycena správnou kontrolou`, n.some(t => rx.test(t)), n.slice(0, 2).join(' | ') || 'prošla bez nálezu');
  } }));
  await b.close(); console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`); process.exit(fail ? 1 : 0);
})();
