/* rpg-ucitel-hledani.test.cjs — horní lišta „Hledat v teorii“ v učitelské konzoli (H3 + H4 plánu docs/plan-teorie.md). Playwright.
   Učitel v kterékoli záložce napíše slovo, projde se veškerá teorie (jádro rpg-teorie-hledani.js) a vybrané téma se otevře
   k promítání v záložce Teorie; tlačítko „Ukázat dětem“ promítne stránku Teorie, kde děti najdou vše. Hlídá se, co by se rozbilo tiše:
   (1) lišta je vidět v KAŽDÉ záložce, (2) index (≈ 87 kB zabaleno) se nestahuje při otevření konzole, ale až při hledání, a jen jednou,
   (3) výsledky jsou přesně ty, které vrací modul (pořadí, adresy s &projektor=1, počet), (4) klik, Enter i klávesy (/, Ctrl+K, ↓ ↑ Esc),
   (5) výběr otevře PRÁVĚ to téma a hned napoprvé (rám se nenačte dvakrát), konzole ukáže ročník a téma, (6) „Ukázat dětem“ promítne
   teorie.html (s hledáním), odkaz pro žáky je adresa stránky bez projektoru a téma, na které se v rámu klikne, se do konzole přenese,
   (7) nic z dotazu se nevloží jako HTML, (8) rozvržení na telefonu, dotykové plochy a kontrast.
   Test se ověřuje sám: sabotáže přepisem ODPOVĚDI SERVERU (soubory se nemění), každá musí shodit aspoň jednu kontrolu a každá se
   musí opravdu uplatnit (jinak by nic nedokazovala). */
'use strict';
const { chromium } = require('playwright');
const { mock, server } = require('./ic-konzole-mock.cjs');
const { SKEN } = require('./kontrast-mer.cjs');
const REJ = require('../projects/rpg-teorie-rejstrik.js');
const HLEDANI = require('../projects/rpg-teorie-hledani.js').vytvor(REJ);
HLEDANI.nastavIndex(require('../projects/rpg-teorie-index.js'));
let ok = 0, bad = 0, ticho = false;
const t = (c, m) => { if (c) ok++; else { bad++; if (!ticho) console.log('  ❌ ' + m); else if (process.env.UCITEL_HLEDANI_LADENI) console.log('     · (sabotáž) ' + m.slice(0, 150)); } };

const SCENAR = {
  roles: [{ email: 'ucitel@husovaliberec.cz', role: 'teacher' }],
  session: { user: { id: 'u-uc', email: 'ucitel@husovaliberec.cz', user_metadata: { full_name: 'Učitel' } } },
  classes: [], members: [], saves: []
};
const OC = (d, o) => HLEDANI.hledej(d, Object.assign({ limit: 12, blizko: 8 }, o));
const HR = v => v.vysledky.map(x => x.hra + '?teorie=' + encodeURIComponent(x.id) + '&projektor=1');

async function beh(br, base, rychle, jen) {   // jen = 'rozvrzeni': jen telefon (sabotáž CSS)
  const otevri = async (volby) => {
    const ctx = await br.newContext(Object.assign({ viewport: { width: 1366, height: 800 } }, volby || {}));
    await ctx.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
    await ctx.addInitScript(mock(SCENAR));
    const p = await ctx.newPage(), chyby = [], indexReq = [], nacteni = [];
    if (rychle) p.setDefaultTimeout(3000);
    p.on('pageerror', e => chyby.push(e.message));
    p.on('request', r => { if (/rpg-teorie-index\.js/.test(r.url())) indexReq.push(r.url()); });
    p.on('framenavigated', f => { if (f.parentFrame() && /rpg-mat-\d\.html|teorie\.html/.test(f.url())) nacteni.push(f.url().split('/').pop()); });
    await p.goto(base + '/projects/rpg-ucitel.html');
    await p.waitForFunction(() => !document.getElementById('console').classList.contains('hidden'), null, { timeout: 15000 });
    return { ctx, p, chyby, indexReq, nacteni };
  };
  const hv = (p) => p.evaluate(() => {
    const pa = document.querySelector('#th-vysl .th-patka');
    return {
      hrefy: [...document.querySelectorAll('#th-vysl a.th-v')].map(a => a.getAttribute('href')), otevreny: !document.getElementById('th-vysl').hidden,
      stav: document.getElementById('th-stav').textContent, patka: pa ? { t: pa.textContent, h: pa.getAttribute('href') } : null,
      aktivni: document.activeElement.id || document.activeElement.className, img: !!document.querySelector('#th-bar img, #th-stav img'), vstup: document.getElementById('th-hledej').value
    };
  });
  const teorie = (p) => p.evaluate(() => ({
    viditelna: !document.getElementById('t-teorie').classList.contains('hidden'), tab: document.querySelector('.tab.on').dataset.tab,
    tema: document.getElementById('th-tema').value, rocnik: (document.querySelector('#th-rocniky [aria-pressed="true"]') || {}).dataset ? document.querySelector('#th-rocniky [aria-pressed="true"]').dataset.rocnik : null,
    nazev: document.getElementById('th-nazev').textContent, odkaz: document.getElementById('th-odkaz').value, nove: document.getElementById('th-nove').getAttribute('href'),
    zapamatovano: (() => { try { return localStorage.getItem('RPG_UCITEL_TEORIE'); } catch (e) { return null; } })()
  }));
  const cekejRamec = (p, href) => p.waitForFunction(h => { const f = document.getElementById('th-iframe'); try { const w = f.contentWindow; return (w.location.pathname.split('/').pop() + w.location.search) === h && w.document.readyState === 'complete' && (/teorie\.html/.test(h) ? w.document.getElementById('vypis') && w.document.getElementById('vypis').children.length > 0 : !!w.document.querySelector('#s-learn.active')); } catch (e) { return false; } }, href, { timeout: rychle ? 3000 : 12000 });
  const pockej = (p) => p.waitForFunction(() => !/Načítám celý text/.test(document.getElementById('th-stav').textContent), null, { timeout: 6000 }).catch(() => {});

  if (jen !== 'rozvrzeni') {
    const { ctx, p, chyby, indexReq, nacteni } = await otevri();
    // ── 1) index se při otevření nestahuje ──
    const unik = a => a.filter((x, i) => i === 0 || x !== a[i - 1]);        // framenavigated hlásí i history.replaceState hry (stejná adresa podruhé)
    t(indexReq.length === 0, `index teorie se stáhl už při otevření konzole (${indexReq.length}×)`);
    // ── 2) hledání z jiné záložky ──
    await p.click('#th-hledej'); await p.waitForTimeout(400);
    t(indexReq.length === 1, `focus na hledání má stáhnout index právě jednou (${indexReq.length}×)`);
    await p.fill('#th-hledej', 'pythagoras'); await pockej(p); await p.waitForTimeout(100);
    let h = await hv(p), oc = OC('pythagoras');
    t(oc.celkem >= 6 && h.otevreny && h.hrefy.join() === HR(oc).join(), `„pythagoras“: ${h.hrefy.length} výsledků v pořadí modulu (čekáno ${oc.vysledky.length}), seznam otevřený ${h.otevreny}`);
    t(new RegExp('^Nalezeno ' + oc.celkem + ' ').test(h.stav), `stav hledání: „${h.stav}“`);
    t(!!h.patka && h.patka.h === 'teorie.html?hledej=pythagoras' && /Otevřít hledání na stránce Teorie/.test(h.patka.t), `patička seznamu: ${JSON.stringify(h.patka)}`);
    t(indexReq.length === 1, `během psaní se index stáhl ${indexReq.length}×`);
    // ── 3) klik na výsledek: otevře PRÁVĚ to téma v záložce Teorie, napoprvé ──
    const prvni = HR(oc)[0], g1 = oc.vysledky[0].g, m1 = oc.vysledky[0].id;
    await p.click('#th-vysl a.th-v'); await cekejRamec(p, prvni);
    let tt = await teorie(p); h = await hv(p);
    t(tt.viditelna && tt.tab === 'teorie' && tt.tema === m1 && tt.rocnik === g1, `po kliku: záložka ${tt.tab}, téma ${tt.tema}, ročník ${tt.rocnik}, čekáno ${g1}/${m1}`);
    t(tt.zapamatovano === g1 + '|' + m1, `výběr se nezapamatoval: ${tt.zapamatovano}`);
    t(!h.otevreny && /^Otevřeno v záložce Teorie: /.test(h.stav), `seznam se po výběru nezavřel (otevřený ${h.otevreny}, stav „${h.stav}“)`);
    t(unik(nacteni).join() === prvni, `rám se načetl ${unik(nacteni).length}× (${unik(nacteni).join(' → ')}), má se jednou a rovnou na vybrané téma ${prvni}`);
    // ── 1b) lišta je vidět v každé záložce ──
    const taby = await p.$$eval('.tab:not(.hidden)', ts => ts.map(x => x.dataset.tab));
    const bezListy = [];
    for (const tb of taby) {
      await p.click(`.tab[data-tab="${tb}"]`); await p.waitForTimeout(60);
      if (!await p.evaluate(() => { const b = document.getElementById('th-bar'), i = document.getElementById('th-hledej'), r = b.getBoundingClientRect(); return r.width > 300 && r.height > 20 && !i.disabled && getComputedStyle(b).visibility === 'visible'; })) bezListy.push(tb);
    }
    t(taby.length >= 10 && bezListy.length === 0, `lišta s hledáním není vidět v záložkách: ${bezListy.join(', ')} (záložek ${taby.length})`);
    await p.click('.tab[data-tab="overview"]');
    // ── 4) Enter z jiné záložky ──
    await p.click('.tab[data-tab="overview"]');
    await p.fill('#th-hledej', 'zlomky'); await pockej(p); oc = OC('zlomky', { blizko: Number(g1) });
    await p.press('#th-hledej', 'Enter'); await cekejRamec(p, HR(oc)[0]); tt = await teorie(p);
    t(tt.viditelna && tt.tema === oc.vysledky[0].id && tt.rocnik === oc.vysledky[0].g, `Enter otevřel ${tt.rocnik}/${tt.tema}, čekáno ${oc.vysledky[0].g}/${oc.vysledky[0].id}`);
    // ── 5) klávesy ──
    await p.click('.tab[data-tab="classes"]'); await p.click('body', { position: { x: 5, y: 5 } });
    await p.keyboard.press('/'); h = await hv(p);
    t(h.aktivni === 'th-hledej', `klávesa / nezaostřila hledání (aktivní „${h.aktivni}“)`);
    await p.evaluate(() => document.activeElement.blur()); await p.keyboard.press('Control+k'); h = await hv(p);
    t(h.aktivni === 'th-hledej', `Ctrl+K nezaostřilo hledání (aktivní „${h.aktivni}“)`);
    await p.keyboard.press('Escape');                                              // otevřený seznam výsledků překrývá záložky (jako každé rozbalovací menu)
    await p.click('.tab[data-tab="teorie"]'); await p.focus('#th-odkaz'); await p.keyboard.press('/'); h = await hv(p);
    t(h.aktivni === 'th-odkaz', `klávesa / v textovém poli sebrala fokus (aktivní „${h.aktivni}“)`);
    await p.fill('#th-hledej', 'zlomky'); await pockej(p); oc = OC('zlomky', { blizko: Number(tt.rocnik) });
    await p.press('#th-hledej', 'ArrowDown'); h = await hv(p);
    t(h.aktivni === 'th-v', `↓ ze vstupu nepřešlo na první výsledek (aktivní „${h.aktivni}“)`);
    await p.keyboard.press('ArrowDown'); t(await p.evaluate(() => document.activeElement.getAttribute('href')) === HR(oc)[1], '↓ mezi výsledky nešlo na druhý');
    await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp'); h = await hv(p);
    t(h.aktivni === 'th-hledej', `↑ z prvního výsledku se nevrátilo do pole (aktivní „${h.aktivni}“)`);
    await p.keyboard.press('Escape'); h = await hv(p);
    t(!h.otevreny && h.vstup === 'zlomky', `první Esc má jen zavřít seznam (otevřený ${h.otevreny}, vstup „${h.vstup}“)`);
    await p.keyboard.press('Escape'); h = await hv(p);
    t(h.vstup === '' && !h.otevreny, `druhý Esc má smazat hledání (vstup „${h.vstup}“)`);
    await p.fill('#th-hledej', 'xyzzyx'); await pockej(p); h = await hv(p);
    t(!h.otevreny && /Nic nenalezeno/.test(h.stav), `nesmysl: „${h.stav}“, seznam otevřený ${h.otevreny}`);
    await p.fill('#th-hledej', 'pythagoras zzzzqx'); await pockej(p); h = await hv(p);
    t(h.otevreny && /^Žádné téma nemá všechna slova/.test(h.stav), `částečná shoda: „${h.stav}“`);
    // ── 6) Ukázat dětem ──
    await p.fill('#th-hledej', 'zlomky'); await pockej(p);
    await p.click('#th-deti'); await cekejRamec(p, 'teorie.html?hledej=zlomky&projektor=1');
    tt = await teorie(p); h = await hv(p);
    t(tt.tab === 'teorie' && tt.viditelna && /^Stránka Teorie pro děti · hledání „zlomky“$/.test(tt.nazev), `po „Ukázat dětem“: záložka ${tt.tab}, popisek „${tt.nazev}“`);
    t(new RegExp('^http://127\\.0\\.0\\.1:\\d+/projects/teorie\\.html\\?hledej=zlomky$').test(tt.odkaz) && tt.nove === 'teorie.html?hledej=zlomky&projektor=1', `odkaz pro žáky „${tt.odkaz}“, nové okno „${tt.nove}“`);
    t(!h.otevreny && /^Promítá se stránka Teorie pro děti s hledáním „zlomky“\.$/.test(h.stav), `stav po „Ukázat dětem“: „${h.stav}“`);
    const st = await p.evaluate(() => { const w = document.getElementById('th-iframe').contentWindow, d = w.document, kde = d.getElementById('kde'); return { proj: d.documentElement.classList.contains('projektor'), vstup: d.getElementById('hledej').value, vysl: d.querySelectorAll('#vypis a.th-v').length, kde: kde ? { t: kde.textContent, v: getComputedStyle(kde).display } : null, odkazy: [...d.querySelectorAll('#vypis a.th-v')].slice(0, 2).map(a => a.getAttribute('href')) }; });
    t(st.proj && st.vstup === 'zlomky' && st.vysl > 5 && st.odkazy.every(x => x.endsWith('&projektor=1')), `promítnutá stránka: ${JSON.stringify([st.proj, st.vstup, st.vysl, st.odkazy])}`);
    t(!!st.kde && st.kde.v !== 'none' && st.kde.t.includes('127.0.0.1') && st.kde.t.includes('/projects/teorie.html'), `promítnutá stránka nepíše adresu: ${JSON.stringify(st.kde)}`);
    // klik na téma uvnitř promítnuté stránky → rám jde do hry a konzole se srovná
    const f = p.frames().find(x => x.parentFrame() && /teorie\.html/.test(x.url()));
    const cil = st.odkazy[0];
    await Promise.all([f.waitForNavigation({ timeout: 8000 }).catch(() => {}), f.click('#vypis a.th-v')]);
    await cekejRamec(p, cil); await p.waitForTimeout(400); tt = await teorie(p);
    const [, gc, mc] = /rpg-mat-(\d)\.html\?teorie=([0-9]-[0-9])/.exec(cil) || [];
    t(tt.tema === mc && tt.rocnik === gc && !/Stránka Teorie/.test(tt.nazev), `po kliku v promítnuté stránce: téma ${tt.tema} ročník ${tt.rocnik} popisek „${tt.nazev}“, čekáno ${gc}/${mc}`);
    await p.fill('#th-hledej', ''); await p.click('#th-deti'); await cekejRamec(p, 'teorie.html?projektor=1'); tt = await teorie(p);
    t(tt.nazev === 'Stránka Teorie pro děti' && tt.nove === 'teorie.html?projektor=1' && /teorie\.html$/.test(tt.odkaz), `„Ukázat dětem“ bez hledání: „${tt.nazev}“, ${tt.nove}, ${tt.odkaz}`);
    // ── 7) text z dotazu se nevkládá jako HTML ──
    await p.fill('#th-hledej', '<img src=x onerror=alert(1)>'); await p.click('#th-deti'); await p.waitForTimeout(300); h = await hv(p);
    t(!h.img && h.stav.includes('<img src=x onerror=alert(1)>'), `dotaz s HTML se vložil jako prvek (img ${h.img}, stav „${h.stav.slice(0, 80)}“)`);
    t(chyby.length === 0, 'JS chyby konzole: ' + chyby.slice(0, 3).join(' | '));
    await ctx.close();
  }
  if (!rychle || jen === 'rozvrzeni') { // ── 8) telefon: rozvržení, dotykové plochy, kontrast ──
    const { ctx, p } = await otevri({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
    await p.click('#th-hledej'); await p.fill('#th-hledej', 'zlomky'); await pockej(p); await p.waitForTimeout(200);
    const m = await p.evaluate(() => {
      const mal = [...document.querySelectorAll('#th-hledej, #th-deti, #th-vysl a')].filter(e => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height < 44).map(e => e.id || e.className);
      const pr = document.getElementById('th-vysl').getBoundingClientRect();
      return { sw: document.documentElement.scrollWidth, iw: 390, mal, panelL: Math.round(pr.left), panelP: Math.round(pr.right), sirka: 390, vysl: document.querySelectorAll('#th-vysl a.th-v').length };   // šířka telefonu napevno: s isMobile se innerWidth roztáhne na šířku obsahu a přetečení by schoval
    });
    t(m.vysl >= 5 && m.sw <= m.iw, `[telefon 390] lišta s výsledky přetéká (${m.sw} > ${m.iw}), výsledků ${m.vysl}`);
    t(m.panelL >= 0 && m.panelP <= m.sirka, `[telefon 390] seznam výsledků vyčnívá z okna (${m.panelL} … ${m.panelP} z ${m.sirka})`);
    t(m.mal.length === 0, `[telefon 390] dotykové plochy lišty pod 44 px: ${m.mal.join(', ')}`);
    const k = await p.evaluate(SKEN);
    const spatne = k.nalezy.filter(n => /th-/.test(n.kde));
    t(spatne.length === 0, `[telefon 390] text v liště pod prahem kontrastu: ${spatne.slice(0, 2).map(n => n.pom + ' : 1 „' + n.txt + '“').join(' | ')}`);
    const bezJmena = await p.evaluate(() => [...document.querySelectorAll('#th-bar input, #th-bar button, #th-vysl a')].filter(e => !((e.getAttribute('aria-label') || e.getAttribute('title') || (e.labels && e.labels[0] && e.labels[0].textContent) || e.textContent || '').trim())).map(e => e.id || e.className));
    t(bezJmena.length === 0, `[telefon 390] prvky lišty bez přístupného jména: ${bezJmena.join(', ')}`);
    await ctx.close();
  }
}

(async () => {
  const srv = await server(), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  await beh(br, base, false);
  srv.close();

  /* Sabotáže: odpověď serveru se přepíše (soubory se nemění); každá musí shodit aspoň jednu kontrolu. */
  const SAB = [
    ['výběr výsledku neotevře téma', 'rpg-teorie-lista.js', s => s.replace('!k.otevri(klic[0], klic[1])', 'true')],
    ['klávesa / nezaostří hledání', 'rpg-teorie-lista.js', s => s.replace("const lomitko = e.key === '/' && !e.shiftKey && !e.ctrlKey && !e.metaKey;", 'const lomitko = false;')],
    ['Ctrl+K nezaostří hledání', 'rpg-teorie-lista.js', s => s.replace("const ctrlK = (e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K');", 'const ctrlK = false;')],
    ['klávesa / bere fokus i textovému poli', 'rpg-teorie-lista.js', s => s.replace("if (lomitko && (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (c && c.isContentEditable))) return;", '')],
    ['index se stahuje už při otevření konzole', 'rpg-teorie-lista.js', s => s.replace('hl = H && R ? H.vytvor(R) : null;', 'hl = H && R ? H.vytvor(R) : null; if (hl) setTimeout(pripravIndex, 0);')],
    ['Enter neotevře první výsledek', 'rpg-teorie-lista.js', s => s.replace('if (a) { e.preventDefault(); vyber(a); }', 'if (a) { e.preventDefault(); }')],
    ['první Esc rovnou maže hledání', 'rpg-teorie-lista.js', s => s.replace('if (otevrena()) zavri(); else { vstup.value', 'if (false) zavri(); else { vstup.value')],
    ['„Ukázat dětem“ otevře téma místo stránky', 'rpg-teorie-lista.js', s => s.replace('k.ukazStranku(d)', "k.otevri('8', '1-1')")],
    ['dotaz se do stavu vkládá jako HTML', 'rpg-teorie-lista.js', s => s.replace("stavEl.textContent = 'Promítá", "stavEl.innerHTML = 'Promítá")],
    ['odkaz pro žáky nese &projektor=1', 'rpg-teorie-konzole.js', s => s.replace('q(\'th-odkaz\').value = absolutni(adresaStranky(false));', 'q(\'th-odkaz\').value = absolutni(adresaStranky(true));')],
    ['téma kliknuté v promítnuté stránce se do konzole nepřenese', 'rpg-teorie-konzole.js', s => s.replace("if (d && d.rpgTeorie === 1 && st.rezim === 'stranka') {", 'if (false) {')],
    ['promítnutá stránka nepíše svou adresu', 'teorie.html', s => s.replace("html.projektor .kde{display:block}", 'html.projektor .kde{display:none}')],
    ['výsledky mají malé dotykové plochy', 'rpg-ucitel.html', s => s.replace('#th-deti{min-height:44px;', '#th-deti{'), 'rozvrzeni'],
    ['seznam výsledků je širší než okno', 'rpg-ucitel.html', s => s.replace('#th-vysl{position:absolute;left:0;right:0;top:100%;', '#th-vysl{position:absolute;left:0;width:900px;top:100%;'), 'rozvrzeni']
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
})().catch(e => { console.error(e); process.exit(1); });
