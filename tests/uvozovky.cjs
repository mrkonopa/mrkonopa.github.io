/* České uvozovky v textech, které vidí žák nebo učitel: po „ musí přijít “, ne rovná " (ani ”).
   Jedno místo pro všechny testy i pro ruční hledání:  node tests/uvozovky.cjs [soubor …]
   (bez argumentu projde všechny stránky a skripty webu)
   Čte ZDROJÁK (JS i HTML se skripty) a dívá se jen na to, co se může zobrazit: obsah řetězců a šablon v kódu,
   text mezi značkami a textové atributy. Komentáře, regulární výrazy, styly a uvozovky kolem hodnot atributů
   přeskakuje. Kousky jednoho řetězu ('„' + jm + '"') bere za sebou, takže najde i uvozovku zavřenou jinde.
   Proto to není regulární výraz nad souborem: ten nerozezná komentář od textu a '„' + x + '"' nevidí vůbec.
   © Vojtěch Konopa */
'use strict';
const fs = require('fs'), path = require('path');

const PRED_REGEXEM = /(?:^|[=(,;:!&|?{}[+\-*%<>~^]|\b(?:return|typeof|case|in|of|delete|void|throw|new|else|do))$/;

/* Rozebere JS na kousky textu: {i, s, typ, druh} — i = místo v souboru, s = zdrojový zápis bez ohraničení,
   druh = ohraničení (' " nebo `), pokr = kousek šablony, který navazuje na předchozí (za ${…}). */
function kouskyJS(src, od = 0, po = src.length) {
  const out = []; let i = od, pred = '';           // pred = poslední významné znaky před pozicí (rozliší dělení a regex)
  const zapisPred = t => { pred = (pred + t).slice(-24); };
  function sablona() {                              // i stojí ZA ` nebo za } uzavírající ${…}
    let a = i;
    while (i < po) {
      if (src[i] === '\\') { i += 2; continue; }
      if (src[i] === '`') { out.push({ i: a, s: src.slice(a, i), druh: '`', pokr: sablona.pokr }); i++; return true; }
      if (src[i] === '$' && src[i + 1] === '{') { out.push({ i: a, s: src.slice(a, i), druh: '`', pokr: sablona.pokr }); i += 2; return false; }
      i++;
    }
    throw new Error('neuzavřená šablona od znaku ' + a);
  }
  const zasobnik = [];                              // hloubky složených závorek rozdělaných ${…}
  let hl = 0;
  while (i < po) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { while (i < po && src[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { const k = src.indexOf('*/', i + 2); if (k < 0) throw new Error('neuzavřený komentář od znaku ' + i); i = k + 2; continue; }
    if (/\s/.test(c)) { i++; if (/[\w$]$/.test(pred)) pred += ' '; continue; }
    if (c === "'" || c === '"') {
      const a = ++i;
      while (i < po && src[i] !== c) { if (src[i] === '\n') throw new Error('řetězec přes konec řádku od znaku ' + a); i += src[i] === '\\' ? 2 : 1; }
      out.push({ i: a, s: src.slice(a, i), druh: c }); i++; zapisPred('x)'); continue;
    }
    if (c === '`') { i++; sablona.pokr = false; if (sablona()) zapisPred('x)'); else { zasobnik.push(hl); hl = 0; pred = ''; } continue; }
    if (c === '}' && hl === 0 && zasobnik.length) { i++; sablona.pokr = true; if (sablona()) { hl = zasobnik.pop(); zapisPred('x)'); } else pred = ''; continue; }
    if (c === '/' && PRED_REGEXEM.test(pred.trimEnd())) {
      let tr = false; i++;
      while (i < po && (tr || src[i] !== '/')) { if (src[i] === '\n') throw new Error('regex přes konec řádku u znaku ' + i); if (src[i] === '\\') i++; else if (src[i] === '[') tr = true; else if (src[i] === ']') tr = false; i++; }
      i++; while (/[a-z]/.test(src[i] || '')) i++; zapisPred('x)'); continue;
    }
    if (c === '{') hl++; else if (c === '}') hl--;
    zapisPred(c); i++;
  }
  if (zasobnik.length) throw new Error('neuzavřené ${ v šabloně');
  return out;
}

/* HTML: text mezi značkami, textové atributy a obsah <script>. Komentáře a <style> se přeskočí. */
const TEXT_ATR = /^(?:title|alt|placeholder|aria-label|content|label|value|data-[\w-]+|on\w+)$/i;
function kouskyHTML(src) {
  const out = []; let i = 0;
  while (i < src.length) {
    if (src.startsWith('<!--', i)) { const k = src.indexOf('-->', i); i = k < 0 ? src.length : k + 3; continue; }
    const zn = src[i] === '<' && /^<\/?([a-z][\w-]*)|^<!/i.exec(src.slice(i, i + 40));
    if (!zn) { let k = i + 1; while (k < src.length && src[k] !== '<') k++; out.push({ i, s: src.slice(i, k), druh: 'text' }); i = k; continue; }
    const jm = (zn[1] || '').toLowerCase(), otev = src[i + 1] !== '/';
    let k = i + zn[0].length;
    while (k < src.length && src[k] !== '>') {                          // atributy
      const a = /^([^\s"'>/=]+)\s*=\s*(["'])/.exec(src.slice(k, k + 120));
      if (a) { const od = k + a[0].length, po = src.indexOf(a[2], od); if (TEXT_ATR.test(a[1])) out.push({ i: od, s: src.slice(od, po), druh: 'atribut', sam: true }); k = po + 1; }
      else k++;
    }
    i = k + 1;
    if (otev && (jm === 'script' || jm === 'style')) {
      const kon = src.toLowerCase().indexOf('</' + jm, i), ld = /type\s*=\s*["']application\/(?:ld\+)?json/i.test(src.slice(src.lastIndexOf('<', i - 1), i));
      if (jm === 'script' && !ld) out.push(...kouskyJS(src, i, kon));
      i = kon;
    }
  }
  return out;
}

const ZNACKY = new Set('a b i u s p em strong small sub sup span div br hr ul ol li dl dt dd table thead tbody tr td th h1 h2 h3 h4 h5 h6 img svg g path text tspan line rect circle ellipse polygon polyline defs marker use title desc button input label select option optgroup textarea details summary video source iframe canvas code pre kbd mark section header footer main nav article aside figure figcaption form fieldset legend image pattern mask clippath lineargradient radialgradient stop symbol animate filter style'.split(' '));

/* Vrátí {otevreno, zavreno, nalezy, kousku}: zavreno = místa správných “ ve zdrojáku (test je zkouší jednu po druhé rozbít),
   nalezy = [{i, radek, druh, konec, text}], konec = místo špatné uvozovky, kousku = kolik kousků textu se přečetlo. */
function najdi(src, html) {
  const ks = html ? kouskyHTML(src) : kouskyJS(src), nalezy = [], zavreno = [];
  let otevreno = 0, ot = null, znacka = false, uv = '';        // ot = nezavřená „; znacka/uv = jsme uvnitř značky / hodnoty atributu
  const hlas = (druh, o, konec) => nalezy.push({ i: o.i, radek: src.slice(0, o.i).split('\n').length, druh, konec, text: src.slice(o.i, Math.min(konec + 1, o.i + 90)).replace(/\s+/g, ' ') });
  for (const k of ks) {
    if (!k.pokr) { znacka = false; uv = ''; }
    const s = k.s;
    for (let j = 0; j < s.length; j++) {
      const p = k.i + j; let c = s[j], delka = 1;
      if (c === '\\') { const u = /^\\u(201[cde])/i.exec(s.slice(j, j + 6)); if (u) { c = String.fromCharCode(parseInt(u[1], 16)); delka = 6; } else { c = s[j + 1]; delka = 2; } }
      else if (c === '&') { const e = /^&(quot|#34|bdquo|ldquo|rdquo);/.exec(s.slice(j, j + 8)); if (e) { c = { quot: '"', '#34': '"', bdquo: '„', ldquo: '“', rdquo: '”' }[e[1]]; delka = e[0].length; } }
      if (znacka && delka === 1 || znacka && c === '"' && s[j] === '\\' || znacka && c === "'" && s[j] === '\\') {   // uvnitř značky v řetězci
        if (uv) { if (c === uv) uv = ''; }
        else if (c === '"' || c === "'") uv = c;
        else if (c === '>') znacka = false;
        j += delka - 1; continue;
      }
      if (c === '<') { const z = /^<\/?([a-z][\w]*)(?![\w])/i.exec(s.slice(j, j + 20)); if (z && ZNACKY.has(z[1].toLowerCase())) { znacka = true; uv = ''; j += z[0].length - 1; continue; } }
      if (c === '„') { if (ot) hlas('neuzavřená', ot, p); otevreno++; ot = { i: p }; }
      else if (c === '“') { if (ot) zavreno.push(p); ot = null; }
      else if ((c === '"' || c === '”') && ot) { hlas(c === '"' ? 'rovná' : 'anglická', ot, p); ot = null; }
      j += delka - 1;
    }
    if (k.sam && ot && ot.i >= k.i) { hlas('neuzavřená', ot, k.i + s.length); ot = null; }
  }
  if (ot) hlas('neuzavřená', ot, ot.i + 60);
  return { otevreno, zavreno, nalezy, kousku: ks.length };
}
const soubor = f => najdi(fs.readFileSync(f, 'utf8'), /\.html$/.test(f));

/* Soubory, na které se pravidlo vztahuje: všechny stránky a skripty webu. Prochází se složky (žádný ruční seznam), takže nová
   stránka nebo skript se kontroluje sám; vynechá se jen to, co se na webu nezobrazuje, a cizí knihovna. */
const MIMO = new Set(['node_modules', 'vendor', 'tests', 'tools', 'docs']);
function soubory(ROOT = path.join(__dirname, '..')) {
  const out = [];
  (function projdi(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue;
      if (e.isDirectory()) { if (!MIMO.has(e.name)) projdi(path.join(d, e.name)); }
      else if (/\.(?:js|html)$/.test(e.name)) out.push(path.join(d, e.name));
    }
  })(ROOT);
  return out.sort();
}
module.exports = { najdi, soubor, soubory, kouskyJS, kouskyHTML };

if (require.main === module) {
  const co = process.argv.slice(2); let n = 0, o = 0;
  for (const f of (co.length ? co : soubory())) {
    const r = soubor(f); n += r.nalezy.length; o += r.otevreno;
    r.nalezy.forEach(x => console.log(`${path.relative(process.cwd(), f)}:${x.radek}  ${x.druh}  ${x.text}`));
  }
  console.log(`${n} nálezů, ${o} otevřených uvozovek v zobrazovaných textech`);
}
