/* ═══════════════════════════════════════════════════════════════════
   KRAJINA SVĚTA POD ÚVODEM, MAPOU A OBLASTÍ (26. 12. 2026, Vojtova volba „všechno postupně“: kolem karet byla na tabletu na šířku přes
   polovinu okna jednobarevná tma). Kreslí ji `pozadiSveta` v rpg-shared.js malířem arény (`krajina` v rpg-sprite-core.js).
   Denní nebe 3. a 4. ročníku je světlé a šedé texty stojí přímo na něm, proto se hlavně měří ČITELNOST ze skutečných bodů plátna:
     1. plátno je vidět, kryje celé okno, leží pod stránkou, nechytá dotyk a jeho bod vychází na celé body displeje
     2. každý text, pod kterým není žádná karta, má proti krajině kontrast ≥ 4,5 (velký ≥ 3); bere se 90. percentil jasu bodů pod textem
     3. oblast má SVOU krajinu (7 oblastí = aspoň 5 různých pláten), mapa krajinu nejdál odemčené oblasti
     4. v boji, teorii, profilu, obchodě a tréninku plátno není; s tématem z obchodu a s ?hd=0 taky ne
     5. plátno stojí: za 40 snímků se nepřekreslí; zamčené karty neprosvítají (průhlednost 1)
   7 her × 4 okna (telefon, tablet na výšku, iPad na šířku, monitor). Sabotáže na konci (server mění soubor při podání).
   ═══════════════════════════════════════════════════════════════════ */
'use strict';
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OK = '/opt/pw-browsers/chromium', EXEC = fs.existsSync(OK) ? OK : undefined;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const OKNA = [['telefon', 390, 844, 2], ['tablet na výšku', 820, 1180, 2], ['iPad na šířku', 1180, 820, 2], ['monitor', 1920, 1080, 1]];
let pass = 0, fail = 0;
const ok = (n, c, d) => { if (c) { pass++; console.log('  ✅ ' + n); } else { fail++; console.log('  ❌ ' + n + (d ? ' — ' + d : '')); } };
const server = zmeny => new Promise(res => { const s = http.createServer((q, r) => {
  const f = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])));
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); for (const [n, uprav] of Object.entries(zmeny || {})) if (n === path.basename(f)) b = uprav(String(b));
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }).listen(0, () => res(s)); });

const POMUCKY = () => {
  window.__TW_TESTNOW = '2026-05-15T10:00:00'; window.__snimku = 0; (function t() { window.__snimku++; requestAnimationFrame(t); })();
  const L = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, jas = p => 0.2126 * L(p[0]) + 0.7152 * L(p[1]) + 0.0722 * L(p[2]);
  const rgba = s => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return [0, 0, 0, 0]; const p = m[1].split(',').map(Number); return [p[0], p[1], p[2], p[3] === undefined ? 1 : p[3]]; };
  window.__pozadi = () => {
    const c = document.getElementById('svet-pozadi'); if (!c || getComputedStyle(c).display === 'none') return null;
    const s = getComputedStyle(c), r = c.getBoundingClientRect(), d = devicePixelRatio, bod = r.width * d / c.width;
    return { z: s.zIndex, dotyk: s.pointerEvents, kryje: r.left <= 0 && r.top <= 0.5 && r.right >= innerWidth - 0.5 && r.bottom >= innerHeight - 0.5, bod, otisk: c.toDataURL().length + '|' + c.toDataURL().slice(-400, -300), barev: new Set(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.filter((v, i) => i % 4 === 0)).size };
  };
  window.__texty = () => {
    const c = document.getElementById('svet-pozadi'), g = c.getContext('2d'), R = c.getBoundingClientRect(), k = c.width / R.width, out = [], scr = document.querySelector('.screen.active');
    const w = document.createTreeWalker(scr, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      const e = n.parentElement; if (!n.data.trim() || !e.getClientRects().length) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      let karta = false, pr = 1; for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); pr *= +s.opacity; if (rgba(s.backgroundColor)[3] > 0.6 || /gradient/.test(s.backgroundImage)) { karta = true; break; } }
      if (karta) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) {
        const x = Math.max(0, Math.floor((q.left - R.left) * k)), y = Math.max(0, Math.floor((q.top - R.top) * k)), W = Math.min(c.width - x, Math.ceil(q.width * k)), H = Math.min(c.height - y, Math.ceil(q.height * k));
        if (q.width < 2 || W < 1 || H < 1 || q.top > innerHeight) continue;
        const d = g.getImageData(x, y, W, H).data, v = []; for (let i = 0; i < d.length; i += 4) v.push(jas([d[i], d[i + 1], d[i + 2]])); v.sort((a, b) => a - b);
        const b = v[Math.floor((v.length - 1) * 0.9)], t = rgba(cs.color), lt = jas(t) * pr + b * (1 - pr), kon = (Math.max(lt, b) + 0.05) / (Math.min(lt, b) + 0.05), px = parseFloat(cs.fontSize), velky = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700);
        out.push({ t: n.data.trim().slice(0, 28), kon: Math.round(kon * 100) / 100, mez: velky ? 3 : 4.5 });
      }
    }
    return out;
  };
};
const ustal = async pg => { const s = await pg.evaluate(() => window.__snimku); await pg.waitForFunction(n => window.__snimku >= n, s + 8, { timeout: 15000 }); };
const HOTOVO = n => `for (const a of AREAS.slice(0, ${n})) a.missions.forEach(m => { for (let q = 0; q < m.tc; q++) S.done[m.id + '-' + q] = 1; }); go('map'); renderMap();`;

async function hra(b, base, g, [jo, w, h, d], f, st, kratce) {
  const kde = `g${g} ${jo}`, c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d });
  await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort()); await c.addInitScript(POMUCKY);
  const pg = await c.newPage(), chyby = []; pg.on('pageerror', e => chyby.push(e.message.split('\n')[0]));
  await pg.goto(`${base}/projects/rpg-mat-${g}.html`); await pg.waitForFunction(() => typeof startGame === 'function' && document.readyState === 'complete', null, { timeout: 20000 }); await ustal(pg);
  const obr = async (jm, kod) => {
    if (kod) await pg.evaluate(k => { new Function(k)(); }, kod); await ustal(pg);
    const p = await pg.evaluate(() => window.__pozadi()); st.obrazovek++;
    f(`${kde} / ${jm}: krajina je vidět, kryje okno, leží pod stránkou a nechytá dotyk`, !!p && p.z === '-1' && p.dotyk === 'none' && p.kryje && p.barev > 6, JSON.stringify(p && { ...p, otisk: 0 })); if (!p) return null;
    f(`${kde} / ${jm}: bod krajiny vychází na celé body displeje`, Math.abs(p.bod - Math.round(p.bod)) < 0.01 && p.bod >= 2, String(p.bod));
    const t = await pg.evaluate(() => window.__texty()), zle = t.filter(x => x.kon < x.mez); st.textu += t.length;
    f(`${kde} / ${jm}: texty přímo na krajině jsou čitelné`, zle.length === 0, zle.slice(0, 3).map(x => `„${x.t}“ ${x.kon} : 1 (mez ${x.mez})`).join(', '));
    return p.otisk;
  };
  await obr('úvod');
  await pg.evaluate(() => { document.getElementById('ni').value = 'Test'; startGame(); S.tutorialDone = true; });
  const m0 = await obr('mapa na začátku', `go('map'); renderMap();`);
  f(`${kde} / mapa: zamčené karty neprosvítají`, await pg.evaluate(async () => { const z = [...document.querySelectorAll('.map-node.locked')]; await Promise.all(z.flatMap(e => e.getAnimations().map(a => a.finished))); return z.length === 6 && z.every(e => getComputedStyle(e).opacity === '1'); }));
  const otisky = []; for (const i of kratce ? [0, 3] : [0, 1, 2, 3, 4, 5, 6]) otisky.push(await obr('oblast ' + (i + 1), `openArea(AREAS[${i}].id);`));
  if (!kratce) f(`${kde}: oblasti mají svou krajinu`, new Set(otisky).size >= 5, new Set(otisky).size + ' různých ze 7');
  else f(`${kde}: oblasti mají svou krajinu`, otisky[0] !== otisky[1]);
  const m3 = await obr('mapa po třech oblastech', HOTOVO(3)); f(`${kde}: mapa se mění s postupem`, m3 !== m0);
  /* stojí: po ustálení se do plátna nekreslí */
  await pg.evaluate(() => { const c = document.getElementById('svet-pozadi'); window.__zapisu = 0; new MutationObserver(z => { window.__zapisu += z.length; }).observe(c, { attributes: true, attributeFilter: ['width', 'height'] }); });
  await ustal(pg); await ustal(pg); await ustal(pg); await ustal(pg); await ustal(pg);
  f(`${kde}: krajina stojí (za 40 snímků se nepřekreslí)`, await pg.evaluate(() => window.__zapisu) === 0);
  for (const [jm, kod] of [['teorie', `startLearn(AREAS[0].missions[0].id);`], ['profil', `go('profile'); renderProfile();`], ['obchod', `go('shop'); renderShop();`], ['trénink', `go('train');`], ['boj', `launchBattle(AREAS[0].id, AREAS[0].missions[0].id);`]]) {
    await pg.evaluate(k => { new Function(k)(); }, kod); await ustal(pg); f(`${kde} / ${jm}: krajina tu není`, await pg.evaluate(() => window.__pozadi()) === null); if (kratce) break;
  }
  f(kde + ': bez chyb na stránce', chyby.length === 0, chyby.slice(0, 2).join(' | ')); await c.close();
}
/* téma z obchodu má přednost a ?hd=0 nechá stránku jednobarevnou */
async function bezKrajiny(b, base, g, f) {
  for (const [jm, q, tema] of [['?hd=0', '?hd=0', ''], ['téma z obchodu', '', 'theme']]) {
    const c = await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 }); await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort()); await c.addInitScript(POMUCKY);
    const pg = await c.newPage(); await pg.goto(`${base}/projects/rpg-mat-${g}.html${q}`); await pg.waitForFunction(() => typeof startGame === 'function' && document.readyState === 'complete', null, { timeout: 20000 });
    await pg.evaluate(t => { document.getElementById('ni').value = 'Test'; startGame(); S.tutorialDone = true; go('map'); renderMap();
      if (t) { RPGTemata.apply(RPGTemata.KEYS[1]); } }, tema); await ustal(pg); await ustal(pg);
    const v = await pg.evaluate(() => ({ p: window.__pozadi(), t: !!document.querySelector('canvas[data-tema]') }));
    f(`g${g} / ${jm}: krajina tu není`, v.p === null && (!tema || v.t), JSON.stringify(v && { t: v.t, p: !!v.p })); await c.close();
  }
}

(async () => {
  console.log('\n── Krajina světa pod úvodem, mapou a oblastí (7 her × 4 okna) ──\n'); const t0 = Date.now();
  const b = await chromium.launch({ executablePath: EXEC }), srv = await server(), adr = s => 'http://localhost:' + s.address().port, st = { obrazovek: 0, textu: 0 }, nalezy = []; let kontrol = 0;
  const f = (n, c, d) => { kontrol++; if (!c) nalezy.push(n + (d ? ' — ' + d : '')); };
  const jen = process.argv.includes('--sabotaze'), fronta = []; if (!jen) for (const g of [3, 4, 5, 6, 7, 8, 9]) { for (const o of OKNA) fronta.push(() => hra(b, adr(srv), g, o, f, st)); fronta.push(() => bezKrajiny(b, adr(srv), g, f)); }
  const beh = async fr => Promise.all([0, 1, 2].map(async () => { while (fr.length) { const u = fr.shift(); try { await u(); } catch (e) { f('výjimka', false, e.message.split('\n')[0]); } } }));
  await beh(fronta); srv.close(); nalezy.slice(0, 20).forEach(n => console.log('  ⚠ ' + n));
  if (!jen) ok(`${kontrol} kontrol bez nálezu (${Math.round((Date.now() - t0) / 1000)} s)`, nalezy.length === 0, nalezy.length + ' nálezů');
  if (!jen) ok(`změřeno ${st.obrazovek} obrazovek (7 × 4 × 10 = 280) a ${st.textu} řádků textu přímo na krajině (název na úvodu; lišta, poznámka a podtitulky mají podklad)`, st.obrazovek === 280 && st.textu >= 56, JSON.stringify(st));

  console.log('\n── Sabotáže ──'); const cti = f0 => fs.readFileSync(path.join(ROOT, 'projects', f0), 'utf8'), SH = 'rpg-shared.js', CSS = 'rpg-siroke.css', J = 'rpg-sprite-core.js';
  const sab = [['krajina bez ztmavení', SH, s => s.replace("g.globalAlpha=a;g.fillStyle='rgb('+bg+')'", "g.globalAlpha=0;g.fillStyle='rgb('+bg+')'"), 3, 2, /čitelné/],
    ['podtitulek úvodu bez štítku', CSS, s => s.replace('margin:10px auto 0;padding:4px 14px 5px;background:var(--bg)', 'margin:10px auto 0;padding:4px 14px 5px'), 3, 2, /úvod: texty/],
    ['oblast nemá svou krajinu', SH, s => s.replace("if(scr==='area'&&typeof curArea!=='undefined'&&curArea)return curArea.id;", ''), 5, 2, /svou krajinu/],
    ['mapa se s postupem nemění', SH, s => s.replace("if(!e.classList.contains('locked'))k=i;", ''), 5, 2, /mění s postupem/],
    ['zamčené karty prosvítají', CSS, s => s.replace('#s-map .map-node.locked{opacity:1;', '#s-map .map-node.locked{'), 5, 2, /neprosvítají/],
    ['krajina i v teorii', SH, s => s.replace('const KDE={intro:1,', 'const KDE={learn:1,intro:1,'), 5, 2, /teorie: krajina tu není/],
    ['krajina nekryje okno', SH, s => s.replace("width:'+cv.width*bod+'px", "width:'+cv.width*bod*.8+'px"), 5, 2, /kryje okno|celé body/],
    ['krajina chytá dotyk', SH, s => s.replace('z-index:-1;pointer-events:none;image-rendering:pixelated;display:block', 'z-index:-1;image-rendering:pixelated;display:block'), 5, 2, /nechytá dotyk/],
    ['překresluje se pořád', SH, s => s.replace('if(cv&&k===klic&&h<=vyska+60&&h>vyska-90)', 'if(!window.__sab){window.__sab=1;setInterval(kresli,50);}if(false)'), 5, 2, /krajina stojí/],
    ['krajina i přes téma', SH, s => s.replace("||document.querySelector('canvas[data-tema]')){schovej()", '){schovej()'), 5, -1, /téma z obchodu/], ['krajina i bez HD', J, s => s.replace('if (cv || !kam || !HD || !BD', 'if (cv || !kam || !BD').replace('(HD ? LW : cv.width)', '(cv ? cv.width : LW)') /* samo o sobě ekvivalentní: šířka mimo HD se čte z plátna boje, které tu není */, 5, -1, /hd=0/]];
  await Promise.all([0, 1, 2].map(async () => { while (sab.length) { const [jm, soubor, zm, g, o, rx] = sab.shift(), puv = cti(soubor); ok(`sabotáž „${jm}“ se aplikovala`, zm(puv) !== puv);
    const s = await server({ [soubor]: zm }), n = [], z = (t, c, d) => { if (!c) n.push(t + (d ? ' — ' + d : '')); };
    try { if (o < 0) await bezKrajiny(b, adr(s), g, z); else await hra(b, adr(s), g, OKNA[o], z, { obrazovek: 0, textu: 0 }, true); } catch (e) { n.push('výjimka ' + e.message.split('\n')[0]); } s.close();
    ok(`sabotáž „${jm}“ je chycena správnou kontrolou`, n.some(t => rx.test(t)), n.slice(0, 2).join(' | ') || 'prošla bez nálezu'); } }));
  await b.close(); console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`); process.exit(fail ? 1 : 0);
})();
