/* ═══════════════════════════════════════════════════════════════════
   ODZNAKY — barevné medailony (`projects/rpg-odznaky.js`, 25. 12. 2026)
   A) modul: 28 kreseb (21 odznaků společných všem ročníkům + „první úkol“ podle světa 7×) a 4 zamčené medailony, od 25. 12. 2026 mřížky 32 × 32; měří je
      `tests/ikony-mer.cjs` (tentýž metr jako obrázky oblastí a artefakty). Navíc MEZERA MEZI ZNAKEM A RÁMEM: silueta a čtyři krajní vrstvy bodů (obrys, dvě
      vrstvy kovu, vnitřní obrys) musí být u všech odznaků jednoho druhu stejné. Ve vektorech ležel znak na rámu u 21 z 22 prvních kreseb, v mřížce u jedné
      (tužka v boot-8). Každé `id` z `ACH` všech 7 her i hubu má kresbu.
   B) skutečná cesta v 7 hrách: první správná odpověď ťuknutím → hláška „ODZNAK ODEMČEN“ s medailonem svého ročníku na JEDEN řádek nadpisu;
      profil přes tlačítko: získané barevně, zamčené v šedé se zámkem, řada malých zámků ve tvaru svých druhů
   C) hub: 22 odznaků po 32/48 px, žádný přes druhý, popis pro čtečku; kresby jsou `defer`, takže se panel musí po načtení překreslit
   D) hlášky, které odznak nejsou: odměna za souboj (pixelová ikona) a životní úspěch (emoji; do 25. 12. 2026 vyjížděla BEZ obrázku)
   E) bez modulu hry i hub ukážou pixelové ikony a nespadnou
   F) sabotáže (soubory se mění při podání)
   ═══════════════════════════════════════════════════════════════════ */
'use strict';
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), { merSadu, zdroj, cele } = require('./ikony-mer.cjs');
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
const cista = async (b, base, w, h, dpr) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true, isMobile: w < 900 }); await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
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
  const z = zdroj(await p.evaluate(u => fetch(u).then(x => x.text()), base + '/projects/rpg-odznaky.js'));
  f('modul: 32 mřížek 32 × 32, každé písmeno má barvu a každá barva použití', z.klice.length === 32 && z.chyby.length === 0, z.klice.length + '; ' + z.chyby.slice(0, 4).join(' | '));
  f('modul: 28 kreseb a 4 zámky, jen plné čtverečky bez přechodů a mlhy', jmena.length === 32 && r.pocet === 32 && r.chyby.length === 0, `${r.pocet}; ` + r.chyby.slice(0, 4).map(pojmenuj).join(' | '));
  f('modul: každé dva obrázky se liší aspoň ve 14 % bodů', r.nejbliz[0] >= .14, r.nejbliz[0] + ' ' + pojmenuj(r.nejbliz[1]));
  f('modul: nejmíň 6 barev v každém obrázku', r.barvy >= 6, String(r.barvy));
  // znak proti rámu: krajní vrstvy (vzdálenost od průhledna v zamčeném medailonu téhož druhu) mají mít barvu, kterou tam má většina odznaků druhu
  const druhy = await p.evaluate(() => RPGOdznaky.klice().map(k => [k, RPGOdznaky.druh(k.replace(/-\d$/, ''))])), ven = []; let bodu = 0;
  const barva = (k, x, y) => { const [b, r] = z.mrizky[k] || [[], []], c = (r[y] || '')[x]; if (!c || c === '.') return null; const h = b[c.charCodeAt(0) - 97] || '000000'; return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const vzd = (a, c) => !a && !c ? 0 : !a || !c ? 999 : a.reduce((s, v, i) => s + Math.abs(v - c[i]), 0), okoli = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const d of new Set(druhy.map(x => x[1]))) { const kl = druhy.filter(x => x[1] === d).map(x => x[0]), vr = Array.from({ length: 32 }, (_, y) => Array.from({ length: 32 }, (_, x) => barva('zamek-' + d, x, y) ? 9 : 0));
    for (let s = 1; s <= 4; s++) for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (vr[y][x] === 9 && okoli.some(([a, c]) => ((vr[y + c] || [])[x + a] || 0) === s - 1)) vr[y][x] = s;
    for (const k of kl) { let vad = 0; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const ja = barva(k, x, y); if (!vr[y][x]) { if (ja) vad++; continue; } if (!ja) { vad++; continue; } if (vr[y][x] > 4) continue; bodu++;
      const sousedi = kl.map(q => barva(q, x, y)); if (sousedi.filter(q => vzd(q, ja) <= 90).length * 2 <= kl.length) vad++; } if (vad) ven.push(k + ': ' + vad + ' bodů'); } }
  f('modul: žádný znak nesahá na rám medailonu a silueta je celá', ven.length === 0 && bodu > 28 * 300, bodu + '; ' + ven.slice(0, 5).join(' | '));
  const zdroje = [...HRY.map(g => [g, idZ(`rpg-mat-${g}.html`)]), ['hub', idZ('rpg-matematika.html')]];
  const chybi = await p.evaluate(z => z.flatMap(([g, ids]) => ids.filter(i => !RPGOdznaky.obraz(i, g === 'hub' ? 9 : g, true, 48) || !RPGOdznaky.obraz(i, g, false, 48) || !RPGOdznaky.druh(i)).map(i => g + ':' + i)), zdroje);
  f(`modul: ${zdroje.length} × ${POCET} odznaků ze seznamů her a hubu má kresbu i zámek`, chybi.length === 0 && zdroje.every(z => z[1].length === POCET), zdroje.map(z => z[1].length).join() + ' ' + chybi.slice(0, 5).join());
  const jine = await p.evaluate(() => { const b = [3, 4, 5, 6, 7, 8, 9].map(g => RPGOdznaky.svg('boot', g, 48));
    return { boot: new Set(b).size, cizi: [RPGOdznaky.svg('constructor', 5, 48), RPGOdznaky.svg('boot', 2, 48), RPGOdznaky.svg('boot', '', 48), RPGOdznaky.svg(null, null, 48), RPGOdznaky.zamek('__proto__', 48), RPGOdznaky.obraz('gach-tasks-1k', 5, true, 48), RPGOdznaky.obraz('b', 5, false, 48)].filter(Boolean).length }; });
  f('modul: „první úkol“ má v každém ročníku jinou kresbu', jine.boot === 7, String(jine.boot)); f('modul: neznámé odznaky vrátí prázdno', jine.cizi === 0, String(jine.cizi));
  await p.close(); return { ...r, nejbliz: [r.nejbliz[0], pojmenuj(r.nejbliz[1])] };
}
/* ── B, D) hra ── */
async function hra(b, base, g, [jr, w, h, dpr], f, st, barevne = true) {
  const kde = `g${g} ${jr}`, sedi = (v, cil, stara) => barevne ? cele(v, dpr, cil) : Math.round(v) === stara, { c, p, chyby } = await cista(b, base, w, h, dpr);
  await p.goto(`${base}/projects/rpg-mat-${g}.html`); await p.waitForFunction(() => typeof startGame === 'function'); await p.addStyleTag({ content: KLID }); await p.fill('#ni', 'Test');
  await p.evaluate(() => { startGame(); S.tutorialDone = true; S.ach = {}; window.adaptMaybeSwap = () => {}; const ar = AREAS[0];
    for (const m of ar.missions) { launchBattle(ar.id, m.id); if (BT.mcMode) continue; BT.tasks[0] = { text: 'Kolik je 2 + 3?', ans: 5, hints: ['', '', ''] }; BT.mini = {}; BT.tasks.forEach((_, i) => BT.mini[i] = null); BT.idx = 0; renderTask(); return; } });
  await p.waitForFunction(() => !document.getElementById('bt-ans').disabled && !document.getElementById('attack-btn').disabled); await p.fill('#bt-ans', '5');
  // `rust` = getComputedStyle spolehlivě říká, na kolik řádků nadpis vyšel; měří se dřív, než hláška po 2,2 s odjede
  const hlaska = () => p.waitForFunction(() => { const t = document.querySelector('.ach-toast.show'); if (!t || t.dataset.zmereno) return null; t.dataset.zmereno = 1;
    const q = t.getBoundingClientRect(), v = t.querySelector('.ach-toast-ic svg'), r = v && v.getBoundingClientRect(), n = t.querySelector('.ach-toast-h'), rad = document.createRange(); rad.selectNodeContents(n);
    return { svg: v ? v.outerHTML : '', ic: t.querySelector('.ach-toast-ic').textContent.trim(), vel: r ? r.width : 0, uvnitr: q.left >= 0 && q.right <= innerWidth && q.top >= 0, radku: new Set([...rad.getClientRects()].map(e => Math.round(e.top))).size, jmeno: t.querySelector('.ach-toast-n').textContent, dotyk: getComputedStyle(t).pointerEvents }; }).then(h => h.jsonValue());
  const cekam = hlaska(); await p.tap('#attack-btn'); const t1 = await cekam; st.hlasek++;
  const ma = await p.evaluate(g => ({ svg: window.RPGOdznaky ? RPGOdznaky.svg('boot', g, 48) : '', jmeno: ACH.find(a => a.id === 'boot').nm }), g);
  const norm = s => s.replace(/\s+/g, ' ').replace(/\/>|><\/\w+>/g, '>');
  f(`${kde}: hláška po prvním úkolu má ${barevne ? 'medailon svého ročníku 48 px' : 'pixelovou ikonu'}`, t1.jmeno === ma.jmeno && t1.ic === '' && (barevne ? sedi(t1.vel, 48) && await p.evaluate(([a, b]) => { const d = s => { const e = document.createElement('div'); e.innerHTML = s; return e.innerHTML; }; return d(a) === d(b); }, [t1.svg, ma.svg]) : Math.round(t1.vel) === 24 && !/ik-obl/.test(t1.svg)), JSON.stringify([t1.jmeno, t1.ic, t1.vel]) + norm(t1.svg).slice(0, 60));
  f(`${kde}: hláška je celá v okně, nadpis na jeden řádek, dotyk propouští`, t1.uvnitr && t1.radku === 1 && t1.dotyk === 'none', JSON.stringify([t1.uvnitr, t1.radku, t1.dotyk]));
  // hlášky, které odznak nejsou
  await p.evaluate(() => { _achQ.length = 0; document.querySelectorAll('.ach-toast').forEach(e => e.remove()); _achBusy = false; achToast({ ic: 'swords', nm: 'Odměna za souboj' }); }); const t2 = await hlaska();
  await p.evaluate(() => { _achQ.length = 0; document.querySelectorAll('.ach-toast').forEach(e => e.remove()); _achBusy = false; wBump('tasks', 1000); }); const t3 = await hlaska(); st.hlasek += 2;
  f(`${kde}: odměna za souboj má pixelovou ikonu`, Math.round(t2.vel) === 24 && !/ik-obl/.test(t2.svg) && t2.ic === '', JSON.stringify([t2.vel, t2.ic]));
  f(`${kde}: životní úspěch má v hlášce svůj obrázek (emoji)`, t3.jmeno === 'Znalec' && t3.ic === '📚', JSON.stringify([t3.jmeno, t3.ic]));
  // profil přes tlačítko; získané: každý třetí a první
  await p.evaluate(() => { S.ach = {}; ACH.forEach((a, i) => { if (i % 3 === 0) S.ach[a.id] = '2026-12-25'; }); saveS(); exitBattle(); go('map'); });
  await p.evaluate(() => document.querySelectorAll('.ach-toast').forEach(e => e.remove())); await p.tap('#s-map [onclick*="profile"]'); await p.waitForSelector('#s-profile.active, #s-profile.on, #s-profile', { state: 'visible' });
  const q = await p.evaluate(RPG_ROCNIK => { const m = [], obsah = s => { const e = document.createElement('div'); e.innerHTML = s; return e.firstChild ? e.firstChild.innerHTML : ''; }, stejne = (v, s) => v.innerHTML === obsah(s);
    for (const s of document.querySelectorAll('#pr-ach .ach-slot')) { const v = s.querySelector('.ach-ic svg'), vid = s.getClientRects().length > 0, k = s.getBoundingClientRect(), r = v && v.getBoundingClientRect(), nm = s.querySelector('.ach-nm').getBoundingClientRect();
      m.push({ id: s.dataset.ach, mam: s.classList.contains('have'), vid, nova: !!v && v.classList.contains('ik-obl'), znak: !!v && !!window.RPGOdznaky && stejne(v, RPGOdznaky.svg(s.dataset.ach, RPG_ROCNIK, 48)), zamek: !!v && !!window.RPGOdznaky && stejne(v, RPGOdznaky.zamek(s.dataset.ach, 48)), vel: r ? r.width : 0, uvnitr: !!r && r.left >= k.left && r.right <= k.right && r.top >= k.top && r.bottom <= nm.top + .5, kryti: +getComputedStyle(s).opacity }); }
    const cip = [...document.querySelectorAll('#pr-ach + .pz-rada .pz-cip')].map(e => { const v = e.querySelector('svg'); return { nova: !!v && v.classList.contains('ik-obl'), vel: v ? v.getBoundingClientRect().width : 0, tvar: v ? v.innerHTML : '' }; });
    const maji = window.RPGOdznaky ? [...document.querySelectorAll('#pr-ach .ach-slot')].filter(s => !s.getClientRects().length).map(s => obsah(RPGOdznaky.zamek(s.dataset.ach, 32))) : [];
    return { m, cip, tvary: maji, sirka: document.documentElement.scrollWidth - innerWidth }; }, g);
  const mam = q.m.filter(x => x.mam), vidZam = q.m.filter(x => !x.mam && x.vid), skryte = q.m.filter(x => !x.mam && !x.vid); st.slotu += mam.length; st.cipu += q.cip.length;
  const spatne = (l, znak) => l.find(x => x.nova !== barevne || !sedi(x.vel, 48, 24) || !x.uvnitr || (barevne && (x.znak !== znak || x.zamek === znak)));
  f(`${kde}: ${mam.length} získaných odznaků ${barevne ? 'barevně 48 px' : 'pixelově'} uvnitř políčka nad jménem`, q.m.length === POCET && mam.length === 8 && mam.every(x => x.vid) && !spatne(mam, true), JSON.stringify(spatne(mam, true) || [q.m.length, mam.length]));
  if (vidZam.length) f(`${kde}: zamčené odznaky mají šedý medailon se zámkem a čtou se (krytí ≥ 0,8)`, !spatne(vidZam, false) && vidZam.every(x => x.kryti >= .8), JSON.stringify(spatne(vidZam, false) || vidZam[0]));
  f(`${kde}: 1. stupeň ukazuje první 4 zamčené, 2. stupeň je schová`, vidZam.length === (g < 6 ? 4 : 0), String(vidZam.length));
  f(`${kde}: řada zámků ${barevne ? 've tvaru svých druhů po 32 px' : 'pixelově'}, tolik, kolik je schovaných`, q.cip.length === skryte.length && q.cip.length >= 10 && q.cip.every(x => x.nova === barevne && sedi(x.vel, 32, 24)) && (!barevne || (q.cip.every((x, i) => x.tvar && x.tvar === q.tvary[i]) && new Set(q.tvary).size >= 3)), JSON.stringify([q.cip.length, skryte.length, new Set(q.tvary).size, q.cip[0]]));
  f(`${kde}: profil nejde posunout do strany`, q.sirka <= 0, String(q.sirka));
  f(kde + ': bez chyb na stránce', chyby.length === 0, chyby.slice(0, 2).join(' | ')); await c.close();
}
/* ── C) hub ── */
async function hub(b, base, [w, h, dpr], f, st, barevne = true) {
  const kde = `hub ${w} px`, { c, p, chyby } = await cista(b, base, w, h, dpr);
  await p.goto(base + '/prazdna'); await p.evaluate(() => { const s = ach => JSON.stringify({ name: 'TEST', xp: 10, level: 1, attrs: { calc: 0, geo: 0, anal: 0, craft: 0 }, done: {}, inv: [], ach }); localStorage.setItem('RPG_MAT_4', s({ crit: '2026-12-01' })); localStorage.setItem('RPG_MAT_6', s({ boot: '2026-12-01', lv5: '2026-12-02' })); localStorage.setItem('RPG_MAT_9', s({ boot: '2026-12-03', battle10: '2026-12-03' })); });
  await p.goto(base + '/projects/rpg-matematika.html'); await p.waitForLoadState('load'); await p.addStyleTag({ content: KLID }); await p.tap('#gp-more > summary');
  const q = await p.evaluate(() => { const obsah = s => { const e = document.createElement('div'); e.innerHTML = s; return e.firstChild ? e.firstChild.innerHTML : ''; }, ZAMKY = window.RPGOdznaky ? ['crit', 'boot', 'master1', 'battlewin'].map(i => obsah(RPGOdznaky.zamek(i, 32))) : []; const pan = document.querySelector('.gprofile').getBoundingClientRect(), m = [...document.querySelectorAll('#gp-ach > span')].map(e => { const v = e.querySelector('svg'), r = v ? v.getBoundingClientRect() : new DOMRect(); return { nova: !!v && v.classList.contains('ik-obl'), zamek: !!v && !!window.RPGOdznaky && ZAMKY.includes(v.innerHTML), vel: r.width, x: r.left, y: r.top, r: r.right, b: r.bottom, uv: r.left >= pan.left && r.right <= pan.right, popis: e.getAttribute('aria-label') || '', role: e.getAttribute('role'), svg: v ? v.innerHTML : '' }; });
    let pres = 0; m.forEach((a, i) => m.slice(i + 1).forEach(z => { if (a.x < z.r - .5 && z.x < a.r - .5 && a.y < z.b - .5 && z.y < a.b - .5) pres++; }));
    return { m, pres, boot6: !!window.RPGOdznaky && m[0].svg === obsah(RPGOdznaky.svg('boot', 6, 32)), text: document.getElementById('gp-ach').textContent.trim(), cnt: document.getElementById('gp-ach-cnt').textContent, sirka: document.documentElement.scrollWidth - innerWidth }; });
  const VEL = barevne ? (w < 600 ? 48 : 32) : 24, sedi = v => barevne ? cele(v, dpr, VEL) : Math.round(v) === VEL, mam = q.m.filter(x => !/zatím zamčeno/.test(x.popis)); st.hub += q.m.length;
  f(`${kde}: ${POCET} odznaků ${barevne ? 'barevně' : 'pixelově'} po ${VEL} px uvnitř panelu, žádný přes druhý`, q.m.length === POCET && q.pres === 0 && q.m.every(x => x.nova === barevne && sedi(x.vel) && x.uv), JSON.stringify([q.m.length, q.pres, (q.m.find(x => x.nova !== barevne || !sedi(x.vel) || !x.uv) || {}).vel]));
  f(`${kde}: získané jsou 4 a mají znak, ostatní zámek`, mam.length === 4 && q.cnt === `4/${POCET} ODZNAKŮ` && (!barevne || q.m.every(x => x.zamek === /zatím zamčeno/.test(x.popis))), mam.length + ' ' + q.cnt);
  if (barevne) f(`${kde}: „první úkol“ má kresbu nejnižšího ročníku, kde ho dítě získalo (6.)`, q.boot6);
  f(`${kde}: každý odznak má popis pro čtečku a žádné slovo navíc`, q.m.every(x => x.role === 'img' && x.popis.length > 3) && q.text === '', q.text.slice(0, 40));
  f(`${kde}: stránka se neposouvá do strany a nemá chyby`, q.sirka <= 0 && chyby.length === 0, q.sirka + ' ' + chyby[0]); await c.close();
}
const ROZMERY = [['telefon', 360, 740, 3], ['iPad na šířku', 1080, 810, 2]], HUBY = [[360, 740, 3], [390, 844, 2], [1180, 820, 2], [1366, 768, 1]];
(async () => {
  console.log('\n── Odznaky (modul, hláška a profil v 7 hrách, hub) ──\n'); const t0 = Date.now(), b = await chromium.launch({ executablePath: EXEC }), st = { hlasek: 0, slotu: 0, cipu: 0, hub: 0 }; let kontrol = 0; const nalezy = [];
  const f = (n, c, d) => { kontrol++; if (!c) nalezy.push(n + (d ? ' — ' + d : '')); }, srv = await server(), base = adr(srv);
  const r = await modul(b, base, f); console.log(`  nejpodobnější dvojice ${r.nejbliz[1]}: ${(r.nejbliz[0] * 100).toFixed(0)} % odlišných bodů; ${r.barvy}–${r.nejvic} barev`);
  const bezModulu = s => s.replace(/<script defer src="\.\/rpg-odznaky\.js[^>]*><\/script>/, ''), holy = await server(Object.fromEntries([...HRY.map(g => `rpg-mat-${g}.html`), 'rpg-matematika.html'].map(n => [n, bezModulu]))), ZT = () => ({ hlasek: 0, slotu: 0, cipu: 0, hub: 0 });
  const fr = []; for (const g of HRY) for (const v of ROZMERY) fr.push(() => hra(b, base, g, v, f, st)); for (const v of HUBY) { fr.push(() => hub(b, base, v, f, st)); fr.push(() => hub(b, adr(holy), v, (n, c, d) => f('bez modulu, ' + n, c, d), ZT(), false)); }
  for (const g of [3, 9]) fr.push(() => hra(b, adr(holy), g, ['bez modulu', 1080, 810, 2], f, ZT(), false));
  await Promise.all([0, 1, 2].map(async () => { while (fr.length) { const u = fr.shift(); try { await u(); } catch (e) { f('výjimka', false, e.message.split('\n')[0]); } } })); srv.close(); holy.close();
  nalezy.slice(0, 15).forEach(n => console.log('  ⚠ ' + n));
  ok(`${kontrol} kontrol bez nálezu (${Math.round((Date.now() - t0) / 1000)} s)`, nalezy.length === 0, nalezy.length + ' nálezů');
  ok(`prošlo ${st.hlasek} hlášek (7 her × 2 rozměry × 3 = 42), ${st.slotu} získaných odznaků (14 × 8 = 112), ${st.cipu} malých zámků (6 × 10 + 8 × 14 = 172), ${st.hub} odznaků v hubu (4 × 22 = 88)`, st.hlasek === 42 && st.slotu === 112 && st.cipu === 172 && st.hub === 88);

  console.log('\n── Sabotáže ──');
  const M = 'rpg-odznaky.js', SH = 'rpg-shared.js', HU = 'rpg-matematika.html';
  const sab = [
    ['chybí jeden odznak', M, s => s.replace("'train50': [", "'train51': ["), 'modul', /má kresbu i zámek/],
    ['znak přes rám', M, s => s.replace(/('root': \['[^']*', \[\n(?: +'[a-z.]{32}',\n){15} +'...)..../, '$1aaaa'), 'modul', /nesahá na rám/],
    ['silueta s dírou', M, s => s.replace(/('root': \['[^']*', \[\n(?: +'[a-z.]{32}',\n){15} +'..)[a-z]/, '$1.'), 'modul', /silueta je celá/],
    ['dva ročníky se stejným prvním odznakem', M, s => s.replace('window.RPGOdznaky = {', "O['boot-8'] = O['boot-6']; window.RPGOdznaky = {"), 'modul', /jinou kresbu/],
    ['hláška kreslí starou ikonu', SH, s => s.replace('${obrazOdznaku(a,true,48)}', '${RPGIcons.svg(a.ic,24)}'), 'hra', /medailon svého ročníku/],
    ['životní úspěch zase bez obrázku', SH, s => s.replace("a.ic||'')?a.ic:'')", "a.ic||'')?'':'')"), 'hra', /životní úspěch/],
    ['hláška jen na půlku okna', SH, s => s.replace('translate(-50%,-170%);width:max-content}', 'translate(-50%,-170%)}'), 'telefon', /na jeden řádek/],
    ['profil kreslí staré ikony', 'rpg-mat-5.html', s => s.replace('${obrazOdznaku(a,!!(S.ach&&S.ach[a.id]),48)}', "${RPGIcons.svg((S.ach&&S.ach[a.id])?a.ic:'lock',24)}"), 'hra', /získaných odznaků/],
    ['zamčený odznak ukáže barevnou kresbu', M, s => s.replace('return mam ? this.svg(id, g, px) : this.zamek(id, px);', 'return this.svg(id, g, px);'), 'hra', /šedý medailon se zámkem/],
    ['malé zámky bez druhů', 'rpg-mat-5.html', s => s.replace(' data-ach="${a.id}"', ''), 'hra', /řada zámků/],
    ['hub se po načtení kreseb nepřekreslí', HU, s => s.replace('try{setStupen(_stupen);}catch(e){}', ''), 'hub', /barevně/],
    ['hub bere první odznak z posledního ročníku', HU, s => s.replace('if(!prvni&&S.ach.boot)', 'if(S.ach.boot)'), 'hub', /nejnižšího ročníku/],
    ['hub: devět sloupců na telefonu', HU, s => s.replace('repeat(auto-fill,minmax(48px,1fr));gap:8px 4px', 'repeat(9,1fr);gap:8px 4px'), 'hub', /žádný přes druhý/]
  ];
  await Promise.all([0, 1, 2].map(async () => { while (sab.length) { const [jm, soubor, zm, co, rx] = sab.shift(), puv = cti(soubor); ok(`sabotáž „${jm}“ se aplikovala`, zm(puv) !== puv); const s = await server({ [soubor]: zm }), n = [], z = (t, c, d) => { if (!c) n.push(t + ' — ' + d); };
    try { if (co === 'modul') await modul(b, adr(s), z); else if (co === 'hub') await hub(b, adr(s), HUBY[0], z, ZT()); else await hra(b, adr(s), 5, ROZMERY[co === 'telefon' ? 0 : 1], z, ZT()); } catch (e) { n.push('výjimka ' + e.message.split('\n')[0]); } s.close();
    ok(`sabotáž „${jm}“ je chycena správnou kontrolou`, n.some(t => rx.test(t)), n.slice(0, 2).join(' | ') || 'prošla bez nálezu');
  } }));
  await b.close(); console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`); process.exit(fail ? 1 : 0);
})();
