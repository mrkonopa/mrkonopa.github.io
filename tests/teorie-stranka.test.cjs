/* teorie-stranka.test.cjs — stránka „Teorie“ (projects/teorie.html): ročník → témata → výklad. Playwright.
   Stránka je „vyšší obrazovka“ k teorii (E4 plánu docs/plan-teorie.md): student i učitel se dostanou
   k výkladu, videím a animacím bez hry.
   Hlídá se, co se rozbije tiše: seznam se nerozejde s rejstříkem, odkaz míří na platný výklad (a ten se
   skutečně otevře), hledání bez ohledu na diakritiku, zapamatovaný ročník, rozvržení na telefonu a dotykové
   plochy. Odkazy se prochází VŠECHNY (147), ne vzorek.
   Test, který může mlčet, se ověřuje sám: devět sabotáží přepisem ODPOVĚDI SERVERU (soubory se nemění) —
   každá musí shodit aspoň jednu kontrolu a každá se musí opravdu uplatnit (jinak by nic nedokazovala). */
const fs = require('fs'), path = require('path'), http = require('http');
const R = path.join(__dirname, '..');
const { chromium } = require('playwright');
const REJ = require('../projects/rpg-teorie-rejstrik.js');
const HLEDANI = require('../projects/rpg-teorie-hledani.js').vytvor(REJ);          // totéž hledání v Node: stránka musí ukázat přesně to, co modul vrátí
HLEDANI.nastavIndex(require('../projects/rpg-teorie-index.js'));
let ok = 0, bad = 0, ticho = false;
const t = (c, m) => { if (c) ok++; else { bad++; if (!ticho) console.log('  ❌ ' + m); else if (process.env.TEORIE_LADENI) console.log('     · (sabotáž) ' + m.slice(0, 150)); } };   // TEORIE_LADENI=1: ukáže, KTEROU kontrolou je sabotáž chycena
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.mp4': 'video/mp4', '.webmanifest': 'application/json' };
/* prepis: { 'teorie.html': [hledej, nahrad] } — odpověď serveru se přepíše; `s.prepsano` počítá, kolikrát se přepis uplatnil */
function server(prepis) {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      const fp = path.normalize(path.join(R, u));
      if (!fp.startsWith(R) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end('nf'); }
      r.writeHead(200, { 'content-type': mime[path.extname(fp)] || 'application/octet-stream' });
      let pr = null;                                                         // hledání porovnáním (ne čtením klíče podle jména ze síťové adresy)
      if (prepis) for (const [k, v] of Object.entries(prepis)) if (k === path.basename(fp)) pr = v;
      if (pr) { const x = fs.readFileSync(fp, 'utf8'); if (x.includes(pr[0])) s.prepsano++; return r.end(x.replace(pr[0], () => pr[1])); }
      fs.createReadStream(fp).pipe(r);
    });
    s.prepsano = 0;
    s.listen(0, '127.0.0.1', () => res(s));
  });
}
const bez = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const pocet = g => REJ[g].oblasti.reduce((n, o) => n + o.mise.length, 0);
const ZARIZENI = [['počítač 1440', 1440, 900, 0], ['tablet 820', 820, 1180, 1], ['telefon 360', 360, 740, 1]];
const url = '/projects/teorie.html';

async function zarizeni(br, base, [dev, w, h, mob], jen) {   // jen: 'stare' = bez hledání v celé teorii, 'hledani' = jen ono (rychlejší sabotáže); bez ní všechno
  const ctx = await br.newContext({ viewport: { width: w, height: h }, isMobile: !!mob, hasTouch: !!mob });
  await ctx.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const pg = await ctx.newPage();
  const chyby = []; pg.on('pageerror', e => chyby.push(String(e.message).slice(0, 140)));
  const indexReq = []; pg.on('request', r => { if (/rpg-teorie-index\.js/.test(r.url())) indexReq.push(r.url()); });
  const klik = async sel => { const e = await pg.waitForSelector(sel, { state: 'visible', timeout: 3000 }).catch(() => null); if (!e) { t(false, `[${dev}] prvek „${sel}“ není vidět`); return false; } await e.scrollIntoViewIfNeeded(); const b = await e.boundingBox(); if (mob) await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await pg.waitForTimeout(150); return true; };
  const stav = () => pg.evaluate(() => ({
    zmacknuty: [...document.querySelectorAll('#rocniky button[aria-pressed="true"]')].map(b => b.dataset.rocnik),
    odkazy: [...document.querySelectorAll('#vypis a.tema')].map(a => ({ h: a.getAttribute('href'), nm: a.querySelector('.nm').textContent, zn: [...a.querySelectorAll('.zn')].map(z => z.textContent) })),
    oblasti: document.querySelectorAll('#vypis .oblast').length, skupiny: [...document.querySelectorAll('#vypis .skup')].map(e => e.textContent),
    stav: document.getElementById('stav').textContent, hash: location.hash,
    sw: document.documentElement.scrollWidth, iw: window.innerWidth
  }));
  let s;
  if (jen !== 'hledani') {
  await pg.goto(base + url + '#8'); await pg.waitForTimeout(300);
  s = await stav();
  t(s.zmacknuty.length === 1 && s.zmacknuty[0] === '8', `[${dev}] #8: zmáčknutý ročník ${JSON.stringify(s.zmacknuty)}`);
  t(s.odkazy.length === pocet(8) && s.oblasti === REJ[8].oblasti.length, `[${dev}] 8. ročník: ${s.odkazy.length} témat v ${s.oblasti} oblastech, rejstřík ${pocet(8)} v ${REJ[8].oblasti.length}`);
  t(s.odkazy.length > 0 && s.odkazy[0].h === 'rpg-mat-8.html?teorie=1-1', `[${dev}] první odkaz ${s.odkazy.length ? s.odkazy[0].h : 'žádný'}`);
  const pyth = s.odkazy.find(a => a.h.endsWith('teorie=2-2'));
  t(pyth && ['interaktivní', 'animace', 'video'].every(z => pyth.zn.includes(z)), `[${dev}] 2-2 má mít značky interaktivní, animace, video: ${JSON.stringify(pyth && pyth.zn)}`);
  t(/8\. ročník · Matematická akademie · \d+ témat/.test(s.stav), `[${dev}] stav: „${s.stav}“`);
  t(s.sw <= s.iw, `[${dev}] vodorovné přetečení ${s.sw} > ${s.iw}`);
  // ── všechny ročníky: počty, platné odkazy ──
  let vsechny = 0;
  for (const g of [3, 4, 5, 6, 7, 8, 9]) {
    await klik(`#rocniky button[data-rocnik="${g}"]`); s = await stav();
    t(s.zmacknuty.join() === String(g) && s.hash === '#' + g, `[${dev}] ročník ${g}: zmáčknuto ${s.zmacknuty}, hash ${s.hash}`);
    t(s.odkazy.length === pocet(g), `[${dev}] ročník ${g}: ${s.odkazy.length} témat, rejstřík ${pocet(g)}`);
    const spatne = s.odkazy.filter(a => !new RegExp('^rpg-mat-' + g + '\\.html\\?teorie=[0-9]-[0-9]$').test(a.h) || !fs.existsSync(path.join(R, 'projects', a.h.split('?')[0])));
    t(spatne.length === 0, `[${dev}] ročník ${g}: neplatné odkazy ${JSON.stringify(spatne.slice(0, 2))}`);
    t(new Set(s.odkazy.map(a => a.h)).size === s.odkazy.length, `[${dev}] ročník ${g}: opakující se odkazy`);
    t(s.sw <= s.iw, `[${dev}] ročník ${g}: vodorovné přetečení ${s.sw} > ${s.iw}`);
    vsechny += s.odkazy.length;
  }
  t(vsechny === 147, `[${dev}] součet témat ${vsechny}, čekáno 147`);
  // ── zapamatovaný ročník (bez hashe) ──
  await pg.goto(base + url); await pg.waitForTimeout(250); s = await stav();
  t(s.zmacknuty.join() === '9', `[${dev}] po návratu bez #: ročník ${s.zmacknuty} (poslední zvolený 9)`);
  }
  if (jen !== 'stare') {
  // ── hledání v celé teorii (fulltext, modul rpg-teorie-hledani.js) ──
  const hv = () => pg.evaluate(() => ({
    hrefy: [...document.querySelectorAll('#vypis a.th-v')].map(a => a.getAttribute('href')),
    marks: document.querySelectorAll('#vypis a.th-v mark').length, dalsi: !!document.querySelector('#vypis .dalsi'),
    stav: document.getElementById('stav').textContent, vstup: document.getElementById('hledej').value,
    url: location.pathname.split('/').pop() + location.search + location.hash,
    chipy: [...document.querySelectorAll('#filtr button')].map(b => ({ t: b.textContent, p: b.getAttribute('aria-pressed') })),
    rocniky: !document.getElementById('rocniky').hidden, filtr: !document.getElementById('filtr').hidden, priklady: !document.getElementById('priklady').hidden,
    aktivni: document.activeElement.id || document.activeElement.className, img: !!document.querySelector('#vypis img, #stav img'),
    sw: document.documentElement.scrollWidth, iw: window.innerWidth
  }));
  const pockej = () => pg.waitForFunction(() => !/Načítám celý text/.test(document.getElementById('stav').textContent), null, { timeout: 6000 }).catch(() => {});
  const OC = (d, o) => HLEDANI.hledej(d, Object.assign({ limit: 200, blizko: 8 }, o)).vysledky;
  const HR = v => v.map(x => x.hra + '?teorie=' + encodeURIComponent(x.id));
  const pocetG = v => { const m = {}; v.forEach(x => { m[x.g] = (m[x.g] || 0) + 1; }); return m; };
  indexReq.length = 0;
  await pg.goto(base + url + '#8'); await pg.waitForTimeout(300);
  t(indexReq.length === 0, `[${dev}] index teorie se stáhl už při otevření stránky (${indexReq.length}×) — má se stahovat až při hledání`);
  t(await pg.evaluate(() => !document.getElementById('priklady').hidden && document.querySelectorAll('#priklady button').length >= 5), `[${dev}] bez hledání chybí nabídka „Zkus hledat“`);
  await pg.focus('#hledej'); await pg.waitForTimeout(500);
  t(indexReq.length === 1, `[${dev}] focus na hledání má stáhnout index právě jednou (${indexReq.length}×)`);
  await pg.fill('#hledej', 'Pythagor'); await pockej(); await pg.waitForTimeout(100);
  let hh = await hv(); let oc = OC('Pythagor');
  t(oc.length >= 6 && hh.hrefy.join() === HR(oc).slice(0, 40).join(), `[${dev}] „Pythagor“: ${hh.hrefy.length} výsledků ve stejném pořadí jako v modulu (čekáno ${oc.length})`);
  t(new RegExp('^Nalezeno ' + oc.length + ' ').test(hh.stav) && !hh.rocniky && hh.filtr && !hh.priklady && hh.marks >= 3, `[${dev}] „Pythagor“: stav „${hh.stav}“, ročníky skryté ${!hh.rocniky}, filtr ${hh.filtr}, zvýraznění ${hh.marks}`);
  const cg = pocetG(oc);
  t(hh.chipy.length === 8 && /^Vše/.test(hh.chipy[0].t) && hh.chipy[0].t === 'Vše' + oc.length && [3, 4, 5, 6, 7, 8, 9].every((g, i) => hh.chipy[i + 1].t === g + '.' + (cg[g] || 0)), `[${dev}] počty u ročníků: ${hh.chipy.map(c => c.t).join(' ')} (čekáno ${JSON.stringify(cg)})`);
  t(hh.url === 'teorie.html?hledej=Pythagor#8' && hh.vstup === 'Pythagor', `[${dev}] adresa při hledání: ${hh.url}`);
  const g0 = oc[0].g;
  await klik(`#filtr button[aria-label^="${g0}. ročník"]`); hh = await hv();
  const oc0 = oc.filter(x => x.g === g0);
  t(hh.hrefy.join() === HR(oc0).join() && hh.chipy.filter(c => c.p === 'true').length === 1 && hh.url.includes('&rocnik=' + g0), `[${dev}] filtr „${g0}. ročník“: ${hh.hrefy.length} z ${oc0.length}, adresa ${hh.url}`);
  await klik('#filtr button:first-child'); hh = await hv();
  t(hh.hrefy.join() === HR(oc).slice(0, 40).join() && !hh.url.includes('rocnik='), `[${dev}] filtr „Vše“ vrací všechny ročníky (${hh.hrefy.length}), adresa ${hh.url}`);
  await pg.fill('#hledej', 'uhly'); await pg.waitForTimeout(150); hh = await hv(); oc = OC('uhly');
  t(oc.length >= 10 && hh.hrefy.join() === HR(oc).slice(0, 40).join(), `[${dev}] hledání bez diakritiky „uhly“: ${hh.hrefy.length} výsledků, modul ${oc.length}`);
  await pg.fill('#hledej', 'veta'); await pg.waitForTimeout(150); hh = await hv(); oc = OC('veta');
  t(oc.length > 40 && hh.hrefy.length === 40 && hh.dalsi && /Zobrazeno 40/.test(hh.stav), `[${dev}] „veta“: ${oc.length} výsledků, ukázáno ${hh.hrefy.length}, tlačítko „Zobrazit dalších“ ${hh.dalsi}`);
  await klik('#vypis .dalsi'); hh = await hv();
  t(hh.hrefy.join() === HR(oc).slice(0, 80).join(), `[${dev}] „Zobrazit dalších“: ${hh.hrefy.length} z ${oc.length}`);
  await pg.fill('#hledej', 'pythagoras zzzzqx'); await pg.waitForTimeout(150); hh = await hv();
  t(/^Žádné téma nemá všechna slova/.test(hh.stav) && hh.hrefy.length >= 3, `[${dev}] částečná shoda: „${hh.stav.slice(0, 80)}“ (${hh.hrefy.length})`);
  await pg.fill('#hledej', 'xyzzyx'); await pg.waitForTimeout(150); hh = await hv();
  t(hh.hrefy.length === 0 && /Nic nenalezeno/.test(hh.stav), `[${dev}] hledání nesmyslu: „${hh.stav}“`);
  await pg.fill('#hledej', '<img src=x onerror=alert(1)>'); await pg.waitForTimeout(150); hh = await hv();
  t(!hh.img && !hh.stav.includes('<img'), `[${dev}] hledání vložilo prvek z textu`);
  await pg.fill('#hledej', 'zlomky'); await pg.waitForTimeout(150); hh = await hv();
  t(hh.hrefy.length > 5 && hh.sw <= hh.iw, `[${dev}] výsledky pro „zlomky“ přetékají do šířky ${hh.sw} > ${hh.iw}`);
  if (mob) {
    const mal = await pg.evaluate(() => [...document.querySelectorAll('#filtr button, #vypis a.th-v, #vypis .dalsi')].filter(e => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height < 44).map(e => (e.textContent || '').trim().slice(0, 24)));
    t(mal.length === 0, `[${dev}] dotykové plochy ve výsledcích pod 44 px: ${mal.slice(0, 4).join(' | ')}`);
  }
  t(indexReq.length === 1, `[${dev}] během hledání se index stáhl ${indexReq.length}×, čekáno 1×`);
  await pg.fill('#hledej', ''); await pg.waitForTimeout(150); hh = await hv(); s = await stav();
  t(s.odkazy.length === pocet(8) && s.zmacknuty.join() === '8' && hh.rocniky && !hh.filtr && hh.priklady && hh.url === 'teorie.html#8', `[${dev}] po vymazání hledání se vrátil ročník 8 (${s.odkazy.length}, adresa ${hh.url})`);
  // „Zkus hledat“ a klávesnice
  await klik('#priklady button'); hh = await hv(); oc = OC('zlomky');
  t(hh.vstup === 'zlomky' && hh.hrefy.join() === HR(oc).slice(0, 40).join() && !hh.priklady, `[${dev}] nabídka „Zkus hledat“ vyplnila „${hh.vstup}“ a hledá (${hh.hrefy.length})`);
  await pg.focus('#hledej'); await pg.keyboard.press('ArrowDown'); hh = await hv();
  t(hh.aktivni === 'th-v', `[${dev}] ↓ ze vstupu nepřešlo na první výsledek (aktivní „${hh.aktivni}“)`);
  await pg.keyboard.press('ArrowDown'); const druhy = await pg.evaluate(() => document.activeElement.getAttribute('href'));
  t(druhy === HR(oc)[1], `[${dev}] ↓ mezi výsledky: ${druhy}`);
  await pg.keyboard.press('ArrowUp'); await pg.keyboard.press('ArrowUp'); hh = await hv();
  t(hh.aktivni === 'hledej', `[${dev}] ↑ z prvního výsledku se nevrátilo do pole (aktivní „${hh.aktivni}“)`);
  await pg.keyboard.press('Escape'); hh = await hv();
  t(hh.vstup === '' && hh.rocniky && hh.hrefy.length === 0, `[${dev}] Esc nesmazal hledání (vstup „${hh.vstup}“)`);
  // adresa nese hledání: přímé otevření, projektor
  await pg.goto(base + url + '?hledej=Pythagor&rocnik=8'); await pockej(); await pg.waitForTimeout(150); hh = await hv(); oc = OC('Pythagor').filter(x => x.g === '8');
  t(hh.vstup === 'Pythagor' && hh.hrefy.join() === HR(oc).join() && hh.chipy.find(c => c.p === 'true').t.startsWith('8.'), `[${dev}] ?hledej=Pythagor&rocnik=8: vstup „${hh.vstup}“, ${hh.hrefy.length} z ${oc.length}, zmáčknuto ${JSON.stringify(hh.chipy.filter(c => c.p === 'true'))}`);
  t(indexReq.length === 2, `[${dev}] otevření s ?hledej= má index stáhnout hned (celkem ${indexReq.length}× z 2 načtení)`);
  await pg.goto(base + url + '?hledej=zlomky&projektor=1'); await pockej(); await pg.waitForTimeout(150); hh = await hv();
  const pr = await pg.evaluate(() => ({ trida: document.documentElement.classList.contains('projektor'), zoom: parseFloat(getComputedStyle(document.body).zoom) }));
  t(pr.trida && pr.zoom >= 1.4 && hh.hrefy.length > 5 && hh.hrefy.every(x => x.endsWith('&projektor=1')) && hh.url.includes('projektor=1'), `[${dev}] projektor: třída ${pr.trida}, zoom ${pr.zoom}, odkazy ${hh.hrefy.slice(0, 1)}, adresa ${hh.url}`);
  // Enter a „Zpět“
  await pg.goto(base + url); await pg.waitForTimeout(250); await pg.fill('#hledej', 'Pythagor'); await pockej(); oc = OC('Pythagor', { blizko: Number(await pg.evaluate(() => localStorage.getItem('RPG_TEORIE_ROCNIK'))) || 8 });
  await Promise.all([pg.waitForNavigation({ timeout: 8000 }).catch(() => {}), pg.press('#hledej', 'Enter')]);
  t(new URL(pg.url()).pathname.split('/').pop() + new URL(pg.url()).search === HR(oc)[0], `[${dev}] Enter otevřel ${pg.url().split('/').pop()}, čekáno ${HR(oc)[0]}`);
  await pg.goto(base + url + '?hledej=Pythagor'); await pockej(); await pg.waitForTimeout(150);
  const prvni = (await hv()).hrefy[0];
  await Promise.all([pg.waitForNavigation({ timeout: 8000 }).catch(() => {}), klik('#vypis a.th-v')]);
  await pg.waitForSelector('#learn-back-btn', { timeout: 8000 }).catch(() => {});
  t(pg.url().endsWith(prvni), `[${dev}] klik na výsledek otevřel ${pg.url().split('/').pop()}, čekáno ${prvni}`);
  await pg.click('#learn-back-btn').catch(() => t(false, `[${dev}] tlačítko ZPĚT ve výkladu není k dispozici`)); await pockej(); await pg.waitForTimeout(500); hh = await hv();
  t(hh.url === 'teorie.html?hledej=Pythagor' && hh.vstup === 'Pythagor' && hh.hrefy[0] === prvni, `[${dev}] ZPĚT z výkladu vrátil na ${hh.url} (vstup „${hh.vstup}“, výsledků ${hh.hrefy.length})`);
  // Safari při „← ZPĚT“ vrací stránku z paměti (bfcache) a pole s autocomplete="off" při tom VYPRÁZDNÍ, ačkoli výsledky zůstanou (nalezeno 9. 12. 2026
  // ve skutečném WebKitu: tools/safari-sonda.cjs co=teorie). V Chromiu se to neprojeví, takže předchozí kontrola ho nezachytí — hlídá se PŘÍČINA, ne příznak.
  t(await pg.evaluate(() => !document.getElementById('hledej').hasAttribute('autocomplete')), `[${dev}] pole hledání nesmí mít autocomplete (Safari ho po návratu ZPĚT vyprázdní, výsledky zůstanou)`);
  await pg.goto(base + url + '#8'); await pg.waitForTimeout(250);
  }
  if (jen !== 'hledani') {
  // ── dotykové plochy ──
  if (mob) {
    const mal = await pg.evaluate(() => [...document.querySelectorAll('#rocniky button, #vypis a.tema, #hledej, .lista a')].filter(e => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height < 44).map(e => (e.textContent || e.id).trim().slice(0, 24)));
    t(mal.length === 0, `[${dev}] dotykové plochy pod 44 px: ${mal.slice(0, 4).join(' | ')}`);
  }
  // ── otevření výkladu skutečným klikem ──
  await pg.goto(base + url + '#8'); await pg.waitForTimeout(250);
  await Promise.all([pg.waitForNavigation({ timeout: 8000 }).catch(() => {}), klik('a.tema[data-mise="2-2"]')]);
  await pg.waitForFunction(() => document.querySelector('#s-learn.active') && document.querySelector('#teorie-nav'), null, { timeout: 8000 }).catch(() => {});
  const v = await pg.evaluate(() => ({ url: location.pathname.split('/').pop() + location.search, obsah: (document.getElementById('learn-content') || {}).textContent || '', aktivni: [...document.querySelectorAll('.screen.active')].map(e => e.id) }));
  t(v.url === 'rpg-mat-8.html?teorie=2-2' && v.aktivni.join() === 's-learn' && /Pythagorova/.test(v.obsah), `[${dev}] klik na téma otevřel ${v.url} (${v.aktivni})`);
  // ZPĚT z výkladu vede na stránku Teorie (přišli jsme z ní)
  await pg.click('#learn-back-btn').catch(() => t(false, `[${dev}] tlačítko ZPĚT ve výkladu není k dispozici`)); await pg.waitForTimeout(500);
  t(new URL(pg.url()).pathname.endsWith('/projects/teorie.html'), `[${dev}] ZPĚT z výkladu vede na ${new URL(pg.url()).pathname}`);
  }
  t(chyby.length === 0, `[${dev}] JS chyby: ${chyby.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

(async () => {
  const srv = await server(), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  for (const z of ZARIZENI) if (!process.env.TEORIE_ZAR || process.env.TEORIE_ZAR === String(ZARIZENI.indexOf(z))) await zarizeni(br, base, z);   // TEORIE_ZAR=0|1|2: jen jedno zařízení (ladění)
  srv.close();

  /* Sabotáže: odpověď serveru se přepíše (soubory se nemění); jedno zařízení stačí, každá musí shodit aspoň jednu kontrolu.
     Zařízení: 0 počítač (nepřidává šířku okna jako mobil — přetečení se měří proti 1440), 1 tablet (dotyk), 2 telefon. */
  const SAB = [
    ['hledání rozlišuje diakritiku', 'rpg-teorie-hledani.js', ["const b = c.normalize('NFD').charAt(0).toLowerCase();", 'const b = c.toLowerCase();'], 0, 'hledani'],
    ['odkaz z výsledku hledání má jiný parametr', 'teorie.html', ["v.hra + '?teorie=' + encodeURIComponent(v.id) + (projektor", "v.hra + '?tema=' + encodeURIComponent(v.id) + (projektor"], 0, 'hledani'],
    ['index se stahuje už při otevření stránky', 'teorie.html', ['if (dotaz.trim()) pripravIndex();\n  obnov();', 'pripravIndex();\n  obnov();'], 0, 'hledani'],
    ['adresa se při hledání nemění', 'teorie.html', ["history.replaceState(history.state, '', location.pathname +", 'void (location.pathname +'], 0, 'hledani'],
    ['Enter neotevře první výsledek', 'teorie.html', ["location.href = a.getAttribute('href');", 'void 0;'], 0, 'hledani'],
    ['filtr ročníku nefiltruje', 'teorie.html', ['const seznam = filtr ? r.vysledky.filter(v => v.g === filtr) : r.vysledky;', 'const seznam = r.vysledky;'], 0, 'hledani'],
    ['„Zobrazit dalších“ nepřidá nic', 'teorie.html', ['limit += 40; vykresliHledani();', 'limit += 0; vykresliHledani();'], 0, 'hledani'],
    ['projektorový režim se nezapne', 'teorie.html', ["classList.add('projektor')", "classList.add('x')"], 0, 'hledani'],
    ['pole hledání má autocomplete="off" (Safari ho po návratu ZPĚT vyprázdní)', 'teorie.html', ['spellcheck="false" enterkeyhint="search">', 'spellcheck="false" autocomplete="off" enterkeyhint="search">'], 0, 'hledani'],
    ['odkaz má jiný parametr než ?teorie=', 'teorie.html', ["R[g].hra + '?teorie='", "R[g].hra + '?tema='"], 0, 'stare'],
    ['zapamatovaný ročník se neobnoví', 'teorie.html', ["return jeRocnik(u) ? u : '8';", "return '8';"], 0, 'stare'],
    ['ročník 5 chybí v nabídce', 'teorie.html', ["Object.keys(R).forEach(g => {\n      const b = el(", "Object.keys(R).filter(g => g !== '5').forEach(g => {\n      const b = el("], 0, 'stare'],
    ['v ročníku se vynechá první téma každé oblasti', 'teorie.html', ['o.mise.forEach(m => { tema(ul, rocnik, m); n++; });', 'o.mise.slice(1).forEach(m => { tema(ul, rocnik, m); n++; });'], 0, 'stare'],
    ['značka „interaktivní“ se nezobrazí', 'teorie.html', ['if (m.inter) el(', 'if (false && m.inter) el('], 0, 'stare'],
    ['ročníková tlačítka bez minimální výšky (dotyk)', 'teorie.html', ['font-weight:600;min-height:44px;min-width:56px;', 'font-weight:600;min-width:56px;'], 1, 'stare'],
    ['stránka přetéká do šířky', 'teorie.html', ['</main>', '<div style="width:2400px;height:4px"></div></main>'], 0, 'stare'],
    ['ZPĚT z výkladu nevede na stránku Teorie', 'rpg-teorie.js', ['{ history.back(); return; }', "{ location.href = 'rpg-matematika.html'; return; }"], 0, 'stare']
  ];
  for (const [popis, soubor, prepis, zar, tok] of (process.env.TEORIE_BEZ_SAB ? [] : SAB)) {                // TEORIE_BEZ_SAB=1: bez sabotáží (ladění)
    const s = await server({ [soubor]: prepis }), b = 'http://127.0.0.1:' + s.address().port;
    const ok0 = ok, bad0 = bad; let vyjimka = '';
    ticho = true;
    try { await zarizeni(br, b, ZARIZENI[zar], tok); } catch (e) { vyjimka = String(e.message).slice(0, 60); }
    ticho = false;
    const zachyceno = bad - bad0 + (vyjimka ? 1 : 0);
    ok = ok0; bad = bad0;                                              // kontroly sabotovaného běhu nepatří do výsledku testu
    t(s.prepsano > 0, `sabotáž „${popis}“ se aplikovala (přepis uplatněn ${s.prepsano}×)`);
    t(zachyceno > 0, `sabotáž „${popis}“ je chycena`);
    s.close();
  }
  console.log(`\n  VÝSLEDEK: ${ok} ✅  /  ${bad} ❌`);
  await br.close();
  process.exit(bad ? 1 : 0);
})();
