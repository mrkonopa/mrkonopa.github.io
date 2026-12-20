/* ══════════════════════════════════════════════════════════════════════
   Spolužáci uvidí můj vzhled z obchodu — žebříček třídy (fáze 28 `look_of`, od fáze 33 i se skinem; klient v `rpg-cloud.js`).

   Hra po načtení žebříčku zavolá `look_of` pro hráče na řádcích a ke každému řádku přidá: pixelového hrdinu (poprsí 20 × 20 ve skinu
   spolužáka, v jeho rámu z obchodu, plátno 32 × 32 px) před jméno, barvu jména, titul a mazlíčka za jméno. Test hraje hry 3 (1. stupeň)
   a 9 (2. stupeň) se stavovým mockem Supabase:
     1. spolužák s plným vzhledem: barva jména, mazlíček, titul z katalogu, pořadí prvků v řádku; hrdina má pixely SHODNÉ s hrdinou
        v aréně téže hry ve spolužákově skinu (nezávislá cesta: `setSkin` + `drawHeroOn`), rám kolem něj je nakreslený a nad ním žádná iniciála
     2. spolužák jen se skinem (bez rámu): hrdina bez rámu; jen s rámem: hrdina ve výchozích barvách světa; bez vzhledu: prázdné místo 32 px
     3. nepřátelský vzhled (HTML, cizí kategorie, neznámé id, neznámý skin): nic se nevykoná ani nevykreslí
     4. `look_of` se volá jednou za vykreslení s id hráčů z řádků a podruhé do minuty z paměti
     5. chybí-li fáze 28 (funkce neexistuje): žebříček vypadá jako dřív a nezkouší se znovu hned (5 min)
     6. strop 60 id na volání a odmítnutí id, která nejsou UUID
     7. na telefonu 390 px řádek nepřetéká a titul má aspoň 12 px
     8. skin přihlášeného hráče se spolužákům NEpřenáší (hráč má zlatý skin, spolužák bez skinu zůstane ve výchozích barvách)
     9. záloha: jádro sprite bez `drawHeroSkin` (starý soubor v mezipaměti) → rámeček s iniciálou 28 px jako dřív, jména pod sebou
   Sabotáže (14): bez vykreslení vzhledu, bez paměti, bez ochranné lhůty po chybě, bez stropu 60, bez ověření UUID, avatar za jménem,
   bez zarovnání jmen, skin mimo kategorie vzhledu, hrdina ve skinu hráče, hrdina bez skinu spolužáka, rám se nekreslí, iniciála místo
   hrdiny, skin bez ověření v katalogu, záloha s širokým prázdným místem.
   Spusť: node tests/rpg-look.test.cjs   (LOOK_SNIMEK=složka uloží snímky žebříčku)
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const EXEC = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function serve() {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      if (u === '/__prazdna') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<!doctype html><meta charset="utf-8"><title>x</title>'); }
      const f = path.normalize(path.join(ROOT, u));
      if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('nf'); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(r);
    });
    s.listen(0, () => res(s));
  });
}

const UID = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const ME = UID(1), MATE = UID(2), HOLY = UID(3), HOSTILNI = UID(4), SKINAR = UID(5), BEZSKINU = UID(6);
const JMENA = { [ME]: 'Já Sám', [MATE]: 'Bořek Silný', [HOLY]: 'Cyril Prostý', [HOSTILNI]: 'Dáša Zlá', [SKINAR]: 'Ema Duchová', [BEZSKINU]: 'Filip Rámový' };
/* co vrací `look_of` (server už ověřil; klient si ho ověří znovu) */
const LOOKY = {
  [ME]: { border: 'border-cyan', skin: 'skin-emerald' },
  [MATE]: { border: 'border-gold', badge: 'badge-purple', title: 'title-lovec', pet: 'pet-sova', skin: 'skin-red' },
  [SKINAR]: { skin: 'skin-ghost' },                       // jen skin, bez rámu
  [BEZSKINU]: { border: 'border-silver' },                // jen rám, bez skinu
  [HOSTILNI]: { border: '<img src=x onerror=window.__xss=1>', badge: 'badge-neexistuje', title: 'border-gold', pet: { a: 1 }, extra: 'x', skin: 'skin-neexistuje' },
};
const RADKY = [ME, MATE, SKINAR, BEZSKINU, HOLY, HOSTILNI].map((u, i) => ({ user_id: u, display_name: JMENA[u], xp: 600 - i * 100, lvl: 6 - i, is_me: u === ME }));
const RADKU = RADKY.length;
const VSICHNI = RADKY.map(r => r.user_id);

const SRV = { rpc: [], rezim: 'ok' };            // rezim: 'ok' | 'bez-faze-28'
async function sb(user, op, arg) {
  if (op === 'session') return user;
  if (op === 'signout') return null;
  if (op === 'rpc') {
    SRV.rpc.push({ name: arg.name, args: arg.args });
    if (arg.name === 'leaderboard') return { data: RADKY, error: null };
    if (arg.name === 'look_of') {
      if (SRV.rezim === 'bez-faze-28') return { data: null, error: { message: 'Could not find the function public.look_of' } };
      const ids = (arg.args && arg.args.p_ids) || [];
      return { data: ids.filter(i => LOOKY[i]).map(i => ({ user_id: i, look: LOOKY[i] })), error: null };
    }
    return { data: [], error: null };
  }
  if (op === 'q') {
    const st = arg;
    if (st.table === 'saves' && st.op === 'select' && st.filters.user_id && st.filters.game) return { data: null, error: null };
    return { data: st.single ? null : [], error: null };
  }
  return null;
}
const MOCK = `
window.supabase = { createClient: function () {
  const auth = {
    getSession: async () => { const u = await window.__sb('session'); return { data: { session: u ? { user: u } : null } }; },
    onAuthStateChange: (f) => { window.__authCb = f; return { data: { subscription: { unsubscribe() {} } } }; },
    signInWithOAuth: async () => ({}), signOut: async () => ({ error: null }),
  };
  function q(table) {
    const st = { table, filters: {}, op: 'select', payload: null, single: false };
    const h = {
      select() { return h; }, eq(k, v) { st.filters[k] = v; return h; },
      in() { return h; }, order() { return h; }, limit() { return h; }, gte() { return h; }, lte() { return h; },
      gt() { return h; }, neq() { return h; }, is() { return h; }, ilike() { return h; }, range() { return h; },
      upsert(p) { st.op = 'upsert'; st.payload = p; return h; }, insert(p) { st.op = 'insert'; st.payload = p; return h; },
      update(p) { st.op = 'update'; st.payload = p; return h; }, delete() { st.op = 'delete'; return h; },
      maybeSingle() { st.single = true; return h; }, single() { st.single = true; return h; },
      then(res, rej) { return window.__sb('q', st).then(res, rej); }
    };
    return h;
  }
  return { auth, from: q, rpc: (name, args) => window.__sb('rpc', { name, args: args || {} }),
    channel: () => ({ on: () => ({ subscribe: () => ({}) }) }) };
} };`;

const postava = g => ({ name: 'JA' + g, xp: 30, level: 1, attrs: { calc: 1, geo: 0, anal: 0, craft: 0 }, done: { '1-1-0': true }, inv: [], teacherUnlocked: [], tutorialDone: true });

let pass = 0, fail = 0;
const hlasky = [];
const ok = (n, c, d = '') => { if (c) pass++; else { fail++; hlasky.push('  ❌ ' + n + (d ? ' — ' + d : '')); } };

async function hra(browser, base, g, zdroje, sirka, penez) {
  const p = 'g' + g + ': ';
  const user = { id: ME, email: 'ja@husovaliberec.cz', user_metadata: { full_name: 'Já Sám' } };
  const ctx = await browser.newContext({ viewport: { width: sirka || 1024, height: 768 } });
  await ctx.route('**/*', r => {
    const u = r.request().url();
    if (!u.startsWith(base)) return r.abort();
    const cesta = u.split('?')[0];   // přesné porovnání cesty, žádný regulární výraz poskládaný ze jména souboru
    if (zdroje) for (const [f, src] of Object.entries(zdroje)) if (cesta === base + '/projects/' + f) return r.fulfill({ status: 200, contentType: 'text/javascript', body: src });
    return r.continue();
  });
  if (penez) await ctx.addInitScript(w => localStorage.setItem('RPG_HUB_WALLET', JSON.stringify(w)), penez);
  await ctx.exposeFunction('__sb', (op, arg) => sb(user, op, arg));
  await ctx.addInitScript(MOCK);
  const pg = await ctx.newPage();
  const chyby = [];
  pg.on('pageerror', e => chyby.push(String(e.message).slice(0, 140)));
  pg.on('dialog', d => d.dismiss().catch(() => {}));
  await pg.goto(base + '/__prazdna');
  await pg.evaluate(([k, o, uid]) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify(o)); localStorage.setItem('RPG_CLOUD_OWNER', uid); }, ['RPG_MAT_' + g, postava(g), ME]);
  await pg.goto(base + '/projects/rpg-mat-' + g + '.html', { waitUntil: 'load' });
  await pg.waitForFunction(() => document.querySelector('#s-map') && document.querySelector('#s-map').classList.contains('active'), null, { timeout: 10000 }).catch(() => {});
  await pg.waitForFunction(n => document.querySelectorAll('#map-leaderboard [data-uid]').length >= n, RADKU, { timeout: 8000 }).catch(() => {});
  await sleep(400);
  return { ctx, pg, chyby, p };
}

const radek = (pg, uid) => pg.evaluate(u => {
  const r = document.querySelector('#map-leaderboard [data-uid="' + u + '"]');
  if (!r) return null;
  const jm = r.querySelector('.lb-nm');
  const kids = Array.from(r.children).map(e => e.className || e.tagName);
  const barvy = c => { if (!c) return 0; const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < x.length; i += 4) if (x[i] > 40) n++; return n; };
  const av = r.querySelector('.lk-av canvas'), pet = r.querySelector('canvas.lk-pet'), tit = r.querySelector('.lk-title');
  const avEl = r.querySelector('.lk-av');
  const inis = r.querySelector('.lk-av.lk-ini span');
  return {
    hero: !!r.querySelector('.lk-av.lk-hero'), ini: !!r.querySelector('.lk-av.lk-ini'), iniText: inis ? inis.textContent : null, avSpany: r.querySelectorAll('.lk-av span').length,
    avW: avEl ? avEl.offsetWidth : 0, avH: avEl ? avEl.offsetHeight : 0, cvW: av ? av.width : 0, cvH: av ? av.height : 0, cvCssW: av ? av.offsetWidth : 0,   // offsetWidth: náběhová animace obrazovky prvek na chvíli zmenší, rozložení ne
    prazdny: !!r.querySelector('.lk-av.lk-prazdny'),
    trida: jm ? jm.className : '', text: jm ? jm.textContent : '', kids,
    av: !!av, avPix: barvy(av), pet: !!pet, petPix: barvy(pet), titul: tit ? tit.textContent : null,
    titulPx: tit ? parseFloat(getComputedStyle(tit).fontSize) : 0, jmSirka: jm ? jm.getBoundingClientRect().width : 0, jmX: jm ? Math.round(jm.getBoundingClientRect().left) : -1, jmCelkem: jm ? jm.scrollWidth : 0,
    imgs: r.querySelectorAll('img').length, sirka: r.scrollWidth, okno: r.clientWidth,
    poradi: { av: kids.findIndex(k => /lk-av/.test(k)), jm: kids.findIndex(k => /lb-nm|lk-col/.test(k)), pet: kids.findIndex(k => /lk-pet/.test(k)) }, titulPodJmenem: !!(tit && jm && tit.parentNode === jm.parentNode && jm.nextElementSibling === tit && tit.getBoundingClientRect().top >= jm.getBoundingClientRect().bottom - 2),
  };
}, uid);

/* Pixely avatara proti NEZÁVISLÉ kresbě téhož hrdiny z arény (měřidlo je sdílené: tests/hrdina-radek-mer.cjs). */
const { HRDINA_MER, SHODA } = require('./hrdina-radek-mer.cjs');
const hrdina = (pg, uid, g, skin) => pg.evaluate(HRDINA_MER, ['#map-leaderboard [data-uid="' + uid + '"]', 'sprite:' + g, skin]);

/* kontroly hrdiny spolužáků v jednom žebříčku (pro hru g): společné pro běžný průchod i pro hráče s vlastním skinem */
async function kontrolyHrdinu(pg, g, p, kdo) {
  const m = await radek(pg, MATE), s1 = await radek(pg, SKINAR), b1 = await radek(pg, BEZSKINU), ja = await radek(pg, ME), h = await radek(pg, HOLY);
  const hm = await hrdina(pg, MATE, g, 'skin-red'), hs = await hrdina(pg, SKINAR, g, 'skin-ghost'), hb = await hrdina(pg, BEZSKINU, g, null), hj = await hrdina(pg, ME, g, 'skin-emerald');
  ok(p + kdo + 'spolužák s rámem a skinem: avatar je pixelový hrdina 32 × 32 px zobrazený 1 : 1', m && m.hero && m.cvW === 32 && m.cvH === 32 && m.avW === 32 && m.avH === 32 && m.cvCssW === 32, m && JSON.stringify([m.hero, m.cvW, m.avW, m.cvCssW]));
  ok(p + kdo + 'spolužák: hrdina má pixely hrdiny z arény ve skinu „skin-red“ (' + (hm ? Math.round(hm.pomer * 100) : '?') + ' %)', hm && hm.pomer >= SHODA, hm && JSON.stringify(hm));
  ok(p + kdo + 'spolužák: rám je nakreslený kolem hrdiny (pixelů okraje ' + (hm ? hm.ram : '?') + ') a plátno je celé neprůhledné', hm && hm.ram >= 300 && hm.pruhledne === 0, hm && JSON.stringify(hm));
  ok(p + kdo + 'spolužák: místo iniciály hrdina (v avataru žádný text)', m && m.avSpany === 0 && !m.ini, m && JSON.stringify([m.avSpany, m.ini]));
  ok(p + kdo + 'jen skin, bez rámu: hrdina ve skinu „skin-ghost“ (' + (hs ? Math.round(hs.pomer * 100) : '?') + ' %) a bez rámu (pixelů okraje ' + (hs ? hs.ram : '?') + ')', s1 && s1.hero && hs && hs.pomer >= 0.999 && hs.ram === 0, hs && JSON.stringify(hs));
  ok(p + kdo + 'jen rám, bez skinu: hrdina ve výchozích barvách světa (' + (hb ? Math.round(hb.pomer * 100) : '?') + ' %), rám nakreslený', b1 && b1.hero && hb && hb.pomer >= SHODA && hb.ram >= 300, hb && JSON.stringify(hb));
  const jinak = await hrdina(pg, BEZSKINU, g, 'skin-red');
  ok(p + kdo + 'měřidlo rozliší skiny: výchozí hrdina se od hrdiny v „skin-red“ liší (shoda jen ' + (jinak ? Math.round(jinak.pomer * 100) : '?') + ' %)', jinak && jinak.pomer < 0.8, jinak && JSON.stringify(jinak));
  ok(p + kdo + 'já: hrdina ve skinu z mého vzhledu („skin-emerald“) v rámu', ja && ja.hero && hj && hj.pomer >= SHODA && hj.ram >= 300, hj && JSON.stringify(hj));
  ok(p + kdo + 'bez vzhledu: prázdné místo 32 × 32 px, žádný hrdina', h && !h.hero && h.prazdny && h.avW === 32 && h.avH === 32, h && JSON.stringify([h.hero, h.prazdny, h.avW, h.avH]));
  const ix = [m, s1, b1, h].map(r => r && r.jmX);
  ok(p + kdo + 'jména pod hrdiny i pod prázdným místem začínají na téže svislici', ix.every(v => v >= 0 && Math.abs(v - ix[0]) <= 1), ix.join(' / '));
}

async function scenarOk(browser, base, g, zdroje) {
  SRV.rpc = []; SRV.rezim = 'ok';
  const { ctx, pg, chyby, p } = await hra(browser, base, g, zdroje);
  const look1 = SRV.rpc.filter(c => c.name === 'look_of');
  ok(p + 'look_of se zavolalo jednou s id hráčů z řádků', look1.length === 1 && VSICHNI.every(u => (look1[0].args.p_ids || []).includes(u)), JSON.stringify(look1.map(c => c.args)));
  const m = await radek(pg, MATE);
  ok(p + 'spolužák: barva jména z katalogu (nm-purple)', m && /\bnm-purple\b/.test(m.trida), m && m.trida);
  await kontrolyHrdinu(pg, g, p, '');
  ok(p + 'spolužák: mazlíček je nakreslený (pixely)', m && m.pet && m.petPix > 20, m && ('pixelů ' + m.petPix));
  ok(p + 'spolužák: titul z katalogu', m && m.titul === 'Lovec příkladů', m && m.titul);
  ok(p + 'spolužák: pořadí v řádku rámeček → jméno (se titulem pod ním) → mazlíček', m && m.poradi.av >= 0 && m.poradi.av < m.poradi.jm && m.poradi.jm < m.poradi.pet && m.titulPodJmenem, m && JSON.stringify([m.poradi, m.titulPodJmenem]));
  ok(p + 'titul má aspoň 12 px', m && m.titulPx >= 12, m && String(m.titulPx));
  ok(p + 'jméno spolužáka s plným vzhledem se vejde celé (šířka ≥ obsah)', m && m.jmSirka >= m.jmCelkem - 1, m && (m.jmSirka + ' < ' + m.jmCelkem));
  const h = await radek(pg, HOLY);
  ok(p + 'spolužák bez vzhledu: žádný rámeček, mazlíček ani titul, jen prázdné místo pro zarovnání', h && !h.av && !h.pet && h.titul === null && !/\bnm-/.test(h.trida) && h.kids.length === 5 && h.kids.includes('lk-av lk-prazdny'), h && JSON.stringify(h.kids));
  const z = await radek(pg, HOSTILNI);
  const xss = await pg.evaluate(() => window.__xss);
  ok(p + 'nepřátelský vzhled (vč. neznámého skinu): nic se nevykoná ani nevykreslí', z && !z.av && !z.hero && !z.pet && z.titul === null && z.imgs === 0 && xss === undefined && !/\bnm-/.test(z.trida), z && JSON.stringify([z.kids, z.imgs, xss]));
  ok(p + 'jména všech řádků začínají na téže svislici', m && h && z && Math.abs(m.jmX - h.jmX) <= 1 && Math.abs(z.jmX - h.jmX) <= 1, [m && m.jmX, h && h.jmX, z && z.jmX].join(' / '));
  // druhé vykreslení do minuty = z paměti
  await pg.evaluate(k => RPGCloud.renderLeaderboardInto('map-leaderboard', k), 'RPG_MAT_' + g);
  await sleep(500);
  ok(p + 'druhé vykreslení do minuty nevolá look_of znovu', SRV.rpc.filter(c => c.name === 'look_of').length === 1, String(SRV.rpc.filter(c => c.name === 'look_of').length));
  const m2 = await radek(pg, MATE);
  ok(p + 'z paměti se vzhled vykreslí stejně (hrdina, mazlíček, titul)', m2 && m2.hero && m2.pet && m2.titul === 'Lovec příkladů');
  const hm2 = await hrdina(pg, MATE, g, 'skin-red');
  ok(p + 'z paměti je i skin stejný', hm2 && hm2.pomer >= SHODA, hm2 && JSON.stringify(hm2));
  // strop 60 a UUID
  SRV.rpc = [];
  await pg.evaluate(() => RPGCloud.lookOf(Array.from({ length: 70 }, (_, i) => '10000000-0000-4000-8000-' + String(i).padStart(12, '0'))));
  const velke = SRV.rpc.filter(c => c.name === 'look_of');
  ok(p + 'strop: na jedno volání nejvýš 60 id', velke.length >= 1 && velke.every(c => c.args.p_ids.length <= 60), JSON.stringify(velke.map(c => c.args.p_ids.length)));
  SRV.rpc = [];
  await pg.evaluate(() => RPGCloud.lookOf(['x', '<b>onerror</b>', 5, null, {}, '../etc']));
  ok(p + 'id, která nejsou UUID, se na server neposílají', SRV.rpc.filter(c => c.name === 'look_of').length === 0, JSON.stringify(SRV.rpc));
  if (process.env.LOOK_SNIMEK && !zdroje) await pg.locator('#map-leaderboard').screenshot({ path: path.join(process.env.LOOK_SNIMEK, 'zebricek-g' + g + '.png') });
  ok(p + 'bez výjimek na stránce', chyby.length === 0, chyby.join(' | '));
  await ctx.close();
}

/* Hráč má VLASTNÍ skin (zlatý, koupený a zapnutý): spolužákům se nepřenáší. Spolužák jen s rámem zůstane ve výchozích barvách světa,
   spolužák se skinem ho má svůj. Jinak by hrdina v žebříčku „zlátl“ podle toho, kdo se dívá. */
async function scenarCizi(browser, base, g, zdroje) {
  SRV.rpc = []; SRV.rezim = 'ok';
  const penez = { credits: 0, cosmetics: { owned: ['skin-gold'], active: { skin: 'skin-gold' } }, settings: {} };
  const { ctx, pg, chyby, p } = await hra(browser, base, g, zdroje, undefined, penez);
  const vlastni = await pg.evaluate(() => { try { const it = RPGWallet.itemById(RPGWallet.activeId('skin')); return it ? it.skinKey : null; } catch (e) { return 'chyba'; } });
  ok(p + 'hráč má zapnutý vlastní skin „skin-gold“ (předpoklad scénáře)', vlastni === 'skin-gold', String(vlastni));
  await kontrolyHrdinu(pg, g, p, 'hráč se zlatým skinem: ');
  if (process.env.LOOK_SNIMEK && !zdroje) await pg.locator('#map-leaderboard').screenshot({ path: path.join(process.env.LOOK_SNIMEK, 'zebricek-cizi-g' + g + '.png') });
  ok(p + 'hráč se zlatým skinem: bez výjimek na stránce', chyby.length === 0, chyby.join(' | '));
  await ctx.close();
}

/* Záloha: jádro sprite BEZ `drawHeroSkin` (starý soubor v mezipaměti, v adrese nemá verzi) → stránka nesmí kreslit hrdinu v hráčově skinu
   místo spolužákova, ale vrátit se k rámečku s iniciálou jako před touto změnou. */
async function scenarZaloha(browser, base, g, zdroje) {
  SRV.rpc = []; SRV.rezim = 'ok';
  const jadro = fs.readFileSync(path.join(ROOT, 'projects', 'rpg-sprite-core.js'), 'utf8');
  const stare = jadro.replace('drawHeroOn, drawHeroSkin, drawHeroPx, setSkin', 'drawHeroOn, setSkin');
  if (stare === jadro) { ok('g' + g + ': záloha: jádro bez drawHeroSkin se vyrobilo', false); return; }
  const { ctx, pg, chyby, p } = await hra(browser, base, g, Object.assign({ 'rpg-sprite-core.js': stare }, zdroje || {}));
  const bez = await pg.evaluate(k => typeof window['RPGSprites' + k].drawHeroSkin, g);
  ok(p + 'záloha: předpoklad — jádro opravdu nemá drawHeroSkin', bez === 'undefined', bez);
  const m = await radek(pg, MATE), s1 = await radek(pg, SKINAR), b1 = await radek(pg, BEZSKINU), h = await radek(pg, HOLY);
  ok(p + 'záloha: spolužák s rámem má rámeček s iniciálou „B“ 28 × 28 px (jako před změnou)', m && m.ini && !m.hero && m.iniText === 'B' && m.avW === 28 && m.avH === 28, m && JSON.stringify([m.ini, m.hero, m.iniText, m.avW]));
  ok(p + 'záloha: jen rám = rámeček s iniciálou „F“', b1 && b1.ini && b1.iniText === 'F', b1 && JSON.stringify([b1.ini, b1.iniText]));
  ok(p + 'záloha: jen skin (bez rámu) nemá avatar, jako před fází 33', s1 && !s1.hero && !s1.av && s1.prazdny && s1.avW === 28, s1 && JSON.stringify([s1.hero, s1.av, s1.prazdny, s1.avW]));
  ok(p + 'záloha: prázdné místo má šířku zálohy (28 px)', h && h.prazdny && h.avW === 28, h && JSON.stringify([h.prazdny, h.avW]));
  const ix = [m, s1, b1, h].map(r => r && r.jmX);
  ok(p + 'záloha: jména začínají na téže svislici', ix.every(v => v >= 0 && Math.abs(v - ix[0]) <= 1), ix.join(' / '));
  ok(p + 'záloha: bez výjimek na stránce', chyby.length === 0, chyby.join(' | '));
  await ctx.close();
}

async function scenarBezFaze(browser, base, g, zdroje) {
  SRV.rpc = []; SRV.rezim = 'bez-faze-28';
  const { ctx, pg, chyby, p } = await hra(browser, base, g, zdroje);
  const m = await radek(pg, MATE), pocetPrvni = SRV.rpc.filter(c => c.name === 'look_of').length;
  ok(p + 'bez fáze 28: žebříček má všechny čtyři řádky se jmény', m && m.text === 'Bořek Silný', m && m.text);
  ok(p + 'bez fáze 28: žádný vzhled, řádek jako dřív', m && !m.av && !m.pet && m.titul === null && m.kids.length === 4, m && JSON.stringify(m.kids));
  await pg.evaluate(k => RPGCloud.renderLeaderboardInto('map-leaderboard', k), 'RPG_MAT_' + g);
  await pg.evaluate(k => RPGCloud.renderLeaderboardInto('map-leaderboard', k), 'RPG_MAT_' + g);
  await sleep(500);
  ok(p + 'bez fáze 28: po chybě se 5 min nezkouší znovu', pocetPrvni === 1 && SRV.rpc.filter(c => c.name === 'look_of').length === 1, pocetPrvni + ' → ' + SRV.rpc.filter(c => c.name === 'look_of').length);
  ok(p + 'bez fáze 28: bez výjimek na stránce', chyby.length === 0, chyby.join(' | '));
  await ctx.close();
}

async function scenarTelefon(browser, base, g, zdroje) {
  SRV.rpc = []; SRV.rezim = 'ok';
  const { ctx, pg, p } = await hra(browser, base, g, zdroje, 390);
  const m = await radek(pg, MATE);
  ok(p + 'telefon 390 px: řádek s plným vzhledem nepřetéká', m && m.sirka <= m.okno + 1, m && (m.sirka + ' > ' + m.okno));
  ok(p + 'telefon 390 px: vzhled je vidět (hrdina, mazlíček, titul)', m && m.hero && m.pet && m.titul, m && JSON.stringify(m.kids));
  const hm = await hrdina(pg, MATE, g, 'skin-red');
  ok(p + 'telefon 390 px: hrdina je i tady ve spolužákově skinu a 32 px', hm && hm.pomer >= SHODA && m.avW === 32, hm && JSON.stringify([hm.pomer, m.avW]));
  ok(p + 'telefon 390 px: jméno spolužáka s plným vzhledem se vejde celé', m && m.jmSirka >= m.jmCelkem - 1 && m.jmSirka >= 70, m && (m.jmSirka + ' vs ' + m.jmCelkem));
  const hol = await radek(pg, HOLY);
  ok(p + 'telefon 390 px: řádek bez vzhledu má jméno celé', hol && hol.jmSirka >= hol.jmCelkem - 1, hol && (hol.jmSirka + ' < ' + hol.jmCelkem));
  if (process.env.LOOK_SNIMEK && !zdroje) await pg.locator('#map-leaderboard').screenshot({ path: path.join(process.env.LOOK_SNIMEK, 'zebricek-telefon.png') });
  await ctx.close();
}

(async () => {
  console.log('\n── Vzhled spolužáků v žebříčku třídy (look_of, od fáze 33 se skinem) ──\n');
  const srv = await serve(); const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ executablePath: EXEC });
  const ZDROJ = {};
  for (const f of ['rpg-cloud.js', 'rpg-kosmetika.js', 'rpg-sprite-core.js']) ZDROJ[f] = fs.readFileSync(path.join(ROOT, 'projects', f), 'utf8');
  const bez = e => String(e.message).split('\n')[0];

  for (const g of [3, 9]) {
    await scenarOk(browser, base, g, null).catch(e => ok('g' + g + ': scénář doběhl', false, bez(e)));
    await scenarCizi(browser, base, g, null).catch(e => ok('g' + g + ': scénář se zlatým skinem doběhl', false, bez(e)));
    await scenarBezFaze(browser, base, g, null).catch(e => ok('g' + g + ': scénář bez fáze doběhl', false, bez(e)));
  }
  await scenarZaloha(browser, base, 9, null).catch(e => ok('g9: scénář zálohy doběhl', false, bez(e)));
  await scenarTelefon(browser, base, 9, null).catch(e => ok('g9: telefon doběhl', false, bez(e)));
  hlasky.forEach(h => console.log(h));
  const mojePass = pass, mojeFail = fail;

  /* sabotáže: každá musí shodit aspoň jednu kontrolu; [jméno, soubor, změna, scénář] */
  const SAB = [
    ['bez vykreslení vzhledu', 'rpg-cloud.js', s => s.replace('if (jm) lookDekoruj(radek, jm, getLook(radek));', ''), 'ok'],
    ['bez paměti', 'rpg-cloud.js', s => s.replace('if (c && ted - c.t < 60000)', 'if (false)'), 'ok'],
    ['bez ochranné lhůty po chybě', 'rpg-cloud.js', s => s.replace('lookChybaDo = ted + 300000;', 'lookChybaDo = 0;'), 'bez-faze'],
    ['bez stropu 60', 'rpg-cloud.js', s => s.replace('const ptam = chybi.slice(0, 60);', 'const ptam = chybi;'), 'ok'],
    ['bez ověření UUID', 'rpg-cloud.js', s => s.replace("!/^[0-9a-f-]{36}$/i.test(id)", 'false'), 'ok'],
    ['avatar za jménem', 'rpg-cloud.js', s => s.replace('radek.insertBefore(av, jmenoEl);', 'radek.insertBefore(av, jmenoEl.nextSibling);'), 'ok'],
    ['bez zarovnání jmen', 'rpg-cloud.js', s => s.replace("if (!koren.querySelector('.lk-av')) return;", 'return;'), 'ok'],
    ['skin mimo kategorie vzhledu', 'rpg-cloud.js', s => s.replace("'title', 'pet', 'skin'];", "'title', 'pet'];"), 'ok'],
    ['hrdina ve skinu hráče, ne spolužáka', 'rpg-sprite-core.js', s => s.replace('paintHero(c2, x, y, scale, frame, flipX, heroPalFor(skinKey))', 'paintHero(c2, x, y, scale, frame, flipX, heroPal())'), 'cizi'],
    ['hrdina bez skinu spolužáka', 'rpg-kosmetika.js', s => s.replace("const skin = typeof o.skin === 'string' ? o.skin : null;", 'const skin = null;'), 'ok'],
    ['rám se nekreslí', 'rpg-kosmetika.js', s => s.replace('    if (frame) {\n      const img = ctx.createImageData(W, W);', '    if (false) {\n      const img = ctx.createImageData(W, W);'), 'ok'],
    ['iniciála místo hrdiny', 'rpg-cloud.js', s => s.replace('RPGKosmetika.rowAvatar({ frame: ram, skin })', 'null'), 'ok'],
    ['skin bez ověření v katalogu', 'rpg-cloud.js', s => s.replace("const sk = polozka(l.skin, 'skin'), skin = sk && typeof sk.skinKey === 'string' ? sk.skinKey : null;", "const sk = null, skin = typeof l.skin === 'string' ? l.skin : null;"), 'ok'],
    ['záloha s prázdným místem jiné šířky', 'rpg-cloud.js', s => s.replace("const ini = koren.querySelector('.lk-av.lk-ini') ? ' lk-ini' : '';", "const ini = '';"), 'zaloha'],
  ];
  for (const [jm, soubor, zmena, kam] of SAB) {
    const nove = zmena(ZDROJ[soubor]);
    ok('sabotáž „' + jm + '“ se aplikovala', nove !== ZDROJ[soubor]);
    if (nove === ZDROJ[soubor]) continue;
    hlasky.length = 0;
    const p0 = pass, f0 = fail;
    const zdroje = { [soubor]: nove };
    try { await ({ 'bez-faze': scenarBezFaze, cizi: scenarCizi, zaloha: scenarZaloha }[kam] || scenarOk)(browser, base, 9, zdroje); } catch (e) { fail++; }
    const chyceno = fail > f0;
    if (process.env.LOOK_LADENI) { console.log('  [ladění] sabotáž „' + jm + '“ shodila:'); hlasky.forEach(h => console.log('    ' + h.trim())); }
    pass = p0; fail = f0; hlasky.length = 0;
    ok('sabotáž „' + jm + '“ je chycena', chyceno);
  }
  hlasky.forEach(h => console.log(h));
  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌ (ostrý běh: ${mojePass} ✅ / ${mojeFail} ❌)\n`);
  await browser.close(); srv.close();
  process.exit(fail ? 1 : 0);
})();
