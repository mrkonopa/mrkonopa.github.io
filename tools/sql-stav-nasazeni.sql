-- ══════════════════════════════════════════════════════════════════════
--  Které SQL fáze jsou v produkci SKUTEČNĚ nasazené?
--
--  Jen čte systémový katalog (pg_proc) — na data žáků nesahá. Spouští se
--  v Supabase SQL editoru, nebo přes konektor Supabase z Claude Code.
--
--  PROČ VZNIKL: CLAUDE.md vedl fáze 17–26 a security.sql měsíce jako
--  „čeká na spuštění", protože do živé databáze nebylo vidět. Ověřeno
--  23. 9. 2026 tímhle dotazem: VŠECHNO BYLO NASAZENÉ. Zastaralý zápis
--  „nesplněno" je stejná past jako zastaralé „hotovo" — posílá další
--  sezení honit něco, co už neexistuje.
--
--  U funkcí, které existovaly UŽ PŘEDTÍM (`leaderboard`, `my_role`), se
--  hledá OTISK opravené verze v těle — holá existence by prošla i se
--  starou děravou definicí. Ostatní funkce přinesla až daná fáze, takže
--  u nich existence stačí. Fáze 25 je o PRÁVU, ne o těle, proto
--  `has_function_privilege`.
-- ══════════════════════════════════════════════════════════════════════
with f as (
  select p.proname, pg_get_functiondef(p.oid) as def
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
)
select 'fáze 17 · věž zavřená o prázdninách (_tower_open)' as co,
       exists(select 1 from f where proname = '_tower_open') as nasazeno
union all select 'fáze 19 · bezpečný cast xp v žebříčku (regex)',
       exists(select 1 from f where proname = 'leaderboard' and def like '%[0-9]{1,15}%')
union all select 'fáze 20 · _jsonb_true',
       exists(select 1 from f where proname = '_jsonb_true')
union all select 'fáze 23 · my_role() nevrací NULL (coalesce student)',
       exists(select 1 from f where proname = 'my_role'
                              and def ilike '%coalesce%' and def like '%''student''%')
union all select 'fáze 25 · authenticated smí volat my_role()',
       coalesce((select has_function_privilege('authenticated', p.oid, 'execute')
                 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'my_role' limit 1), false)
union all select 'fáze 26 · staff_emails()',
       exists(select 1 from f where proname = 'staff_emails')
union all select 'security.sql · _save_num v triggeru stropů',
       exists(select 1 from f where proname = '_save_num')
union all select 'fáze 27 · anonymní počítadlo přijímaček (pz_event smí volat anon, tabulka je zavřená)',
       exists(select 1 from f where proname = 'pz_event')
       and coalesce((select has_function_privilege('anon', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = 'pz_event' limit 1), false)
       and to_regclass('public.pz_usage') is not null
       and not has_table_privilege('anon', 'public.pz_usage', 'select')
       and not has_table_privilege('anon', 'public.pz_usage', 'insert')
union all select 'fáze 27 (17. 11. 2026) · pz_event zná test_vzdan a test_obnoven (nevyšlo = spustit fázi 27 znovu)',
       exists(select 1 from f where proname = 'pz_event' and def like '%test_vzdan%' and def like '%test_obnoven%')
union all select 'fáze 28 · vzhled spolužáků (look_of smí volat jen přihlášený, pomocné jsou zavřené)',
       exists(select 1 from f where proname = 'look_of' and def like '%_look_z_penezenky%')
       and exists(select 1 from f where proname = '_look_z_penezenky' and def like '%jsonb_array_length%')
       and coalesce((select has_function_privilege('authenticated', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = 'look_of' limit 1), false)
       and not coalesce((select has_function_privilege('anon', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = 'look_of' limit 1), true)
union all select 'fáze 29 · ročníky živého souboje určuje autor (sloupec battles.grades, create_battle_g jen pro přihlášené)',
       exists(select 1 from information_schema.columns where table_schema = 'public' and table_name = 'battles' and column_name = 'grades')
       and exists(select 1 from f where proname = 'create_battle_g' and def like '%invalid grades%')
       and coalesce((select has_function_privilege('authenticated', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = 'create_battle_g' limit 1), false)
       and not coalesce((select has_function_privilege('anon', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = 'create_battle_g' limit 1), true)
union all select 'fáze 30 · odměny za živý souboj počítá server (claim_battle_rewards, battle_profile; odveta archivuje kola)',
       exists(select 1 from information_schema.columns where table_schema = 'public' and table_name = 'battle_results' and column_name = 'claimed_at')
       and exists(select 1 from f where proname = 'claim_battle_rewards' and def like '%for update%' and def like '%180%')
       and exists(select 1 from f where proname = 'rematch_battle' and def like '%gen_random_uuid%')
       and coalesce((select has_function_privilege('authenticated', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = 'claim_battle_rewards' limit 1), false)
       and not coalesce((select has_function_privilege('anon', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = 'claim_battle_rewards' limit 1), true)
union all select 'fáze 31 · žebříček Věže ukazuje vzhled spolužáků (tower_board.look, bez user_id)',
       exists(select 1 from f where proname = 'tower_board' and def like '%_look_z_penezenky%')
       and exists(select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                  where n.nspname = 'public' and p.proname = 'tower_board' and 'look' = any (p.proargnames))
       and not exists(select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                  where n.nspname = 'public' and p.proname = 'tower_board' and 'user_id' = any (p.proargnames))
       and coalesce((select has_function_privilege('authenticated', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = 'tower_board' limit 1), false)
       and not coalesce((select has_function_privilege('anon', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = 'tower_board' limit 1), true)
union all select 'fáze 32 · výměna týmů v čekárně (battle_swap_request, battle_swap_accept, battle_players.swap_req)',
       exists(select 1 from information_schema.columns where table_schema = 'public' and table_name = 'battle_players' and column_name = 'swap_req')
       and exists(select 1 from f where proname = 'battle_swap_accept' and def like '%for update%' and def like '%swap_req%')
       and exists(select 1 from f where proname = 'battle_state' and def like '%swap_req%')
       and exists(select 1 from pg_trigger where tgname = 'battle_clear_swap' and not tgisinternal)
       and coalesce((select has_function_privilege('authenticated', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = 'battle_swap_accept' limit 1), false)
       and not coalesce((select has_function_privilege('anon', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = 'battle_swap_accept' limit 1), true)
union all select 'fáze 33 · spolužáci uvidí i skin hrdiny (_look_z_penezenky zná kategorii skin, pomocná funkce zůstává zavřená)',
       exists(select 1 from f where proname = '_look_z_penezenky' and def like '%''skin''%')
       and not coalesce((select has_function_privilege('authenticated', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = '_look_z_penezenky' limit 1), true)
       and not coalesce((select has_function_privilege('anon', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = '_look_z_penezenky' limit 1), true)
union all select 'fáze 34 · připravenost na přijímačky pro všechny žáky (pz_all_readiness: bez učitelských účtů, jen pro přihlášené)',
       exists(select 1 from f where proname = 'pz_all_readiness' and def like '%my_role()%' and def like '%public.roles%')
       and coalesce((select has_function_privilege('authenticated', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = 'pz_all_readiness' limit 1), false)
       and not coalesce((select has_function_privilege('anon', p.oid, 'execute')
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public' and p.proname = 'pz_all_readiness' limit 1), true);
