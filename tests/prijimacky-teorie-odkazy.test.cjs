/* prijimacky-teorie-odkazy.test.cjs — odkazy z přijímaček do teorie v rpg (E6, docs/plan-teorie.md).
   Playwright, auto-discovery v tests/run-ci.cjs.

   PROČ: (1) odkaz „📖 Nejde ti to?“ v PROCVIČOVÁNÍ se nikdy neukázal — stránka volala vykladProOkruh(PR.topic), ale PR.topic je OBJEKT,
   ne id (od #307, 28. 10. 2026); Node test hlídal jen funkci s id, žádný test obrazovku neotevřel. (2) Po kliknutí z rozboru testu na teorii
   a zpět rozbor ZMIZEL (žije jen v paměti stránky; naměřeno v prohlížeči bez uložené stránky — bfcache v Playwrightu je vypnutá, na skutečném
   tabletu to záleží na paměti), proto se teorie otevírá v NOVÉM panelu a „← ZPĚT“ ho zavře. (3) „Nechci zahltit“: odkaz je jen tam, kde žák
   chybuje — rozbor: jen v otevřených (ztracených) úlohách, nejvýš jeden na úlohu; procvičování: jen po chybě; statistiky: jen u úrovně 0.
   Test obrazovky OVLÁDÁ jako žák (rozbor → odkaz → nový panel → ZPĚT → původní panel) a ověřuje se sám: sabotáže přepisem ODPOVĚDI SERVERU
   (soubory se nemění), každá se musí uplatnit a každá musí shodit aspoň jednu kontrolu. */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const R = path.join(__dirname, '..');
let ok = 0, bad = 0, ticho = false;
const t = (c, m) => { if (c) ok++; else { bad++; if (!ticho) console.log('  ❌ ' + m); else if (process.env.ODKAZY_LADENI) console.log('     · (sabotáž) ' + m.slice(0, 170)); } };
const inf = m => { if (!ticho) console.log('     ' + m); };
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json' };
const ZAKL = '/projects/prijimacky-matematika/';
const spi = ms => new Promise(r => setTimeout(r, ms));

/* prepis: { 'rpg-teorie.js': [hledej, nahrad] } — odpověď serveru se přepíše; `s.prepsano` počítá, kolikrát se přepis uplatnil */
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

async function nova(br, base, rychle, opt) {
  const ctx = await br.newContext(Object.assign({ viewport: { width: 1000, height: 1100 } }, opt || {}));
  await ctx.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  ctx.chyby = [];
  ctx.on('page', p => { if (rychle) p.setDefaultTimeout(4000); p.on('pageerror', e => ctx.chyby.push(String(e.message).slice(0, 140))); });
  return ctx;
}
/* Klik na odkaz, který se má otevřít v NOVÉM panelu; vrátí ten panel, až je na něm vidět výklad s navigací. Bez nového panelu vyprší čas. */
async function otevriPanel(ctx, pg, sel) {
  const [pop] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }), pg.click(sel)]);
  await pop.waitForFunction(() => { const s = document.getElementById('s-learn'); return s && s.classList.contains('active') && document.getElementById('teorie-nav'); }, null, { timeout: 8000 });
  return pop;
}
/* „← ZPĚT“ v novém panelu: true, když se panel do 3,5 s zavřel */
async function zpetZavre(pop) {
  const zav = Promise.race([pop.waitForEvent('close').then(() => true), spi(3500).then(() => false)]);
  await pop.click('#learn-back-btn').catch(() => {});
  return zav;
}
/* Panel ukazuje výklad právě té mise, na kterou odkaz vedl (název mise ze hry, ne z tabulky přijímaček) */
async function jeToTaMise(pop, hra, mise) {
  const r = await pop.evaluate(() => ({ url: location.pathname + location.search, hist: history.length, ref: document.referrer,
    nazvy: AREAS.reduce((a, x) => a.concat(x.missions.map(m => [m.id, m.name])), []), text: document.getElementById('s-learn').textContent }));
  const nazev = (r.nazvy.find(x => x[0] === mise) || [])[1];
  return { sedi: r.url === '/projects/rpg-mat-' + hra + '.html?teorie=' + mise && !!nazev && r.text.indexOf(nazev) >= 0, r, nazev };
}

/* ── 1) rozbor testu nanečisto: jedna chybná úloha → jeden otevřený rozbor → jeden odkaz; nový panel; ZPĚT ho zavře, rozbor zůstane ── */
async function rozbor(br, base, rychle) {
  const ctx = await nova(br, base, rychle), pg = await ctx.newPage();
  await pg.goto(base + ZAKL + 'test.html', { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => window.RPG_CERMAT_9 && window.PZ && window.PZ_TOPICS, null, { timeout: 8000 });
  await pg.click('button.pz-btn.primary:has-text("Začít")');
  await pg.waitForFunction(() => document.getElementById('cm-play').style.display !== 'none', null, { timeout: 5000 });
  pg.once('dialog', d => d.accept());
  const cil = await pg.evaluate(() => {
    const nema = x => ['tfgrid', 'mc', 'match', 'konstrukce'].indexOf(x.kind) >= 0;
    const c = CM.tasks.find(x => !nema(x) && (x.parts || []).length && PZ_TOPICS.vykladProUlohu({ no: x.no, okruh: x.okruh, title: x.title }));
    if (!c) return null;
    CM.tasks.forEach(x => {
      if (x.kind === 'tfgrid') x.statements.forEach((s, i) => { const r = document.querySelector('input[name="cm-tf-' + x.no + '-' + i + '"][value="' + s.ans + '"]'); if (r) r.checked = true; });
      else if (x.kind === 'mc') { const r = document.querySelector('input[name="cm-mc-' + x.no + '"][value="' + x.ans + '"]'); if (r) r.checked = true; }
      else if (x.kind === 'match') x.prompts.forEach((p, i) => { const sel = document.getElementById('cm-match-' + x.no + '-' + i); if (sel) sel.value = x.ans[i]; });
      else if (x.kind === 'konstrukce') x.u.reseni.forEach(r => Object.values(r).forEach(p => CM.okna[x.no].tvary.push({ typ: 'bod', p })));
      else (x.parts || []).forEach((p, i) => { const inp = document.getElementById('cm-p-' + x.no + '-' + i); if (inp) inp.value = (x === c && i === 0) ? '___SPATNE___' : String(p.ans); });
    });
    const v = PZ_TOPICS.vykladProUlohu({ no: c.no, okruh: c.okruh, title: c.title });
    return { no: c.no, hra: v.hra, mise: v.mise, nazev: v.nazev };
  });
  t(cil !== null, 'v testu je otevřená úloha s odkazem na výklad (jinak není co měřit)');
  if (!cil) { await ctx.close(); return; }
  await pg.click('button.pz-btn.primary:has-text("Odevzdat")');
  await pg.waitForFunction(() => document.getElementById('cm-end').style.display !== 'none', null, { timeout: 5000 });
  const m = await pg.evaluate(() => {
    const L = [...document.querySelectorAll('#cm-end-detail a[href*="rpg-mat-"]')];
    const D = [...document.querySelectorAll('#cm-end-detail details')];
    return { v: L.length, vsechnyOk: L.every(a => a.target === '_blank' && /\bnoopener\b/.test(a.rel) && /^\.\.\/rpg-mat-[6-9]\.html\?teorie=[0-9]-[0-9]$/.test(a.getAttribute('href'))),
      viditelne: L.filter(a => a.closest('details') && a.closest('details').open).length, otevrenych: D.filter(d => d.open).length,
      nejvic: Math.max(0, ...D.map(d => d.querySelectorAll('a[href*="rpg-mat-"]').length)), uloh: D.length };
  });
  inf(`rozbor: ${m.v} odkazů v ${m.uloh} úlohách, viditelný ${m.viditelne} (otevřených rozborů ${m.otevrenych})`);
  t(m.uloh === 16, `rozbor má 16 úloh (${m.uloh})`);
  t(m.v >= 8, `rozbor nese odkazy na výklad u většiny úloh (${m.v})`);
  t(m.vsechnyOk, 'každý odkaz na výklad jde do režimu ?teorie= a otevírá se v novém panelu (target="_blank" rel="noopener")');
  t(m.nejvic <= 1, `u úlohy je nejvýš jeden odkaz na výklad (${m.nejvic})`);
  t(m.otevrenych === 1 && m.viditelne === 1, `jedna chybná úloha = jeden otevřený rozbor = jeden viditelný odkaz (${m.viditelne}/${m.otevrenych})`);

  // → nový panel s výkladem PRÁVĚ té mise
  const pop = await otevriPanel(ctx, pg, '#cm-end-detail details[open] a[href*="teorie="]');
  const ta = await jeToTaMise(pop, cil.hra, cil.mise);
  t(ta.sedi, `nový panel otevřel výklad mise ${cil.hra}/${cil.mise} „${cil.nazev}“ (${ta.r.url}; mise ve hře: ${ta.nazev})`);
  t(ta.r.hist === 1 && /\/prijimacky-matematika\/test\.html$/.test(ta.r.ref.split('?')[0]), `panel je nový (historie ${ta.r.hist}) a ví, že přišel z testu (${ta.r.ref.replace(/^https?:\/\/[^/]+/, '')})`);
  // „← ZPĚT“ panel zavře a původní stránka zůstane s rozborem
  const zavreno = await zpetZavre(pop);
  t(zavreno, '„← ZPĚT“ v novém panelu ho zavře');
  const po = await pg.evaluate(() => ({ detailu: document.querySelectorAll('#cm-end-detail details').length, konec: getComputedStyle(document.getElementById('cm-end')).display, otevr: document.querySelectorAll('#cm-end-detail details[open]').length }));
  t(po.detailu === 16 && po.konec !== 'none' && po.otevr === 1, `původní panel pořád ukazuje celý rozbor (${po.detailu} úloh, otevřených ${po.otevr})`);

  // → prohlížeč zavření nepovolí: „← ZPĚT“ aspoň ukáže přehled témat
  const pop2 = await otevriPanel(ctx, pg, '#cm-end-detail details[open] a[href*="teorie="]');
  await pop2.evaluate(() => { window.close = () => {}; });
  await pop2.click('#learn-back-btn').catch(() => {});
  await pop2.waitForURL(/\/projects\/teorie\.html$/, { timeout: 3000 }).then(() => t(true, ''), () => t(false, 'když prohlížeč zavření nepovolí, „← ZPĚT“ vede na přehled témat (teorie.html)'));
  t(!pop2.isClosed(), 'panel s odmítnutým zavřením zůstává otevřený (žák neskončí na prázdném místě)');
  await pop2.close().catch(() => {});
  t(ctx.chyby.length === 0, 'rozbor: žádné JS chyby: ' + ctx.chyby.slice(0, 3).join(' | '));
  await ctx.close();
}

/* ── 2) teorie otevřená ručně (bez přijímaček) se „← ZPĚT“ nikdy nezavře: žák o panel nepřijde ── */
async function primo(br, base, rychle) {
  const ctx = await nova(br, base, rychle), pg = await ctx.newPage();
  await pg.goto(base + '/projects/teorie.html', { waitUntil: 'domcontentloaded' });
  /* Nový panel bez odkazující stránky (záložka, QR kód, ručně zadaná adresa): odkaz s noreferrer. Playwrightův newPage()+goto
     by měl historii 2 (zbylé about:blank), takže by sabotáž „zavři vždy“ nezachytil. */
  const [d] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }), pg.evaluate(() => {
    const a = document.createElement('a'); a.href = '/projects/rpg-mat-8.html?teorie=2-2'; a.target = '_blank'; a.rel = 'noopener noreferrer'; document.body.appendChild(a); a.click(); })]);
  await d.waitForFunction(() => document.getElementById('teorie-nav'), null, { timeout: 8000 });
  const st = await d.evaluate(() => history.length + '|' + document.referrer);
  t(st === '1|', `ručně otevřený panel nemá historii ani odkazující stránku (${st})`);
  await d.click('#learn-back-btn').catch(() => {});
  await d.waitForURL(/\/projects\/teorie\.html$/, { timeout: 3000 }).then(() => t(true, ''), () => t(false, 'ručně otevřená teorie: „← ZPĚT“ vede na přehled témat'));
  await spi(500);
  t(!d.isClosed(), 'ručně otevřená teorie se „← ZPĚT“ nezavře (kdo ji otevřel zadáním adresy, o panel nepřijde)');
  await ctx.close();
}

/* ── 3) procvičování: odkaz jen po CHYBĚ, ne po správné odpovědi; po návratu žák ví, kde byl ── */
async function procvic(br, base, rychle) {
  const ctx = await nova(br, base, rychle), pg = await ctx.newPage();
  await pg.goto(base + ZAKL + 'procvicovani.html?okruh=zlomky', { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => window.PZ_TOPICS && typeof PR !== 'undefined' && PR.item && PR.topic, null, { timeout: 8000 });
  const cil = await pg.evaluate(() => PZ_TOPICS.vykladProOkruh(PR.topic.id));
  t(!!cil, 'okruh procvičování (zlomky) má výklad');
  const textova = () => pg.evaluate(() => { let g = 0; while ((!PR.item || PR.item.type !== 'text' || !PR.item.sol) && g++ < 40) prNext(); return PR.item.type === 'text' && !!PR.item.sol; });
  const odpovez = async spravne => {
    t(await textova(), 'procvičování dalo textovou úlohu s postupem');
    const ans = await pg.evaluate(() => String(PR.item.reseni ? PR.item.reseni.join('; ') : PR.item.ans));
    await pg.fill('#pr-input', spravne ? ans : '___SPATNE___');
    await pg.click('button.pz-btn.primary:has-text("Zkontrolovat")');
    await pg.waitForFunction(() => PR.answered, null, { timeout: 4000 });
    return pg.evaluate(() => { const sol = document.getElementById('pr-sol'); const L = [...document.querySelectorAll('#pr-sol .cm-review-links a[href*="rpg-mat-"]')];
      return { sol: getComputedStyle(sol).display !== 'none', odkazu: L.length, ok: L.every(a => a.target === '_blank' && /\bnoopener\b/.test(a.rel) && /^\.\.\/rpg-mat-[6-9]\.html\?teorie=[0-9]-[0-9]$/.test(a.getAttribute('href'))), fb: document.getElementById('pr-fb').className }; });
  };
  const dobre = await odpovez(true);
  t(/ok/.test(dobre.fb) && dobre.sol, 'správná odpověď: ukáže se postup');
  t(dobre.odkazu === 0, `po SPRÁVNÉ odpovědi se „Nejde ti to?“ nezobrazuje (odkazů ${dobre.odkazu})`);
  await pg.evaluate(() => prNext());
  const spatne = await odpovez(false);
  t(/bad/.test(spatne.fb) && spatne.sol, 'chybná odpověď: ukáže se postup');
  t(spatne.odkazu === 1 && spatne.ok, `po CHYBNÉ odpovědi je v postupu jeden odkaz na výklad (${spatne.odkazu})`);
  const pop = await otevriPanel(ctx, pg, '#pr-sol .cm-review-links a[href*="teorie="]');
  const ta = await jeToTaMise(pop, cil.hra, cil.mise);
  t(ta.sedi, `procvičování: nový panel otevřel výklad mise ${cil.hra}/${cil.mise} (${ta.r.url})`);
  t(await zpetZavre(pop), 'procvičování: „← ZPĚT“ panel zavře');
  const po = await pg.evaluate(() => ({ answered: PR.answered, sol: getComputedStyle(document.getElementById('pr-sol')).display !== 'none', celkem: PR.total }));
  t(po.answered && po.sol && po.celkem === 2, `procvičování se po návratu nezměnilo (zodpovězeno ${po.celkem}, postup vidět)`);
  t(ctx.chyby.length === 0, 'procvičování: žádné JS chyby: ' + ctx.chyby.slice(0, 3).join(' | '));
  await ctx.close();
}

/* ── 4) statistiky: „Začni výkladem“ (úroveň 0 z diagnostiky) je odkaz, ostatní úrovně zůstávají textem ── */
async function statistiky(br, base, rychle) {
  const diag = { date: '2026-12-01', ok: 5, n: 20, ver: 2, topics: [{ id: 'zlomky', level: 0 }, { id: 'procenta', level: 1 }, { id: 'rovnice', level: 2 }, { id: 'geometrie', level: 3 }] };
  const seed = `try { localStorage.setItem('PZ_DIAG_LAST', ${JSON.stringify(JSON.stringify(diag))}); } catch (e) {}`;   // init skript běží i v prázdných oknech (about:blank) bez úložiště
  const ctx = await nova(br, base, rychle); await ctx.addInitScript(seed);
  const pg = await ctx.newPage();
  await pg.goto(base + ZAKL + 'statistiky.html', { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => window.PZ_TOPICS && document.querySelector('.st-bar-name'), null, { timeout: 8000 });
  const cil = await pg.evaluate(() => PZ_TOPICS.vykladProOkruh('zlomky'));
  const m = await pg.evaluate(() => { const A = [...document.querySelectorAll('.st-bar-name a')]; const L = [...document.querySelectorAll('.st-bar-name')].filter(e => /🧭/.test(e.textContent));
    return { odkazu: A.length, text: A.map(a => a.textContent), ok: A.length > 0 && A.every(a => a.target === '_blank' && /\bnoopener\b/.test(a.rel) && /teorie=/.test(a.getAttribute('href'))), chipu: L.length }; });
  t(m.chipu === 4, `statistiky ukazují úroveň ze všech čtyř témat diagnostiky (${m.chipu})`);
  t(m.odkazu === 1 && m.text[0] === 'Začni výkladem' && m.ok, `jen úroveň 0 je odkaz („${m.text.join(', ')}“, ${m.odkazu}×)`);
  const pop = await otevriPanel(ctx, pg, '.st-bar-name a.st-vyklad');
  const ta = await jeToTaMise(pop, cil.hra, cil.mise);
  t(ta.sedi, `statistiky: nový panel otevřel výklad mise ${cil.hra}/${cil.mise} (${ta.r.url})`);
  t(await zpetZavre(pop), 'statistiky: „← ZPĚT“ panel zavře');
  await ctx.close();

  // dotyk: odkaz má plochu aspoň 44 px, ale řádek se kvůli němu nezvětší
  const tc = await nova(br, base, rychle, { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }); await tc.addInitScript(seed);
  const tp = await tc.newPage();
  await tp.goto(base + ZAKL + 'statistiky.html', { waitUntil: 'domcontentloaded' });
  await tp.waitForFunction(() => document.querySelector('.st-vyklad'), null, { timeout: 8000 });
  const d = await tp.evaluate(() => { const a = document.querySelector('.st-vyklad'), radek = a.closest('.st-bar-row'), r = a.getBoundingClientRect(), h1 = radek.getBoundingClientRect().height;
    a.style.cssText = 'display:inline;min-height:0;margin:0'; const h2 = radek.getBoundingClientRect().height; a.style.cssText = '';
    return { vyska: Math.round(r.height), zvetseni: Math.round((h1 - h2) * 10) / 10, sw: document.documentElement.scrollWidth, iw: window.innerWidth }; });
  t(d.vyska >= 44, `dotyk: plocha odkazu „Začni výkladem“ má ${d.vyska} px (aspoň 44)`);
  t(d.zvetseni <= 3, `dotyk: řádek se kvůli zvětšené ploše odkazu nezvětší (o ${d.zvetseni} px)`);
  t(d.sw <= d.iw, `dotyk: žádné vodorovné přetečení (${d.sw} > ${d.iw})`);
  t(tc.chyby.length === 0 && ctx.chyby.length === 0, 'statistiky: žádné JS chyby: ' + tc.chyby.concat(ctx.chyby).slice(0, 3).join(' | '));
  await tc.close();
}

const SCENARE = { rozbor, primo, procvic, statistiky };
async function beh(br, base, jen, rychle) {
  for (const [id, f] of Object.entries(SCENARE)) if (!jen || jen.indexOf(id) >= 0) await f(br, base, rychle);
}

(async () => {
  const srv = await server(), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  const od = Date.now();
  await beh(br, base, null, false);
  srv.close();
  inf(`(normální průchod ${((Date.now() - od) / 1000).toFixed(0)} s)`);

  /* Sabotáže: odpověď serveru se přepíše (soubory se nemění); každá se musí uplatnit a shodit aspoň jednu kontrolu. */
  const SAB = [
    ['odkaz se neotevírá v novém panelu', 'prijimacky-topics.js', [' target="_blank" rel="noopener"', ''], ['rozbor', 'procvic']],
    ['odkaz míří na starý tvar adresy (?preview=1&learn=)', 'prijimacky-topics.js', ["'.html?teorie='", "'.html?preview=1&learn='"], ['rozbor']],
    ['procvičování: odkaz dostane objekt místo id (původní vada)', 'procvicovani.html', ['vykladProOkruh(PR.topic.id)', 'vykladProOkruh(PR.topic)'], ['procvic']],
    ['procvičování: odkaz i po správné odpovědi', 'procvicovani.html', ['if(!correct && window.PZ_TOPICS && PZ_TOPICS.vykladProOkruh)', 'if(window.PZ_TOPICS && PZ_TOPICS.vykladProOkruh)'], ['procvic']],
    ['„← ZPĚT“ panel nezavře', 'rpg-teorie.js', ['try { root.close(); } catch (e) {}', ''], ['rozbor']],
    ['bez náhradní cesty, když prohlížeč zavření nepovolí', 'rpg-teorie.js', ['setTimeout(() => { location.href = TEORIE; }, 300);', ''], ['rozbor']],
    ['„← ZPĚT“ zavře i ručně otevřenou teorii', 'rpg-teorie.js', ['if (zPrijimacek() && history.length <= 1) {', 'if (history.length <= 1) {'], ['primo']],
    ['statistiky: „Začni výkladem“ není odkaz', 'statistiky.html', ['v=(u===0&&PZ_TOPICS.vykladProOkruh)?PZ_TOPICS.vykladProOkruh(t.id):null;', 'v=null;'], ['statistiky']],
    ['statistiky: odkaz bez zvětšené plochy na dotyku', 'statistiky.html', ['min-height:44px; margin:-14px 0;', ''], ['statistiky']]
  ];
  if (process.env.BEZ_SABOTAZI) SAB.length = 0;
  for (const [popis, soubor, prepis, jen] of SAB) {
    const s = await server({ [soubor]: prepis }), b = 'http://127.0.0.1:' + s.address().port;
    const ok0 = ok, bad0 = bad; let vyjimka = '';
    ticho = true;
    try { await beh(br, b, jen, true); } catch (e) { vyjimka = String(e.message).slice(0, 60); }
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
