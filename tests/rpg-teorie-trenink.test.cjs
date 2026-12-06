/* rpg-teorie-trenink.test.cjs — teorie z procvičování (E3 plánu docs/plan-teorie.md), všech 7 her.
   Playwright, auto-discovery v tests/run-ci.cjs.

   PROČ: do teorie se dalo jen z mapy, trénink na ni odkaz neměl (a „← ZPĚT“ z teorie vedl vždycky do oblasti).
   Tři věci, které se rozbijí tiše a obyčejný test je nevidí:
   (1) návrat z teorie nesmí zahodit rozpracované procvičování — `go('train')` totiž vykreslí výběr témat a
       počítadla i úloha by zmizely; test proto hlídá, že po návratu je STEJNÁ úloha a stejné počítadlo,
   (2) „odkud jsem přišel“ se nesmí lepit: po cestě trénink → teorie → mapa musí teorie otevřená z oblasti
       vracet do oblasti (ne do tréninku),
   (3) bez modulu rpg-teorie.js (stará mezipaměť, selhané stažení) musí „← ZPĚT“ fungovat po starém. */
const fs = require('fs'), path = require('path'), http = require('http');
const R = path.join(__dirname, '..');
const { chromium } = require('playwright');
let ok = 0, bad = 0;
const t = (c, m) => { if (c) ok++; else { bad++; console.log('  ❌ ' + m); } };
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.mp4': 'video/mp4', '.webmanifest': 'application/json' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const fp = path.normalize(path.join(R, u));
  if (!fp.startsWith(R) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end('nf'); }
  r.writeHead(200, { 'content-type': mime[path.extname(fp)] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(r);
});
const HRY = (process.env.HRY || '3,4,5,6,7,8,9').split(',').map(Number); // HRY=3,8 pro rychlý vývoj

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  for (const [dev, w, h, mob] of [['počítač', 1100, 800, 0], ['telefon 360', 360, 740, 1]]) {
    const ctx = await br.newContext({ viewport: { width: w, height: h }, isMobile: !!mob, hasTouch: !!mob });
    await ctx.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    const pg = await ctx.newPage();
    const chyby = []; pg.on('pageerror', e => chyby.push(String(e.message).slice(0, 140)));
    // prvek, který není (nebo není vidět), je nález — ne výjimka, která shodí celý běh a schová zbytek kontrol
    const klik = async sel => { const e = await pg.waitForSelector(sel, { state: 'visible', timeout: 3000 }).catch(() => null); if (!e) { t(false, `[${dev}] prvek „${sel}“ není vidět`); return false; } await e.scrollIntoViewIfNeeded(); const b = await e.boundingBox(); if (mob) await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await pg.waitForTimeout(250); return true; };
    const stav = () => pg.evaluate(() => {
      const vid = e => !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none';
      const norm = s => (s || '').replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
      const q = id => document.getElementById(id);
      const trenovat = [...document.querySelectorAll('#s-learn button')].find(b => /go\('train'\)/.test(b.getAttribute('onclick') || ''));
      return {
        aktivni: [...document.querySelectorAll('.screen.active')].map(e => e.id),
        od: q('s-learn').getAttribute('data-od'),
        obsah: norm((q('learn-content') || {}).textContent),
        picker: q('train-picker').style.display, play: q('train-play').style.display,
        uloha: norm((q('tr-prob') || {}).textContent), spravne: norm((q('tr-correct') || {}).textContent), celkem: norm((q('tr-total') || {}).textContent), serie: norm((q('tr-streak') || {}).textContent),
        titulek: norm((q('tr-title') || {}).textContent),
        trenovat: vid(trenovat), boj: vid(q('learn-battle-btn')),
        tlTeorie: vid(q('tr-teorie')), tlVys: q('tr-teorie') ? Math.round(q('tr-teorie').getBoundingClientRect().height) : 0,
        sw: document.documentElement.scrollWidth, iw: window.innerWidth
      };
    });
    for (const g of HRY) {
      const hra = `/projects/rpg-mat-${g}.html`;
      await pg.goto(base + hra); await pg.waitForTimeout(500);
      await pg.evaluate(() => { const ni = document.getElementById('ni'); if (ni) ni.value = 'Test'; startGame(); go('train'); });
      await pg.waitForTimeout(200);
      const vyb = await pg.evaluate(() => ({ temat: document.querySelectorAll('#train-list .ms-item, #train-list .train-item').length, teorie: document.querySelectorAll('#train-list .learn-btn').length, mise: AREAS.reduce((n, a) => n + a.missions.length, 0) }));
      t(vyb.temat === vyb.mise && vyb.mise >= 15, `[${dev}] g${g}: výběr témat má ${vyb.temat} položek z ${vyb.mise} misí`);
      t(vyb.teorie === vyb.mise, `[${dev}] g${g}: tlačítko Teorie ve výběru témat má ${vyb.teorie} z ${vyb.mise} řádků`);
      if (mob && g >= 6) { const v = await pg.evaluate(() => { const e = document.querySelector('#train-list .learn-btn'); return e ? Math.round(e.getBoundingClientRect().height) : 0; }); t(v >= 40, `[${dev}] g${g}: tlačítko Teorie ve výběru má výšku ${v} px (dotyk)`); }
      t((await stav()).sw <= w, `[${dev}] g${g}: výběr témat přetéká`);
      // — z výběru témat do teorie a zpět na výběr —
      const jm1 = await pg.evaluate(() => AREAS[0].missions[0].name);
      await klik('#train-list .learn-btn'); let s0 = await stav();
      t(s0.aktivni.length === 1 && s0.aktivni[0] === 's-learn' && s0.od === 'vyber' && s0.obsah.includes(jm1.replace(/\u00A0/g, ' ')), `[${dev}] g${g}: Teorie z výběru témat: ${JSON.stringify([s0.aktivni, s0.od])}`);
      await klik('#learn-back-btn'); s0 = await stav();
      t(s0.aktivni.length === 1 && s0.aktivni[0] === 's-train' && s0.picker === 'block' && s0.play === 'none', `[${dev}] g${g}: ZPĚT z teorie vedle výběru nevrátil výběr témat (${JSON.stringify([s0.aktivni, s0.picker, s0.play])})`);
      await klik('#train-list .ms-item, #train-list .train-item');
      let s = await stav();
      t(s.play === 'block' && s.picker === 'none', `[${dev}] g${g}: procvičování se po ťuknutí na téma neotevřelo (play ${s.play})`);
      const mid = await pg.evaluate(() => TR.mid), jmeno = await pg.evaluate(m => { for (const a of AREAS) for (const x of a.missions) if (x.id === m) return x.name; return ''; }, mid);
      await pg.evaluate(() => { TR.correct = 3; TR.total = 5; TR.streak = 2; trStats(); });
      s = await stav();
      t(s.tlTeorie, `[${dev}] g${g}: v procvičování chybí tlačítko „📖 TEORIE“`);
      if (mob) t(s.tlVys >= 40, `[${dev}] g${g}: tlačítko Teorie má výšku ${s.tlVys} px (dotyk)`);
      t(s.sw <= s.iw, `[${dev}] g${g}: hlavička procvičování přetéká (${s.sw} > ${s.iw})`);
      const pred = s;
      // — z procvičování do teorie —
      await klik('#tr-teorie'); s = await stav();
      t(s.aktivni.length === 1 && s.aktivni[0] === 's-learn', `[${dev}] g${g}: po „Teorie“ je aktivní ${JSON.stringify(s.aktivni)}`);
      t(s.obsah.replace(/\u00A0/g, ' ').includes(jmeno.replace(/\u00A0/g, ' ')) && jmeno.length > 2, `[${dev}] g${g}: výklad není k trénované misi ${mid} (${jmeno})`);
      t(s.od === 'trenink', `[${dev}] g${g}: data-od = ${s.od}`);
      t(!s.trenovat && s.boj, `[${dev}] g${g}: z procvičování má být skryté TRÉNOVAT (${s.trenovat}) a vidět BOJOVAT (${s.boj})`);
      // — zpět na rozpracované procvičování —
      await klik('#learn-back-btn'); s = await stav();
      t(s.aktivni.length === 1 && s.aktivni[0] === 's-train' && s.play === 'block' && s.picker === 'none', `[${dev}] g${g}: ZPĚT z teorie nevrátil procvičování (${JSON.stringify([s.aktivni, s.play, s.picker])})`);
      t(s.uloha === pred.uloha && s.uloha.length > 3, `[${dev}] g${g}: po návratu je jiná úloha („${s.uloha.slice(0, 40)}“ místo „${pred.uloha.slice(0, 40)}“)`);
      t(s.spravne === pred.spravne && s.celkem === pred.celkem && s.serie === pred.serie && s.titulek === pred.titulek, `[${dev}] g${g}: počítadla/titulek se po návratu změnily (${s.spravne}/${s.celkem}/${s.serie})`);
      // — odkud jsem přišel se nesmí lepit —
      await klik('#tr-teorie'); await pg.evaluate(() => go('map'));
      await pg.evaluate(m => startLearn(m), mid); s = await stav();
      t(s.od === 'area' && s.trenovat, `[${dev}] g${g}: teorie z oblasti má data-od=${s.od} a viditelné TRÉNOVAT (${s.trenovat})`);
      await klik('#learn-back-btn'); s = await stav();
      t(s.aktivni.length === 1 && s.aktivni[0] === 's-area', `[${dev}] g${g}: ZPĚT z teorie otevřené z oblasti vede na ${JSON.stringify(s.aktivni)}, čekána oblast`);
      // — bez modulu rpg-teorie.js: staré chování —
      await pg.evaluate(m => { window.RPGTeorie = undefined; startLearn(m, 'trenink'); }, mid);
      await klik('#learn-back-btn'); s = await stav();
      t(s.aktivni.length === 1 && s.aktivni[0] === 's-area', `[${dev}] g${g}: bez rpg-teorie.js ZPĚT nefunguje (${JSON.stringify(s.aktivni)})`);
    }
    t(chyby.length === 0, `[${dev}] JS chyby: ${chyby.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  console.log(`\n  VÝSLEDEK: ${ok} ✅  /  ${bad} ❌`);
  await br.close(); srv.close();
  process.exit(bad ? 1 : 0);
})();
