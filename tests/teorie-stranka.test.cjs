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

async function zarizeni(br, base, [dev, w, h, mob]) {
  const ctx = await br.newContext({ viewport: { width: w, height: h }, isMobile: !!mob, hasTouch: !!mob });
  await ctx.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const pg = await ctx.newPage();
  const chyby = []; pg.on('pageerror', e => chyby.push(String(e.message).slice(0, 140)));
  const klik = async sel => { const e = await pg.waitForSelector(sel, { state: 'visible', timeout: 3000 }).catch(() => null); if (!e) { t(false, `[${dev}] prvek „${sel}“ není vidět`); return false; } await e.scrollIntoViewIfNeeded(); const b = await e.boundingBox(); if (mob) await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await pg.waitForTimeout(150); return true; };
  const stav = () => pg.evaluate(() => ({
    zmacknuty: [...document.querySelectorAll('#rocniky button[aria-pressed="true"]')].map(b => b.dataset.rocnik),
    odkazy: [...document.querySelectorAll('#vypis a.tema')].map(a => ({ h: a.getAttribute('href'), nm: a.querySelector('.nm').textContent, zn: [...a.querySelectorAll('.zn')].map(z => z.textContent) })),
    oblasti: document.querySelectorAll('#vypis .oblast').length, skupiny: [...document.querySelectorAll('#vypis .skup')].map(e => e.textContent),
    stav: document.getElementById('stav').textContent, hash: location.hash,
    sw: document.documentElement.scrollWidth, iw: window.innerWidth
  }));
  await pg.goto(base + url + '#8'); await pg.waitForTimeout(300);
  let s = await stav();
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
  // ── hledání ──
  await pg.fill('#hledej', 'Pythagor'); await pg.waitForTimeout(150); s = await stav();
  const ocek = Object.keys(REJ).flatMap(g => REJ[g].oblasti.flatMap(o => o.mise.filter(m => bez(m.nazev + ' ' + (m.pod || '') + ' ' + o.nazev).includes('pythagor')))).length;
  t(ocek >= 3 && s.odkazy.length === ocek && s.skupiny.length >= 2, `[${dev}] hledání „Pythagor“: ${s.odkazy.length} z čekaných ${ocek}, skupin ${s.skupiny.length}`);
  await pg.fill('#hledej', 'uhly'); await pg.waitForTimeout(150); s = await stav();
  const ocekU = Object.keys(REJ).flatMap(g => REJ[g].oblasti.flatMap(o => o.mise.filter(m => bez(m.nazev + ' ' + (m.pod || '') + ' ' + o.nazev).includes('uhly')))).length;
  t(ocekU > 0 && s.odkazy.length === ocekU, `[${dev}] hledání bez diakritiky „uhly“: ${s.odkazy.length} z čekaných ${ocekU}`);
  await pg.fill('#hledej', 'xyzzyx'); await pg.waitForTimeout(150); s = await stav();
  t(s.odkazy.length === 0 && /Nic nenalezeno/.test(s.stav), `[${dev}] hledání nesmyslu: „${s.stav}“`);
  await pg.fill('#hledej', '<img src=x onerror=alert(1)>'); await pg.waitForTimeout(150);
  t(await pg.evaluate(() => !document.querySelector('#vypis img')), `[${dev}] hledání vložilo prvek z textu`);
  await pg.fill('#hledej', ''); await pg.waitForTimeout(150); s = await stav();
  t(s.odkazy.length === pocet(9) && s.zmacknuty.join() === '9', `[${dev}] po vymazání hledání se vrátil ročník 9 (${s.odkazy.length})`);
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
  t(chyby.length === 0, `[${dev}] JS chyby: ${chyby.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

(async () => {
  const srv = await server(), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  for (const z of ZARIZENI) await zarizeni(br, base, z);
  srv.close();

  /* Sabotáže: odpověď serveru se přepíše (soubory se nemění); jedno zařízení stačí, každá musí shodit aspoň jednu kontrolu.
     Zařízení: 0 počítač (nepřidává šířku okna jako mobil — přetečení se měří proti 1440), 1 tablet (dotyk), 2 telefon. */
  const SAB = [
    ['hledání rozlišuje diakritiku', 'teorie.html', ["String(s).normalize('NFD').replace(/\\p{M}/gu, '').toLowerCase()", 'String(s).toLowerCase()'], 0],
    ['odkaz má jiný parametr než ?teorie=', 'teorie.html', ["R[g].hra + '?teorie='", "R[g].hra + '?tema='"], 0],
    ['zapamatovaný ročník se neobnoví', 'teorie.html', ["return jeRocnik(u) ? u : '8';", "return '8';"], 0],
    ['ročník 5 chybí v nabídce', 'teorie.html', ["Object.keys(R).forEach(g => {\n      const b = el(", "Object.keys(R).filter(g => g !== '5').forEach(g => {\n      const b = el("], 0],
    ['v ročníku se vynechá první téma každé oblasti', 'teorie.html', ['o.mise.forEach(m => { tema(ul, rocnik, m); n++; });', 'o.mise.slice(1).forEach(m => { tema(ul, rocnik, m); n++; });'], 0],
    ['značka „interaktivní“ se nezobrazí', 'teorie.html', ['if (m.inter) el(', 'if (false && m.inter) el('], 0],
    ['ročníková tlačítka bez minimální výšky (dotyk)', 'teorie.html', ['font-weight:600;min-height:44px;min-width:56px;', 'font-weight:600;min-width:56px;'], 1],
    ['stránka přetéká do šířky', 'teorie.html', ['</main>', '<div style="width:2400px;height:4px"></div></main>'], 0],
    ['ZPĚT z výkladu nevede na stránku Teorie', 'rpg-teorie.js', ['{ history.back(); return; }', "{ location.href = 'rpg-matematika.html'; return; }"], 0]
  ];
  for (const [popis, soubor, prepis, zar] of SAB) {
    const s = await server({ [soubor]: prepis }), b = 'http://127.0.0.1:' + s.address().port;
    const ok0 = ok, bad0 = bad; let vyjimka = '';
    ticho = true;
    try { await zarizeni(br, b, ZARIZENI[zar]); } catch (e) { vyjimka = String(e.message).slice(0, 60); }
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
