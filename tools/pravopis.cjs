#!/usr/bin/env node
/* Překlepy v českých textech webu — ruční nástroj, v bráně NENÍ (CI nemá slovník).
 *
 *   apt-get install -y hunspell hunspell-cs     (jednou za kontejner)
 *   node tools/pravopis.cjs                     vypíše jen slova, která slovník ani seznam známých nezná
 *   node tools/pravopis.cjs --zapsat            přidá je do tools/pravopis-znama.txt (až po přečtení!)
 *
 * Bere české řetězce (text s háčkem nebo čárkou) ze stránek a skriptů: hry, teorii, úlohy, přijímačky,
 * únikovky, konzoli i cesty. Komentáře a kód vynechá. Nevidí překlep, který je jiné platné slovo.
 * Vzniklo 26. 12. 2026: „Zjednodušti“, „přesunň“, „vybarv uj“ a další (29 míst) žily na ostrém webu,
 * protože všechny audity hlídají matematiku, skloňování a uvozovky, ne pravopis. */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), SEZNAM = path.join(__dirname, 'pravopis-znama.txt');
const HACEK = /[áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/;
const hunspell = (jazyk, slova) => new Set(cp.execFileSync('hunspell', ['-i', 'utf-8', '-d', jazyk, '-l'],
  { input: slova.join('\n'), encoding: 'utf8', maxBuffer: 1e8 }).trim().split('\n').filter(Boolean));

const soubory = cp.execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', '*.html', 'projects/*.js', 'travels/*.js'], { cwd: ROOT, encoding: 'utf8' })
  .trim().split('\n').filter(f => !/vendor\/|teorie-index|teorie-rejstrik/.test(f));
const kde = new Map();
let retezcu = 0;
const bezKoment = (t, re) => t.replace(re, m => m.replace(/[^\n]/g, ' '));
for (const f of soubory) {
  const t = bezKoment(bezKoment(fs.readFileSync(path.join(ROOT, f), 'utf8'), /\/\*[\s\S]*?\*\//g), /<!--[\s\S]*?-->/g);
  t.split('\n').forEach((r, i) => {
    r = r.replace(/(^|[\s;{})])\/\/[^'"`]*$/, '$1');
    const casti = [...r.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`?|>([^<>{}]+)</g)].map(m => m[1] || m[2] || m[3] || m[4] || '');
    if (f.endsWith('.html') && !/[{};=]/.test(r)) casti.push(r);
    for (let s of casti) {
      if (!HACEK.test(s)) continue;
      retezcu++;
      s = s.replace(/\$\{[^}]*\}+/g, '§').replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\\[nrt]/g, ' ').replace(/\\u[0-9a-fA-F]{4}/g, ' ').replace(/https?:\S+/g, ' ');
      for (const m of s.matchAll(/\p{L}+/gu)) {
        const w = m[0], pred = s[m.index - 1] || '', za = s[m.index + w.length] || '';
        if (w.length < 3 || /[§\d_/.@-]/.test(pred) || /[§\d_/@(-]/.test(za)) continue;   // kousek slova u dosazené hodnoty nebo jméno v kódu
        if (!kde.has(w)) kde.set(w, `${f}:${i + 1}  …${s.slice(Math.max(0, m.index - 35), m.index + w.length + 35).trim()}…`);
      }
    }
  });
}
const maly = w => (w === w.toUpperCase() ? w.toLowerCase() : w);
const cs = hunspell('cs_CZ', [...new Set([...kde.keys()].map(maly))]);
const znama = new Set(fs.existsSync(SEZNAM) ? fs.readFileSync(SEZNAM, 'utf8').split(/\s+/).filter(Boolean) : []);
const nova = [...kde.keys()].filter(w => cs.has(maly(w)) && !znama.has(w)).sort((a, b) => a.localeCompare(b, 'cs'));
if (process.argv.includes('--zapsat')) {
  fs.writeFileSync(SEZNAM, [...new Set([...znama, ...nova])].sort((a, b) => a.localeCompare(b, 'cs')).join('\n') + '\n');
  console.log(`přidáno ${nova.length} slov, seznam jich má ${znama.size + nova.length}`);
} else for (const w of nova) console.log(w.padEnd(22) + kde.get(w));
console.log(`\nsouborů ${soubory.length}, českých řetězců ${retezcu}, různých slov ${kde.size}, neznámých ${nova.length}`);
if (retezcu < 10000) { console.error('❌ podezřele málo textů, kontrola neviděla obsah'); process.exitCode = 1; }
