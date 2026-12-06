/* rpg-teorie-projektor.test.cjs — projektorový režim teorie (&projektor=1, E2 plánu docs/plan-teorie.md). Playwright.
   Učitel ukazuje teorii při hodině na projektoru: písmo musí být ze zadní lavice čitelné, téma se mění šipkami,
   F dá celou obrazovku, animace je hned rozbalená a nic z toho se nesmí projevit v běžném režimu.
   Čtyři věci, které by se rozbily tiše: (1) zvětšení (`zoom`) se špatně spočte a text je pořád malý nebo vyleze mimo
   okno, (2) šipky, které patří videu, posuvníku nebo úchytu bodu v kresbě, začnou přepínat téma, (3) režim
   „unikne“ do běžné teorie (zvětšené písmo bez &projektor=1), (4) stránka v rámu učitelské konzole nedá konzoli
   vědět, že se téma změnilo (klávesy uvnitř rámu) — výběr v konzoli by se rozešel s tím, co je vidět na plátně.
   Měří se vykreslená velikost písma, ne hodnota proměnné. Test se ověřuje sám: sabotáže přepisem ODPOVĚDI SERVERU
   (soubory se nemění), každá musí shodit aspoň jednu kontrolu a každá se musí opravdu uplatnit. */
const fs = require('fs'), path = require('path'), http = require('http');
const R = path.join(__dirname, '..');
const { chromium } = require('playwright');
let ok = 0, bad = 0, ticho = false;
const t = (c, m) => { if (c) ok++; else { bad++; if (!ticho) console.log('  ❌ ' + m); else if (process.env.PROJEKTOR_LADENI) console.log('     · (sabotáž) ' + m.slice(0, 150)); } };
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.mp4': 'video/mp4', '.webmanifest': 'application/json' };
/* prepis: { 'rpg-teorie.js': [hledej, nahrad] } — odpověď serveru se přepíše; `s.prepsano` počítá, kolikrát se přepis uplatnil.
   Stránka /__host.html je nahrazená hostitelská stránka s rámem (jako učitelská konzole) — adresa rámu jde z pevného seznamu, ne z adresy požadavku. */
function server(prepis) {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      if (u === '/__host.html') {
        r.writeHead(200, { 'content-type': 'text/html' });
        return r.end('<!doctype html><meta charset="utf-8"><body><iframe id="ram" style="width:1280px;height:720px;border:0" src="/projects/rpg-mat-8.html?teorie=2-1&projektor=1"></iframe>' +
          '<script>window.__zpravy=[];window.addEventListener("message",function(e){window.__zpravy.push({o:e.origin===location.origin,d:e.data});});</script></body>');
      }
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
const MER = () => {
  const wrap = document.querySelector('#s-learn .wrap');
  const zoom = parseFloat(getComputedStyle(wrap).zoom) || 1;
  // nejmenší písmo textu výkladu, jak ho vidí divák (CSS px × zoom); odstavce, položky, vzorce
  const tx = [...document.querySelectorAll('#learn-content p, #learn-content li, #learn-content .ex-q, #learn-content .ex-s, #learn-content .learn-intro, #learn-content .learn-formula')].filter(e => e.textContent.trim().length > 12 && e.getBoundingClientRect().width > 0);
  const velikosti = tx.map(e => parseFloat(getComputedStyle(e).fontSize) * zoom);
  const m = document.querySelector('#learn-content');
  return { zoom, tridaProj: document.documentElement.classList.contains('projektor'), nejmensi: velikosti.length ? Math.min(...velikosti) : 0, n: velikosti.length,
    sw: document.documentElement.scrollWidth, iw: window.innerWidth, url: location.pathname.split('/').pop() + location.search,
    obsah: (m ? m.textContent : '').replace(/\u00A0/g, ' '), napoveda: !!document.getElementById('teorie-napoveda') && getComputedStyle(document.getElementById('teorie-napoveda')).display !== 'none',
    hra: (() => { const a = document.querySelector('#teorie-nav .rt-hra'); return !!a && getComputedStyle(a).display !== 'none'; })(),
    anim: [...document.querySelectorAll('#learn-content .learn-anim')].map(d => d.open) };
};
const HRY = (process.env.HRY || '3,6,8,9').split(',').map(Number);
const ZARIZENI = [['1920×1080', 1920, 1080], ['1280×720', 1280, 720], ['1024×768', 1024, 768]];

async function zarizeni(br, base, [dev, w, h], hry) {
  const ctx = await br.newContext({ viewport: { width: w, height: h } });
  await ctx.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const pg = await ctx.newPage();
  const chyby = []; pg.on('pageerror', e => chyby.push(String(e.message).slice(0, 140)));
  const cekej = async () => { await pg.waitForFunction(() => document.querySelector('#s-learn.active') && document.querySelector('#teorie-nav'), null, { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(300); };
  for (const g of hry) {
    const hra = `/projects/rpg-mat-${g}.html`;
    // — běžný režim: žádné zvětšení —
    await pg.goto(base + hra + '?teorie=2-1'); await cekej();
    let m = await pg.evaluate(MER);
    t(!m.tridaProj && m.zoom === 1 && !m.napoveda && m.hra, `[${dev}] g${g}: běžná teorie má třídu projektor=${m.tridaProj}, zoom ${m.zoom}, nápověda ${m.napoveda}, „Do hry“ ${m.hra}`);
    const bezZoomu = m.nejmensi;
    // — projektor —
    await pg.goto(base + hra + '?teorie=2-1&projektor=1'); await cekej();
    m = await pg.evaluate(MER);
    t(m.tridaProj && m.zoom >= 1.4, `[${dev}] g${g}: projektor nemá třídu (${m.tridaProj}) nebo zoom (${m.zoom})`);
    t(m.n >= 3, `[${dev}] g${g}: v teorii je změřitelných ${m.n} textů`);
    // Čitelnost ze zadní lavice: i NEJMENŠÍ text výkladu (13 px bez zvětšení) je vidět aspoň 18 px a aspoň 1,2 % šířky okna
    // (1920 px → ≥ 23 px; naměřeno 25 px při zvětšení 1,92). Samotný práh v px by přešel i pevný zoom 1,4 na velkém plátně.
    t(m.nejmensi >= bezZoomu * 1.15, `[${dev}] g${g}: nejmenší písmo ${m.nejmensi.toFixed(1)} px proti ${bezZoomu.toFixed(1)} px bez projektoru`);
    t(m.nejmensi >= 18, `[${dev}] g${g}: nejmenší písmo v projektoru ${m.nejmensi.toFixed(1)} px (cíl ≥ 18)`);
    t(m.nejmensi >= w * 0.012, `[${dev}] g${g}: nejmenší písmo ${m.nejmensi.toFixed(1)} px je ${(m.nejmensi / w * 100).toFixed(2)} % šířky okna (cíl ≥ 1,2 %)`);
    t(m.sw <= m.iw, `[${dev}] g${g}: v projektoru vodorovné přetečení ${m.sw} > ${m.iw}`);
    t(m.napoveda && !m.hra, `[${dev}] g${g}: v projektoru má být vidět nápověda kláves (${m.napoveda}) a schovaný odkaz „Do hry“ (${m.hra})`);
    t(/projektor=1/.test(m.url), `[${dev}] g${g}: adresa ztratila &projektor=1 (${m.url})`);
    // — klávesy —
    const id0 = m.url.match(/teorie=([0-9]-[0-9])/)[1], obsah0 = m.obsah;
    await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(250);
    let m2 = await pg.evaluate(MER);
    t(/teorie=2-2/.test(m2.url) && m2.obsah !== obsah0 && /projektor=1/.test(m2.url), `[${dev}] g${g}: → po tématu ${id0} dalo ${m2.url}`);
    await pg.keyboard.press('ArrowLeft'); await pg.waitForTimeout(250);
    m2 = await pg.evaluate(MER);
    t(/teorie=2-1/.test(m2.url) && m2.obsah === obsah0, `[${dev}] g${g}: ← nevrátilo téma (${m2.url})`);
    await pg.keyboard.press('f'); await pg.waitForTimeout(300);
    const cela = await pg.evaluate(() => !!document.fullscreenElement);
    t(cela, `[${dev}] g${g}: F neotevřelo celou obrazovku`);
    if (cela) { await pg.keyboard.press('f'); await pg.waitForTimeout(300); t(await pg.evaluate(() => !document.fullscreenElement), `[${dev}] g${g}: druhé F obrazovku nezavřelo`); }
    // šipky nesmí přepínat téma, když patří poli (hledání, posuvník v kresbě) — jen 8. ročník má interaktivní kresbu
    if (g === 8) {
      await pg.goto(base + hra + '?teorie=2-2&projektor=1'); await cekej();
      const a = (await pg.evaluate(MER)).anim;
      t(a.length >= 1 && a.every(Boolean), `[${dev}] g8: animace v projektoru není rozbalená`);
      await pg.focus('.ra input[type=range]'); await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(200);
      m2 = await pg.evaluate(MER);
      t(/teorie=2-2/.test(m2.url), `[${dev}] g8: šipka na posuvníku kresby přepnula téma (${m2.url})`);
    }
  }
  // — poslední a první téma: šipka za konec nic neudělá —
  if (hry.includes(9)) {
    await pg.goto(base + '/projects/rpg-mat-9.html?teorie=1-1&projektor=1'); await cekej();
    await pg.keyboard.press('ArrowLeft'); await pg.waitForTimeout(200);
    t(/teorie=1-1/.test((await pg.evaluate(MER)).url), `[${dev}] g9: ← na prvním tématu změnilo adresu`);
    await pg.goto(base + '/projects/rpg-mat-9.html?teorie=7-3&projektor=1'); await cekej();
    await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(200);
    t(/teorie=7-3/.test((await pg.evaluate(MER)).url), `[${dev}] g9: → na posledním tématu změnilo adresu`);
  }
  // — rám (učitelská konzole): změna tématu UVNITŘ rámu dá vědět rodiči; zpráva nese hru i téma a nikdy neletí do cizího původu —
  if (hry.includes(8)) {
    await pg.goto(base + '/__host.html'); await pg.waitForTimeout(500);
    const f = pg.frames().find(x => x.parentFrame() && /rpg-mat-8\.html/.test(x.url()));
    t(!!f, `[${dev}] rám s teorií se nenačetl`);
    if (f) {
      await f.waitForFunction(() => document.querySelector('#s-learn.active') && document.querySelector('#teorie-nav'), null, { timeout: 8000 }).catch(() => {});
      await pg.evaluate(() => { window.__zpravy.length = 0; });
      await f.click('#teorie-nav [data-rt="dalsi"]').catch(() => t(false, `[${dev}] v rámu chybí tlačítko Další`)); await pg.waitForTimeout(300);
      let z = await pg.evaluate(() => window.__zpravy.slice());
      t(z.length >= 1 && z[z.length - 1].o && z[z.length - 1].d && z[z.length - 1].d.rpgTeorie === 1 && z[z.length - 1].d.mid === '2-2' && z[z.length - 1].d.hra === 'rpg-mat-8.html', `[${dev}] tlačítko Další v rámu: zprávy rodiči ${JSON.stringify(z)}`);
      await pg.evaluate(() => { window.__zpravy.length = 0; document.getElementById('ram').focus(); });
      await f.evaluate(() => document.body.focus());
      await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(300);
      z = await pg.evaluate(() => window.__zpravy.slice());
      t(z.length >= 1 && z[z.length - 1].d && z[z.length - 1].d.mid === '2-3', `[${dev}] šipka uvnitř rámu: zprávy rodiči ${JSON.stringify(z)}`);
    }
  }
  t(chyby.length === 0, `[${dev}] JS chyby: ${chyby.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

(async () => {
  const srv = await server(), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  for (const z of ZARIZENI) await zarizeni(br, base, z, HRY);
  srv.close();

  /* Sabotáže: odpověď serveru se přepíše (soubory se nemění); stačí zařízení 1920×1080 a 8. ročník (má interaktivní kresbu i animaci). */
  const SAB = [
    ['zvětšení se nepoužije', 'rpg-teorie.js', ["'html.projektor #s-learn .wrap{zoom:var(--rt-zoom,1.4);max-width:none}'", "'html.projektor #s-learn .wrap{max-width:none}'"]],
    ['zvětšení je pořád nejmenší možné', 'rpg-teorie.js', ['Math.min(2.2, root.innerWidth / 1000)', 'Math.min(2.2, root.innerWidth / 100000)']],
    ['šipka doprava nic nedělá', 'rpg-teorie.js', ["e.key === 'ArrowRight' || e.key === 'PageDown'", "e.key === 'Nic' || e.key === 'PageDown'"]],
    ['F nedá celou obrazovku', 'rpg-teorie.js', ["else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); celaObrazovka(); }", '']],
    ['šipky patří i polím a videu', 'rpg-teorie.js', ["if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'VIDEO') return;", '']],
    ['animace v projektoru není rozbalená', 'rpg-teorie.js', ["if (st.projektor) document.querySelectorAll('#learn-content .learn-anim').forEach(d => { d.open = true; });", '']],
    ['projektor se zapne vždy', 'rpg-teorie.js', ['if (st.projektor) zapniProjektor();', 'zapniProjektor();']],
    ['v projektoru zůstane odkaz „Do hry“', 'rpg-teorie.js', ["'html.projektor #teorie-nav .rt-hra{display:none}',", '']],
    ['rám nedá konzoli vědět o změně tématu', 'rpg-teorie.js', ['    oznam(mid);\n  }', '  }']]
  ];
  for (const [popis, soubor, prepis] of SAB) {
    const s = await server({ [soubor]: prepis }), b = 'http://127.0.0.1:' + s.address().port;
    const ok0 = ok, bad0 = bad; let vyjimka = '';
    ticho = true;
    try { await zarizeni(br, b, ZARIZENI[0], [8]); } catch (e) { vyjimka = String(e.message).slice(0, 60); }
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
