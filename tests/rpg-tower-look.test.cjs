/* ═══════════════════════════════════════════════════════════════════
   Test: spolužáci uvidí můj vzhled z obchodu i v ŽEBŘÍČKU VĚŽE LEGEND
   (fáze 31 `tower_board.look`, klient `RPGCloud.lookRadky` + `twRenderBoard` v rpg-mat-6/7/8/9.html).

   Řádky žebříčku sezóny dostanou pixelového hrdinu (poprsí ve skinu spolužáka, v jeho rámu), barvu jména, titul a mazlíčka (tytéž
   moduly jako v žebříčku třídy a v živém souboji; od fáze 33 server posílá i `skin`). Dokazujeme, na SKUTEČNÝCH hrách 6.–9. ročníku:
     1. hrdina i mazlíček se skutečně NAKRESLÍ (pixely hrdiny SHODNÉ s hrdinou z arény téže hry ve spolužákově skinu — měřidlo
        tests/hrdina-radek-mer.cjs), rám kolem něj, barva jména a titul z katalogu obchodu; hráč jen se skinem má hrdinu bez rámu
     2. řádek bez vzhledu (žák z jiné třídy: `look` = null) i starý server bez klíče `look` zůstane prostý
        a dostane prázdné místo stejné šířky (jména začínají pod sebou)
     3. nepřátelský vzhled (HTML v rámečku, neexistující odznak, titul z cizí kategorie, objekt místo id)
        nevytvoří žádnou značku ani rámeček a nespustí kód
     4. opakované překreslení žebříčku nezdvojí ozdoby
     5. starý `rpg-cloud.js` bez `lookRadky`: žebříček zůstane prostý, žádná chyba
     6. síň slávy zůstává prostá (jména zapsaná natrvalo)
     7. na telefonu 360 px se řádek nerozbije (nic nevyčnívá)
   Sabotáže (6, na 9. ročníku): bez volání, bez značky řádku, bez značky jména, bez prázdného místa,
   vzhled se zahazuje, skin mimo kategorie vzhledu.
   Spusť: node tests/rpg-tower-look.test.cjs
   ═══════════════════════════════════════════════════════════════════ */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { HRDINA_MER, SHODA } = require('./hrdina-radek-mer.cjs');
const ROOT = path.join(__dirname, '..');
const EXEC = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

function serve(prepis) {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      const f = path.normalize(path.join(ROOT, u));
      if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('nf'); }
      let telo = fs.readFileSync(f);
      const jm = path.basename(f);
      for (const [k, fn] of (prepis || [])) if (k === jm) telo = Buffer.from(fn(telo.toString('utf8')), 'utf8');
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
      r.end(telo);
    });
    s.listen(0, () => res(s));
  });
}

let pass = 0, fail = 0;
const hl = [];
let SAB_BEZI = false;   // v sabotáži se zdařené kontroly nepočítají
const ok = (n, c, d = '') => { if (c) { if (!SAB_BEZI) pass++; } else { fail++; hl.push('  ❌ ' + n + (d ? ' — ' + d : '')); } };

const SEED = { name: 'TEST', xp: 0, level: 1, attrs: { calc: 0, geo: 0, anal: 0, craft: 0 }, done: {}, inv: [] };
const RADKY = [
  { display_name: 'Bořek Silný', best_floor: 12, is_me: false, look: { border: 'border-gold', badge: 'badge-purple', title: 'title-lovec', pet: 'pet-sova', skin: 'skin-red' } },
  { display_name: 'Cyril Prostý', best_floor: 9, is_me: false, look: null },
  { display_name: 'Já', best_floor: 7, is_me: true, look: { border: 'border-cyan', title: 'title-lovec', skin: 'skin-emerald' } },
  { display_name: '<img src=x onerror=window.__xss=1>', best_floor: 5, is_me: false,
    look: { border: '<img src=x onerror=window.__xss=2>', badge: 'badge-neexistuje', title: 'border-gold', pet: { a: 1 }, skin: 'skin-neexistuje' } },
  { display_name: 'Starý server', best_floor: 3, is_me: false },
  { display_name: 'Ema Duchová', best_floor: 2, is_me: false, look: { skin: 'skin-ghost' } }      // jen skin, bez rámu
];

async function otevri(browser, base, N, sirka, mod) {
  const ctx = await browser.newContext({ viewport: { width: sirka || 480, height: 900 } });
  const page = await ctx.newPage();
  const chyby = [];
  page.on('pageerror', e => chyby.push(String(e.message).slice(0, 140)));
  await page.addInitScript(() => { window.__TW_TESTNOW = '2026-05-15T10:00:00'; });
  await page.addInitScript(({ key, seed }) => { localStorage.setItem(key, JSON.stringify(seed)); }, { key: 'RPG_MAT_' + N, seed: SEED });
  await page.goto(`${base}/projects/rpg-mat-${N}.html`, { waitUntil: 'load' });
  await page.evaluate(() => continueGame());
  await page.evaluate(({ radky, mod }) => {
    const nad = {
      configured: () => true, currentUser: () => ({ id: 'u1' }), towerEligible: async () => true,
      towerBoard: async () => radky,
      towerHall: async () => [{ season: '2024/25', rank: 1, display_name: 'Síň Slávy', best_floor: 28 }]
    };
    window.RPGCloud = Object.assign({}, window.RPGCloud, nad);
    if (mod === 'stary-cloud') delete window.RPGCloud.lookRadky;
    go('map'); go('tower');
  }, { radky: RADKY, mod: mod || null });
  await page.waitForFunction(() => { const b = document.getElementById('tw-board'); return b && b.style.display === 'block' && b.querySelectorAll('[data-i]').length >= 6; }, null, { timeout: 8000 })
    .catch(() => {});
  await page.waitForTimeout(150);
  return { ctx, page, chyby };
}

const radky = page => page.evaluate(() => Array.from(document.querySelectorAll('#tw-board [data-i]')).map(r => {
  const nm = r.querySelector('.tw-nm'), tit = r.querySelector('.lk-title');
  const pix = c => { if (!c) return 0; const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < x.length; i += 4) if (x[i] > 40) n++; return n; };
  return {
    text: nm ? nm.textContent : null, trida: nm ? nm.className : '',
    ramy: r.querySelectorAll('.lk-av:not(.lk-prazdny)').length, prazdnych: r.querySelectorAll('.lk-prazdny').length,
    heroi: r.querySelectorAll('.lk-av.lk-hero').length, inicialy: r.querySelectorAll('.lk-av span').length,
    avW: (r.querySelector('.lk-av') || { offsetWidth: 0 }).offsetWidth,   // offsetWidth: náběhová animace obrazovky avatar na chvíli zmenší, rozložení ne
    ramPix: pix(r.querySelector('.lk-av canvas')), petPix: pix(r.querySelector('canvas.lk-pet')), pets: r.querySelectorAll('canvas.lk-pet').length,
    titul: tit ? tit.textContent : null, imgs: r.querySelectorAll('img').length, prekryv: r.scrollWidth > r.clientWidth + 1
  };
}));
const hrdina = (page, N, i, skin) => page.evaluate(HRDINA_MER, ['#tw-board [data-i="' + i + '"]', 'sprite:' + N, skin]);

/* sada kontrol nad jednou hrou; vrací počet nezdarů (pro sabotáže) */
async function kontroly(browser, base, N, popis, sirka, mod) {
  const pred = fail;
  const { ctx, page, chyby } = await otevri(browser, base, N, sirka, mod);
  const r = await radky(page);
  const kat = await page.evaluate(() => ({
    titul: RPGWallet.itemById('title-lovec').name, badge: RPGWallet.itemById('badge-purple').cssKey, xss: window.__xss || 0,
    hall: { ram: document.querySelectorAll('#tw-hall .lk-av').length, uid: document.querySelectorAll('#tw-hall [data-i]').length, txt: document.getElementById('tw-hall').textContent }
  }));
  const P = `${N}. ročník ${popis}: `;
  ok(P + 'žebříček má 6 řádků', r.length === 6, JSON.stringify(r.map(x => x.text)));
  if (r.length === 6) {
    const [bo, cy, ja, zlo, sta, em] = r;
    if (mod === 'stary-cloud') {
      ok(P + 'starý rpg-cloud.js: žádný rámeček ani titul', r.every(x => x.ramy === 0 && x.titul === null && x.pets === 0 && x.prazdnych === 0), JSON.stringify(r.map(x => [x.ramy, x.titul])));
      ok(P + 'starý rpg-cloud.js: jména i patra zůstala', bo.text === 'Bořek Silný' && ja.text === 'Já (ty)');
    } else {
      ok(P + 'avatar spolužáka je pixelový hrdina 32 × 32 px, ne iniciála', bo.heroi === 1 && bo.inicialy === 0 && bo.avW === 32, JSON.stringify([bo.heroi, bo.inicialy, bo.avW]));
      const hb = await hrdina(page, N, 0, 'skin-red'), hj = await hrdina(page, N, 2, 'skin-emerald'), he = await hrdina(page, N, 5, 'skin-ghost');
      ok(P + 'spolužák: hrdina má pixely hrdiny z arény ve skinu „skin-red“ (' + (hb ? Math.round(hb.pomer * 100) : '?') + ' %) a rám kolem', hb && hb.pomer >= SHODA && hb.ram >= 300 && hb.pruhledne === 0, hb && JSON.stringify(hb));
      ok(P + 'já: hrdina ve skinu z mého vzhledu („skin-emerald“, ' + (hj ? Math.round(hj.pomer * 100) : '?') + ' %) v rámu', hj && hj.pomer >= SHODA && hj.ram >= 300, hj && JSON.stringify(hj));
      ok(P + 'jen skin, bez rámu: hrdina ve skinu „skin-ghost“ (' + (he ? Math.round(he.pomer * 100) : '?') + ' %) bez rámu', em.heroi === 1 && he && he.pomer >= 0.999 && he.ram === 0, JSON.stringify([em.heroi, he]));
      const jiny = await hrdina(page, N, 0, 'skin-emerald');
      ok(P + 'měřidlo rozliší skiny (hrdina v „skin-red“ se s referencí „skin-emerald“ shoduje jen z ' + (jiny ? Math.round(jiny.pomer * 100) : '?') + ' %)', jiny && jiny.pomer < 0.8, jiny && JSON.stringify(jiny));
      ok(P + 'mazlíček spolužáka je nakreslený (pixely)', bo.pets === 1 && bo.petPix > 10, JSON.stringify([bo.pets, bo.petPix]));
      ok(P + 'titul z katalogu pod jménem', bo.titul === kat.titul, JSON.stringify([bo.titul, kat.titul]));
      ok(P + 'barva jména z odznaku (třída z katalogu)', !!kat.badge && bo.trida.split(' ').includes(kat.badge), bo.trida + ' / ' + kat.badge);
      ok(P + 'vlastní řádek má rámeček a titul', ja.ramy === 1 && ja.ramPix > 20 && ja.titul === kat.titul, JSON.stringify(ja));
      ok(P + 'řádek bez vzhledu (jiná třída) je prostý a má prázdné místo 32 px', cy.ramy === 0 && cy.titul === null && cy.pets === 0 && cy.prazdnych === 1 && cy.avW === 32, JSON.stringify(cy));
      ok(P + 'starý server bez klíče look: prostý řádek s prázdným místem', sta.ramy === 0 && sta.titul === null && sta.prazdnych === 1, JSON.stringify(sta));
      ok(P + 'nepřátelský vzhled (vč. neznámého skinu): žádný avatar, titul ani mazlíček a žádná značka', zlo.ramy === 0 && zlo.heroi === 0 && zlo.titul === null && zlo.pets === 0 && zlo.imgs === 0 && kat.xss === 0, JSON.stringify([zlo, kat.xss]));
      ok(P + 'jméno s HTML je jen text', zlo.text === '<img src=x onerror=window.__xss=1>');
      ok(P + 'nic nevyčnívá z řádku', r.every(x => !x.prekryv), JSON.stringify(r.map(x => x.prekryv)));
      // překreslení nezdvojí ozdoby
      await page.evaluate(() => twRenderBoard());
      await page.waitForTimeout(250);
      const r2 = await radky(page);
      ok(P + 'překreslení žebříčku nezdvojí ozdoby', r2.length === 6 && r2[0].ramy === 1 && r2[0].pets === 1 && r2[1].prazdnych === 1 && r2[2].ramy === 1 && r2[5].ramy === 1, JSON.stringify(r2.map(x => [x.ramy, x.pets, x.prazdnych])));
    }
  }
  ok(P + 'síň slávy zůstává prostá', kat.hall.ram === 0 && kat.hall.uid === 0 && /Síň Slávy/.test(kat.hall.txt), JSON.stringify(kat.hall));
  ok(P + 'žádná JS chyba', chyby.length === 0, chyby.join(' | '));
  await ctx.close();
  return fail - pred;
}

(async () => {
  console.log('\n── Věž: vzhled spolužáků v žebříčku sezóny ──\n');
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ executablePath: EXEC, headless: true, args: ['--no-sandbox'] });
  try {
    for (const N of [6, 7, 8, 9]) await kontroly(browser, base, N, 'tablet');
    await kontroly(browser, base, 9, 'telefon 360 px', 360);
    await kontroly(browser, base, 9, 'starý rpg-cloud.js', 480, 'stary-cloud');
    hl.forEach(l => console.log(l));
    const zaklad = fail;
    console.log(`  základ: ${pass} ✅ / ${zaklad} ❌`);
    hl.length = 0;

    console.log('\n── Sabotáže (9. ročník) ──');
    const HRA = 'rpg-mat-9.html', CLOUD = 'rpg-cloud.js';
    const SAB = [
      ['hra nevolá lookRadky', HRA, s => s.replace("RPGCloud.lookRadky(el,'[data-i]'", "RPGCloud.lookRadkyX(el,'[data-i]'")],
      ['řádek bez značky data-i', HRA, s => s.replace('<div data-i="\'+i+\'" style=', '<div style=')],
      ['jméno bez třídy tw-nm', HRA, s => s.replace('<span class="tw-nm" style=', '<span style=')],
      ['řádky bez prázdného místa', CLOUD, s => s.replace("sp.className = 'lk-av lk-prazdny' + ini; sp.setAttribute('aria-hidden', 'true');\n        radek.insertBefore(sp, jm.closest('.lk-col') || jm);\n      });\n    } catch (e) { /* vzhled je jen ozdoba */ }", "sp.className = 'lk-av lk-prazdny' + ini; sp.setAttribute('aria-hidden', 'true');\n      });\n    } catch (e) { /* vzhled je jen ozdoba */ }")],
      ['vzhled se zahazuje', CLOUD, s => s.replace('if (jm) lookDekoruj(radek, jm, getLook(radek));', 'if (jm) lookDekoruj(radek, jm, null);')],
      ['skin mimo kategorie vzhledu', CLOUD, s => s.replace("'title', 'pet', 'skin'];", "'title', 'pet'];")]
    ];
    for (const [jm, soubor, fn] of SAB) {
      const orig = fs.readFileSync(path.join(ROOT, 'projects', soubor), 'utf8');
      const nove = fn(orig);
      if (nove === orig) { ok('sabotáž se neaplikovala: ' + jm, false); continue; }
      const s2 = await serve([[soubor, fn]]);
      const b2 = 'http://127.0.0.1:' + s2.address().port;
      const pred = fail; const predHl = hl.length;
      let vyjimka = false; SAB_BEZI = true;
      try { await kontroly(browser, b2, 9, 'SABOTÁŽ', 480); } catch (e) { vyjimka = true; }
      SAB_BEZI = false;
      const n = fail - pred + (vyjimka ? 1 : 0);
      // nezdary ze sabotáže se nepočítají jako chyba testu
      fail = pred; hl.length = predHl;
      ok('sabotáž chycena: ' + jm + ' (' + n + ' nezdarů)', n > 0);
      console.log('  ' + (n > 0 ? '✅' : '❌') + ' sabotáž chycena: ' + jm + ' (' + n + ' nezdarů)');
      s2.close();
    }
  } catch (e) {
    console.log('  ❌ výjimka testu: ' + String(e.message || e).slice(0, 400)); fail++;
  } finally { await browser.close(); srv.close(); }
  hl.forEach(l => console.log(l));
  console.log('\n══════════════════════════════════════════');
  console.log('  VÝSLEDEK: ' + pass + ' ✅  /  ' + fail + ' ❌');
  console.log('══════════════════════════════════════════');
  process.exit(fail ? 1 : 0);
})();
