/* rpg-ucitel-teorie.test.cjs — záložka „📖 TEORIE“ v učitelské konzoli (E5 plánu docs/plan-teorie.md). Playwright.
   Učitel z konzole promítne výklad, videa a animace při hodině. Hlídá se, co by se rozbilo tiše:
   (1) rám ukazuje opravdu VYBRANÉ téma (a ve stejné hře se téma přepíná bez znovunačtení — jinak by učitel při
       každém kroku čekal na celou hru), (2) při přepnutí ročníku se načte jiná hra, (3) klávesy ← → F fungují jen
       na záložce Teorie a nepřebijí výběr tématu v seznamu ani šipky v textovém poli, (4) odkaz pro žáky je bez
       projektorového zvětšení, (5) nic se nezapíše do postupu (rám jede v izolovaném režimu), (6) volba přežije
       obnovení stránky, (7) téma změněné UVNITŘ rámu (klávesy, tlačítka Předchozí / Další) se přenese do konzole —
       jinak by výběr a odkaz pro žáky ukazovaly jiné téma, než které je na plátně — a zpráva z jiné hry se přeskočí
       (mise se jmenují stejně v každém ročníku).
   Test se ověřuje sám: sabotáže přepisem ODPOVĚDI SERVERU (soubory se nemění), každá musí shodit aspoň jednu
   kontrolu a každá se musí opravdu uplatnit (jinak by nic nedokazovala). */
'use strict';
const { chromium } = require('playwright');
const { mock, server } = require('./ic-konzole-mock.cjs');
const { SKEN } = require('./kontrast-mer.cjs');   // sdílené měřidlo kontrastu (jedno místo)
const REJ = require('../projects/rpg-teorie-rejstrik.js');
let ok = 0, bad = 0, ticho = false;
const t = (c, m) => { if (c) ok++; else { bad++; if (!ticho) console.log('  ❌ ' + m); else if (process.env.UCITEL_TEORIE_LADENI) console.log('     · (sabotáž) ' + m.slice(0, 150)); } };

const SCENAR = {
  roles: [{ email: 'ucitel@husovaliberec.cz', role: 'teacher' }],
  session: { user: { id: 'u-uc', email: 'ucitel@husovaliberec.cz', user_metadata: { full_name: 'Učitel' } } },
  classes: [], members: [], saves: []
};
const mise = (g) => REJ[g].oblasti.flatMap(o => o.mise);
const ramec = (p) => p.frames().find(f => f.parentFrame() && /rpg-mat-\d\.html/.test(f.url()));
const hodnotaTema = (p) => p.evaluate(() => document.getElementById('th-tema').value);

async function beh(br, base, rychle, jen) {   // jen = 'rozvrzeni': jen rozvržení na třech šířkách (sabotáž CSS)
  const cas = rychle ? 2500 : 12000;
  const otevri = async (volby) => {
    const ctx = await br.newContext(Object.assign({ viewport: { width: 1366, height: 800 } }, volby || {}));
    await ctx.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
    await ctx.addInitScript(mock(SCENAR));
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    const p = await ctx.newPage(), chyby = [];
    if (rychle) p.setDefaultTimeout(3000);
    p.on('pageerror', e => chyby.push(e.message));
    await p.goto(base + '/projects/rpg-ucitel.html');
    await p.waitForFunction(() => !document.getElementById('console').classList.contains('hidden'), null, { timeout: 15000 });
    return { ctx, p, chyby };
  };
  const cekejRamec = async (p, g, mid) => {
    await p.waitForFunction(([g2, m2]) => { const f = document.getElementById('th-iframe'); try { const w = f.contentWindow; return w.location.pathname.endsWith('/rpg-mat-' + g2 + '.html') && w.document.querySelector('#s-learn.active') && w.document.getElementById('teorie-nav') && w.location.search.includes('teorie=' + m2); } catch (e) { return false; } }, [g, mid], { timeout: cas }).catch(() => {});
    await p.waitForTimeout(150);
  };
  const stavRamce = (p) => p.evaluate(() => { const f = document.getElementById('th-iframe'); const w = f.contentWindow; return { url: w.location.pathname.split('/').pop() + w.location.search, proj: w.document.documentElement.classList.contains('projektor'), obsah: (w.document.getElementById('learn-content') || {}).textContent.replace(/\u00A0/g, ' '), znacka: w.__znacka || null }; });

  if (jen !== 'rozvrzeni') { // ── 1) otevření záložky ──
    const { ctx, p, chyby } = await otevri();
    t(await p.$('.tab[data-tab="teorie"]') !== null, 'v konzoli chybí záložka TEORIE');
    await p.click('.tab[data-tab="teorie"]');
    t(await p.evaluate(() => !document.getElementById('t-teorie').classList.contains('hidden') && document.getElementById('t-overview').classList.contains('hidden')), 'záložka Teorie se neukázala nebo zůstal přehled');
    const rocniky = await p.evaluate(() => [...document.querySelectorAll('#th-rocniky button')].map(b => [b.dataset.rocnik, b.getAttribute('aria-pressed')]));
    t(rocniky.length === 7 && rocniky.filter(x => x[1] === 'true').length === 1 && rocniky.find(x => x[1] === 'true')[0] === '8', 'ročníky: ' + JSON.stringify(rocniky));
    const sel = await p.evaluate(() => ({ n: document.querySelectorAll('#th-tema option').length, sk: document.querySelectorAll('#th-tema optgroup').length, v: document.getElementById('th-tema').value }));
    t(sel.n === 21 && sel.sk === REJ[8].oblasti.length && sel.v === mise(8)[0].id, 'výběr tématu: ' + JSON.stringify(sel));
    await cekejRamec(p, 8, mise(8)[0].id);
    let s = await stavRamce(p);
    t(s.url === `rpg-mat-8.html?teorie=${mise(8)[0].id}&projektor=1` && s.proj && s.obsah.includes(mise(8)[0].nazev), 'rám po otevření: ' + JSON.stringify([s.url, s.proj]));
    t(await p.evaluate(() => document.getElementById('th-pred').disabled) === true, 'na prvním tématu má být vypnuté „Předchozí“');
    // ── 2) téma ze seznamu — bez znovunačtení hry ──
    await p.evaluate(() => { document.getElementById('th-iframe').contentWindow.__znacka = 'stejna-stranka'; });
    await p.selectOption('#th-tema', '2-2'); await cekejRamec(p, 8, '2-2');
    s = await stavRamce(p);
    t(s.url === 'rpg-mat-8.html?teorie=2-2&projektor=1' && /Pythagorova/.test(s.obsah), 'po výběru 2-2 rám ukazuje ' + s.url);
    t(s.znacka === 'stejna-stranka', 'přepnutí tématu ve stejné hře znovu načetlo celou hru');
    t(await p.evaluate(() => !!document.getElementById('th-iframe').contentDocument.querySelector('.ra[data-animace="pythagoras"]')), 'v rámu chybí interaktivní kresba Pythagora');
    // ── 3) předchozí a další ──
    await p.click('#th-dalsi'); await cekejRamec(p, 8, '2-3'); s = await stavRamce(p);
    t(/teorie=2-3/.test(s.url) && s.znacka === 'stejna-stranka', 'Další → 2-3, rám ' + s.url);
    await p.click('#th-pred'); await cekejRamec(p, 8, '2-2'); s = await stavRamce(p);
    t(/teorie=2-2/.test(s.url), 'Předchozí → 2-2, rám ' + s.url);
    t(await hodnotaTema(p) === '2-2', 'seznam tématu se po tlačítku nepřepnul');
    // ── 4) klávesy ──
    await p.click('#th-nazev');                                                // fokus mimo pole
    await p.keyboard.press('ArrowRight'); await cekejRamec(p, 8, '2-3'); s = await stavRamce(p);
    t(/teorie=2-3/.test(s.url), '→ na záložce Teorie nepřepnulo téma (' + s.url + ')');
    await p.keyboard.press('ArrowLeft'); await cekejRamec(p, 8, '2-2'); s = await stavRamce(p);
    t(/teorie=2-2/.test(s.url), '← nevrátilo téma (' + s.url + ')');
    await p.keyboard.press('f'); await p.waitForTimeout(300);
    t(await p.evaluate(() => !!document.fullscreenElement && document.fullscreenElement.id === 'th-okno-wrap'), 'F nedalo na celou obrazovku rám s teorií');
    await p.keyboard.press('ArrowRight'); await cekejRamec(p, 8, '2-3');
    t(/teorie=2-3/.test((await stavRamce(p)).url), 'v celé obrazovce šipka nepřepla téma');
    await p.keyboard.press('f'); await p.waitForTimeout(300);
    t(await p.evaluate(() => !document.fullscreenElement), 'druhé F obrazovku nezavřelo');
    // šipka v seznamu patří seznamu: téma se změní nejvýš o 1 a ne dvakrát (naše obsluha pole nechává)
    await p.focus('#th-tema'); const pred = await hodnotaTema(p);
    await p.keyboard.press('ArrowDown'); await p.waitForTimeout(400);
    const po = await hodnotaTema(p);
    const ids = mise(8).map(m => m.id);
    t(Math.abs(ids.indexOf(po) - ids.indexOf(pred)) <= 1, `šipka v seznamu přeskočila ${pred} → ${po}`);
    // šipka v textovém poli (odkaz pro žáky) patří poli: posouvá kurzor, téma se nemění
    await p.focus('#th-odkaz'); const predO = await hodnotaTema(p);
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300);                     // jen JEDNA šipka: dvojice → a ← by se navzájem vyrušila a vadu schovala
    t(await hodnotaTema(p) === predO, 'šipka v poli s odkazem změnila téma na ' + await hodnotaTema(p));
    // ── 5) ročník ──
    await p.click('#th-rocniky button[data-rocnik="3"]'); await cekejRamec(p, 3, mise(3)[0].id); s = await stavRamce(p);
    t(s.url === `rpg-mat-3.html?teorie=${mise(3)[0].id}&projektor=1` && s.proj && s.obsah.includes(mise(3)[0].nazev), 'po přepnutí na 3. ročník rám ukazuje ' + s.url);
    t(s.znacka === null, 'po přepnutí ročníku se hra neznovu nenačetla (zůstala stará značka)');
    // ── 6) odkazy ──
    const o = await p.evaluate(() => ({ nove: document.getElementById('th-nove').getAttribute('href'), odkaz: document.getElementById('th-odkaz').value }));
    t(o.nove === `rpg-mat-3.html?teorie=${mise(3)[0].id}&projektor=1`, 'odkaz „Nové okno“: ' + o.nove);
    t(new RegExp(`^http://127\\.0\\.0\\.1:\\d+/projects/rpg-mat-3\\.html\\?teorie=${mise(3)[0].id}$`).test(o.odkaz), 'odkaz pro žáky: ' + o.odkaz);
    await p.click('#th-kopirovat'); await p.waitForTimeout(300);
    const zprava = await p.evaluate(() => document.getElementById('th-zprava').textContent);
    t(/zkopírovaný|Označeno/.test(zprava), 'po Kopírovat není hláška: „' + zprava + '“');
    // ── 7) téma změněné UVNITŘ rámu se přenese do konzole ──
    const f3 = ramec(p);
    t(!!f3, 'rám 3. ročníku nenalezen');
    if (f3) {
      await f3.evaluate(() => parent.postMessage({ rpgTeorie: 1, mid: '2-3', hra: 'rpg-mat-8.html' }, location.origin));   // opožděná zpráva staré hry
      await p.waitForTimeout(300);
      t(await hodnotaTema(p) === mise(3)[0].id, 'zpráva z JINÉ hry (8. ročník) přepnula téma v konzoli na ' + await hodnotaTema(p));
      await f3.click('#teorie-nav [data-rt="dalsi"]'); await p.waitForTimeout(500);
      const o2 = await p.evaluate(() => ({ v: document.getElementById('th-tema').value, odkaz: document.getElementById('th-odkaz').value, nove: document.getElementById('th-nove').getAttribute('href') }));
      t(o2.v === mise(3)[1].id && o2.odkaz.endsWith('teorie=' + mise(3)[1].id) && o2.nove.includes('teorie=' + mise(3)[1].id), 'téma změněné tlačítkem uvnitř rámu se do konzole nepřeneslo: ' + JSON.stringify(o2));
      await f3.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
      await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500);
      t(await hodnotaTema(p) === mise(3)[2].id, 'téma změněné šipkou uvnitř rámu se do konzole nepřeneslo (' + await hodnotaTema(p) + ')');
    }
    // ── 8) nic se nezapsalo do postupu ──
    t(await p.evaluate(() => ['RPG_MAT_3', 'RPG_MAT_8'].every(k => Storage.prototype.getItem.call(localStorage, k) === null)), 'rám zapsal herní postup do úložiště');
    // ── 9) paměť volby ──
    await p.selectOption('#th-tema', mise(3)[2].id); await p.waitForTimeout(300);
    await p.reload(); await p.waitForFunction(() => !document.getElementById('console').classList.contains('hidden'), null, { timeout: 15000 });
    await p.click('.tab[data-tab="teorie"]');
    const pam = await p.evaluate(() => ({ g: document.querySelector('#th-rocniky [aria-pressed="true"]').dataset.rocnik, m: document.getElementById('th-tema').value }));
    t(pam.g === '3' && pam.m === mise(3)[2].id, 'po obnovení stránky se nezapamatoval ročník a téma: ' + JSON.stringify(pam));
    // ── 10) klávesy mimo záložku Teorie nesmí nic dělat ──
    await p.click('.tab[data-tab="overview"]');
    const pred2 = await hodnotaTema(p);
    await p.click('body', { position: { x: 5, y: 5 } }); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200);
    t(await hodnotaTema(p) === pred2 && await p.evaluate(() => !document.fullscreenElement), 'šipka mimo záložku Teorie změnila téma');
    t(chyby.length === 0, 'JS chyby konzole: ' + chyby.slice(0, 3).join(' | '));
    await ctx.close();
  }
  if (!rychle || jen === 'rozvrzeni') { // ── 11) rozvržení ──
    for (const [dev, w, h] of [['1366×768', 1366, 768], ['1024×768', 1024, 768], ['telefon 390', 390, 800]]) {
      const { ctx, p } = await otevri({ viewport: { width: w, height: h } });
      await p.click('.tab[data-tab="teorie"]'); await cekejRamec(p, 8, mise(8)[0].id);
      const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, vys: Math.round(document.getElementById('th-okno-wrap').getBoundingClientRect().height), sir: Math.round(document.getElementById('th-iframe').getBoundingClientRect().width) }));
      t(m.sw <= m.iw, `[${dev}] konzole s teorií přetéká (${m.sw} > ${m.iw})`);
      t(m.vys >= 420 && m.sir >= Math.min(300, w - 40), `[${dev}] rám je malý: ${m.sir} × ${m.vys}`);
      // na telefonu je .controls sloupec: pevný flex-basis by se stal VÝŠKOU (naměřeno 260 px vysoký výběr tématu)
      const o = await p.evaluate(() => ({
        tema: Math.round(document.getElementById('th-tema').getBoundingClientRect().height),
        odkaz: Math.round(document.getElementById('th-odkaz').getBoundingClientRect().height),
        male: [...document.querySelectorAll('#t-teorie .mini')].filter(b => b.getBoundingClientRect().height < 44).map(b => b.id || b.textContent.trim()),
        radky: new Set([...document.querySelectorAll('#th-rocniky .mini')].map(b => Math.round(b.getBoundingClientRect().top))).size
      }));
      t(o.tema <= 60 && o.odkaz <= 60, `[${dev}] výběr tématu (${o.tema} px) nebo pole s odkazem (${o.odkaz} px) je nesmyslně vysoké`);
      t(o.male.length === 0, `[${dev}] ovládací tlačítka pod 44 px: ${o.male.join(', ')}`);
      t(o.radky === 1, `[${dev}] tlačítka ročníků jsou v ${o.radky} řádcích (mají být v jednom)`);
      // kontrast textu v záložce (sdílené měřidlo kontrast-mer.cjs) a přístupná jména ovládacích prvků
      const k = await p.evaluate(SKEN);
      const spatne = k.nalezy.filter(n => /t-teorie|th-/.test(n.kde));
      t(spatne.length === 0, `[${dev}] text v záložce Teorie pod prahem kontrastu: ${spatne.slice(0, 2).map(n => n.pom + ' : 1 „' + n.txt + '“').join(' | ')}`);
      const bezJmena = await p.evaluate(() => [...document.querySelectorAll('#t-teorie button, #t-teorie select, #t-teorie input, #t-teorie a, #t-teorie iframe')].filter(e => !((e.getAttribute('aria-label') || e.getAttribute('title') || (e.labels && e.labels.length ? e.labels[0].textContent : '') || e.textContent || '').trim())).map(e => e.id || e.tagName));
      t(bezJmena.length === 0, `[${dev}] prvky záložky Teorie bez přístupného jména: ${bezJmena.join(', ')}`);
      await ctx.close();
    }
  }
}

(async () => {
  const srv = await server(), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  await beh(br, base, false);
  srv.close();

  /* Sabotáže: odpověď serveru se přepíše (soubory se nemění); každá musí shodit aspoň jednu kontrolu. */
  const SAB = [
    ['rám se při změně tématu vždy načte znovu', 'rpg-teorie-konzole.js', s => s.replace('w.RPGTeorie.otevriMisi(st.mid); w.scrollTo(0, 0); return;', '')],
    ['odkaz pro žáky nese &projektor=1', 'rpg-teorie-konzole.js', s => s.replace('absolutni(adresa(st.g, st.mid, false))', 'absolutni(adresa(st.g, st.mid, true))')],
    ['klávesy fungují i mimo záložku Teorie', 'rpg-teorie-konzole.js', s => s.replace("if (!panel || panel.classList.contains('hidden')) return;", '')],
    ['šipky přepínají téma i v textovém poli', 'rpg-teorie-konzole.js', s => s.replace("if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;", '')],
    ['po přepnutí ročníku se rám nenačte', 'rpg-teorie-konzole.js', s => s.replace('st.mid = ploche(g)[0].id; vybery(); zobraz(); });', 'st.mid = ploche(g)[0].id; vybery(); });')],
    ['volba se nepamatuje', 'rpg-teorie-konzole.js', s => s.replace("localStorage.setItem(KLIC, st.g + '|' + st.mid)", 'void 0')],
    ['téma změněné v rámu se nepřenese do konzole', 'rpg-teorie-konzole.js', s => s.replace('if (d.mid !== st.mid) { st.mid = d.mid; uloz(); stavTlacitek(); }', '')],
    ['zpráva z jiné hry se přijme', 'rpg-teorie-konzole.js', s => s.replace('d.hra !== R[st.g].hra || ', '')],
    ['F dá celou obrazovku jinému prvku', 'rpg-teorie-konzole.js', s => s.replace("const w = q('th-okno-wrap');", 'const w = document.documentElement;')],
    ['záložka Teorie se po otevření nenaplní', 'rpg-ucitel.html', s => s.replace("if(tab==='teorie'&&window.RPGTeorieKonzole)RPGTeorieKonzole.init();", '')],
    ['výběr tématu má pevný flex-basis (na telefonu 260 px vysoký)', 'rpg-ucitel.html', s => s.replace('<select id="th-tema" aria-label="Téma teorie"></select>', '<select id="th-tema" aria-label="Téma teorie" style="flex:1 1 260px;min-width:0"></select>'), 'rozvrzeni'],
    ['ovládací tlačítka bez minimální výšky', 'rpg-ucitel.html', s => s.replace('#t-teorie .mini{min-height:44px;', '#t-teorie .mini{'), 'rozvrzeni']
  ];
  for (const [popis, soubor, upravit, jen] of SAB) {
    let uplatneno = 0;
    const s = await server({ [soubor]: txt => { const r = upravit(txt); if (r !== txt) uplatneno++; return r; } });
    const ok0 = ok, bad0 = bad; let vyjimka = '';
    ticho = true;
    try { await beh(br, 'http://127.0.0.1:' + s.address().port, true, jen); } catch (e) { vyjimka = String(e.message).slice(0, 60); }
    ticho = false;
    const zachyceno = bad - bad0 + (vyjimka ? 1 : 0);
    ok = ok0; bad = bad0;                                              // kontroly sabotovaného běhu nepatří do výsledku testu
    t(uplatneno > 0, `sabotáž „${popis}“ se aplikovala (přepis uplatněn ${uplatneno}×)`);
    t(zachyceno > 0, `sabotáž „${popis}“ je chycena`);
    s.close();
  }
  console.log(`\n  VÝSLEDEK: ${ok} ✅  /  ${bad} ❌`);
  await br.close();
  process.exit(bad ? 1 : 0);
})();
