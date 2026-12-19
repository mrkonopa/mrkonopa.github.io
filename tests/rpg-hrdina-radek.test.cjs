/* ══════════════════════════════════════════════════════════════════════
   Pixelový hrdina v avataru řádku (žebříček třídy, čekárna a pořadí živého souboje, Věž): geometrie VŠECH kombinací.
   `RPGKosmetika.rowAvatar({frame, skin})` vrací plátno 32 × 32 px: tmavá dlaždice, uprostřed (6..25) poprsí hrdiny 20 × 20 ve skinu,
   přes celé plátno volitelně rám z obchodu. Hrdinu kreslí sprite STRÁNKY (ve hře siluetou jejího světa, v hubu zlatý avatar z modulu
   portrétů); skin je spolužákův, ne přihlášeného hráče.

   Co dokazujeme (pro 7 her a pro hub, každý z 10 rámů a bez rámu × výchozí barvy a 5 skinů = 7 × 11 × 6 + 11 × 6 = 528 avatarů):
     1. pixely hrdiny v avataru jsou SHODNÉ s nezávislou kresbou téhož hrdiny z arény (nebo z portrétu v hubu) — rám nezakryje postavu
        (vnitřek nejtlustšího rámu má v rozích pár ozdobných pixelů, ostatní beze změny; měří tests/hrdina-radek-mer.cjs)
     2. bez rámu je mimo vnitřek jen tmavá dlaždice (postava nevyčnívá), s rámem je tam rám (≥ 300 pixelů) a plátno je celé neprůhledné
     3. různé skiny dávají různé pixely (měřidlo skiny rozliší: hrdina ve skinu A se s referencí skinu B shoduje jen zčásti)
     4. skin hráče (zapnutý v peněžence) se do cizího avataru nepřenese, ani když spolužák skin nemá
     5. neznámý skin, `__proto__`, `null` a číslo dají výchozí barvy světa, ne výjimku
     6. bez `drawHeroSkin` v jádře (starý soubor v mezipaměti) a bez zdroje hrdiny `rowAvatar` vrací `null` (volající kreslí rámeček s iniciálou)
     7. cena: 30 různých avatarů (studená paměť) a opakování z paměti
   Sabotáže (9): poprsí z jiných řádků, mimo střed, bez dlaždice, jiná velikost plátna, rám se nekreslí, skin se nepřebírá, celá silueta místo
   poprsí, kreslí se skin hráče, hub čte skin hráče.
   Spusť: node tests/rpg-hrdina-radek.test.cjs
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { HRDINA_MER, SHODA } = require('./hrdina-radek-mer.cjs');
const ROOT = path.join(__dirname, '..');
const EXEC = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const SKINY = [null, 'skin-gold', 'skin-red', 'skin-emerald', 'skin-ghost', 'skin-stealth'];

function serve(prepis) {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      if (u === '/__prazdna') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<!doctype html><meta charset="utf-8"><title>x</title>'); }
      const f = path.normalize(path.join(ROOT, u));
      if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('nf'); }
      let telo = fs.readFileSync(f);
      const jm = path.basename(f);
      for (const [k, fn] of (prepis || [])) if (k === jm) telo = Buffer.from(fn(telo.toString('utf8')), 'utf8');
      r.writeHead(200, { 'Content-Type': 'text/javascript' });
      r.end(telo);
    });
    s.listen(0, () => res(s));
  });
}

let pass = 0, fail = 0, tiche = false;
const hl = [];
const ok = (n, c, d = '') => { if (c) pass++; else { fail++; hl.push('  ❌ ' + n + (d ? ' — ' + d : '')); } };

/* stránka se zdrojem hrdiny: 'sprite:N' = jádro + sprite hry N, 'portret' = modul portrétů nastavený jako zdroj (hub), 'nic' = bez zdroje,
   'stare' = jádro bez drawHeroSkin. `penez` = peněženka přihlášeného hráče (skin, který se spolužákům nesmí přenést). */
async function stranka(browser, base, zdroj, penez) {
  const ctx = await browser.newContext({ viewport: { width: 500, height: 300 } });
  if (penez) await ctx.addInitScript(w => localStorage.setItem('RPG_HUB_WALLET', JSON.stringify(w)), penez);
  const pg = await ctx.newPage();
  const chyby = [];
  pg.on('pageerror', e => chyby.push(String(e.message).slice(0, 140)));
  const sc = f => `<script src="${base}/projects/${f}"></script>`;
  let html = sc('rpg-wallet.js') + sc('rpg-kosmetika.js');
  if (/^sprite:/.test(zdroj) || zdroj === 'stare') html += sc('rpg-sprite-core.js') + sc('rpg-sprites-' + (zdroj === 'stare' ? 9 : zdroj.split(':')[1]) + '.js');
  if (zdroj === 'portret') html += sc('rpg-hero-portraits.js') + '<script>RPGKosmetika.setHeroSource(RPGHeroPortrait.source("avatar", function () { return RPGWallet.activeId("skin") ? (RPGWallet.itemById(RPGWallet.activeId("skin")) || {}).skinKey : null; }));</script>';
  await pg.goto(base + '/__prazdna');   // skutečný původ: v about:blank není localStorage a peněženka by se nenačetla
  await pg.setContent('<!doctype html><meta charset="utf-8"><body><div id="r"><span class="lk-av"></span></div>' + html + '</body>', { waitUntil: 'load' });
  return { ctx, pg, chyby };
}

/* jedna kombinace: vloží avatar do řádku #r a změří ho */
const mer = (pg, zdroj, ram, skin) => pg.evaluate(([zdroj, ram, skin, HRDINA]) => {
  const cv = RPGKosmetika.rowAvatar({ frame: ram, skin });
  if (!cv) return { zadny: true };
  const sl = document.querySelector('#r .lk-av'); sl.textContent = ''; sl.appendChild(cv);
  const m = new Function('return ' + HRDINA)()(['#r', zdroj, skin]);
  return m || { zadny: true };
}, [zdroj, ram, skin, HRDINA_MER.toString()]);

async function sadaZdroje(browser, base, zdroj, nazev) {
  const { ctx, pg, chyby } = await stranka(browser, base, zdroj);
  const rami = await pg.evaluate(() => RPGKosmetika.ids());
  ok(nazev + ': katalog rámů má 10 položek', rami.length === 10, String(rami.length));
  let nejhorsi = 1, nejhorsiKde = '';
  for (const ram of [null].concat(rami)) {
    for (const skin of SKINY) {
      const m = await mer(pg, zdroj, ram, skin);
      const kde = nazev + ' · ' + (ram || 'bez rámu') + ' · ' + (skin || 'výchozí');
      if (m.zadny) { ok(kde + ': avatar vznikl', false); continue; }
      if (m.pomer < nejhorsi) { nejhorsi = m.pomer; nejhorsiKde = kde; }
      ok(kde + ': pixely hrdiny shodné s referencí (' + Math.round(m.pomer * 1000) / 10 + ' %)', m.pomer >= (ram ? SHODA : 0.999), JSON.stringify(m));
      ok(kde + ': ' + (ram ? 'rám je nakreslený (okraj ' + m.ram + ' px)' : 'mimo vnitřek jen dlaždice'), ram ? m.ram >= 300 : m.ram === 0, JSON.stringify(m));
      ok(kde + ': plátno je celé neprůhledné', m.pruhledne === 0, JSON.stringify(m));
    }
  }
  if (!tiche) console.log('  • ' + nazev + ': nejnižší shoda hrdiny ' + Math.round(nejhorsi * 1000) / 10 + ' % (' + nejhorsiKde + ')');
  // měřidlo rozliší skiny: reference jiného skinu se neshoduje
  const jiny = await pg.evaluate(([HRDINA, zdroj]) => {
    const f = new Function('return ' + HRDINA)();
    const cv = RPGKosmetika.rowAvatar({ frame: null, skin: 'skin-red' });
    const sl = document.querySelector('#r .lk-av'); sl.textContent = ''; sl.appendChild(cv);
    return f(['#r', zdroj, 'skin-emerald']);
  }, [HRDINA_MER.toString(), zdroj]);
  ok(nazev + ': hrdina v „skin-red“ se s referencí „skin-emerald“ shoduje jen zčásti (' + (jiny ? Math.round(jiny.pomer * 100) : '?') + ' %)', jiny && jiny.pomer < 0.8, JSON.stringify(jiny));
  // neznámé hodnoty skinu a rámu: výchozí barvy, žádná výjimka
  const divne = await pg.evaluate(() => {
    const vys = [];
    for (const skin of ['skin-neexistuje', '__proto__', 'constructor', '', null, undefined, 5, {}, ['skin-red']]) {
      try { const cv = RPGKosmetika.rowAvatar({ frame: 'border-neexistuje', skin }); vys.push(cv ? 'ok' : 'null'); } catch (e) { vys.push('výjimka'); }
    }
    return vys;
  });
  ok(nazev + ': neznámý skin i rám (vč. __proto__, čísla, objektu) nehodí výjimku', divne.every(v => v === 'ok'), divne.join());
  ok(nazev + ': bez výjimek na stránce', chyby.length === 0, chyby.join(' | '));
  await ctx.close();
}

async function sadaVlastniSkin(browser, base, zdroj, nazev) {
  const penez = { credits: 0, cosmetics: { owned: ['skin-gold'], active: { skin: 'skin-gold' } }, settings: {} };
  const { ctx, pg, chyby } = await stranka(browser, base, zdroj, penez);
  const vlastni = await pg.evaluate(() => { const it = RPGWallet.itemById(RPGWallet.activeId('skin')); return it ? it.skinKey : null; });
  ok(nazev + ': předpoklad — přihlášený hráč má zapnutý „skin-gold“', vlastni === 'skin-gold', String(vlastni));
  for (const [skin, jm] of [[null, 'spolužák bez skinu'], ['skin-red', 'spolužák v „skin-red“'], ['skin-ghost', 'spolužák v „skin-ghost“']]) {
    const m = await mer(pg, zdroj, null, skin);
    ok(nazev + ': hráč se zlatým skinem, ' + jm + ' — hrdina má barvy spolužáka (' + Math.round((m.pomer || 0) * 100) + ' %)', !m.zadny && m.pomer >= 0.999, JSON.stringify(m));
  }
  const po = await pg.evaluate(() => { const it = RPGWallet.itemById(RPGWallet.activeId('skin')); return it ? it.skinKey : null; });
  ok(nazev + ': skin přihlášeného hráče po kreslení spolužáků zůstal', po === 'skin-gold', String(po));
  ok(nazev + ': bez výjimek na stránce', chyby.length === 0, chyby.join(' | '));
  await ctx.close();
}

async function sadaZaloha(browser, base) {
  // bez zdroje hrdiny: rowAvatar vrací null
  let r = await stranka(browser, base, 'nic');
  let v = await r.pg.evaluate(() => RPGKosmetika.rowAvatar({ frame: 'border-gold', skin: 'skin-red' }));
  ok('bez zdroje hrdiny rowAvatar vrací null (volající kreslí rámeček s iniciálou)', v === null, String(v));
  await r.ctx.close();
}

async function sadaStareJadro(browser) {
  // jádro bez drawHeroSkin = starý soubor v mezipaměti: hrdina by se kreslil ve skinu hráče, proto se nekreslí vůbec
  const jadro = fs.readFileSync(path.join(ROOT, 'projects', 'rpg-sprite-core.js'), 'utf8');
  const stare = jadro.replace('drawHeroOn, drawHeroSkin, drawHeroPx, setSkin', 'drawHeroOn, setSkin');
  ok('záloha: jádro bez drawHeroSkin se vyrobilo', stare !== jadro);
  const s = await serve([['rpg-sprite-core.js', () => stare]]);
  const base = 'http://127.0.0.1:' + s.address().port;
  const r = await stranka(browser, base, 'stare');
  const v = await r.pg.evaluate(() => ({ drawHeroSkin: typeof RPGSprites9.drawHeroSkin, avatar: RPGKosmetika.rowAvatar({ frame: 'border-gold', skin: 'skin-red' }) }));
  ok('záloha: jádro bez drawHeroSkin → rowAvatar vrací null a nekreslí hrdinu ve skinu hráče', v.drawHeroSkin === 'undefined' && v.avatar === null, JSON.stringify(v));
  await r.ctx.close(); s.close();
}

async function cena(browser, base) {
  const { ctx, pg } = await stranka(browser, base, 'sprite:9');
  const m = await pg.evaluate(() => {
    const ids = RPGKosmetika.ids(), sk = [null, 'skin-gold', 'skin-red', 'skin-emerald', 'skin-ghost', 'skin-stealth'];
    const t0 = performance.now();
    for (let i = 0; i < 30; i++) RPGKosmetika.rowAvatar({ frame: ids[i % ids.length], skin: sk[i % sk.length] });
    const studena = performance.now() - t0, t1 = performance.now();
    for (let i = 0; i < 30; i++) RPGKosmetika.rowAvatar({ frame: ids[i % ids.length], skin: sk[i % sk.length] });
    return { studena: Math.round(studena * 10) / 10, pamet: Math.round((performance.now() - t1) * 10) / 10 };
  });
  if (!tiche) console.log('  • cena 30 řádků: studená paměť ' + m.studena + ' ms, z paměti ' + m.pamet + ' ms');
  ok('30 různých avatarů (studená paměť) do 400 ms (' + m.studena + ' ms)', m.studena < 400, JSON.stringify(m));
  ok('30 avatarů z paměti do 100 ms (' + m.pamet + ' ms)', m.pamet < 100, JSON.stringify(m));
  await ctx.close();
}

async function sada(browser, base, rychle) {
  const hry = rychle ? [9] : [3, 4, 5, 6, 7, 8, 9];
  for (const g of hry) await sadaZdroje(browser, base, 'sprite:' + g, 'hra ' + g);
  await sadaZdroje(browser, base, 'portret', 'hub');
  await sadaVlastniSkin(browser, base, 'sprite:9', 'hra 9');
  await sadaVlastniSkin(browser, base, 'portret', 'hub');
  await sadaZaloha(browser, base);
  await sadaStareJadro(browser);
  if (!rychle) await cena(browser, base);
}

(async () => {
  console.log('\n── Pixelový hrdina v avataru řádku: geometrie všech kombinací ──\n');
  const browser = await chromium.launch({ executablePath: EXEC, headless: true, args: ['--no-sandbox'] });
  try {
    const srv = await serve();
    const base = 'http://127.0.0.1:' + srv.address().port;
    await sada(browser, base, false);
    srv.close();
    hl.slice(0, 40).forEach(h => console.log(h));
    if (hl.length > 40) console.log('  … a dalších ' + (hl.length - 40) + ' selhání');
    console.log(`  ${fail ? '❌' : '✅'} ${pass} kontrol prošlo, ${fail} selhalo`);

    console.log('\nSabotáže (zdroj se mění jen v odpovědi serveru):');
    tiche = true;
    const K = 'rpg-kosmetika.js', J = 'rpg-sprite-core.js', H = 'rpg-hero-portraits.js';
    const SAB = [
      ['poprsí z jiných řádků siluety', K, 'ctx.drawImage(t, 0, 0, HERO_COLS * q, h * q, od * q, od * q, HERO_COLS * q, h * q);', 'ctx.drawImage(t, 0, 4 * q, HERO_COLS * q, h * q, od * q, od * q, HERO_COLS * q, h * q);'],
      ['poprsí mimo střed o pixel', K, 'od * q, od * q, HERO_COLS * q, h * q);', '(od + 1) * q, od * q, HERO_COLS * q, h * q);'],
      ['bez tmavé dlaždice', K, "ctx.fillStyle = '#0a1224'; ctx.fillRect(0, 0, W * q, W * q);", ''],
      ['jiná velikost plátna', K, 'const ROW_SLOT = 32,', 'const ROW_SLOT = 28,'],
      ['rám se nekreslí', K, '    if (frame) {\n      const img = ctx.createImageData(W, W);', '    if (false) {\n      const img = ctx.createImageData(W, W);'],
      ['skin se nepřebírá', K, "const skin = typeof o.skin === 'string' ? o.skin : null;", 'const skin = null;'],
      ['celá silueta místo poprsí', K, 'const h = Math.min(ROW_BUST, v.rows),', 'const h = v.rows,'],
      ['kreslí se skin hráče', J, 'paintHero(c2, x, y, scale, frame, flipX, heroPalFor(skinKey))', 'paintHero(c2, x, y, scale, frame, flipX, heroPal())'],
      ['hub kreslí skin hráče místo spolužáka', H, 'drawAs: function (ctx, x, y, S, skinKey) { rows(ctx, x, y, S, palette(key, skinKey)); }',
        'drawAs: function (ctx, x, y, S, skinKey) { var sk = null; try { sk = skinGetter ? skinGetter() : null; } catch (e) {} rows(ctx, x, y, S, palette(key, sk)); }']
    ];
    for (const [jm, soubor, od, na] of SAB) {
      const zdroj = fs.readFileSync(path.join(ROOT, 'projects', soubor), 'utf8');
      if (!zdroj.includes(od)) { tiche = false; ok('sabotáž se neaplikovala (vzor chybí): ' + jm, false); hl.splice(0).forEach(x => console.log(x)); tiche = true; continue; }
      const s2 = await serve([[soubor, t => t.replace(od, na)]]);
      const f0 = fail, p0 = pass, h0 = hl.length;
      let vyjimka = false;
      /* rychlá sada: hra 9, hub, vlastní skin — každá sabotáž se projeví už v jedné hře */
      await sada(browser, `http://127.0.0.1:${s2.address().port}`, true).catch(() => { vyjimka = true; });
      const nezdary = fail - f0 + (vyjimka ? 1 : 0); pass = p0; fail = f0; hl.length = h0;
      tiche = false;
      console.log('  ' + (nezdary > 0 ? '✅ sabotáž chycena: ' : '❌ SABOTÁŽ PROŠLA: ') + jm + ' (' + nezdary + ' nezdarů)');
      if (nezdary === 0) fail++;
      tiche = true;
      s2.close();
    }
    tiche = false;
  } catch (e) { fail++; console.log('  ❌ běh bez výjimky — ' + (e.stack || e.message)); }
  finally { await browser.close(); }
  console.log('\n══════════════════════════════════════════');
  console.log(`  VÝSLEDEK: ${pass} ✅  /  ${fail} ❌`);
  console.log('══════════════════════════════════════════');
  process.exit(fail ? 1 : 0);
})();
