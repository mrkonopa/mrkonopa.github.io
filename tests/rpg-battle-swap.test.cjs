/* ═════════════════════════════════════════════════════════════════════
   Test: VÝMĚNA TÝMŮ V ČEKÁRNĚ živého souboje (fáze 32, klient `rpg-battle-ui.js` + `rpg-cloud.js`).

   Pravidlo od Vojty (3. 12. 2026): žák se nesmí přesunout k druhému týmu sám. Klikne, že chce na druhou
   stranu, a přehodí se teprve ve chvíli, kdy na to klikne někdo z DRUHÉHO týmu — oba si vymění místa.

   Hraje se se čtyřmi skutečnými stránkami (každá je jeden žák s vlastním `RPGBattle`), které sdílí jednu napodobeninu
   serveru v Node (pravidla fáze 32; samotné SQL se zkouší v `sql-phase32`). Dokazujeme:
     1. v čekárně je tlačítko „Chci na druhou stranu“ JEN na mém řádku, nikde jinde, a samo o sobě tým nemění,
     2. po přání vidí žadatel „Čekáš…“ + „Zrušit přání“, hráči z druhého týmu „Vyměnit se“, spoluhráči jen text bez tlačítka,
     3. přijetí z druhého týmu: oba se přehodí, počty týmů zůstanou, oběma se ukáže hláška, přání zmizí,
     4. zrušené přání nejde přijmout (tlačítko zmizí všem),
     5. dva z druhého týmu kliknou na totéž přání současně → projde jeden, druhý dostane „už neplatí“, počty sedí,
     6. starý server bez swap_req / starý rpg-cloud.js bez wrapperů: čekárna jako dřív, žádné tlačítko, žádná chyba,
     7. souboj „každý sám“ tlačítka nemá,
     8. telefon (dotyk): tlačítka ≥ 44 px, písmo ≥ 12 px, nepřetékají, jdou trefit.
   Sabotáže (5): tlačítko Vyměnit se i spoluhráči, překreslení ignoruje přání, tlačítko žádosti i na cizích řádcích,
   bez hlášky po přehození, data-with ukazuje na sebe.
   Spusť: node tests/rpg-battle-swap.test.cjs
   ═════════════════════════════════════════════════════════════════════ */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const EXEC = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function serve(prepis) {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      const f = path.normalize(path.join(ROOT, u));
      if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('nf'); }
      let telo = fs.readFileSync(f);
      const jm = path.basename(f);
      for (const [k, fn] of (prepis || [])) if (k === jm) telo = Buffer.from(fn(telo.toString('utf8')), 'utf8');
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
      r.end(telo);
    });
    s.listen(0, () => res(s));
  });
}

const UID = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const A = UID(1), B = UID(2), C = UID(3), D = UID(4);          // A, C modří (0), B, D červení (1)
const JM = { [A]: 'Anna', [B]: 'Boris', [C]: 'Cyril', [D]: 'Dana' };

/* napodobenina serveru: pravidla fáze 32 (kontrola čekárny, protější tým, přání, výměna, zrušení obou přání) */
function novyServer(rezim) {
  const S = { status: 'lobby', teamMode: rezim !== 'solo', stary: rezim === 'stary', volani: [], players: [A, B, C, D].map((u, i) => ({ user_id: u, display_name: JM[u], score: 0, correct_count: 0, last_qi: -1, team: rezim === 'solo' ? null : (i % 2 === 0 ? 0 : 1), swap_req: false })) };
  S.stav = uid => ({
    battle: { id: 'b1', code: 'WXYZ', status: S.status, q_seed: 7, q_count: 5, q_index: -1, team_mode: S.teamMode },
    players: S.players.map(p => { const o = Object.assign({}, p); if (S.stary) delete o.swap_req; return o; }), me: uid,
    teams: S.teamMode ? { '0': 0, '1': 0 } : null
  });
  S.zadost = (uid, want) => { S.volani.push(['req', uid, want]); const p = S.players.find(x => x.user_id === uid); if (!p || !S.teamMode || S.status !== 'lobby' || p.team == null) return false; p.swap_req = !!want; return true; };
  S.prijeti = (uid, w) => {
    S.volani.push(['acc', uid, w]);
    const me = S.players.find(x => x.user_id === uid), he = S.players.find(x => x.user_id === w);
    if (!me || !he || me === he || !S.teamMode || S.status !== 'lobby' || he.swap_req !== true || me.team == null || he.team == null || me.team === he.team) return false;
    const t = me.team; me.team = he.team; he.team = t; me.swap_req = false; he.swap_req = false; return true;
  };
  /* zábrana souběhu: dokud nedorazí `n` volání přijetí, žádné se nevyřídí (server pak vyřídí první a druhé zamítne,
     jako zámek řádků ve fázi 32). Bez ní první přijetí okamžitě změní stav, druhá stránka při dalším dotazu (150 ms)
     překreslí čekárnu a tlačítko, na které Playwright právě klikal, zmizí → „detached“ a 30 s timeout na pomalém CI. */
  S.drz = n => { S.zabrana = { n, c: 0, brana: null }; S.zabrana.p = new Promise(r => { S.zabrana.brana = r; }); };
  S.cekej = async () => { const z = S.zabrana; if (!z) return; if (++z.c >= z.n) z.brana(); await Promise.race([z.p, sleep(6000)]); };
  S.tymy = () => S.players.filter(p => p.team === 0).length + '/' + S.players.filter(p => p.team === 1).length;
  S.tym = u => S.players.find(p => p.user_id === u).team;
  return S;
}

function harness(base, me, rezim) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>:root{--gold:#19e6e6;--muted:#8895b5}body{margin:0}</style></head><body>
  <script src="${base}/projects/rpg-wallet.js"></script>
  <script>
    window.RPG_BATTLE_9 = { build: function (seed, count) { var a = []; for (var i = 0; i < count; i++) a.push({ text: 'Otázka ' + (i + 1) + '?', choices: ['A', 'B', 'C', 'D'], correct: 0 }); return a; } };
    var ME = '${me}';
    window.RPGCloud = {
      currentUser: () => ({ id: ME }), isStaff: () => false,
      createBattle: () => Promise.resolve({ id: 'b1', code: 'WXYZ', team_mode: true }),
      joinBattle: () => Promise.resolve({ id: 'b1', code: 'WXYZ', team_mode: true }),
      pollBattle: (id, cb) => { const t = setInterval(() => __stav(ME).then(cb), 150); return () => clearInterval(t); },
      battleState: () => __stav(ME),
      ${rezim === 'stary-cloud' ? '' : 'battleSwapRequest: (id, w) => __zadost(ME, w), battleSwapAccept: (id, u) => __prijeti(ME, u),'}
      submitBattleAnswer: () => {}, advanceBattle: () => {}, setBattleStatus: () => {},
      listActiveBattles: () => Promise.resolve([]), myBattleInvites: () => Promise.resolve([]),
      recordBattleResult: () => Promise.resolve(true), rematchBattle: () => Promise.resolve({ id: 'b1' }),
      claimBattleRewards: () => Promise.resolve(null)
    };
  </script>
  <script src="${base}/projects/rpg-battle-ui.js"></script></body></html>`;
}

let pass = 0, fail = 0, SNIM_HOTOVO = false;
const hl = [];
const ok = (n, c, d = '') => { if (c) pass++; else { fail++; hl.push('  ❌ ' + n + (d ? ' — ' + d : '')); } };

/* otevře stránku jednoho žáka, připojí ho do čekárny */
async function otevri(browser, base, srv, me, rezim, telefon) {
  const ctx = await browser.newContext(telefon ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 420, height: 900 } });
  const page = await ctx.newPage();
  const chyby = [];
  page.on('pageerror', e => chyby.push(String(e.message).slice(0, 140)));
  await page.exposeFunction('__stav', uid => srv.stav(uid));
  await page.exposeFunction('__zadost', (uid, w) => srv.zadost(uid, w));
  await page.exposeFunction('__prijeti', async (uid, w) => { await srv.cekej(); return srv.prijeti(uid, w); });
  await page.setContent(harness(base, me, rezim), { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.RPGBattle !== 'undefined', null, { timeout: 8000 });
  await page.evaluate(() => { RPGBattle.open({ game: 'RPG_MAT_9', name: 'Hráč', autoAction: 'join' }); RPGBattle._joinCode('WXYZ'); });
  await page.waitForFunction(() => /Čekárna/.test(document.body.textContent) && document.querySelectorAll('.rpgb-ply').length >= 4, null, { timeout: 6000 });
  return { ctx, page, chyby };
}

/* řádky čekárny: sloupec (0 modří, 1 červení), jméno, tlačítka (text + data-with), poznámka */
const radky = page => page.evaluate(() => Array.from(document.querySelectorAll('#rpgb-ovl .rpgb-ply[data-uid]')).map(r => {
  const sl = r.parentElement, sloupce = Array.from(sl.parentElement.children);
  return {
    uid: r.getAttribute('data-uid'), sloupec: sloupce.indexOf(sl),
    jmeno: (r.querySelector('.rpgb-nm') || {}).textContent,
    tlacitka: Array.from(r.querySelectorAll('button')).map(b => ({ text: b.textContent.trim(), cil: b.getAttribute('data-with'), onclick: b.getAttribute('onclick') })),
    poznamka: Array.from(r.querySelectorAll('.rpgb-swapst')).map(e => e.textContent.trim())
  };
}));
const radek = (rs, u) => rs.find(r => r.uid === u);
const hlaska = page => page.evaluate(() => { const e = document.getElementById('rpgb-swapmsg'); return e ? e.textContent.trim() : null; });
const pockej = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 3500 }).then(() => true).catch(() => false);
const tlac = (page, text) => page.evaluate(t => Array.from(document.querySelectorAll('#rpgb-ovl .rpgb-swap')).filter(b => b.textContent.indexOf(t) >= 0).length, text);

/* ═══ scénáře ═══ */
async function scenarHlavni(browser, base) {
  const nez0 = fail, srv = novyServer('tymy');
  const pa = await otevri(browser, base, srv, A), pb = await otevri(browser, base, srv, B), pc = await otevri(browser, base, srv, C), pd = await otevri(browser, base, srv, D);
  const T = 'výměna: ';
  // 1) před přáním
  let ra = await radky(pa.page);
  ok(T + 'Anna je v modrém sloupci, Boris v červeném (sloupce 0 / 1)', radek(ra, A).sloupec === 0 && radek(ra, B).sloupec === 1, JSON.stringify(ra.map(r => [r.jmeno, r.sloupec])));
  const tlacitekCelkem = ra.reduce((n, r) => n + r.tlacitka.length, 0);
  ok(T + 'v čekárně je JEDINÉ tlačítko — „Chci na druhou stranu“ na vlastním řádku', tlacitekCelkem === 1 && radek(ra, A).tlacitka.length === 1 && /Chci na druhou stranu/.test(radek(ra, A).tlacitka[0].text), JSON.stringify(ra.map(r => r.tlacitka.length)));
  const rb0 = await radky(pb.page);
  ok(T + 'žádné tlačítko neumí přesunout někoho jiného (u cizích řádků žádné)', rb0.filter(r => r.uid !== B).every(r => r.tlacitka.length === 0));
  // 2) Anna pošle přání
  await pa.page.click('.rpgb-swap');
  ok(T + 'server dostal přání Anny, ale tým jí NEZMĚNIL', await pockej(pa.page, () => /Čekáš/.test(document.body.textContent)) && srv.tym(A) === 0 && srv.tymy() === '2/2' && srv.volani.some(v => v[0] === 'req' && v[1] === A && v[2] === true), JSON.stringify(srv.volani));
  ra = await radky(pa.page);
  ok(T + 'žadatel vidí „Čekáš…“ a „Zrušit přání“, žádné „Vyměnit se“', radek(ra, A).tlacitka.length === 1 && /Zrušit přání/.test(radek(ra, A).tlacitka[0].text) && radek(ra, A).poznamka.some(t => /Čekáš/.test(t)), JSON.stringify(radek(ra, A)));
  ok(T + 'Boris (druhý tým) vidí u Anny „Vyměnit se“ s jejím id', await pockej(pb.page, a => !!document.querySelector('#rpgb-ovl .rpgb-swap.go[data-with="' + a + '"]'), A));
  const rb = await radky(pb.page);
  ok(T + 'Boris u Anny nevidí nic jiného a svoje tlačítko „Chci na druhou stranu“ pořád má', radek(rb, A).tlacitka.length === 1 && /Vyměnit se/.test(radek(rb, A).tlacitka[0].text) && radek(rb, B).tlacitka.length === 1 && /Chci na druhou stranu/.test(radek(rb, B).tlacitka[0].text), JSON.stringify([radek(rb, A), radek(rb, B)]));
  if (process.env.SNIMEK && base.indexOf('127.0.0.1') >= 0 && !SNIM_HOTOVO) { SNIM_HOTOVO = true; for (const [n, p] of [['zadatel', pa], ['protistrana', pb], ['spoluhrac', pc]]) await p.page.screenshot({ path: path.join(process.env.SNIMEK, 'vymena-' + n + '.png') }).catch(() => {}); }
  ok(T + 'Dana (druhý tým) ho vidí také', await pockej(pd.page, a => !!document.querySelector('#rpgb-ovl .rpgb-swap.go[data-with="' + a + '"]'), A));
  await pockej(pc.page, a => /chce na druhou stranu/.test(document.body.textContent), A);
  const rc = await radky(pc.page);
  ok(T + 'Cyril (STEJNÝ tým jako Anna) vidí jen text „chce na druhou stranu“, tlačítko ne', radek(rc, A).tlacitka.length === 0 && radek(rc, A).poznamka.some(t => /chce na druhou stranu/.test(t)), JSON.stringify(radek(rc, A)));
  // 3) zrušení
  await pa.page.click('.rpgb-swap');          // „Zrušit přání“
  ok(T + 'po zrušení zmizí „Vyměnit se“ všem z druhého týmu', await pockej(pb.page, a => !document.querySelector('#rpgb-ovl .rpgb-swap.go[data-with="' + a + '"]'), A) && srv.tym(A) === 0);
  // 4) znovu a přijetí
  await pockej(pa.page, () => !!document.querySelector('#rpgb-ovl .rpgb-swap') && /Chci/.test(document.querySelector('#rpgb-ovl .rpgb-swap').textContent));
  await pa.page.click('.rpgb-swap');
  await pockej(pb.page, a => !!document.querySelector('#rpgb-ovl .rpgb-swap.go[data-with="' + a + '"]'), A);
  await pb.page.click('.rpgb-swap.go');
  ok(T + 'Boris přijal → na serveru jsou prohozeni (Anna červená, Boris modrý), počty 2/2', await pockej(pb.page, () => /Výměna proběhla/.test(document.body.textContent)) && srv.tym(A) === 1 && srv.tym(B) === 0 && srv.tymy() === '2/2', 'A=' + srv.tym(A) + ' B=' + srv.tym(B) + ' ' + srv.tymy());
  ok(T + 'Anna vidí sebe v červeném sloupci a hlášku o výměně', await pockej(pa.page, () => /Výměna proběhla/.test(document.body.textContent)) && radek(await radky(pa.page), A).sloupec === 1, await hlaska(pa.page));
  ok(T + 'Boris vidí sebe v modrém sloupci a hlášku o výměně', await pockej(pb.page, () => /Výměna proběhla/.test(document.body.textContent)) && radek(await radky(pb.page), B).sloupec === 0, await hlaska(pb.page));
  ok(T + 'po výměně nikdo nemá otevřené přání (žádné „Vyměnit se“ ani „Čekáš“)', await pockej(pc.page, () => !document.querySelector('#rpgb-ovl .rpgb-swap.go') && !/Čekáš/.test(document.body.textContent)) && srv.players.every(p => !p.swap_req));
  ok(T + 'Cyril (nezúčastněný) vidí Annu v červeném, Borise v modrém', await pockej(pc.page, ([a, b]) => { const s = u => { const r = document.querySelector('#rpgb-ovl .rpgb-ply[data-uid="' + u + '"]'); return r ? Array.from(r.parentElement.parentElement.children).indexOf(r.parentElement) : -1; }; return s(a) === 1 && s(b) === 0; }, [A, B]));

  // 5) souběh: Cyril (modrý) chce přejít; Boris (teď modrý) je jeho tým, přijímat mohou jen červení: Anna a Dana — kliknou současně
  await pc.page.click('.rpgb-swap');
  srv.drz(2);                                  // obě přijetí musí dorazit na server dřív, než se jedno vyřídí
  await pockej(pd.page, c => !!document.querySelector('#rpgb-ovl .rpgb-swap.go[data-with="' + c + '"]'), C);
  await pockej(pa.page, c => !!document.querySelector('#rpgb-ovl .rpgb-swap.go[data-with="' + c + '"]'), C);
  await Promise.all([pa.page.click('.rpgb-swap.go'), sleep(500).then(() => pd.page.click('.rpgb-swap.go'))]);   // pomalejší z dvojice: horší pořadí vynucené vždy
  await sleep(600);
  const acc = srv.volani.filter(v => v[0] === 'acc' && v[2] === C);
  ok(T + 'souběh: oba kliknutí došla na server, přijetí je ale jen jedno (počty 2/2, Cyril červený)', acc.length === 2 && srv.tymy() === '2/2' && srv.tym(C) === 1, JSON.stringify(acc) + ' ' + srv.tymy());
  const zprava = [await hlaska(pa.page), await hlaska(pd.page)];
  ok(T + 'ten druhý dostal hlášku „už neplatí“, ten první „Výměna proběhla“', zprava.some(z => /už neplatí/.test(z || '')) && zprava.some(z => /Výměna proběhla/.test(z || '')), JSON.stringify(zprava));

  ok(T + 'žádné JS chyby na žádné stránce', [pa, pb, pc, pd].every(p => p.chyby.length === 0), [pa, pb, pc, pd].map(p => p.chyby.join('|')).join(' / '));
  for (const p of [pa, pb, pc, pd]) await p.ctx.close();
  return fail - nez0;
}

async function scenarStary(browser, base, rezim) {
  const nez0 = fail, srv = novyServer(rezim === 'stary-cloud' ? 'tymy' : 'stary');
  const T = (rezim === 'stary-cloud' ? 'starý rpg-cloud.js' : 'starý server') + ': ';
  const p = await otevri(browser, base, srv, A, rezim);
  await sleep(500);
  const rs = await radky(p.page);
  ok(T + 'čekárna je jako dřív — 4 hráči, žádné tlačítko výměny', rs.length === 4 && rs.every(r => r.tlacitka.length === 0), JSON.stringify(rs.map(r => r.tlacitka.length)));
  ok(T + 'věta o výměně se nezobrazí', !(await p.page.evaluate(() => /vymění/.test(document.body.textContent))));
  ok(T + 'žádné JS chyby', p.chyby.length === 0, p.chyby.join(' | '));
  await p.ctx.close();
  return fail - nez0;
}

async function scenarSolo(browser, base) {
  const nez0 = fail, srv = novyServer('solo');
  const p = await otevri(browser, base, srv, A, 'solo');
  await sleep(400);
  ok('každý sám: žádné tlačítko výměny', (await radky(p.page).catch(() => [])).every(r => r.tlacitka.length === 0) && (await tlac(p.page, 'druhou')) === 0);
  ok('každý sám: žádné JS chyby', p.chyby.length === 0, p.chyby.join(' | '));
  await p.ctx.close();
  return fail - nez0;
}

async function scenarTelefon(browser, base) {
  const nez0 = fail, srv = novyServer('tymy');
  const pa = await otevri(browser, base, srv, A, 'tymy', true), pb = await otevri(browser, base, srv, B, 'tymy', true);
  await pa.page.tap('.rpgb-swap');
  await pockej(pb.page, a => !!document.querySelector('#rpgb-ovl .rpgb-swap.go[data-with="' + a + '"]'), A);
  for (const [jm, pg] of [['žadatel', pa.page], ['protistrana', pb.page]]) {
    const m = await pg.evaluate(() => Array.from(document.querySelectorAll('#rpgb-ovl .rpgb-swap')).map(b => {
      const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const z = document.elementFromPoint(cx, cy);
      return { v: Math.round(r.height), font: parseFloat(getComputedStyle(b).fontSize), uvnitr: r.left >= -0.5 && r.right <= innerWidth + 0.5, trefa: z === b || b.contains(z), text: b.textContent.trim() };
    }));
    ok('telefon, ' + jm + ': tlačítka (' + m.length + ') mají ≥ 44 px, písmo ≥ 12 px, vejdou se a jdou trefit', m.length >= 1 && m.every(x => x.v >= 44 && x.font >= 12 && x.uvnitr && x.trefa), JSON.stringify(m));
    const pretek = await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    ok('telefon, ' + jm + ': stránka nepřetéká do šířky', !pretek);
  }
  // přijetí dotykem
  await pb.page.tap('.rpgb-swap.go');
  ok('telefon: výměna dotykem proběhla', await pockej(pb.page, () => /Výměna proběhla/.test(document.body.textContent)) && srv.tym(A) === 1 && srv.tym(B) === 0);
  await pa.ctx.close(); await pb.ctx.close();
  return fail - nez0;
}

(async () => {
  console.log('\n── Výměna týmů v čekárně živého souboje (fáze 32) ──\n');
  const SAB = [
    ['„Vyměnit se“ i spoluhráči (chybí kontrola druhého týmu)', 'else if (meP.team !== p.team) extra', 'else if (true) extra'],
    ['překreslení čekárny ignoruje přání (klíč bez swap_req)', "p.user_id + ':' + p.team + ':' + (p.swap_req ? 1 : 0)", "p.user_id + ':' + p.team"],
    ['tlačítko „Chci na druhou stranu“ na každém řádku', '} else if (swapOn && mine) extra', '} else if (swapOn) extra'],
    ['bez hlášky po přehození', "swapMsg('Výměna proběhla —", "(function () {})('Výměna proběhla —"],
    ['tlačítko přijetí míří na vlastní id', "data-with=\"' + esc(p.user_id) + '\" onclick", "data-with=\"' + esc(st.me) + '\" onclick"]
  ];
  const zdroj = fs.readFileSync(path.join(ROOT, 'projects/rpg-battle-ui.js'), 'utf8');
  const browser = await chromium.launch({ executablePath: EXEC });
  try {
    const srv = await serve(); const base = 'http://127.0.0.1:' + srv.address().port;
    await scenarHlavni(browser, base);
    await scenarStary(browser, base, 'stary');
    await scenarStary(browser, base, 'stary-cloud');
    await scenarSolo(browser, base);
    await scenarTelefon(browser, base);
    srv.close();
    hl.forEach(h => console.log(h));
    console.log(`\n  Běh bez sabotáže: ${pass} ✅ / ${fail} ❌\n`);
    const zaklad = fail;
    console.log('── Sabotáže ──');
    for (const [jm, od, na] of SAB) {
      if (zdroj.split(od).length !== 2) { console.log('  ❌ sabotáž se neaplikovala: ' + jm); fail++; continue; }
      const s2 = await serve([['rpg-battle-ui.js', t => t.split(od).join(na)]]); const b2 = 'http://127.0.0.1:' + s2.address().port;
      const p0 = pass, f0 = fail; let chycena = false;
      try { chycena = (await scenarHlavni(browser, b2)) > 0; } catch (e) { chycena = true; }   // výjimka (např. vypršelo čekání) = vada zachycena
      s2.close();
      pass = p0; fail = f0 + (chycena ? 0 : 1);
      console.log((chycena ? '  ✅' : '  ❌') + ' sabotáž chycena: ' + jm);
    }
    hl.length = 0;
    console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`);
    process.exit(fail ? 1 : 0);
  } catch (e) { console.error(e); process.exit(1); } finally { await browser.close(); }
})();
