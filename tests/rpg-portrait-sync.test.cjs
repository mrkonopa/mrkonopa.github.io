/* ══════════════════════════════════════════════════════════════════════
   Portrét na kartě hubu = TÁŽ postava jako v aréně.

   PROČ tenhle test vznikl. Portréty se dřív skládaly ze sdíleného `BODY`
   plus tří řádků pokrývky hlavy, takže všech sedm ročníků mělo na kartách
   stejné tělo a lišila se jen barva. Když pak sprity v aréně dostaly
   vlastní siluetu per ročník (skafandr / průzkumník / mág …), karty se
   s arénou rozešly — a nikde to nespadlo, protože obojí bylo samo o sobě
   v pořádku.

   `rpg-hero-portraits.js` proto nese DOSLOVNOU KOPII arénových mřížek.
   Kopie je vědomá: hub je rozcestník a načítat kvůli portrétům ~146 kB
   sprite modulů by ho zpomalilo. Cenou je riziko, že se rozejde — a to
   hlídá právě tenhle test, znak po znaku.

   Kontroluje se i paleta. Portrét musí kreslit arénovými barvami, jinak
   by měl akcent jiný odstín; 1. stupeň má v `THEMES` accent o stupeň
   tmavší (kartě to sluší), takže bez převzetí arénové palety by postava
   nesouhlasila.

   Spusť: node tests/rpg-portrait-sync.test.cjs
   ══════════════════════════════════════════════════════════════════════ */
const fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..');
const ROCNIKY = [3, 4, 5, 6, 7, 8, 9];

let pass = 0, fail = 0;
const ok = (c, m, d = '') => { if (c) { pass++; } else { fail++; console.log('  ❌ ' + m + (d ? ' — ' + d : '')); } };

global.window = global;
require(path.join(ROOT, 'projects', 'rpg-hero-portraits.js'));
const P = global.window.RPGHeroPortrait;

/* Zdroj pravdy: mřížka a paleta přímo ze sprite souboru ročníku. */
function zeSpritu(g) {
  const s = fs.readFileSync(path.join(ROOT, 'projects', `rpg-sprites-${g}.js`), 'utf8');
  const i = s.indexOf('const IDLE0'), j = s.indexOf('];', i);
  const grid = (s.slice(i, j).match(/'[^']*'/g) || []).map(x => x.slice(1, -1));
  const k = s.indexOf('const PAL_HERO'), l = s.indexOf('}', k);
  const pal = {};
  for (const m of s.slice(k, l).matchAll(/([A-Za-z0-9]):\s*'(#[0-9a-fA-F]{6})'/g)) pal[m[1]] = m[2];
  return { grid, pal };
}

console.log('\n── Portrét vs. aréna ──\n');

ok(!!P && !!P.HERO_ART, 'modul vystavuje HERO_ART');
let znaku = 0;

for (const g of ROCNIKY) {
  const klic = 'g' + g;
  const zdroj = zeSpritu(g);
  const art = P.HERO_ART[klic];

  ok(!!art, `${klic}: mřížka je v modulu`);
  if (!art) continue;

  ok(art.grid.length === zdroj.grid.length,
    `${klic}: stejný počet řádků (${art.grid.length} vs ${zdroj.grid.length})`);

  const rozdil = [];
  for (let r = 0; r < Math.max(art.grid.length, zdroj.grid.length); r++) {
    if (art.grid[r] !== zdroj.grid[r]) rozdil.push(`řádek ${r}`);
    znaku += (zdroj.grid[r] || '').length;
  }
  ok(rozdil.length === 0, `${klic}: mřížka je znak po znaku shodná s arénou`,
    rozdil.slice(0, 4).join(', '));

  const palRozdil = [];
  for (const ch of Object.keys(zdroj.pal)) {
    if (art.pal[ch] !== zdroj.pal[ch]) palRozdil.push(`${ch}: ${art.pal[ch]} ≠ ${zdroj.pal[ch]}`);
  }
  ok(palRozdil.length === 0, `${klic}: paleta se shoduje s arénou`, palRozdil.slice(0, 3).join(' | '));

  /* Paleta, kterou modul VYDÁ ven, musí pokrýt každý znak mřížky —
     jinak se na kartě objeví magenta. `O` je rim, ten dodává modul. */
  const chybi = P.missingChars(P.grid(klic), P.palette(klic));
  ok(chybi.length === 0, `${klic}: žádný znak mimo paletu`, chybi.join(','));

  /* A hlavně: `grid()` musí vracet ARÉNOVOU mřížku, ne skládanku z BODY. */
  ok(P.grid(klic).join('|') === zdroj.grid.join('|'),
    `${klic}: grid() vrací arénovou mřížku`);
}

/* ── siluety se mezi ročníky musí lišit i na kartách ──────────────────
   Kdyby se HERO_ART omylem naplnil jednou mřížkou pro všechny, testy výš
   by prošly jen tehdy, když by se rozešel i zdroj — tohle to chytí hned. */
{
  const set = new Set(ROCNIKY.map(g => P.grid('g' + g).join('|')));
  ok(set.size === ROCNIKY.length, `sedm ročníků = sedm různých mřížek (${set.size})`);
}

/* Avatar v profilu není vázaný na svět a dál se skládá ze sdíleného těla. */
{
  const av = P.grid('avatar');
  ok(av && av.length > 20, 'avatar má vlastní skládanou mřížku');
  ok(!ROCNIKY.some(g => P.grid('g' + g).join('|') === av.join('|')),
    'avatar není totožný s žádným ročníkem');
}

/* ── Skiny z obchodu: avatar v hubu je smí nosit STEJNÝMI barvami jako aréna ─────────────
   Hub kreslí skin z kopie v modulu portrétů (sprity nenačítá), takže by se kopie mohla rozejít s arénou
   i s katalogem obchodu — a koupený skin by na hlavní obrazovce vypadal jinak než ve hře, nebo vůbec. */
{
  const { skinyZeSpritu, skinyZObchodu } = require('./skiny-zdroj.cjs');
  const vObchode = skinyZObchodu();
  ok(vObchode.length === 5, `obchod prodává 5 skinů (${vObchode.length})`);
  ok(!!P.SKINS && JSON.stringify(Object.keys(P.SKINS).sort()) === JSON.stringify(vObchode),
    'modul portrétů zná přesně skiny, které prodává obchod', Object.keys(P.SKINS || {}).join(','));
  let skinu = 0;
  for (const g of ROCNIKY) {
    const z = skinyZeSpritu(g);
    ok(JSON.stringify(Object.keys(z).sort()) === JSON.stringify(vObchode), `g${g}: aréna má přesně skiny z obchodu`, Object.keys(z).join(','));
    for (const k of vObchode) {
      const a = z[k] || {}, b = (P.SKINS || {})[k] || {};
      const rozdil = Object.keys(Object.assign({}, a, b)).filter(c => a[c] !== b[c]);
      ok(rozdil.length === 0 && Object.keys(a).length === 5, `g${g} ${k}: barvy skinu v portrétu = aréna`, rozdil.join(','));
      skinu++;
    }
  }
  ok(skinu === ROCNIKY.length * vObchode.length, `porovnáno ${skinu} skinů`);
  for (const klic of ['avatar'].concat(ROCNIKY.map(g => 'g' + g))) {
    const zaklad = P.palette(klic);
    for (const s of vObchode) {
      const p = P.palette(klic, s), sk = P.SKINS[s];
      ok(Object.keys(sk).every(c => p[c] === sk[c]), `${klic} + ${s}: ramp a akcent jsou ze skinu`);
      ok(Object.keys(zaklad).filter(c => !(c in sk)).every(c => p[c] === zaklad[c]), `${klic} + ${s}: ostatní znaky beze změny`);
      ok(P.missingChars(P.grid(klic), p).length === 0, `${klic} + ${s}: žádný znak mimo paletu`);
    }
    for (const zly of ['', null, undefined, 'neexistuje', '__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
      ok(JSON.stringify(P.palette(klic, zly)) === JSON.stringify(zaklad), `${klic}: neznámý skin „${String(zly)}“ paletu nemění`);
    }
  }
}

/* ── HD kopie (19. 12. 2026): hub a konzole kreslí s `?hd=1` ručně dokreslenou 2× mřížku klidové pózy ───────────────────────────
   Zdroj pravdy je `hero.hd.idle[0]` světa — ta se v sprite souboru SKLÁDÁ v JS (posuny, nádech), proto se svět spustí, ne čte jako
   text. Svět bez HD kresby nesmí mít v portrétech HD kopii (hub by ukazoval kresbu, kterou aréna nemá). */
{
  const vm = require('vm');
  const svet = g => {
    const win = { addEventListener() {}, removeEventListener() {} }; win.window = win;
    const c = Object.assign(win, { document: { createElement: () => ({ getContext: () => null }), documentElement: { classList: { contains: () => false } } },
      location: { search: '' }, console, Math, Date, Object, Array, String, Number, JSON, Map, Set, WeakMap, performance: { now: () => 0 } });
    vm.createContext(c);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'projects', 'rpg-sprite-core.js'), 'utf8'), c);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'projects', `rpg-sprites-${g}.js`), 'utf8'), c);
    return win['RPGSpriteWorld' + g];
  };
  const rozdil = (a, b) => { const r = []; for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) r.push(i); return r; };
  let sHD = 0, hdZnaku = 0;
  for (const g of ROCNIKY) {
    const klic = 'g' + g, W = svet(g), zdroj = W.hero.hd && W.hero.hd.idle && W.hero.hd.idle[0], kopie = (P.HERO_ART[klic] || {}).hd;
    if (!zdroj) { ok(!kopie, `${klic}: svět nemá HD kresbu → portrét ji nemá taky`); continue; }
    sHD++;
    ok(Array.isArray(kopie), `${klic}: HD kopie klidové pózy je v modulu`);
    if (!Array.isArray(kopie)) continue;
    const r = rozdil(kopie, zdroj);
    ok(r.length === 0, `${klic}: HD kopie je znak po znaku shodná s arénou (${zdroj.length} řádků)`, 'řádky ' + r.slice(0, 5).join(','));
    ok(kopie.length === 2 * P.grid(klic).length && kopie.every(x => x.length === 2 * P.grid(klic)[0].length), `${klic}: HD kopie má přesně 2× rozměr mřížky`);
    ok(P.hdGrid(P.grid(klic)) === kopie, `${klic}: hdGrid() vrací HD kopii k mřížce ročníku`);
    for (const sk of [null, ...Object.keys(P.SKINS)]) ok(P.missingChars(kopie, P.palette(klic, sk)).length === 0, `${klic}${sk ? ' + ' + sk : ''}: HD kopie nemá znak mimo paletu`);
    kopie.forEach(x => { hdZnaku += x.length; });
    if (g === 5) {                          // sabotáž srovnání: jeden znak jinak / chybějící řádek se musí poznat
      const z1 = kopie.slice(); z1[20] = z1[20].slice(0, 10) + (z1[20][10] === 'K' ? '4' : 'K') + z1[20].slice(11);
      ok(z1[20] !== kopie[20] && rozdil(z1, zdroj).length === 1, 'sabotáž: jeden změněný znak HD kopie se pozná');
      ok(rozdil(kopie.slice(0, -1), zdroj).length === 1, 'sabotáž: chybějící řádek HD kopie se pozná');
    }
  }
  ok(sHD >= 5, `HD kopie porovnány u ${sHD} ročníků (3.–7.: 5)`);
  ok(hdZnaku >= sHD * 40 * 58, `porovnáno ${hdZnaku} znaků HD kopií`);
  ok(P.hdGrid(P.grid('avatar')) === null, 'avatar v profilu HD kopii nemá (není to hrdina ročníku)');
}

/* Pojistka proti planému běhu. */
ok(znaku > ROCNIKY.length * 20 * 25, `porovnáno ${znaku} znaků mřížek`);

console.log(`\n  Portrét vs. aréna: ${pass} ✅ / ${fail} ❌\n`);
process.exit(fail ? 1 : 0);
