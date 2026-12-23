/* Bossové podle jmen (22. 12. 2026, Vojtův pokyn) — každá mise má kresbu SVÉHO protivníka.
   Dřív měla jednu kresbu celá oblast: Kostlivec pirát, Kapitán s hákem i Hazardní duch byli tentýž modrý kosočtverec a jméno
   podle vlastního posouzení sedělo nejvýš u 39 ze 147 misí. Kresby: `rpg-bossove-<ročník>.js`, malíř `rpg-bossove.js`.

   A) kresby (Node), každý ročník, který má svůj soubor bossů:
      všech 21 misí a nic navíc · jméno u kresby = jméno v hře · rozměr 36 × 48 a hrubá verze 18 × 24 · dva různé snímky ·
      jen znaky palety, nikdy `O` (jádro ho přebarví na odlesk oblasti — oheň dělostřelce byl šedý) · obrys uzavřený ·
      žádné dvě kresby stejné · boss v OBOU snímcích buď stojí, nebo létá (jinak se škube).
   B) hra: v boji každé mise jádro kreslí jejího bosse (HD i `?hd=0`), 21 různých obrázků, žádná chyba stránky;
      když se soubor kreseb nenačte, boj běží s emoji a po samoopravě už s kresbou.
   C) sabotáže.

   Spusť: node tests/rpg-bossove.test.cjs */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), P = f => path.join(ROOT, 'projects', f), cti = f => fs.readFileSync(P(f), 'utf8');
const SV = require('./svet-sprity.cjs');
const ROCNIKY = [3, 4, 5, 6, 7, 8, 9];
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else { fail++; console.log('  ❌ ' + m + (d ? ' — ' + d : '')); } };

/* ── A) kresby ─────────────────────────────────────────────────────── */
function kresby(g, zdroj) {
  const w = {}; w.window = w; vm.createContext(w); vm.runInContext(cti('rpg-bossove.js') + '\n;\n' + (zdroj || cti(`rpg-bossove-${g}.js`)), w);
  return w.RPGBossove.svet(g);
}
const jmenaHry = g => { const o = {}; for (const m of cti(`rpg-mat-${g}.html`).matchAll(/id:\s*'(\d-\d)'[\s\S]{0,400}?mname:\s*'([^']+)'/g)) o[m[1]] = o[m[1]] || m[2]; return o; };
const jmenaKreseb = z => { const o = {}; for (const m of z.matchAll(/^    '(\d-\d)': \{\s+\/\/ (.+)$/gm)) o[m[1]] = m[2].trim(); return o; };
const prazdnych = g => { let e = 0; for (let r = g.length - 1; r >= 0 && /^\.+$/.test(g[r]); r--) e++; return e; };
const rozdil = (a, b) => { let n = 0; a.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== b[y][x]) n++; }); return n; };
const bezObrysu = g => { let n = 0; g.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.' && r[x] !== 'K' && [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => (g[y + a] || '')[x + b] === '.')) n++; }); return n; };
/* Z jaké předlohy má boss oči: šablona po bodech (`oko(g, x, y, ['.vv.', …])`), nebo společná funkce malíře (`g.oko`, `g.okoKulate`).
   Vojta 23. 12. 2026: ve 3. ročníku „mají všichni úplně stejný model očí“ — z jedné předlohy jich tehdy mělo oči 16 z 21. */
function predlohyOci(z) {
  const kdo = {}, casti = z.split(/^    '(\d-\d)': \{\s+\/\/ /m).slice(1);
  for (let i = 0; i < casti.length; i += 2) for (const m of casti[i + 1].matchAll(/\b(oko|oci|okoKulate)\(([^[\n;]*?)(?:(\[[^\]]*\])|\))/g)) (kdo[m[3] || m[1]] = kdo[m[3] || m[1]] || new Set()).add(casti[i]);
  return Object.values(kdo).map(s => [...s]).sort((a, b) => b.length - a.length);
}
function kontroly(g, zdroj) {
  const K = [], z = zdroj || cti(`rpg-bossove-${g}.js`); let s, m;
  try { s = kresby(g, z); m = Object.keys(s.grids); m.forEach(k => { void s.hd[k]; }); } catch (e) { return [['pad', false, 'kresby se složí bez chyby', e.message]]; }
  const hra = jmenaHry(g), jm = jmenaKreseb(z);
  K.push(['mise', m.length === 21 && Object.keys(hra).length === 21 && m.every(k => hra[k]), 'vlastního bosse má všech 21 misí a žádný není navíc', `${m.length} kreseb, ${Object.keys(hra).length} misí`]);
  const jinak = m.filter(k => jm[k] !== hra[k]);
  K.push(['jmena', !jinak.length, 'jméno u kresby je jméno protivníka ve hře', jinak.map(k => `${k}: ${jm[k]} ≠ ${hra[k]}`).join(', ')]);
  const tvar = m.filter(k => s.hd[k].length !== 2 || s.grids[k].length !== 2 || s.hd[k].some(q => q.length !== 48 || q.some(r => r.length !== 36)) || s.grids[k].some(q => q.length !== 24 || q.some(r => r.length !== 18)));
  K.push(['tvar', !tvar.length, 'HD 36 × 48, hrubá 18 × 24, po dvou snímcích', tvar.join(', ')]);
  const spol = 'KWR', cizi = [];
  for (const k of m) for (const c of new Set(s.hd[k].concat(s.grids[k]).flat().join(''))) if (c !== '.' && (c === 'O' || !(s.pals[k][c] || spol.includes(c)))) cizi.push(k + ':' + c);
  K.push(['znaky', !cizi.length && m.every(k => /^#[0-9a-f]{6}$/i.test(s.pals[k].A)), 'jen znaky vlastní palety, nikdy O (odlesk oblasti); barva A pro jiskry při porážce', cizi.join(', ')]);
  if (tvar.length) return K;
  /* naměřeno 22. 12. 2026 (4. ročník): snímky se liší nejméně o 36 bodů HD a 3 buňky hrubé verze */
  const stat = m.filter(k => rozdil(...s.hd[k]) < 20 || rozdil(...s.grids[k]) < 1);
  K.push(['pohyb', !stat.length, 'oba snímky se liší (boss se hýbe) v HD i v hrubé verzi', stat.join(', ')]);
  const obr = m.filter(k => s.hd[k].some(q => bezObrysu(q) > 0));
  K.push(['obrys', !obr.length, 'obrys HD kresby je uzavřený', obr.join(', ')]);
  /* jádro nechá létat bosse, který má v hrubé mřížce dole aspoň 3 prázdné řádky, a rozhoduje pro KAŽDÝ snímek zvlášť */
  const skub = m.filter(k => { const e = s.grids[k].map(prazdnych); return !(e.every(n => n >= 3) || e.every(n => n <= 1)); });
  K.push(['stoji', !skub.length, 'boss v obou snímcích stojí (≤ 1 prázdný řádek), nebo v obou létá (≥ 3)', skub.map(k => k + ' ' + s.grids[k].map(prazdnych).join('/')).join(', ')]);
  /* nejpodobnější dvojice (Nafukovač × Žralouček) se liší v 850 ze 1 728 bodů HD a 212 ze 432 buněk */
  let min = 1e9, kdo = '';
  for (let i = 0; i < m.length; i++) for (let j = 0; j < i; j++) { const r = Math.min(rozdil(s.hd[m[i]][0], s.hd[m[j]][0]) / 1728, rozdil(s.grids[m[i]][0], s.grids[m[j]][0]) / 432); if (r < min) { min = r; kdo = m[j] + ' × ' + m[i]; } }
  K.push(['ruzni', min >= 0.35, `žádní dva bossové nejsou stejní (nejpodobnější ${kdo} se liší ve ${(min * 100).toFixed(0)} % plochy, práh 35 %)`, kdo]);
  const pr = predlohyOci(z), nej = pr[0] || [];
  K.push(['oci', nej.length <= 4, `oči ze stejné předlohy má nejvýš pár bossů (${nej.length} z 21, ≤ 4; naměřeno 4 ve 4. ročníku, jinde 0–1)`, nej.join(', ')]);
  return K;
}

/* ── B) hra ────────────────────────────────────────────────────────── */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = uprav => http.createServer((q, r) => {
  const f = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let t = fs.readFileSync(f);
  if (uprav && uprav[0] === path.basename(f)) t = uprav[1](t.toString('utf8'));
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(t);
});
async function hra(b, g, uprav, o = {}) {              // o.kratce: sabotáž „bez samoopravy“ čeká 4 s místo 15 (samooprava běží 1 s po načtení); o.pomalu: snímky se zpozdí o tolik ms
  const srv = server(uprav); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const ctx = await b.newContext({ viewport: { width: 1080, height: 810 }, deviceScaleFactor: 2, reducedMotion: 'reduce' }), pg = await ctx.newPage(), chyby = [];
  pg.on('pageerror', e => chyby.push(e.message));
  if (o.pomalu) await ctx.addInitScript(ms => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = cb => setTimeout(() => raf(cb), ms); }, o.pomalu);
  let blok = !!o.bezKreseb;
  await ctx.route('**/*', r => { const u = r.request().url(); if (!u.startsWith('http://127.0.0.1')) return r.abort(); if (blok && u.includes(`rpg-bossove-${g}.js`)) { blok = false; return r.abort(); } return r.continue(); });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/projects/rpg-mat-${g}.html${o.q || ''}`);
  await pg.waitForFunction(() => typeof launchBattle === 'function' && typeof AREAS !== 'undefined');
  const boj = m => pg.evaluate(m => { S.tutorialDone = true; document.documentElement.classList.add('reduced-motion'); launchBattle(+m[0], m); }, m);
  const R = { chyby };
  if (o.bezKreseb) {
    await boj('4-1');
    R.nouze = await pg.evaluate(() => { const e = document.getElementById('bt-mon'); return { platno: !!document.querySelector('#bt-top canvas'), emoji: e.textContent, videt: e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' }; });
    await pg.waitForFunction(g => window.RPGBossove && RPGBossove.sada(g) && window['RPGSprites' + g] && window['RPGSprites' + g].hasBoss('4-1'), g, { timeout: o.kratce ? 4000 : 15000 }).catch(() => {});
    await pg.evaluate(() => exitBattle()); await boj('4-1');
    R.potom = await pg.evaluate(g => ({ platno: !!document.querySelector('#bt-top canvas'), boss: String(window['RPGSprites' + g].bossKey()) }), g);
  } else {
    R.mise = await pg.evaluate(() => AREAS.flatMap(a => a.missions.map(m => m.id)));
    R.boss = {}; R.obraz = {};
    if (o.jen) R.mise = R.mise.filter(m => o.jen.includes(m));
    for (const m of R.mise) {
      await boj(m);
      /* Hotovo = na místě bosse už něco je A dva snímky po sobě jsou stejné. Samotné „dva stejné snímky“ splní i dvě ještě prázdná
         plátna: na vytíženém stroji (18 stránek naráz) spadl 23. 12. 2026 běh na CI s otiskem 0 (KONTROLY #207). */
      await pg.waitForFunction(g => {
        const c = document.querySelector('#bt-top canvas'), A = window['RPGSprites' + g]; if (!c || !A) return false;
        const k = A.hdInfo().k, p = A.pos().boss, s = A.world().bosses.scale, d = c.getContext('2d').getImageData(Math.round(p.x * k), Math.round(p.y * k), Math.round(p.cols * s * k), Math.round(p.rows * s * k)).data;
        let plno = false; for (let i = 3; i < d.length && !plno; i += 4) plno = d[i] === 255;
        const u = c.toDataURL(), stejne = window.__ld === u; window.__ld = u; return plno && stejne;
      }, g, { timeout: 10000, polling: 120 });
      const r = await pg.evaluate(g => {               // výřez bosse bez pozadí nejde, proto se porovnávají mise TÉŽE oblasti (stejné pozadí)
        const c = document.querySelector('#bt-top canvas'), A = window['RPGSprites' + g], k = A.hdInfo().k, p = A.pos().boss, s = A.world().bosses.scale;
        const d = c.getContext('2d').getImageData(Math.round(p.x * k), Math.round(p.y * k), Math.round(p.cols * s * k), Math.round(p.rows * s * k)).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] * 65536 + d[i + 1] * 256 + d[i + 2]) >>> 0;
        return { boss: String(A.bossKey()), h, hd: A.isHd() };
      }, g);
      R.boss[m] = r.boss; R.obraz[m] = r.h; R.hd = r.hd;
    }
  }
  await ctx.close(); srv.close(); return R;
}
function hodnot(R, q) {
  const spatne = R.mise.filter(m => R.boss[m] !== m), oblast = {};
  R.mise.forEach(m => { (oblast[m[0]] = oblast[m[0]] || []).push(R.obraz[m]); });
  return [
    ['hra', R.mise.length === 21 && !spatne.length, `${q}: v boji každé z 21 misí se kreslí její boss`, spatne.map(m => `${m} → ${R.boss[m]}`).join(', ')],
    ['hra', Object.values(oblast).every(v => new Set(v).size === 3), `${q}: tři mise oblasti mají na plátně tři různé obrázky`, JSON.stringify(oblast)],
    ['hra', !R.chyby.length, `${q}: žádná chyba stránky`, R.chyby.join(' | ')],
  ];
}

(async () => {
  console.log('A) kresby'); ok(ROCNIKY.length >= 1, 'je co kontrolovat', ROCNIKY.join(','));
  for (const g of ROCNIKY) kontroly(g).forEach(([, c, t, d]) => ok(c, `${g}. ročník: ${t}`, d));

  const b = await chromium.launch();
  console.log('B) hra');
  await Promise.all(ROCNIKY.map(async g => {
    const [hd, stare, nouze] = await Promise.all([hra(b, g), hra(b, g, null, { q: '?hd=0' }), hra(b, g, null, { bezKreseb: true })]);
    hodnot(hd, `${g}. ročník HD`).concat(hodnot(stare, `${g}. ročník ?hd=0`)).forEach(([, c, t, d]) => ok(c, t, d));
    ok(hd.hd === true && stare.hd === false, `${g}. ročník: změřily se oba režimy`);
    ok(!nouze.nouze.platno && nouze.nouze.videt && nouze.nouze.emoji.length > 0, `${g}. ročník: bez souboru kreseb běží boj s emoji protivníka`, JSON.stringify(nouze.nouze));
    ok(nouze.potom.platno && nouze.potom.boss === '4-1', `${g}. ročník: stránka si kresby donačte a další boj už je má`, JSON.stringify(nouze.potom));
    ok(!nouze.chyby.length, `${g}. ročník: výpadek souboru kreseb nevyvolá chybu`, nouze.chyby.join(' | '));
  }));

  { const h = await hra(b, 4, null, { pomalu: 400, jen: ['2-1', '2-2', '2-3'] }), v = Object.values(h.obraz); ok(v.length === 3 && v.every(x => x) && new Set(v).size === 3, 'pomalý stroj (první snímek až za 0,4 s): plátno se čte, až když je na něm boss', JSON.stringify(h.obraz)); }

  console.log('C) sabotáže');
  const Z = cti('rpg-bossove-4.js'), blok = (z, k) => { const i = z.indexOf(`    '${k}': {`), j = z.indexOf("\n    },\n", i); return [i, j]; };
  const sabA = [
    ['dva bossové se stejnou kresbou', z => { const [i, j] = blok(z, '4-2'), [k, l] = blok(z, '4-1'); return z.slice(0, i) + z.slice(k, l).replace("'4-1'", "'4-2'").replace(/\/\/ .*/, '// KAPITÁN S HÁKEM') + z.slice(j); }, 'ruzni'],
    ['mise bez vlastního bosse', z => { const [i, j] = blok(z, '5-2'); return z.slice(0, i) + z.slice(j + 8); }, 'mise'],
    ['kresby dvou misí prohozené', z => z.replace("'6-1': {   // VÍROVÝ STROJ", "'6-1': {   // ČASOVÝ ČARODĚJ").replace("'6-2': {   // ČASOVÝ ČARODĚJ", "'6-2': {   // VÍROVÝ STROJ"), 'jmena'],
    ['barva O (jádro ji přebarví na odlesk)', z => { const [i, j] = blok(z, '3-2'); return z.slice(0, i) + z.slice(i, j).replace(/\bj:'/, "O:'").replace(/'j'/g, "'O'") + z.slice(j); }, 'znaky'],
    ['boss v jednom snímku létá a ve druhém stojí', z => { const [i, j] = blok(z, '4-3'), t = z.slice(i, j); return z.slice(0, i) + t.replace(/\n      \}/, '\n        if (d) g.box(17, 41, 18, 47, \'K\');\n      }') + z.slice(j); }, 'stoji'],
    ['boss bez pohybu', z => { const [i, j] = blok(z, '6-3'); return z.slice(0, i) + z.slice(i, j).replace('kresli(g, d) {', 'kresli(g, d) { d = 0;') + z.slice(j); }, 'pohyb'],
  ];
  for (const [n, fn, co] of sabA) { const t = fn(Z); ok(t !== Z, `sabotáž „${n}“ se aplikovala`); const p = kontroly(4, t).filter(([, c]) => !c).map(([k]) => k); ok(p.length === 1 && p[0] === co, `sabotáž „${n}“ shodí právě kontrolu „${co}“`, p.join(', ')); }
  { const z = cti('rpg-bossove-3.js'), t = z.replace(/(\bo(?:ko|ci)\(g,[^[\n;]*?)\[[^\]]*\]/g, "$1['WWWW', 'vvWW']"); ok(t !== z, 'sabotáž „všichni stejné oči“ se aplikovala');
    const p = kontroly(3, t).filter(([, c]) => !c).map(([k]) => k); ok(p.length === 1 && p[0] === 'oci' && predlohyOci(z).length >= 16, 'sabotáž „všichni stejné oči“ je chycena právě kontrolou očí', p.join(',') + ' předloh ' + predlohyOci(z).length); }
  { const t = cti('rpg-bossove.js'), t2 = t.replace('b.kresli(p, d); const h = p.uzavri().radky();', 'b.kresli(p, d); const h = p.radky();'); ok(t2 !== t, 'sabotáž „obrys se neuzavře“ se aplikovala');
    const w = {}; w.window = w; vm.createContext(w); vm.runInContext(t2 + '\n;\n' + Z, w); const s = w.RPGBossove.svet(4); ok(Object.keys(s.hd).some(k => s.hd[k].some(q => bezObrysu(q) > 0)), 'sabotáž „obrys se neuzavře“ je vidět v kontrole obrysu'); }
  const sabB = [
    ['hra jádru neřekne misi', ['rpg-mat-4.html', t => t.replace('RPGSprites4.spawn(aid,BT._bossStartDamage,mid);', 'RPGSprites4.spawn(aid,BT._bossStartDamage);')]],
    ['jádro misi ignoruje', ['rpg-sprite-core.js', t => t.replace('curBoss = bossKey(mid);', 'curBoss = bossKey();')]],
  ];
  await Promise.all(sabB.map(async ([n, u]) => { const t = cti(u[0]); ok(u[1](t) !== t, `sabotáž „${n}“ se aplikovala`); ok(hodnot(await hra(b, 4, u), 'x').some(([, c]) => !c), `sabotáž „${n}“ je chycena`); }));
  { const u = ['rpg-mat-4.html', t => t.replace('doplnKresbyBossu(4);', '')]; const t = cti(u[0]); ok(u[1](t) !== t, 'sabotáž „bez samoopravy“ se aplikovala');
    const srvR = await hra(b, 4, u, { bezKreseb: true, kratce: true }); ok(!srvR.potom.platno, 'sabotáž „bez samoopravy“ je chycena', JSON.stringify(srvR.potom)); }
  await b.close();
  console.log(`\nVÝSLEDEK: ${pass} ✅ / ${fail} ❌`); process.exit(fail ? 1 : 0);
})();
