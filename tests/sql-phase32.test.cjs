/* ═══════════════════════════════════════════════════════════════════
   Test FÁZE 32 SQL proti SKUTEČNÉMU PostgreSQL — výměna týmů v čekárně živého souboje.

   Pravidlo: nikdo nepřejde k druhému týmu sám. Hráč pošle PŘÁNÍ, přehodí se teprve ve chvíli,
   kdy na ně klikne hráč z DRUHÉHO týmu — oba si vymění místa, počty v týmech zůstanou.

   Dokazujeme:
     • přání jde zapnout i zrušit; samo o sobě tým nemění,
     • přijmout ho smí jen hráč z opačného týmu (ne spoluhráč, ne sám žadatel, ne cizí člověk,
       ne hráč, který přání nemá); po přijetí si oba vymění tým a přání se jim zruší,
     • druhé přijetí téhož přání neprojde (přání už není),
     • SOUBĚH: dvě současná přijetí téhož přání projdou jen jedno (zámek řádků), počty týmů sedí,
     • mimo čekárnu a v souboji „každý sám“ nic neprojde, start souboje i odveta přání smažou,
     • battle_state nese swap_req, cizí člověk stav nevidí,
     • práva: anon a public nikam, authenticated ano, pomocný trigger přímo volat nejde; idempotence,
     • sabotáže (zdroj fáze se mění jen v paměti): přijetí od spoluhráče, bez zámku řádků,
       bez kontroly přání, bez kontroly čekárny, bez mazání přání při změně stavu, anon smí volat.

   Produkční pořadí: 4 → 7 → 9 → 13 → 14 → 23 → 29 → 30 → 32 (30 kvůli rematch_battle, který trigger ověřujeme).
   SKIP (exit 0), když v prostředí není PostgreSQL server.
   ═══════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const H = require('./sql-harness.cjs');

const P = f => path.join(__dirname, '..', 'projects', f);
const U = { host: 'bbbbbbbb-0000-0000-0000-00000000000a', a: 'bbbbbbbb-0000-0000-0000-00000000000b', b: 'bbbbbbbb-0000-0000-0000-00000000000c',
            c: 'bbbbbbbb-0000-0000-0000-00000000000d', x: 'bbbbbbbb-0000-0000-0000-00000000000e' };   // x = cizí, v souboji není
const MAIL = k => k + '@husovaliberec.cz';

let pass = 0, fail = 0;
const ok = (n, c, d = '') => { if (c) { console.log('  ✅ ' + n); pass++; } else { console.log('  ❌ ' + n + (d ? ' — ' + d : '')); fail++; } };

const STUBS = `
create schema if not exists auth;
create table auth.users(id uuid primary key, email text);
insert into auth.users values ${Object.entries(U).map(([k, v]) => `('${v}','${MAIL(k)}')`).join(',')};
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('test.uid', true), '')::uuid $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select jsonb_build_object('email', coalesce(current_setting('test.email', true), '')) $$;
create role anon; create role authenticated;
create table public.roles(email text primary key, role text);
create table public.saves(user_id uuid, game text, name text, full_name text, data jsonb);
create table public.class_members(class_id uuid, user_id uuid);
create or replace function public.my_role() returns text
language sql security definer stable set search_path = public as $$
  select coalesce((select role from public.roles where lower(email) = lower(auth.jwt() ->> 'email') limit 1), 'student');
$$;`;
const as = (k, sql) => `set test.uid='${U[k]}'; set test.email='${MAIL(k)}'; ` + sql;
const ANON = `set test.uid=''; set test.email=''; `;

const FILE = P('rpg-cloud-setup-phase32.sql');
const SQL32 = fs.readFileSync(FILE, 'utf8');
const SIGS = ['public.battle_swap_request(uuid,boolean)', 'public.battle_swap_accept(uuid,uuid)'];
const dropAll = () => H.exec(SIGS.map(s => `drop function if exists ${s};`).join('\n') + 'drop trigger if exists battle_clear_swap on battles;');

/* čerstvá místnost: host (tým 0), a (1), b (0), c (1) → modří host + b, červení a + c */
function mistnost(tymy) {
  const id = H.q(as('host', `select (public.create_battle_tm('RPG_MAT_9', 8, 'Host', ${tymy ? 'true' : 'false'})).id`));
  const code = H.q(`select code from battles where id = '${id}'`);
  for (const k of ['a', 'b', 'c']) H.q(as(k, `select (public.join_battle('${code}', '${k}')).id`));
  return id;
}
const tym = (id, k) => H.q(`select coalesce(team::text, 'null') from battle_players where battle_id = '${id}' and user_id = '${U[k]}'`);
const prani = (id, k) => H.q(`select case when swap_req then 't' else 'f' end from battle_players where battle_id = '${id}' and user_id = '${U[k]}'`);
const pocty = id => H.q(`select count(*) filter (where team = 0) || '/' || count(*) filter (where team = 1) from battle_players where battle_id = '${id}'`);
const zadej = (id, k, want = true) => H.q(as(k, `select public.battle_swap_request('${id}', ${want})`));
const prijmi = (id, k, s) => H.q(as(k, `select public.battle_swap_accept('${id}', '${U[s]}')`));
const staved = (id, k) => JSON.parse(H.q(as(k, `select public.battle_state('${id}')`)));

/* souběžné přijetí: relace 1 drží transakci 1,2 s, relace 2 přijde po 0,4 s; vrací [výsledek1, výsledek2] */
function soubeh(id, k1, k2, s) {
  const sock = H.dir + '/s';
  const beh = (sql, prodleva) => new Promise(res => setTimeout(() => {
    const p = spawn('psql', ['-h', sock, '-U', 'postgres', '-tAX', '-v', 'ON_ERROR_STOP=1', '-c', sql]);
    let out = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
    p.on('close', () => res(out.split('\n').filter(l => l.trim() && !/^(SET|BEGIN|COMMIT)$/.test(l.trim())).join(' ').trim()));
  }, prodleva));
  const acc = k => as(k, `begin; select public.battle_swap_accept('${id}', '${U[s]}'); select pg_sleep(${k === k1 ? 1.2 : 0}); commit;`);
  return Promise.all([beh(acc(k1), 0), beh(as(k2, `select public.battle_swap_accept('${id}', '${U[s]}');`), 400)]);
}

/* sada kontrol; vrací počet nezdarů (pro sabotáže) */
async function kontroly(tichy) {
  let nezdary = 0;
  const kk = (n, c, d) => { if (!c) nezdary++; if (!tichy) ok(n, c, d); };

  const id = mistnost(true);
  kk('výchozí rozdělení: host a b modří, a c červení', tym(id, 'host') === '0' && tym(id, 'b') === '0' && tym(id, 'a') === '1' && tym(id, 'c') === '1' && pocty(id) === '2/2', pocty(id));
  kk('přání jde zapnout (true)', zadej(id, 'a') === 't' && prani(id, 'a') === 't');
  kk('přání samo tým nemění', tym(id, 'a') === '1' && pocty(id) === '2/2');
  kk('battle_state nese swap_req (žadatel true, ostatní false)', (() => { const s = staved(id, 'b'); const m = Object.fromEntries(s.players.map(p => [p.user_id, p.swap_req])); return m[U.a] === true && m[U.b] === false && m[U.host] === false; })());
  kk('spoluhráč ze STEJNÉHO týmu přání nepřijme (false) a nic se nezmění', prijmi(id, 'c', 'a') === 'f' && tym(id, 'a') === '1' && tym(id, 'c') === '1' && prani(id, 'a') === 't');
  kk('žadatel sám sebe nepřijme', prijmi(id, 'a', 'a') === 'f' && tym(id, 'a') === '1');
  kk('hráč BEZ přání nejde přijmout (b přijímá c, ten nežádal)', prijmi(id, 'b', 'c') === 'f' && tym(id, 'b') === '0' && tym(id, 'c') === '1');
  kk('cizí člověk (není v souboji) přijmout nemůže', prijmi(id, 'x', 'a') === 'f' && tym(id, 'a') === '1');
  kk('cizí člověk přání ani nezapíše', zadej(id, 'x') === 'f');
  kk('neexistující protějšek (cizí uuid) → false', H.q(as('b', `select public.battle_swap_accept('${id}', '${U.x}')`)) === 'f');
  kk('přání jde zrušit a pak ho nejde přijmout', zadej(id, 'a', false) === 't' && prani(id, 'a') === 'f' && prijmi(id, 'b', 'a') === 'f' && tym(id, 'a') === '1');

  // přijetí z druhého týmu = výměna
  zadej(id, 'a');
  kk('hráč z druhého týmu přání přijme → true', prijmi(id, 'b', 'a') === 't');
  kk('oba si vyměnili tým (a → 0, b → 1), ostatní beze změny', tym(id, 'a') === '0' && tym(id, 'b') === '1' && tym(id, 'host') === '0' && tym(id, 'c') === '1');
  kk('počty týmů se nezměnily (2/2) a přání jsou smazaná', pocty(id) === '2/2' && prani(id, 'a') === 'f' && prani(id, 'b') === 'f');
  kk('druhé přijetí téhož přání (host → a) už neprojde', prijmi(id, 'host', 'a') === 'f' && tym(id, 'a') === '0' && tym(id, 'host') === '0');

  // přijímající má vlastní přání → po výměně je zrušené také
  zadej(id, 'host'); zadej(id, 'c');
  kk('host a c mají obě přání', prani(id, 'host') === 't' && prani(id, 'c') === 't');
  kk('c (červený) přijme hosta (modrého) → výměna', prijmi(id, 'c', 'host') === 't' && tym(id, 'host') === '1' && tym(id, 'c') === '0');
  kk('vlastní přání přijímajícího se po výměně také zrušilo', prani(id, 'c') === 'f' && prani(id, 'host') === 'f');
  kk('počty týmů dál 2/2 (host, b červení; a, c modří)', pocty(id) === '2/2', pocty(id));

  // stav a práva čtení
  kk('cizí člověk stav souboje nevidí (forbidden)', /forbidden/.test(H.expectFail(as('x', `select public.battle_state('${id}')`)) || ''));
  kk('nepřihlášený nic nezapíše', /not authenticated/.test(H.expectFail(ANON + `select public.battle_swap_request('${id}', true)`) || '')
    && /not authenticated/.test(H.expectFail(ANON + `select public.battle_swap_accept('${id}', '${U.a}')`) || ''));
  kk('neexistující souboj → battle not found', /battle not found/.test(H.expectFail(as('a', `select public.battle_swap_request('00000000-0000-0000-0000-000000000000', true)`)) || ''));

  // souboj BEZ týmů
  const id2 = mistnost(false);
  kk('„každý sám“: přání se nezapíše (false) a nic se neposune', zadej(id2, 'a') === 'f' && prani(id2, 'a') === 'f' && tym(id2, 'a') === 'null');
  kk('„každý sám“: přijetí neprojde', prijmi(id2, 'b', 'a') === 'f');

  // mimo čekárnu
  const id3 = mistnost(true);
  zadej(id3, 'a');
  H.q(as('host', `select public.set_battle_status('${id3}', 'active')`));
  kk('start souboje všechna přání smaže (trigger)', prani(id3, 'a') === 'f');
  kk('za běhu souboje přání nejde zapsat ani přijmout', zadej(id3, 'c') === 'f' && prani(id3, 'c') === 'f' && prijmi(id3, 'b', 'a') === 'f' && pocty(id3) === '2/2' && tym(id3, 'a') === '1');
  // i kdyby se přání do řádku dostalo jinudy (přímý zápis), za běhu souboje se přijmout nesmí — tohle drží kontrola stavu, ne trigger
  H.q(`update battle_players set swap_req = true where battle_id = '${id3}' and user_id = '${U.a}'`);
  kk('za běhu souboje se nepřijme ani násilím zapsané přání', prijmi(id3, 'b', 'a') === 'f' && tym(id3, 'a') === '1' && tym(id3, 'b') === '0');
  H.q(`update battle_players set swap_req = false where battle_id = '${id3}'`);
  H.q(as('host', `select public.set_battle_status('${id3}', 'finished')`));
  H.q(as('host', `select (public.rematch_battle('${id3}')).id`));
  kk('po odvetě je čekárna znovu otevřená a přání čistá', prani(id3, 'a') === 'f' && zadej(id3, 'a') === 't' && prijmi(id3, 'b', 'a') === 't' && tym(id3, 'a') === '0' && tym(id3, 'b') === '1');
  zadej(id3, 'c');
  H.q(as('host', `select public.set_battle_status('${id3}', 'active')`));
  H.q(as('host', `select public.set_battle_status('${id3}', 'finished')`));
  H.q(as('host', `select (public.rematch_battle('${id3}')).id`));
  kk('přání z minulého kola se po odvetě neobjeví', prani(id3, 'c') === 'f');

  // souběh: dvě přijetí téhož přání
  const id4 = mistnost(true);
  zadej(id4, 'a');
  const [r1, r2] = await soubeh(id4, 'b', 'host', 'a');
  kk('souběh: z dvou současných přijetí projde právě jedno', [r1, r2].filter(r => r === 't').length === 1 && [r1, r2].filter(r => r === 'f').length === 1, r1 + ' | ' + r2);
  kk('souběh: počty týmů zůstaly 2/2 a a je modrý', pocty(id4) === '2/2' && tym(id4, 'a') === '0', pocty(id4) + ' a=' + tym(id4, 'a'));

  // práva
  const pr = s => H.q(`select has_function_privilege('anon','${s}','execute')::text || ',' || has_function_privilege('public','${s}','execute')::text || ',' || has_function_privilege('authenticated','${s}','execute')::text`);
  kk('práva: anon ne, public ne, authenticated ano (obě funkce)', SIGS.every(s => pr(s) === 'false,false,true'), SIGS.map(pr).join(' ; '));
  kk('pomocný trigger přímo volat nejde (authenticated, anon)', pr('public._battle_clear_swap()') === 'false,false,false');
  const stav = H.rows(fs.readFileSync(path.join(__dirname, '..', 'tools', 'sql-stav-nasazeni.sql'), 'utf8').replace(/;\s*$/, '')).find(r => /^fáze 32/.test(r[0]));
  kk('kontrola nasazení (tools/sql-stav-nasazeni.sql) hlásí fázi 32 jako nasazenou', !!stav && stav[1] === 't', JSON.stringify(stav));
  return nezdary;
}

(async function main() {
  console.log('\n── Fáze 32 SQL: výměna týmů v čekárně ──\n');
  const why = H.unavailable();
  if (why) { console.log('\n  ⏭️  SKIP: ' + why + '\n'); process.exit(0); }

  try {
    H.start('pgtest32');
    H.exec(STUBS);
    for (const f of ['rpg-cloud-setup-phase4.sql', 'rpg-cloud-setup-phase7.sql', 'rpg-cloud-setup-phase9.sql', 'rpg-cloud-setup-phase13.sql',
                     'rpg-cloud-setup-phase14.sql', 'rpg-cloud-setup-phase23.sql', 'rpg-cloud-setup-phase29.sql', 'rpg-cloud-setup-phase30.sql',
                     'rpg-cloud-setup-phase32.sql']) {
      let good = true, err = '';
      try { H.file(P(f)); } catch (e) { good = false; err = String(e.stderr || e.message || e).slice(0, 300); }
      ok(f.replace('rpg-cloud-setup-', '') + ' se spustí bez chyby', good, err);
      if (!good) return;
    }
    let idem = true; try { H.file(FILE); H.file(FILE); } catch (e) { idem = false; }
    ok('fáze 32 je idempotentní (třikrát za sebou)', idem);
    ok('sloupec swap_req je boolean not null default false', H.q(`select data_type || ',' || is_nullable || ',' || column_default from information_schema.columns where table_name = 'battle_players' and column_name = 'swap_req'`) === 'boolean,NO,false');

    await kontroly(false);

    // ── sabotáže ──
    console.log('\n── Sabotáže ──');
    const SAB = [
      ['přijmout smí i hráč ze stejného týmu', 'or me.team = he.team then', 'then'],
      ['přijmout jde i hráč, který přání nemá', 'if he.swap_req is not true or', 'if'],
      ['bez zámku řádků (souběh by prohodil dvakrát)', 'order by user_id for update;', 'order by user_id;'],
      ['přání jde zapsat i mimo čekárnu', "if not b.team_mode or b.status <> 'lobby' then return false; end if;\n  update", 'update'],
      ['přijetí funguje i za běhu souboje', "if not b.team_mode or b.status <> 'lobby' then return false; end if;\n  -- oba", '-- oba'],
      ['změna stavu přání nemaže', 'for each row when (old.status is distinct from new.status)', 'for each row when (false)'],
      ['přijetí nezruší přání', 'swap_req = false\n   where battle_id = p_battle and user_id in', 'swap_req = swap_req\n   where battle_id = p_battle and user_id in'],
      ['funkce volatelná pro anon', 'revoke execute on function public.battle_swap_accept(uuid, uuid)     from public, anon;', '']
    ];
    for (const [jm, od, na] of SAB) {
      const nove = SQL32.replace(od, na);
      if (nove === SQL32) { ok('sabotáž se neaplikovala: ' + jm, false); continue; }
      let n = -1;
      try {
        dropAll();
        H.exec(nove);
        n = await kontroly(true);
      } catch (e) { n = 1; }   // sabotovaná verze spadla už při spuštění = chyceno
      ok('sabotáž chycena: ' + jm + ' (' + n + ' nezdarů)', n > 0);
    }
    dropAll();
    H.file(FILE);
    ok('po sabotážích je obnovená původní verze (všechny kontroly zelené)', (await kontroly(true)) === 0);
  } catch (e) {
    console.log('  ❌ výjimka testu: ' + String(e.stderr || e.message || e).slice(0, 400)); fail++;
  } finally { H.stop(); }

  console.log('\n══════════════════════════════════════════');
  console.log('  VÝSLEDEK: ' + pass + ' ✅  /  ' + fail + ' ❌');
  console.log('══════════════════════════════════════════');
  process.exit(fail ? 1 : 0);
})();
