-- ════════════════════════════════════════════════════════════════
-- Přijímačkový hub — FÁZE 34: připravenost VŠECH žáků (bez výběru třídy)
-- Spusť v Supabase: SQL Editor → New query → Run
-- (Spouštět AŽ PO phase21 a phase22; bere z nich tabulku a `_pz_num`.)
--
-- Proč: záložka PŘIJÍMAČKY v konzoli uměla ukázat jen žáky vybrané třídy
-- (`pz_class_readiness`), takže žák, který v žádné třídě není, nebyl vidět
-- nikde. Vojtův pokyn 21. 12. 2026: bez vybrané třídy ukázat všechny žáky,
-- kteří přijímačky vyplňují.
--
-- Co přidává: `pz_all_readiness()` — jen pro učitele a superadmina. Vrací
-- totéž co přehled třídy (jméno, odhad 0–100, počet testů, čas) a navíc počet
-- vyřešených úloh a jestli žák prošel diagnostikou, aby konzole odlišila toho,
-- kdo opravdu počítá, od toho, kdo se jen přihlásil.
--
--   • Účty učitelů a superadminů (tabulka `roles`) v seznamu nejsou.
--   • Jméno: ze savu hry, jinak ze školního účtu (žák, který žádnou hru
--     neotevřel, by byl jen „Žák"). E-mail se nevrací nikdy.
--   • JSON píše žák → žádný slepý cast (regex + ořez, lekce z fáze 19).
-- ════════════════════════════════════════════════════════════════

create or replace function public.pz_all_readiness()
returns table (
  user_id      uuid,
  display_name text,
  readiness    int,
  attempts     int,
  tasks        bigint,
  diag         boolean,
  updated_at   timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    ps.user_id,
    left(coalesce(
      (select nullif(trim(s.full_name), '') from public.saves s
        where s.user_id = ps.user_id and nullif(trim(s.full_name), '') is not null
        limit 1),
      nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
      nullif(trim(u.raw_user_meta_data->>'name'), ''),
      'Žák'), 120) as display_name,
    (least(greatest(
       case when (ps.data->>'readiness') ~ '^[0-9]{1,3}$' then (ps.data->>'readiness')::int else 0 end,
       0), 100)) as readiness,
    (case when jsonb_typeof(ps.data->'attempts') = 'array'
          then jsonb_array_length(ps.data->'attempts') else 0 end) as attempts,
    -- vyřešené úlohy = procvičování + testy, součet přes okruhy
    (select coalesce(sum(public._pz_num(e.value->>'total')), 0)::bigint
       from (values ('practice'), ('test')) k(klic)
       cross join lateral jsonb_each(
         case when jsonb_typeof(ps.data->k.klic) = 'object'
              then ps.data->k.klic else '{}'::jsonb end) e
      where jsonb_typeof(e.value) = 'object') as tasks,
    coalesce(jsonb_typeof(ps.data->'diag') = 'object', false) as diag,
    ps.updated_at
  from public.prijimacky_stats ps
  left join auth.users u on u.id = ps.user_id
  where coalesce((select public.my_role()), '') in ('teacher', 'superadmin')
    and not exists (
      select 1 from public.roles r
      where u.email is not null and lower(r.email) = lower(u.email))
  order by readiness desc, tasks desc, display_name asc;
$$;

revoke all on function public.pz_all_readiness() from public, anon;
grant execute on function public.pz_all_readiness() to authenticated;

-- ════════════════════════════════════════════════════════════════
-- Hotovo. Bez téhle fáze konzole funguje dál: seznam všech žáků složí
-- z jednotlivých tříd a napíše, že v něm chybí žáci bez třídy.
-- ════════════════════════════════════════════════════════════════
