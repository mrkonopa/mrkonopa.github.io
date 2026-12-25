/* ═══════════════════════════════════════════════════════════════════
   OBRÁZKY OBLASTÍ (`projects/rpg-ikony.js`, 21. 12. 2026; Vojta: ikony misí „jsou extrémně pixelované“).
   A) modul: 49 mřížek 32 × 32 (7 ročníků × 7 oblastí, od 25. 12. 2026 pixely), měří je `tests/ikony-mer.cjs`: mřížka v souboru je celá, na obrazovku vyjdou
      jen plné čtverečky bez přechodů a mlhy, každé dva obrázky se liší, cizí klíč vrátí ''; bod kresby má celý počet bodů displeje na 7 hustotách
      ⚠️ Jestli kresba dává SMYSL, test nepozná (kladivo obráceně, krátery jako smajlíci prošly zeleně): `tools/ikony-velke.cjs`, každou zvlášť na ≥ 400 px.
   B) hry (7 × 5 rozměrů, každý se svou hustotou displeje): na mapě 7 obrázků ve správné velikosti uvnitř karty, zamčené zešedlé, splněné a otevřená barevné,
      na iPadu na šířku se mřížka vejde na výšku; záhlaví oblasti, výběr tréninku a panel „Dnes k oživení“ mají obrázek
      — panel do té doby vypisoval NÁZEV ikony jako slovo („pine“), protože `rpg-icon-text` ho nikdy nevykreslil
   C) bez modulu hra ukáže starou pixelovou ikonu a nespadne; stránka Teorie má obrázek u každé oblasti všech ročníků
   D) 11 sabotáží (soubory se mění při podání)
   ═══════════════════════════════════════════════════════════════════ */
'use strict';
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), { merSadu, zdroj, bodyCele, cele } = require('./ikony-mer.cjs');
const ROOT = path.join(__dirname, '..'), OK = '/opt/pw-browsers/chromium', EXEC = fs.existsSync(OK) ? OK : undefined, HRY = [3, 4, 5, 6, 7, 8, 9];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
/* [název, šířka, výška, cílová velikost na mapě, hustota displeje]; 125 % je běžný notebook s Windows a jediný, kde 64 ani 96 px nevyjde na celé body samo */
const ROZMERY = [['telefon', 390, 844, 64, 3], ['iPad na výšku', 820, 1180, 64, 2], ['iPad na šířku', 1080, 810, 64, 2], ['počítač', 1440, 900, 96, 1], ['notebook 125 %', 1536, 864, 96, 1.25]];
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
  const klice = HRY.flatMap(g => [1, 2, 3, 4, 5, 6, 7].map(a => g + '-' + a)), z = zdroj(await p.evaluate(u => fetch(u).then(x => x.text()), base + '/projects/rpg-ikony.js')), r = await merSadu(p, 'RPGIkony', klice), v = await bodyCele(b, base + '/prazdna', base + '/projects/rpg-ikony.js');
  await p.close();
  f('modul: 49 mřížek 32 × 32, každé písmeno má barvu a každá barva použití', z.klice.join() === klice.join() && z.chyby.length === 0, z.klice.length + '; ' + z.chyby.slice(0, 4).join(' | '));
  f('modul: 49 obrázků, jen plné čtverečky bez přechodů a mlhy', r.pocet === 49 && r.chyby.length === 0, r.pocet + '; ' + r.chyby.slice(0, 4).join(' | '));
  f('modul: každé dva obrázky se liší aspoň v polovině bodů', r.nejbliz[0] >= 0.5, JSON.stringify(r.nejbliz));
  f('modul: nejmíň 8 barev v každém obrázku', r.barvy >= 8, String(r.barvy));
  f('modul: cizí ročník, oblast i velikost bezpečně', r.cizi);
  f('modul: bod kresby má na každé hustotě displeje celý počet bodů', v.n === 35 && v.vady.length === 0, v.n + '; ' + v.vady.slice(0, 4).join(' | '));
  return r;
}
/* ── B) hra ── */
async function hra(b, base, g, [jr, w, h, vel, dpr], f, st) {
  const kde = `g${g} ${jr}`, c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }); await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  const p = await c.newPage(), chyby = []; p.on('pageerror', e => chyby.push(e.message.split('\n')[0])); await p.goto(`${base}/projects/rpg-mat-${g}.html`); await p.waitForFunction(() => typeof startGame === 'function', null, { timeout: 15000 });
  const m = await p.evaluate(() => {
    document.getElementById('ni').value = 'Test'; startGame(); S.tutorialDone = true; for (const a of AREAS.slice(0, 3)) for (const mi of a.missions) for (let i = 0; i < mi.tc; i++) S.done[mi.id + '-' + i] = true;
    S.mastery = S.mastery || {}; for (const id of ['1-1', '5-2']) S.mastery[id] = { score: 15, mastered: true, stars: 0, lastOk: '2026-01-05' };
    const st = document.createElement('style'); st.textContent = '*{animation:none!important;transition:none!important}'; document.head.appendChild(st); go('map'); renderMap();
    const uzly = [...document.querySelectorAll('#map-grid .map-node')].map(n => { const v = n.querySelector('.ni svg'), q = v && v.getBoundingClientRect(), k = n.getBoundingClientRect(), t = n.querySelector('.nn').getBoundingClientRect(); return { nova: !!v && v.classList.contains('ik-obl'), vel: q ? [q.width, q.height] : null, uvnitr: !!q && q.left >= k.left && q.right <= k.right && q.top >= k.top && q.bottom <= t.top + 1, stav: n.className.split(' ')[1], filtr: v ? getComputedStyle(v).filter : '' }; });
    const obr = () => [...document.querySelectorAll('svg.ik-obl')].filter(e => e.getClientRects().length).map(e => { const q = e.getBoundingClientRect(); return [q.width, q.height]; });   // všechny vidět, i v panelech
    const o = { obr: obr(), uzly, dole: document.getElementById('map-grid').getBoundingClientRect().bottom, vyska: innerHeight, sw: document.documentElement.scrollWidth - innerWidth };
    const oz = document.getElementById('map-revive'); o.ozivTexty = [...oz.querySelectorAll('.ik-rad')].map(e => e.textContent.trim()); o.ozivObr = oz.querySelectorAll('.ik-rad svg').length; o.ozivText = oz.innerText.replace(/\s+/g, ' ');
    openArea(AREAS[3].id); o.zahlavi = document.querySelectorAll('#area-head .ni svg.ik-obl').length; o.obr.push(...obr());
    go('train'); renderTrainPicker(); o.trenink = document.querySelectorAll('#s-train svg.ik-obl').length; o.obr.push(...obr());
    return o; });
  st.obr += m.uzly.filter(u => u.nova).length;
  const sedi = u => u.nova && u.uvnitr && cele(u.vel[0], dpr, vel) && Math.abs(u.vel[0] - u.vel[1]) < .02;
  f(`${kde}: na mapě 7 nových obrázků kolem ${vel} px uvnitř karty`, m.uzly.length === 7 && m.uzly.every(sedi), JSON.stringify(m.uzly.find(u => !sedi(u))));
  const krive = m.obr.filter(([x, y]) => !cele(x, dpr, x) || !cele(y, dpr, y)); st.vsech += m.obr.length;
  f(`${kde}: ani jeden z ${m.obr.length} obrázků (mapa, oživení, záhlaví, trénink) nemá nestejně velké body`, m.obr.length >= 18 && krive.length === 0, krive.length + ' z ' + m.obr.length + ' ' + JSON.stringify(krive[0]));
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
    n.push(await p.evaluate(g => [...document.querySelectorAll('.oblast h2')].filter((e, i) => { const v = e.querySelector('svg.ik-obl'); return v && v.outerHTML === new DOMParser().parseFromString(RPGIkony.svg(g, i + 1, 32), 'text/html').querySelector('svg').outerHTML; }).length, g)); }
  f('stránka Teorie: u všech 7 oblastí všech 7 ročníků správný obrázek', n.every(x => x === 7), n.join()); await c.close();
}

(async () => {
  console.log('\n── Obrázky oblastí (modul, 7 her × 5 rozměrů, Teorie) ──\n'); const t0 = Date.now(), b = await chromium.launch({ executablePath: EXEC }), st = { obr: 0, vsech: 0 }; let kontrol = 0; const nalezy = [];
  const f = (n, c, d) => { kontrol++; if (!c) nalezy.push(n + (d ? ' — ' + d : '')); }, srv = await server(), base = adr(srv);
  const r = await modul(b, base, f); console.log(`  nejpodobnější dvojice ${r.nejbliz[1]}: ${(r.nejbliz[0] * 100).toFixed(0)} % odlišných bodů; ${r.bodu} plných bodů, nejmenší kresba ${r.nejmin}; ${r.barvy}–${r.nejvic} barev`);
  const holy = await server(Object.fromEntries(HRY.map(g => [`rpg-mat-${g}.html`, s => s.replace(/<script defer src="\.\/rpg-ikony\.js[^>]*><\/script>/, '')])));
  const fr = [() => teorie(b, base, f)]; for (const g of HRY) { for (const v of ROZMERY) fr.push(() => hra(b, base, g, v, f, st)); fr.push(() => bezModulu(b, adr(holy), g, f)); }
  await Promise.all([0, 1, 2].map(async () => { while (fr.length) { const u = fr.shift(); try { await u(); } catch (e) { f('výjimka', false, e.message.split('\n')[0]); } } })); srv.close(); holy.close();
  nalezy.slice(0, 15).forEach(n => console.log('  ⚠ ' + n));
  ok(`${kontrol} kontrol bez nálezu (${Math.round((Date.now() - t0) / 1000)} s)`, nalezy.length === 0, nalezy.length + ' nálezů'); ok(`na mapách změřeno ${st.obr} obrázků (7 her × 5 rozměrů × 7 = 245), velikost bodu u ${st.vsech}`, st.obr === 245 && st.vsech >= 245 * 2);

  console.log('\n── Sabotáže ──'); const cti = n => fs.readFileSync(path.join(ROOT, 'projects', n), 'utf8');
  for (const [jm, soubor, zm, co, rx] of [
    ['panel oživení vypíše název ikony', 'rpg-mat-3.html', s => s.replace('icon:ikonaOblasti(ar,32)', 'icon:ar.icon'), 'hra', /Dnes k oživení/],
    ['mapa kreslí staré ikony', 'rpg-mat-3.html', s => s.replace('${ikonaOblasti(ar,64)}</span>', '${RPGIcons.svg(ar.icon,36)}</span>'), 'hra', /7 nových obrázků/],
    ['zamčené oblasti barevné', 'rpg-siroke.css', s => s.replace('filter:grayscale(.85) brightness(var(--ik-jas,.75))', 'filter:none'), 'hra', /zešedlé/],
    ['chybí jeden obrázek', 'rpg-ikony.js', s => s.replace("'5-4': [", "'5-9': ["), 'modul', /49 obrázků/],
    ['dvě oblasti se stejnou kresbou', 'rpg-ikony.js', s => s.replace('  const dpr = ', "  I['8-2'] = I['8-1'];\n  const dpr = "), 'modul', /se liší/],
    ['písmeno bez barvy (díra v kresbě)', 'rpg-ikony.js', s => s.replace(/('8-2': \['[^']*', \[\n(?: +'\.{32}',\n)* +'\.*)[a-z]/, '$1z'), 'modul', /49 mřížek/],
    ['řádek mřížky o bod kratší', 'rpg-ikony.js', s => s.replace(/('8-2': \['[^']*', \[\n +'[a-z.]{31})[a-z.]'/, "$1'"), 'modul', /49 mřížek/],
    ['obrázek se vyhlazuje', 'rpg-ikony.js', s => s.replace(' shape-rendering="crispEdges"', ''), 'modul', /bez přechodů a mlhy/],
    ['velikost se nezaokrouhlí na celé body', 'rpg-ikony.js', s => s.replace('return Math.max(1, Math.round(v * d / N)) * N / d;', 'return v;'), 'modul', /na každé hustotě/],
    ['--bod nezná hustotu displeje', 'rpg-ikony.js', s => s.replace("'--bod', N / dpr() + 'px'", "'--bod', N + 'px'"), 'modul', /na každé hustotě/],
    ['mapa na 125 % nedorovná velikost', 'rpg-siroke.css', s => s.replace('width:96px;height:96px;width:round(96px,var(--bod,32px));height:round(96px,var(--bod,32px))', 'width:96px;height:96px'), 'notebook', /na mapě 7 nových/]
  ]) {
    const Z = cti(soubor); ok(`sabotáž „${jm}“ se aplikovala`, zm(Z) !== Z); const s = await server({ [soubor]: zm }), n = [], g = (t, c, d) => { if (!c) n.push(t + ' — ' + d); };
    try { if (co === 'modul') await modul(b, adr(s), g); else await hra(b, adr(s), 3, ROZMERY[co === 'notebook' ? 4 : 2], g, { obr: 0, vsech: 0 }); } catch (e) { n.push('výjimka ' + e.message.split('\n')[0]); } s.close();
    ok(`sabotáž „${jm}“ je chycena správnou kontrolou`, n.some(t => rx.test(t)), n.slice(0, 2).join(' | ') || 'prošla bez nálezu');
  }
  await b.close(); console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`); process.exit(fail ? 1 : 0);
})();
