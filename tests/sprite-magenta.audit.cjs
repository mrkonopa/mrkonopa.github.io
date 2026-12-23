// Audit: žádný sprite nesmí vykreslit fallback '#f0f' (chybějící znak v paletě).
// Runtime: mock DOM, projeď všechny bossy (oblasti 1..7, kde má svět bosse po misích, tak všech 21), hrdinovy módy a parťáka,
// nech render() běžet mnoho ticků a hlídej fillStyle === '#f0f'.
const fs = require('fs');
const vm = require('vm');

let failures = [];

function makeEnv(file, uprav) {
  const magenta = [];
  const fills = { n: 0 };
  let rafCb = null;
  const ctx = new Proxy({ canvas: null }, {
    get(t, p) {
      if (p === 'fillStyle') return t._fs;
      if (p === 'imageSmoothingEnabled') return false;
      // všechny kreslicí metody = no-op
      return (...a) => {};
    },
    set(t, p, v) {
      if (p === 'fillStyle') { t._fs = v; fills.n++; if (v === '#f0f') magenta.push(1); }
      else t[p] = v;
      return true;
    }
  });
  function mkEl() {
    const el = {
      style: {}, width: 600, height: 200, clientWidth: 600, isConnected: true,
      id: '', getContext: () => ctx, appendChild() {}, insertBefore() {}, removeChild() {},
      querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, parentNode: null,
    };
    el.parentNode = el; return el;
  }
  const topEl = mkEl();
  const win = {
    devicePixelRatio: 1,
    addEventListener() {}, removeEventListener() {},
    requestAnimationFrame(cb) { rafCb = cb; return 1; },
    cancelAnimationFrame() {},
    performance: { now: () => Date.now() },
  };
  const doc = {
    createElement: () => mkEl(),
    getElementById: () => mkEl(),
    querySelector: () => null,
    documentElement: { classList: { contains: () => false } },
  };
  const sandbox = {
    window: win, document: doc, performance: win.performance,
    requestAnimationFrame: win.requestAnimationFrame,
    cancelAnimationFrame: win.cancelAnimationFrame,
    Math, Date, Object, Array, console, parseInt, parseFloat, String, Number,
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  /* Od fáze 02 je engine 9. ročníku ve sdíleném jádru a soubor ročníku
     je jen popis světa — bez jádra se `window.RPGSprites9` nedefinuje
     vůbec (a to je správně, viz graceful degradation). Načti proto jádro
     napřed, pokud existuje. */
  const jadro = 'projects/rpg-sprite-core.js';
  if (fs.existsSync(jadro)) vm.runInContext(fs.readFileSync(jadro, 'utf8'), sandbox);
  const zdroj = require('./svet-sprity.cjs').zdroj(+file.match(/(\d)\.js$/)[1]);
  vm.runInContext(uprav ? uprav(zdroj) : zdroj, sandbox);
  return { win, topEl, magenta, fills, getRaf: () => rafCb };
}

function projed(n, uprav) {                 // projede všechny kresby ročníku; vrací počty a kresby, které jádro nepoužilo
  const file = `projects/rpg-sprites-${n}.js`;
  const { win, topEl, magenta, fills, getRaf } = makeEnv(file, uprav);
  const API = win['RPGSprites' + n];
  if (!API) return { file, chybi: true };
  API.attach(topEl);
  const cb = getRaf();
  const modes = ['spawn', 'heroAttack', 'bossAttack', 'defeat'], jine = [];
  /* Hodiny musí navázat na čas, který si smyčka zapsala při `attach` (`performance.now()`). Do 22. 12. 2026 začínaly na 0, takže
     „uplynulo 130 ms“ nikdy neplatilo, snímky animace se nepřepínaly a kreslil se pořád jen druhý; první audit neviděl. */
  let t = win.performance.now();
  /* Do 22. 12. 2026 se navíc volalo `API.spawn()` BEZ oblasti, takže se sedmkrát prošel jen boss 1. oblasti.
     Teď se bere každý klíč kresby ('5' = oblast, '5-2' = mise) a ověří se, že ho jádro použilo. */
  for (const klic of Object.keys(API.world().bosses.grids)) {
    const area = +klic[0];
    if (API.setProgress) API.setProgress(area, 0);
    for (const mode of modes) {
      try { if (mode === 'spawn') API.spawn(area, 0, klic); else if (typeof API[mode] === 'function') API[mode](); } catch (e) {}
      if (mode === 'spawn' && String(API.bossKey()) !== klic) jine.push(`${klic} → ${API.bossKey()}`);
      // proběhni ~12 snímků (cyklí tick, prohodí frame fáze)
      for (let f = 0; f < 12; f++) { t += 100; if (cb) cb(t); }
    }
  }
  return { file, magenta, fills, jine };
}

for (const n of [3, 4, 5, 6, 7, 8, 9]) {
  const { file, chybi, magenta, fills, jine } = projed(n);
  if (chybi) { failures.push(`${file}: window.RPGSprites${n} nedefinováno`); continue; }
  if (jine.length) failures.push(`${file}: jádro kreslí jiného bosse, než o kterého si audit řekl (${jine.join(', ')})`);
  /* Pojistka proti planému běhu. Dřív se tu tisklo `7 * modes.length * 12`,
     tedy VYPOČTENÁ konstanta — hlásila „336 snímků" i kdyby se nevykreslil
     jediný pixel (stačilo by, aby se nezaregistrovalo requestAnimationFrame
     nebo aby API[mode] tiše spadlo do prázdného catch).
     Teď se počítají skutečná nastavení fillStyle. Naměřeno 187–300 tis. na
     sadu, podlaha je proto hluboko pod tím — chytá zhroucení, ne kolísání. */
  if (fills.n < 50000) failures.push(`${file}: jen ${fills.n} kreslicích operací — audit běžel skoro naprázdno`);
  if (magenta.length) failures.push(`${file}: ${magenta.length}× fallback '#f0f' (chybějící znak v paletě)`);
  else console.log(`sprites-${n}: OK — žádné magenta pixely (${fills.n} kreslicích operací)`);
}

/* Sabotáže: neznámý znak v PRVNÍM i DRUHÉM snímku bosse mise 5-2 (9. ročník) a v parťákovi. Dřívější podoba auditu je pustila.
   Kresba bosse se skládá až při prvním boji, takže stačí přikreslit ji na konci zdrojáku. */
const vlozQ = (z, od, kolikaty) => { let i = z.indexOf(od); for (let k = 0; k < kolikaty; k++) i = z.indexOf('KK', i + 2); return i < 0 ? z : z.slice(0, i) + 'Q' + z.slice(i + 1); };
const bossQ = snimek => z => z.includes("'5-2': {") ? `${z}\n;{const s=window.RPGBossove.sada(9)['5-2'],k=s.kresli;s.kresli=(g,d)=>{k(g,d);if(d===${snimek})g.box(16,20,19,23,'Q');};}` : z;
for (const [nazev, uprav] of [
  ['1. snímek bosse 5-2', bossQ(0)],
  ['2. snímek bosse 5-2', bossQ(1)],
  ['1. snímek parťáka', z => vlozQ(z, 'const ANDROID = [', 1)],
]) {
  let zmena = false; const r = projed(9, z => { const v = uprav(z); zmena = v !== z; return v; });
  if (!zmena) failures.push(`sabotáž „${nazev}“ se neaplikovala`);
  else if (!r.magenta.length) failures.push(`sabotáž „${nazev}“ audit nechytil`);
}

if (failures.length) { console.error('\nFAIL:\n' + failures.join('\n')); process.exit(1); }
console.log('\nVšech 7 sprite sad čisté — žádný #f0f fallback; 3 sabotáže chyceny.');
