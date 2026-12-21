/* ═══════════════════════════════════════════════════════════════════
   FÁZE 34 (`pz_all_readiness` — připravenost všech žáků bez výběru třídy) proti SKUTEČNÉMU PostgreSQL.
   Dokazujeme:
     1. učitel i superadmin vidí VŠECHNY žáky: ze své i cizí třídy a hlavně toho, kdo v žádné třídě není (kvůli němu fáze vznikla)
     2. účty z tabulky `roles` v seznamu nejsou (i když mají e-mail jinou velikostí písmen); žák bez e-mailu v něm zůstane
     3. jméno: ze savu, jinak ze školního účtu, jinak „Žák"; e-mail ani jiný údaj se nevrací (přesný výčet sloupců)
     4. čísla: odhad 0–100, počet testů, vyřešené úlohy = procvičování + testy, diagnostika; přesně podle vložených dat
     5. podvržený JSON (čísla jako text, obří čísla, pole, objekty, null, HTML) nic neshodí a nevyrobí hodnotu mimo rozsah
     6. žák, anonym a nepřihlášený nedostanou nic; execute má jen `authenticated`
     7. kontrola nasazení (tools/sql-stav-nasazeni.sql) hlásí fázi 34; idempotence; 5 sabotáží (zdroj se mění jen v paměti)
   Produkční pořadí: 21 → 22 → 34.  SKIP (exit 0), když v prostředí není PostgreSQL server.
   ═══════════════════════════════════════════════════════════════════ */
const fs = require('fs');
const path = require('path');
const H = require('./sql-harness.cjs');

const P = n => path.join(__dirname, '..', 'projects', `rpg-cloud-setup-phase${n}.sql`);
const id = n => 'aaaaaaaa-0000-0000-0000-0000000000' + n;
const A = id('01'), B = id('02'), C = id('03'), D = id('04'), E = id('05'), F = id('06'), T = id('fe'), S = id('ff');
const C9B = '11111111-1111-1111-1111-111111111111', C9C = '22222222-2222-2222-2222-222222222222';

let pass = 0, fail = 0, tiche = false;
const ok = (n, c, d = '') => { if (c) { pass++; if (!tiche) console.log('  ✅ ' + n); } else { fail++; if (!tiche) console.log('  ❌ ' + n + (d ? ' — ' + d : '')); } };
function tichy(fn) {
  const f = fail, p = pass, t = tiche; tiche = true; let vyjimka = 0;
  try { fn(); } catch (e) { vyjimka = 1; }
  tiche = t; const n = fail - f + vyjimka; fail = f; pass = p; return n;
}
const sq = s => "'" + String(s).replace(/'/g, "''") + "'";
const J = o => sq(JSON.stringify(o)) + '::jsonb';

const STUBS = H.AUTH_STUB + `
create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
insert into auth.users values
  ('${A}','a@husovaliberec.cz','{"full_name":"Jiné Jméno"}'),
  ('${B}','b@husovaliberec.cz','{"full_name":"Bořek Bezhry"}'),
  ('${C}','c@husovaliberec.cz','{}'),
  ('${D}',null,'{"name":"Dáša Jméno"}'),
  ('${E}','e@husovaliberec.cz','{"full_name":"<img src=x onerror=alert(1)>"}'),
  ('${F}','f@husovaliberec.cz','{"full_name":"   "}'),
  ('${T}','Ucitel@Husovaliberec.cz','{"full_name":"Učitel Testující"}'),
  ('${S}','sef@husovaliberec.cz','{"full_name":"Superadmin Testující"}');
create table public.roles(email text primary key, role text);
insert into public.roles values ('ucitel@husovaliberec.cz','teacher'),('SEF@husovaliberec.cz','superadmin');
create table public.saves(user_id uuid, game text, name text, full_name text, data jsonb);
insert into public.saves values ('${A}','RPG_MAT_9','Přezdívka','Anna Nováková','{}'),('${B}','RPG_MAT_9','x','','{}'),('${T}','RPG_MAT_9','u','Učitel','{}');
create table public.class_members(class_id uuid, user_id uuid);
insert into public.class_members values ('${C9B}','${A}'),('${C9C}','${B}');
`;
/* A: počítá (test i procvičování); B: jen se přihlásil, jiná třída; C: BEZ TŘÍDY, jen diagnostika; D: bez e-mailu a bez třídy; E, F: podvržená data */
const DATA = `
insert into public.prijimacky_stats(user_id, data) values
  ('${A}', ${J({ readiness: 82, attempts: [{ s: 1 }, { s: 2 }, { s: 3 }], practice: { zlomky: { ok: 3, total: 5 }, rovnice: { ok: 1, total: 4 } }, test: { rovnice: { ok: 2, total: 7 } }, diag: null })}),
  ('${B}', ${J({ readiness: 0, attempts: [], practice: {}, test: {}, diag: null })}),
  ('${C}', ${J({ readiness: 0, attempts: [], practice: {}, test: {}, diag: { date: '2026-12-01', topics: [] } })}),
  ('${D}', ${J({ readiness: 40, attempts: [{}], practice: { zlomky: { ok: 1, total: 2 } }, test: [], diag: null })}),
  ('${E}', ${J({ readiness: '999', attempts: 'x', practice: { zlomky: { ok: 'a', total: 'mnoho' }, rovnice: { total: '99999999999999999999' }, data: 5, pomer: null, slovni: { total: 3 } }, test: 'x', diag: 'ano' })}),
  ('${F}', ${J([1, 2, 3])}),
  ('${T}', ${J({ readiness: 99, attempts: [{}], practice: { zlomky: { ok: 9, total: 9 } } })}),
  ('${S}', ${J({ readiness: 98 })});`;

const jako = (role, uid, sql) => `set test.uid='${uid}'; set test.role='${role}'; ${sql}`;
const SEZNAM = 'select user_id, display_name, readiness, attempts, tasks, diag from public.pz_all_readiness()';
const vypis = (role, uid) => H.rows(jako(role, uid, SEZNAM));

function kontroly() {
  const r = vypis('teacher', T), m = {}; r.forEach(x => { m[x[0]] = x.slice(1); });
  ok('učitel vidí všech 6 žáků', r.length === 6, String(r.length));
  ok('je mezi nimi žák bez třídy (kvůli němu fáze vznikla)', C in m && D in m);
  ok('účet učitele v seznamu není (e-mail v rolích jinou velikostí písmen)', !(T in m));
  ok('účet superadmina v seznamu není', !(S in m));
  ok('čísla žáka: 82 %, 3 testy, 5 + 4 + 7 = 16 úloh, bez diagnostiky', JSON.stringify(m[A]) === JSON.stringify(['Anna Nováková', '82', '3', '16', 'f']), JSON.stringify(m[A]));
  ok('jméno z účtu, když save jméno nemá (prázdný text)', m[B] && m[B][0] === 'Bořek Bezhry', JSON.stringify(m[B]));
  ok('kdo se jen přihlásil: samé nuly', m[B] && m[B].slice(1).join() === '0,0,0,f', JSON.stringify(m[B]));
  ok('jen diagnostika se pozná', m[C] && m[C].join() === 'Žák,0,0,0,t', JSON.stringify(m[C]));
  ok('žák bez e-mailu v seznamu zůstal, jméno z klíče `name`', m[D] && m[D].join() === 'Dáša Jméno,40,1,2,f', JSON.stringify(m[D]));
  ok('podvržená data: odhad oříznutý na 100, texty a obří čísla = 0, platné 3 úlohy zůstaly', m[E] && m[E].slice(1).join() === '100,0,3,f', JSON.stringify(m[E]));
  ok('data jako pole místo objektu nic neshodí; jméno z mezer = „Žák"', m[F] && m[F].join() === 'Žák,0,0,0,f', JSON.stringify(m[F]));
  ok('pořadí podle odhadu, při shodě podle úloh', r.map(x => +x[2]).every((v, i, a) => i === 0 || a[i - 1] >= v), r.map(x => x[2]).join());
  ok('superadmin vidí totéž co učitel', JSON.stringify(vypis('superadmin', S)) === JSON.stringify(r));
  ok('žák nedostane nic', vypis('student', A).length === 0);
  ok('nepřihlášený nedostane nic', H.q('select count(*) from public.pz_all_readiness()') === '0');
  ok('anon NEMÁ execute', H.q(`select has_function_privilege('anon','public.pz_all_readiness()','execute')`) === 'f');
  ok('authenticated MÁ execute', H.q(`select has_function_privilege('authenticated','public.pz_all_readiness()','execute')`) === 't');
  ok('vrací přesně sedm sloupců (žádný e-mail ani celý pokrok)', H.q(`select pg_get_function_result('public.pz_all_readiness()'::regprocedure)`) ===
    'TABLE(user_id uuid, display_name text, readiness integer, attempts integer, tasks bigint, diag boolean, updated_at timestamp with time zone)');
  ok('nikde ve výstupu není e-mail', !/@/.test(H.q(jako('teacher', T, 'select string_agg(x::text, chr(10)) from public.pz_all_readiness() x'))));
  const stav = H.rows(fs.readFileSync(path.join(__dirname, '..', 'tools', 'sql-stav-nasazeni.sql'), 'utf8').replace(/;\s*$/, '')).find(x => /^fáze 34/.test(x[0]));
  ok('kontrola nasazení (tools/sql-stav-nasazeni.sql) hlásí fázi 34 jako nasazenou', !!stav && stav[1] === 't', JSON.stringify(stav));
}

(function main() {
  console.log('\n── Fáze 34 SQL: připravenost všech žáků proti skutečnému PostgreSQL ──\n');
  const why = H.unavailable();
  if (why) { console.log('\n  ⏭️  SKIP: ' + why + '\n'); process.exit(0); }
  const SQL34 = fs.readFileSync(P(34), 'utf8');
  try {
    H.start('pgphase34');
    H.exec(STUBS);
    for (const n of [21, 22]) H.file(P(n));
    H.exec(DATA);
    let dobre = true, err = '';
    try { H.file(P(34)); } catch (e) { dobre = false; err = String(e.stderr || e.message || e).slice(0, 300); }
    ok('phase34.sql se spustí bez chyby', dobre, err);
    if (!dobre) return;
    kontroly();
    ok('po fázi 34 dál funguje přehled třídy (fáze 21): jen její žák', H.q(jako('teacher', T, `select string_agg(display_name, ',') from public.pz_class_readiness('${C9B}')`)) === 'Anna Nováková');

    let idem = true; try { H.file(P(34)); H.file(P(34)); } catch (e) { idem = false; }
    ok('fáze 34 je idempotentní', idem);
    ok('po opakování jsou všechny kontroly dál zelené', tichy(kontroly) === 0);

    console.log('\n── Sabotáže ──');
    const SAB = [
      ['brána role chybí', s => s.replace("where coalesce((select public.my_role()), '') in ('teacher', 'superadmin')", 'where true')],
      ['učitelské účty zůstanou', s => s.replace('lower(r.email) = lower(u.email)', 'r.email = u.email')],
      ['jen žáci ve třídách', s => s.replace('    and not exists (\n      select 1 from public.roles r', '    and exists (select 1 from public.class_members cm where cm.user_id = ps.user_id)\n    and not exists (\n      select 1 from public.roles r')],
      ['slepý cast odhadu', s => s.replace("case when (ps.data->>'readiness') ~ '^[0-9]{1,3}$' then (ps.data->>'readiness')::int else 0 end", "coalesce((ps.data->>'readiness')::int, 0) * 10")],
      ['smí ji volat i anon', s => s.replace('revoke all on function public.pz_all_readiness() from public, anon;', '')]
    ];
    for (const [jm, zmena] of SAB) {
      const nove = zmena(SQL34);
      ok('sabotáž „' + jm + '“ se aplikovala', nove !== SQL34);
      if (nove === SQL34) continue;
      const n = tichy(() => { H.exec('drop function if exists public.pz_all_readiness();'); H.exec(nove); kontroly(); });
      ok('sabotáž „' + jm + '“ je chycena (' + n + ' nezdarů)', n > 0);
      H.exec('drop function if exists public.pz_all_readiness();'); H.file(P(34));
    }
    ok('po sabotážích je obnovená původní verze', tichy(kontroly) === 0);
  } catch (e) {
    ok('test doběhl bez výjimky', false, String(e.stderr || e.message || e).slice(0, 500));
  } finally { H.stop(); }
  console.log(`\n  VÝSLEDEK: ${pass} ✅ / ${fail} ❌\n`);
  process.exit(fail ? 1 : 0);
})();
