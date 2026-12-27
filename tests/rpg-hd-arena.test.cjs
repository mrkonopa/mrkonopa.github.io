/* ═══════════════════════════════════════════════════════════════════════════════════════════════
   HD aréna (pilot 16. 12. 2026, Vojtovo zadání „obrázky u misí jsou moc pixelované“) — `?hd=1`.
   Změřeno před úpravou (iPad 10,2″ na šířku): bitmapa arény 359×200 (3.–5. ročník 351×200) = CSS rozměr, na Retině ji prohlížeč
   jen zdvojí; buňka spritu 5 px (parťák 4 px) = 10 bodů displeje; kreslení stálo ≈ 1 038 volání plátna na snímek (5. ročník, klid).
   HD režim (od 22. 12. 2026 výchozí ZAPNUTO, vypíná ho `?hd=0`): bitmapa ve fyzických pixelech, sprity upečené do bitmapy a kreslené OSTŘE;
   5. ročník má ručně dokreslené mřížky ve 2× jemnějším rozlišení (od 17. 12. 2026 místo strojového vyhlazení Scale2x, které
   vypadalo uměle) a bohatší pozadí (`paintStaticHD` + `paintAnimHD`). Naměřeno: ≈ 51–54 volání na snímek.

   Co se hlídá
     A) Node: HD kresby 5. ročníku — 23 dvojic mřížka → HD mřížka, přesně 2× rozměr, jen znaky své palety (hrdina jen znaky,
        které znají skiny), silueta sedí na původní mřížku (shoda ≥ 0,82), nádech a zásah hrdiny jako v původní kresbě.
        Od 20. 12. 2026 i oči a detaily: u parťáků bělmo, červená a obrys či zornice u nich přesně 2× původní kresby
        (bílá jen kde je v původní, lesk jen u zornice 4 × 4), oči hrdiny obě stejné a žádné nechybí, v pózách bez ostrůvků
        pod 10 bodů (zbytek rekvizity u ruky); sabotáže těchto kontrol musí shodit PRÁVĚ svou kontrolu.
        Od 20. 12. 2026 všech 7 ročníků (3.–9.): Node část i ostré kreslení v prohlížeči (`ostre@g3` … `ostre@g9`).
        Od 20. 12. 2026 i ruce hrdiny: dlaň u rekvizity v klidu, nápřahu, seku, výstřelu a kouzlu, žádná póza se nerozpadá na kusy
        (meč nevisí), u hrdiny pokrytí původní siluety místo shody (přidané paže shodu snižují); 3 sabotáže rukou.
     B) Prohlížeč (5. a 9. ročník, iPad na šířku, DPR 1 a 2):
        1. bez parametru je HD zapnuté ve všech 7 hrách; s `?hd=0` se NIC nemění proti původní aréně: bitmapa = CSS rozměr i na DPR 2,
        2. s `?hd=1`: bitmapa = CSS × DPR, logické souřadnice hrdiny a bosse (`pos()`) jsou STEJNÉ jako mimo HD,
        3. kreslení je levné: ≤ ¼ volání na snímek proti režimu bez HD a žádné nové plátno za snímek (ani s aktivním skinem),
        4. HD pozadí všech 7 světů (od 21. 12. 2026, dřív jen 5. ročník): statická vrstva jednou, pohyblivá každý snímek,
           pod reduced-motion žádná pohyblivá,
        5. sprity se kreslí ostře (bez vyhlazení), 5. ročník z HD mřížek (40×58, 28×28, 36×48), a skin se v HD přebarví,
        6. 9. ročník: okna hrdiny a bosse mají v HD skoro stejnou průměrnou barvu jako mimo HD,
        7. HD pozadí nezhorší čitelnost hrdiny ani bosse ve všech 7 světech × 7 oblastech (od 21. 12. 2026; dřív jen jas 5. ročníku):
           průměrný kontrast obrysu proti skutečnému pozadí ≥ 0,90 původního (naměřeno nejhůř 0,913) a splývající část obrysu
           nejvýš o 10 bodů větší (naměřeno nejvýš 8; první, ve dne ztmavená verze 3. a 4. ročníku měla 18),
        8. `setHd(false)` vrátí původní bitmapu, změna šířky okna přepočte plátno, žádná chyba stránky.
   Sabotáže (v paměti, soubory se nemění; každá musí „zabrat“ a chytit se): pečení spritů vypnuto, příznak ignorován, rozložení
   z bitmapy místo z logické šířky, chybějící transformace do bodů bitmapy, chybějící podpis palety, silná záře v 5. ročníku, tmavá denní obloha 4. ročníku, 7. ročník bez pohyblivé vrstvy,
   HD kresby se nepoužijí, sprity s vyhlazením, bod spritu necelý, plátno při 125 % vyhlazené, částice mimo mřížku, střely ploché; v Node HD mřížka o řádek kratší, cizí znak a kresba posunutá o 2 buňky.
   Spusť: node tests/rpg-hd-arena.test.cjs   (MERENI=1 vypíše naměřené hodnoty)
   ═══════════════════════════════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const CORE = '/projects/rpg-sprite-core.js', SPR5 = '/projects/rpg-sprites-5.js', SPR3 = '/projects/rpg-sprites-3.js', SPR4 = '/projects/rpg-sprites-4.js';
const SV = require('./svet-sprity.cjs');         // kresby bossů, které musí běžet před světem (4. ročník: vlastní boss pro každou misi)
const MERENI = !!process.env.MERENI;
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else { fail++; console.log('  ❌ ' + m + (d ? ' — ' + d : '')); } };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

/* ── A) HD kresby v Node ───────────────────────────────────────────────────────────── */
function svet(zJadro, zSvet, n = 5) {
  const win = { addEventListener() {}, removeEventListener() {} }; win.window = win;
  const c = Object.assign(win, { document: { createElement: () => ({ getContext: () => null }), documentElement: { classList: { contains: () => false } } },
    location: { search: '' }, console, Math, Date, Object, Array, String, Number, JSON, performance: { now: () => 0 } });
  vm.createContext(c); vm.runInContext(zJadro, c); vm.runInContext(SV.bosse(n), c); vm.runInContext(zSvet, c);
  return win['RPGSpriteWorld' + n];
}
function pary(W) {                         // [název, původní mřížka, HD mřížka]
  const P = [], H = W.hero;
  for (const k of Object.keys(H.grids)) { const b = H.grids[k], h = (H.hd || {})[k] || []; if (typeof b[0] === 'string') P.push(['hero.' + k, b, h]); else b.forEach((g, i) => P.push(['hero.' + k + i, g, h[i] || []])); }
  (W.ally.grids || []).forEach((g, i) => P.push(['ally' + i, g, (W.ally.hd || [])[i] || []]));
  for (const a of Object.keys(W.bosses.grids)) W.bosses.grids[a].forEach((g, i) => P.push(['boss' + a + '.' + i, g, ((W.bosses.hd || {})[a] || [])[i] || []]));
  return P;
}
function shoda(b, h) {                     // podíl buněk, kde „buňka pokreslená“ = „aspoň jeden ze 4 HD bodů pokreslený“
  let s = 0, n = 0;
  for (let r = 0; r < b.length; r++) for (let c = 0; c < b[r].length; c++) {
    const o = b[r][c] !== '.'; let q = false;
    for (const [y, x] of [[2 * r, 2 * c], [2 * r, 2 * c + 1], [2 * r + 1, 2 * c], [2 * r + 1, 2 * c + 1]]) { const ch = (h[y] || '')[x]; if (ch && ch !== '.') q = true; }
    if (o || q) { n++; if (o === q) s++; }
  }
  return n ? s / n : 0;
}
/* Oči a jiné detaily (19. 12. 2026, Vojta: „někde jsou oči mimo, někde oko chybí úplně“): u parťáka musí být bělmo W,
   červená R a obrys nebo zornice K přímo u nich PŘESNĚ 2× původní buňky — strojové zjemnění je dřív obtáhlo černou, zúžilo
   zornici do „L“ nebo z oka udělalo pusu se zuby. Povolený je jen lesk: W v levém horním rohu zornice (nad ním i vlevo bělmo,
   vpravo i pod ním K). A bílá smí v HD být jen tam, kde je bílá i v původní kresbě. Vrací seznam odchylek [postava, řádek, sloupec]. */
function detailyHD(W) {
  const FE = 'WR', vad = [];
  const pary2 = [];
  (W.ally.grids || []).forEach((g, i) => pary2.push(['ally' + i, g, (W.ally.hd || [])[i]]));
  /* bossové mají hrubou verzi odvozenou z HD (ne naopak) a obličej v ní nakreslený zvlášť; hlídá je `rpg-bossove` */
  for (const [n, b, h] of pary2) {
    if (!h) continue;
    const ch = (y, x) => (b[y] || '')[x] || '.', hh = (y, x) => (h[y] || '')[x] || '.';
    const lesk = (y, x) => hh(y - 1, x) === 'W' && hh(y, x - 1) === 'W' && [0, 1, 2, 3].every(a => [0, 1, 2, 3].every(c => (a || c) ? hh(y + a, x + c) === 'K' : true));
    for (let y = 0; y < b.length; y++) for (let x = 0; x < b[y].length; x++) {
      const o = ch(y, x), feat = FE.includes(o) || (o === 'K' && [-1, 0, 1].some(dy => [-1, 0, 1].some(dx => FE.includes(ch(y + dy, x + dx)))));
      for (let a = 0; a < 2; a++) for (let c = 0; c < 2; c++) {
        const Y = 2 * y + a, X = 2 * x + c, v = hh(Y, X);
        if (feat && v !== o && !(o === 'K' && v === 'W' && lesk(Y, X))) vad.push([n, Y, X]);
        if (!feat && v === 'W' && o !== 'W') vad.push([n, Y, X]);
      }
    }
  }
  return vad;
}
/* Oči hrdiny (kreslené ručně, proto jen tvarem): obě oči z buněk [řádek, levý, pravý sloupec] původní kresby jsou v HD stejný
   blok 2 × 2 (lesk na stejné straně) a v žádném oko nechybí (blok obsahuje znak oka nebo K). */
function ociHrdiny(W, oci) {
  const g = W.hero.grids.idle[0], h = W.hero.hd.idle[0], [r, c1, c2] = oci;
  const blok = c => [h[2 * r].slice(2 * c, 2 * c + 2), h[2 * r + 1].slice(2 * c, 2 * c + 2)].join('|');
  const ma = c => blok(c).split('').some(z => z === g[r][c] || z === 'K');
  return g[r][c1] === g[r][c2] && blok(c1) === blok(c2) && ma(c1) && ma(c2) ? null : blok(c1) + ' ≠ ' + blok(c2);
}
function ostruvky(g) {                    // velikosti souvislých kousků (8-sousedství) pod 10 bodů
  const h = g.length, w = Math.max(...g.map(r => r.length)), seen = new Set(), male = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < g[y].length; x++) {
    if (g[y][x] === '.' || seen.has(y * w + x)) continue;
    const st = [[y, x]]; let n = 0; seen.add(y * w + x);
    while (st.length) { const [a, c] = st.pop(); n++;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = a + dy, xx = c + dx;
        if (yy >= 0 && yy < h && xx >= 0 && (g[yy] || '')[xx] && g[yy][xx] !== '.' && !seen.has(yy * w + xx)) { seen.add(yy * w + xx); st.push([yy, xx]); } } }
    if (n < 10) male.push(n);
  }
  return male;
}
/* Ruce hrdiny (20. 12. 2026, Vojta: „doladit ruce a detaily“): dřív ruka = tmavá tyčka bez dlaně, meč v nápřahu visel ve vzduchu,
   lucerna 4. roč. se tyčky nedotýkala. Po ročnících: [barva dlaně, řádek rukojeti v nápřahu, horní řádek čepele v seku, hůlky
   ve výstřelu, okénko pěsti u rekvizity v klidu [r0, r1, c0, c1], řádek špiček prstů zdvižené dlaně v kouzle]. */
const RUKA = { 3: ['A', 8, 24, 26, [24, 28, 32, 36], 14], 4: ['A', 4, 24, 26, [22, 26, 33, 37], 16], 5: ['A', 4, 24, 26, [24, 30, 29, 32], 16],
  6: ['g', 4, 24, 26, [24, 28, 32, 36], 10], 7: ['4', 4, 24, 26, [24, 28, 32, 36], 10], 8: ['e', 4, 20, 22, [26, 30, 28, 32], 10], 9: ['4', 4, 24, 26, [32, 36, 30, 34], 10] };
function pokryti(b, h) {                   // podíl pokreslených buněk původní kresby, které HD kresba pokrývá (aspoň 1 ze 4 bodů)
  let s = 0, n = 0;
  for (let r = 0; r < b.length; r++) for (let c = 0; c < b[r].length; c++) {
    if (b[r][c] === '.') continue; n++;
    if ([[2 * r, 2 * c], [2 * r, 2 * c + 1], [2 * r + 1, 2 * c], [2 * r + 1, 2 * c + 1]].some(([y, x]) => { const ch = (h[y] || '')[x]; return ch && ch !== '.'; })) s++;
  }
  return n ? s / n : 0;
}
function velkeKusy(g) {                   // souvislé kusy (8-sousedství) aspoň 10 bodů; menší hlídá kontrola ostrůvků
  const h = g.length, w = Math.max(...g.map(r => r.length)), seen = new Set(); let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < g[y].length; x++) {
    if (g[y][x] === '.' || seen.has(y * w + x)) continue;
    const st = [[y, x]]; let k = 0; seen.add(y * w + x);
    while (st.length) { const [a, c] = st.pop(); k++;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = a + dy, xx = c + dx;
        if (yy >= 0 && yy < h && xx >= 0 && (g[yy] || '')[xx] && g[yy][xx] !== '.' && !seen.has(yy * w + xx)) { seen.add(yy * w + xx); st.push([yy, xx]); } } }
    if (k >= 10) n++;
  }
  return n;
}
const bodu = (g, z, r0, r1, c0, c1) => { let n = 0; for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) if ((g[y] || '')[x] === z) n++; return n; };
function hdKontroly(W, nad = [26, 29], oci = [6, 6, 9], roc = 5) {   // nad = řádky HD hrdiny, které nádech vypouští (musí být shodné); oci = oči hrdiny
  const R = [], P = pary(W);
  const kresebB = 42;                                       // 21 misí × 2 snímky
  R.push([`${9 + kresebB} dvojic mřížka → HD mřížka (hrdina 7, parťák 2, bossové ${kresebB})`, P.length === 9 + kresebB && P.every(([, , h]) => h.length > 0)]);
  R.push(['každá HD mřížka má přesně 2× řádků i sloupců', P.every(([, b, h]) => h.length === 2 * b.length && h.every(r => r.length === 2 * b[0].length))]);
  const zn = pal => new Set(Object.keys(pal).concat(Object.keys(W.bosses.common || {}), ['.']));
  const zH = zn(W.hero.pal); zH.add('O');
  const cizi = P.map(([n, , h]) => { const z = n.startsWith('hero') ? zH : n.startsWith('ally') ? zn(W.ally.pal) : zn(W.bosses.pals[n.slice(4, n.indexOf('.'))]); return [n, [...new Set(h.join(''))].filter(ch => !z.has(ch))]; }).filter(x => x[1].length);
  R.push(['HD mřížky mají jen znaky své palety (hrdina jen ty, které přebarví skin)', !cizi.length]);
  const hrd = P.filter(([n]) => n.startsWith('hero')), min = Math.min(...P.filter(([n]) => !n.startsWith('hero')).map(([, b, h]) => shoda(b, h)));
  R.push([`silueta HD kresby parťáka a bossů sedí na původní mřížku (nejmenší shoda ${min.toFixed(3)} ≥ 0,82; naměřeno 3.–9. roč. 0,840–0,979)`, min >= 0.82]);
  /* Hrdina má v HD navíc ruce (paže v nápřahu, dlaň v kouzle), proto u něj hlídá posun POKRYTÍ původní kresby a shoda jen to, aby ruce
     nepřerostly: naměřeno 20. 12. 2026 pokrytí 0,982–1,000 (posun o 1 buňku ≤ 0,926), shoda 0,801–0,968 (posun o 1 buňku ≤ 0,808). */
  const pokr = Math.min(...hrd.map(([, b, h]) => pokryti(b, h))), minH = Math.min(...hrd.map(([, b, h]) => shoda(b, h)));
  R.push([`silueta HD hrdiny pokrývá původní kresbu (nejmenší pokrytí ${pokr.toFixed(3)} ≥ 0,95) a ruce nepřerostou (nejmenší shoda ${minH.toFixed(3)} ≥ 0,78)`, pokr >= 0.95 && minH >= 0.78]);
  const I0 = W.hero.hd.idle[0], I1 = W.hero.hd.idle[1], last = g => { for (let r = g.length - 1; r >= 0; r--) if (/[^.]/.test(g[r])) return r; return -1; };
  /* nad = null: nádech vypouští řádek, který v původní kresbě NENÍ zdvojený (9. ročník vypouští řádek 17), takže se hlídají jen chodidla */
  const shodne = !nad || I0.slice(nad[0], nad[1] + 1).every(r => r === I0[nad[0]]);
  R.push([nad ? `nádech: řádky ${nad[0]}–${nad[1]} HD hrdiny jsou shodné a chodidla zůstanou na místě` : 'nádech: chodidla HD hrdiny zůstanou na místě', shodne && last(I0) === last(I1)]);
  R.push(['zásah: HD hrdina bez světlého tónu A a lemu O', !/[AO]/.test(W.hero.hd.hit.join(''))]);
  const ztuhle = Object.keys(W.bosses.grids).filter(a => { const b = W.bosses.grids[a], h = W.bosses.hd[a]; return b[0].join('') !== b[1].join('') && h[0].join('') === h[1].join(''); });
  R.push(['bossové: kde se původní snímky liší, liší se i HD snímky (animace nezmizí)', !ztuhle.length]);
  const dv = detailyHD(W);
  R.push([`parťák: oči a detaily (W, R a K u nich) přesně 2× původní kresby, bílá jen kde je v původní (odchylek ${dv.length}${dv.length ? ', první ' + dv.slice(0, 3).map(v => v.join(':')).join(' ') : ''})`, !dv.length]);
  const ostr = ['windup', 'slash', 'shoot'].map(k => [k, ostruvky(W.hero.hd[k])]).filter(([, n]) => n.length);
  R.push([`hrdina: ve švihu, seku a výstřelu žádný ostrůvek pod 10 bodů (zbytek rekvizity u ruky)${ostr.length ? ' — ' + JSON.stringify(ostr) : ''}`, !ostr.length]);
  const oh = ociHrdiny(W, oci);
  R.push([`hrdina: obě oči stejné a žádné nechybí${oh ? ' — ' + oh : ''}`, !oh]);
  const H = W.hero.hd, [S, rg, rb, rw, ib, cb] = RUKA[roc];
  const dl = { klid: bodu(H.idle[0], S, ...ib), 'nápřah': bodu(H.windup, S, rg, rg + 4, 27, 31), sek: bodu(H.slash, S, rb - 1, rb + 3, 22, 26),
    'výstřel': bodu(H.shoot, S, rw - 1, rw + 3, 27, 30), kouzlo: bodu(H.cast, S, cb + 1, cb + 4, 2, 6) };
  const bez = Object.keys(dl).filter(k => dl[k] < 6);
  R.push([`hrdina: dlaň u rekvizity v klidu, nápřahu, seku, výstřelu i kouzlu (≥ 6 bodů barvy ${S} v okénku pěsti; naměřeno bez rukou 0–4, s rukama 7–13)${bez.length ? ' — chybí: ' + bez.map(k => k + ' ' + dl[k]).join(', ') : ''}`, !bez.length]);
  const vis = [['klid', H.idle[0]], ['nádech', H.idle[1]], ['nápřah', H.windup], ['sek', H.slash], ['výstřel', H.shoot], ['zásah', H.hit]].filter(([, g]) => velkeKusy(g) !== 1).map(([k]) => k);
  R.push([`hrdina: nic nevisí ve vzduchu — každá póza je jeden souvislý kus (dřív meč v nápřahu 7.–9. roč., lucerna 4. roč.)${vis.length ? ' — ' + vis.join(', ') : ''}`, !vis.length]);
  return R;
}

/* ── B) prohlížeč ────────────────────────────────────────────────────────────────────────── */
function server(prepis) {
  const s = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), p = path.normalize(path.join(ROOT, u));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
    let body = fs.readFileSync(p);
    // úprava se hledá POROVNÁNÍM při procházení, ne čtením klíčem z adresy: `prepis[u](t)` CodeQL hlásí jako „Unvalidated dynamic method call“ (high)
    // a `Map.get(u)` ho nezavře (R-015); hodnota z procházení od adresy nezávisí
    let pr = null;
    if (prepis) for (const [k, f] of Object.entries(prepis)) if (k === u) pr = f;
    if (pr) { const t = body.toString('utf8'), n = pr(t); if (n !== t) s.zmeneno = (s.zmeneno || 0) + 1; body = Buffer.from(n); }
    r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(body);
  });
  s.zmeneno = 0; return s;
}
/* Okno 1000 px = základní aréna (200 px, bez zvětšení). Větší aréna na šířku od 1010 px má vlastní test rpg-siroke-boj. */
async function otevri(b, base, o) {
  const ctx = await b.newContext({ viewport: { width: o.w || 1000, height: 810 }, deviceScaleFactor: o.dsf || 1 }), pg = await ctx.newPage();
  pg.chyby = []; pg.on('pageerror', e => pg.chyby.push(e.message));
  await pg.route(/supabase|googleapis|gstatic/, r => r.abort());
  await pg.goto(`${base}/projects/rpg-mat-${o.g}.html${o.q || ''}`, { waitUntil: 'load' });
  await pg.evaluate(`document.getElementById('ni').value='Test'; startGame(); S.tutorialDone=true; ${o.rm ? "document.documentElement.classList.add('reduced-motion');" : ''} go('map');`);
  await pg.evaluate(`const ar = AREAS[2], mi = ar.missions.find(m => !m.mc) || ar.missions[0]; launchBattle(ar.id, mi.id);`);
  /* Čeká na PODMÍNKU, že plátno už je přepočtené na šířku okna: do prvního snímku má výchozích 600 bodů a kontrola „mimo HD
     se nic nemění“ pak jednou za čas spadla (1 z ~20 běhů, 9. ročník: bitmapa [600, 200] proti CSS [359, 200]). */
  await pg.waitForFunction(g => {
    const c = document.getElementById('bt-arena'), A = window['RPGSprites' + g];
    if (!c || !A || !c.clientWidth) return false;
    const z = A.hdInfo().zm;                // skutečné zvětšení plátna (1 / 1,5 / 2; hlídá rpg-siroke-boj)
    return A.hdInfo().lw === Math.round(c.clientWidth / z);
  }, o.g, { timeout: 10000 });
  if (o.rm) await klid(pg);
  return { pg, ctx };
}
async function klid(pg) {                // čeká na PODMÍNKU: plátno už není prázdné a dva snímky po sobě jsou stejné (jen pod reduced-motion); dvě prázdná plátna jsou taky „stejná“ (KONTROLY #207)
  await pg.evaluate(() => { window.__ld = null; });
  await pg.waitForFunction(() => { const c = document.getElementById('bt-arena'); if (!c || !c.width) return false; const b = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let plno = false; for (let i = 3; i < b.length && !plno; i += 4) plno = b[i] > 0; const d = c.toDataURL(); const stejne = window.__ld === d; window.__ld = d; return plno && stejne; }, null, { timeout: 10000, polling: 300 });
}
/* CSS rozměr z `clientWidth/Height` (rozložení), NE z getBoundingClientRect: ten počítá i běžící CSS animaci vstupu boje (zmenšený box 354×197 místo 359×200 ve 2. stupni) */
const infoFn = g => `(() => { const c = document.getElementById('bt-arena'), A = window.RPGSprites${g}; return { hd: A.isHd(), k: A.hdInfo().k, bitmap: A.hdInfo().bitmap, css: [c.clientWidth, c.clientHeight], pos: A.pos(), obr: getComputedStyle(c).imageRendering }; })()`;
const oknoFn = g => `(() => {            // hrdina / boss / kus pozadí: průměrná barva a počet různých barev v bitmapě
  const c = document.getElementById('bt-arena'), A = window.RPGSprites${g}, k = A.hdInfo().k, p = A.pos(), hs = A.heroSize(), cx = c.getContext('2d'), W = A.world().bosses.scale;
  const win = (x, y, w, h) => { x = Math.round(x * k); y = Math.round(y * k); w = Math.round(w * k); h = Math.round(h * k); const d = cx.getImageData(x, y, w, h).data, set = new Set(); let r = 0, g = 0, b = 0, n = w * h; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; set.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); } return { m: [r / n, g / n, b / n], barev: set.size }; };
  return { hrdina: win(p.hero.x, p.hero.y, hs.cols * hs.scale, hs.painted * hs.scale), boss: win(p.boss.x, p.boss.y, p.boss.cols * W, p.boss.rows * W), pozadi: win(150, 20, 60, 50) };
})()`;
const rozdil = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

async function volani(pg, ms) {            // volání plátna a nová plátna na snímek v klidu
  await pg.evaluate(() => {
    if (!window.__nast) {
      window.__nast = true; window.__calls = 0; window.__frames = 0; window.__on = false; window.__noveCv = 0;
      ['fillRect', 'drawImage', 'fill', 'stroke', 'arc', 'ellipse', 'putImageData'].forEach(n => { const o = CanvasRenderingContext2D.prototype[n]; CanvasRenderingContext2D.prototype[n] = function () { if (window.__on) window.__calls++; return o.apply(this, arguments); }; });
      const ce = document.createElement; document.createElement = function (t) { if (window.__on && String(t).toLowerCase() === 'canvas') window.__noveCv++; return ce.apply(document, arguments); };
      (function f() { if (window.__on) window.__frames++; requestAnimationFrame(f); })();
    }
    window.__calls = 0; window.__frames = 0; window.__noveCv = 0; window.__on = true;
  });
  await pg.waitForTimeout(ms);
  return pg.evaluate(() => { window.__on = false; return { snimku: window.__frames, naSnimek: window.__calls / Math.max(1, window.__frames), noveCv: window.__noveCv }; });
}

async function ustalit(pg) {               // čeká na PODMÍNKU: 500ms okno, ve kterém se nevytvořilo žádné nové plátno (nejvýš 12 oken)
  for (let i = 0; i < 12; i++) if ((await volani(pg, 500)).noveCv === 0) return;
}

/* Kontrast obrysu hrdiny a bosse proti SKUTEČNÉMU pozadí, původní malíř × HD, 7 světů × 7 oblastí (od 21. 12. 2026).
   Dřív se hlídal JAS („HD pozadí není světlejší“), jen u 5. ročníku. To platí pro tmavé scény; ve dne (3. a 4. ročník) jsou
   postavy TMAVŠÍ než obloha a ztmavená obloha jim kontrast bere — kontrola jasu první verzi těch pozadí pustila, i když
   obrys místy splýval o 18 bodů víc. Pro každý bod obrysu se bere barva pozadí hned vedle něj (průhledné plátno 6.–9. ročníku
   se skládá na nejsvětlejší bod CSS podkladu #233856). Míry: průměrný kontrast (geometrický) a podíl obrysu, který splývá
   (kontrast < 1,5). Práh 3,0 se nepoužívá: tráva proti tmavému obrysu leží těsně u něj a výsledek přeskakoval. */
const KONTRAST = `(() => {
  const C = RPGSpriteCore, out = [], CSS = [0x23, 0x38, 0x56], hex = v => '#' + v.map(z => Math.round(z).toString(16).padStart(2, '0')).join('');
  const last = g => { let l = 0; g.forEach((r, i) => { if (/[^.]/.test(r)) l = i + 1; }); return l; };
  for (const n of [3, 4, 5, 6, 7, 8, 9]) for (let a = 1; a <= 7; a++) {
    const W = window['RPGSpriteWorld' + n], B = W.backdrop, w = 359, h = 200, neon = W.areas[a].neon, rim = C.rimColor(neon), t = [1, 3, 5].map(i => parseInt(neon.slice(i, i + 2), 16)).join(',');
    const hg = W.hero.grids.idle[0], hs = W.hero.scale || 5, bs = W.bosses.scale, X = window['RPGSprites' + n].layoutX(w, 18);
    const klice = a in W.bosses.grids ? [a] : Object.keys(W.bosses.grids).filter(m => m.startsWith(a + '-'));
    const F = [['hrdina', hg, W.hero.pal, hs, X.heroX, 186 - last(hg) * hs]].concat(klice.map(m => ['boss' + (m === a ? '' : ' ' + m), W.bosses.grids[m][0], Object.assign({}, W.bosses.common, W.bosses.pals[m]), bs, X.bossX, 200 - (typeof W.arena.bossPad === 'number' ? W.arena.bossPad : 16) - W.bosses.grids[m][0].length * bs]));
    const M = {};
    for (const hd of [false, true]) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
      (hd ? B.paintStaticHD : B.paintStatic)(x, { w, h, area: a, neon, horizon: Math.round(h * (B.horizon || 0.46)), ground: 186, rnd: C.srnd(B.seed ? B.seed(a) : a * 173 + 11), now: 0, animOK: false, hd, k: 1, rgba: q => 'rgba(' + t + ',' + q + ')' });
      const d = x.getImageData(0, 0, w, h).data, bg = (px, py) => { px = Math.max(0, Math.min(w - 1, Math.round(px))); py = Math.max(0, Math.min(h - 1, Math.round(py))); const i = (py * w + px) * 4, al = d[i + 3] / 255; return hex([0, 1, 2].map(k => d[i + k] * al + CSS[k] * (1 - al))); };
      for (const [kdo, g, pal, sc, x0, y0] of F) {
        const pr = (r, q) => !g[r] || !g[r][q] || g[r][q] === '.'; let vse = 0, splyva = 0, ln = 0;
        for (let r = 0; r < g.length; r++) for (let q = 0; q < g[r].length; q++) {
          const ch = g[r][q]; if (ch === '.') continue;
          const barva = (ch === 'O' || (ch === 'K' && (pr(r - 1, q) || pr(r, q - 1)))) ? rim : pal[ch]; if (!barva) continue;
          for (const [dr, dq] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) if (pr(r + dr, q + dq)) { const k = C.contrast(barva, bg(x0 + (q + dq + 0.5) * sc, y0 + (r + dr + 0.5) * sc)); vse++; ln += Math.log(k); if (k < 1.5) splyva++; }
        }
        (M[kdo] = M[kdo] || []).push([Math.exp(ln / vse), 100 * splyva / vse, vse]);
      }
    }
    for (const kdo of Object.keys(M)) { const [p, q] = M[kdo]; out.push({ kde: n + '/' + a + ' ' + kdo, pomer: q[0] / p[0], splyva: q[1] - p[1], bodu: p[2] }); }
  }
  return out;
})`;

/* Jedno měření; `jen` = které části pustit (sabotáže pouští jen tu, kterou mají chytit). */
async function mer(b, base, jen) {
  const R = {}, chci = n => !jen || jen.some(j => j === n || j.startsWith(n + '@'));
  const vyber = (jen || []).filter(j => j.startsWith('ostre@')).map(j => j.slice(6));   // sabotáž pustí jen měřítko, které má chytit
  if (chci('vel')) {
    R.vel = {};
    for (const [nm, q, dsf] of [['bez', '?hd=0', 2], ['hd1', '?hd=1', 1], ['hd2', '?hd=1', 2], ['vych', '', 2]]) {
      const { pg, ctx } = await otevri(b, base, { g: 5, q, dsf, rm: true });
      R.vel[nm] = await pg.evaluate(infoFn(5)); R.vel[nm].chyby = pg.chyby.length; await ctx.close();
    }
  }
  if (chci('nic')) {                       // mimo HD se nic nemění: všech 7 her, DPR 2
    R.nic = {};
    for (const g of [3, 4, 5, 6, 7, 8, 9]) { const { pg, ctx } = await otevri(b, base, { g, q: '?hd=0', dsf: 2 }); R.nic[g] = await pg.evaluate(infoFn(g)); await ctx.close(); }
  }
  if (chci('vychozi')) {                   // bez parametru a bez uložené volby je HD zapnuté ve všech 7 hrách (22. 12. 2026)
    R.vychozi = {};
    for (const g of [3, 4, 5, 6, 7, 8, 9]) { const { pg, ctx } = await otevri(b, base, { g, dsf: 2 }); R.vychozi[g] = await pg.evaluate(infoFn(g)); await ctx.close(); }
  }
  if (chci('volani') || chci('skin') || chci('toggle')) {
    const { pg, ctx } = await otevri(b, base, { g: 5, q: '?hd=1', dsf: 2 });
    if (chci('volani')) {
      await ustalit(pg);                       // sprity se pečou při prvním zobrazení každého snímku animace; měří se až v ustáleném stavu
      R.volaniHd = await volani(pg, 1500);
      const o = await otevri(b, base, { g: 5, q: '?hd=0', dsf: 2 }); R.volaniBez = await volani(o.pg, 1500); await o.ctx.close();
    }
    if (chci('skin')) {
      await pg.evaluate(() => document.documentElement.classList.add('reduced-motion')); await klid(pg);
      const w0 = await pg.evaluate(oknoFn(5));
      const sk = await pg.evaluate(() => RPGSprites5.skins()); R.skinu = sk.length;
      let nej = 0;
      for (const kl of sk) { await pg.evaluate(k => RPGSprites5.setSkin(k), kl); await klid(pg); const w1 = await pg.evaluate(oknoFn(5)); nej = Math.max(nej, rozdil(w0.hrdina.m, w1.hrdina.m)); }
      R.skinRozdil = nej;
      await pg.evaluate(k => RPGSprites5.setSkin(k), sk[0]); await klid(pg);
      R.skinVolani = await volani(pg, 800);
      await pg.evaluate(() => RPGSprites5.setSkin(null));
    }
    if (chci('toggle')) {
      await pg.evaluate(() => RPGSprites5.setHd(false)); await pg.waitForTimeout(200);
      R.vypnuto = await pg.evaluate(infoFn(5));
      await pg.evaluate(() => RPGSprites5.setHd(true)); await pg.waitForTimeout(200);
      await pg.setViewportSize({ width: 900, height: 810 });
      await pg.waitForFunction(() => { const c = document.getElementById('bt-arena'), I = RPGSprites5.hdInfo(); return Math.round(c.getBoundingClientRect().width) === I.lw; }, null, { timeout: 8000 });
      R.zmena = await pg.evaluate(infoFn(5)); R.zmena.lw = await pg.evaluate(() => RPGSprites5.hdInfo().lw);
    }
    R.chyby = pg.chyby.slice(); await ctx.close();
  }
  if (chci('ostre')) {                    // které upečené bitmapy se kreslí, bez vyhlazení a v celých bodech displeje (i při měřítku Windows 125/150 %)
    R.ostre = {};
    for (const [nm, g, dsf] of [['g5', 5, 2], ['g5_125', 5, 1.25], ['g5_150', 5, 1.5], ['g3', 3, 2], ['g4', 4, 2], ['g6', 6, 2], ['g7', 7, 2], ['g8', 8, 2], ['g9', 9, 2]]) {
      if (vyber.length && !vyber.includes(nm)) continue;
      const { pg, ctx } = await otevri(b, base, { g, q: '?hd=1', dsf });
      R.ostre[nm] = await pg.evaluate(g => new Promise(res => {
        const cv = document.getElementById('bt-arena'), c2 = cv.getContext('2d'), P = CanvasRenderingContext2D.prototype, oD = P.drawImage, oF = P.fillRect, oE = P.ellipse, z = {}, kk = window['RPGSprites' + g].hdInfo().k;
        let n = 0, hladko = 0, necele = [], bodH = 0, bodA = 0, fq = 0, mimo = [], elip = 0, aur = 0, aurZle = 0, stin = 0;
        const ident = c => { const m = c.getTransform(); return m.a === 1 && m.d === 1 && m.b === 0 && m.c === 0 && m.e === 0 && m.f === 0; };
        P.drawImage = function (src, dx, dy, dw, dh) {
          if (this === c2 && src instanceof HTMLCanvasElement && src.width < 120 && arguments.length === 5) {
            n++; if (this.imageSmoothingEnabled) hladko++; z[src.width + 'x' + src.height] = 1;
            const kx = dw / src.width, ky = dh / src.height;
            if (!ident(this) || kx !== ky || !Number.isInteger(kx) || !Number.isInteger(dx) || !Number.isInteger(dy)) necele.push([src.width, src.height, dx, dy, dw, dh]);
            if (src.width === 40 && src.height === 58) bodH = kx;
            if (src.width === 28 && src.height === 28) bodA = kx;
          }
          return oD.apply(this, arguments);
        };
        P.fillRect = function (x, y, w, h) {   // efekty v HD (`fq`) kreslí v bodech displeje na mřížce bodu HD kresby
          if (this === c2 && ident(this)) { if (this.fillStyle === '#000000' && this.globalAlpha > 0.1 && this.globalAlpha < 0.45) stin++; fq++; if (bodH && [x, y, w, h].some(v => v % bodH)) mimo.push([x, y, w, h]); }
          return oF.apply(this, arguments);
        };
        P.ellipse = function () { if (this === c2) elip++; return oE.apply(this, arguments); };   // stín pod postavou je od 25. 12. 2026 z čtverečků, ne elipsa
        const A = window['RPGSprites' + g];
        A.setAura(c => { aur++; if (Math.abs(c.getTransform().a - kk) > 1e-9) aurZle++; });       // aura (a mazlíček, motiv) kreslí v logických souřadnicích → musí jít přes transformaci do bodů bitmapy
        A.heroAttack(false, 'orb'); setTimeout(() => A.bossAttack(), 150); setTimeout(() => A.heroAttack(true, 'fireball'), 650);
        setTimeout(() => { P.drawImage = oD; P.fillRect = oF; P.ellipse = oE; A.setAura(null); res({ elip, aur, aurZle, stin, bodA, n, hladko, necele: necele.slice(0, 5), neceleN: necele.length, bodH, fq, mimo: mimo.slice(0, 5), mimoN: mimo.length, rozmery: Object.keys(z).sort(), obr: getComputedStyle(cv).imageRendering, k: A.hdInfo().k }); }, 1900);
      }), g);
      R.ostre[nm].chyby = pg.chyby.length; await ctx.close();
    }
  }
  if (chci('strany')) {
    R.strany = {};
    for (const [nm, q] of [['bez', '?hd=0'], ['hd', '?hd=1']]) { const { pg, ctx } = await otevri(b, base, { g: 9, q, dsf: 2, rm: true }); R.strany[nm] = await pg.evaluate(oknoFn(9)); await ctx.close(); }
  }
  if (chci('kontrast')) {
    const ctx = await b.newContext(), pg = await ctx.newPage(); await pg.setContent('<html><body></body></html>');
    for (const f of [CORE].concat(...[3, 4, 5, 6, 7, 8, 9].map(n => SV.soubory(n).map(f => '/projects/' + f)))) await pg.addScriptTag({ url: base + f });
    R.kontrast = await pg.evaluate(KONTRAST + '()'); await ctx.close();
  }
  if (chci('pozadi')) {                    // HD pozadí všech světů: statická vrstva jednou (keš), pohyblivá každý snímek, pod reduced-motion žádná
    R.pozadi = {};
    const vyberP = (jen || []).filter(j => j.startsWith('pozadi@')).map(j => +j.slice('pozadi@'.length));
    for (const g of [3, 4, 5, 6, 7, 8, 9]) {
      if (vyberP.length && !vyberP.includes(g)) continue;
      const { pg, ctx } = await otevri(b, base, { g, q: '?hd=1', dsf: 2 });
      await pg.evaluate(g => { const B = window['RPGSpriteWorld' + g].backdrop; window.__p = { st: 0, an: 0 }; const s = B.paintStaticHD, a = B.paintAnimHD;
        if (s) B.paintStaticHD = function () { window.__p.st++; return s.apply(this, arguments); };
        if (a) B.paintAnimHD = function () { window.__p.an++; return a.apply(this, arguments); }; }, g);
      await pg.waitForTimeout(1200);
      const anim = await pg.evaluate(() => Object.assign({}, window.__p));
      await pg.evaluate(() => { document.documentElement.classList.add('reduced-motion'); window.__p = { st: 0, an: 0 }; });
      await pg.waitForTimeout(800);
      R.pozadi[g] = { anim, rm: await pg.evaluate(() => Object.assign({}, window.__p)), chyby: pg.chyby.length };
      await ctx.close();
    }
  }
  return R;
}

/* Vyhodnocení: pole [id, splněno, popis, podrobnosti] */
function kontroly(R) {
  const K = [], p = (id, c, t, d) => K.push([id, !!c, t, d]);
  if (R.vel) {
    const v = R.vel;
    p('vel', !v.bez.hd && JSON.stringify(v.bez.bitmap) === JSON.stringify(v.bez.css) && v.bez.k === 1, '?hd=0 HD vypne: bitmapa = CSS rozměr i na DPR 2', JSON.stringify(v.bez));
    p('vel', v.vych.hd && JSON.stringify([v.vych.bitmap, v.vych.k, v.vych.pos]) === JSON.stringify([v.hd2.bitmap, v.hd2.k, v.hd2.pos]), 'bez parametru je HD zapnuté a stejné jako s ?hd=1', JSON.stringify(v.vych));
    p('vel', v.hd1.hd && JSON.stringify(v.hd1.bitmap) === JSON.stringify(v.hd1.css) && v.hd1.k === 1, '?hd=1 na DPR 1: bitmapa = CSS, k = 1', JSON.stringify(v.hd1));
    p('vel', v.hd2.hd && v.hd2.k === 2 && v.hd2.bitmap[0] === v.hd2.css[0] * 2 && v.hd2.bitmap[1] === v.hd2.css[1] * 2, '?hd=1 na DPR 2: bitmapa = 2× CSS rozměr', JSON.stringify(v.hd2));
    p('pos', JSON.stringify(v.bez.pos) === JSON.stringify(v.hd2.pos) && JSON.stringify(v.bez.pos) === JSON.stringify(v.hd1.pos), 'logické souřadnice hrdiny a bosse jsou v HD stejné jako mimo HD', JSON.stringify([v.bez.pos, v.hd2.pos]));
    p('vel', v.hd2.obr === 'pixelated', 'celé násobky se zvětšují bez rozmazání (image-rendering: pixelated)', v.hd2.obr);
    p('chyby', !v.bez.chyby && !v.hd1.chyby && !v.hd2.chyby && !v.vych.chyby, 'žádná chyba stránky při otevření');
  }
  if (R.vychozi) { const bad = Object.entries(R.vychozi).filter(([g, i]) => !i.hd || i.k !== 2 || i.bitmap[0] !== i.css[0] * 2 || i.bitmap[1] !== i.css[1] * 2); p('vychozi', Object.keys(R.vychozi).length === 7 && !bad.length, 'bez parametru je HD zapnuté ve všech 7 hrách (bitmapa = 2× CSS na DPR 2)', JSON.stringify(bad)); }
  if (R.nic) { const bad = Object.entries(R.nic).filter(([g, i]) => i.hd || i.k !== 1 || JSON.stringify(i.bitmap) !== JSON.stringify(i.css)); p('nic', Object.keys(R.nic).length === 7 && !bad.length, 'mimo HD se ve všech 7 hrách nic nemění (bitmapa = CSS rozměr, k = 1)', JSON.stringify(bad)); }
  if (R.volaniHd) {
    p('volani', R.volaniHd.snimku >= 20 && R.volaniBez.snimku >= 20, 'měření proběhlo nad dostatkem snímků', JSON.stringify([R.volaniHd.snimku, R.volaniBez.snimku]));
    p('volani', R.volaniHd.naSnimek <= R.volaniBez.naSnimek / 4, 'HD kreslí nejvýš ¼ volání na snímek proti režimu bez HD', `HD ${R.volaniHd.naSnimek.toFixed(1)} · bez ${R.volaniBez.naSnimek.toFixed(1)}`);
    p('volani', R.volaniHd.noveCv === 0, 'HD nevytváří nové plátno za snímek (bitmapy sprite se pamatují)', String(R.volaniHd.noveCv));
  }
  if (R.pozadi) {
    const P = Object.entries(R.pozadi);
    p('pozadi', P.length && P.every(([, v]) => v.anim.st <= 2 && v.anim.an >= 30), `HD pozadí ${P.map(([g]) => g).join(', ')}. ročníku: statická vrstva jednou (keš), pohyblivá každý snímek`, JSON.stringify(P.map(([g, v]) => [g, v.anim])));
    p('pozadi', P.every(([, v]) => v.rm.an === 0 && !v.chyby), 'pod reduced-motion se pohyblivá vrstva nekreslí, žádná chyba stránky', JSON.stringify(P.map(([g, v]) => [g, v.rm, v.chyby])));
  }
  if (R.skinRozdil != null) {
    p('skin', R.skinu >= 3, 'svět má skiny k ověření', String(R.skinu));
    p('skin', R.skinRozdil >= 15, 'skin v HD přebarví hrdinu (největší rozdíl průměrné barvy ≥ 15; naměřeno 47,8)', R.skinRozdil.toFixed(1));
    p('skin', R.skinVolani.noveCv === 0 && R.skinVolani.snimku >= 10, 'ani s aktivním skinem se bitmapa nepeče znovu každý snímek', JSON.stringify(R.skinVolani));
  }
  if (R.vypnuto) {
    p('toggle', !R.vypnuto.hd && JSON.stringify(R.vypnuto.bitmap) === JSON.stringify(R.vypnuto.css) && R.vypnuto.obr === 'pixelated', 'setHd(false) vrátí původní bitmapu', JSON.stringify(R.vypnuto));
    p('toggle', R.zmena.hd && R.zmena.bitmap[0] === Math.round(R.zmena.lw * R.zmena.k), 'změna šířky okna přepočte plátno (bitmapa = logická šířka × k)', JSON.stringify(R.zmena));
    p('chyby', !R.chyby.length, 'žádná chyba stránky v HD (úder, přepínání, změna šířky)', JSON.stringify(R.chyby));
  }
  if (R.ostre) {                         // hodnotí jen naměřená měřítka (sabotáž pouští jen jedno)
    const O = R.ostre, vse = Object.values(O), g5 = ['g5', 'g5_125', 'g5_150'].filter(k => O[k]).map(k => O[k]), w = ['g5_125', 'g5_150'].filter(k => O[k]).map(k => O[k]);
    p('ostre', vse.every(o => o.n >= 20 && o.hladko === 0), 'HD kreslí sprity ostře (bez vyhlazení) v 5. i 9. ročníku, i při měřítku 125 a 150 %', JSON.stringify(vse.map(o => [o.n, o.hladko])));
    for (const k of ['g6', 'g7', 'g8', 'g9']) if (O[k]) p('ostre', ['28x28', '36x48', '40x58'].every(r => O[k].rozmery.includes(r)) && O[k].bodH === 5, `${k.slice(1)}. ročník kreslí v HD ručně dokreslené mřížky (hrdina 40×58, parťák 28×28, boss 36×48; bod 5 na DPR 2)`, JSON.stringify([O[k].rozmery, O[k].bodH]));
    if (O.g4) p('ostre', ['28x28', '36x48', '40x58'].every(r => O.g4.rozmery.includes(r)) && O.g4.bodH === 5, '4. ročník kreslí v HD ručně dokreslené mřížky (hrdina 40×58, papoušek 28×28, boss 36×48; bod 5 na DPR 2)', JSON.stringify([O.g4.rozmery, O.g4.bodH]));
    if (O.g3) p('ostre', ['28x28', '36x48', '40x58'].every(r => O.g3.rozmery.includes(r)) && O.g3.bodH === 5, '3. ročník kreslí v HD ručně dokreslené mřížky (hrdina 40×58, sova 28×28, boss 36×48; bod 5 na DPR 2)', JSON.stringify([O.g3.rozmery, O.g3.bodH]));
    if (O.g5) p('ostre', ['28x28', '36x48', '40x58'].every(r => O.g5.rozmery.includes(r)), '5. ročník kreslí v HD ručně dokreslené mřížky (hrdina 40×58, parťák 28×28, boss 36×48)', JSON.stringify(O.g5.rozmery));
    p('ostre', vse.every(o => o.neceleN === 0), 'každý bod spritu má celý počet bodů displeje a sprite začíná na celém bodu (125 % dřív 3,125 bodu = nestejné pixely)', JSON.stringify(vse.map(o => [o.k, o.neceleN, o.necele])));
    if (w.length) p('ostre', w.every(o => o.k !== 2 && o.obr === 'pixelated'), 'při měřítku 125 a 150 % se plátno nezvětšuje rozmazaně (image-rendering: pixelated; dřív auto)', JSON.stringify(w.map(o => [o.k, o.obr])));
    if (g5.length) {
      p('ostre', g5.every(o => o.rozmery.includes('40x58') && o.bodH >= 2), '5. ročník kreslí HD hrdinu i při 125 a 150 % (bod 3 a 4 body displeje, na DPR 2 bod 5)', JSON.stringify(g5.map(o => [o.k, o.bodH])));
      p('ostre', g5.every(o => o.bodA > 0 && Math.abs(o.bodA / o.bodH - 0.8) < 0.15), 'poměr bodu parťák : hrdina zůstává u 4 : 5 (125 %: 2 : 3, ne 3 : 3 — parťák o 20 % větší lezl hrdinovi do ruky)', JSON.stringify(g5.map(o => [o.k, o.bodA, o.bodH])));
      p('ostre', g5.every(o => ['8x8', '16x16', '10x10'].every(r => o.rozmery.includes(r))), 'střely jsou kulaté pixelové tvary ve stejné jemnosti jako postavy (orb 8, svatozář 16, ohnivá koule 10), ne ploché čtverce', JSON.stringify(g5.map(o => o.rozmery)));
      p('ostre', g5.every(o => o.fq >= 20 && o.mimoN === 0), 'částice efektů leží na mřížce bodu HD hrdiny (poloha i rozměr jsou násobky bodu)', JSON.stringify(g5.map(o => [o.bodH, o.fq, o.mimoN, o.mimo])));
    }
    p('ostre', vse.every(o => o.aur >= 20 && o.aurZle === 0), 'co kreslí v logických souřadnicích (aura), jde přes transformaci do bodů bitmapy', JSON.stringify(vse.map(o => [o.k, o.aur, o.aurZle])));
    p('ostre', vse.every(o => o.stin >= 40 && o.elip === 0), 'stín pod postavami je z čtverečků mřížky, ne hladká elipsa', JSON.stringify(vse.map(o => [o.k, o.stin, o.elip])));
    p('ostre', vse.every(o => !o.chyby), 'žádná chyba stránky při ostrém kreslení', JSON.stringify(vse.map(o => o.chyby)));
  }
  if (R.strany) {
    /* jen okna postav: od 21. 12. 2026 má 9. ročník vlastní HD pozadí, to hlídá kontrola „kontrast“ */
    /* Boss po misích má hrubou kresbu odvozenou: odlesk oblasti v ní je dvakrát širší a okno jím má jinou průměrnou barvu. Naměřeno 22. 12. 2026
       na 63 bossech (4., 5. a 9. ročník): tatáž kresba 1,3–22,3, okno bez bosse 62–128 → mez 40. Že je to TEN boss, z průměru poznat nejde
       (cizí boss téže oblasti dá i 2,9), to hlídá `rpg-bossove`. */
    for (const [o, mez] of [['hrdina', 8], ['boss', 40]]) { const d = rozdil(R.strany.bez[o].m, R.strany.hd[o].m); p('strany', d <= mez, `9. ročník: průměrná barva okna „${o}“ se v HD liší o ≤ ${mez}`, d.toFixed(1)); }
  }
  if (R.kontrast) {
    const cekano = 49 + 7 * 21;   // hrdina v každé scéně + boss každé mise
    const T = R.kontrast, w = T.filter(r => r.pomer < 0.90 || r.splyva > 10), mn = T.reduce((p, q) => q.pomer < p.pomer ? q : p), mx = T.reduce((p, q) => q.splyva > p.splyva ? q : p);
    p('kontrast', T.length === cekano && T.every(r => r.bodu > 60) && !w.length, `HD pozadí nezhorší čitelnost hrdiny ani bosse v žádné ze 49 scén (${T.length} postav): průměrný kontrast obrysu ≥ 0,90 původního (nejhorší ${mn.pomer.toFixed(3)} ${mn.kde}), splývá nejvýš o 10 bodů víc (nejhorší ${mx.splyva.toFixed(1)} ${mx.kde})`, JSON.stringify(w.map(r => [r.kde, +r.pomer.toFixed(3), +r.splyva.toFixed(1)])));
  }
  return K;
}

const SAB = [
  ['pečení spritů vypnuto (kreslí se po buňkách)', CORE, t => t.replace('drawSpriteHD(g, grid, pal, x, y, sc, flip, flash, rim); return;', 'spriteCells(g, grid, pal, x, y, sc, flip, flash, rim); return;'), ['volani', 'ostre@g5'], ['volani', 'ostre']],
  ['HD kresby se nepoužijí', CORE, t => t.replace('const hd = hdArtOn() ? HDART.get(grid) : null', 'const hd = null'), ['ostre@g5_125'], ['ostre']],
  ['sprity se kreslí s vyhlazením', CORE, t => t.replace('g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;', 'g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true;'), ['ostre@g9'], ['ostre']],
  ['bod spritu není celé číslo bodů displeje', CORE, t => t.replace('blitPx(g, bm, Math.max(1, Math.round(sc / HS.scale * ph)),', 'blitPx(g, bm, sc * KX / f,'), ['ostre@g5_125'], ['ostre']],
  ['bod spritu se zaokrouhluje sám, ne vzhledem k hrdinovi', CORE, t => t.replace('blitPx(g, bm, Math.max(1, Math.round(sc / HS.scale * ph)),', 'blitPx(g, bm, Math.max(1, Math.round(sc * KX / f)),'), ['ostre@g5_125'], ['ostre']],
  ['plátno se při neceločíselném měřítku vyhlazuje', CORE, t => t.replace("cv.style.imageRendering = 'pixelated';   // vždy ostře", "cv.style.imageRendering = Number.isInteger(KX) ? 'pixelated' : 'auto';   // vždy ostře"), ['ostre@g5_150'], ['ostre']],
  ['částice efektů mimo mřížku bodu', CORE, t => t.replace('const P = fxP(), gx = Math.round(x * KX / P) * P, gy = Math.round(y * KX / P) * P;', 'const P = 1, gx = x * KX, gy = y * KX;'), ['ostre@g5_125'], ['ostre']],
  ['střely zase ploché čtverce (pixelové tvary vypnuté)', CORE, t => t.replace('function fxSprite(name, col, dark, cx, cy, alpha) {', 'function fxSprite(name, col, dark, cx, cy, alpha) { return;'), ['ostre@g5'], ['ostre']],
  ['7. ročník bez HD kresby hrdiny', '/projects/rpg-sprites-7.js', t => t.replace('hit: HIT },\n      hd: { idle: [IDLE0_HD, IDLE1_HD],', 'hit: HIT },\n      hdX: { idle: [IDLE0_HD, IDLE1_HD],'), ['ostre@g7'], ['ostre']],
  ['4. ročník bez HD kresby papouška', SPR4, t => t.replace('grids: COMPANION, hd: COMPANION_HD,', 'grids: COMPANION,'), ['ostre@g4'], ['ostre']],
  ['8. ročník bez HD kresby hrdiny', '/projects/rpg-sprites-8.js', t => t.replace('hit: HIT },\n      hd: { idle: [IDLE0_HD, IDLE1_HD],', 'hit: HIT },\n      hdX: { idle: [IDLE0_HD, IDLE1_HD],'), ['ostre@g8'], ['ostre']],
  ['9. ročník bez HD kresby androida', '/projects/rpg-sprites-9.js', t => t.replace('grids: ANDROID, hd: ANDROID_HD,', 'grids: ANDROID,'), ['ostre@g9'], ['ostre']],
  ['3. ročník bez HD kreseb bossů', SPR3, t => t.replace('grids: BOSSOVE.grids, hd: BOSSOVE.hd }', 'grids: BOSSOVE.grids }'), ['ostre@g3'], ['ostre']],
  ['příznak v adrese se ignoruje', CORE, t => t.replace("return m[1] === '1'; }", 'return null; }'), ['vel'], ['vel']],
  ['výchozí zase vypnuto', CORE, t => t.replace('HD0 : AR.hd !== false;', 'HD0 : !!AR.hd;'), ['vychozi'], ['vychozi']],
  ['rozložení čte šířku bitmapy místo logické', CORE, t => t.replace('const lw = () => (HD ? LW : cv.width);', 'const lw = () => cv.width;'), ['vel'], ['pos']],
  ['chybí transformace do bodů bitmapy', CORE, t => t.replace('ctx.setTransform(KX, 0, 0, KX, 0, 0);', ';'), ['ostre@g5_150'], ['ostre']],
  ['chybí podpis palety v klíči (skin se nepřebarví)', CORE, t => t.replace("'|' + palSig(pal);", "'|';"), ['skin'], ['skin']],
  ['záře koule v 5. ročníku zase silná a dno žhavé', SPR5, t => t.replace('rgbaHex(den.orb, 0.12)', 'rgbaHex(den.orb, 0.6)').replace('mixc(den.ground, den.glow, 0.16)', 'mixc(den.ground, den.glow, 0.9)'), ['kontrast'], ['kontrast']],
  ['denní obloha 4. ročníku nahoře tmavá (první verze)', SPR4, t => t.replace('const noc = env.area === 7;', 'const noc = true;').replace('wg.addColorStop(0.83, sea.water); ', ''), ['kontrast'], ['kontrast']],
  ['7. ročník bez pohyblivé vrstvy HD pozadí', '/projects/rpg-sprites-7.js', t => t.replace('paintStaticHD, paintAnimHD\n  };', 'paintStaticHD\n  };'), ['pozadi@7'], ['pozadi']],
];

(async () => {
  console.log('A) HD kresby (Node)');
  const zJ = fs.readFileSync(path.join(ROOT, CORE), 'utf8'), zS = fs.readFileSync(path.join(ROOT, SPR5), 'utf8'), W5 = svet(zJ, zS);
  hdKontroly(W5).forEach(([t, c]) => ok(c, 'HD kresby 5. roč.: ' + t));
  const W3 = svet(zJ, fs.readFileSync(path.join(ROOT, SPR3), 'utf8'), 3);
  hdKontroly(W3, [34, 37], [9, 6, 9], 3).forEach(([t, c]) => ok(c, 'HD kresby 3. roč.: ' + t));
  const W4 = svet(zJ, fs.readFileSync(path.join(ROOT, SPR4), 'utf8'), 4);
  hdKontroly(W4, [32, 35], [5, 6, 8], 4).forEach(([t, c]) => ok(c, 'HD kresby 4. roč.: ' + t));
  for (const [n, nad, oci] of [[8, [39, 41], [4, 6, 9]], [9, null, [4, 7, 10]]]) { const W = svet(zJ, fs.readFileSync(path.join(ROOT, '/projects/rpg-sprites-' + n + '.js'), 'utf8'), n); hdKontroly(W, nad, oci, n).forEach(([t, c]) => ok(c, `HD kresby ${n}. roč.: ` + t)); }
  for (const n of [6, 7]) { const W = svet(zJ, fs.readFileSync(path.join(ROOT, '/projects/rpg-sprites-' + n + '.js'), 'utf8'), n); hdKontroly(W, [40, 43], [6, 6, 9], n).forEach(([t, c]) => ok(c, `HD kresby ${n}. roč.: ` + t)); }
  { const w = JSON.parse(JSON.stringify(W4)); w.bosses.hd['5-1'][1] = w.bosses.hd['5-1'][0]; ok(JSON.stringify(w.bosses.hd['5-1']) !== JSON.stringify(W4.bosses.hd['5-1']), 'sabotáž „4. roč.: oba HD snímky bosse 5 stejné“ se aplikovala'); ok(hdKontroly(w, [32, 35], [5, 6, 8], 4).some(([, c]) => !c), 'sabotáž „4. roč.: oba HD snímky bosse 5 stejné“ je chycena'); }
  const kopie = () => JSON.parse(JSON.stringify(W5));
  const sabA = [
    ['HD mřížka bosse o řádek kratší', w => { w.bosses.hd['3-1'][0] = w.bosses.hd['3-1'][0].slice(0, -1); }],
    ['cizí znak v HD hrdinovi', w => { w.hero.hd.idle[0][12] = 'Q' + w.hero.hd.idle[0][12].slice(1); }],
    ['HD kresba bosse posunutá o 2 buňky', w => { w.bosses.hd['3-1'] = w.bosses.hd['3-1'].map(g => g.map(r => ('....' + r).slice(0, r.length))); }],
  ];
  for (const [n, fn] of sabA) { const w = kopie(), pred = JSON.stringify(w); fn(w); ok(JSON.stringify(w) !== pred, `sabotáž „${n}“ se aplikovala`); ok(hdKontroly(w).some(([, c]) => !c), `sabotáž „${n}“ je chycena`); }
  /* oči: každá sabotáž musí shodit PRÁVĚ kontrolu očí/detailů (ne jinou) */
  const radek = (g, y, x, z) => { g[y] = g[y].slice(0, x) + z + g[y].slice(x + 1); };
  const prvni = (g, z) => { for (let y = 0; y < g.length; y++) { const x = g[y].indexOf(z); if (x >= 0) return [y, x]; } return null; };
  const sabO = [
    ['bělmo parťáka přetažené černou', 8, [4, 6, 9], w => { const g = w.ally.hd[0], p = prvni(g, 'W'); radek(g, p[0], p[1], 'K'); }, 'oči a detaily'],
    ['bílá tam, kde v původní kresbě bílá není', 8, [4, 6, 9], w => { const g = w.ally.hd[0], p = prvni(g, 'B'); radek(g, p[0], p[1], 'W'); }, 'oči a detaily'],
    ['zornice 2 × 2 zúžená leskem do „L“', 3, [9, 6, 9], w => { const g = w.ally.hd[0]; for (let y = 1; y < g.length - 2; y++) for (let x = 1; x < g[y].length - 2; x++) if (g[y].slice(x, x + 2) === 'KK' && g[y + 1].slice(x, x + 2) === 'KK' && g[y - 1][x] === 'W' && g[y][x - 1] === 'W' && g[y + 2][x] !== 'K') { radek(g, y, x, 'W'); return; } }, 'oči a detaily'],
    ['hrdina 4. roč. s páskou přes oko', 4, [5, 6, 8], w => { const g = w.hero.hd.idle[0]; radek(g, 10, 16, 'K'); radek(g, 10, 18, 'K'); radek(g, 11, 18, 'K'); }, 'obě oči stejné'],
    ['hrdina 7. roč. šilhá (zornice k nosu)', 7, [6, 6, 9], w => { const g = w.hero.hd.idle[0]; radek(g, 12, 18, 'K'); radek(g, 12, 19, 'e'); radek(g, 13, 18, 'K'); radek(g, 13, 19, 'e'); }, 'obě oči stejné'],
    ['hrdina 9. roč. v seku bez dlaně (pěst přebarvená na rukáv)', 9, [4, 7, 10], w => { const g = w.hero.hd.slash; for (let y = 23; y <= 27; y++) g[y] = g[y].split('').map((z, x) => x >= 22 && x <= 26 && z === '4' ? '3' : z).join(''); }, 'dlaň u rekvizity'],
    ['hrdina 8. roč. v nápřahu bez předloktí (pěst s mečem visí)', 8, [4, 6, 9], w => { const g = w.hero.hd.windup; for (let y = 11; y <= 14; y++) g[y] = g[y].slice(0, 28) + '.....' + g[y].slice(33); }, 'nic nevisí'],
    ['hrdina 5. roč. v nápřahu posunutý o buňku doprava', 5, null, w => { w.hero.hd.windup = w.hero.hd.windup.map(r => ('..' + r).slice(0, r.length)); }, 'pokrývá původní kresbu']
  ];
  const ZDR = { 3: SPR3, 4: SPR4, 5: SPR5, 7: '/projects/rpg-sprites-7.js', 8: '/projects/rpg-sprites-8.js', 9: '/projects/rpg-sprites-9.js' };
  {                                         // zbytky rekvizity: bez úklidu ostrůvků zůstanou u ruky 3. ročníku tečky z hůlky
    const t = fs.readFileSync(path.join(ROOT, SPR3), 'utf8'), t2 = t.replace('return bezOstruvku(out);', 'return out;');
    ok(t2 !== t, 'sabotáž „bez úklidu zbytků rekvizity“ se aplikovala');
    const spadlo = hdKontroly(svet(zJ, t2, 3), [34, 37], [9, 6, 9], 3).filter(([, c]) => !c).map(([n]) => n);
    ok(spadlo.length === 1 && spadlo[0].includes('ostrůvek'), 'sabotáž „bez úklidu zbytků rekvizity“ je chycena kontrolou ostrůvků', spadlo.join(' | '));
  }
  for (const [n, roc, oci, fn, co] of sabO) {
    const w = svet(zJ, fs.readFileSync(path.join(ROOT, ZDR[roc]), 'utf8'), roc), pred = JSON.stringify(w);
    try { fn(w); } catch (e) {}
    const k = hdKontroly(w, roc === 5 ? [26, 29] : roc === 3 ? [34, 37] : roc === 4 ? [32, 35] : roc === 8 ? [39, 41] : roc === 9 ? null : [40, 43], oci || [6, 6, 9], roc), spadlo = k.filter(([, c]) => !c).map(([t]) => t);
    ok(JSON.stringify(w) !== pred, `sabotáž „${n}“ se aplikovala`);
    ok(spadlo.length === 1 && spadlo[0].includes(co), `sabotáž „${n}“ je chycena kontrolou „${co}“`, spadlo.join(' | '));
  }

  console.log('B) prohlížeč');
  const srv = server(null); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port, b = await chromium.launch();
  const R = await mer(b, base);
  if (MERENI) console.log(JSON.stringify(R, null, 1).slice(0, 6000));
  const K = kontroly(R);
  ok(K.length >= 38, 'kontrola vyhodnotila všech 38 bodů (naměřeno 38)', String(K.length));
  K.forEach(([, c, t, d]) => ok(c, t, d));
  srv.close();

  console.log('C) sabotáže');
  for (const [nazev, soubor, fn, jen, chytit] of SAB) {
    const s = server({ [soubor]: fn }); await new Promise(r => s.listen(0, '127.0.0.1', r));
    const rs = await mer(b, 'http://127.0.0.1:' + s.address().port, jen), ks = kontroly(rs);
    ok(s.zmeneno > 0, `sabotáž „${nazev}“ se aplikovala`, 'změněných odpovědí: ' + s.zmeneno);
    ok(ks.some(k => !k[1] && chytit.includes(k[0])), `sabotáž „${nazev}“ je chycena`, JSON.stringify(ks.filter(k => !k[1]).map(k => k[0])));
    s.close();
  }
  await b.close();
  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CHYBA', e); process.exit(1); });
