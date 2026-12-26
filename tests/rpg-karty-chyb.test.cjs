// Karty „Najdi chybu“ (a „Časté chyby“ v teorii) ve všech sedmi ročnících — čistý Node.
//
// Dítě vybírá ze dvou zápisů ten správný. Do 26. 12. 2026 to šlo poznat bez počítání:
// chybná varianta nesla v závorce vysvětlení („(protože 8 je velké)“, „(zapomenutý přenos)“)
// nebo měla obě strany rovnosti a správná jen výsledek („1 032“). Vadu tvaru mělo 312 z 391 karet.
//   1) žádná varianta neprozrazuje, že je chybná nebo správná (závorka se slovy, „žák“, „protože“,
//      slovo velkými písmeny, ✓/✗);
//   2) obě varianty začínají stejně a mají stejný tvar (šipka v obou, nebo v žádné);
//   3) počítá se: ve správném zápisu platí každá rovnost; je-li chybný zápis celý z čísel, aspoň
//      jedna v něm neplatí. U slovních úloh smí platit („Snědla 120 z 350“ → 350 + 120 = 470 je
//      dobře spočítané, jen se mělo odčítat), tam o chybě rozhoduje sestavení.
// Kontrola se nejdřív ověří na starých kartách, které chytit MUSÍ (jinak by mlčela, i kdyby oslepla).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ❌ ' + m); } };

const PISM = 'A-Za-zÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýž';
const ZKRATKY = new Set(['NSN', 'NSD', 'DPH', 'ABC', 'DEF']);

function tvar(c) {
  const v = [];
  for (const [n, s] of [['chybný', c.wrong], ['správný', c.right]]) {
    for (const z of s.match(/\([^()]*\)/g) || []) if (new RegExp('[' + PISM + ']{3,}').test(z)) v.push(`${n}: závorka se slovy ${z}`);
    if (/žá[kc]|protože|zapom|správn|chybn|špatn|omyl|pozor/i.test(s)) v.push(`${n}: slovo, které prozrazuje`);
    for (const w of s.match(/[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]{3,}/g) || []) if (!ZKRATKY.has(w)) v.push(`${n}: velká písmena ${w}`);
    if (/[✓✗✅❌]/.test(s)) v.push(`${n}: značka`);
  }
  if (c.wrong.split(/\s+/)[0] !== c.right.split(/\s+/)[0]) v.push('varianty začínají jinak');
  if (c.wrong.includes('→') !== c.right.includes('→')) v.push('šipku má jen jedna');
  if (c.wrong.trim() === c.right.trim()) v.push('varianty jsou shodné');
  return v;
}

/* Výraz z čísel: + − × · : / ( ) mocniny ² ³ ⁴ a odmocnina √; mezera v tisících, desetinná čárka,
   smíšené číslo „2 1/3“. Co neumí přečíst celé, vrátí null (a rovnost se nepočítá). */
const JEDNOTKY = /\s*(cm³|cm²|dm³|dm²|m³|m²|mm|cm|dm|km|m|Kč|kg|g|h|min|litrů|litru|litr)$/;
const PREVOD = { mm: ['d', 1], cm: ['d', 10], dm: ['d', 100], m: ['d', 1000], km: ['d', 1e6], 'cm²': ['p', 1], 'dm²': ['p', 100], 'm²': ['p', 1e4],
  'cm³': ['o', 1], 'dm³': ['o', 1000], litr: ['o', 1000], litru: ['o', 1000], 'litrů': ['o', 1000], 'm³': ['o', 1e6], g: ['h', 1], kg: ['h', 1000], min: ['c', 1], h: ['c', 60] };
function cislo(text) {
  let s = text.trim().replace(/\.$/, '');
  const j = (s.match(JEDNOTKY) || [])[1] || '';
  s = s.replace(JEDNOTKY, '').replace(/(\d)[ \u00A0\u202F](?=\d{3}(?!\d))/g, '$1');
  let i = 0;
  const mez = () => { while (s[i] === ' ') i++; };
  const MOC = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4 };
  function clen() {
    mez();
    let x;
    if (s[i] === '(') { i++; x = soucet(); mez(); if (x === null || s[i] !== ')') return null; i++; }
    else if (s[i] === '√') { i++; x = clen(); if (x === null) return null; x = Math.sqrt(x); }
    else if (s[i] === '|') { i++; x = soucet(); mez(); if (x === null || s[i] !== '|') return null; i++; x = Math.abs(x); }
    else {
      const m = /^\d+(,\d+)?/.exec(s.slice(i)); if (!m) return null;
      i += m[0].length; x = Number(m[0].replace(',', '.'));
      const zl = /^ (\d+)\/(\d+)/.exec(s.slice(i)); // smíšené číslo
      const slit = /^\/(\d+)/.exec(s.slice(i));          // „3/5“ bez mezer je jedno číslo („3/5 : 2/7“)
      if (zl && Number.isInteger(x)) { i += zl[0].length; x += zl[1] / zl[2]; }
      else if (slit) { i += slit[0].length; x /= Number(slit[1]); }
    }
    if (s[i] in MOC) { x = Math.pow(x, MOC[s[i]]); i++; }
    if (s[i] === '%') { i++; x /= 100; }
    return x;
  }
  function znam() { mez(); if (s[i] === '−' || s[i] === '-') { i++; const x = clen(); return x === null ? null : -x; } if (s[i] === '+') i++; return clen(); }
  // „12 : 18“ a „12/18“ mají stejnou váhu jako násobení, zleva doprava
  function soucin() { let x = znam(); if (x === null) return null; for (;;) { mez(); const z = s[i]; if (!'×·:/'.includes(z || '#')) return x; if (z === ':' && s[i - 1] !== ' ' && s[i + 1] === ' ') return null; /* „r = 7: 2 · 7“ je dvojtečka, ne dělení */ i++; const y = znam(); if (y === null) return null; x = z === '×' || z === '·' ? x * y : x / y; } }
  function soucet() { let x = soucin(); if (x === null) return null; for (;;) { mez(); const z = s[i]; if (z !== '+' && z !== '−' && z !== '-') return x; i++; const y = soucin(); if (y === null) return null; x = z === '+' ? x + y : x - y; } }
  const x = soucet(); mez();
  return x === null || i < s.length || !Number.isFinite(x) ? null : { x, j };
}
/* Rovnosti ve variantě: [true/false, …]. Rozděluje se na „→“ a „;“, uvnitř na „=“. */
function rovnosti(s) {
  const o = [];
  for (const cast of s.split(/→|;/)) {
    const d = cast.split('=').map(t => cislo(t.replace(/^.*?(?:cm|m|Kč|g):\s/, '')));
    for (let i = 1; i < d.length; i++) {
      const a = d[i - 1], b = d[i];
      if (!a || !b) continue;
      if (a.j && b.j && a.j !== b.j) {                    // převod: „3 dm = 30 cm“
        const p = PREVOD[a.j], q = PREVOD[b.j];
        if (p && q && p[0] === q[0]) o.push(Math.abs(a.x * p[1] - b.x * q[1]) <= 1e-9 * Math.max(1, a.x * p[1]));
        continue;
      }
      if (a.j && !b.j) continue;                          // „5 kg = 90 : 3 · 5“ je zkratka, ne rovnost
      o.push(Math.abs(a.x - b.x) <= 1e-9 * Math.max(1, Math.abs(a.x)));
    }
  }
  return o;
}

const celyZCisel = s => !/→|;/.test(s) && s.includes('=') && s.split('=').every(t => cislo(t));

// ── 0) kontrola vidí: staré karty musí chytit, dobré pustit ──
for (const [wrong, right] of [
  ['480 > 500 (protože 8 je velké)', '480 < 500'],
  ['258 × 4 = 8032 (zapomenutý přenos)', '1 032'],
  ['U „snědla 120“ žák sečte 350 + 120 = 470', '350 − 120 = 230'],
  ['Trojúhelník 6, 8 a 10 cm → O = 14 cm', 'Trojúhelník 6, 8 a 10 cm má obvod 24 cm'],
  ['Obsah je a · b', 'Obsah je VŽDY a · b'],
  ['583 − 247 = 336', '583 − 247 = 336'],
]) ok(tvar({ wrong, right }).length > 0, `kontrola tvaru přehlédla vadnou kartu „${wrong}“ × „${right}“`);
ok(tvar({ wrong: '(a + b)² = a² + b²', right: '(a + b)² = a² + 2ab + b²' }).length === 0, 'kontrola tvaru hlásí dobrou kartu');
ok(rovnosti('583 − 247 = 336')[0] === true && rovnosti('583 − 247 = 344')[0] === false, 'počítání: odčítání');
ok(rovnosti('12 : 4 · 3 = 3 · 3 = 9').join() === 'true,true' && rovnosti('12 : 4 · 3 = 12 : 12 = 1').join() === 'false,true', 'počítání: řetězec a pořadí zleva');
ok(rovnosti('2 1/3 = (2 · 3 + 1)/3 = 7/3').join() === 'true,true', 'počítání: smíšené číslo');
ok(rovnosti('√(3² + 4²) = √25 = 5').join() === 'true,true' && rovnosti('−3² = 9')[0] === false, 'počítání: mocnina a odmocnina');
ok(rovnosti('345 000 + 78 500 = 423 500')[0] === true && rovnosti('0,5 + 0,7 = 0,12')[0] === false, 'počítání: tisíce a desetinná čárka');
ok(rovnosti('3 dm = 30 cm')[0] === true && rovnosti('1 m² = 100 cm²')[0] === false && rovnosti('1,57 m³ = 1 570 litrů')[0] === true, 'počítání: převody jednotek');
ok(rovnosti('x + 2x = 45').length === 0, 'počítání: rovnici s neznámou nechá být');

// ── 1) všechny karty ──
let karet = 0, spocteno = 0, ciselnych = 0, vad = 0;
for (let g = 3; g <= 9; g++) {
  const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, `projects/rpg-learn-${g}.js`), 'utf8'))(w);
  const L = w['RPG_LEARN_' + g]; let n = 0;
  for (const mid of Object.keys(L)) for (const c of L[mid].mistakes || []) {
    n++;
    const v = tvar(c);
    const a = rovnosti(c.wrong), b = rovnosti(c.right);
    if (b.includes(false)) v.push('ve správném zápisu rovnost neplatí');
    if (b.length) spocteno++;
    if (celyZCisel(c.wrong)) { ciselnych++; if (a.length && !a.includes(false)) v.push('v chybném zápisu všechny rovnosti platí'); }
    if (/(^|[^\p{L}])[Žž]á[kc]/u.test(c.why || '')) v.push('vysvětlení mluví o žákovi, ne k němu');
    if (!String(c.why || '').trim()) v.push('chybí vysvětlení');
    if (v.length) { vad++; if (vad <= 15) console.log(`  ❌ ${g}/${mid}: ✗ ${c.wrong}  ✓ ${c.right} — ${v.join('; ')}`); }
  }
  ok(n >= 42, `${g}. ročník: karet jen ${n}`);
  karet += n;
}
ok(vad === 0, `karet s vadou: ${vad}`);
ok(karet >= 391, `zkontrolovaných karet ${karet} (čekám aspoň 391)`);
console.log(`  karet ${karet}, správný zápis dopočítán u ${spocteno}, chybný celý z čísel u ${ciselnych}`);
ok(spocteno >= 130, `dopočítaných správných zápisů jen ${spocteno}`);
ok(ciselnych >= 100, `dopočítaných chybných zápisů jen ${ciselnych}`);

console.log(`\n  Karty „Najdi chybu“: ${pass} ✅  /  ${fail} ❌`);
process.exitCode = fail ? 1 : 0;
