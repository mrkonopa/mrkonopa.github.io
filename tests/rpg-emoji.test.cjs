/* ═══════════════════════════════════════════════════════════════════
   EMOJI JAKO PIXELOVÉ KRESBY (`projects/rpg-emoji.js`, 25. 12. 2026; Vojta: „převést vše do pixelů“)
   A) kresby: každá se vejde do 14 × 14 (obrys si vezme poslední bod), má jen písmena s barvou, žádné dvě nejsou stejné; jednobarevné jen z písmena z
   B) úplnost: každé emoji napsané ve hrách, sdílených skriptech, hubu, konzoli a teorii je nakreslené — nové se tu přihlásí samo, ne až na iPadu
      (vyjma nepoužitého pole `mon:` a úvodů teorie, kde místo emoji stojí protivník mise)
   C) chování: `textContent`, `innerText` a klik zůstávají, výška řádku se nemění, vstupy, nabídky a SVG se nesahá, text s HTML zůstane textem,
      pružný řádek nedostane mezery navíc, náhrada se nezacyklí; bod kresby má celý počet bodů displeje na 5 hustotách
   D) skutečné obrazovky: 7 her × 14 obrazovek, hub, konzole (všechny záložky) a stránka Teorie — nezbylo ani jedno systémové emoji
   E) skiny v obchodě ukazují hrdinu v pěti různých barvách, úvod každé ze 147 teorií protivníka mise
   F) `round()` s `var()` v CSS smí být jen uvnitř @supports (jinak starší Safari dostane velikost auto)
   G) sabotáže (soubory se mění při podání)
   ⚠️ Jestli kresba dává SMYSL, test nepozná: `node tools/emoji-velke.cjs kam.png`.
   ═══════════════════════════════════════════════════════════════════ */
'use strict';
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), http = require('http'), { mock } = require('./ic-konzole-mock.cjs');
const ROOT = path.join(__dirname, '..'), P = path.join(ROOT, 'projects'), OK = '/opt/pw-browsers/chromium', EXEC = fs.existsSync(OK) ? OK : undefined, HRY = [3, 4, 5, 6, 7, 8, 9];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
let pass = 0, fail = 0;
const ok = (n, c, d) => { if (c) { pass++; console.log('  ✅ ' + n); } else { fail++; console.log('  ❌ ' + n + (d ? ' — ' + d : '')); } };
const server = (prepis = {}) => new Promise(res => { const upravy = Object.entries(prepis), s = http.createServer((q, r) => {
  if (q.url === '/prazdna') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<!doctype html><meta charset="utf-8"><title>x</title><body>'); }
  const f = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0]))); if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); for (const [jmeno, uprav] of upravy) if (jmeno === path.basename(f)) b = uprav(String(b));   // porovnání, ne čtení podle jména (CodeQL)
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }).listen(0, () => res(s)); });
const adr = s => 'http://localhost:' + s.address().port, cti = n => fs.readFileSync(path.join(P, n), 'utf8');
const RX = /(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}])*(?:\u200D\p{Extended_Pictographic}\uFE0F?)*)/gu, holy = z => z.replace(/[\uFE0E\uFE0F]/g, '');
const stranka = async (b, base, o = {}) => { const c = await b.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, hasTouch: true, ...o }); await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  const p = await c.newPage(), chyby = []; p.setDefaultTimeout(12000); p.on('pageerror', e => chyby.push(e.message.split('\n')[0])); return { c, p, chyby }; };

/* ── A) kresby ── */
async function kresby(b, base, f) {
  const { c, p } = await stranka(b, base); await p.goto(base + '/prazdna'); await p.addScriptTag({ url: base + '/projects/rpg-emoji.js' });
  const r = await p.evaluate(() => RPGEmoji.znaky().map(z => ({ z, m: RPGEmoji.mrizka(z), j: RPGEmoji.jednobarevna(z), o: RPGEmoji.obraz(z) }))), B = await p.evaluate(() => Object.keys(RPGEmoji.BARVY));
  const cizi = await p.evaluate(() => ['', 'constructor', '🫠', null, undefined].map(z => RPGEmoji.obraz(z)).filter(Boolean).length), vs = await p.evaluate(() => RPGEmoji.obraz('❤️') === RPGEmoji.obraz('❤')); await c.close();
  const vady = [], otisk = {};
  for (const { z, m, j, o } of r) { if (m.length !== 16 || m.some(x => x.length !== 16)) vady.push(z + ': mřížka není 16 × 16'); const t = m.join(''), zn = new Set(t.replace(/\./g, ''));
    for (const q of zn) if (j ? q !== 'z' : !B.includes(q)) vady.push(`${z}: písmeno „${q}“`); if (!j && !/k/.test(t)) vady.push(z + ': bez obrysu'); if (t.replace(/\./g, '').length < 24) vady.push(z + ': skoro prázdná');
    if (!j && (/[^.k]/.test(m[0] + m[15]) || m.some(x => /[^.k]/.test(x[0] + x[15])))) vady.push(z + ': výplň až na kraj, obrys se nevejde'); if (!/^url\("data:image\/svg/.test(o) || /undefined|NaN/.test(o)) vady.push(z + ': vadná adresa obrázku');
    (otisk[t] = otisk[t] || []).push(z); }
  const stejne = Object.values(otisk).filter(s => s.length > 1).map(s => s.join('')).filter(s => !/^(🔁🔄|✗✖✕|✓✔|⭐★)$/u.test(s));
  f('kresby: každá má celou mřížku, jen známé barvy, obrys a nesahá na kraj', vady.length === 0 && r.length >= 160, r.length + '; ' + vady.slice(0, 5).join(' | '));
  f('kresby: žádné dva různé znaky nemají stejnou kresbu', stejne.length === 0, stejne.join(' ')); f('kresby: cizí znak vrátí prázdno a ❤️ = ❤', cizi === 0 && vs, cizi + ' ' + vs);
  return new Set(r.map(x => x.z));
}
/* ── B) úplnost ── */
function uplnost(znaky, f, cteni = cti) {
  const bezKomentaru = t => { let o = '', i = 0; for (;;) { const a = t.indexOf('<!--', i), b = a < 0 ? -1 : t.indexOf('-->', a + 4); if (b < 0) return o + t.slice(i); o += t.slice(i, a); i = b + 3; } };   // ruční průchod: `replace` komentářů hlásí CodeQL
  const cisty = t => bezKomentaru(t).replace(/\bmon: *'[^']*'/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '').replace(/AREA_NAMES=\{[\s\S]*?\n\};/, '');   // názvy oblastí v konzoli mají obrázek z rpg-ikony.js
  const soubory = fs.readdirSync(P).filter(n => /^rpg-(mat-\d|matematika|ucitel)\.html$|^teorie\.html$|^rpg-(shared|2stupen|wallet|cloud|kosmetika|temata|vitezstvi|mazlicci|tasktypes|teorie[a-z-]*|battle-ui|infocentrum[a-z-]*|animace|konzole-hrdina|learn-\d)\.js$/.test(n) && n !== 'rpg-teorie-index.js');
  const chybi = {}; let n = 0;
  for (const s of soubory) { let t = cisty(cteni(s)); if (/^rpg-learn-\d/.test(s)) t = t.replace(/intro:\s*(['"`])\s*(?:\p{Extended_Pictographic}[\uFE0F\u200D]*)+/gu, 'intro:$1'); for (const m of t.matchAll(RX)) { const z = holy(m[0]); if (/^[©®™]$/.test(z)) continue; n++; if (!znaky.has(z)) (chybi[z] = chybi[z] || new Set()).add(s); } }
  f(`úplnost: všech ${n} emoji v ${soubory.length} souborech je nakreslených`, soubory.length >= 25 && n >= 1300 && !Object.keys(chybi).length, `${soubory.length} souborů, ${n}; ` + Object.entries(chybi).slice(0, 6).map(([z, s]) => z + ' v ' + [...s].join(', ')).join(' | '));
}
/* ── C) chování ── */
async function chovani(b, base, f, st) {
  for (const dpr of [1, 1.25, 1.5, 2, 3]) { const { c, p, chyby } = await stranka(b, base, { deviceScaleFactor: dpr }); await p.goto(base + '/prazdna'); await p.addScriptTag({ url: base + '/projects/rpg-emoji.js' });
    const r = await p.evaluate(async () => { const ceka = () => new Promise(z => setTimeout(z, 30)); let zmen = 0; new MutationObserver(m => { zmen += m.length; }).observe(document.body, { childList: true, subtree: true, characterData: true });
      document.body.innerHTML = '<style>body{font:14px/1.3 monospace}</style><p id="a">Máš ⭐⭐ a 3 ❤️ i 🏴‍☠️.</p><p id="a0">Máš xx a 3 x i x.</p><button id="t" onclick="window.__cil=event.target.id">⭐ Oživit</button><div id="fl" style="display:flex;gap:40px">📖 Teorie k tématu</div><input id="i" value="⭐"><textarea id="ta">⭐</textarea><select id="s"><option>⭐ jedna</option></select><svg width="40" height="20"><text id="sv" y="15">⭐</text></svg><div id="h"></div><p id="vel"><span style="font-size:12px">🔥</span><span style="font-size:17px">🔥</span><span style="font-size:28px">🔥</span><span style="font-size:40px">✓</span></p>';
      document.getElementById('h').textContent = '⭐<img src=x onerror="window.__xss=1">'; await ceka(); const id = x => document.getElementById(x), o = {};
      o.a = id('a').textContent; o.ai = id('a').innerText; o.em = id('a').querySelectorAll('px-em').length; o.vyska = [id('a').getBoundingClientRect().height, id('a0').getBoundingClientRect().height]; o.h = id('h').textContent; o.img = id('h').querySelectorAll('img').length;
      const t = id('t').querySelector('px-em').getBoundingClientRect(); o.pod = document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2).id; o.fl = [id('fl').children.length, id('fl').textContent]; const e = id('fl').querySelector('px-em').getBoundingClientRect(), rg = document.createRange(), zb = (id('fl').querySelector('px-r') || id('fl')).lastChild; rg.setStart(zb, 1); rg.setEnd(zb, 2); o.mez = rg.getBoundingClientRect().left - e.right;
      o.vstupy = [id('i').value, id('ta').value, id('s').innerHTML, id('sv').textContent, document.querySelectorAll('svg px-em,textarea px-em,option px-em').length];
      const cf = id('a').firstChild; cf.data = '🔥 ' + cf.data; await ceka(); o.zmena = id('a').firstElementChild.className; id('a').textContent = '🏆 hotovo'; await ceka(); o.znovu = [id('a').querySelectorAll('px-em').length, id('a').textContent];
      o.vel = [...id('vel').querySelectorAll('px-em')].map(x => { const q = x.getBoundingClientRect(); return [q.width, q.height, parseFloat(getComputedStyle(x).fontSize)]; }); o.dpr = devicePixelRatio; o.zmen = zmen; await ceka(); await ceka(); o.zmen2 = zmen; o.xss = window.__xss; return o; });
    await p.tap('#t'); const cil = await p.evaluate(() => window.__cil), k = `${dpr}×`; st.chovani++;
    f(`${k}: text, čtečka i kopírování beze změny`, r.a === 'Máš ⭐⭐ a 3 ❤️ i 🏴‍☠️.' && r.ai === r.a && r.em === 4, JSON.stringify([r.a, r.ai, r.em])); f(`${k}: výška řádku se nezmění`, Math.abs(r.vyska[0] - r.vyska[1]) < .6, r.vyska.join());
    f(`${k}: ťuknutí na emoji patří tlačítku`, r.pod === 't' && cil === 't', r.pod + ' ' + cil); f(`${k}: pružný řádek zůstane jedna položka`, r.fl[0] === 1 && r.fl[1] === '📖 Teorie k tématu' && r.mez < 14, JSON.stringify([r.fl, r.mez]));
    f(`${k}: vstupy, nabídky a SVG beze změny`, r.vstupy[0] === '⭐' && r.vstupy[1] === '⭐' && r.vstupy[2] === '<option>⭐ jedna</option>' && r.vstupy[3] === '⭐' && r.vstupy[4] === 0, JSON.stringify(r.vstupy)); f(`${k}: HTML v textu zůstane textem`, r.img === 0 && !r.xss && /^⭐<img/.test(r.h), r.h);
    f(`${k}: změněný text se překreslí a náhrada se nezacyklí`, /px-e1f525/.test(r.zmena) && r.znovu[0] === 1 && r.znovu[1] === '🏆 hotovo' && r.zmen < 60 && r.zmen2 === r.zmen, JSON.stringify([r.zmena, r.znovu, r.zmen, r.zmen2]));
    const kriv = r.vel.filter(([w, h, fs]) => { const n = w * r.dpr / 16; return Math.abs(n - Math.round(n)) > .02 || Math.round(n) < 1 || Math.abs(w - h) > .02 || (n > 1.02 && Math.abs(w - 1.2 * fs) > 8 / r.dpr + .1); }); f(`${k}: bod kresby má celý počet bodů displeje (4 velikosti písma)`, r.vel.length === 4 && kriv.length === 0, JSON.stringify(r.vel)); f(k + ': bez chyb', chyby.length === 0, chyby[0]); await c.close(); }
}
/* ── D, E) obrazovky ── */
const ZBYLO = () => { const R = /(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/gu, o = [], w = document.createTreeWalker(document.body, 4); let n; while (n = w.nextNode()) { const e = n.parentElement; if (!e || /^(SCRIPT|STYLE|PX-Z)$/.test(e.tagName) || (e.tagName !== 'OPTION' && !e.getClientRects().length)) continue; for (const m of n.data.matchAll(R)) o.push(m[0] + ' „' + n.data.trim().slice(0, 24) + '“'); }
  for (const e of document.querySelectorAll('[placeholder]')) if (R.test(e.placeholder)) { R.lastIndex = 0; o.push('našeptávač ' + e.placeholder); } return { o, em: [...document.querySelectorAll('px-em')].filter(e => e.getClientRects().length).length }; };
async function hra(b, base, g, f, st) {
  const { c, p, chyby } = await stranka(b, base); await p.addInitScript(() => { window.__TW_TESTNOW = '2026-05-15T10:00:00'; }); await p.goto(`${base}/projects/rpg-mat-${g}.html`); await p.waitForFunction(() => typeof startGame === 'function' && window.RPGEmoji);
  await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });   // nájezd obrazovky zmenšuje rozměry, poměr bodů by neseděl
  const kroky = [['průvodce', () => { document.getElementById('ni').value = 'T'; startGame(); launchBattle(AREAS[0].id, AREAS[0].missions[0].id); }],
    ['mapa', () => { document.querySelectorAll('#tutorial-overlay').forEach(e => e.remove()); S.tutorialDone = true; exitBattle(); S.xp = 187; for (const a of AREAS.slice(0, 2)) for (const m of a.missions) for (let i = 0; i < m.tc; i++) S.done[m.id + '-' + i] = 1; S.inv = [AREAS[0].art.id]; S.streak = { count: 3, last: '' }; S.mastery = { [AREAS[0].missions[0].id]: { score: 12, mastered: true, stars: 1, lastOk: '2026-01-01', starHist: [] } }; S.errs = { [AREAS[2].missions[0].id]: 9 }; if (window.RPGWallet) RPGWallet.earn(9000); saveS(); go('map'); renderMap(); }],
    ['oblast', () => openArea(AREAS[1].id)], ['boj', () => { const ar = AREAS[2], mi = ar.missions.find(m => !m.mc) || ar.missions[0]; launchBattle(ar.id, mi.id); S.items = { hp: 2, freeze: 1, skip: 1 }; BT.items = ['hp', 'freeze', 'skip']; if (window.renderItems) renderItems(); showHint(); }],
    ['trénink', () => { exitBattle(); go('train'); if (window.renderTrainPick) renderTrainPick(); }], ['spojovačka', () => { startTrain(AREAS[3].missions[1].id); trStartMatch(); }], ['profil', () => { go('profile'); renderProfile(); document.querySelectorAll('.pz-vice').forEach(e => e.click()); }]];
  for (const k of ['border', 'badge', 'theme', 'victory', 'skin', 'powerup', 'title']) kroky.push(['obchod ' + k, new Function(`go('shop');if(typeof shopCat==='function')shopCat('${k}');else setShopCat('${k}',document.querySelector('.shop-tab'));`)]);
  let pruh = null; for (const [jm, fn] of kroky) { await p.evaluate(fn); await p.waitForTimeout(60); const z = await p.evaluate(ZBYLO); st.obrazovek++; st.em += z.em; f(`g${g} ${jm}: žádné systémové emoji`, z.o.length === 0 && z.em > 0, z.em + '; ' + z.o.slice(0, 3).join(' | '));
    if (jm === 'mapa') pruh = await p.evaluate(() => [document.getElementById('map-xp2').textContent, document.getElementById('map-xpmax').textContent, document.getElementById('map-xpbar').style.width]);
    if (jm === 'obchod skin') { const s = await p.evaluate(() => { const o = [...document.querySelectorAll('.kos-skin canvas[data-podium]')].map(v => { const d = v.getContext('2d').getImageData(0, 0, v.width, v.height).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7) >>> 0; return h; }); return { n: o.length, ruznych: new Set(o).size }; }); f(`g${g}: pět skinů v obchodě = hrdina v pěti různých barvách`, s.n === 5 && s.ruznych === 5, JSON.stringify(s)); } }
  f(`g${g}: číslo i pruh zkušeností měří totéž (187 XP → 87 / 100)`, pruh && pruh.join() === '87,100,87%', String(pruh));
  const u = await p.evaluate(async () => { const o = []; for (const m of AREAS.flatMap(a => a.missions)) { startLearn(m.id); await 0; const e = document.querySelector('.learn-intro'), v = e && e.querySelector('canvas.li-boss'), q = v && v.getBoundingClientRect(), n = v ? v.width / (q.width || 1) : 0; if (!v || q.width < 40 || q.height < 40 || Math.abs(n - devicePixelRatio) > .02 || /^\s*\p{Extended_Pictographic}/u.test(e.textContent) || e.textContent.trim().length < 30) o.push(m.id); } return { o, n: AREAS.length * 3 }; });
  st.uvodu += u.n - u.o.length; f(`g${g}: úvod všech 21 teorií vypráví protivník mise`, u.n === 21 && u.o.length === 0, u.o.join()); f(`g${g}: bez chyb na stránce`, chyby.length === 0, chyby.slice(0, 2).join(' | ')); await c.close();
}
async function ostatni(b, base, f, st) {
  { const { c, p, chyby } = await stranka(b, base); await p.goto(base + '/projects/rpg-matematika.html'); await p.waitForLoadState('load'); await p.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; })); await p.waitForTimeout(80); const z = await p.evaluate(ZBYLO); st.obrazovek++; f('hub: žádné systémové emoji', z.o.length === 0 && z.em >= 15, z.em + '; ' + z.o.slice(0, 3).join(' | '));
    await p.goto(base + '/projects/teorie.html'); await p.waitForFunction(() => document.querySelectorAll('.oblast').length === 7); const t = await p.evaluate(ZBYLO); st.obrazovek++; f('Teorie: žádné systémové emoji', t.o.length === 0 && t.em >= 3, t.em + '; ' + t.o.slice(0, 3).join(' | ')); f('hub a Teorie: bez chyb', chyby.length === 0, chyby[0]); await c.close(); }
  const uid = '00000000-0000-4000-8000-000000000001', S = { roles: [{ email: 'u@husovaliberec.cz', role: 'teacher' }], session: { user: { id: 'u', email: 'u@husovaliberec.cz', user_metadata: { full_name: 'U' } } }, classes: [{ id: 'c1', name: 'Osmá B', section: 'B', cohort_start_year: new Date().getFullYear() - 2, archived: false }], members: [{ class_id: 'c1', user_id: uid }], vzhled: {}, saves: [{ user_id: uid, game: 'RPG_MAT_8', name: 'H', email: 'z@husovaliberec.cz', full_name: 'Žák', updated_at: new Date().toISOString(), data: { name: 'H', xp: 100, level: 2, attrs: {}, done: { '1-1-0': 1 }, ach: {}, inv: [], errs: { '1-3': 9 }, mastery: {} } }] };
  const { c, p, chyby } = await stranka(b, base, { viewport: { width: 1366, height: 900 }, hasTouch: false }); await c.addInitScript(mock(S)); await p.goto(base + '/projects/rpg-ucitel.html'); await p.waitForFunction(() => !document.getElementById('console').classList.contains('hidden'));
  const zal = await p.evaluate(() => [...document.querySelectorAll('.tab[data-tab]')].filter(t => t.getClientRects().length).map(t => t.dataset.tab)); for (const t of zal) { await p.click(`.tab[data-tab="${t}"]`); await p.waitForTimeout(250); const z = await p.evaluate(ZBYLO); st.obrazovek++; f(`konzole ${t}: žádné systémové emoji`, z.o.length === 0 && z.em >= 5, z.em + '; ' + z.o.slice(0, 3).join(' | ')); }
  f('konzole: prošlo aspoň 12 záložek bez chyb', zal.length >= 12 && chyby.length === 0, zal.length + ' ' + chyby[0]); await c.close();
}
/* ── F) round() jen v @supports ── */
function podpora(f, cteni = cti) {
  const vad = []; let n = 0; for (const s of fs.readdirSync(P).filter(x => /\.(css|html)$/.test(x))) { const t = cteni(s).replace(/\/\*[\s\S]*?\*\//g, ''); for (const m of t.matchAll(/(?<=[{;]\s*)[a-z-]+:round\([^;}]*var\(/g)) { n++; const pred = t.lastIndexOf('@supports (width:round(1px,1px))', m.index), mezi = pred < 0 ? '' : t.slice(pred, m.index); let h = 0; for (const z of mezi) h += z === '{' ? 1 : z === '}' ? -1 : 0; if (pred < 0 || h < 1) vad.push(s + ': ' + m[0]); } }
  f(`round() s var() je v CSS jen uvnitř @supports (${n} deklarací)`, n >= 6 && vad.length === 0, n + '; ' + vad.slice(0, 3).join(' | '));
}
(async () => {
  console.log('\n── Emoji jako pixelové kresby ──\n'); const t0 = Date.now(), b = await chromium.launch({ executablePath: EXEC }), st = { chovani: 0, obrazovek: 0, em: 0, uvodu: 0 }; let kontrol = 0; const nalezy = [];
  const f = (n, c, d) => { kontrol++; if (!c) nalezy.push(n + (d ? ' — ' + d : '')); }, srv = await server(), base = adr(srv), znaky = await kresby(b, base, f); uplnost(znaky, f); podpora(f);
  const fr = [() => chovani(b, base, f, st), () => ostatni(b, base, f, st), ...HRY.map(g => () => hra(b, base, g, f, st))];
  await Promise.all([0, 1, 2].map(async () => { while (fr.length) { const u = fr.shift(); try { await u(); } catch (e) { f('výjimka', false, e.message.split('\n')[0]); } } })); srv.close();
  nalezy.slice(0, 20).forEach(n => console.log('  ⚠ ' + n)); ok(`${kontrol} kontrol bez nálezu (${Math.round((Date.now() - t0) / 1000)} s), nakreslených znaků ${znaky.size}`, nalezy.length === 0, nalezy.length + ' nálezů');
  ok(`prošlo ${st.obrazovek} obrazovek (7 × 14 + hub + Teorie + záložky konzole ≥ 112), na nich ${st.em} pixelových emoji; ${st.uvodu} úvodů teorie s protivníkem; chování na ${st.chovani} hustotách`, st.obrazovek >= 112 && st.em >= 1400 && st.uvodu === 147 && st.chovani === 5, JSON.stringify(st));

  console.log('\n── Sabotáže ──'); const E = 'rpg-emoji.js', SH = 'rpg-shared.js';
  const sab = [
    ['chybí jedna kresba', E, s => s.replace('\n🧪\n', '\n🫠\n'), 'uplnost', /úplnost/],
    ['výplň až na kraj (obrys se nevejde)', E, s => s.replace('\n📐\nb...........\n', '\n📐\nb...........\nb...........\nb...........\nb...........\n'), 'kresby', /nesahá na kraj/],
    ['stříbro a bronz stejně', E, s => s.replace("'🟣': ['🔴', 'rp RP']", "'🟣': ['🔴', 'rp RP'], '🥉': ['🥈']"), 'kresby', /stejnou kresbu/],
    ['znak se z textu ztratí', E, s => s.replace('z.textContent = m[0]; ', ''), 'chovani', /beze změny/],
    ['kresba chytá ťuknutí', E, s => s.replace('pointer-events:none;', ''), 'chovani', /patří tlačítku/],
    ['bez obalu v pružném řádku', E, s => s.replace("f.childNodes.length > 1 && /flex|grid/", "f.childNodes.length > 99 && /flex|grid/"), 'chovani', /jedna položka/],
    ['kresba roztáhne řádek', E, s => s.replace(";margin:calc((1em - ' + V + ')/2) 0}", ";margin:6px 0}"), 'chovani', /výška řádku/],
    ['velikost podle písma, ne podle displeje', E, s => s.replace("const V = 'max(var(--pxe,16px),round(1.2em,var(--pxe,16px)))'", "const V = '1.2em'"), 'chovani', /celý počet bodů/],
    ['nenahrazuje se text přidaný později', E, s => s.replace(/new MutationObserver\(z => \{[^\n]*/, ''), 'hra', /žádné systémové emoji/],
    ['skin v obchodě zase jako emoji', 'rpg-kosmetika.js', s => s.replace("if (cat === 'skin') {", "if (cat === 'skinx') {"), 'hra', /pět skinů/],
    ['všechny skiny ve stejné barvě', 'rpg-kosmetika.js', s => s.replace('m.skin = o.skin;', 'm.skin = undefined;'), 'hra', /pět skinů/],
    ['úvod teorie bez protivníka', SH, s => s.replace("const pt=()=>{let sp=null;", "const pt=()=>{return null;let sp=null;"), 'hra', /protivník mise/],
    ['pruh zkušeností ukazuje součet', 'rpg-mat-5.html', s => s.replace("textContent=S.xp%100;", "textContent=S.xp;"), 'hra', /měří totéž/],
    ['round() mimo @supports', 'rpg-siroke.css', s => s.replace('@supports (width:round(1px,1px)){#s-map .map-node .ik-obl', '@media all{#s-map .map-node .ik-obl'), 'podpora', /@supports/],
    ['emoji v nabídce konzole', 'rpg-ucitel.html', s => s.replace("o.textContent=g.nm;sel", "o.textContent='🎓 '+g.nm;sel"), 'ostatni', /konzole/]
  ];
  await Promise.all([0, 1, 2].map(async () => { while (sab.length) { const [jm, soubor, zm, co, rx] = sab.shift(), puv = cti(soubor); ok(`sabotáž „${jm}“ se aplikovala`, zm(puv) !== puv); const n = [], z = (t, c, d) => { if (!c) n.push(t + ' — ' + d); }, cteni = x => x === soubor ? zm(cti(x)) : cti(x), s = await server({ [soubor]: zm }), zs = { chovani: 0, obrazovek: 0, em: 0, uvodu: 0 };
    try { if (co === 'podpora') podpora(z, cteni); else if (co === 'kresby') await kresby(b, adr(s), z); else if (co === 'uplnost') uplnost(await kresby(b, adr(s), () => {}), z, cteni); else if (co === 'chovani') await chovani(b, adr(s), z, zs); else if (co === 'ostatni') await ostatni(b, adr(s), z, zs); else await hra(b, adr(s), 5, z, zs); } catch (e) { n.push('výjimka ' + e.message.split('\n')[0]); } s.close();
    ok(`sabotáž „${jm}“ je chycena správnou kontrolou`, n.some(t => rx.test(t)), n.slice(0, 2).join(' | ') || 'prošla bez nálezu'); } }));
  await b.close(); console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`); process.exit(fail ? 1 : 0);
})();
