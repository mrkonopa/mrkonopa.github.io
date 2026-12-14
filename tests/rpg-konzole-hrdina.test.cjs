/* ══════════════════════════════════════════════════════════════════════
   Pixelový hrdina u žáků v učitelské konzoli (`rpg-ucitel.html`: karty Infocentra a přehled žáků), autor Vojtěch Konopa.

   Žák, který má v obchodě rámeček nebo skin, má na kartě Infocentra (a v přehledu žáků vedle jména) svého pixelového hrdinu místo
   barevného čtverce s iniciálou. Vzhled čte modul `projects/rpg-konzole-hrdina.js` přes `RPGCloud.lookOf` (učitel smí číst všechny),
   hrdinu kreslí `RPGKosmetika.rowAvatar` (stejné plátno 32 × 32 jako v žebříčcích her). Napodobenina cloudu je `ic-konzole-mock.cjs`
   (`look_of` jako server: nejvýš 60 id, odpověď podle stavu v okamžiku dotazu, prodleva a chyba nastavitelné i za běhu).

   Co dokazujeme:
     1. karty: hrdinu má právě žák s rámečkem nebo skinem (ne ten s titulem a mazlíčkem, ne neznámá id), plátno 32 × 32 s `aria-hidden`,
        iniciála zůstane v kartě jen skrytá, pozadí za hrdinou průhledné, tečka „hraje“ nad ním, karta se nezvětší, jména beze změny
     2. pixely hrdiny jsou SHODNÉ s nezávislou kresbou téhož hrdiny z arény hry (`RPGSprites8` + `setSkin`), měřidlo skiny a světy rozliší
     3. silueta sleduje vybranou hru (přepnutí 8. → 7. ročník překreslí hrdinu, zpět taky); přehled žáků má zlatého avatara jako hub
     4. dotazy: jedno `look_of` na minutu, karty se při tiknutí nepřekreslují, změna vzhledu se projeví po vypršení paměti, třída nad 60 žáků
        jde po dávkách (60 + 10), pomalá odpověď karty nezdrží, starší odpověď nepřepíše novější, chybějící fáze 28 vzhled nepokazí
     5. přehled žáků: hrdina před jménem jen když ho má aspoň jeden viditelný žák (ostatní dostanou prázdné místo, jména začínají pod sebou),
        po překreslení zůstane, bez hrdinů se tabulka nemění, skrytá záložka se nedotazuje
     6. rozměry: normální okno 32 px, projektor 1920 px dvojnásobek (64 px), projektor 1366 px a telefon 390 px 32 px, bez přetečení, ostré pixely
     7. bez modulu, bez kosmetiky nebo bez portrétů vypadá konzole jako dřív; peněženka se v konzoli nenačítá (jinak by `rpg-cloud.js`
        začal synchronizovat peněženku učitele)
   8. panel Týmy (živý souboj na tabuli): hrdina před jménem hráče s rámečkem nebo skinem, ostatní řádky dostanou prázdné místo (jména
        začínají pod sebou), bez hrdinů se panel nemění, vzhled hráče mimo třídu si panel dotáhne sám, další tiknutí se neptají, silueta
        sleduje vybranou hru, rozměry (projektor 64 px, jinak 32 px), jméno s HTML se nevykoná
   Sabotáže (26), každá se ověřuje, že se opravdu aplikovala.
   Spusť: node tests/rpg-konzole-hrdina.test.cjs   (HRDINA_SNIMEK=složka uloží snímky z nesabotovaného běhu, HRDINA_BEZ_SABOTAZI=1 přeskočí sabotáže)
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { HRDINA_MER, SHODA } = require('./hrdina-radek-mer.cjs');
const { mock, server, baseOf } = require('./ic-konzole-mock.cjs');
const ROOT = path.join(__dirname, '..');
const LAUNCH = { executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' };
const SNIM = { dir: process.env.HRDINA_SNIMEK || null };
/* Hrdina v konzoli je portrét světa (jako v hubu), ne sprite z arény: arénu doplňuje neonové světlo na obrysu (36 z ~220 pixelů poprsí).
   Naměřeno (7 světů × 5 skinů, tmp měřidlo): stejný hrdina se s arénou shoduje z 81,3–83,8 %, jiný skin nejvýš z 32 %, jiný svět nejvýš z 37 %. */
const ARENA_MIN = 0.78;
const PODLAHA = 174;                                            // naměřeno

let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else { fail++; console.log('  ❌ ' + m + (d ? ' — ' + d : '')); } };

/* ── data ── */
const sy = (() => { const d = new Date(); return d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1; })();
const ted = () => new Date().toISOString(), davno = () => new Date(Date.now() - 3600e3).toISOString();
const uid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
/* [celé jméno, jméno hrdiny, vzhled z obchodu, offline] — 1, 2, 3, 6 mají rámeček nebo skin, ostatní ne */
const ZAKY = [
  ['Anna Nováková', 'Neo', { border: 'border-gold', skin: 'skin-red', badge: 'badge-purple', title: 'title-lovec' }, false],
  ['Adam Hrubý', 'Trinity', { border: 'border-cyan' }, false],
  ['Barbora Lesná', 'Morpheus', { skin: 'skin-ghost' }, true],
  ['Čeněk Dvořák', 'Cypher', { title: 'title-lovec', pet: 'pet-sova' }, false],
  ['Dana Pokorná', 'Switch', {}, true],
  [null, '<img src=x onerror=window.__xss=1>', { border: 'border-dragon', skin: 'skin-stealth' }, false],
  ['Filip Zeman', 'Apoc', { border: 'border-neexistuje', skin: 'skin-neexistuje' }, false],
  ['Gita Marková', 'Tank', { badge: 'badge-purple' }, true],
];
const HRDINOVE = [1, 2, 3, 6], S_RAMEM = [1, 2, 6], SKIN = { 1: 'skin-red', 2: null, 3: 'skin-ghost', 6: 'skin-stealth' };
const JMENA = ['Anna N.', 'Adam H.', 'Barbora L.', 'Čeněk D.', 'Dana P.', null, 'Filip Z.', 'Gita M.'];   // 6 = jméno hrdiny s HTML, jen začíná „<img “

function scenar(opt) {
  opt = opt || {};
  const zaci = Array.from({ length: opt.zaku || ZAKY.length }, (_, i) => ZAKY[i] || ['Žák ' + (i + 1), 'H' + (i + 1), { border: 'border-gold' }, false]);
  const S = {
    roles: [{ email: 'ucitel@husovaliberec.cz', role: 'teacher' }],
    session: { user: { id: 'u-uc', email: 'ucitel@husovaliberec.cz', user_metadata: { full_name: 'Učitel' } } },
    classes: [{ id: 'c1', name: 'Osmá B', section: 'B', cohort_start_year: sy - 2, archived: false }],
    members: zaci.map((_, i) => ({ class_id: 'c1', user_id: uid(i + 1) })),
    saves: [], vzhled: {}, lookSelze: !!opt.selze, lookZpozdeni: opt.zpozdeni || 0,
  };
  zaci.forEach(([full, hero, look, off], i) => {
    ['RPG_MAT_8', 'RPG_MAT_7'].forEach(g => S.saves.push({ user_id: uid(i + 1), game: g, name: hero, email: 'z' + (i + 1) + '@husovaliberec.cz', full_name: full, updated_at: off ? davno() : ted(), data: { name: hero, xp: 100 + i, level: 3 + i, done: {}, ach: {} } }));
    if (!opt.bezVzhledu && Object.keys(look).length) S.vzhled[uid(i + 1)] = look;
  });
  return S;
}

/* ── nářadí ── */
async function otevri(br, base, S, v) {
  v = v || {};
  const ctx = await br.newContext({ viewport: v.vp || { width: 1440, height: 900 } });
  await ctx.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  /* `Date.now` jde posunout (`__dt`), aby se dalo přeskočit 60 s paměť `RPGCloud.lookOf` a 5 min pauza po chybě bez čekání */
  await ctx.addInitScript(() => { window.__dt = 0; const o = Date.now.bind(Date); Date.now = () => o() + window.__dt; });
  await ctx.addInitScript(mock(S));
  const p = await ctx.newPage(), chyby = [];
  p.on('pageerror', e => chyby.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) chyby.push('console: ' + m.text()); });
  await p.goto(base + '/projects/rpg-ucitel.html');
  await p.waitForFunction(() => !document.getElementById('console').classList.contains('hidden'), null, { timeout: 15000 });
  if (v.tab === 'infocentrum') {
    await p.click('.tab[data-tab="infocentrum"]');
    await p.waitForFunction(n => document.querySelectorAll('#ic-cards .ic-card').length === n, v.karet, { timeout: 10000 });
    await p.evaluate(() => infoStop());                         // obnovu řídí test, ne časovač
  } else if (v.radku) {
    await p.waitForFunction(n => document.querySelectorAll('tr.user-hdr').length === n, v.radku, { timeout: 10000 });
  }
  return { ctx, p, chyby };
}
const tik = async p => { await p.waitForFunction(() => !IC.bezi, null, { timeout: 8000 }); await p.evaluate(() => icTik(false)); await p.waitForFunction(() => !IC.bezi, null, { timeout: 8000 }); };
const cekej = (p, n, sel, ms) => p.waitForFunction(([s, k]) => document.querySelectorAll(s).length === k, [sel || '#ic-cards .ic-av.hrdina', n], { timeout: ms || 8000 }).then(() => true, () => false);
const volani = p => p.evaluate(() => (window.__db.lookVolani || []).map(a => a.length));
const sprity = async (p, base, ...g) => {
  if (!(await p.evaluate(() => !!window.RPGSpriteCore))) await p.addScriptTag({ url: base + '/projects/rpg-sprite-core.js' });
  for (const x of g) if (!(await p.evaluate(n => !!window['RPGSprites' + n], x))) await p.addScriptTag({ url: base + '/projects/rpg-sprites-' + x + '.js' });
};
/* přepnutí hry v Infocentru (jako učitel): karty se smažou a načtou znovu, časovač si test zase zastaví */
const prepniHru = async (p, hra) => {
  await p.selectOption('#ic-game', hra);
  await p.waitForFunction(h => IC.game === h && document.querySelectorAll('#ic-cards .ic-card').length === 8, hra, { timeout: 8000 });
  await p.evaluate(() => infoStop());
};
const mer = (p, sel, zdroj, skin, av) => p.evaluate(HRDINA_MER, [sel, zdroj, skin, av]);
const kartaSel = n => '#ic-cards [data-k="' + uid(n) + '"]', radekSel = n => 'tr.user-hdr[data-uid="' + uid(n) + '"]';
const cisla = a => a.map(x => Number(String(x).slice(-12))).sort((x, y) => x - y);

/* vše o kartách najednou: čte se ve stránce, jedna cesta pro všechny sekce */
const KARTY = p => p.evaluate(() => [...document.querySelectorAll('#ic-cards .ic-card')].map(c => {
  c.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const av = c.querySelector('.ic-av'), cv = av.querySelectorAll('canvas'), sp = av.querySelector('span'), dot = av.querySelector('i');
  const kb = c.getBoundingClientRect(), cb = cv[0] ? cv[0].getBoundingClientRect() : null, d = dot.getBoundingClientRect();
  const nahore = document.elementFromPoint(d.left + d.width / 2, d.top + d.height / 2);
  return {
    uid: c.dataset.k, hrdina: av.classList.contains('hrdina'), platen: cv.length, sirka: cv[0] ? cv[0].width : 0, vyska: cv[0] ? cv[0].height : 0,
    aria: cv[0] ? cv[0].getAttribute('aria-hidden') : null, ini: sp.textContent, iniSkryta: sp.hidden, bg: getComputedStyle(av).backgroundColor,
    pix: cv[0] ? getComputedStyle(cv[0]).imageRendering : '', cssSirka: cb ? Math.round(cb.width) : 0, cssVyska: cb ? Math.round(cb.height) : 0,
    vKarte: !cb || (cb.left >= kb.left - 0.5 && cb.right <= kb.right + 0.5 && cb.top >= kb.top - 0.5 && cb.bottom <= kb.bottom + 0.5),
    tecka: nahore === dot, nm: c.querySelector('.ic-nm').textContent, kw: Math.round(kb.width), kh: Math.round(kb.height), off: c.classList.contains('off'),
  };
}));

/* řádky panelu Týmy najednou (čte se ve stránce): hrdina, prázdné místo, rozměry, poloha vůči jménu a řádku */
const TRADKY = p => p.evaluate(() => [...document.querySelectorAll('#ic-tymy .ic-tr')].map(r => {
  const th = [...r.children].find(c => c.classList.contains('ic-th')) || null, tj = r.querySelector('.ic-tj'), cv = th ? th.querySelector('canvas') : null;
  const rb = r.getBoundingClientRect(), jb = tj.getBoundingClientRect(), tb = th ? th.getBoundingClientRect() : null, cb = cv ? cv.getBoundingClientRect() : null;
  return {
    uid: r.dataset.uid || '', jm: tj.textContent, th: !!th, trida: r.classList.contains('s-hrdina'), platen: th ? th.querySelectorAll('canvas').length : 0,
    sirka: cv ? cv.width : 0, aria: cv ? cv.getAttribute('aria-hidden') : (th ? th.getAttribute('aria-hidden') : null), pix: cv ? getComputedStyle(cv).imageRendering : '',
    cssSirka: cb ? Math.round(cb.width) : 0, cssVyska: cb ? Math.round(cb.height) : 0, nasobek: cb && cv ? cb.width / cv.width : 0,
    vRadku: !cb || (cb.left >= rb.left - 0.5 && cb.right <= rb.right + 0.5 && cb.top >= rb.top - 0.5 && cb.bottom <= rb.bottom + 0.5),
    neprekryva: !tb || tb.right <= jb.left + 0.5, jmenoX: Math.round(jb.left - rb.left), vyska: Math.round(rb.height), prava: Math.round(rb.right),
  };
}));

/* ── sekce ── */
const NASTAV = {
  karty: { S: () => scenar(), tab: 'infocentrum', karet: 8 },
  pixely: { S: () => scenar(), tab: 'infocentrum', karet: 8 },
  svet: { S: () => scenar(), tab: 'infocentrum', karet: 8 },
  jednou: { S: () => scenar(), tab: 'infocentrum', karet: 8 },
  davky: { S: () => scenar({ zaku: 70 }), tab: 'infocentrum', karet: 70 },
  chyba: { S: () => scenar({ selze: true }), tab: 'infocentrum', karet: 8 },
  pomalu: { S: () => scenar({ zpozdeni: 2500 }), tab: 'infocentrum', karet: 8 },
  pozde: { S: () => scenar({ bezVzhledu: true }), tab: 'infocentrum', karet: 8 },
  rozmery: { S: () => scenar(), tab: 'infocentrum', karet: 8 },
  tymy: { S: () => scenar(), tab: 'infocentrum', karet: 8 },
  tabulka: { S: () => scenar(), radku: 8 },
  tabulkaBez: { S: () => scenar({ bezVzhledu: true }), radku: 8 },
  skryta: { S: () => scenar(), radku: 8 },
  izolace: { S: () => scenar(), tab: 'infocentrum', karet: 8 },
  modul: { S: () => scenar(), tab: 'infocentrum', karet: 8 },
  bezModulu: { vlastni: true },
};

const ODDILY = {
  /* 1 — karty Infocentra */
  async karty(p, f) {
    f(await cekej(p, 4), 'karty: hrdinu dostanou čtyři žáci s rámečkem nebo skinem', String(await p.evaluate(() => document.querySelectorAll('#ic-cards .ic-av.hrdina').length)));
    const k = await KARTY(p), pod = Object.fromEntries(k.map(x => [x.uid, x]));
    const maHrdinu = k.filter(x => x.hrdina).map(x => x.uid);
    f(JSON.stringify(cisla(maHrdinu)) === JSON.stringify(HRDINOVE), 'karty: hrdinu má právě žák s rámečkem nebo skinem (1, 2, 3, 6), ne ten s titulem a mazlíčkem (4), bez vzhledu (5), s neznámými id (7), jen s odznakem (8)', cisla(maHrdinu).join());
    const hr = HRDINOVE.map(n => pod[uid(n)] || {}), bez = [4, 5, 7, 8].map(n => pod[uid(n)] || {});
    f(hr.every(x => x.platen === 1 && x.sirka === 32 && x.vyska === 32), 'karty: hrdina je jedno plátno 32 × 32', JSON.stringify(hr.map(x => [x.platen, x.sirka, x.vyska])));
    f(hr.every(x => x.aria === 'true'), 'karty: plátno hrdiny je pro čtečku skryté (aria-hidden)', JSON.stringify(hr.map(x => x.aria)));
    f(hr.every(x => x.iniSkryta === true && x.ini.length >= 1), 'karty: iniciála zůstane v kartě jen skrytá (čtečka i testy ji dál najdou)', JSON.stringify(hr.map(x => [x.iniSkryta, x.ini])));
    f(hr.every(x => x.bg === 'rgba(0, 0, 0, 0)'), 'karty: za hrdinou není barevný čtverec (pozadí průhledné)', JSON.stringify(hr.map(x => x.bg)));
    f(bez.every(x => x.platen === 0 && !x.hrdina && x.iniSkryta === false && x.bg !== 'rgba(0, 0, 0, 0)' && x.ini.length >= 1), 'karty: žák bez rámečku a skinu má dál barevný čtverec s iniciálou, bez plátna', JSON.stringify(bez.map(x => [x.platen, x.iniSkryta, x.bg])));
    f(hr.every(x => x.pix === 'pixelated'), 'karty: plátno hrdiny má ostré pixely (image-rendering: pixelated)', JSON.stringify(hr.map(x => x.pix)));
    f(hr.every(x => x.cssSirka === 32 && x.cssVyska === 32 && x.vKarte), 'karty: hrdina je v normálním okně 32 × 32 px a celý uvnitř karty', JSON.stringify(hr.map(x => [x.cssSirka, x.cssVyska, x.vKarte])));
    f(k.every(x => x.tecka), 'karty: tečka „hraje / nehraje“ je vidět nad hrdinou i nad čtvercem', JSON.stringify(k.filter(x => !x.tecka).map(x => cisla([x.uid])[0])));
    const rozdil = Math.max(...k.map(x => Math.abs(x.kw - k[0].kw)), ...k.map(x => Math.abs(x.kh - k[0].kh)));
    f(rozdil <= 1, 'karty: hrdina kartu nezvětší (všechny karty stejně velké)', JSON.stringify(k.map(x => [x.kw, x.kh])));
    const jm = k.slice().sort((a, b) => cisla([a.uid])[0] - cisla([b.uid])[0]).map(x => x.nm);
    f(jm.every((x, i) => JMENA[i] === null ? x.startsWith('<img ') : x === JMENA[i]), 'karty: jména na kartách jsou beze změny (jméno s HTML je vidět jako text)', JSON.stringify(jm));
    f(await p.evaluate(() => document.querySelectorAll('#ic-cards img').length === 0 && window.__xss === undefined), 'karty: jméno s HTML se nevykoná ani nevykreslí');
    f(k.filter(x => x.off).length === 3 && pod[uid(3)].off && pod[uid(3)].hrdina, 'karty: hrdina je i u žáka, který právě nehraje (karta zešedlá)', JSON.stringify(k.filter(x => x.off).map(x => cisla([x.uid])[0])));
  },
  /* 2 — pixely: přesně portrét světa, a stejný hrdina jako v aréně (kromě neonového světla na obrysu) */
  async pixely(p, f, env) {
    await cekej(p, 4);
    await sprity(p, env.base, 7, 8);
    for (const n of HRDINOVE) {
      const popis = SKIN[n] ? ' ve skinu ' + SKIN[n] : ' ve výchozích barvách';
      const m = await mer(p, kartaSel(n), 'portret:g8', SKIN[n], '.ic-av');
      f(m && m.celkem > 100 && m.pomer >= SHODA, `pixely: hrdina žáka ${n} se shoduje s portrétem světa g8${popis}`, JSON.stringify(m));
      f(m && m.pruhledne === 0, `pixely: plátno žáka ${n} je celé neprůhledné (tmavá dlaždice)`, JSON.stringify(m));
      f(m && (S_RAMEM.includes(n) ? m.ram >= 300 : m.ram === 0), `pixely: žák ${n} ${S_RAMEM.includes(n) ? 'má kolem hrdiny rámeček' : 'nemá kolem hrdiny nic než dlaždici'}`, JSON.stringify(m));
      const a = await mer(p, kartaSel(n), 'sprite:8', SKIN[n], '.ic-av');
      f(a && a.pomer >= ARENA_MIN, `pixely: je to tentýž hrdina jako v aréně 8. ročníku${popis} (liší se jen neonové světlo na obrysu)`, JSON.stringify(a));
    }
    /* měřidlo rozliší skin a svět (naměřeno: jiný skin do 32 %, jiný svět do 37 % proti 81–84 % u téhož hrdiny) */
    const ji = await mer(p, kartaSel(1), 'portret:g8', 'skin-ghost', '.ic-av'), vychozi = await mer(p, kartaSel(2), 'portret:g8', 'skin-gold', '.ic-av');
    f(ji && ji.pomer < 0.6, 'pixely: měřidlo skiny rozliší — hrdina v červeném skinu se s duchem shoduje jen zčásti', JSON.stringify(ji));
    f(vychozi && vychozi.pomer < 0.6, 'pixely: hrdina bez skinu se se zlatým skinem shoduje jen zčásti', JSON.stringify(vychozi));
    const jiny = await mer(p, kartaSel(1), 'portret:g7', 'skin-red', '.ic-av'), jinyArena = await mer(p, kartaSel(1), 'sprite:7', 'skin-red', '.ic-av');
    f(jiny && jiny.pomer < 0.6 && jinyArena && jinyArena.pomer < ARENA_MIN, 'pixely: měřidlo světy rozliší — hrdina 8. ročníku se s hrdinou 7. ročníku neshoduje (portrét ani aréna)', JSON.stringify([jiny, jinyArena]));
  },
  /* 3 — silueta sleduje vybranou hru */
  async svet(p, f, env) {
    await cekej(p, 4);
    const sig = () => p.evaluate(() => [...document.querySelectorAll('#ic-cards .ic-av.hrdina')].map(a => a.dataset.hrdina.split('|')[0]).sort().join());
    f(await sig() === 'g8,g8,g8,g8', 'svět: třída 8. ročníku má hrdiny v siluetě světa g8', await sig());
    await prepniHru(p, 'RPG_MAT_7');
    f(await cekej(p, 4), 'svět: po přepnutí na 7. ročník mají hrdinu opět čtyři žáci (z paměti, bez čekání na nový dotaz)');
    f(await sig() === 'g7,g7,g7,g7', 'svět: po přepnutí na hru 7. ročníku jsou hrdinové v siluetě světa g7', await sig());
    await sprity(p, env.base, 7, 8);
    const a7 = await mer(p, kartaSel(1), 'portret:g7', 'skin-red', '.ic-av'), a8 = await mer(p, kartaSel(1), 'portret:g8', 'skin-red', '.ic-av');
    f(a7 && a7.pomer >= SHODA, 'svět: hrdina po přepnutí se shoduje s portrétem světa g7 (pixely)', JSON.stringify(a7));
    f(a8 && a8.pomer < 0.6, 'svět: …a ne s portrétem světa g8', JSON.stringify(a8));
    const ar = await mer(p, kartaSel(1), 'sprite:7', 'skin-red', '.ic-av');
    f(ar && ar.pomer >= ARENA_MIN, 'svět: je to tentýž hrdina jako v aréně 7. ročníku', JSON.stringify(ar));
    const vsichni = await Promise.all(HRDINOVE.map(n => mer(p, kartaSel(n), 'portret:g7', SKIN[n], '.ic-av')));
    f(vsichni.every(m => m && m.pomer >= SHODA), 'svět: všichni čtyři hrdinové jsou po přepnutí v siluetě 7. ročníku', JSON.stringify(vsichni.map(m => m && m.pomer)));
    f(JSON.stringify(await volani(p)) === '[8]', 'svět: přepnutí hry nevolá look_of znovu (vzhled je z paměti)', JSON.stringify(await volani(p)));
  },
  async svetZpet(p, f) {
    await cekej(p, 4);
    const sig = () => p.evaluate(() => [...document.querySelectorAll('#ic-cards .ic-av.hrdina')].map(a => a.dataset.hrdina.split('|')[0]).sort().join());
    await prepniHru(p, 'RPG_MAT_7'); await cekej(p, 4);
    await prepniHru(p, 'RPG_MAT_8'); await cekej(p, 4);
    f(await sig() === 'g8,g8,g8,g8', 'svět: po návratu na 8. ročník se hrdinové vrátí do siluety světa g8', await sig());
  },
  /* 4 — dotazy */
  async jednou(p, f) {
    await cekej(p, 4);
    f(JSON.stringify(await volani(p)) === '[8]', 'dotazy: při otevření záložky jedno look_of se všemi osmi žáky', JSON.stringify(await volani(p)));
    await p.evaluate(() => { document.querySelectorAll('#ic-cards .ic-av canvas').forEach(c => { c.__znacka = 1; }); });
    for (let i = 0; i < 3; i++) await tik(p);
    f(JSON.stringify(await volani(p)) === '[8]', 'dotazy: další tři tiknutí do minuty se na server neptají znovu', JSON.stringify(await volani(p)));
    f(await p.evaluate(() => [...document.querySelectorAll('#ic-cards .ic-av canvas')].length === 4 && [...document.querySelectorAll('#ic-cards .ic-av canvas')].every(c => c.__znacka === 1)), 'dotazy: karty se při tiknutí nepřekreslují (tentýž prvek plátna)');
    /* Adam si koupí zlatý skin, Anně zmizí vše, Čeněk si koupí rámeček: do minuty (po vypršení paměti) se to na kartách projeví */
    await p.evaluate(([a, b, c]) => { __db.vzhled[a] = { border: 'border-cyan', skin: 'skin-gold' }; delete __db.vzhled[b]; __db.vzhled[c] = { border: 'border-holo' }; window.__dt += 61000; }, [uid(2), uid(1), uid(4)]);
    await tik(p);
    await p.waitForFunction(([a, c]) => document.querySelector('#ic-cards [data-k="' + c + '"] .ic-av.hrdina') && !document.querySelector('#ic-cards [data-k="' + a + '"] .ic-av.hrdina'), [uid(1), uid(4)], { timeout: 6000 }).catch(() => {});
    const v = await p.evaluate(([a, b, c]) => { const q = u => document.querySelector('#ic-cards [data-k="' + u + '"] .ic-av'); return { adam: q(a).dataset.hrdina, annaHrdina: q(b).classList.contains('hrdina'), annaIni: q(b).querySelector('span').hidden, cenek: q(c).classList.contains('hrdina'), n: document.querySelectorAll('#ic-cards .ic-av.hrdina').length }; }, [uid(2), uid(1), uid(4)]);
    f(/skin-gold/.test(v.adam || ''), 'dotazy: žák, který si koupil skin, má po minutě skin i na kartě', JSON.stringify(v));
    f(!v.annaHrdina && v.annaIni === false, 'dotazy: žákovi, který o vzhled přišel, se vrátí iniciála a barevný čtverec', JSON.stringify(v));
    f(v.cenek && v.n === 4, 'dotazy: žák, který si koupil rámeček, hrdinu dostal (celkem čtyři)', JSON.stringify(v));
    f((await volani(p)).length === 2, 'dotazy: po minutě se server zeptal podruhé', JSON.stringify(await volani(p)));
    const m = await mer(p, kartaSel(2), 'portret:g8', 'skin-gold', '.ic-av');
    f(m && m.pomer >= SHODA && m.ram >= 300, 'dotazy: překreslený hrdina má nový skin i rámeček (pixely)', JSON.stringify(m));
  },
  async davky(p, f) {
    f(await cekej(p, 66, '#ic-cards .ic-av.hrdina', 12000), 'dávky: 66 ze 70 žáků (všichni kromě čtyř bez rámečku a skinu) dostane hrdinu', String(await p.evaluate(() => document.querySelectorAll('#ic-cards .ic-av.hrdina').length)));
    f(JSON.stringify(await volani(p)) === '[60,10]', 'dávky: look_of bere nejvýš 60 id — třída o 70 žácích jde ve dvou dotazech (60 + 10)', JSON.stringify(await volani(p)));
  },
  async chyba(p, f) {
    await p.waitForFunction(() => (window.__db.lookVolani || []).length >= 1, null, { timeout: 6000 });
    await p.waitForTimeout(400);
    const k = await KARTY(p);
    f(k.length === 8 && k.every(x => !x.hrdina && x.platen === 0 && x.iniSkryta === false), 'chyba: bez funkce look_of (fáze 28 není v databázi) mají všechny karty dál iniciálu', JSON.stringify(k.map(x => [x.hrdina, x.platen])));
    for (let i = 0; i < 3; i++) await tik(p);
    f(JSON.stringify(await volani(p)) === '[8]', 'chyba: po chybě se pět minut nezkouší znovu (jediné volání)', JSON.stringify(await volani(p)));
    await p.evaluate(() => { __db.lookSelze = false; window.__dt += 301000; });
    await tik(p);
    f(await cekej(p, 4), 'chyba: po pěti minutách a po nasazení fáze 28 se hrdinové objeví, bez obnovení stránky', String(await p.evaluate(() => document.querySelectorAll('#ic-cards .ic-av.hrdina').length)));
  },
  async pomalu(p, f) {
    const k0 = await KARTY(p);
    f(k0.length === 8 && k0.every(x => !x.hrdina) && k0.every(x => x.iniSkryta === false), 'pomalá odpověď: karty jsou vidět hned s iniciálou, nečekají na look_of', JSON.stringify(k0.map(x => x.hrdina)));
    f(await cekej(p, 4, '#ic-cards .ic-av.hrdina', 9000), 'pomalá odpověď: hrdinové přijdou, až odpověď dorazí (2,5 s)');
  },
  async pozde(p, f) {
    f(await p.evaluate(() => document.querySelectorAll('#ic-cards .ic-av.hrdina').length) === 0, 'starší odpověď: na začátku nemá nikdo vzhled');
    /* dotaz č. 1 (stav A: Anna má rámeček) odpoví za 1,5 s, dotaz č. 2 (stav B: nikdo nic nemá) za 0,1 s — starší odpověď dorazí POSLEDNÍ a nesmí přepsat novější */
    await p.evaluate(a => { __db.vzhled = { [a]: { border: 'border-gold' } }; __db.lookZpozdeni = 1500; window.__dt += 61000; }, uid(1));
    await tik(p);
    await p.waitForTimeout(300);
    await p.evaluate(() => { __db.vzhled = {}; __db.lookZpozdeni = 100; window.__dt += 61000; });
    await tik(p);
    await p.waitForFunction(() => (window.__db.lookVolani || []).length >= 3, null, { timeout: 4000 }).catch(() => {});
    await p.waitForTimeout(2200);
    const v = await p.evaluate(() => ({ hrdinu: document.querySelectorAll('#ic-cards .ic-av.hrdina').length, volani: (window.__db.lookVolani || []).length }));
    f(v.volani === 3, 'starší odpověď: proběhly tři dotazy (úvodní a dva překrývající se)', JSON.stringify(v));
    f(v.hrdinu === 0, 'starší odpověď: pomalá odpověď na starší dotaz nepřepíše novější (Anna rámeček nemá)', JSON.stringify(v));
  },
  /* 5 — přehled žáků */
  async tabulka(p, f, env) {
    f(await cekej(p, 4, 'tr.user-hdr .kh-av canvas'), 'přehled: čtyři žáci s rámečkem nebo skinem mají hrdinu vedle jména', String(await p.evaluate(() => document.querySelectorAll('tr.user-hdr .kh-av canvas').length)));
    const t = await p.evaluate(() => [...document.querySelectorAll('tr.user-hdr')].map(r => {
      const td = r.querySelector('td.c-name'), w = [...td.children].filter(c => c.classList.contains('kh-row')), kt = r.querySelector('.kh-txt'), cv = r.querySelectorAll('.kh-av canvas');
      return { uid: r.dataset.uid, radku: w.length, av: r.querySelectorAll('.kh-av').length, txt: !!kt, platen: cv.length, sirka: cv[0] ? cv[0].width : 0, vyska: cv[0] ? cv[0].height : 0, aria: cv[0] ? cv[0].getAttribute('aria-hidden') : null,
        nm: r.querySelector('.kh-txt .nm') ? r.querySelector('.kh-txt .nm').textContent : null, em: r.querySelector('.kh-txt .em') ? r.querySelector('.kh-txt .em').textContent : null,
        x: kt ? Math.round(kt.getBoundingClientRect().left * 10) / 10 : null, avSirka: r.querySelector('.kh-av') ? Math.round(r.querySelector('.kh-av').getBoundingClientRect().width) : 0, css: cv[0] ? Math.round(cv[0].getBoundingClientRect().width) : 0 };
    }));
    f(t.length === 8 && t.every(x => x.radku === 1 && x.av === 1 && x.txt), 'přehled: každý řádek má jeden obal `hrdina + původní obsah` (avatar + text)', JSON.stringify(t.map(x => [x.radku, x.av, x.txt])));
    f(JSON.stringify(cisla(t.filter(x => x.platen === 1).map(x => x.uid))) === JSON.stringify(HRDINOVE), 'přehled: hrdinu mají právě žáci 1, 2, 3, 6', cisla(t.filter(x => x.platen).map(x => x.uid)).join());
    f(t.filter(x => x.platen === 1).every(x => x.sirka === 32 && x.vyska === 32 && x.aria === 'true' && x.css === 32), 'přehled: plátno je 32 × 32, aria-hidden, v tabulce 32 px', JSON.stringify(t.filter(x => x.platen).map(x => [x.sirka, x.css, x.aria])));
    f(new Set(t.map(x => x.x)).size === 1 && t.every(x => x.avSirka === 32), 'přehled: i řádky bez hrdiny mají prázdné místo stejné šířky — jména začínají pod sebou', JSON.stringify(t.map(x => [x.x, x.avSirka])));
    f(t.every(x => x.nm && x.em && x.em.endsWith('@husovaliberec.cz')), 'přehled: jméno a e-mail zůstaly v řádku beze změny', JSON.stringify(t.map(x => [x.nm, x.em])));
    f(await p.evaluate(() => document.querySelectorAll('#tbl-wrap img').length === 0 && window.__xss === undefined), 'přehled: jméno s HTML se nevykoná ani nevykreslí');
    f(JSON.stringify(await volani(p)) === '[8]', 'přehled: jeden dotaz look_of se všemi osmi žáky', JSON.stringify(await volani(p)));
    /* pixely: v přehledu je zlatý avatar jako v hubu (portrét), skin a rámeček žáka */
    for (const n of HRDINOVE) {
      const m = await mer(p, radekSel(n), 'portret', SKIN[n], '.kh-av');
      f(m && m.celkem > 100 && m.pomer >= SHODA && m.pruhledne === 0 && (S_RAMEM.includes(n) ? m.ram >= 300 : m.ram === 0), `přehled: hrdina žáka ${n} se shoduje s portrétem (pixely, rámeček ${S_RAMEM.includes(n) ? 'ano' : 'ne'})`, JSON.stringify(m));
    }
    const ji = await mer(p, radekSel(1), 'portret', 'skin-ghost', '.kh-av');
    f(ji && ji.pomer < 0.6, 'přehled: měřidlo skiny rozliší', JSON.stringify(ji));
    /* překreslení (rozbalení řádku) hrdiny nesmaže a nový dotaz nevyvolá */
    await p.evaluate(() => { window.__spy = 0; const o = RPGCloud.lookOf; RPGCloud.lookOf = function () { window.__spy++; return o.apply(this, arguments); }; });
    f(await p.evaluate(() => typeof RPGCloud.lookOf === 'function' && RPGCloud.lookOf.toString().includes('__spy')), 'přehled: sledování volání lookOf se uchytilo (jinak by kontrola níže nic neměřila)');
    await p.click(radekSel(1) + ' td.c-name');
    await p.waitForFunction(u => document.querySelector('tr.user-hdr[data-uid="' + u + '"]').classList.contains('exp'), uid(1), { timeout: 4000 }).catch(() => {});
    const po = await p.evaluate(() => ({ platen: document.querySelectorAll('tr.user-hdr .kh-av canvas').length, wraps: document.querySelectorAll('tr.user-hdr .kh-row').length, spy: window.__spy, exp: !!document.querySelector('tr.user-hdr.exp') }));
    f(po.exp && po.platen === 4 && po.wraps === 8, 'přehled: po rozbalení řádku (celé překreslení tabulky) mají hrdiny stejní čtyři žáci', JSON.stringify(po));
    f(po.spy === 0, 'přehled: překreslení tabulky se nedotazuje, vzhled je z paměti', JSON.stringify(po));
    if (SNIM.dir) await p.locator('#tbl-wrap').screenshot({ path: path.join(SNIM.dir, 'prehled-zaku.png') });
  },
  async tabulkaBez(p, f) {
    await p.waitForTimeout(600);
    const v = await p.evaluate(() => ({ wrap: document.querySelectorAll('tr.user-hdr .kh-row').length, av: document.querySelectorAll('.kh-av').length, canv: document.querySelectorAll('tr.user-hdr canvas').length, nm: [...document.querySelectorAll('tr.user-hdr td.c-name > .nm')].length, radku: document.querySelectorAll('tr.user-hdr').length }));
    f(v.wrap === 0 && v.av === 0 && v.canv === 0, 'přehled bez hrdinů: nikdo nemá rámeček ani skin → tabulka se nemění (žádný obal, žádné prázdné místo)', JSON.stringify(v));
    f(v.nm === 8, 'přehled bez hrdinů: jména jsou dál přímo v buňce (jako dřív)', JSON.stringify(v));
    f(JSON.stringify(await volani(p)) === '[8]', 'přehled bez hrdinů: dotaz na vzhled proběhl jednou', JSON.stringify(await volani(p)));
  },
  async skryta(p, f) {
    await cekej(p, 4, 'tr.user-hdr .kh-av canvas');
    await p.evaluate(() => { window.__spy = 0; const o = RPGCloud.lookOf; RPGCloud.lookOf = function () { window.__spy++; return o.apply(this, arguments); }; });
    f(await p.evaluate(() => RPGCloud.lookOf.toString().includes('__spy')), 'skrytá záložka: sledování volání lookOf se uchytilo');
    await p.click('.tab[data-tab="infocentrum"]');
    await p.waitForFunction(() => document.querySelectorAll('#ic-cards .ic-card').length === 8 && !IC.bezi, null, { timeout: 10000 });
    await p.evaluate(() => infoStop());
    await p.waitForTimeout(500);
    await p.evaluate(() => { window.__spy = 0; window.__dt += 400000; });                           // paměť modulu (5 min) i lookOf (60 s) jsou prošlé
    const skryta = await p.evaluate(() => document.getElementById('tbl-wrap').offsetParent === null);
    await p.evaluate(() => renderTable());
    await p.waitForTimeout(500);
    f(skryta, 'skrytá záložka: přehled žáků je při kontrole opravdu skrytý');
    f(await p.evaluate(() => window.__spy) === 0, 'skrytá záložka: přehled žáků na pozadí (překresluje se každou minutu) se na server nedotazuje', String(await p.evaluate(() => window.__spy)));
    f(await p.evaluate(() => document.querySelectorAll('tr.user-hdr .kh-av canvas').length) === 4, 'skrytá záložka: hrdinové z paměti v přehledu zůstanou');
    await p.click('.tab[data-tab="overview"]');
    await p.evaluate(() => renderTable());
    await p.waitForTimeout(700);
    f(await p.evaluate(() => window.__spy) >= 1, 'skrytá záložka: jakmile je přehled vidět, paměť je prošlá a zeptá se', String(await p.evaluate(() => window.__spy)));
  },
  /* 6 — rozměry */
  async rozmery(p, f) {
    await cekej(p, 4);
    const MER = () => {
      const root = document.getElementById('ic-root'), karty = [...document.querySelectorAll('#ic-cards .ic-card')];
      const h = karty.find(c => c.querySelector('.ic-av.hrdina')), b = karty.find(c => !c.querySelector('.ic-av.hrdina'));
      h.scrollIntoView({ block: 'center', inline: 'nearest' });
      const cv = h.querySelector('.ic-av canvas'), cb = cv.getBoundingClientRect(), kb = h.getBoundingClientRect(), ab = h.querySelector('.ic-av').getBoundingClientRect();
      const dot = h.querySelector('.ic-av i').getBoundingClientRect(), nahore = document.elementFromPoint(dot.left + dot.width / 2, dot.top + dot.height / 2);
      const bk = b.getBoundingClientRect();
      return { hrdina: Math.round(cb.width), vyska: Math.round(cb.height), cvBitmapa: cv.width, nasobek: cb.width / cv.width, ctverec: Math.round(ab.width), pix: getComputedStyle(cv).imageRendering,
        vKarte: cb.left >= kb.left - 0.5 && cb.right <= kb.right + 0.5 && cb.top >= kb.top - 0.5 && cb.bottom <= kb.bottom + 0.5, tecka: nahore === h.querySelector('.ic-av i'),
        doc: document.documentElement.scrollWidth - innerWidth, kor: root.scrollWidth - root.clientWidth, kartaV: Math.round(kb.height), bezHrdinyV: Math.round(bk.height),
        preteka: karty.filter(c => c.getBoundingClientRect().right > innerWidth + 1).length };
    };
    const jednotlive = [
      ['normální okno 1100 × 700', { width: 1100, height: 700 }, false, 32],
      ['projektor 1920 × 1080', { width: 1920, height: 1080 }, true, 64],
      ['projektor 1366 × 768', { width: 1366, height: 768 }, true, 32],
      ['telefon 390 × 844', { width: 390, height: 844 }, false, 32],
    ];
    for (const [jm, vp, proj, cekany] of jednotlive) {
      await p.setViewportSize(vp);
      await p.evaluate(z => document.getElementById('ic-root').classList.toggle('ic-proj', z), proj);
      await p.waitForTimeout(350);
      const m = await p.evaluate(MER);
      f(m.hrdina === cekany && m.vyska === cekany, `rozměry (${jm}): hrdina je ${cekany} × ${cekany} px`, JSON.stringify(m));
      f(Number.isInteger(m.nasobek) && m.pix === 'pixelated', `rozměry (${jm}): zvětšení je celé číslo (×${m.nasobek}) a pixely jsou ostré`, JSON.stringify(m));
      f(m.vKarte && m.tecka, `rozměry (${jm}): hrdina je celý v kartě a tečka „hraje“ je nad ním`, JSON.stringify(m));
      f(m.doc <= 1 && m.kor <= 1 && m.preteka === 0, `rozměry (${jm}): nic nepřetéká do šířky`, JSON.stringify(m));
      f(m.kartaV <= m.bezHrdinyV + (proj && vp.width >= 1700 ? 40 : 4), `rozměry (${jm}): karta s hrdinou není výrazně vyšší než karta s iniciálou (${m.kartaV} proti ${m.bezHrdinyV})`, JSON.stringify(m));
      if (SNIM.dir) await p.locator('#ic-cards').screenshot({ path: path.join(SNIM.dir, 'infocentrum-' + vp.width + (proj ? '-projektor' : '') + '.png') });
    }
  },
  /* 8 — panel Týmy (živý souboj na tabuli): hrdina před jménem hráče s rámečkem nebo skinem */
  async tymy(p, f, env) {
    await cekej(p, 4);
    const HRACI = [[1, 0, 900], [4, 0, 700], [5, 0, 300], [2, 1, 1000], [3, 1, 800], [8, 1, 100], [6, 1, 50], [20, 1, 20]];   // [žák, tým, skóre]; 20 je hráč mimo třídu
    const JMEN = { 1: 'Anna Nováková', 4: 'Čeněk Dvořák', 5: 'Dana Pokorná', 2: 'Adam Hrubý', 3: 'Barbora Lesná', 8: 'Gita Marková', 6: '<img src=x onerror=window.__xss=1>', 20: 'Cizí Hráč' };
    const bitva = (vyber, hra) => ({ g: hra || 'RPG_MAT_8', pl: HRACI.filter(h => !vyber || vyber.includes(h[0])).map(([c, t, s]) => ({ user_id: uid(c), team: t, display_name: JMEN[c], score: s, correct_count: 3, last_qi: 3, last_seen: new Date().toISOString() })) });
    const nastav = b => p.evaluate(b => { __db.bitvy = [{ id: 'b1', game: b.g, status: 'active' }]; __db.stavBitvy = { battle: { team_mode: true, status: 'active', q_index: 3, game: b.g }, teams: { 0: 1900, 1: 1970 }, players: b.pl }; }, b);
    const tikT = () => p.evaluate(() => icTymy());
    const radekSelT = n => '#ic-tymy .ic-tr[data-uid="' + uid(n) + '"]';
    await p.evaluate(u => { __db.vzhled[u] = { border: 'border-dragon' }; }, uid(20));          // hráč mimo třídu: zná ho jen panel Týmy

    /* A) nikdo z hráčů nemá rámeček ani skin → panel zůstává beze změny */
    await nastav(bitva([4, 5, 8]));
    await tikT(); await p.waitForTimeout(400);
    const a = await TRADKY(p);
    f(a.length === 3 && a.every(x => !x.th && !x.trida && x.platen === 0), 'týmy: bez hrdinů se panel nemění (žádné prázdné místo, žádná třída, žádné plátno)', JSON.stringify(a.map(x => [x.th, x.trida, x.platen])));

    /* B) celý souboj: hrdina před jménem; hráč mimo třídu (20) má vzhled jen díky vlastnímu dotazu panelu */
    const pred = (await volani(p)).length;
    await nastav(bitva(null));
    await tikT();
    const hned = await TRADKY(p);
    f(hned.filter(x => x.platen === 1).length >= 4, 'týmy: hrdinové žáků, které zná Infocentrum, jsou v panelu hned (z paměti, bez čekání na dotaz)', String(hned.filter(x => x.platen === 1).length));
    const dosel = await cekej(p, 5, '#ic-tymy .ic-th canvas');
    f(dosel, 'týmy: i hráč mimo vybranou třídu dostane hrdinu — panel si jeho vzhled dotáhne vlastním dotazem', String((await TRADKY(p)).filter(x => x.platen).length));
    const r = await TRADKY(p), pod = Object.fromEntries(r.map(x => [Number(x.uid.slice(-12)), x])), hr = r.filter(x => x.platen === 1), bez = r.filter(x => x.platen === 0);
    f(JSON.stringify(cisla(hr.map(x => x.uid))) === JSON.stringify([1, 2, 3, 6, 20]), 'týmy: hrdinu dostanou právě hráči s rámečkem nebo skinem (1, 2, 3, 6 a 20), ne ten s titulem (4), bez vzhledu (5) ani jen s odznakem (8)', cisla(hr.map(x => x.uid)).join());
    f(r.length === 8 && r.every(x => x.th && x.trida), 'týmy: jakmile má hrdinu aspoň jeden hráč, mají prázdné místo i ostatní řádky (osm řádků, osm míst)', JSON.stringify(r.map(x => [x.th, x.trida])));
    f(new Set(r.map(x => x.jmenoX)).size === 1, 'týmy: jména začínají ve všech řádcích stejně daleko (jména začínají pod sebou)', JSON.stringify(r.map(x => x.jmenoX)));
    f(hr.every(x => x.sirka === 32 && x.aria === 'true'), 'týmy: hrdina je jedno plátno 32 × 32 a pro čtečku skryté', JSON.stringify(hr.map(x => [x.sirka, x.aria])));
    f(bez.length === 3 && bez.every(x => x.aria === 'true'), 'týmy: prázdné místo hráčů bez hrdiny je pro čtečku skryté', JSON.stringify(bez.map(x => x.aria)));
    f(hr.every(x => x.cssSirka === 32 && x.cssVyska === 32 && Number.isInteger(x.nasobek) && x.pix === 'pixelated'), 'týmy: hrdina je v normálním okně 32 × 32 px, zvětšení je celé číslo a pixely jsou ostré', JSON.stringify(hr.map(x => [x.cssSirka, x.cssVyska, x.nasobek, x.pix])));
    f(r.every(x => x.vRadku && x.neprekryva && x.vyska <= 56), 'týmy: hrdina je celý v řádku, nepřekrývá jméno a řádek zůstane jednořádkový', JSON.stringify(r.map(x => [x.vRadku, x.neprekryva, x.vyska])));
    for (const n of [1, 2, 3, 6, 20]) {
      const m = await mer(p, radekSelT(n), 'portret:g8', SKIN[n] || null, '.ic-th'), maRam = n !== 3;
      f(m && m.celkem > 100 && m.pomer >= SHODA && m.pruhledne === 0 && (maRam ? m.ram >= 300 : m.ram === 0), `týmy: hrdina hráče ${n} se shoduje s portrétem světa g8 (pixely, rámeček ${maRam ? 'ano' : 'ne'})`, JSON.stringify(m));
    }
    f(pod[6] && pod[6].jm.startsWith('<img ') && await p.evaluate(() => document.querySelectorAll('#ic-tymy img').length === 0 && window.__xss === undefined), 'týmy: jméno hráče s HTML se nevykoná ani nevykreslí, je vidět jako text', pod[6] && pod[6].jm);

    /* C) dotazy: jen jeden, a jen na hráče, kterého panel nezná; další tiknutí se neptají a řádky se po překreslení nezmění */
    const vol = await p.evaluate(() => window.__db.lookVolani.map(x => x.slice())), posl = vol[vol.length - 1] || [];
    f(vol.length === pred + 1 && posl.length === 1 && posl[0] === uid(20), 'týmy: nový vzhled si panel vyžádal jedním dotazem a jen na hráče, kterého nezná (ostatní jsou z paměti)', JSON.stringify(vol.slice(pred).map(x => x.length)));
    for (let i = 0; i < 3; i++) await tikT();
    const znovu = await TRADKY(p);                                                    // hned po tiknutí: bez čekání na dotaz, bez blikání
    f(znovu.filter(x => x.platen === 1).length === 5 && znovu.every(x => x.trida), 'týmy: po překreslení řádků zůstanou hrdinové hned (bez blikání)', String(znovu.filter(x => x.platen === 1).length));
    await p.waitForTimeout(300);
    f((await volani(p)).length === vol.length, 'týmy: další tiknutí se na server neptají (vzhled je z paměti)', String((await volani(p)).length) + ' proti ' + vol.length);
    if (SNIM.dir) await p.locator('#ic-tymy').screenshot({ path: path.join(SNIM.dir, 'tymy-1440.png') });

    /* D) silueta sleduje vybranou hru: po přepnutí na 7. ročník a souboj tamtéž jsou hrdinové v siluetě světa g7 */
    await prepniHru(p, 'RPG_MAT_7');
    await nastav(bitva(null, 'RPG_MAT_7'));
    await tikT();
    f(await cekej(p, 5, '#ic-tymy .ic-th canvas'), 'týmy: po přepnutí hry mají hrdinu pořád pětice hráčů');
    const g7 = await mer(p, radekSelT(1), 'portret:g7', 'skin-red', '.ic-th'), g8 = await mer(p, radekSelT(1), 'portret:g8', 'skin-red', '.ic-th');
    f(g7 && g7.pomer >= SHODA && g8 && g8.pomer < 0.6, 'týmy: hrdina sleduje vybranou hru — po přepnutí je v siluetě světa g7 a ne g8', JSON.stringify([g7 && g7.pomer, g8 && g8.pomer]));

    /* E) rozměry: projektor 1920 px dvojnásobek (64 px), projektor 1366 px a telefon 32 px, bez přetečení */
    for (const [jm, vp, proj, cekany] of [['projektor 1920 × 1080', { width: 1920, height: 1080 }, true, 64], ['projektor 1366 × 768', { width: 1366, height: 768 }, true, 32], ['telefon 390 × 844', { width: 390, height: 844 }, false, 32]]) {
      await p.setViewportSize(vp);
      await p.evaluate(z => document.getElementById('ic-root').classList.toggle('ic-proj', z), proj);
      await p.waitForTimeout(350);
      const q = await TRADKY(p), h = q.filter(x => x.platen === 1);
      const pres = await p.evaluate(() => { const k = document.getElementById('ic-root'); return { doc: document.documentElement.scrollWidth - innerWidth, kor: k.scrollWidth - k.clientWidth }; });
      f(h.length === 5 && h.every(x => x.cssSirka === cekany && x.cssVyska === cekany), `týmy (${jm}): hrdina je ${cekany} × ${cekany} px`, JSON.stringify(h.map(x => [x.cssSirka, x.cssVyska])));
      f(h.every(x => Number.isInteger(x.nasobek) && x.pix === 'pixelated'), `týmy (${jm}): zvětšení je celé číslo a pixely jsou ostré`, JSON.stringify(h.map(x => [x.nasobek, x.pix])));
      f(q.every(x => x.vRadku && x.neprekryva && x.vyska <= cekany + 24), `týmy (${jm}): hrdina je celý v řádku, nepřekrývá jméno a řádek zůstane jednořádkový`, JSON.stringify(q.map(x => [x.vRadku, x.neprekryva, x.vyska])));
      f(pres.doc <= 1 && pres.kor <= 1 && q.every(x => x.prava <= vp.width + 1), `týmy (${jm}): nic nepřetéká do šířky`, JSON.stringify([pres, q.map(x => x.prava)]));
      if (SNIM.dir) await p.locator('#ic-tymy').screenshot({ path: path.join(SNIM.dir, 'tymy-' + vp.width + (proj ? '-projektor' : '') + '.png') });
    }
  },
  /* 7 — izolace a modul */
  async izolace(p, f) {
    await cekej(p, 4);
    const v = await p.evaluate(() => ({ wallet: typeof RPGWallet, klic: localStorage.getItem('RPG_HUB_WALLET'), kos: typeof RPGKosmetika, por: typeof RPGHeroPortrait, modul: typeof RPGKonzoleHrdina, sprite: ['3', '4', '5', '6', '7', '8', '9'].map(g => typeof window['RPGSprites' + g]).join() }));
    f(v.wallet === 'undefined' && v.klic === null, 'izolace: peněženka se v konzoli nenačítá a nic nezapisuje (jinak by rpg-cloud.js synchronizoval peněženku učitele)', JSON.stringify(v));
    f(v.kos === 'object' && v.por === 'object' && v.modul === 'object', 'izolace: kosmetika, portréty a modul hrdinů jsou načtené', JSON.stringify(v));
    f(!/object/.test(v.sprite), 'izolace: sprity arén her se v konzoli nenačítají (hrdinu kreslí portrét)', v.sprite);
  },
  async modul(p, f) {
    const v = await p.evaluate(() => {
      const M = window.RPGKonzoleHrdina, rozmer = cv => cv ? [cv.width, cv.height, cv.getAttribute('aria-hidden')].join() : null;
      const nepratelske = [null, undefined, {}, { border: 5 }, { skin: { a: 1 } }, { border: '__proto__' }, { skin: 'constructor' }, { skin: 'skin-<img>' }, { border: 'border-neexistuje' }, { skin: 'skin-neexistuje' }, 'border-gold', [], 7];
      return {
        nepratelske: nepratelske.map(l => M.avatar(l, 'RPG_MAT_8')),
        ram: rozmer(M.avatar({ border: 'border-gold' }, 'RPG_MAT_8')), skin: rozmer(M.avatar({ skin: 'skin-red' }, 'RPG_MAT_8')), oba: rozmer(M.avatar({ border: 'border-gold', skin: 'skin-red' }, 'RPG_MAT_3')),
        svety: ['RPG_MAT_3', 'RPG_MAT_9', 'RPG_MAT_2', 'RPG_MAT_10', 'RPG_MAT_MIX', '', null, undefined, '__proto__', 'RPG_MAT_8x', 8].map(h => M.svet(h)),
        podpisy: [M.podpis({}, 'RPG_MAT_8'), M.podpis({ badge: 'badge-x', title: 'title-x' }, 'RPG_MAT_8'), M.podpis({ border: 'border-gold' }, 'RPG_MAT_8'), M.podpis({ skin: 'skin-red' }, 'RPG_MAT_7'), M.podpis({ border: 'border-gold', skin: 'skin-red' }, 'RPG_MAT_8')],
        davka: M.DAVKA,
      };
    });
    f(v.nepratelske.every(x => x === null), 'modul: nepřátelský nebo nesmyslný vzhled (null, {}, špatné typy, __proto__, neznámá id, řetězec, pole, číslo) hrdinu nedá', JSON.stringify(v.nepratelske.map(x => x === null)));
    f(v.ram === '32,32,true' && v.skin === '32,32,true' && v.oba === '32,32,true', 'modul: rámeček, skin i obojí dá plátno 32 × 32 s aria-hidden', JSON.stringify([v.ram, v.skin, v.oba]));
    f(JSON.stringify(v.svety) === JSON.stringify(['g3', 'g9', 'avatar', 'avatar', 'avatar', 'avatar', 'avatar', 'avatar', 'avatar', 'avatar', 'avatar']), 'modul: svět se bere jen z RPG_MAT_3 až 9, cokoli jiného je zlatý avatar', JSON.stringify(v.svety));
    f(v.podpisy[0] === '' && v.podpisy[1] === '' && v.podpisy[2] === 'g8|border-gold|' && v.podpisy[3] === 'g7||skin-red' && v.podpisy[4] === 'g8|border-gold|skin-red', 'modul: podpis vzhledu je prázdný bez rámečku a skinu, jinak svět + rámeček + skin', JSON.stringify(v.podpisy));
    f(v.davka === 60, 'modul: dávka dotazu je 60 (víc look_of nebere)', String(v.davka));
    const nic = await p.evaluate(async () => { const M = window.RPGKonzoleHrdina; window.__db.lookVolani = []; const a = await M.nacti(['x', '<b>onerror</b>', 5, null, {}, '../etc']); const b = await M.nacti('nepole'); const c = await M.nacti([]); return { a: Object.keys(a).length, b: Object.keys(b).length, c: Object.keys(c).length, volani: window.__db.lookVolani.length }; });
    f(nic.a === 0 && nic.b === 0 && nic.c === 0 && nic.volani === 0, 'modul: id, která nejsou UUID, i prázdný nebo špatný vstup se na server neposílají', JSON.stringify(nic));
  },
};

/* modul nebo jeho závislost chybí: konzole musí vypadat jako dřív (karty i přehled), bez výjimky */
async function bezModulu(br, f, env) {
  const varianty = [
    ['bez rpg-konzole-hrdina.js', 'rpg-konzole-hrdina.js'],
    ['bez rpg-kosmetika.js', 'rpg-kosmetika.js'],
    ['bez rpg-hero-portraits.js', 'rpg-hero-portraits.js'],
  ];
  for (const [jm, soubor] of varianty) {
    const s = await server({ [soubor]: () => '/* prázdné */' }), base = baseOf(s);
    const a = await otevri(br, base, scenar(), { tab: 'infocentrum', karet: 8 });
    await a.p.waitForTimeout(700);
    const k = await KARTY(a.p);
    f(k.length === 8 && k.every(x => !x.hrdina && x.platen === 0 && x.iniSkryta === false && x.bg !== 'rgba(0, 0, 0, 0)'), `${jm}: karty Infocentra vypadají jako dřív (iniciála, barevný čtverec, žádný hrdina)`, JSON.stringify(k.map(x => [x.hrdina, x.platen])));
    await a.p.evaluate(pl => { __db.bitvy = [{ id: 'b1', game: 'RPG_MAT_8', status: 'active' }]; __db.stavBitvy = { battle: { team_mode: true, status: 'active', q_index: 3, game: 'RPG_MAT_8' }, teams: { 0: 10, 1: 10 }, players: pl }; }, [1, 2, 3].map((c, i) => ({ user_id: uid(c), team: i % 2, display_name: 'Hráč ' + c, score: 10, correct_count: 1, last_qi: 3, last_seen: new Date().toISOString() })));
    await a.p.evaluate(() => icTymy());
    await a.p.waitForTimeout(300);
    f(await a.p.evaluate(() => document.querySelectorAll('#ic-tymy .ic-tr').length === 3 && document.querySelectorAll('#ic-tymy .ic-th, #ic-tymy .s-hrdina').length === 0), `${jm}: panel Týmy je beze změny (řádky bez hrdinů a bez prázdných míst)`);
    await a.p.click('.tab[data-tab="overview"]');
    await a.p.waitForTimeout(500);
    f(await a.p.evaluate(() => document.querySelectorAll('tr.user-hdr').length === 8 && document.querySelectorAll('tr.user-hdr .kh-row').length === 0), `${jm}: přehled žáků je beze změny`);
    f(a.chyby.length === 0, `${jm}: bez výjimek na stránce`, a.chyby[0]);
    await a.ctx.close(); s.close();
  }
}

async function spust(br, base, oddily) {
  const nalezy = [];
  let kontrol = 0;
  const f = (c, m, d) => { kontrol++; if (!c) nalezy.push(m + (d ? ' — ' + d : '')); };
  for (const jm of oddily) {
    if (NASTAV[jm] && NASTAV[jm].vlastni) { await bezModulu(br, f, { base }); continue; }
    const kl = jm === 'svetZpet' ? 'svet' : jm, n = NASTAV[kl];
    const { ctx, p, chyby } = await otevri(br, base, n.S(), n);
    try { await ODDILY[jm](p, f, { base }); }
    catch (e) { f(false, jm + ': měření spadlo (stránka nevypadá, jak má)', String(e.message).split('\n')[0].slice(0, 160)); }   // výjimka = nález, ne pád celého testu
    f(chyby.length === 0, jm + ': bez výjimek na stránce', chyby[0]);
    await ctx.close();
  }
  return { nalezy, kontrol };
}
const VSE = ['karty', 'pixely', 'svet', 'svetZpet', 'jednou', 'davky', 'chyba', 'pomalu', 'pozde', 'tabulka', 'tabulkaBez', 'skryta', 'rozmery', 'tymy', 'izolace', 'modul', 'bezModulu'];

async function hlavni() {
  const br = await chromium.launch(LAUNCH);
  const srv = await server();
  console.log('\n── Pixelový hrdina v učitelské konzoli (Infocentrum, přehled žáků) ──\n');
  const r = await spust(br, baseOf(srv), VSE);
  r.nalezy.slice(0, 20).forEach(n => console.log('  ⚠ ' + n));
  ok(r.nalezy.length === 0, 'skutečná konzole projde všemi kontrolami', r.nalezy.slice(0, 4).join(' | '));
  ok(r.kontrol === PODLAHA, 'proběhl očekávaný počet kontrol', String(r.kontrol));
  console.log('  skutečná konzole: ' + (r.nalezy.length ? r.nalezy.length + ' nálezů' : 'bez nálezu') + ' (' + r.kontrol + ' kontrol)');
  srv.close();
  SNIM.dir = null;
  if (process.env.HRDINA_BEZ_SABOTAZI) { await br.close(); console.log(`\n  VÝSLEDEK (bez sabotáží): ${pass} ✅ / ${fail} ❌\n`); process.exit(fail ? 1 : 0); }

  /* ── sabotáže ── */
  const cti = soubor => fs.readFileSync(path.join(ROOT, 'projects', soubor), 'utf8');
  async function sabotaz(jm, soubor, zmena, oddily, rx) {
    const orig = cti(soubor), nove = zmena(orig);
    ok(nove !== orig, 'sabotáž „' + jm + '“ se aplikovala');
    if (nove === orig) return;
    const s = await server({ [soubor]: zmena });
    const v = await spust(br, baseOf(s), oddily);
    ok(v.nalezy.some(n => rx.test(n)), 'sabotáž „' + jm + '“ je chycena', v.nalezy[0] || 'prošla bez nálezu');
    s.close();
  }
  const MOD = 'rpg-konzole-hrdina.js', STR = 'rpg-ucitel.html';
  await sabotaz('skin se nepředává', MOD, s => s.replace('RPGKosmetika.rowAvatar({ frame: r, skin: s })', 'RPGKosmetika.rowAvatar({ frame: r, skin: null })'), ['pixely'], /se shoduje s portrétem světa|skiny rozliší/);
  await sabotaz('hrdina i bez rámečku a skinu', MOD, s => s.replace('if (!r && !s) return null;', '').replace("return r || s ? svet(hra) + '|' + (r || '') + '|' + (s || '') : '';", "return svet(hra) + '|' + (r || '') + '|' + (s || '');"), ['karty'], /hrdinu má právě žák|bez rámečku a skinu/);
  await sabotaz('vždy zlatý avatar místo siluety světa', MOD, s => s.replace("return m ? 'g' + m[1] : 'avatar';", "return 'avatar';"), ['pixely', 'svet'], /se shoduje s portrétem světa|siluetě světa g|tentýž hrdina jako v aréně/);
  await sabotaz('hra se kartě nepředá', STR, s => s.replace('RPGKonzoleHrdina.vzhled(el.dataset.k),IC.game)', "RPGKonzoleHrdina.vzhled(el.dataset.k),'')"), ['svet'], /siluetě světa g|se shoduje s portrétem světa/);
  await sabotaz('iniciála zůstane vidět', MOD, s => s.replace('if (ini) ini.hidden = !!cv;', ''), ['karty'], /iniciála zůstane/);
  await sabotaz('barevný čtverec za hrdinou', STR, s => s.replace('.ic-av.hrdina{background:none!important}', '.ic-av.hrdina{}'), ['karty'], /barevný čtverec|průhledné/);
  await sabotaz('dávka nad 60', MOD, s => s.replace('const DAVKA = 60;', 'const DAVKA = 70;'), ['davky', 'modul'], /dávky|dávka dotazu/);
  await sabotaz('starší odpověď přepíše novější', MOD, s => s.replace('if (!p || p.t <= ted) pamet.set(id, { t: ted, look: got[id] });', 'pamet.set(id, { t: ted, look: got[id] });'), ['pozde'], /starší odpověď/);
  await sabotaz('skrytá záložka se dotazuje', MOD, s => s.replace('if (koren.offsetParent === null) return;', ''), ['skryta'], /skrytá záložka/);
  await sabotaz('tabulka bez prázdného místa', MOD, s => s.replace("const td = r.querySelector('td.c-name'); if (!td) return;", "const td = r.querySelector('td.c-name'); if (!td || !(ram(looky[i]) || skin(looky[i]))) return;"), ['tabulka'], /prázdné místo|obal|nezačínají|jména začínají/);
  await sabotaz('tabulka se zabalí i bez hrdinů', MOD, s => s.replace('if (!looky.some(l => ram(l) || skin(l))) return;', ''), ['tabulkaBez'], /tabulka se nemění/);
  await sabotaz('projektor bez zvětšení hrdiny', STR, s => s.replace('canvas{width:64px;height:64px}}', 'canvas{width:32px;height:32px}}'), ['rozmery'], /projektor 1920/);
  await sabotaz('rozmazané pixely', STR, s => s.replace('.ic-av canvas{display:block;width:32px;height:32px;image-rendering:pixelated;pointer-events:none}', '.ic-av canvas{display:block;width:32px;height:32px;pointer-events:none}'), ['karty', 'rozmery'], /ostré pixely/);
  await sabotaz('peněženka v konzoli', STR, s => s.replace('<script src="./rpg-kosmetika.js?v=20261214"></script>', '<script src="./rpg-wallet.js"></script><script src="./rpg-kosmetika.js?v=20261214"></script>'), ['izolace'], /peněženka se v konzoli nenačítá/);
  await sabotaz('vzhled se nikdy neobnoví', MOD, s => s.replace('if (p && ttl && ted - p.t < ttl) ven[id] = p.look; else chybi.push(id);', 'if (p) ven[id] = p.look; else chybi.push(id);'), ['jednou', 'tabulka'], /po minutě|vzhled z paměti|překreslení tabulky se nedotazuje|dotazy/);
  await sabotaz('karty se překreslují při každém tiknutí', MOD, s => s.replace('if (av.dataset.hrdina === sig) return;', ''), ['jednou'], /nepřekreslují/);
  await sabotaz('tabulka se ptá při každém překreslení', MOD, s => s.replace('nacti(uids, { ttl: 300000 })', 'nacti(uids, { ttl: 0 })'), ['tabulka'], /nedotazuje|z paměti/);
  /* panel Týmy */
  await sabotaz('panel Týmy se nedotazuje na vzhled', MOD, s => s.replace('nacti(uids).then(() => { if (koren.isConnected) { try { dekorujTymy(koren, hra); }', 'Promise.resolve().then(() => { if (koren.isConnected) { try { dekorujTymy(koren, hra); }'), ['tymy'], /mimo vybranou třídu|jedním dotazem/);
  await sabotaz('panel Týmy bez prázdného místa', MOD, s => s.replace("a = document.createElement('span'); a.className = 'ic-th';", "if (!(ram(looky[i]) || skin(looky[i]))) return; a = document.createElement('span'); a.className = 'ic-th';"), ['tymy'], /prázdné místo i ostatní|jména začínají/);
  await sabotaz('panel Týmy se mění i bez hrdinů', MOD, s => { const i = s.indexOf('function dekorujTymy'); return s.slice(0, i) + s.slice(i).replace('if (!looky.some(l => ram(l) || skin(l))) return;', ''); }, ['tymy'], /bez hrdinů se panel nemění/);
  await sabotaz('panel Týmy: řádek bez uid', STR, s => s.replace('if(h.uid)r.dataset.uid=h.uid;', ''), ['tymy'], /hrdinu dostanou právě/);
  await sabotaz('panel Týmy: stav souboje bez uid', 'rpg-infocentrum.js', s => s.replace("uid: String(p.user_id || '').slice(0, 40), ", ''), ['tymy'], /hrdinu dostanou právě/);
  await sabotaz('panel Týmy: hra se panelu nepředá', STR, s => s.replace('RPGKonzoleHrdina.tymy(sek,IC.game)', "RPGKonzoleHrdina.tymy(sek,'')"), ['tymy'], /portrétem světa g8|siluetě světa g7/);
  await sabotaz('panel Týmy: projektor bez zvětšení', STR, s => s.replace('#ic-root.ic-proj .ic-th canvas{width:64px;height:64px}', '#ic-root.ic-proj .ic-th canvas{width:32px;height:32px}'), ['tymy'], /týmy \(projektor 1920/);
  await sabotaz('panel Týmy: bez sloupce pro hrdinu', STR, s => s.replace('.ic-tr.s-hrdina{grid-template-columns:22px 32px minmax(0,1fr) auto auto;align-items:center}', '.ic-tr.s-hrdina{align-items:center}'), ['tymy'], /jednořádkový/);
  await sabotaz('panel Týmy: rozmazané pixely', STR, s => s.replace('.ic-th canvas{display:block;width:32px;height:32px;image-rendering:pixelated;pointer-events:none}', '.ic-th canvas{display:block;width:32px;height:32px;pointer-events:none}'), ['tymy'], /pixely jsou ostré/);

  await br.close();
  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`);
  process.exit(fail ? 1 : 0);
}
hlavni().catch(e => { console.error(e); process.exit(1); });
