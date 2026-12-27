# Co zbývá a co je hotové (stav z června 2026, doplňováno)

Plné znění odrážek, které byly do 15. 12. 2026 přímo v `CLAUDE.md` (tam zůstal jen titulek, začátek textu a odkaz `(S-NNN)`). Text je **doslovný**, jen přibyla kotva. Hledání: `grep -n "klíčové slovo" docs/pamet/*.md`. Nový zápis piš sem a do `CLAUDE.md` dej jen titulek a odkaz.

<a id="S-001"></a>
- **Sdílené sprite jádro `projects/rpg-sprite-core.js`** — ✅ **HOTOVO pro všech sedm ročníků (3.–9.)**. Sedm světů dohromady ~146 KB proti původním ~296 KB, plus ~37 KB sdíleného jádra. Každý hrdina má vlastní siluetu těla (les / piráti / draci / skafandr / polní výstroj / plášť s kápí / kyber), mřížky 20 × 29, rim light z neonu oblasti a kontaktní stín. Portréty na kartách hubu kreslí TYTÉŽ mřížky (`rpg-hero-portraits.js`), hlídá `tests/rpg-portrait-sync.test.cjs`. **Tři odchylky 1. stupně proti druhému, na které postup narazil:** hrdina se kotvil podle pevné výšky mřížky, ne pokreslených řádků (⇒ `hero.anchorRows` jen pro krok A; čtyřka má 23 a pětka 22 pokreslených z 24, takže by klesly o 5 resp. 10 px); parťák trojky má 13 pokreslených řádků místo 14 (⇒ `ally.dy: 38`, ostatní 34); houpání parťáka má amplitudu 5 místo 6 a křídlo na řádku 10 místo 13 (⇒ `ally.bob`). Opraveno i osm řádků bosse v oblasti 5 čtvrťáků, které měly 17 znaků místo 18.

<a id="S-002"></a>
- **Fáze 04 (aréna ve vrstvách) — ZRUŠENA.** Designer ji po měření sám odvolal a měl pravdu: model stál na tom, že se statické vrstvy jednou upečou do dvou bitmap, jenže **šest ze sedmi světů má `backdrop.fullAnim`**, tedy nemá co upéct — zbyl by refaktoring bez efektu. Rozdělit jejich pozadí nejde bez změny vzhledu (u šestky planeta překrývá hvězdy, dělení mění pořadí kreslení).

<a id="S-003"></a>
- **🔴 Cílové zařízení jsou TABLETY, ne Chromebooky.** Vojtova škola Chromebooky nemá. Dvě obavy tím odpadají, obojí změřeno: **poměr pixelů displeje nic nestojí** (plátno se kreslí v CSS pixelech a prohlížeč ho zvětší s `image-rendering: pixelated`) a **šířka okna taky ne** (plátno má pevný rozměr — 638 px u 2. stupně, 572 u 1., shodně při okně 800 až 1180 px). Zbývá jediná neznámá: rychlost konkrétního tabletu. **Na tabletu se ale neotevře konzole**, takže `tools/probe-plocha.js` má `RPGProbe.run(5)`, který výsledek vysype do panelu přes obrazovku; spouští se záložkou s `javascript:` — postup je v `tools/MERENI-TABLET.md`.

<a id="S-004"></a>
- **⚠️ Cenu kreslení nese POČET VOLÁNÍ, ne plocha.** Změřeno dvěma pokusy: při stejném počtu volání (1 580) je čtyřnásobná plocha zadarmo (cena 0,99 ×), kdežto při stejné ploše stojí čtyřnásobek volání přesně 4,00 ×. Pravidlo „≤ 1,5 × plochy plátna" z návrhu tedy hlídalo veličinu, která s cenou souvisí jen volně — a moje vlastní tvrzení, že 1. stupeň je „prakticky na stropě", z něj vycházelo a bylo špatně. Naměřené pořadí podle výplní: **g6 1 689 · g3 1 590 · g7 1 059 · g5 1 054 · g8 966 · g4 917 · g9 694.** Nejdražší je šestka, dělicí čára mezi stupni neexistuje (rozptyl 1,6 ×). **Pořadí ber podle výplní, ne podle ms** — výplně jsou mezi běhy stabilní na jednotku, čas v sandboxu kolísal skoro dvojnásobně.

<a id="S-005"></a>
- **⚠️ `backdrop.horizon` deklaroval 0.46 u všech světů, ale kreslený horizont je jinde** (g3 0,70 · g4 0,58 · g5 0,74 · g7 0,85 · g8 0,85 · g6 nemá · g9 0,46 ✓). Zavlekl to generátor kroku A kopií z devítky. Je to mrtvá data — `env.horizon` čte jedině devítka — ale fáze 04 by podle nich vrstvila. Opraveno na naměřené hodnoty.

<a id="S-006"></a>
- ~~Port trénink+mastery+odznaky na 6./7./8.~~ ✅ — **VŠE HOTOVO.** Všechny 4 hry mají `s-train`+mastery, `ACH`+streak, rozšiřující banku (`rpg-tasks-6/7/8/9.js`, 21 misí každá) i teorii (`rpg-learn-6/7/8/9.js`). Audity + train/ach/learn testy zelené.

<a id="S-007"></a>
- ~~Mastery badge v detailu žáka~~ ✅ — `buildMasteryHtml` v konzoli hotovo (PR #65).

<a id="S-008"></a>
- ~~Sdílená peněženka + globální profil~~ ✅ — viz sekce výše (PR #69).

<a id="S-009"></a>
- ~~Věž legend pro 6./7./8.~~ ✅ — **HOTOVO ve všech 4 ročnících** (port z 9., `tools/port-tower.cjs`, `RPGSpritesN.drawHeroOn`, tematická barva oken). Test `rpg-tower-game.test.cjs` běží 108× (27×4).

<a id="S-010"></a>
- ~~Živý souboj (Quizizz/Kahoot-style)~~ ✅ — **HOTOVO** (`rpg-battle-ui.js` = `RPGBattle`, banky `rpg-battle-6/7/8/9.js`, SQL `rpg-cloud-setup-phase7.sql`: `battles`/`battle_players`/`battle_invites`). Tlačítko „⚔️ ŽIVÝ SOUBOJ" na mapě ve všech hrách (`openBattle()`).

<a id="S-011"></a>
- ~~`errsSnap` → SQL migrace~~ ✅ — **HOTOVO (fáze 6b):** tabulka `snap_events` (`rpg-cloud-setup-phase6b.sql`), `RPGCloud.pushErrsSnap/listErrsSnaps`, hry pushují při `snapErrs()` + jednorázová migrace přes `S.snapsMigrated`, konzole preferuje SQL snímky (`SNAP_DATA`) s fallbackem na save JSON. Test: `tests/rpg-snap.test.cjs` (13).

<a id="S-012"></a>
- **Wallet cross-device sync** — kredity slučovány `max()` (kid-friendly, nikdy neztratí vlastněnou kosmetiku); okrajový případ „obě zařízení offline vydělají" ztratí pár kreditů — přijatelné pro čistě kosmetickou měnu.

<a id="S-013"></a>
- ~~Přijímačky PDF~~ ✅ — všech 45 PDF existuje, žádný chybějící odkaz.

<a id="S-014"></a>
- ~~Únikovky hinty~~ ✅ — všech 20 L3 hintů sedí přesně na kódy zámků (procenta i tělesa).

<a id="S-015"></a>
- **1. stupeň (3./4./5. ročník)** — nové hry `rpg-mat-3/4/5.html` (Kouzelný les 🌳 / Pirátská plavba 🏴‍☠️ / Dračí říše 🐉), každá s `rpg-sprites/tasks/learn/battle-N.js`. HUB má přepínač 1./2. stupeň (`RPG_HUB_STUPEN`). BEZ Věže legend. Časový limit úloh delší než u 2. stupně: `TIME_PER_TASK` = 90/80/70 s (3/4/5; do 9. 11. 2026 60/55/50) vs 40 s u 6.–9. (menší děti). Deep harness pokrývá [3,4,5,6,7,8,9] = 113 testů. **Mergnuto do `main` (PR #139).** Videa Matýskovy matematiky napojená na úroveň dílu/sekce (viz TODO níže). CodeQL **0 alertů** (DOM MC tlačítka + `|0` čísla ze save), adversariální harness `rpg-1stupen-hostile.cjs` **24/24** (XSS jméno/save, prototype pollution, preview param, console fuzz, mcDistractors, spam — vše odoláno).

<a id="S-016"></a>
- **✅ Termín přijímaček 2027 = 12. 4., OVĚŘENO Z PRIMÁRNÍHO ZDROJE (18. 9. 2026).** Tabulka na `prijimacky.cermat.cz/menu/jednotna-prijimaci-zkouska.html`: **čtyřleté obory a nástavby 12. a 13. 4. 2027**, náhradní 29. a 30. 4.; **šestiletá a osmiletá gymnázia 14. a 15. 4.** (jiný typ školy, sem nepatří). Dřív tu bylo 9. 4. a předtím 13. 4. — **obojí špatně a pokaždé jinak**. **Poučení, kvůli kterému to tu stojí:** 9. 4. vzniklo EXTRAPOLACÍ vzorce z minulých let (2024 pá 12. + po 15., 2025 pá 11. + po 14., 2026 pá 10. + po 13. ⇒ „2027 tedy pátek 9. 4."). Vzorec ale žádné pravidlo není — pro 2027 se blok posunul z pátek–středa na pondělí–čtvrtek. **Termín nikdy nedopočítávej, vždy otevři tabulku.** MŠMT ho vyhlašuje do 15. srpna předchozího roku, takže od té doby je jistý. Tři místa: `projects/cermat-date.json`, `rpg-mat-9.html` (`CERMAT_DATE`), `prijimacky-matematika/index.html` (`fallbackDate`) — hlídá `cermat-source.test.cjs`, že se shodují.

<a id="S-017"></a>
- **🔴 Scraper CERMATu padal pět týdnů na HTML ENTITÁCH, ne na 404.** Log hlásil u `prijimacky.cermat.cz` **HTTP 200 a „No date found in page"**, takže vina nebyla v adresách (jak tenhle soubor tvrdil), ale v parseru: web posílá češtinu entitami, „1. ŘÁDNÝ TERMÍN" je ve zdroji `1. &#344;&Aacute;DN&Yacute; TERM&Iacute;N`, a `parseDate` entity nedekódovala — kontextový vzor tedy nemohl sednout. Opraveno: dekodér entit + kontext připouští i „1. ŘÁDNÝ TERMÍN" (ne náhradní) + datum se bere jen z řádku čtyřletých oborů. Značky se odstraňují **ručním skenerem**, ne `replace(/<[^>]+>/g)` (ten vzor hlásí CodeQL). Adresy na `cermat.gov.cz/terminy-zkousek/` a `/jednotna-prijimaci-zkouska/` jsou skutečně 404 a šly pryč; kanonická je `prijimacky.cermat.cz/menu/jednotna-prijimaci-zkouska.html`. Hlídá `cermat-parse.test.cjs` (14) nad **fixturou z doslovného výřezu živé stránky** (`tests/fixtures/cermat-jpz-2027.html`) — vymyšlené HTML tu vadu nikdy chytit nemohlo, protože entity neobsahovalo. Ověřeno sabotáží obousměrně.

<a id="S-018"></a>
- **⚠️ Pozor na měření ze sandboxu: node `https.get` NEJDE přes proxy, curl ano.** Při ladění scraperu jsem lokálně dostal 403 na všech adresách a málem z toho udělal závěr — jenže `curl` respektuje `$HTTPS_PROXY`, kdežto `https.get` leze napřímo a odchytí ho egress vrstva. **Skutečnou příčinu ukázal až log z CI**, kde žádná proxy není. Když se sandbox a CI rozcházejí, ber jako pravdu CI. (Domény CERMATu a MŠMT jsou od 18. 9. 2026 ze sandboxu průchozí — Vojta je povolil —, ale `WebFetch` má vlastní blokaci, takže se na ně musí přes `curl`.)

<a id="S-019"></a>
- **✅ Diagramy i videa v teorii 1. stupně HOTOVO — tenhle zápis dvakrát tvrdil opak, tak si to přeměř, než z něj budeš vycházet.** Stálo tu „0 diagramů v 63 misích" a „`video: null` u všech 63 misí". Změřeno 18. 9. 2026: diagramy jsou v **35 misích z 63** (g3 10 · g4 13 · g5 12, celkem 36 volání `DIA.*`, jedna mise má dvě) a videí je **60 unikátních** (20 na ročník, po jedné misi `video: null`), s názvy odkazujícími na stranu učebnice („4. roč., 1. díl, s. 18") — tedy přesně to mapování, které tu bylo vedené jako chybějící. Diagramy kreslí sdílený modul `projects/rpg-learn-svg.js` (`window.RPGDia`, ~10 generátorů), ne kopie v každé hře. 2. stupeň má pro srovnání **37 vložených SVG** (g6 14 · g7 9 · g8 8 · g9 6) a 82 videí. **Pozor na renderer, ten rozdíl platí dál:** 2. stupeň vykresluje kroky příkladů SUROVĚ (`html += step`), 1. stupeň je prohání `esc2()`. A renderer 1. stupně zvládne `url` i `id` (`L.video.url || 'watch?v='+L.video.id`), kdežto 2. stupeň umí JEN `id` — `url` by tam dalo `watch?v=undefined`. **Poučení:** hotovou práci sem někdo zapsat zapomněl a dva „🔴 chybí" zápisy pak posílaly další sezení hledat strašáka. U každého tvrzení typu „X vůbec není" si nejdřív pusť `grep -c`.

<a id="S-020"></a>
- **Krátký test nanečisto (polovina testu na jednu vyučovací hodinu) — Vojta 26. 12. 2026 zastavil hned na začátku: „Stop, to ne.“** Nenavrhovat znovu sám od sebe. Naměřený důvod návrhu zůstává v KONTROLY #139 (9 spuštěných testů, 0 odevzdaných do 17. 11. 2026). Při čtení kódu jsem si všiml, že rozepsaná diagnostika (20 úloh) žije jen v paměti stránky, takže obnovení ji zahodí; test nanečisto se ukládá.
