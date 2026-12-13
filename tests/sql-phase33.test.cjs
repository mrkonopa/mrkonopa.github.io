/* ═══════════════════════════════════════════════════════════════════
   FÁZE 33 (skin hrdiny v ověřeném vzhledu) proti SKUTEČNÉMU PostgreSQL.
   `_look_z_penezenky` dostane pátý klíč `skin`; `look_of` (fáze 28) i `tower_board` (fáze 31) ji volají za běhu,
   takže skin dostanou obě. Dokazujeme:
     1. skin se vrací sobě, spolužákovi ze sdílené třídy a učiteli; žák z jiné třídy zůstává neviditelný (look_of)
        a ve Věži bez vzhledu (NULL); hráč, který má JEN skin, dostane vzhled `{skin}` (dřív žádný řádek)
     2. původní čtyři klíče se nezměnily (rámeček, barva jména, titul, mazlíček) a výstup nenese nic jiného:
        ani kredity, ani téma, ani efekt vítězství, i když jsou v peněžence platným id a koupené
     3. nepřátelská peněženka skin nepustí a nic neshodí: nekoupený, HTML, číslo, objekt, pole, null, cizí kategorie
        (`border-gold` ve slotu skinu), velká písmena, příliš dlouhé id, mezera a lomítko, koupené jako objekt/řetězec/
        nad 300 položek, active jako řetězec nebo pole, záplava cizích klíčů
     4. tower_board pořadí, počet řádků, staré sloupce a žádné user_id se nezměnily (starý klient čte sloupce podle jména)
     5. práva: pomocná funkce zůstává zavřená (anon i přihlášený), veřejné funkce jen pro přihlášené
     6. kontrola nasazení (tools/sql-stav-nasazeni.sql) hlásí fázi 33
     7. idempotence (třikrát za sebou) a zdokumentovaná past: opakovaná fáze 28 skin odebere, fáze 33 ho vrátí
     8. 6 sabotáží (zdroj fáze se mění jen v paměti)

   Produkční pořadí: 11 → 17 → 19 → 23 → 28 → 31 → 33.
   SKIP (exit 0), když v prostředí není PostgreSQL server.
   ═══════════════════════════════════════════════════════════════════ */
const fs = require('fs');
const path = require('path');
const H = require('./sql-harness.cjs');

const P = n => path.join(__dirname, '..', 'projects', `rpg-cloud-setup-phase${n}.sql`);
const A = 'aaaaaaaa-0000-0000-0000-000000000001';   // Anička — 9.B, rám + barva jména + skin, v aktivních i téma a efekt
const B = 'aaaaaaaa-0000-0000-0000-000000000002';   // Bořek — 9.B, titul + mazlíček + skin
const D = 'aaaaaaaa-0000-0000-0000-000000000004';   // Dáša — JINÁ třída (9.C)
const E = 'aaaaaaaa-0000-0000-0000-000000000005';   // Evžen — 9.B, podvržená peněženka
const F = 'aaaaaaaa-0000-0000-0000-000000000006';   // Filip — 9.B, cosmetics není objekt
const G = 'aaaaaaaa-0000-0000-0000-000000000007';   // Gabriela — 9.B, JEN skin
const Q = 'aaaaaaaa-0000-0000-0000-000000000009';   // Quido — 9.B, peněženka se přepisuje podle případu
const T = 'aaaaaaaa-0000-0000-0000-0000000000ff';   // učitel
const C9B = '11111111-1111-1111-1111-111111111111';
const C9C = '22222222-2222-2222-2222-222222222222';

let pass = 0, fail = 0, tiche = false;
const ok = (n, c, d = '') => { if (c) { pass++; if (!tiche) console.log('  ✅ ' + n); } else { fail++; if (!tiche) console.log('  ❌ ' + n + (d ? ' — ' + d : '')); } };

const now = new Date();
const SY = now.getMonth() + 1 >= 9 ? now.getFullYear() : now.getFullYear() - 1;

const sq = s => "'" + String(s).replace(/'/g, "''") + "'";
/* spustí `fn` bez výpisu a vrátí počet nezdarů; počítadla se vrátí, takže výsledek testu nenafouknou sabotáže ani opakování */
function tichy(fn) {
  const f = fail, p = pass, t = tiche; tiche = true; let vyjimka = 0;
  try { fn(); } catch (e) { vyjimka = 1; }
  tiche = t;
  const n = fail - f + vyjimka; fail = f; pass = p;
  return n;
}
const wallet = (active, owned, extra) => JSON.stringify(Object.assign({ v: 1, credits: 777, cosmetics: { active, owned } }, extra || {}));
const STUBS = H.AUTH_STUB + `
create schema if not exists auth;
create table auth.users(id uuid primary key);
insert into auth.users values ('${A}'),('${B}'),('${D}'),('${E}'),('${F}'),('${G}'),('${Q}'),('${T}');
create table public.saves(user_id uuid, game text, name text, full_name text, data jsonb);
create table public.classes(id uuid primary key, name text, section text, cohort_start_year int, archived boolean default false);
create table public.class_members(class_id uuid, user_id uuid);
create table public.roles(email text primary key, role text);
insert into public.roles values ('ucitel@husovaliberec.cz','teacher');
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select jsonb_build_object('email', coalesce(current_setting('test.email', true), '')) $$;
insert into public.classes values ('${C9B}','9.B','B',${SY - 3},false), ('${C9C}','9.C','C',${SY - 3},false);
insert into public.class_members values ('${C9B}','${A}'),('${C9B}','${B}'),('${C9B}','${E}'),('${C9B}','${F}'),('${C9B}','${G}'),('${C9B}','${Q}'),('${C9C}','${D}');
insert into public.saves values
  ('${A}','RPG_MAT_9','Anička',null,'{}'),
  ('${B}','RPG_MAT_9','Bořek',null,'{}'),
  ('${D}','RPG_MAT_9','Dáša',null,'{}'),
  ('${E}','RPG_MAT_9','Evžen',null,'{}'),
  ('${F}','RPG_MAT_9','Filip',null,'{}'),
  ('${G}','RPG_MAT_9','Gabriela',null,'{}');
-- peněženky (game = '_wallet'); u Aničky jsou v active i téma a efekt vítězství — ty se nesmí dostat do vzhledu
insert into public.saves values
  ('${A}','_wallet',null,null,${sq(wallet({ border: 'border-gold', badge: 'badge-purple', skin: 'skin-red', theme: 'theme-default', victory: 'victory-default' },
    ['border-gold', 'badge-purple', 'skin-red', 'theme-default', 'victory-default']))}),
  ('${B}','_wallet',null,null,${sq(wallet({ title: 'title-lovec', pet: 'pet-sova', skin: 'skin-emerald' }, ['title-lovec', 'pet-sova', 'skin-emerald']))}),
  ('${D}','_wallet',null,null,${sq(wallet({ border: 'border-gold', skin: 'skin-ghost' }, ['border-gold', 'skin-ghost']))}),
  -- Evžen si do active napsal skin i rám, které nekoupil, a HTML místo titulu
  ('${E}','_wallet',null,null,${sq(wallet({ skin: 'skin-gold', border: 'border-legenda', title: '<img src=x onerror=alert(1)>' }, []))}),
  -- Filipova peněženka má cosmetics jako řetězec
  ('${F}','_wallet',null,null,'{"cosmetics":"x"}'),
  -- Gabriela má JEN skin
  ('${G}','_wallet',null,null,${sq(wallet({ skin: 'skin-stealth' }, ['skin-stealth']))});
`;

const jako = (uid, role) => `set test.uid='${uid || ''}'; set test.role='${role || ''}'; set test.email='${role ? 'ucitel@husovaliberec.cz' : ''}'; `;
const OPEN = `create or replace function public._tower_open() returns boolean language sql stable as $$ select true $$;`;
const DOTAZ = `select display_name, best_floor, is_me::text, coalesce(look::text,'NULL') from public.tower_board('RPG_MAT_9')`;

/* look_of jako daný uživatel → { user_id: look } */
function looky(kdo, ids, role) {
  const r = H.rows(jako(kdo, role) + `select user_id, look::text from public.look_of(array[${ids.map(i => `'${i}'`).join(',')}]::uuid[])`);
  const m = {}; r.forEach(x => { m[x[0]] = JSON.parse(x[1]); }); return m;
}
/* tower_board jako daný uživatel → [{jm, patro, ja, look}] */
function deska(kdo, role) {
  return H.rows(jako(kdo, role) + DOTAZ).map(r => ({ jm: r[0], patro: r[1], ja: r[2], look: r[3] === 'NULL' ? null : JSON.parse(r[3]) }));
}
/* shoda vzhledu bez ohledu na pořadí klíčů (jsonb je řadí podle délky, ne podle zápisu) */
const stejny = (x, y) => !!x && !!y && JSON.stringify(Object.keys(x).sort().map(k => [k, x[k]])) === JSON.stringify(Object.keys(y).sort().map(k => [k, y[k]]));
const nastav = (uid, json) => H.exec(`delete from public.saves where user_id='${uid}' and game='_wallet'; insert into public.saves values ('${uid}','_wallet',null,null,${sq(json)}::jsonb);`);
const VSICHNI = [A, B, D, E, F, G];

/* sada kontrol */
function kontroly() {
  /* 1 — kdo co vidí */
  const a = looky(A, VSICHNI);
  ok('Anička vidí vlastní skin spolu s rámečkem a barvou jména', stejny(a[A], { border: 'border-gold', badge: 'badge-purple', skin: 'skin-red' }), JSON.stringify(a[A]));
  ok('spolužák: titul, mazlíček a skin', stejny(a[B], { title: 'title-lovec', pet: 'pet-sova', skin: 'skin-emerald' }), JSON.stringify(a[B]));
  ok('hráč, který má JEN skin, dostane vzhled se skinem (dřív žádný řádek)', stejny(a[G], { skin: 'skin-stealth' }), JSON.stringify(a[G]));
  ok('žák z jiné třídy se nevrací vůbec (ani skin)', !(D in a), Object.keys(a).join());
  ok('nekoupený skin a podvržená peněženka nedají řádek (Evžen, Filip)', !(E in a) && !(F in a), Object.keys(a).join());
  const t = looky(T, VSICHNI, 'teacher');
  ok('učitel vidí skin všech, i žáka z jiné třídy', t[D] && t[D].skin === 'skin-ghost' && t[A].skin === 'skin-red' && t[B].skin === 'skin-emerald' && t[G].skin === 'skin-stealth', JSON.stringify(t));
  ok('žák z jiné třídy vidí jen sebe (skin spolužáků z 9.B ne)', Object.keys(looky(D, VSICHNI)).join() === D && looky(D, VSICHNI)[D].skin === 'skin-ghost');
  ok('bez přihlášení nikdo nic', Object.keys(looky('', VSICHNI)).length === 0);

  /* 2 — výstup nese nejvýš pět klíčů, nic z peněženky navíc */
  const text = JSON.stringify(a[A]);
  ok('výstup nenese téma, efekt vítězství ani kredity, i když jsou platné a koupené', !/theme|victory|credits|777/.test(text), text);
  const klice = new Set(Object.values(t).flatMap(l => Object.keys(l)));
  ok('klíče vzhledu jsou jen border, badge, title, pet, skin', [...klice].every(k => ['border', 'badge', 'title', 'pet', 'skin'].includes(k)), [...klice].join());

  /* 3 — nepřátelská data: peněženku Quida přepisujeme případ po případu */
  const pripad = (jm, json, ocekavej) => {
    nastav(Q, json);
    let v, chyba = '';
    try { v = looky(Q, [Q])[Q]; } catch (e) { chyba = String(e.stderr || e.message).slice(0, 90); }
    ok('nepřátelská peněženka: ' + jm, !chyba && (ocekavej === null ? v === undefined : stejny(v, ocekavej)), chyba || JSON.stringify(v));
  };
  const w = wallet;
  pripad('nekoupený skin se nepustí', w({ skin: 'skin-red' }, ['skin-gold']), null);
  pripad('HTML místo skinu', w({ skin: '<img src=x onerror=alert(1)>' }, ['skin-red']), null);
  pripad('rámeček ve slotu skinu (cizí kategorie)', w({ skin: 'border-gold' }, ['border-gold']), null);
  pripad('mazlíček ve slotu skinu', w({ skin: 'pet-sova' }, ['pet-sova']), null);
  pripad('číslo, objekt, pole a null místo id', w({ skin: 5 }, ['skin-red']), null);
  pripad('objekt místo id', w({ skin: { a: 'skin-red' } }, ['skin-red']), null);
  pripad('pole místo id', w({ skin: ['skin-red'] }, ['skin-red']), null);
  pripad('null místo id', w({ skin: null }, ['skin-red']), null);
  pripad('velká písmena', w({ skin: 'Skin-Red' }, ['Skin-Red']), null);
  pripad('příliš dlouhé id', w({ skin: 'skin-' + 'a'.repeat(40) }, ['skin-' + 'a'.repeat(40)]), null);
  pripad('mezera a lomítko v id', w({ skin: 'skin-red x' }, ['skin-red x']), null);
  pripad('lomítko v id', w({ skin: 'skin-a/b' }, ['skin-a/b']), null);
  pripad('koupené jako objekt místo pole', w({ skin: 'skin-red' }, { 'skin-red': true }), null);
  pripad('koupené jako řetězec', w({ skin: 'skin-red' }, 'skin-red'), null);
  pripad('koupených nad 300 položek se bere jako prázdný seznam', w({ skin: 'skin-red' }, Array.from({ length: 400 }, (_, i) => i === 399 ? 'skin-red' : 'skin-x' + i)), null);
  pripad('active jako řetězec', w('skin-red', ['skin-red']), null);
  pripad('active jako pole', w(['skin-red'], ['skin-red']), null);
  pripad('cosmetics jako řetězec', '{"cosmetics":"skin-red"}', null);
  pripad('bez cosmetics', '{}', null);
  pripad('data jako pole', '[1,2,3]', null);
  pripad('prázdné active a owned', '{"cosmetics":{}}', null);
  pripad('platný skin se pustí', w({ skin: 'skin-red' }, ['skin-red']), { skin: 'skin-red' });
  pripad('platné se pustí, neplatné ne (směs)', w({ skin: 'skin-ghost', badge: 'badge-neexistuje', title: '<b>x</b>' }, ['skin-ghost', 'badge-purple']), { skin: 'skin-ghost' });
  const aktiv = { skin: 'skin-red' }; for (let i = 0; i < 5000; i++) aktiv['junk' + i] = 'skin-red';
  pripad('záplava cizích klíčů v active nic nepřidá', w(aktiv, ['skin-red']), { skin: 'skin-red' });
  pripad('všech pět klíčů najednou', w({ border: 'border-gold', badge: 'badge-purple', title: 'title-lovec', pet: 'pet-sova', skin: 'skin-red' },
    ['border-gold', 'badge-purple', 'title-lovec', 'pet-sova', 'skin-red']), { border: 'border-gold', badge: 'badge-purple', title: 'title-lovec', pet: 'pet-sova', skin: 'skin-red' });

  /* 4 — žebříček Věže */
  const sloupce = H.q(`select string_agg(a.attname, ',' order by a.attnum)
       from pg_proc p join unnest(p.proallargtypes, p.proargmodes, p.proargnames)
         with ordinality as a(typ, mode, attname, attnum) on true
       where p.proname='tower_board' and a.mode='t'`);
  ok('žebříček dál vrací display_name, best_floor, is_me, look — a žádné user_id', sloupce === 'display_name,best_floor,is_me,look', sloupce);
  const d = deska(A);
  const od = jm => d.find(r => r.jm === jm) || {};
  ok('Věž: pořadí podle patra a počet řádků beze změny (50, 40, 30, 20, 10, 5)', d.map(r => r.patro).join(',') === '50,40,30,20,10,5', d.map(r => r.patro).join(','));
  ok('Věž: vlastní skin vidí (spolu s rámečkem a barvou jména)', stejny(od('Anička').look, { border: 'border-gold', badge: 'badge-purple', skin: 'skin-red' }), JSON.stringify(od('Anička').look));
  ok('Věž: skin spolužáka vidí', stejny(od('Bořek').look, { title: 'title-lovec', pet: 'pet-sova', skin: 'skin-emerald' }), JSON.stringify(od('Bořek').look));
  ok('Věž: hráč jen se skinem má vzhled', stejny(od('Gabriela').look, { skin: 'skin-stealth' }), JSON.stringify(od('Gabriela').look));
  ok('Věž: žák z JINÉ třídy je v žebříčku, ale bez vzhledu (NULL)', od('Dáša').patro === '50' && od('Dáša').look === null, JSON.stringify(od('Dáša')));
  ok('Věž: nekoupený skin a podvržená peněženka vzhled nedají (Evžen, Filip)', od('Evžen').look === null && od('Filip').look === null, JSON.stringify([od('Evžen'), od('Filip')]));
  const dd = deska(D);
  ok('Věž: Dáša vidí svůj skin, ale ne skin 9.B (jiná třída)',
    stejny((dd.find(r => r.jm === 'Dáša') || {}).look, { border: 'border-gold', skin: 'skin-ghost' }) &&
    ['Anička', 'Bořek', 'Gabriela'].every(j => (dd.find(r => r.jm === j) || {}).look === null), JSON.stringify(dd.map(r => [r.jm, r.look])));
  const tt = deska(T, 'teacher');
  ok('Věž: učitel vidí skin všech (i žáka z jiné třídy), ne podvržený', tt.filter(r => r.look && r.look.skin).map(r => r.jm).sort().join() === 'Anička,Bořek,Dáša,Gabriela',
    tt.filter(r => r.look && r.look.skin).map(r => r.jm).sort().join());
  ok('Věž: starý klient čte sloupce podle jména a vše funguje', H.rows(jako(A) + `select display_name, best_floor, is_me from public.tower_board('RPG_MAT_9')`).length === 6);

  /* 5 — práva */
  const pr = (role, fn) => H.q(`select has_function_privilege('${role}', '${fn}', 'execute')`) === 't';
  ok('pomocná funkce _look_z_penezenky je zavřená (anon i přihlášený)', !pr('anon', 'public._look_z_penezenky(jsonb)') && !pr('authenticated', 'public._look_z_penezenky(jsonb)'));
  ok('look_of: přihlášený smí, anon ne', pr('authenticated', 'public.look_of(uuid[])') && !pr('anon', 'public.look_of(uuid[])'));
  ok('tower_board: přihlášený smí, anon ne', pr('authenticated', 'public.tower_board(text)') && !pr('anon', 'public.tower_board(text)'));
  ok('_look_z_penezenky je immutable s pevným search_path', H.q(`select provolatile::text || ' ' || coalesce(array_to_string(proconfig, ','),'') from pg_proc where proname='_look_z_penezenky'`) === 'i search_path=public');

  /* 6 — kontrola nasazení */
  const stav = H.rows(fs.readFileSync(path.join(__dirname, '..', 'tools', 'sql-stav-nasazeni.sql'), 'utf8').replace(/;\s*$/, '')).find(r => /^fáze 33/.test(r[0]));
  ok('kontrola nasazení (tools/sql-stav-nasazeni.sql) hlásí fázi 33 jako nasazenou', !!stav && stav[1] === 't', JSON.stringify(stav));
}

(function main() {
  console.log('\n── Fáze 33 SQL: skin hrdiny ve vzhledu spolužáků (look_of, tower_board) proti skutečnému PostgreSQL ──\n');
  const why = H.unavailable();
  if (why) { console.log('\n  ⏭️  SKIP: ' + why + '\n'); process.exit(0); }
  const SQL33 = fs.readFileSync(P(33), 'utf8');

  try {
    H.start('pgphase33');
    H.exec(STUBS);
    for (const n of [11, 17, 19, 23, 28, 31]) {
      let good = true, err = '';
      try { H.file(P(n)); } catch (e) { good = false; err = String(e.stderr || e.message || e).slice(0, 180); }
      ok(`phase${n}.sql se spustí bez chyby`, good, err);
      if (!good) return;
    }
    H.exec(OPEN);
    // lezci: Dáša 50, Anička 40, Bořek 30, Evžen 20, Filip 10, Gabriela 5
    for (const [u, f] of [[D, 50], [A, 40], [B, 30], [E, 20], [F, 10], [G, 5]]) H.q(`set test.uid='${u}'; select public.tower_submit('RPG_MAT_9', ${f})`);

    /* před fází 33: skin se nevrací (to je důvod fáze) — a po ní ano */
    const pred = looky(A, VSICHNI);
    ok('PŘED fází 33 se skin nevrací a hráč jen se skinem nemá vzhled', !JSON.stringify(pred).includes('skin') && !(G in pred), JSON.stringify(pred));
    let good33 = true, err33 = '';
    try { H.file(P(33)); } catch (e) { good33 = false; err33 = String(e.stderr || e.message || e).slice(0, 300); }
    ok('phase33.sql se spustí bez chyby', good33, err33);
    if (!good33) return;
    kontroly();

    let idem = true;
    try { H.file(P(33)); H.file(P(33)); H.file(P(33)); } catch (e) { idem = false; }
    ok('fáze 33 je idempotentní (třikrát za sebou)', idem);
    const po = tichy(kontroly);
    ok('po opakování jsou všechny kontroly dál zelené', po === 0, po + ' nezdarů');

    /* zdokumentovaná past: opakovaná fáze 28 vrátí čtyřklíčovou verzi, fáze 33 ji zase rozšíří */
    H.file(P(28));
    ok('past: po opakované fázi 28 skin zmizí (stojí v záhlaví fáze 33)', !JSON.stringify(looky(A, VSICHNI)).includes('skin'));
    H.file(P(33));
    ok('…a po opakované fázi 33 je zpátky', looky(A, VSICHNI)[A].skin === 'skin-red');
    nastav(Q, wallet({}, []));   // Quido zpátky do výchozího stavu (po sérii případů)

    console.log('\n── Sabotáže ──');
    const SAB = [
      ['skin chybí v seznamu kategorií', s => s.replace("'pet', 'skin']", "'pet']")],
      ['bez ověření koupených', s => s.replace('filter (where id is not null and own ? id)', 'filter (where id is not null)')],
      ['do vzhledu se dostane i téma', s => s.replace("'pet', 'skin']", "'pet', 'skin', 'theme']")],
      ['id se nevaliduje (syrový text z active)', s => s.replace('public._look_id(w.act -> kat, kat)', '(w.act ->> kat)')],
      ['bez stropu seznamu koupených', s => s.replace("            and jsonb_array_length(p_data #> '{cosmetics,owned}') <= 300\n", '')],
      ['pomocnou funkci smí volat i anon', s => s.replace(/revoke all on function public\._look_z_penezenky\(jsonb\)[^;]*;/, '')]
    ];
    for (const [jm, zmena] of SAB) {
      const nove = zmena(SQL33);
      ok('sabotáž „' + jm + '“ se aplikovala', nove !== SQL33);
      if (nove === SQL33) continue;
      const n = tichy(() => {
        H.exec('drop function if exists public._look_z_penezenky(jsonb);');   // CREATE OR REPLACE práva zachová — sabotáž s právy musí začít od nuly
        H.exec(nove);
        kontroly();
      });
      ok('sabotáž „' + jm + '“ je chycena (' + n + ' nezdarů)', n > 0);
      H.exec('drop function if exists public._look_z_penezenky(jsonb);');
      H.file(P(33));                                    // zpět na původní definici (i s právy)
    }
    const po2 = tichy(kontroly);
    ok('po sabotážích je obnovená původní verze (všechny kontroly zelené)', po2 === 0, po2 + ' nezdarů');
  } catch (e) {
    ok('test doběhl bez výjimky', false, String(e.stderr || e.message || e).slice(0, 500) + (e.stack ? '\n' + String(e.stack).split('\n').slice(0, 6).join('\n') : ''));
  } finally { H.stop(); }

  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`);
  process.exit(fail ? 1 : 0);
})();
