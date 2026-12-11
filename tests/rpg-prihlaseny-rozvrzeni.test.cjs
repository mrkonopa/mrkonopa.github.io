/* ═════════════════════════════════════════════════════════════════════
   Rozvržení RPG her u PŘIHLÁŠENÉHO žáka a v režimu NÁHLED (3. 12. 2026, hlášení z hodiny: iPad na šířku, mapa „rozbitá“ — panely
   zkušeností, tlačítka a žebříček začínaly až pod pruhem expedice, vedle oblastí prázdno).

   Příčina: pruh „Přihlášen: …“ (#map-cloud) vkládá rpg-cloud.js jen přihlášenému žákovi (od 10. 11. 2026) a široká mapa (rpg-siroke.css)
   o něm nevěděla — zabral řádek 2 vlevo, pruh s názvem expedice (přes oba sloupce) se nevešel vedle mřížky oblastí, spadl pod ni
   a pravý sloupec za ním. Žádný test to nechytil, protože všechna měření mapy běžela jako ODHLÁŠENÝ žák. Stejné třídy je banner NÁHLEDU
   (`#preview-banner`, position:fixed přes horních 38 px), který zakrýval tlačítko ÚTĚK v boji na šířku (#s-battle je taky position:fixed;
   řeší proměnná --predn).

   Měří se skutečný přihlášený stav (tests/prihlaseny-zak.cjs: session, vzkaz, úkol, žebříček o 14 řádcích) sdíleným měřidlem
   tests/rozvrzeni-mer.cjs: překryv dětí mřížky, prvek přes celou šířku v pořadí DOM, sloupce zarovnané nahoru, vodorovné přetečení,
   ovladač mimo okno a ovladač zakrytý CIZÍM prvkem. Mapa se navíc měří výslovně (pruh přihlášení nad pruhem expedice, panely
   vpravo vedle oblastí).
   Před opravou naměřeno (scratch měření, 11 širokých zařízení × hra 6, starý styl): 22 nálezů na mapě; po opravě 0 z 3 621 měření
   (7 her × 17 zařízení × odhlášený / přihlášený / náhled × obrazovky).
   Sabotáže (3): mapa bez výslovných řádků (staré automatické umístění), proměnná --predn v rozvržení boje, nastavení --predn v rpg-cloud.js.
   Spusť: node tests/rpg-prihlaseny-rozvrzeni.test.cjs
   ═════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const { MER } = require('./rozvrzeni-mer.cjs');
const { MOCK, uloz } = require('./prihlaseny-zak.cjs');
const ROOT = path.join(__dirname, '..');
const LAUNCH = { executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' };
const HRY = [3, 4, 5, 6, 7, 8, 9];
const PRIHLASENY = [[1080, 700], [1366, 900], [810, 1080], [360, 740]];   // iPad 10,2" na šířku (hlášení), notebook, iPad na výšku, telefon
const NAHLED = [[1080, 700], [844, 390], [1366, 768]];

let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; } else { fail++; console.log('  ❌ ' + m + (d ? ' — ' + d : '')); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function server(prepis) {
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json' };
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/__prazdna') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><meta charset="utf-8"><title>x</title>'); }
    const fp = path.normalize(path.join(ROOT, u));
    if (!fp.startsWith(ROOT + path.sep) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end(); }
    let telo = fs.readFileSync(fp), pr = null;
    for (const [k, f] of Object.entries(prepis || {})) if (k === path.basename(fp)) pr = f;
    if (pr) telo = Buffer.from(pr(telo.toString('utf8')));
    r.writeHead(200, { 'content-type': mime[path.extname(fp)] || 'application/octet-stream' });
    r.end(telo);
  });
  return new Promise(res => srv.listen(0, '127.0.0.1', () => res(srv)));
}
const baseOf = srv => 'http://127.0.0.1:' + srv.address().port;

async function otevri(br, base, g, w, h, stav) {
  const ctx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true, reducedMotion: 'reduce' });
  await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(base) && !/rpg-sprite/.test(u) ? r.continue() : r.abort(); });
  await ctx.addInitScript('window.__HRA="RPG_MAT_' + g + '";window.__TW_TESTNOW="2026-05-15T10:00:00";');
  if (stav === 'prihlaseny') await ctx.addInitScript(MOCK);
  await ctx.addInitScript(MER);
  const pg = await ctx.newPage(); const chyby = [];
  pg.on('pageerror', e => chyby.push(e.message.split('\n')[0]));
  pg.on('dialog', d => d.accept().catch(() => {}));
  if (stav === 'prihlaseny') {
    await uloz(pg, base, g);
    await pg.goto(base + '/projects/rpg-mat-' + g + '.html', { waitUntil: 'load' });
    await pg.waitForFunction(() => document.querySelector('#s-map.active') && document.getElementById('map-cloud'), null, { timeout: 9000 });
  } else {   // učitelský náhled: ?preview=1&mid=…, úvodní návod se vypne (jinak překrývá celou obrazovku)
    await pg.goto(base + '/projects/rpg-mat-' + g + '.html?preview=1&mid=1-1', { waitUntil: 'load' });
    await pg.waitForFunction(() => document.getElementById('preview-banner'), null, { timeout: 9000 });
    await sleep(900);
    await pg.evaluate(() => { S.tutorialDone = true; const t = document.getElementById('tutorial-overlay'); if (t) t.remove(); });
  }
  await sleep(500);
  return { ctx, pg, chyby };
}

const KROKY = {
  intro: () => go('intro'),
  mapa: () => go('map'),
  oblast: () => { go('map'); openArea(AREAS[0].id); },
  profil: () => go('profile'),
  boj: () => { const a = AREAS[0], m = a.missions.find(x => !x.mc) || a.missions[0]; launchBattle(a.id, m.id); },
  trenink: () => { go('train'); const m = AREAS.flatMap(a => a.missions).find(x => !x.mc); startTrain(m.id); },
  vez: () => { go('tower'); if (typeof renderTowerGate === 'function') renderTowerGate(); }
};

/* Výslovná geometrie široké mapy přihlášeného žáka: pruh přihlášení → pruh expedice → oblasti a panely vpravo NA STEJNÉ VÝŠCE. */
const GEOMETRIE_MAPY = () => {
  go('map');
  return new Promise(res => setTimeout(() => {
    const R = s => { const e = document.querySelector(s); if (!e || e.offsetParent === null) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width }; };
    res({ nav: R('#s-map .topnav'), cloud: R('#map-cloud'), banner: R('#s-map .map-banner'), grid: R('#map-grid'), xp: R('#s-map .map-xppanel'), akce: R('#s-map .map-actions'), wrap: R('#s-map .wrap'), disp: getComputedStyle(document.querySelector('#s-map .wrap')).display });
  }, 450));
};

async function prihlaseny(br, base, nalezy, pocet) {
  let mereni = 0;
  for (const g of HRY) {
    const { ctx, pg, chyby } = await otevri(br, base, g, PRIHLASENY[0][0], PRIHLASENY[0][1], 'prihlaseny');
    for (const [w, h] of PRIHLASENY) {
      await pg.setViewportSize({ width: w, height: h });
      for (const [jm, fn] of Object.entries(KROKY)) {
        if (jm === 'vez' && g < 6) continue;
        const k = `g${g} ${w}×${h} PŘIHLÁŠENÝ ${jm}`;
        try {
          await pg.evaluate(fn); await sleep(420);
          const v = await pg.evaluate(() => { scrollTo(0, 0); return window.__rozv(); }); mereni++;
          for (const x of v) nalezy.push(k + ': ' + x);
        } catch (e) { nalezy.push(k + ': harness ' + e.message.split('\n')[0]); }
      }
      // výslovná geometrie široké mapy
      const m = await pg.evaluate(GEOMETRIE_MAPY);
      const sirokaMapa = m.disp === 'grid';
      ok(!!m.cloud && m.cloud.b <= m.banner.t + 1, `g${g} ${w}×${h}: pruh přihlášení leží nad pruhem expedice`, JSON.stringify({ cloud: m.cloud && Math.round(m.cloud.b), banner: Math.round(m.banner.t) }));
      if (sirokaMapa) {
        ok(m.banner.b <= m.grid.t + 1, `g${g} ${w}×${h}: pruh expedice leží nad oblastmi`, `pruh končí ${Math.round(m.banner.b)}, oblasti začínají ${Math.round(m.grid.t)}`);
        ok(Math.abs(m.xp.t - m.grid.t) <= 4, `g${g} ${w}×${h}: zkušenosti vpravo začínají vedle oblastí`, `oblasti ${Math.round(m.grid.t)}, zkušenosti ${Math.round(m.xp.t)}`);
        ok(m.cloud.w >= m.wrap.w - 30, `g${g} ${w}×${h}: pruh přihlášení je přes celou šířku mapy`, Math.round(m.cloud.w) + ' z ' + Math.round(m.wrap.w));
      }
    }
    ok(chyby.length === 0, `g${g} přihlášený: bez chyby ve stránce`, chyby.join(' | '));
    await ctx.close();
  }
  pocet.prihlaseny = mereni;
}

async function nahled(br, base, nalezy, pocet) {
  let mereni = 0;
  for (const g of HRY) {
    for (const [w, h] of NAHLED) {
      const { ctx, pg, chyby } = await otevri(br, base, g, w, h, 'nahled');
      for (const jm of ['mapa', 'boj', 'trenink']) {
        const k = `g${g} ${w}×${h} NÁHLED ${jm}`;
        try {
          await pg.evaluate(KROKY[jm]); await sleep(420);
          const v = await pg.evaluate(() => { scrollTo(0, 0); return window.__rozv(); }); mereni++;
          for (const x of v) nalezy.push(k + ': ' + x);
        } catch (e) { nalezy.push(k + ': harness ' + e.message.split('\n')[0]); }
      }
      ok(chyby.length === 0, `g${g} ${w}×${h} náhled: bez chyby ve stránce`, chyby.join(' | '));
      await ctx.close();
    }
  }
  pocet.nahled = mereni;
}

/* Sabotáž: změna za běhu (soubory se nemění); měření jen na hře 6 a jen tam, kde se má vada projevit. */
async function sabotaz(br, jm, prepis, stav, w, h, kroky, rx) {
  const tvar = Object.values(prepis)[0], jmeno = Object.keys(prepis)[0];
  const orig = fs.readFileSync(path.join(ROOT, 'projects', jmeno), 'utf8');
  ok(tvar(orig) !== orig, 'sabotáž „' + jm + '“ se aplikovala');
  const srv = await server(prepis), base = baseOf(srv);
  const n = [];
  try {
    const { ctx, pg } = await otevri(br, base, 6, w, h, stav);
    for (const k of kroky) {
      await pg.evaluate(KROKY[k]); await sleep(420);
      const v = await pg.evaluate(() => window.__rozv()); for (const x of v) n.push(k + ': ' + x);
      if (k === 'mapa') { const m = await pg.evaluate(GEOMETRIE_MAPY); if (m.cloud && m.banner && m.cloud.b > m.banner.t + 1) n.push('mapa: pruh přihlášení pod pruhem expedice'); if (m.xp && m.grid && Math.abs(m.xp.t - m.grid.t) > 4) n.push('mapa: zkušenosti nezačínají vedle oblastí'); }
    }
    await ctx.close();
  } catch (e) { n.push('výjimka: ' + e.message.split('\n')[0]); }
  srv.close();
  ok(n.some(t => rx.test(t)), 'sabotáž „' + jm + '“ je chycena', n.length ? n[0] : 'prošla bez nálezu');
}

(async () => {
  console.log('\n── Rozvržení her u přihlášeného žáka a v náhledu ──\n');
  const br = await chromium.launch(LAUNCH);
  const srv = await server(), base = baseOf(srv);
  const nalezy = [], pocet = {};
  await prihlaseny(br, base, nalezy, pocet);
  await nahled(br, base, nalezy, pocet);
  srv.close();
  nalezy.slice(0, 15).forEach(n => console.log('  ⚠ ' + n));
  ok(nalezy.length === 0, 'skutečná hra: žádná vada rozvržení', nalezy.length + ' nálezů; první: ' + (nalezy[0] || ''));
  const cekano = (HRY.length * PRIHLASENY.length * Object.keys(KROKY).length) - (3 * PRIHLASENY.length) /* věž jen 6–9 */;
  ok(pocet.prihlaseny === cekano, 'přihlášený: proběhl očekávaný počet měření', pocet.prihlaseny + ' z ' + cekano);
  ok(pocet.nahled === HRY.length * NAHLED.length * 3, 'náhled: proběhl očekávaný počet měření', pocet.nahled + ' z ' + HRY.length * NAHLED.length * 3);

  /* ── sabotáže ── */
  // staré umísťování mapy: bez výslovných řádků (pruh přihlášení a pruh expedice automaticky, oblasti na řádcích 3–9) = přesně vada z 3. 12.
  const bezRadku = s => s.replace('#s-map #map-cloud{grid-column:1/-1;grid-row:2}', '').replace('#s-map .map-banner{grid-column:1/-1;grid-row:3}', '#s-map .map-banner{grid-column:1/-1}')
    .replace('grid-row:4/12', 'grid-row:3/11').replace(/;?grid-row:(?:[5-9]|10)(?=[};])/g, '').replace('#s-map .map-hrdina{grid-row:4}', '');
  await sabotaz(br, 'mapa bez výslovných řádků (staré automatické umístění)', { 'rpg-siroke.css': bezRadku }, 'prihlaseny', 1080, 700, ['mapa'], /mapa: .*(pod pruhem expedice|nezačínají vedle|leží POD|sloupce začínají)/);
  await sabotaz(br, 'rozvržení boje ignoruje banner náhledu', { 'rpg-mat-6.html': s => s.replace('inset:var(--predn,0px) 0 0 0', 'inset:0') }, 'nahled', 1080, 700, ['boj'], /boj: .*zakrývá #preview-banner/);
  await sabotaz(br, 'banner náhledu nenastaví --predn', { 'rpg-cloud.js': s => s.replace("document.documentElement.style.setProperty('--predn', '38px');", '') }, 'nahled', 1080, 700, ['boj'], /boj: .*zakrývá #preview-banner/);

  await br.close();
  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
