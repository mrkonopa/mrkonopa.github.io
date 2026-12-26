// Načtení úloh všech misí ze hry (AREAS v rpg-mat-N.html) i z rozšiřující banky (rpg-tasks-N.js)
// bez prohlížeče: `loadGrade(g)` → [{ mid, name, gen, src }], `gen()` vrátí čerstvě vylosované úlohy.
// Používá audit kvality zadání a kontrola, že teorie mise mluví o tom, na co se mise ptá.
const fs = require('fs'), path = require('path');
const P = f => path.join(__dirname, '..', 'projects', f);
const GRADES = [3, 4, 5, 6, 7, 8, 9];

// ── stuby herních helperů ──
global.ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
global.gcd = function g(a, b) { return b ? g(b, a % b) : Math.abs(a); };
global.cz = n => String(n).replace('.', ',');
global.skl = (n, one, few, many) => n === 1 ? one : (n >= 2 && n <= 4 ? few : many);
global.shuffleArr = a => a;
global.countDiv = () => 1;
// všechny svg* helpery, které se v souborech vyskytnou, stubneme automaticky
(function stubSvg() {
  let src = '';
  for (const g of GRADES) {
    for (const f of ['rpg-mat-' + g + '.html', 'rpg-tasks-' + g + '.js', 'rpg-sprites-' + g + '.js']) {
      if (fs.existsSync(P(f))) src += fs.readFileSync(P(f), 'utf8');
    }
  }
  [...new Set(src.match(/\bsvg[A-Z]\w*/g) || [])].forEach(k => { global[k] = () => '<svg></svg>'; });
})();

/* ── načtení úloh ze hry ───────────────────────────────────────────── */
function loadGrade(g) {
  const items = [];
  const htmlPath = P('rpg-mat-' + g + '.html');
  if (!fs.existsSync(htmlPath)) return items;
  const html = fs.readFileSync(htmlPath, 'utf8');
  const m = html.match(/const AREAS\s*=\s*(\[[\s\S]*?\n\s*\];)/);
  if (!m) return items;
  let AREAS;
  try { AREAS = new Function('return ' + m[1].replace(/;\s*$/, ''))(); } catch (e) { return items; }

  global.window = {};
  const bankPath = P('rpg-tasks-' + g + '.js');
  let EX = {};
  if (fs.existsSync(bankPath)) {
    /* Dřív tu bylo `catch (e) {}`. Když se banka nenačetla (stačí překlep
       v modulu), chyba se spolkla, EX zůstalo prázdné a audit doběhl
       ZELENĚ — jen o desítky tisíc úloh chudší, čehož si nikdo nevšimne.
       Ověřeno naostro: rozbitá banka 5. ročníku ubrala 57 460 úloh a
       výsledek pořád hlásil 11 ✅ / 0 ❌. Rozbitá banka teď shodí audit. */
    try {
      new Function(fs.readFileSync(bankPath, 'utf8'))();
      EX = global.window['RPG_TASK_EXTRA_' + g] || {};
    } catch (e) {
      throw new Error(`banka ${g}. ročníku se nenačetla: ${e.message}`);
    }
    if (!Object.keys(EX).length) {
      throw new Error(`banka ${g}. ročníku je prázdná — kontrola by běžela naprázdno`);
    }
  }
  AREAS.forEach(ar => (ar.missions || []).forEach(mi => {
    items.push({ mid: mi.id, name: mi.name, mname: mi.mname, gen: mi.tasks, src: 'base' });
    if (EX[mi.id]) items.push({ mid: mi.id, name: mi.name, gen: EX[mi.id], src: 'banka' });
  }));
  return items;
}

module.exports = { loadGrade, GRADES };
