/* skin-hlavni-obrazovky.test.cjs — skin hrdiny z obchodu je vidět i na HLAVNÍCH OBRAZOVKÁCH RPG, ne jen v aréně:
   (1) hub: avatar v okně profilu (`#gp-av-cv`, hrdina na podiu 3× s pozadím a aurou) a v hlavičce (`#hd-avatar`, celé měřítko 2×),
   (2) úvodní obrazovka každé ze 7 her na širokém okně (`#s-intro .intro-hrdina`).
   PROČ. Skin se dřív kreslil jen uvnitř her po vstupu na mapu (`applyCosmetics()` → `setSkin`), kdežto hub dával do okna profilu pořád tutéž
   zlatou postavu a úvod hry kreslil hrdinu dřív, než hra skin poprvé nastavila (naměřeno: 0 pixelů v barvách skinu ve všech 7 hrách).
   Vojtův pokyn 10. 12. 2026: skin hrdiny musí být vidět i na hlavní obrazovce v okně. Měří se SKUTEČNĚ VYKRESLENÉ PIXELY plátna, ne to, že
   funkce proběhla: barvy skinu se čtou z ARÉNY příslušné hry (`HERO_SKINS` v `rpg-sprites-N.js` přes `tests/skiny-zdroj.cjs`), takže kopie
   v modulu portrétů, která se rozejde, shodí test; koupě → zapnutí → vypnutí jdou skutečnými tlačítky obchodu; skin, který hráč nevlastní,
   se nekreslí; podvržený klíč (`__proto__`, neznámý) nic nerozbije.
   Test se ověřuje sám: sabotáže přepisem odpovědi serveru (soubory se nemění), každá se musí uplatnit (`prepsano > 0`) a shodit aspoň jednu kontrolu.
   Spusť: node tests/skin-hlavni-obrazovky.test.cjs   (SKIN_LADENI=1 vypíše, které kontroly sabotáže chytily; SKIN_BEZ_SAB=1 přeskočí sabotáže) */
'use strict';
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { skinyZeSpritu, skinyZObchodu } = require('./skiny-zdroj.cjs');

const ROOT = path.join(__dirname, '..');
const HRY = [3, 4, 5, 6, 7, 8, 9];
const ARENY = {}; HRY.forEach(g => { ARENY[g] = skinyZeSpritu(g); });   // zdroj pravdy: aréna dané hry
const IDS = skinyZObchodu();
const NAZVY = { 'skin-gold': 'Zlatý rytíř', 'skin-red': 'Rudý bojovník', 'skin-emerald': 'Smaragdový lovec', 'skin-ghost': 'Duch neoneonu', 'skin-stealth': 'Stínový agent' };
const KLICE = ['2', '3', '4', 'A', 'a'];
const PLATNA = ['gp-av-cv', 'hd-avatar'];
/* Okno profilu je podium (3× na šířce od 600 px, test běží na 1100), hlavička kreslí tutéž mřížku v celém měřítku 2×: počty pixelů v každé barvě se
   proto liší přesně 9 : 4 (buňky × S²), otisky plátna se liší vždy (jiná velikost, pozadí, aura). Nejmenší počet pixelů jedné barvy skinu: hlavička
   2× má 32 (akcent a), okno 72. */
const S_OKNO = 3, S_HLAV = 2, MIN_BARVA = 25;
const UVOD = '#s-intro .intro-hrdina';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const barvy = (g, skin) => KLICE.map(k => ARENY[g][skin][k]);
const penezSkin = s => ({ credits: 0, cosmetics: { owned: [s], active: { skin: s } }, settings: {} });

let ok = 0, bad = 0, ticho = false;
const t = (c, m) => { if (c) ok++; else { bad++; if (!ticho) console.log('  ❌ ' + m); else if (process.env.SKIN_LADENI) console.log('     · (sabotáž) ' + m.slice(0, 150)); } };

/* prepis: { 'rpg-matematika.html': [hledej, nahrad] } — odpověď serveru se přepíše; `s.prepsano` počítá, kolikrát se přepis uplatnil */
function server(prepis) {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const fp = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])));
      if (!fp.startsWith(ROOT + path.sep) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end('nf'); }
      r.writeHead(200, { 'content-type': MIME[path.extname(fp)] || 'application/octet-stream' });
      let pr = null;                                                       // hledání porovnáním, ne čtením klíče podle jména ze síťové adresy
      if (prepis) for (const [k, v] of Object.entries(prepis)) if (k === path.basename(fp)) pr = v;
      if (pr) { const x = fs.readFileSync(fp, 'utf8'); if (x.includes(pr[0])) s.prepsano++; return r.end(x.replace(pr[0], () => pr[1])); }
      fs.createReadStream(fp).pipe(r);
    });
    s.prepsano = 0;
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

/* Otisk plátna a počet pixelů přesně v zadaných barvách (plátno je pixel art bez vyhlazování, takže barvy sedí na bajt).
   Funkce běží v prohlížeči (Playwright ji pošle jako zdroj), proto je samostatná a nic z Node nepoužívá. */
const CTI = ([sel, barvy]) => {
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const c = document.querySelector(sel); if (!c) return null;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let h = 2166136261; for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619) >>> 0; }
  const n = barvy.map(b => { const [R, G, B] = hex(b); let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === R && d[i + 1] === G && d[i + 2] === B && d[i + 3] === 255) k++; return k; });
  return { hash: h.toString(16), n };
};
const cti = (pg, sel, b) => pg.evaluate(CTI, [sel, b]);
const soucet = r => r.n.reduce((a, b) => a + b, 0);

/* cast: 'hub' | 'uvod' | 'oboji' — sabotáže pouští jen tu část, které se týkají */
async function beh(br, base, plny, cast) {
  const chyby = [];
  const otevri = async (url, penez, opt) => {
    const ctx = await br.newContext(Object.assign({ viewport: { width: 1100, height: 900 } }, opt || {}));
    await ctx.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    if (penez) await ctx.addInitScript(p => localStorage.setItem('RPG_HUB_WALLET', JSON.stringify(p)), penez);
    const pg = await ctx.newPage(); pg.setDefaultTimeout(8000);
    pg.on('pageerror', e => chyby.push(String(e.message).slice(0, 120)));
    await pg.goto(base + url);
    return { ctx, pg };
  };

  if (cast !== 'uvod') {
    // ═══ 1. HUB: okno profilu a hlavička ═══
    const hub = async penez => { const o = await otevri('/projects/rpg-matematika.html', penez); await o.pg.waitForTimeout(500); return o; };
    /* Plátna: { id: {hash, n:[2,3,4,A,a]} } — n jsou počty pixelů v barvách ZADANÉHO skinu (z arény). */
    const cti2 = async (pg, skin) => { const o = {}; for (const id of PLATNA) o[id] = await cti(pg, '#' + id, barvy(9, skin)); return o; };
    const hashe = o => PLATNA.map(id => (o[id] || {}).hash);

    // ── bez skinu: výchozí zlatá postava, v barvách ŽÁDNÉHO skinu ──
    let { ctx, pg } = await hub(null);
    const zakl = await cti2(pg, IDS[0]);
    const H0 = {}; PLATNA.forEach(id => { H0[id] = zakl[id] && zakl[id].hash; });   // výchozí otisk KAŽDÉHO plátna (jiná velikost i obsah)
    const stejna = o => !!o[PLATNA[0]] && !!o[PLATNA[1]] && o[PLATNA[0]].n.every((k, i) => k * S_HLAV * S_HLAV === o[PLATNA[1]].n[i] * S_OKNO * S_OKNO);   // tytéž buňky mřížky, jen jiné měřítko
    const vychozi = o => PLATNA.every(id => o[id] && o[id].hash === H0[id]);
    t(PLATNA.every(id => zakl[id] && zakl[id].hash), 'hub, bez skinu: obě plátna jsou vykreslená');
    for (const s of IDS) { const o = await cti2(pg, s); t(PLATNA.every(id => o[id] && o[id].n[2] === 0), `hub, bez skinu: výchozí postava nenese barvy skinu ${s}`); }
    await ctx.close();

    // ── každý zapnutý skin: arénové barvy na OBOU plátnech, jiné pixely než výchozí i než ostatní skiny ──
    const videne = new Map();
    for (const s of (plny ? IDS : ['skin-emerald', 'skin-red'])) {
      ({ ctx, pg } = await hub(penezSkin(s)));
      const o = await cti2(pg, s);
      for (const id of PLATNA) {
        const r = o[id];
        t(!!r, `hub, ${s}: plátno ${id} existuje`);
        if (!r) continue;
        t(r.n.every(k => k >= MIN_BARVA), `hub, ${s}: ${id} nese arénové barvy skinu (ramp 2, 3, 4, akcent A, a: ${r.n.join('/')} pixelů)`);
        t(r.hash !== H0[id], `hub, ${s}: ${id} se liší od výchozí postavy`);
        for (const [jiny, h] of videne) t(r.hash !== h[id], `hub, ${s}: ${id} se liší od skinu ${jiny}`);
      }
      t(stejna(o), `hub, ${s}: okno profilu (${S_OKNO}×) i hlavička (${S_HLAV}×) ukazují tutéž postavu (počty pixelů ${o[PLATNA[0]] && o[PLATNA[0]].n.join('/')} × ${o[PLATNA[1]] && o[PLATNA[1]].n.join('/')})`);
      videne.set(s, { [PLATNA[0]]: o[PLATNA[0]] && o[PLATNA[0]].hash, [PLATNA[1]]: o[PLATNA[1]] && o[PLATNA[1]].hash });
      await ctx.close();
    }

    // ── cizí skin: nevlastněný skin se nekreslí (peněženka ho zahodí), podvržené klíče nic nerozbijí ──
    if (plny) {
      for (const [popis, penez] of [
        ['nevlastněný skin-red', { credits: 0, cosmetics: { owned: [], active: { skin: 'skin-red' } }, settings: {} }],
        ['neznámý skin', { credits: 0, cosmetics: { owned: ['skin-nic'], active: { skin: 'skin-nic' } }, settings: {} }],
        ['__proto__', { credits: 0, cosmetics: { owned: ['__proto__'], active: { skin: '__proto__' } }, settings: {} }],
        ['constructor', { credits: 0, cosmetics: { owned: ['constructor'], active: { skin: 'constructor' } }, settings: {} }]
      ]) {
        ({ ctx, pg } = await hub(penez));
        const o = await cti2(pg, 'skin-red');
        t(vychozi(o), `hub, ${popis}: avatar zůstane výchozí`);
        await ctx.close();
      }
    }

    // ── skutečný obchod: aktivovat → přepnout → vypnout, avatar se mění ZA BĚHU (bez znovunačtení) ──
    ({ ctx, pg } = await hub({ credits: 0, cosmetics: { owned: ['skin-emerald', 'skin-red'], active: {} }, settings: {} }));
    /* tlačítko „Aktivovat“ / „AKTIVNÍ · vypnout“ na kartě daného skinu (jiná tlačítka na kartě — Koupit, ukázky — se nepočítají) */
    const kartaTlacitko = async nazev => { const b = pg.locator('.sc', { hasText: nazev }).locator('button', { hasText: /Aktivovat|vypnout/ }); await b.first().click(); await pg.waitForTimeout(150); };
    await pg.click('#gp-shop-btn'); await pg.waitForTimeout(200);
    await pg.locator('.shop-tab', { hasText: 'Skin hrdiny' }).click(); await pg.waitForTimeout(200);
    const pred = await cti2(pg, 'skin-emerald');
    t(vychozi(pred), 'hub, obchod: před zapnutím skinu je avatar výchozí');
    await kartaTlacitko(NAZVY['skin-emerald']);                                   // „✓ Aktivovat“
    const em = await cti2(pg, 'skin-emerald');
    t(PLATNA.every(id => em[id] && em[id].hash === videne.get('skin-emerald')[id]), 'hub, obchod: „Aktivovat“ Smaragdový lovec — avatar se okamžitě přebarví (okno i hlavička)');
    await kartaTlacitko(NAZVY['skin-red']);                                       // přepnutí na druhý skin
    const rd = await cti2(pg, 'skin-red');
    t(PLATNA.every(id => rd[id] && rd[id].hash === videne.get('skin-red')[id]), 'hub, obchod: přepnutí na Rudý bojovník — avatar se přebarví');
    await kartaTlacitko(NAZVY['skin-red']);                                       // „✓ AKTIVNÍ · vypnout“
    const vyp = await cti2(pg, 'skin-red');
    t(vychozi(vyp), 'hub, obchod: „vypnout“ — avatar je zase výchozí');
    await ctx.close();
  }

  if (cast !== 'hub') {
    // ═══ 2. ÚVODNÍ OBRAZOVKA HER: hrdina na širokém okně ═══
    /* První snímek (pod „omezit pohyb“ se „dýchání“ nepřekresluje, takže otisk nekolísá); `pohyb` ponechá animaci a čeká, až proběhnou dva tiky. */
    const uvod = async (g, penez, pohyb) => {
      const { ctx, pg } = await otevri(`/projects/rpg-mat-${g}.html`, penez, { viewport: { width: 1400, height: 900 }, reducedMotion: pohyb ? 'no-preference' : 'reduce' });
      try {
        await pg.waitForSelector(UVOD, { state: 'visible' });
        const snimky = [];
        for (let i = 0; i < (pohyb ? 2 : 1); i++) {
          if (pohyb) await pg.waitForTimeout(i ? 700 : 900);             // tik 650 ms: po 900 ms je 2. snímek, po dalších 700 ms 1. snímek
          const o = { hash: null, soucty: {} };
          for (const s of IDS) { const r = await cti(pg, UVOD, barvy(g, s)); if (!r) return null; o.hash = r.hash; o.soucty[s] = soucet(r); }
          snimky.push(o);
        }
        return snimky;
      } catch (e) { return null; } finally { await ctx.close(); }
    };
    for (const g of (plny ? HRY : [3, 9])) {
      const Ds = await uvod(g, null, false), D = Ds && Ds[0];
      t(!!D, `úvod g${g}: hrdina je na širokém okně vidět (${UVOD})`);
      if (!D) continue;
      const videne = new Map();
      for (const s of (plny ? (g === 9 ? IDS : ['skin-red', 'skin-emerald']) : ['skin-red'])) {
        const os = await uvod(g, penezSkin(s), false), o = os && os[0];
        t(!!o, `úvod g${g}, ${s}: hrdina je vidět`);
        if (!o) continue;
        const pridano = o.soucty[s] - D.soucty[s];
        t(pridano >= 3000, `úvod g${g}, ${s}: hrdina nese arénové barvy skinu (+${pridano} pixelů, potřeba ≥ 3 000)`);
        t(o.hash !== D.hash, `úvod g${g}, ${s}: hrdina se liší od výchozího`);
        for (const [j, h] of videne) t(o.hash !== h, `úvod g${g}, ${s}: hrdina se liší od skinu ${j}`);
        videne.set(s, o.hash);
      }
    }
    if (plny) {
      // nevlastněný skin se na úvodu nekreslí; „dýchání“ drží skin v obou snímcích
      const D = (await uvod(9, null, false))[0];
      const cizi = await uvod(9, { credits: 0, cosmetics: { owned: [], active: { skin: 'skin-red' } }, settings: {} }, false);
      t(!!cizi && cizi[0].hash === D.hash, 'úvod g9: nevlastněný skin se nekreslí (hrdina zůstane výchozí)');
      const dychani = await uvod(9, penezSkin('skin-red'), true);
      t(!!dychani && dychani.length === 2 && dychani.every(o => o.soucty['skin-red'] - D.soucty['skin-red'] >= 3000), 'úvod g9: i při „dýchání“ (oba snímky) má hrdina skin');
    }
  }

  t(chyby.length === 0, `žádná JS chyba na hlavních obrazovkách: ${chyby.slice(0, 3).join(' | ')}`);
}

(async () => {
  const srv = await server(), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  console.log('\n── Skin hrdiny na hlavních obrazovkách RPG (hub + úvod her) ──\n');
  await beh(br, base, true, 'oboji');
  srv.close();

  /* Sabotáže: odpověď serveru se přepíše (soubory se nemění); každá musí shodit aspoň jednu kontrolu své části. */
  const SAB = [
    ['okno profilu v hubu nedostane skin (zdroj hrdiny pro podium bez skinu)', 'hub', 'rpg-matematika.html', ["RPGHeroPortrait.source('avatar',hubSkin)", "RPGHeroPortrait.source('avatar')"]],
    ['modul portrétů skin nepoužije', 'hub', 'rpg-hero-portraits.js', ['if (skinKey && Object.prototype.hasOwnProperty.call(SKINS, skinKey)) {', 'if (false) {']],
    ['hlavička hubu zůstane bez skinu', 'hub', 'rpg-matematika.html', ["P.palette('avatar',skin),{shadow:false,scale:2}", "P.palette('avatar'),{shadow:false,scale:2}"]],
    ['okno profilu v hubu se nepřekreslí (podium se nezavolá)', 'hub', 'rpg-matematika.html', ["podium=RPGKosmetika.podium(cv,border,{S:avatarS()});", "podium=null;"]],
    ['profil v hubu se po změně obchodu nepřekreslí', 'hub', 'rpg-matematika.html', ['na svět)\n paintAvatars();', 'na svět)\n void 0;']],
    ['hub bere skin z jiné kategorie', 'hub', 'rpg-matematika.html', ["RPGWallet.activeId('skin')", "RPGWallet.activeId('badge')"]],
    ['barva skinu v modulu portrétů je o odstín jiná než v aréně', 'hub', 'rpg-hero-portraits.js', ["4: '#2aa877'", "4: '#2aa878'"]],
    ['úvod her skin nenastaví', 'uvod', 'rpg-shared.js', ['const kresli=f=>{skin();x.clearRect', 'const kresli=f=>{x.clearRect']],
    ['úvod her bere skin z jiné kategorie', 'uvod', 'rpg-shared.js', ["RPGWallet.activeId('skin')||null", "RPGWallet.activeId('badge')||null"]]
  ];
  for (const [popis, cast, soubor, prepis] of (process.env.SKIN_BEZ_SAB ? [] : SAB)) {
    const s = await server({ [soubor]: prepis }), b = 'http://127.0.0.1:' + s.address().port;
    const ok0 = ok, bad0 = bad; let vyjimka = '';
    if (process.env.SKIN_LADENI) console.log(`  — sabotáž „${popis}“:`);
    ticho = true;
    try { await beh(br, b, false, cast); } catch (e) { vyjimka = String(e.message).slice(0, 60); }
    ticho = false;
    const zachyceno = bad - bad0 + (vyjimka ? 1 : 0);
    ok = ok0; bad = bad0;                                              // kontroly sabotovaného běhu nepatří do výsledku testu
    t(s.prepsano > 0, `sabotáž „${popis}“ se aplikovala (přepis uplatněn ${s.prepsano}×)`);
    t(zachyceno > 0, `sabotáž „${popis}“ je chycena`);
    s.close();
  }
  await br.close();
  console.log(`\n  VÝSLEDEK: ${ok} ✅ / ${bad} ❌\n`);
  process.exit(bad ? 1 : 0);
})();
