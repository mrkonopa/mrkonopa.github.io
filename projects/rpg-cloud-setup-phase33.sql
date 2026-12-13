-- ════════════════════════════════════════════════════════════════
-- RPG Matematika — FÁZE 33: spolužáci uvidí i můj SKIN hrdiny
-- Spusť v Supabase: SQL Editor → New query → Run.
-- (Spouštět AŽ PO phase28; Věž dostane skin, jakmile je nasazená i phase31.
--  Idempotentní, kdykoli znovu.)
--
-- Fáze 28 posílá spolužákům rámeček, barvu jména, titul a mazlíčka.
-- Skin hrdiny (výměna barev z obchodu: skin-gold, skin-red, skin-emerald,
-- skin-ghost, skin-stealth) ne — a pixelový hrdina v žebříčku třídy,
-- v čekárně živého souboje a ve Věži legend ho proto nemá z čeho
-- vykreslit ve správné barvě. Tahle fáze přidá do ověřeného vzhledu
-- pátý klíč `skin`:
--   {"border":"border-gold","badge":"badge-purple","title":"title-lovec",
--    "pet":"pet-sova","skin":"skin-red"}
--
-- Mění se JEDINÁ funkce, `_look_z_penezenky`. `look_of` (fáze 28) i
-- `tower_board` (fáze 31) ji volají za běhu, takže skin dostanou obě,
-- aniž by se přepisovaly; práva a viditelnost (já, spolužáci ze sdílené
-- třídy, učitel/superadmin) zůstávají přesně jak byly.
--
-- Pravidla jsou stejná jako u ostatních čtyř klíčů — žák si peněženku píše
-- sám, takže se nic nevěří: id má tvar ^skin-[a-z0-9-]{1,26}$ a musí být
-- mezi KOUPENÝMI (data.cosmetics.owned, nejvýš 300 položek); žádný slepý
-- cast, podvržený JSON nic nepustí a funkci neshodí. Do výstupu NIKDY
-- nepatří kredity, téma ani efekt vítězství — jen těchto pět klíčů.
--
-- Pozor na pořadí: kdo pustí znovu fázi 28, dostane zpátky její čtyřklíčovou
-- verzi `_look_z_penezenky` a skin zase zmizí — pak stačí pustit tuto fázi.
-- Klient s tím počítá: bez klíče `skin` kreslí hrdinu ve výchozích barvách
-- světa, takže nic nespadne ani před nasazením této fáze.
-- ════════════════════════════════════════════════════════════════

create or replace function public._look_z_penezenky(p_data jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  with w as (
    select
      case when jsonb_typeof(p_data #> '{cosmetics,active}') = 'object'
           then p_data #> '{cosmetics,active}' else '{}'::jsonb end as act,
      case when jsonb_typeof(p_data #> '{cosmetics,owned}') = 'array'
            and jsonb_array_length(p_data #> '{cosmetics,owned}') <= 300
           then p_data #> '{cosmetics,owned}' else '[]'::jsonb end as own
  ),
  k as (
    select kat, public._look_id(w.act -> kat, kat) as id, w.own
    from w cross join unnest(array['border', 'badge', 'title', 'pet', 'skin']) as kat
  )
  select coalesce(
    jsonb_object_agg(kat, id) filter (where id is not null and own ? id),
    '{}'::jsonb)
  from k;
$$;

-- práva (vzor fáze 9 a 28: pomocná funkce jen zevnitř)
revoke all on function public._look_z_penezenky(jsonb) from public, anon, authenticated;
