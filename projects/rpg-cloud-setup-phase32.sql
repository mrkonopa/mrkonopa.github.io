-- ═══════════════════════════════════════════════════════════════════
-- RPG Matematika — Fáze 32: VÝMĚNA TÝMŮ V ČEKÁRNĚ živého souboje
-- Spustit po Fázi 14 (týmový režim) a 30. Idempotentní.
--
-- Žák v týmové čekárně nemůže přejít k druhému týmu sám. Pošle PŘÁNÍ („chci na druhou
-- stranu“) a přehodí se teprve ve chvíli, kdy na ně klikne někdo z druhého týmu — oba si
-- tak vymění místa, počty hráčů v týmech se nezmění a nikdo není přesunut proti své vůli.
--
--   • battle_players.swap_req — hráč má otevřené přání (jen v čekárně týmového souboje),
--   • battle_swap_request(battle, want) — vlastní přání zapnout / zrušit,
--   • battle_swap_accept(battle, with)  — hráč z DRUHÉHO týmu přijme přání hráče `with`;
--       oba si vymění tým a přání se jim zruší; zámek řádků v pevném pořadí, takže dva
--       současné kliknutí na totéž přání projdou jen jednou,
--   • battle_state — hráči nově nesou swap_req (jinak beze změny proti Fázi 14),
--   • trigger: změna stavu souboje (start, konec, odveta) všechna přání smaže.
--
-- Bezpečnost: stejný model jako Fáze 7 — RLS deny-all, jen SECURITY DEFINER funkce,
-- anon nikam; měnit tým lze jen sám sobě a jen s protistranou, která o výměnu požádala.
-- ═══════════════════════════════════════════════════════════════════

alter table battle_players add column if not exists swap_req boolean not null default false;

-- ── Vlastní přání: zapnout / zrušit ──────────────────────────────────
create or replace function public.battle_swap_request(p_battle uuid, p_want boolean)
returns boolean language plpgsql security definer set search_path = public as $$
declare b battles; n int;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into b from battles where id = p_battle;
  if b.id is null then raise exception 'battle not found'; end if;
  if not b.team_mode or b.status <> 'lobby' then return false; end if;
  update battle_players set swap_req = coalesce(p_want, false)
   where battle_id = p_battle and user_id = auth.uid() and team is not null;
  get diagnostics n = row_count;
  return n = 1;
end; $$;

-- ── Přijetí cizího přání: hráč z druhého týmu se s ním vymění ─────────
create or replace function public.battle_swap_accept(p_battle uuid, p_with uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare b battles; me battle_players; he battle_players;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_with is null or p_with = auth.uid() then return false; end if;
  select * into b from battles where id = p_battle for share;       -- start souboje počká
  if b.id is null then raise exception 'battle not found'; end if;
  if not b.team_mode or b.status <> 'lobby' then return false; end if;
  -- oba řádky zamknout v pevném pořadí (dva současné přijetí se nezablokují navzájem)
  perform 1 from battle_players
   where battle_id = p_battle and user_id in (auth.uid(), p_with)
   order by user_id for update;
  select * into me from battle_players where battle_id = p_battle and user_id = auth.uid();
  select * into he from battle_players where battle_id = p_battle and user_id = p_with;
  if me.user_id is null or he.user_id is null then return false; end if;
  if he.swap_req is not true or me.team is null or he.team is null or me.team = he.team then
    return false;                                                    -- přání zmizelo / už se vyřídilo
  end if;
  update battle_players
     set team = case when user_id = me.user_id then he.team else me.team end,
         swap_req = false
   where battle_id = p_battle and user_id in (me.user_id, he.user_id);
  return true;
end; $$;

-- ── Přání platí jen do změny stavu souboje (start, konec, odveta) ─────
create or replace function public._battle_clear_swap()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update battle_players set swap_req = false where battle_id = new.id and swap_req;
  return new;
end; $$;
drop trigger if exists battle_clear_swap on battles;
create trigger battle_clear_swap after update of status on battles
  for each row when (old.status is distinct from new.status)
  execute function public._battle_clear_swap();

-- ── Snapshot stavu (Fáze 14 + swap_req u hráčů) ───────────────────────
create or replace function public.battle_state(p_battle uuid)
returns json language plpgsql security definer set search_path = public as $$
declare b battles; allowed boolean;
begin
  select * into b from battles where id = p_battle;
  if b.id is null then return null; end if;
  allowed := b.host_id = auth.uid()
          or (select my_role()) in ('teacher', 'superadmin')
          or exists (select 1 from battle_players where battle_id = p_battle and user_id = auth.uid());
  if not allowed then raise exception 'forbidden'; end if;
  update battle_players set last_seen = now()
   where battle_id = p_battle and user_id = auth.uid();
  return json_build_object(
    'battle',  row_to_json(b),
    'players', coalesce((
       select json_agg(row_to_json(p))
       from (select user_id, display_name, score, correct_count, last_qi, last_seen, team, swap_req
             from battle_players where battle_id = p_battle
             order by score desc, display_name) p), '[]'::json),
    'teams', case when b.team_mode then (
       select json_build_object(
         '0', coalesce(sum(score) filter (where team = 0), 0),
         '1', coalesce(sum(score) filter (where team = 1), 0))
       from battle_players where battle_id = p_battle) else null end,
    'me', auth.uid()
  );
end; $$;

-- ── Práva (vzor Fáze 9: anon nikam) ───────────────────────────────────
revoke execute on function public.battle_swap_request(uuid, boolean) from public, anon;
revoke execute on function public.battle_swap_accept(uuid, uuid)     from public, anon;
revoke execute on function public._battle_clear_swap()                from public, anon, authenticated;
grant  execute on function public.battle_swap_request(uuid, boolean) to authenticated;
grant  execute on function public.battle_swap_accept(uuid, uuid)     to authenticated;
-- battle_state má grant z Fáze 7/9 (CREATE OR REPLACE práva zachová)
