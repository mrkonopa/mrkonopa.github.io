/* ═══════════════════════════════════════════════════════════════════
   KDE SMÍ STÁT PLOVOUCÍ MAZLÍČEK (Vojtův pokyn 21. 12. 2026: „Když jsem na teorii, je tam ten pet, který tam nemá být.
   Překrývá text a je tam pořád, ten má být jen někde.“). Do té doby byl na každé obrazovce kromě věže a uhýbal jen ovládání:
   v teorii 3. i 6. ročníku stál přes text (naměřeno), na mapě přes karty zamčených oblastí.
   Dokazujeme na všech 7 hrách × 4 rozměry (telefon, iPad na výšku, iPad na šířku, počítač):
     1. teorie, oblast, obchod, profil, věž, úvod i režim ?teorie= : není vidět nikdy; v boji taky ne (je v aréně)
     2. široká mapa: stojí v kartě hrdiny a nepřekrývá její text; bublina se ukáže MÍSTO jména, taky přes nic
     3. úzká mapa a trénink: když je vidět, není pod ním žádný text, obrázek ani ovládání; na mapě tabletu i v tréninku vidět je
     4. po návratu z obrazovky, kde být nesmí, se na mapu vrátí; po vypnutí v obchodě v kartě nic nezbude
   Měřidlo nezávisí na kódu mazlíčka: bere obdélníky textu, obrázků a ovládání z rozvržení stránky.
   Čeká se na snímky (hra rozhoduje jednou za 12 snímků), ne na čas.   4 sabotáže (`rpg-wallet.js` se mění při podání).
   ═══════════════════════════════════════════════════════════════════ */
'use strict';
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OK = '/opt/pw-browsers/chromium', EXEC = fs.existsSync(OK) ? OK : undefined;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const ROZMERY = [['telefon', 390, 844], ['iPad na výšku', 820, 1180], ['iPad na šířku', 1180, 820], ['počítač', 1366, 768]];
let pass = 0, fail = 0;
const ok = (n, c, d) => { if (c) { pass++; console.log('  ✅ ' + n); } else { fail++; console.log('  ❌ ' + n + (d ? ' — ' + d : '')); } };

const server = prepis => new Promise(res => { const s = http.createServer((q, r) => {
  const f = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])));
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (prepis && /rpg-wallet\.js$/.test(f)) b = prepis(String(b));
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }).listen(0, () => res(s)); });

const OBRAZOVKY = g => [
  ['mapa', `go('map'); renderMap();`], ['teorie', `startLearn(AREAS[0].missions[0].id);`], ['mapa po teorii', `go('map'); renderMap();`],
  ['oblast', `openArea(AREAS[1].id);`], ['trénink', `go('train'); startTrain(AREAS[3].missions[1].id);`],
  ['trénink po chybě s nápovědou', `const a = document.getElementById('tr-ans'); if (a && a.offsetParent) { a.value = '987654'; trSubmit(); } trHint(); trHint();`],
  ['teorie z tréninku', `startLearn(AREAS[3].missions[1].id);`], ['profil', `go('profile'); renderProfile();`], ['obchod', `go('shop'); renderShop();`],
  ...(g >= 6 ? [['věž', `go('tower'); renderTowerGate();`]] : []), ['boj', `launchBattle(AREAS[2].id, AREAS[2].missions[0].id);`]];
const NIKDY = /^(teorie|oblast|profil|obchod|věž|boj|úvod)/;

const MERIDLO = () => {
  window.__TW_TESTNOW = '2026-05-15T10:00:00'; window.__snimku = 0; (function t() { window.__snimku++; requestAnimationFrame(t); })();
  localStorage.setItem('RPG_HUB_WALLET', JSON.stringify({ credits: 0, cosmetics: { owned: ['pet-jednorozec'], active: { pet: 'pet-jednorozec' } }, settings: { sponkaEnabled: true } }));
  window.__mazlik = () => {
    const el = document.getElementById('rw-sponka'); if (!el) return { je: false, vidi: false };
    const vid = e => { const c = getComputedStyle(e); return c.visibility !== 'hidden' && c.display !== 'none'; };
    const o = { je: true, vidi: vid(el), karta: !!el.closest('#map-hrdina'), pres: [] }; if (!o.vidi) return o;
    const cast = [...el.children].filter(e => vid(e)).map(e => e.getBoundingClientRect()).filter(r => r.width > 2);
    const kryje = q => q.width > 1 && q.height > 1 && cast.some(r => Math.min(r.right, q.right) - Math.max(r.left, q.left) > 3 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 3);
    const jine = '#rw-sponka,#rpg-asg-btn,#rpg-notes-btn,.ach-toast', w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const p = n.parentElement; if (!n.data.trim() || /^(SCRIPT|STYLE)$/.test(p.tagName) || p.closest(jine) || !vid(p)) continue;
      const g = document.createRange(); g.selectNodeContents(n); if ([...g.getClientRects()].some(kryje)) o.pres.push('text „' + n.data.trim().slice(0, 24) + '“'); }
    for (const e of document.querySelectorAll('.screen.active canvas,.screen.active svg,.screen.active button,.screen.active input')) if (!e.closest(jine) && vid(e) && kryje(e.getBoundingClientRect())) o.pres.push('<' + e.tagName.toLowerCase() + '>' + (e.id ? '#' + e.id : ''));
    return o;
  };
};
const ustal = async pg => { const s = await pg.evaluate(() => window.__snimku); await pg.waitForFunction(n => window.__snimku >= n, s + 30, { timeout: 15000 }); };

async function hra(b, base, g, [jr, w, h], f, st) {
  const kde = `g${g} ${jr}`, c = await b.newContext({ viewport: { width: w, height: h } });
  await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort()); await c.addInitScript(MERIDLO);
  const pg = await c.newPage(), chyby = []; pg.on('pageerror', e => chyby.push(e.message.split('\n')[0]));
  await pg.goto(`${base}/projects/rpg-mat-${g}.html`); await pg.waitForFunction(() => typeof startGame === 'function' && document.getElementById('rw-sponka'), null, { timeout: 15000 }); await ustal(pg);
  f(kde + ' / úvod: mazlíček není vidět', !(await pg.evaluate(() => window.__mazlik())).vidi);
  await pg.evaluate(() => { document.getElementById('ni').value = 'Test'; startGame(); S.tutorialDone = true; });
  for (const [jm, kod] of OBRAZOVKY(g)) {
    const e = await pg.evaluate(k => { try { new Function(k)(); return ''; } catch (x) { return x.message; } }, kod);
    if (e) { f(`${kde} / ${jm}: obrazovka se otevře`, false, e); continue; }
    await ustal(pg); const m = await pg.evaluate(() => window.__mazlik()); st.mereni++; if (m.vidi) st.videt++;
    if (NIKDY.test(jm)) { f(`${kde} / ${jm}: mazlíček není vidět`, !m.vidi, m.pres.slice(0, 2).join(', ')); continue; }
    f(`${kde} / ${jm}: mazlíček nic nepřekrývá`, m.pres.length === 0, m.pres.slice(0, 3).join(', '));
    /* Mapa roluje pod přišpendleným mazlíčkem, takže co je pod ním, záleží na posunu: měří se ve všech polohách, kam se dá prstem dojet. */
    if (jm === 'mapa' && w < h) {
      const kam = await pg.evaluate(() => { const m = document.scrollingElement.scrollHeight - innerHeight; return m > 4 ? [1, 2, 3, 4, 5, 6].map(i => Math.round(m * i / 6)) : []; }); st.posunu = (st.posunu || 0) + kam.length;
      for (const y of kam) { await pg.evaluate(v => scrollTo(0, v), y); await ustal(pg); const q = await pg.evaluate(() => window.__mazlik()); f(`${kde} / mapa posunutá o ${y} px: mazlíček nic nepřekrývá`, q.pres.length === 0, q.pres.slice(0, 3).join(', ')); }
      await pg.evaluate(() => scrollTo(0, 0)); await ustal(pg);
    }
    if (/^mapa/.test(jm) && w > h) f(`${kde} / ${jm}: stojí v kartě hrdiny`, m.vidi && m.karta, JSON.stringify(m));
    if (/^mapa/.test(jm) && jr === 'iPad na výšku') f(`${kde} / ${jm}: je vidět ve volném rohu`, m.vidi && !m.karta, JSON.stringify(m));
    if (jm === 'trénink') f(`${kde} / ${jm}: je vidět na volném místě`, m.vidi && !m.karta, JSON.stringify(m));
    if (jm === 'mapa' && w > h) {
      await pg.evaluate(() => document.getElementById('rw-sponka-canvas').click()); await ustal(pg);
      const d = await pg.evaluate(() => ({ bub: getComputedStyle(document.getElementById('rw-sponka-bubble')).display, m: window.__mazlik(), ven: (() => { const r = document.getElementById('rw-sponka-bubble').getBoundingClientRect(), k = document.getElementById('map-hrdina').getBoundingClientRect(); return r.left < k.left || r.right > k.right || r.top < k.top || r.bottom > k.bottom; })() }));
      f(`${kde} / ${jm}: bublina se ukáže v kartě a nic nepřekrývá`, d.bub === 'block' && d.m.pres.length === 0 && !d.ven, JSON.stringify(d));
      await pg.evaluate(() => document.getElementById('rw-sponka-canvas').click()); await ustal(pg);
      f(`${kde} / ${jm}: po zavření bubliny je jméno zpátky`, await pg.evaluate(() => getComputedStyle(document.querySelector('#map-hrdina .mh-jmeno')).visibility === 'visible'));
    }
  }
  if (w > h) {
    await pg.evaluate(() => { go('map'); renderMap(); }); await ustal(pg); await pg.evaluate(() => { document.getElementById('rw-sponka-canvas').click(); }); await ustal(pg);
    await pg.evaluate(() => RPGWallet.deactivate('pet')); await ustal(pg);
    f(`${kde}: po vypnutí mazlíčka v kartě nic nezbude a jméno je vidět`, await pg.evaluate(() => !document.getElementById('rw-sponka') && getComputedStyle(document.querySelector('#map-hrdina .mh-jmeno')).visibility === 'visible'));
  }
  f(kde + ': bez chyb na stránce', chyby.length === 0, chyby.slice(0, 2).join(' | ')); await c.close();
}
async function rezimTeorie(b, base, g, f) {
  const c = await b.newContext({ viewport: { width: 1366, height: 768 } }); await c.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort()); await c.addInitScript(MERIDLO);
  const pg = await c.newPage(); await pg.goto(`${base}/projects/rpg-mat-${g}.html?teorie=1-1`); await pg.waitForFunction(() => document.querySelector('#s-learn.active'), null, { timeout: 15000 }); await ustal(pg);
  f(`g${g} / odkaz ?teorie=1-1: mazlíček není vidět`, !(await pg.evaluate(() => window.__mazlik())).vidi); await c.close();
}

(async () => {
  console.log('\n── Kde smí stát plovoucí mazlíček (7 her × 4 rozměry) ──\n'); const t0 = Date.now();
  const b = await chromium.launch({ executablePath: EXEC }), srv = await server(), base = 'http://localhost:' + srv.address().port, st = { mereni: 0, videt: 0 }; let kontrol = 0; const nalezy = [];
  const f = (n, c, d) => { kontrol++; if (!c) nalezy.push(n + (d ? ' — ' + d : '')); };
  const fronta = []; for (const g of [3, 4, 5, 6, 7, 8, 9]) { for (const r of ROZMERY) fronta.push(() => hra(b, base, g, r, f, st)); fronta.push(() => rezimTeorie(b, base, g, f)); }
  await Promise.all([0, 1, 2].map(async () => { while (fronta.length) { const u = fronta.shift(); try { await u(); } catch (e) { f('výjimka', false, e.message.split('\n')[0]); } } })); srv.close();
  nalezy.slice(0, 20).forEach(n => console.log('  ⚠ ' + n));
  ok(`${kontrol} kontrol bez nálezu (${Math.round((Date.now() - t0) / 1000)} s)`, nalezy.length === 0, nalezy.length + ' nálezů');
  ok(`změřeno ${st.mereni} obrazovek (4 rozměry × (3 × 10 + 4 × 11) = 296), z toho mazlíček vidět na ${st.videt}`, st.mereni === 296 && st.videt >= 70, JSON.stringify(st));
  ok(`mapa změřena i po posunutí: ${st.posunu} poloh`, st.posunu >= 42, 'na telefonu roluje mapa všech 7 her, to je nejméně 7 × 6 poloh');

  console.log('\n── Sabotáže ──'); const ZDROJ = fs.readFileSync(path.join(ROOT, 'projects', 'rpg-wallet.js'), 'utf8');
  for (const [jm, zm, g, r, rx] of [
    ['mazlíček smí i do teorie', s => s.replace("['s-map', 's-train']", "['s-map', 's-train', 's-learn']").replace('if (!skryt && !_spUHrdiny) { try { skryt = _spKryjeObsah(); } catch (e) {} }', ''), 6, ROZMERY[3], /teorie.*není vidět/],
    ['nehlídá, co je pod ním', s => s.replace('if (!skryt && !_spUHrdiny) { try { skryt = _spKryjeObsah(); } catch (e) {} }', ''), 6, ROZMERY[0], /nic nepřekrývá/],
    ['na široké mapě zůstane přišpendlený', s => s.replace("scr === 's-map' ? document.querySelector('#map-hrdina .mh-txt') : null", 'null'), 6, ROZMERY[2], /stojí v kartě hrdiny/],
    ['bublina překryje jméno', s => s.replace("karta.classList.toggle('mluvi', _spBubble.style.display === 'block')", 'void 0'), 6, ROZMERY[2], /bublina se ukáže/]
  ]) {
    ok(`sabotáž „${jm}“ se aplikovala`, zm(ZDROJ) !== ZDROJ); const s = await server(zm), n = [];
    try { await hra(b, 'http://localhost:' + s.address().port, g, r, (t, c) => { if (!c) n.push(t); }, { mereni: 0, videt: 0 }); } catch (e) { n.push('výjimka ' + e.message.split('\n')[0]); } s.close();
    ok(`sabotáž „${jm}“ je chycena`, n.some(t => rx.test(t)), n.slice(0, 2).join(' | ') || 'prošla bez nálezu');
  }
  await b.close(); console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`); process.exit(fail ? 1 : 0);
})();
