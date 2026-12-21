/* Virtuální „Safari“: přijímačky v SKUTEČNÉM enginu WebKit (WebKitGTK) na velikosti iPadu.
   Playwrightův WebKit se z cloudu stáhnout nedá (403), proto se ovládá WebKitWebDriver z balíčků Ubuntu:
     apt-get install -y webkit2gtk-driver xvfb fonts-dejavu-core fonts-liberation
   node tools/safari-sonda.cjs [out=cesta] [vp=ipad-vyska,ipad-sirka] [co=prijimacky,rpg,teorie,hub,konzole,zpet] [hry=3,4,5,6,7,8,9] [mazlicek=ano] [hd=ano]

   CO TO JE: stejné jádro (WebCore + JavaScriptCore, 605.1.15) jako Safari — chytí rozdíly v JS a CSS proti
   Chromiu (nepodporovaná syntaxe, jiné rolování při zaostření pole, jiné měření rozložení).
   CO TO NENÍ: iPadOS. Chybí dotyková klávesnice, hrubé ukazovátko (`pointer: coarse` je v GTK vždy false, takže
   se nespustí cesty „klepnutí otevře okno přes celou obrazovku“ a CSS `@media (pointer: coarse)` platí jen
   v Chromiu), pozastavení stránky při zamčení tabletu a zrušení karty při nedostatku paměti.
   Proto se otevření celé obrazovky konstrukce dělá tlačítkem Zvětšit a tah prstem skutečnými dotykovými
   událostmi WebDriveru (pointerType touch).

   RPG hry 3.–9. ročník (`co=rpg`): načtení bez chyb, žádné vodorovné přetečení, PRÁVĚ JEDNA aktivní obrazovka, tlačítko startu
   se dá zasáhnout a skutečným kliknutím WebDriveru (to selže, když ho něco zakrývá — přesně vada z iPadu na šířku, kvůli které
   hra nešla spustit skoro měsíc), start → mapa → oblast → mise → boj, odpověď do pole (nebo volbou) → ÚTOK → DÁLE zasažitelné
   a skutečným kliknutím posune úlohu. Odpověď se bere z `BT.tasks[BT.idx]` (správná, aby se dalo pokračovat).

   Teorie (`co=teorie`): stránka `projects/teorie.html` — hledání skutečnými klávesami (bez diakritiky, ohnutý tvar, symbol √, nic nenalezeno),
   zvýraznění, filtr ročníku a stav v adrese (`?hledej=&rocnik=`), projektor (`zoom` s proměnnou, adresa stránky), ↓ a Esc v poli, Enter
   i klik na výsledek otevřou výklad ve hře a „← ZPĚT“ vrátí na výsledky. Lišta hledání v učitelské konzoli se tu nezkouší (chce přihlášení).

   Hub (`co=hub`): téma a efekt vítězství z obchodu v `rpg-matematika.html` — pozadí tématu (`canvas[data-tema]`: právě jedno, fixed, z-index −1,
   nechytá dotyk, nakreslené, `--panel` podle tématu, bez přetečení), přepnutí tématu, „▶ NÁHLED 4 s“ a „▶ UKÁZKA“ skutečným kliknutím WebDriveru
   (plátno efektu, nápis se vejde do okna, po skončení nic nezůstane), snížený pohyb zastaví pozadí. Do 11. 12. 2026 hub téma nezapojoval.
   Od 13. 12. 2026 i hrdina spolužáka v řádcích žebříčků (`RPGKosmetika.rowAvatar`: plátno 32 × 32, rám a poprsí ve skinu spolužáka).

   Učitelská konzole (`co=konzole`): `projects/rpg-ucitel.html` s napodobeninou cloudu z `tests/ic-konzole-mock.cjs` (vkládá ji server; konzole se jinak
   chce přihlásit) — pixelový hrdina u žáků s rámečkem nebo skinem na kartách Infocentra a v přehledu žáků (plátno 32 × 32 nakreslené, rám, červený skin,
   ostré pixely), žák bez nich má dál iniciálu, peněženka se v konzoli nenačítá; od 14. 12. 2026 i hrdina v řádcích panelu Týmy (živý souboj). Od 13. 12. 2026.

   Návrat tlačítkem Zpět (`co=zpet`): WebKit vrací stránku z paměti (bfcache) a pole s autocomplete="off" po `pageshow` VYPRÁZDNÍ — naměřeno 15. 12. 2026
   na syntetické stránce: text, číslo, hledání, e-mail, psaná i skriptem nastavená hodnota, skryté pole i pole vytvořené skriptem; hodnotu nechá pole bez
   atributu, s `autocomplete="name"` i s neplatnou hodnotou. Kontroluje pole, jejichž hodnota patří ke stavu stránky (jméno na certifikátu Cesty peněz
   a goniometrie, hledání v učitelské konzoli): po návratu ji mají a shoduje se se zbytkem stránky. Kontrola citlivosti: povolené pole s „off“ (jméno
   hrdiny na úvodu RPG) se vyprázdnit MUSÍ, jinak by předchozí kontroly nic nedokazovaly. Jmenovitý seznam povolených polí hlídá v bráně
   `tests/pole-po-navratu.test.cjs`.

   Pomocný server vkládá do každé stránky sběr chyb (window.__err); externí skripty a písma proxy odmítne hned (403),
   takže se na ně nečeká. Nástroj ničeho v repozitáři nemění. */
'use strict';
const { spawn } = require('child_process');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '..');
const arg = (k, d) => { const a = process.argv.slice(2).find(x => x.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d; };
const OUT = arg('out', path.join(os.tmpdir(), 'safari-sonda'));
fs.mkdirSync(OUT, { recursive: true });
const VP = { 'ipad-vyska': [820, 1180], 'ipad-sirka': [1180, 820] };
const VYBRANE = arg('vp', 'ipad-vyska,ipad-sirka').split(',').filter(v => VP[v]);
const CO = new Set(arg('co', 'prijimacky,rpg,teorie,hub,konzole,zpet').split(','));
const HRY = arg('hry', '3,4,5,6,7,8,9').split(',').map(Number).filter(g => g >= 3 && g <= 9);
const MAZ = arg('mazlicek', 'ne') === 'ano';      // RPG s aktivním mazlíčkem z obchodu (každá hra jiný druh)
const HD = arg('hd', 'ne') === 'ano';              // RPG s HD arénou (`?hd=1`, pilot 16. 12. 2026): sprity vyhlazené, plátno ve fyzických pixelech
const PETY = { 3: 'pet-sova', 4: 'pet-kocka', 5: 'pet-robot', 6: 'pet-drak', 7: 'pet-jednorozec', 8: 'pet-fenix', 9: 'pet-zlaty-drak' };
const PORT_WD = 4444;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* napodobenina cloudu pro učitelskou konzoli (`co=konzole`): 4 žáci 8. ročníku, tři z nich s rámečkem nebo skinem z obchodu */
const KONZOLE_UID = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
function konzoleMock() {
  const sy = (() => { const d = new Date(); return d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1; })();
  const zaci = [['Anna Nováková', { border: 'border-gold', skin: 'skin-red' }], ['Adam Hrubý', { border: 'border-cyan' }], ['Barbora Lesná', { skin: 'skin-ghost' }], ['Čeněk Dvořák', { title: 'title-lovec' }]];
  const S = { roles: [{ email: 'ucitel@husovaliberec.cz', role: 'teacher' }], session: { user: { id: 'u-uc', email: 'ucitel@husovaliberec.cz', user_metadata: { full_name: 'Učitel' } } },
    classes: [{ id: 'c1', name: 'Osmá B', section: 'B', cohort_start_year: sy - 2, archived: false }], members: zaci.map((_, i) => ({ class_id: 'c1', user_id: KONZOLE_UID(i + 1) })), saves: [], vzhled: {} };
  zaci.forEach(([jm, look], i) => { S.saves.push({ user_id: KONZOLE_UID(i + 1), game: 'RPG_MAT_8', name: 'H' + (i + 1), email: 'z' + (i + 1) + '@husovaliberec.cz', full_name: jm, updated_at: new Date().toISOString(), data: { name: 'H' + (i + 1), xp: 100, level: 3, done: {}, ach: {} } }); if (look.border || look.skin) S.vzhled[KONZOLE_UID(i + 1)] = look; });
  return require('../tests/ic-konzole-mock.cjs').mock(S);
}
const KONZOLE = CO.has('konzole') || CO.has('zpet') ? '<script>' + konzoleMock() + '</script>' : '';
const SBER = '<script>window.__err=[];addEventListener("error",function(e){__err.push((e.message||"")+" @"+String(e.filename||"").split("/").pop()+":"+e.lineno)});' +
  'addEventListener("unhandledrejection",function(e){__err.push("promise: "+(e.reason&&e.reason.message||e.reason))});' +
  'var _ce=console.error;console.error=function(){__err.push("console.error: "+[].slice.call(arguments).join(" ").slice(0,160));_ce.apply(console,arguments)};</script>';

function server() {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
      const f = path.normalize(path.join(ROOT, u));
      if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('nf'); }
      let body = fs.readFileSync(f);
      if (f.endsWith('.html')) {
        // sběr chyb se vkládá hned za otevírací <head>; HTML se NEČISTÍ regulárním výrazem (CodeQL: neúplné čištění značek)
        const html = String(body), i = html.toLowerCase().indexOf('<head'), j = i < 0 ? -1 : html.indexOf('>', i);
        const extra = KONZOLE && path.basename(f) === 'rpg-ucitel.html' ? KONZOLE : '';
        body = j < 0 ? html : html.slice(0, j + 1) + SBER + extra + html.slice(j + 1);
      }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(body);
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

const wd = async (m, p, b) => {
  const r = await fetch('http://127.0.0.1:' + PORT_WD + p, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined });
  const j = await r.json(); if (j.value && j.value.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value;
};
const EL = 'element-6066-11e4-a52e-4f735466cecf';

async function otevri(sid, w, h, url) {
  await wd('POST', `/session/${sid}/window/rect`, { width: w, height: h });
  await wd('POST', `/session/${sid}/url`, { url }); await sleep(900);
}
const js = (sid, script, args = []) => wd('POST', `/session/${sid}/execute/sync`, { script, args });
const prvek = async (sid, css) => (await wd('POST', `/session/${sid}/element`, { using: 'css selector', value: css }))[EL];
const klik = async (sid, css) => wd('POST', `/session/${sid}/element/${await prvek(sid, css)}/click`, {});
const snimek = async (sid, nazev) => { const b = await wd('GET', `/session/${sid}/screenshot`); fs.writeFileSync(path.join(OUT, nazev + '.png'), Buffer.from(b, 'base64')); };
// tah prstem: skutečné dotykové události (pointerType touch)
const tahPrstem = (sid, body) => wd('POST', `/session/${sid}/actions`, { actions: [{ type: 'pointer', id: 'prst', parameters: { pointerType: 'touch' }, actions: [
  { type: 'pointerMove', duration: 0, x: Math.round(body[0].x), y: Math.round(body[0].y), origin: 'viewport' }, { type: 'pointerDown', button: 0 },
  ...body.slice(1).map(p => ({ type: 'pointerMove', duration: 40, x: Math.round(p.x), y: Math.round(p.y), origin: 'viewport' })), { type: 'pointerUp', button: 0 }] }] });

let pass = 0, fail = 0; const nalezy = [];
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✅ ' + m); } else { fail++; nalezy.push(m + (d ? ' — ' + d : '')); console.log('  ❌ ' + m + (d ? ' — ' + d : '')); } };

const STRANKY = ['index', 'test', 'procvicovani', 'diagnostika', 'statistiky', 'konstrukce', 'doplnky'];

(async () => {
  const srv = await server(); const base = 'http://127.0.0.1:' + srv.address().port + '/projects/prijimacky-matematika/';
  const drv = spawn('xvfb-run', ['-a', '-s', '-screen 0 1400x1500x24', 'WebKitWebDriver', '--port=' + PORT_WD], { stdio: 'ignore' });
  let sid = null;
  try {
    for (let i = 0; i < 40; i++) { try { const st = await wd('GET', '/status'); if (st.ready) break; } catch (e) { /* ještě startuje */ } await sleep(500); }
    const s = await wd('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } });
    sid = s.sessionId; console.log('WebKit ' + s.capabilities.browserVersion + ' — ' + await js(sid, 'return navigator.userAgent'));

    for (const vp of (CO.has('prijimacky') ? VYBRANE : [])) {
      const [w, h] = VP[vp]; console.log('\n══ ' + vp + ' (' + w + '×' + h + ') ══');

      // 1) stránky: načtou se bez chyb a nepřetékají
      for (const p of STRANKY) {
        await otevri(sid, w, h, base + p + '.html'); await sleep(400);
        const r = await js(sid, 'return {err:window.__err||["sběr chyb chybí"],sw:document.documentElement.scrollWidth,iw:innerWidth,t:document.title.length}');
        ok(r.err.length === 0 && r.t > 0, p + ': načte se bez chyb v konzoli', r.err.join(' | '));
        ok(r.sw <= r.iw + 1, p + ': nepřetéká vodorovně', 'scrollWidth ' + r.sw + ' > ' + r.iw);
      }

      // 2) test nanečisto: start, odpočet, zaostření pole pod přišpendleným odpočtem, odevzdání
      await otevri(sid, w, h, base + 'test.html');
      await klik(sid, '#cm-gate .pz-btn.primary'); await sleep(600);
      const t0 = await js(sid, 'return document.getElementById("cm-timer-v").textContent'); await sleep(2300);
      const t1 = await js(sid, 'return document.getElementById("cm-timer-v").textContent');
      ok(t0 !== t1 && /^\d+:\d\d$/.test(t1), 'test: odpočet běží (' + t0 + ' → ' + t1 + ')');
      // Šipka zpět (Shift+Tab) z posledního pole přes všechna ostatní: rolování při zaostření dělá prohlížeč sám.
      // (Volání el.focus() ze skriptu stránku v tomhle WebKitu neposune, takže by se měřilo naprázdno.)
      await js(sid, 'window.scrollTo(0,document.documentElement.scrollHeight)');
      const polePosl = await js(sid, 'const i=document.querySelectorAll("#cm-tasks input[type=text]");return i.length-1');
      await js(sid, 'document.querySelectorAll("#cm-tasks input[type=text]")[arguments[0]].focus()', [polePosl]);
      const kryti = [];
      for (let i = 0; i < 16; i++) {
        const akt = (await wd('GET', `/session/${sid}/element/active`))[EL];
        await wd('POST', `/session/${sid}/element/${akt}/value`, { text: '\uE008\uE004\uE000' }); await sleep(120);
        kryti.push(await js(sid, 'const a=document.activeElement,t=document.getElementById("cm-timer").getBoundingClientRect(),r=a.getBoundingClientRect();return a.matches("#cm-tasks input")?Math.round(r.top-t.bottom):null'));
      }
      const meritelne = kryti.filter(x => x !== null);
      ok(meritelne.length >= 4 && meritelne.every(x => x >= 0), 'test: pole zaostřené šipkou zpět nezůstane pod odpočtem (nejmenší odstup ' + Math.min(...meritelne) + ' px z ' + meritelne.length + ' polí)', kryti.join(','));
      const prvni = await prvek(sid, '#cm-tasks input[type=text]');
      await wd('POST', `/session/${sid}/element/${prvni}/value`, { text: '42' });
      ok(await js(sid, 'return document.querySelector("#cm-tasks input[type=text]").value') === '42', 'test: do pole jde psát');
      // Návrat tlačítkem Zpět: WebKit vrací stránku z paměti (bfcache) a pole s autocomplete="off" při tom VYPRÁZDNÍ, test ale běží dál —
      // napsané odpovědi by zmizely z polí i z uloženého průběhu (nalezeno 9. 12. 2026; v Chromiu se to neprojeví). Odchod a návrat jde skutečnou historií.
      await js(sid, 'window.__m=1;document.querySelectorAll("#cm-tasks input[type=text]")[3].value="17"');
      await js(sid, 'setTimeout(function(){location.href="index.html"},50)'); await sleep(1300);
      await js(sid, 'setTimeout(function(){history.back()},50)'); await sleep(1900);
      const nav = await js(sid, 'const i=[...document.querySelectorAll("#cm-tasks input[type=text]")];return {m:window.__m||null,a:i[0]?i[0].value:null,b:i[3]?i[3].value:null,on:typeof CM!=="undefined"&&CM.on}');
      ok(nav.m === 1, 'test: po Zpět se stránka vrátila z paměti (jinak se kontrola netýká toho, co má)', JSON.stringify(nav));
      ok(nav.on && nav.a === '42' && nav.b === '17', 'test: po návratu Zpět zůstanou napsané odpovědi a test běží dál', JSON.stringify(nav));
      await snimek(sid, vp + '-test-bezi');
      const kn = await js(sid, 'return document.querySelectorAll("#cm-tasks .cm-kn").length');
      ok(kn === 2, 'test: úlohy 9 a 10 jsou rýsovací okna (' + kn + ')');
      await js(sid, 'cmSubmit(false)'); await sleep(400);
      ok(await js(sid, 'return document.getElementById("cm-end").style.display!=="none" && !CM.on'), 'test: odevzdání ukáže výsledek');
      await snimek(sid, vp + '-test-konec');

      // 3) konstrukce: tah prstem v oknu přes celou obrazovku
      await otevri(sid, w, h, base + 'konstrukce.html');
      await js(sid, 'document.getElementById("kn-typ").selectedIndex=0; knNova();'); await sleep(400);
      await klik(sid, '#kn-okno [data-a="zvetsit"]'); await sleep(500);
      ok(await js(sid, 'return document.body.classList.contains("kn-full-on")'), 'konstrukce: okno se otevře přes celou obrazovku');
      await klik(sid, '#kn-nastroje [data-n="ruka"]');
      const r0 = await js(sid, 'const r=document.getElementById("kn-svg").getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height,n:document.getElementById("kn-zak").children.length}');
      ok(r0.w > 300 && r0.h > 200, 'konstrukce: kreslicí plocha má rozumnou velikost (' + Math.round(r0.w) + '×' + Math.round(r0.h) + ')');
      const x0 = r0.x + r0.w * 0.25, y0 = r0.y + r0.h * 0.5, x1 = r0.x + r0.w * 0.75;
      const body = Array.from({ length: 12 }, (_, i) => ({ x: x0 + (x1 - x0) * i / 11, y: y0 + Math.sin(i) * 2 }));
      await tahPrstem(sid, body); await sleep(500);
      const n1 = await js(sid, 'return document.getElementById("kn-zak").children.length');
      ok(n1 === r0.n + 1, 'konstrukce: tah prstem (dotykové události) nakreslí čáru (' + r0.n + ' → ' + n1 + ')');
      await snimek(sid, vp + '-konstrukce-tah');
      const sw = await js(sid, 'return document.documentElement.scrollWidth<=innerWidth+1 && document.getElementById("kn-full").scrollWidth<=innerWidth+1');
      ok(sw, 'konstrukce: celá obrazovka nepřetéká');
    }

    /* ══ RPG hry: start, mapa, mise, boj ══ */
    const baseRpg = 'http://127.0.0.1:' + srv.address().port + '/projects/';
    const zasahne = (sid2, css) => js(sid2, 'const b=document.querySelector(arguments[0]);if(!b)return {nenalezeno:true};const r=b.getBoundingClientRect();' +
      'const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {vidi:!!e&&(e===b||b.contains(e)),y:Math.round(r.top),b:Math.round(r.bottom),h:innerHeight}', [css]);
    for (const vp of (CO.has('rpg') ? VYBRANE : [])) {
      const [w, h] = VP[vp]; console.log('\n══ RPG · ' + vp + ' (' + w + '×' + h + ') ══');
      for (const g of HRY) {
        const hra = 'g' + g + ' ' + vp;
        try {
          await otevri(sid, w, h, baseRpg + 'rpg-mat-' + g + '.html' + (HD ? '?hd=1' : '')); await sleep(500);
          if (MAZ) {   // peněženka s mazlíčkem se čte při načtení stránky, proto se stránka otevře znovu
            await js(sid, 'localStorage.setItem("RPG_HUB_WALLET", JSON.stringify({credits:0,cosmetics:{owned:[arguments[0]],active:{pet:arguments[0]}},settings:{sponkaEnabled:true}}))', [PETY[g]]);
            await otevri(sid, w, h, baseRpg + 'rpg-mat-' + g + '.html' + (HD ? '?hd=1' : '')); await sleep(500);
          }
          const z = await js(sid, 'return {err:window.__err||["sběr chyb chybí"],sw:document.documentElement.scrollWidth,iw:innerWidth,akt:document.querySelectorAll(".screen.active").length}');
          ok(z.err.length === 0, hra + ': načte se bez chyb v konzoli', z.err.join(' | '));
          ok(z.sw <= z.iw + 1, hra + ': nepřetéká vodorovně', 'scrollWidth ' + z.sw + ' > ' + z.iw);
          ok(z.akt === 1, hra + ': na úvodu je vidět právě jedna obrazovka (' + z.akt + ')');
          // start: tlačítko je zasažitelné a skutečné kliknutí WebDriveru ho trefí (zakryté tlačítko = „element click intercepted“)
          const SB = '#s-intro button[onclick="startGame()"]';
          const hit = await zasahne(sid, SB);
          ok(hit.vidi && hit.b <= hit.h + 1, hra + ': tlačítko startu je zasažitelné a v okně', JSON.stringify(hit));
          await wd('POST', `/session/${sid}/element/${await prvek(sid, '#ni')}/value`, { text: 'SAFARI' });
          await klik(sid, SB); await sleep(500);
          ok(await js(sid, 'return document.getElementById("s-map").classList.contains("active")&&document.querySelectorAll(".screen.active").length===1'), hra + ': start otevře mapu (jedna aktivní obrazovka)');
          await js(sid, 'S.tutorialDone=true;saveS();');            // úvodní návod by u skutečného dítěte překryl ovládání; tady se měří hra, ne návod
          if (MAZ) {   // plovoucí mazlíček: na mapě vidět (na šířku v kartě hrdiny), v teorii ne (rozhoduje jednou za 12 snímků, proto čekání)
            await sleep(700);
            const pm = await js(sid, 'const s=document.getElementById("rw-sponka");return s?{vidi:s.style.visibility==="visible",karta:!!s.closest("#map-hrdina"),sirka:innerWidth>innerHeight}:null');
            ok(pm && pm.vidi && pm.karta === pm.sirka, hra + ': plovoucí mazlíček je na mapě vidět, na šířku v kartě hrdiny', JSON.stringify(pm));
            await js(sid, 'startLearn(AREAS[0].missions[0].id)'); await sleep(700);
            ok(await js(sid, 'return document.getElementById("rw-sponka").style.visibility==="hidden"&&document.getElementById("s-learn").classList.contains("active")'), hra + ': v teorii mazlíček není');
            await js(sid, 'go("map");renderMap();'); await sleep(400);
          }
          // mapa → oblast → mise → boj skutečnými kliky
          const uzel = await js(sid, 'return [...document.querySelectorAll("#map-grid .map-node")].findIndex(n=>/VSTUP/.test(n.textContent))');
          ok(uzel >= 0, hra + ': na mapě je odemčená oblast');
          await klik(sid, `#map-grid .map-node:nth-child(${uzel + 1})`); await sleep(400);
          ok(await js(sid, 'return document.getElementById("s-area").classList.contains("active")&&document.querySelectorAll(".screen.active").length===1'), hra + ': oblast se otevře');
          await klik(sid, '#mission-list .ms-item:nth-child(1)'); await sleep(1300);
          const boj = await js(sid, 'return {akt:document.querySelectorAll(".screen.active").length,boj:document.getElementById("s-battle").classList.contains("active"),mc:!!BT.mcMode,yn:isYN(BT.tasks[BT.idx]),idx:BT.idx,ans:String(BT.tasks[BT.idx].ans),err:window.__err}');
          ok(boj.boj && boj.akt === 1, hra + ': mise otevře boj (jedna aktivní obrazovka)');
          ok(boj.err.length === 0, hra + ': start a boj proběhnou bez chyb v konzoli', boj.err.join(' | '));
          if (HD) {   // HD aréna ve skutečném WebKitu: příznak platí, bitmapa = CSS rozměr × k, sprity se upekly bez chyby
            await sleep(900);
            const hdi = await js(sid, 'const A=window["RPGSprites"+arguments[0]],c=document.getElementById("bt-arena"),r=c.getBoundingClientRect();return A&&A.hdInfo?{hd:A.isHd(),k:A.hdInfo().k,bitmap:A.hdInfo().bitmap,css:[Math.round(r.width),Math.round(r.height)],dpr:devicePixelRatio,err:window.__err}:null', [g]);
            ok(hdi && hdi.hd && hdi.bitmap[0] === Math.round(hdi.css[0] * hdi.k) && hdi.err.length === 0, hra + ': HD aréna je zapnutá (bitmapa = CSS × k) a bez chyb v konzoli', JSON.stringify(hdi));
          }
          if (MAZ) {
            await sleep(900);
            const pv = await js(sid, 'const s=document.getElementById("rw-sponka");return {arena:window.__petVArene===true,sponkaSchovana:!s||s.style.visibility==="hidden",modul:typeof RPGMazlicci!=="undefined"}');
            ok(pv.modul && pv.arena, hra + ': mazlíček ' + PETY[g] + ' je v aréně (`__petVArene`)', JSON.stringify(pv));
            ok(pv.sponkaSchovana, hra + ': plovoucí sponka je v boji schovaná', JSON.stringify(pv));
          }
          await snimek(sid, vp + '-g' + g + '-boj');
          // odpověď: text do pole + ÚTOK, volbou, nebo ANO/NE; správná, aby šlo pokračovat
          if (boj.mc) {
            await js(sid, 'const t=BT.tasks[BT.idx];const b=[...document.querySelectorAll("#mc-grid .mc-btn")].find(x=>[x.textContent,x.textContent.replace(/^\\s*[A-D](?=[\\s\\d−-])\\s*/,"")].some(v=>checkAns(v,t.ans)));if(b)b.setAttribute("data-sonda","1")');
            await klik(sid, '#mc-grid [data-sonda="1"]');
          } else if (boj.yn) {
            await js(sid, 'answerYN(BT.tasks[BT.idx].ans.toUpperCase())');
          } else {
            const ZA = await zasahne(sid, '#attack-btn');
            ok(ZA.vidi && ZA.b <= ZA.h + 1, hra + ': tlačítko ÚTOK je zasažitelné a v okně', JSON.stringify(ZA));
            await wd('POST', `/session/${sid}/element/${await prvek(sid, '#bt-ans')}/value`, { text: boj.ans });
            await klik(sid, '#attack-btn');
          }
          await sleep(700);
          const po = await js(sid, 'const n=document.getElementById("next-btn");const r=n?n.getBoundingClientRect():null;return {viditelne:!!n&&getComputedStyle(n).display!=="none"&&r.width>0,err:window.__err}');
          ok(po.viditelne, hra + ': po správné odpovědi je vidět DÁLE');
          if (po.viditelne) {
            const ZD = await zasahne(sid, '#next-btn');
            ok(ZD.vidi && ZD.b <= ZD.h + 1, hra + ': tlačítko DÁLE je zasažitelné a v okně', JSON.stringify(ZD));
            await klik(sid, '#next-btn'); await sleep(900);
            const dal = await js(sid, 'return {idx:BT.idx,akt:document.querySelectorAll(".screen.active").length,err:window.__err}');
            ok(dal.idx === boj.idx + 1, hra + ': DÁLE posune úlohu (' + boj.idx + ' → ' + dal.idx + ')');
            ok(dal.akt === 1 && dal.err.length === 0, hra + ': po DÁLE zůstává jedna obrazovka a žádná chyba', dal.err.join(' | '));
          }
          const sw2 = await js(sid, 'return document.documentElement.scrollWidth<=innerWidth+1');
          ok(sw2, hra + ': boj nepřetéká vodorovně');

          /* trénink, teorie a věž: na šířku (≥ 900 px) dvě části vedle sebe (rpg-siroke.css), na výšku beze změny — v SKUTEČNÉM WebKitu
             (jiná podpora `:has()` uvnitř `:not()`, `column-span`, `[style*=…]` než v Chromiu) */
          const naSirku = w > h && w >= 900;
          await js(sid, 'go("train"); renderTrainPicker();'); await sleep(300);
          const tv = await js(sid, 'const p=[...document.querySelectorAll("#train-list > .panel, #train-list > .train-area")].map(e=>Math.round(e.getBoundingClientRect().left/4));return {oblasti:p.length,sloupcu:new Set(p).size,hra:getComputedStyle(document.getElementById("train-play")).display,sw:document.documentElement.scrollWidth,iw:innerWidth}');
          ok(tv.oblasti >= 7 && (naSirku ? tv.sloupcu >= 2 : tv.sloupcu === 1) && tv.hra === 'none' && tv.sw <= tv.iw + 1, hra + ': výběr tréninku — oblasti ' + (naSirku ? 'vedle sebe' : 'pod sebou') + ', procvičování skryté', JSON.stringify(tv));
          await js(sid, 'const v=[...document.querySelectorAll("#train-list .ms-item, #train-list .train-item")];v[4].setAttribute("data-sonda","1")');
          await klik(sid, '#train-list [data-sonda="1"]'); await sleep(500);
          const th = await js(sid, 'const s=document.querySelector("#train-play > :first-child").getBoundingClientRect(),p=document.getElementById("tr-prob").getBoundingClientRect();return {disp:getComputedStyle(document.getElementById("train-play")).display,vedle:p.left>=s.right+8,sw:document.documentElement.scrollWidth,iw:innerWidth,pick:document.getElementById("train-picker").offsetParent===null,err:window.__err}');
          ok(th.disp === (naSirku ? 'grid' : 'block') && th.vedle === naSirku && th.pick && th.sw <= th.iw + 1 && th.err.length === 0, hra + ': klik na téma spustí trénink (' + (naSirku ? 'stav vlevo, úloha vpravo' : 'pod sebou') + ')', JSON.stringify(th));
          await snimek(sid, vp + '-g' + g + '-trenink');
          await js(sid, 'startLearn(AREAS[0].missions[0].id)'); await sleep(400);
          const te = await js(sid, 'const c=document.getElementById("learn-content");const r=c.getBoundingClientRect();let v=0;c.querySelectorAll("*").forEach(e=>{const q=e.getBoundingClientRect();if(q.width&&(q.right>r.right+2||q.left<r.left-2))v++});return {sloupcu:getComputedStyle(c).columnCount,vyc:v,sw:document.documentElement.scrollWidth,iw:innerWidth,err:window.__err}');
          ok(te.sloupcu === (naSirku ? '2' : 'auto') && te.vyc === 0 && te.sw <= te.iw + 1 && te.err.length === 0, hra + ': teorie — ' + (naSirku ? 'dva sloupce' : 'jeden sloupec') + ', nic nevyčnívá', JSON.stringify(te));
          await snimek(sid, vp + '-g' + g + '-teorie');
          if (g >= 6) {
            await js(sid, 'window.__TW_TESTNOW="2026-05-15T10:00:00";go("tower");renderTowerGate();'); await sleep(900);
            const vz = await js(sid, 'const cv=document.getElementById("tw-canvas"),x=cv.getContext("2d"),W=cv.width,H=cv.height;const d=x.getImageData(W-3,0,3,H).data;let n=0;for(let i=0;i<d.length;i+=4)if(Math.max(d[i],d[i+1],d[i+2])>140)n++;const p=document.querySelector("#s-tower .wrap > .panel").getBoundingClientRect(),b=document.getElementById("tw-gate").getBoundingClientRect();return {bmp:W,cssW:Math.round(cv.getBoundingClientRect().width),okraj:n,vedle:b.left>=p.right+8,sw:document.documentElement.scrollWidth,iw:innerWidth,err:window.__err}');
            ok(vz.vedle === naSirku && vz.okraj === 0 && vz.bmp >= 300 && vz.sw <= vz.iw + 1 && vz.err.length === 0, hra + ': věž — ' + (naSirku ? 'věž vlevo, brána vpravo' : 'pod sebou') + ', hrdina nevyčnívá z plátna', JSON.stringify(vz));
            await klik(sid, '#tw-gate-actions .btn'); await sleep(600);
            ok(await js(sid, 'return TW.on&&document.getElementById("tw-play").offsetParent!==null'), hra + ': klik na vstup do věže spustí výstup');
            await snimek(sid, vp + '-g' + g + '-vez');
          }
        } catch (e) { fail++; nalezy.push(hra + ' VÝJIMKA: ' + e.message); console.log('  ❌ ' + hra + ': výjimka: ' + e.message); }
      }
    }

    /* ══ Teorie: stránka s hledáním (teorie.html) — v SKUTEČNÉM WebKitu ══ */
    for (const vp of (CO.has('teorie') ? VYBRANE : [])) {
      const [w, h] = VP[vp]; console.log('\n══ Teorie · ' + vp + ' (' + w + '×' + h + ') ══');
      const T = baseRpg + 'teorie.html';
      const pockej = async (skript, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await js(sid, skript)) return true; await sleep(150); } return false; };
      const VYSL = 'return document.querySelectorAll("#vypis a.th-v").length>0';
      const vysl = () => js(sid, 'const v=[...document.querySelectorAll("#vypis a.th-v")];return {n:v.length,g:[...new Set(v.map(a=>a.getAttribute("data-g")))],href:v.map(a=>a.getAttribute("href")),marks:document.querySelectorAll("#vypis a.th-v mark").length,' +
        'stav:document.getElementById("stav").textContent,txt:document.getElementById("vypis").textContent.slice(0,4000),pole:document.getElementById("hledej").value,url:location.search,sw:document.documentElement.scrollWidth,iw:innerWidth,err:window.__err||["sběr chyb chybí"]}');
      const pis = async text => {
        await js(sid, 'const i=document.getElementById("hledej");i.value="";i.dispatchEvent(new Event("input",{bubbles:true}));i.focus()');
        await wd('POST', `/session/${sid}/element/${await prvek(sid, '#hledej')}/value`, { text });
      };
      const kde = () => js(sid, 'return location.pathname+location.search');
      const VYKLAD = 'return /rpg-mat-[3-9]\\.html$/.test(location.pathname)&&/teorie=/.test(location.search)';
      try {
        await otevri(sid, w, h, T); await sleep(500);
        let z = await vysl();
        ok(z.err.length === 0, 'teorie: načte se bez chyb v konzoli', z.err.join(' | '));
        ok(z.sw <= z.iw + 1, 'teorie: nepřetéká vodorovně', 'scrollWidth ' + z.sw + ' > ' + z.iw);
        ok(await js(sid, 'return document.querySelectorAll("#rocniky button").length') === 7, 'teorie: ročníky 3–9 jsou tlačítka');
        // hledání: celý text se stáhne až při psaní (líně), výsledky přijdou po stažení
        await pis('zlomky');
        ok(await pockej(VYSL), 'teorie: hledání „zlomky“ vrátí výsledky');
        z = await vysl();
        ok(/^Nalezeno /.test(z.stav), 'teorie: stav oznámí počet nálezů', z.stav);
        ok(z.marks > 0, 'teorie: hledané slovo je zvýrazněné (' + z.marks + ' míst)');
        ok(z.href.length > 0 && z.href.every(x => /^rpg-mat-[3-9]\.html\?teorie=[0-9]-[0-9]$/.test(x)), 'teorie: odkazy vedou jen na výklad ve hře (relativní adresa)', z.href.slice(0, 3).join(' '));
        ok(z.err.length === 0 && z.sw <= z.iw + 1, 'teorie: po hledání žádná chyba a žádné přetečení', z.err.join(' | ') + ' · scrollWidth ' + z.sw + '/' + z.iw);
        await snimek(sid, vp + '-teorie-hledani');
        // pravidla hledání, která stojí na JavaScriptCore: normalizace češtiny, ohýbání, symbol bez písmen, nic nenalezeno
        const hled = async (dotaz, cekejNaNalez) => { await pis(dotaz); if (cekejNaNalez) await pockej(VYSL, 3000); else await sleep(500); return vysl(); };
        const bez = await hled('uhel', true);
        ok(bez.n > 0 && /úh/i.test(bez.txt), 'teorie: „uhel“ (bez diakritiky) najde témata s „úhel“ (' + bez.n + ')');
        const ohnuty = await hled('zlomku', true);
        ok(ohnuty.n > 0, 'teorie: ohnutý tvar „zlomku“ najde témata (' + ohnuty.n + ')');
        const odm = await hled('√', true);
        ok(odm.n > 0, 'teorie: samotný symbol „√“ se hledá doslova (' + odm.n + ')');
        const nic = await hled('xqzvw', false);
        ok(nic.n === 0 && /Nic nenalezeno/.test(nic.stav), 'teorie: nesmyslný dotaz → „Nic nenalezeno“', nic.stav);
        // filtr ročníku s počty, propsaný do adresy
        await hled('zlomky', true);
        const chip = await js(sid, 'const b=[...document.querySelectorAll("#filtr button")];const t=b.find(x=>/^5\\. ročník/.test(x.getAttribute("aria-label")||""));if(t)t.setAttribute("data-sonda","1");return {n:b.length,skryty:document.getElementById("filtr").hidden,nalezen:!!t}');
        ok(chip.n >= 3 && !chip.skryty && chip.nalezen, 'teorie: filtr ročníku s počty je vidět (' + chip.n + ' tlačítek)', JSON.stringify(chip));
        if (chip.nalezen) {
          await klik(sid, '#filtr [data-sonda="1"]'); await sleep(400);
          z = await vysl();
          ok(z.n > 0 && z.g.length === 1 && z.g[0] === '5', 'teorie: filtr „5. ročník“ nechá jen 5. ročník (' + z.n + ' výsledků)', JSON.stringify(z.g));
          ok(/hledej=zlomky/.test(z.url) && /rocnik=5/.test(z.url), 'teorie: hledání i filtr jsou v adrese', z.url);
        }
        // adresa nese stav: odkaz jde poslat
        await otevri(sid, w, h, T + '?hledej=zlomky&rocnik=7'); await pockej(VYSL);
        z = await vysl();
        ok(z.pole === 'zlomky' && z.n > 0 && z.g.length === 1 && z.g[0] === '7', 'teorie: odkaz ?hledej=…&rocnik=7 obnoví hledání i filtr', JSON.stringify({ pole: z.pole, n: z.n, g: z.g }));
        // projektor: zoom s proměnnou, adresa stránky pro děti, výsledky otevírají výklad v projektoru
        await otevri(sid, w, h, T + '?projektor=1&hledej=zlomky'); await pockej(VYSL);
        const pr = await js(sid, 'const k=document.getElementById("kde");return {cls:document.documentElement.classList.contains("projektor"),zoom:parseFloat(getComputedStyle(document.body).zoom),kde:getComputedStyle(k).display,adr:document.getElementById("kde-adresa").textContent,href:[...document.querySelectorAll("#vypis a.th-v")].map(a=>a.getAttribute("href")),sw:document.documentElement.scrollWidth,iw:innerWidth,err:window.__err||["sběr chyb chybí"]}');
        ok(pr.cls && pr.zoom >= 1.39, 'teorie: projektor zvětší stránku (zoom ' + pr.zoom + ')', JSON.stringify({ cls: pr.cls, zoom: pr.zoom }));
        ok(pr.kde !== 'none' && /teorie\.html/.test(pr.adr), 'teorie: projektor napíše adresu stránky pro děti', pr.kde + ' / ' + pr.adr);
        ok(pr.href.length > 0 && pr.href.every(x => /&projektor=1$/.test(x)), 'teorie: výsledky v projektoru otevírají výklad v projektorovém režimu', pr.href.slice(0, 2).join(' '));
        ok(pr.sw <= pr.iw + 1 && pr.err.length === 0, 'teorie: projektor nepřetéká a nehlásí chyby', 'scrollWidth ' + pr.sw + '/' + pr.iw + ' ' + pr.err.join(' | '));
        await snimek(sid, vp + '-teorie-projektor');
        // klávesy: ↓ přejde na seznam, Esc smaže hledání
        await otevri(sid, w, h, T + '?hledej=zlomky'); await pockej(VYSL);
        await klik(sid, '#hledej');
        await wd('POST', `/session/${sid}/element/${await prvek(sid, '#hledej')}/value`, { text: '' }); await sleep(200);
        ok(await js(sid, 'return document.activeElement.matches("a.th-v")'), 'teorie: ↓ v poli přejde na první výsledek');
        await js(sid, 'document.getElementById("hledej").focus()');
        await wd('POST', `/session/${sid}/element/${await prvek(sid, '#hledej')}/value`, { text: '' }); await sleep(300);
        z = await vysl();
        ok(z.pole === '' && z.n === 0, 'teorie: Esc v poli smaže hledání', JSON.stringify({ pole: z.pole, n: z.n }));
        // Enter otevře první výsledek, ZPĚT z výkladu vrátí na výsledky
        await otevri(sid, w, h, T + '?hledej=zlomky'); await pockej(VYSL);
        await klik(sid, '#hledej');
        await wd('POST', `/session/${sid}/element/${await prvek(sid, '#hledej')}/value`, { text: '' });
        ok(await pockej(VYKLAD), 'teorie: Enter v poli otevře první výsledek (výklad ve hře)', await kde());
        if (await js(sid, VYKLAD)) {
          await sleep(900);
          const vk = await js(sid, 'return {akt:[...document.querySelectorAll(".screen.active")].map(e=>e.id),txt:(document.getElementById("learn-content")||{textContent:""}).textContent.length,err:window.__err||["sběr chyb chybí"],sw:document.documentElement.scrollWidth,iw:innerWidth}');
          ok(vk.akt.length === 1 && vk.akt[0] === 's-learn' && vk.txt > 100, 'teorie → hra: otevře se výklad (jedna obrazovka, ' + vk.txt + ' znaků)', JSON.stringify(vk.akt));
          ok(vk.err.length === 0 && vk.sw <= vk.iw + 1, 'teorie → hra: výklad bez chyb a bez přetečení', vk.err.join(' | ') + ' · scrollWidth ' + vk.sw + '/' + vk.iw);
          await klik(sid, '#learn-back-btn');
          const zpet = await pockej('return /teorie\\.html$/.test(location.pathname)&&document.querySelectorAll("#vypis a.th-v").length>0', 6000);
          ok(zpet, 'teorie: „← ZPĚT“ z výkladu vrátí na výsledky hledání', await kde());
          const poZpet = await js(sid, 'const v=document.querySelectorAll("#vypis a.th-v");return {pole:document.getElementById("hledej").value,n:v.length,url:location.search,stav:document.getElementById("stav").textContent.slice(0,80)}');
          ok(zpet && poZpet.pole === 'zlomky', 'teorie: po návratu je hledání zase vyplněné', JSON.stringify(poZpet));
        }
        // skutečné kliknutí na výsledek
        await otevri(sid, w, h, T + '?hledej=zlomky'); await pockej(VYSL);
        await klik(sid, '#vypis a.th-v');
        ok(await pockej(VYKLAD), 'teorie: klik na výsledek otevře výklad ve hře', await kde());
      } catch (e) { fail++; nalezy.push('teorie ' + vp + ' VÝJIMKA: ' + e.message); console.log('  ❌ teorie ' + vp + ': výjimka: ' + e.message); }
    }

    /* ══ Hub: téma a efekt vítězství z obchodu (rpg-matematika.html) — v SKUTEČNÉM WebKitu ══ */
    for (const vp of (CO.has('hub') ? VYBRANE : [])) {
      const [w, h] = VP[vp]; console.log('\n══ Hub · ' + vp + ' (' + w + '×' + h + ') ══');
      const H = baseRpg + 'rpg-matematika.html';
      const pockej = async (skript, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await js(sid, skript)) return true; await sleep(150); } return false; };
      const PLATNO = 'const c=document.querySelector("canvas[data-tema]");if(!c)return {n:0,html:document.documentElement.dataset.theme||""};const cs=getComputedStyle(c),r=c.getBoundingClientRect(),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let nenul=0,hs=0;for(let i=0;i<d.length;i+=4){if(d[i]+d[i+1]+d[i+2]>0)nenul++;}for(let i=0;i<d.length;i+=7)hs=(Math.imul(hs,31)+d[i])|0;let zasah=0;for(let x=0.03;x<1;x+=0.1)for(let y=0.04;y<1;y+=0.12){if(document.elementFromPoint(innerWidth*x,innerHeight*y)===c)zasah++}return {n:document.querySelectorAll("canvas[data-tema]").length,tema:c.dataset.tema,html:document.documentElement.dataset.theme||"",css:cs.position+"/"+cs.zIndex+"/"+cs.pointerEvents,sirka:r.width,vyska:r.height,iw:innerWidth,ih:innerHeight,kresleno:nenul/(d.length/4),zasah:zasah,hash:hs,panel:getComputedStyle(document.documentElement).getPropertyValue("--panel").trim(),sw:document.documentElement.scrollWidth,err:window.__err||["sběr chyb chybí"]}';
      const stav = () => js(sid, PLATNO);
      try {
        // peněženka s aktivním tématem se nastaví na stránce hubu a stránka se otevře znovu (první vykreslení už téma nese)
        await otevri(sid, w, h, H); await sleep(400);
        await js(sid, 'localStorage.setItem("RPG_HUB_WALLET",JSON.stringify({v:1,credits:9000,cosmetics:{owned:["theme-default","victory-default","skin-emerald","theme-matrix","theme-space","victory-cyber","victory-fireworks"],active:{theme:"theme-space",victory:"victory-default",skin:"skin-emerald"}},settings:{},migrated:{},absorbed:{},life:{}}));localStorage.setItem("RPG_MAT_9",JSON.stringify({name:"TONDA",xp:640,level:7,attrs:{calc:40,geo:22,anal:31,craft:18},done:{},inv:[]}))');
        await otevri(sid, w, h, H); await sleep(700);
        let z = await stav();
        ok(z.n === 1 && z.tema === 'space' && z.html === 'space', 'hub: aktivní téma z peněženky se při otevření zapne (jedno plátno, data-theme)', JSON.stringify([z.n, z.tema, z.html]));
        if (z.n === 1) {
          ok(z.css === 'fixed/-1/none', 'hub: plátno tématu je fixed, z-index −1, nechytá dotyk', z.css);
          ok(Math.abs(z.sirka - z.iw) <= 1 && Math.abs(z.vyska - z.ih) <= 1, 'hub: plátno tématu kryje okno', z.sirka + '×' + z.vyska + ' proti ' + z.iw + '×' + z.ih);
          ok(z.kresleno > 0.9, 'hub: plátno tématu je nakreslené', (z.kresleno * 100).toFixed(0) + ' %');
          ok(z.zasah === 0, 'hub: plátno nechytá zásah v mřížce bodů přes okno', String(z.zasah));
        }
        ok(z.panel === '#070b1a', 'hub: panely mají barvu tématu (--panel)', z.panel);
        ok(z.sw <= z.iw + 1 && z.err.length === 0, 'hub: s tématem nepřetéká a je bez chyb', 'scrollWidth ' + z.sw + '/' + z.iw + ' · ' + z.err.join(' | '));
        await snimek(sid, 'hub-' + vp + '-space');
        // přepnutí a návrat
        await js(sid, 'activateItem("theme-matrix")'); await sleep(300); z = await stav();
        ok(z.n === 1 && z.tema === 'matrix' && z.panel === '#0a1a0f', 'hub: přepnutí na Matrix změní pozadí i barvy panelů', JSON.stringify([z.n, z.tema, z.panel]));
        await js(sid, 'activateItem("theme-default")'); await sleep(300); z = await stav();
        ok(z.n === 0 && z.html === '', 'hub: návrat na výchozí téma plátno odstraní', JSON.stringify([z.n, z.html]));
        // obchod: skutečné kliknutí na NÁHLED
        await js(sid, 'toggleShop();setShopCat("theme",[...document.querySelectorAll(".shop-tab")][3])'); await sleep(400);
        const tl = await js(sid, 'return document.querySelectorAll("#shop-grid .kos-nahled").length');
        ok(tl >= 5, 'hub: u každého tématu s pozadím je tlačítko „▶ NÁHLED 4 s“', String(tl));
        await klik(sid, '#shop-grid .kos-nahled'); await sleep(400); z = await stav();
        ok(z.n === 1 && z.html === z.tema && !!z.tema, 'hub: klik na NÁHLED zapne téma', JSON.stringify([z.n, z.tema, z.html]));
        await sleep(4300); z = await stav();
        ok(z.n === 0 && z.html === '', 'hub: po 4 s se vrátí aktivní (výchozí) téma', JSON.stringify([z.n, z.html]));
        // obchod: UKÁZKA efektu vítězství
        await js(sid, 'setShopCat("victory",[...document.querySelectorAll(".shop-tab")][4])'); await sleep(400);
        const uk = await js(sid, 'return document.querySelectorAll("#shop-grid .kos-uk").length');
        ok(uk >= 4, 'hub: u každého efektu vítězství je tlačítko „▶ UKÁZKA“', String(uk));
        await js(sid, 'document.querySelectorAll("#shop-grid .kos-uk")[document.querySelectorAll("#shop-grid .kos-uk").length-1].scrollIntoView({block:"center"})');
        await js(sid, 'const b=document.querySelectorAll("#shop-grid .kos-uk");b[b.length-1].setAttribute("data-sonda","1")');   // poslední tlačítko se vybere značkou, klik je skutečný
        await klik(sid, '#shop-grid .kos-uk[data-sonda="1"]'); await sleep(450);
        const e = await js(sid, 'const cv=document.querySelectorAll("canvas[data-vitezstvi]"),b=document.querySelectorAll(".victory-banner");const o={cv:cv.length,nb:b.length};if(cv[0]){const cs=getComputedStyle(cv[0]);o.css=cs.position+"/"+cs.zIndex+"/"+cs.pointerEvents}if(b[0]){const cs=getComputedStyle(b[0]);o.bcss=cs.position+"/"+cs.zIndex+"/"+cs.pointerEvents;o.sirka=b[0].offsetWidth;o.iw=innerWidth}return o');
        ok(e.cv === 1 && e.css === 'fixed/107/none', 'hub: UKÁZKA zapne plátno efektu (fixed, z-index 107, nechytá dotyk)', JSON.stringify(e));
        ok(e.nb === 1 && e.bcss === 'fixed/108/none' && e.sirka * 1.15 <= e.iw - 8, 'hub: nápis „VÍTĚZSTVÍ!“ je fixed a vejde se do okna', JSON.stringify(e));
        await snimek(sid, 'hub-' + vp + '-ukazka');
        ok(await pockej('return document.querySelectorAll("canvas[data-vitezstvi],.victory-banner").length===0', 6000), 'hub: po skončení efektu nezůstane na stránce nic');
        // hrdina spolužáka v řádku žebříčku a čekárny: plátno 32 × 32 (dlaždice, rám, poprsí ve skinu spolužáka); hub má zdroj hrdiny
        const ra = await js(sid, 'const cv=RPGKosmetika.rowAvatar({frame:"border-gold",skin:"skin-red"});if(!cv)return null;const d=cv.getContext("2d").getImageData(0,0,32,32).data;let c=0,p=0;for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4;if(d[i+3]!==255)p++;if(y>=6&&y<26&&x>=6&&x<26&&d[i]>150&&d[i+1]<110&&d[i+2]<110)c++}return {w:cv.width,h:cv.height,cervene:c,pruhledne:p}');
        ok(ra && ra.w === 32 && ra.h === 32 && ra.cervene > 20 && ra.pruhledne === 0, 'hub: hrdina spolužáka (rowAvatar, rám + „skin-red“) je v WebKitu nakreslený (červených pixelů v poprsí > 20)', JSON.stringify(ra));
        // snížený pohyb
        await js(sid, 'activateItem("theme-matrix");document.getElementById("gp-more").open=true'); await sleep(400);
        const a1 = (await stav()).hash; await sleep(600); const a2 = (await stav()).hash;
        ok(a1 !== a2, 'hub: pozadí tématu se hýbe');
        await klik(sid, '#gp-vfx'); await sleep(500);
        const b1 = (await stav()).hash; await sleep(600); const b2 = (await stav()).hash;
        ok(b1 === b2, 'hub: po zapnutí snížení pohybu se pozadí zastaví');
        await klik(sid, '#gp-vfx'); await sleep(500);
        const c1 = (await stav()).hash; await sleep(600); const c2 = (await stav()).hash;
        ok(c1 !== c2, 'hub: po vypnutí snížení pohybu se pozadí zase hýbe');
        z = await stav();
        ok(z.err.length === 0, 'hub: celý průchod bez chyb v konzoli', z.err.join(' | '));
      } catch (e) { fail++; nalezy.push('hub ' + vp + ' VÝJIMKA: ' + e.message); console.log('  ❌ hub ' + vp + ': výjimka: ' + e.message); }
    }

    /* ══ Učitelská konzole: pixelový hrdina u žáků (Infocentrum, přehled žáků) — v SKUTEČNÉM WebKitu ══ */
    for (const vp of (CO.has('konzole') ? VYBRANE : [])) {
      const [w, h] = VP[vp]; console.log('\n══ Konzole · ' + vp + ' (' + w + '×' + h + ') ══');
      const pockej = async (skript, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await js(sid, skript)) return true; await sleep(150); } return false; };
      const HRDINA = 'const cv=arguments[0]?document.querySelector(arguments[0]):null;if(!cv)return null;const d=cv.getContext("2d").getImageData(0,0,32,32).data;let r=0,ram=0,pr=0;' +
        'for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4;if(d[i+3]!==255)pr++;if(d[i]>150&&d[i+1]<90&&d[i+2]<90&&y>=6&&y<26&&x>=6&&x<26)r++;' +
        'if(!(y>=6&&y<26&&x>=6&&x<26)&&!(d[i]===10&&d[i+1]===18&&d[i+2]===36))ram++;}return {w:cv.width,h:cv.height,css:cv.getBoundingClientRect().width,pix:getComputedStyle(cv).imageRendering,cervene:r,ram:ram,pruhledne:pr};';
      try {
        await otevri(sid, w, h, baseRpg + 'rpg-ucitel.html');
        ok(await pockej('return !document.getElementById("console").classList.contains("hidden")'), 'konzole: načte se přihlášená (napodobenina cloudu)');
        await klik(sid, '.tab[data-tab="infocentrum"]');
        ok(await pockej('return document.querySelectorAll("#ic-cards .ic-card").length===4'), 'konzole: Infocentrum ukáže čtyři karty žáků');
        ok(await pockej('return document.querySelectorAll("#ic-cards .ic-av.hrdina").length===3'), 'konzole: hrdinu mají tři žáci s rámečkem nebo skinem', String(await js(sid, 'return document.querySelectorAll("#ic-cards .ic-av.hrdina").length')));
        const sel = n => '#ic-cards [data-k="' + KONZOLE_UID(n) + '"] .ic-av canvas';
        const a = await js(sid, HRDINA, [sel(1)]), b = await js(sid, HRDINA, [sel(2)]), c = await js(sid, HRDINA, [sel(3)]);
        ok(a && a.w === 32 && a.h === 32 && a.css === 32 && a.pruhledne === 0, 'konzole: hrdina Anny je plátno 32 × 32 (32 px na kartě), celé neprůhledné', JSON.stringify(a));
        ok(a && a.cervene > 20 && a.ram >= 300, 'konzole: Anna má červený skin v poprsí (> 20 pixelů) a zlatý rám kolem', JSON.stringify(a));
        ok(b && b.ram >= 300 && c && c.ram === 0 && c.pruhledne === 0, 'konzole: Adam má rám, Barbora jen skin bez rámu', JSON.stringify([b && b.ram, c && c.ram]));
        ok(a && /pixelated|crisp-edges|optimize-contrast/.test(a.pix), 'konzole: pixely hrdiny jsou ostré (image-rendering)', a && a.pix);
        const k = await js(sid, 'const c=document.querySelector("#ic-cards [data-k=\\"' + KONZOLE_UID(4) + '\\"] .ic-av");return {hrdina:c.classList.contains("hrdina"),platen:c.querySelectorAll("canvas").length,ini:c.querySelector("span").hidden===false,bg:getComputedStyle(c).backgroundColor,wallet:typeof RPGWallet}');
        ok(!k.hrdina && k.platen === 0 && k.ini && k.bg !== 'rgba(0, 0, 0, 0)', 'konzole: žák bez rámečku a skinu má dál iniciálu v barevném čtverci', JSON.stringify(k));
        ok(k.wallet === 'undefined', 'konzole: peněženka se v konzoli nenačítá', k.wallet);
        await js(sid, 'document.getElementById("ic-cards").scrollIntoView({block:"center"})'); await sleep(200);
        await snimek(sid, 'konzole-' + vp + '-infocentrum');
        await klik(sid, '.tab[data-tab="overview"]');
        ok(await pockej('return document.querySelectorAll("tr.user-hdr").length===4&&document.querySelectorAll("tr.user-hdr .kh-av canvas").length===3'), 'konzole: přehled žáků má hrdinu před jmény tří žáků (čtyři řádky)', await js(sid, 'return document.querySelectorAll("tr.user-hdr").length+"/"+document.querySelectorAll("tr.user-hdr .kh-av canvas").length'));
        const t = await js(sid, 'const x=[...document.querySelectorAll("tr.user-hdr .kh-txt")].map(e=>Math.round(e.getBoundingClientRect().left));return {n:x.length,stejne:new Set(x).size===1,sw:document.documentElement.scrollWidth,iw:innerWidth,err:window.__err||[]}');
        ok(t.n === 4 && t.stejne, 'konzole: jména v přehledu začínají pod sebou (prázdné místo u žáka bez hrdiny)', JSON.stringify(t));
        ok(t.sw <= t.iw + 1 && t.err.length === 0, 'konzole: bez přetečení a bez chyb v konzoli', 'scrollWidth ' + t.sw + '/' + t.iw + ' · ' + t.err.join(' | '));
        await snimek(sid, 'konzole-' + vp + '-prehled');
        /* panel Týmy (živý souboj na tabuli): hrdina před jménem hráčů s rámečkem nebo skinem, jména pod sebou, jednořádkový řádek */
        await klik(sid, '.tab[data-tab="infocentrum"]');
        const pl = JSON.stringify([[1, 0, 900], [4, 0, 300], [2, 1, 500], [3, 1, 300]].map(([n, t, s]) => ({ user_id: KONZOLE_UID(n), team: t, display_name: 'Hráč ' + n, score: s, correct_count: 3, last_qi: 3 })));
        await js(sid, 'var iso=new Date().toISOString(),pl=' + pl + ';pl.forEach(function(p){p.last_seen=iso});__db.bitvy=[{id:"b1",game:"RPG_MAT_8",status:"active"}];__db.stavBitvy={battle:{team_mode:true,status:"active",q_index:3,game:"RPG_MAT_8"},teams:{0:900,1:800},players:pl};icTymy();');
        const pocty = 'return document.querySelectorAll("#ic-tymy .ic-tr").length+"/"+document.querySelectorAll("#ic-tymy .ic-th canvas").length';
        ok(await pockej('return document.querySelectorAll("#ic-tymy .ic-tr").length===4&&document.querySelectorAll("#ic-tymy .ic-th canvas").length===3'), 'konzole: panel Týmy ukáže čtyři hráče a hrdinu před jmény tří z nich', await js(sid, pocty));
        const ta = await js(sid, HRDINA, ['#ic-tymy .ic-tr[data-uid="' + KONZOLE_UID(1) + '"] .ic-th canvas']);
        ok(ta && ta.w === 32 && ta.css === 32 && ta.pruhledne === 0 && ta.cervene > 20 && ta.ram >= 300, 'konzole: hrdina Anny v panelu Týmy je 32 × 32, v červeném skinu a ve zlatém rámu', JSON.stringify(ta));
        const tm = await js(sid, 'const r=[...document.querySelectorAll("#ic-tymy .ic-tr")];const x=r.map(function(e){return Math.round(e.querySelector(".ic-tj").getBoundingClientRect().left-e.getBoundingClientRect().left)});return {stejne:new Set(x).size===1,pix:getComputedStyle(document.querySelector("#ic-tymy .ic-th canvas")).imageRendering,vyska:Math.max.apply(null,r.map(function(e){return Math.round(e.getBoundingClientRect().height)})),sw:document.documentElement.scrollWidth,iw:innerWidth,err:window.__err||[]}');
        ok(tm.stejne && /pixelated|crisp-edges|optimize-contrast/.test(tm.pix) && tm.vyska <= 56, 'konzole: v panelu Týmy jsou jména pod sebou, pixely hrdiny jsou ostré a řádek je jednořádkový', JSON.stringify(tm));
        ok(tm.sw <= tm.iw + 1 && tm.err.length === 0, 'konzole: panel Týmy bez přetečení a bez chyb v konzoli', 'scrollWidth ' + tm.sw + '/' + tm.iw + ' · ' + tm.err.join(' | '));
        await js(sid, 'document.getElementById("ic-tymy").scrollIntoView({block:"center"})'); await sleep(200);
        await snimek(sid, 'konzole-' + vp + '-tymy');
      } catch (e) { fail++; nalezy.push('konzole ' + vp + ' VÝJIMKA: ' + e.message); console.log('  ❌ konzole ' + vp + ': výjimka: ' + e.message); }
    }

    /* Návrat tlačítkem Zpět: odchod na jinou stránku a návrat skutečnou historií. Značka `window.__m` přežije jen tehdy, když se stránka vrátila z paměti. */
    if (CO.has('zpet')) {
      const [w, h] = VP['ipad-sirka']; console.log('\n══ Zpět (bfcache) · ipad-sirka (' + w + '×' + h + ') ══');
      const zpet = async c => {
        try {
          await otevri(sid, w, h, baseRpg + c.url); await sleep(c.cekej || 500);
          if (c.prep) { await js(sid, c.prep); await sleep(400); }
          await wd('POST', `/session/${sid}/element/${await prvek(sid, c.sel)}/value`, { text: c.text });
          if (c.po) await sleep(c.po);
          await js(sid, 'window.__m=1;setTimeout(function(){location.href="index.html"},50)'); await sleep(1400);
          await js(sid, 'setTimeout(function(){history.back()},50)'); await sleep(2400);
          const m = await js(sid, 'return window.__m||null');
          ok(m === 1, 'zpět: ' + c.n + ' — stránka se vrátila z paměti (jinak se kontrola netýká toho, co má)', String(m));
          return await js(sid, c.stav, [c.sel]);
        } catch (e) { fail++; nalezy.push('zpět ' + c.n + ' VÝJIMKA: ' + e.message); console.log('  ❌ zpět ' + c.n + ': výjimka: ' + e.message); return null; }
      };
      const JMENO = 'Jana Nováková';
      const a = await zpet({ n: 'Cesta peněz, jméno na certifikátu', url: 'cesta_penez.html', prep: 'showScreen("result");buildResult();', sel: '#cert-name-input', text: JMENO,
        stav: 'return {pole:document.querySelector(arguments[0]).value,cert:document.getElementById("cert-name-display").textContent,STATE:STATE.studentName}' });
      ok(a && a.pole === JMENO && a.cert === JMENO && a.STATE === JMENO, 'zpět: Cesta peněz — jméno na certifikátu zůstane v poli a shoduje se s certifikátem', JSON.stringify(a));
      const b = await zpet({ n: 'goniometrie, jméno na certifikátu', url: 'goniometrie.html', prep: 'showCert();', sel: '#cert-name', text: JMENO,
        stav: 'return {pole:document.querySelector(arguments[0]).value,obrazovka:(document.querySelector(".screen.active")||{}).id}' });
      ok(b && b.pole === JMENO && b.obrazovka === 'cert', 'zpět: goniometrie — jméno na certifikátu zůstane v poli', JSON.stringify(b));
      const k = await zpet({ n: 'konzole, hledání v teorii', url: 'rpg-ucitel.html', cekej: 2500, sel: '#th-hledej', text: 'zlomky', po: 1800,
        stav: 'return {pole:document.querySelector(arguments[0]).value,vysledky:document.querySelectorAll("#th-vysl a.th-v").length,otevrene:!document.getElementById("th-vysl").hidden}' });
      ok(k && k.pole === 'zlomky' && k.otevrene && k.vysledky > 0, 'zpět: konzole — dotaz zůstane v poli a shoduje se s otevřeným seznamem výsledků', JSON.stringify(k));
      // kontrola citlivosti: povolené pole s autocomplete="off" (jméno hrdiny na úvodu) se vyprázdnit MUSÍ — jinak by kontroly výše nic nedokazovaly
      const c = await zpet({ n: 'kontrola citlivosti (jméno hrdiny, autocomplete="off")', url: 'rpg-mat-9.html', sel: '#ni', text: 'ANNA',
        stav: 'return {pole:document.querySelector(arguments[0]).value,obrazovka:(document.querySelector(".screen.active")||{}).id}' });
      ok(c && c.pole === '' && c.obrazovka === 's-intro', 'zpět: kontrola citlivosti — pole s autocomplete="off" se v tomhle WebKitu po návratu vyprázdní (jinak se WebKit změnil a hlídač je zbytečný)', JSON.stringify(c));
    }
  } catch (e) { fail++; nalezy.push('VÝJIMKA: ' + e.message); console.log('  ❌ výjimka: ' + e.message); }
  try { if (sid) await wd('DELETE', '/session/' + sid); } catch (e) { /* už zavřeno */ }
  drv.kill(); srv.close();
  fs.writeFileSync(path.join(OUT, 'souhrn.txt'), `${pass} ✅ / ${fail} ❌\n` + nalezy.join('\n') + '\n');
  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌  (snímky: ${OUT})`);
  process.exit(fail ? 1 : 0);
})();
