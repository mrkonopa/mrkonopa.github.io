/* ═══════════════════════════════════════════════════════════════════
   OBRÁZKY OBLASTÍ (`projects/rpg-ikony.js`, 21. 12. 2026; Vojta: ikony misí „jsou extrémně pixelované“).
   A) modul: 49 obrázků (7 ročníků × 7 oblastí), platné SVG, žádné NaN ani písmo, každý odkaz na přechod má cíl ve stejném obrázku,
      dvě vykreslení téhož obrázku nemají společné id, mimo plátno není ani jeden obarvený bod (měřeno z pixelů i s obrysem),
      každý poloprůhledný stín a odlesk je uvnitř ořezu tvarem (Vojta: „divné lajny přes podklad“), každé dva obrázky se liší, cizí klíč vrátí ''.
      ⚠️ Jestli kresba dává SMYSL, test nepozná (kladivo obráceně, krátery jako smajlíci prošly zeleně): `tools/ikony-velke.cjs`, každou zvlášť na ≥ 400 px.
   B) hry (7 × 4 rozměry): na mapě 7 obrázků ve správné velikosti uvnitř karty, zamčené zešedlé, splněné a otevřená barevné,
      na iPadu na šířku se mřížka vejde na výšku; záhlaví oblasti, výběr tréninku a panel „Dnes k oživení“ mají obrázek
      — panel do té doby vypisoval NÁZEV ikony jako slovo („pine“), protože `rpg-icon-text` ho nikdy nevykreslil
   C) bez modulu hra ukáže starou pixelovou ikonu a nespadne; stránka Teorie má obrázek u každé oblasti všech ročníků
   D) 8 sabotáží (soubory se mění při podání)
   ═══════════════════════════════════════════════════════════════════ */
'use strict';
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OK = '/opt/pw-browsers/chromium', EXEC = fs.existsSync(OK) ? OK : undefined, HRY = [3, 4, 5, 6, 7, 8, 9];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const ROZMERY = [['telefon', 390, 844, 54], ['iPad na výšku', 820, 1180, 54], ['iPad na šířku', 1080, 810, 64], ['počítač', 1440, 900, 84]];
let pass = 0, fail = 0;
const ok = (n, c, d) => { if (c) { pass++; console.log('  ✅ ' + n); } else { fail++; console.log('  ❌ ' + n + (d ? ' — ' + d : '')); } };
const server = (prepis = {}) => new Promise(res => { const upravy = Object.entries(prepis), s = http.createServer((q, r) => {
  const f = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])));
  if (q.url === '/prazdna') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<!doctype html><meta charset="utf-8"><title>x</title><body style="margin:0;background:#1b1c3c">'); }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  /* úprava se hledá porovnáním jména, ne čtením `prepis[jméno]`: jméno je z adresy a `constructor` by našlo funkci objektu (CodeQL: unvalidated dynamic method call) */
  let b = fs.readFileSync(f); for (const [jmeno, uprav] of upravy) if (jmeno === path.basename(f)) b = uprav(String(b));
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }).listen(0, () => res(s)); });
const adr = s => 'http://localhost:' + s.address().port;

/* ── A) modul ── */
async function modul(b, base, f) {
  const p = await b.newPage({ viewport: { width: 700, height: 700 } }); await p.goto(base + '/prazdna'); await p.addScriptTag({ url: base + '/projects/rpg-ikony.js' });
  const r = await p.evaluate(async hry => {
    const o = { chyby: [], pocet: 0, barvy: 99, nejbliz: [9, ''], stinu: 0, okraj: 99 }, K = RPGIkony, px = {}, c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d', { willReadFrequently: true });
    for (const g of hry) for (let a = 1; a <= 7; a++) { const k = g + '-' + a, s = K.svg(g, a, 64), s2 = K.svg(g, a, 64); if (!s) { o.chyby.push(k + ': chybí'); continue; } o.pocet++;
      if (/NaN|undefined|<text/.test(s)) o.chyby.push(k + ': NaN, undefined nebo písmo');
      const d = new DOMParser().parseFromString(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml'); if (d.querySelector('parsererror')) { o.chyby.push(k + ': neplatné SVG'); continue; }
      const ids = t => [...t.matchAll(/ id="([^"]+)"/g)].map(m => m[1]), i1 = ids(s), i2 = ids(s2);
      if (new Set(i1).size !== i1.length || i1.some(i => i2.includes(i))) o.chyby.push(k + ': id se opakují');
      for (const m of s.matchAll(/url\(#([^)]+)\)/g)) if (!i1.includes(m[1])) o.chyby.push(k + ': odkaz ' + m[1] + ' nemá cíl');
      o.barvy = Math.min(o.barvy, new Set(s.match(/#[0-9a-f]{3,6}\b/gi)).size);
      const st = [...d.querySelectorAll('[opacity]')], vol = st.filter(e => !e.closest('g[clip-path]')).length; o.stinu += st.length; if (vol) o.chyby.push(k + ': ' + vol + '× stín nebo odlesk bez ořezu tvarem');
      const bod = async (sv, r) => { const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(sv.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); await im.decode(); c.width = c.height = r; x.drawImage(im, 0, 0, r, r); return x.getImageData(0, 0, r, r).data; };
      const D = await bod(s.replace('viewBox="0 0 64 64"', 'viewBox="-8 -8 80 80"'), 320); let ven = 0;   // 4 body na jednotku, plátno je 32…287
      for (let i = 3; i < D.length; i += 4) if (D[i] > 40) { const q = (i - 3) / 4, m = Math.min(q % 320, 319 - q % 320, q / 320 | 0, 319 - (q / 320 | 0)) - 32; o.okraj = Math.min(o.okraj, m); if (m < 0) ven++; }
      if (ven) o.chyby.push(k + ': ' + ven + ' bodů mimo plátno');
      px[k] = await bod(s, 32); }
    const ks = Object.keys(px);
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const A = px[ks[i]], B = px[ks[j]]; let z = 0; for (let q = 0; q < A.length; q += 4) if (Math.abs(A[q] - B[q]) + Math.abs(A[q + 1] - B[q + 1]) + Math.abs(A[q + 2] - B[q + 2]) + Math.abs(A[q + 3] - B[q + 3]) > 90) z++; const p = z / 1024; if (p < o.nejbliz[0]) o.nejbliz = [p, ks[i] + ' × ' + ks[j]]; }
    o.cizi = [K.svg(2, 1, 64), K.svg(6, 8, 64), K.svg('constructor', '', 64), K.svg(null, null, 9)].every(v => v === '') && K.svg(6, 1, '"><b>').includes('width="64"');
    return o; }, HRY);
  await p.close();
  f('modul: 49 obrázků, platné SVG bez vad', r.pocet === 49 && r.chyby.length === 0, r.pocet + '; ' + r.chyby.slice(0, 4).join(' | '));
  f('modul: každé dva obrázky se liší aspoň ve 30 % bodů', r.nejbliz[0] >= 0.3, JSON.stringify(r.nejbliz));
  f('modul: nejmíň 6 barev v každém obrázku', r.barvy >= 6, String(r.barvy));
  f('modul: cizí ročník, oblast i velikost bezpečně', r.cizi);
  f('modul: stínů a odlesků je dost, aby pravidlo o ořezu něco měřilo', r.stinu >= 100, String(r.stinu));
  return r;
}
/* ── B) hra ── */
async function hra(b, base, g, [jr, w, h, vel], f, st) {
  const kde = `g${g} ${jr}`, c = await b.newContext({ viewport: { width: w, height: h } }); await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  const p = await c.newPage(), chyby = []; p.on('pageerror', e => chyby.push(e.message.split('\n')[0])); await p.goto(`${base}/projects/rpg-mat-${g}.html`); await p.waitForFunction(() => typeof startGame === 'function', null, { timeout: 15000 });
  const m = await p.evaluate(() => {
    document.getElementById('ni').value = 'Test'; startGame(); S.tutorialDone = true; for (const a of AREAS.slice(0, 3)) for (const mi of a.missions) for (let i = 0; i < mi.tc; i++) S.done[mi.id + '-' + i] = true;
    S.mastery = S.mastery || {}; for (const id of ['1-1', '5-2']) S.mastery[id] = { score: 15, mastered: true, stars: 0, lastOk: '2026-01-05' };
    const st = document.createElement('style'); st.textContent = '*{animation:none!important;transition:none!important}'; document.head.appendChild(st); go('map'); renderMap();
    const uzly = [...document.querySelectorAll('#map-grid .map-node')].map(n => { const v = n.querySelector('.ni svg'), q = v && v.getBoundingClientRect(), k = n.getBoundingClientRect(), t = n.querySelector('.nn').getBoundingClientRect(); return { nova: !!v && v.classList.contains('ik-obl'), vel: q ? [Math.round(q.width), Math.round(q.height)] : null, uvnitr: !!q && q.left >= k.left && q.right <= k.right && q.top >= k.top && q.bottom <= t.top + 1, stav: n.className.split(' ')[1], filtr: v ? getComputedStyle(v).filter : '' }; });
    const o = { uzly, dole: document.getElementById('map-grid').getBoundingClientRect().bottom, vyska: innerHeight, sw: document.documentElement.scrollWidth - innerWidth };
    const oz = document.getElementById('map-revive'); o.ozivTexty = [...oz.querySelectorAll('.ik-rad')].map(e => e.textContent.trim()); o.ozivObr = oz.querySelectorAll('.ik-rad svg').length; o.ozivText = oz.innerText.replace(/\s+/g, ' ');
    openArea(AREAS[3].id); o.zahlavi = document.querySelectorAll('#area-head .ni svg.ik-obl').length;
    go('train'); renderTrainPicker(); o.trenink = document.querySelectorAll('#s-train svg.ik-obl').length;
    return o; });
  st.obr += m.uzly.filter(u => u.nova).length;
  f(`${kde}: na mapě 7 nových obrázků ${vel} × ${vel} px uvnitř karty`, m.uzly.length === 7 && m.uzly.every(u => u.nova && u.vel[0] === vel && u.vel[1] === vel && u.uvnitr), JSON.stringify(m.uzly.find(u => !u.nova || u.vel[0] !== vel || !u.uvnitr)));
  f(`${kde}: zamčené jsou zešedlé, splněné a otevřená barevné`, m.uzly.filter(u => u.stav === 'locked').length === 3 && m.uzly.every(u => (u.stav === 'locked') === /grayscale/.test(u.filtr)), JSON.stringify(m.uzly.map(u => [u.stav, u.filtr])));
  if (w > h) f(`${kde}: mřížka oblastí se vejde na výšku okna`, m.dole <= m.vyska, Math.round(m.dole) + ' > ' + m.vyska);
  f(`${kde}: mapa nepřetéká do strany`, m.sw <= 0, String(m.sw));
  f(`${kde}: panel „Dnes k oživení“ má u obou témat obrázek, ne název ikony`, m.ozivObr === 2 && m.ozivTexty.every(t => t === '') && /oživení/i.test(m.ozivText), JSON.stringify([m.ozivObr, m.ozivTexty, m.ozivText.slice(0, 90)]));
  f(`${kde}: záhlaví oblasti a sedm oblastí ve výběru tréninku mají obrázek`, m.zahlavi === 1 && m.trenink === 7, JSON.stringify([m.zahlavi, m.trenink]));
  f(kde + ': bez chyb na stránce', chyby.length === 0, chyby.slice(0, 2).join(' | ')); await c.close();
}
/* ── C) bez modulu a stránka Teorie ── */
async function bezModulu(b, base, g, f) {
  const c = await b.newContext({ viewport: { width: 1080, height: 810 } }), p = await c.newPage(), chyby = []; p.on('pageerror', e => chyby.push(e.message.split('\n')[0])); await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  await p.goto(`${base}/projects/rpg-mat-${g}.html`); await p.waitForFunction(() => typeof startGame === 'function', null, { timeout: 15000 });
  const n = await p.evaluate(() => { document.getElementById('ni').value = 'T'; startGame(); go('map'); renderMap(); return [document.querySelectorAll('#map-grid .ni svg').length, document.querySelectorAll('.ik-obl').length]; });
  f(`g${g} bez modulu: sedm pixelových ikon a žádná chyba`, n[0] === 7 && n[1] === 0 && chyby.length === 0, JSON.stringify(n) + chyby.join('|')); await c.close();
}
async function teorie(b, base, f) {
  const c = await b.newContext({ viewport: { width: 1080, height: 810 } }), p = await c.newPage(); await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  await p.goto(base + '/projects/teorie.html'); const n = [];
  for (const g of HRY) { await p.click(`#rocniky button[data-rocnik="${g}"]`); await p.waitForFunction(g => document.querySelectorAll('.oblast').length === 7 && document.querySelector(`#rocniky button[data-rocnik="${g}"]`).getAttribute('aria-pressed') === 'true', g, { timeout: 10000 });
    n.push(await p.evaluate(g => [...document.querySelectorAll('.oblast h2')].filter((e, i) => { const v = e.querySelector('svg.ik-obl'); return v && v.innerHTML.replace(/ik\d+_/g, '') === new DOMParser().parseFromString(RPGIkony.svg(g, i + 1, 34), 'text/html').querySelector('svg').innerHTML.replace(/ik\d+_/g, ''); }).length, g)); }
  f('stránka Teorie: u všech 7 oblastí všech 7 ročníků správný obrázek', n.every(x => x === 7), n.join()); await c.close();
}

(async () => {
  console.log('\n── Obrázky oblastí (modul, 7 her × 4 rozměry, Teorie) ──\n'); const t0 = Date.now(), b = await chromium.launch({ executablePath: EXEC }), st = { obr: 0 }; let kontrol = 0; const nalezy = [];
  const f = (n, c, d) => { kontrol++; if (!c) nalezy.push(n + (d ? ' — ' + d : '')); }, srv = await server(), base = adr(srv);
  const r = await modul(b, base, f); console.log(`  nejpodobnější dvojice ${r.nejbliz[1]}: ${(r.nejbliz[0] * 100).toFixed(0)} % odlišných bodů; mimo plátno 0 bodů (nejblíž okraji ${(r.okraj / 4).toFixed(2)} jednotky); ${r.stinu} stínů a odlesků, všechny oříznuté; nejmíň ${r.barvy} barev`);
  const holy = await server(Object.fromEntries(HRY.map(g => [`rpg-mat-${g}.html`, s => s.replace(/<script defer src="\.\/rpg-ikony\.js[^>]*><\/script>/, '')])));
  const fr = [() => teorie(b, base, f)]; for (const g of HRY) { for (const v of ROZMERY) fr.push(() => hra(b, base, g, v, f, st)); fr.push(() => bezModulu(b, adr(holy), g, f)); }
  await Promise.all([0, 1, 2].map(async () => { while (fr.length) { const u = fr.shift(); try { await u(); } catch (e) { f('výjimka', false, e.message.split('\n')[0]); } } })); srv.close(); holy.close();
  nalezy.slice(0, 15).forEach(n => console.log('  ⚠ ' + n));
  ok(`${kontrol} kontrol bez nálezu (${Math.round((Date.now() - t0) / 1000)} s)`, nalezy.length === 0, nalezy.length + ' nálezů'); ok(`na mapách změřeno ${st.obr} obrázků (7 her × 4 rozměry × 7 = 196)`, st.obr === 196);

  console.log('\n── Sabotáže ──'); const cti = n => fs.readFileSync(path.join(ROOT, 'projects', n), 'utf8');
  for (const [jm, soubor, zm, co, rx] of [
    ['panel oživení vypíše název ikony', 'rpg-mat-3.html', s => s.replace('icon:ikonaOblasti(ar,22)', 'icon:ar.icon'), 'hra', /Dnes k oživení/],
    ['mapa kreslí staré ikony', 'rpg-mat-3.html', s => s.replace('${ikonaOblasti(ar,64)}</span>', '${RPGIcons.svg(ar.icon,36)}</span>'), 'hra', /7 nových obrázků/],
    ['zamčené oblasti barevné', 'rpg-siroke.css', s => s.replace('filter:grayscale(.85) brightness(var(--ik-jas,.75))', 'filter:none'), 'hra', /zešedlé/],
    ['chybí jeden obrázek', 'rpg-ikony.js', s => s.replace("I['5-4'] = ", "I['5-9'] = "), 'modul', /49 obrázků/],
    ['přechody mají pevné id', 'rpg-ikony.js', s => s.replace("'ik' + (n = (n + 1) % 1e6) + '_'", "'ik_'"), 'modul', /49 obrázků/],
    ['dvě oblasti se stejnou kresbou', 'rpg-ikony.js', s => s.replace('  let n = 0;\n', "  I['8-2'] = I['8-1'];\n  let n = 0;\n"), 'modul', /se liší/],
    ['odlesk přes obrys (bez ořezu)', 'rpg-ikony.js', s => s.replace('  let n = 0;\n', "  const st = I['8-2']; I['8-2'] = (p, o) => st(p, o) + pl('#fff', 'M10 10h20v4h-20z', .4);\n  let n = 0;\n"), 'modul', /49 obrázků.*bez ořezu/],
    ['kresba za okrajem plátna', 'rpg-ikony.js', s => s.replace('  let n = 0;\n', "  const st = I['8-2']; I['8-2'] = (p, o) => st(p, o) + pl('#fff', kr(63, 10, 2));\n  let n = 0;\n"), 'modul', /49 obrázků.*mimo plátno/]
  ]) {
    const Z = cti(soubor); ok(`sabotáž „${jm}“ se aplikovala`, zm(Z) !== Z); const s = await server({ [soubor]: zm }), n = [], g = (t, c, d) => { if (!c) n.push(t + ' — ' + d); };
    try { if (co === 'modul') await modul(b, adr(s), g); else await hra(b, adr(s), 3, ROZMERY[2], g, { obr: 0 }); } catch (e) { n.push('výjimka ' + e.message.split('\n')[0]); } s.close();
    ok(`sabotáž „${jm}“ je chycena správnou kontrolou`, n.some(t => rx.test(t)), n.slice(0, 2).join(' | ') || 'prošla bez nálezu');
  }
  await b.close(); console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`); process.exit(fail ? 1 : 0);
})();
