/* Zastaralé vzory v testech (20. 12. 2026): řetězce z tests/*.cjs, které byly v souborech projects/ na origin/main a v dnešní
   podobě změněných souborů už nejsou. Typicky vzor sabotáže nebo „starého jádra“, který po úpravě kódu nic nenajde a test pak
   spadne až na CI („sabotáž se neaplikovala“). Stalo se u PR 382: rpg-look a rpg-hrdina-radek nahrazovaly export jádra
   'drawHeroOn, drawHeroSkin, setSkin', který přidáním drawHeroPx zmizel. Pusť před pushem: node tools/zastarale-vzory.cjs
   (porovná jen soubory projects/ změněné proti origin/main; bez nálezu vypíše „žádný zastaralý vzor“). Nález může být i
   NÁHRADNÍ řetězec sabotáže (druhý argument `replace`, např. 'grids: BOSS_SPRITES }') — ten v kódu být nemusí; rozhoduje vzor, který se hledá. */
const fs = require('fs'), cp = require('child_process'), path = require('path'), R = path.join(__dirname, '..');
const zmenene = cp.execFileSync('git', ['diff', '--name-only', 'origin/main', '--', 'projects/'], { cwd: R }).toString().trim().split('\n').filter(Boolean);
const stare = zmenene.map(f => { try { return cp.execFileSync('git', ['show', 'origin/main:' + f], { cwd: R, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch (e) { return ''; } }).join('\n');
const nove = zmenene.map(f => fs.readFileSync(path.join(R, f), 'utf8')).join('\n');
const out = [];
for (const t of fs.readdirSync(path.join(R, 'tests')).filter(f => f.endsWith('.cjs'))) {
  const s = fs.readFileSync(path.join(R, 'tests', t), 'utf8');
  for (const m of s.matchAll(/'((?:[^'\\\n]|\\.){16,})'|"((?:[^"\\\n]|\\.){16,})"|`([^`$\n]{16,})`/g)) {
    const lit = (m[1] || m[2] || m[3]).replace(/\\(['"\\])/g, '$1');
    if (stare.includes(lit) && !nove.includes(lit)) out.push(t + ': ' + lit.slice(0, 110));
  }
}
console.log(out.length ? out.join('\n') : 'žádný zastaralý vzor'); console.log('změněných souborů:', zmenene.length);
