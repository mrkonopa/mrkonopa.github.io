# Plán: teorie (výklad, videa, animace) mimo hru

Zadání Vojty (5. 12. 2026): teorie je zamčená ve hře (mapa → oblast → mise → 📖). Má být dostupná
(1) z tréninku, (2) z „vyšší“ obrazovky bez hry, (3) z přijímaček (bez zahlcení), (4) z učitelské
konzole jako stránka k promítání při hodině (text, animace, videa). „Jdi pomalu a jistě.“

## Změřeno před začátkem (5. 12. 2026)
- Teorie má 147 misí (7 her × 21), každá hra má vlastní `renderLearn` a vstup `startLearn(mid)` — do teorie se dnes jde **jen** tlačítkem 📖 u mise v oblasti.
- Trénink (`#train-play`) žádný odkaz na teorii nemá. Teorie → trénink existuje („TRÉNOVAT“, „BOJOVAT NYNÍ“), opačně ne.
- Hub (`rpg-matematika.html`) o teorii neví nic.
- Přijímačky už do teorie odkazují (`prijimacky-topics.js` → `vykladUrl`: `?preview=1&learn=<mise>`; místa: rozbor testu, procvičování, diagnostika při úrovni 0). **Slepá ulička (změřeno):** „← ZPĚT“ z takto otevřené teorie vede na prázdnou obrazovku oblasti (žádná oblast není vybraná).
- Učitelská konzole má záložku NÁHLED HER, teorii nemá.

## Rozhodnutí (moje, lze změnit)
- **Žádná přestavba rendererů.** Teorii vykresluje dál renderer samotné hry; nový „režim jen-teorie“ (`?teorie=<mise>`) ho otevře bez herního postupu (izolované úložiště, bez přihlášení) a doladí kolem něj ovládání.
- Odkaz na YouTube zůstává odkazem (vkládání videí = cizí doména, řešit zvlášť, až Vojta řekne).
- Přijímačky: nejvýš jeden odkaz na místo, stávající místa se jen přepnou na nový režim.

## Etapy (každá = vlastní commit, testy, sabotáže; odškrtávat)
- [x] **E1 Režim jen-teorie** (hotovo 5. 12. 2026, `projects/rpg-teorie.js`, test `rpg-teorie-rezim`, `tests/KONTROLY.md` #157) `?teorie=<mise>` (starý `?learn=` + `preview=1` zůstává funkční): bez bannerů, „← ZPĚT“ vrací tam, odkud žák přišel (jinak do hubu), „◀ předchozí / další ▶“ po misích ročníku, bez tlačítek boje a tréninku (jen „Do hry“), neplatná mise nespadne. Všech 7 her.
- [x] **E2 Projektorový režim** `&projektor=1`: větší písmo, bez okrajů, klávesy ← → F, celá obrazovka. (hotovo 6. 12. 2026, `rpg-teorie-projektor`, `tests/KONTROLY.md` #162)
- [x] **E3 Trénink → teorie**: tlačítko „📖 Teorie“ v procvičování i ve výběru témat, návrat zpět do tréninku (ne na mapu). Všech 7 her. (hotovo 5. 12. 2026, `rpg-teorie-trenink`, `tests/KONTROLY.md` #158; ZPĚT vrací na rozpracované procvičování)
- [x] **E4 Rejstřík teorie** (generovaný z `AREAS` + `rpg-learn-N.js`, test hlídá aktuálnost) a stránka `projects/teorie.html`: ročník → oblast → mise, odznaky 🎬 video / 🧪 animace; odkaz z hubu a z rozcestníku projektů. (hotovo 5. 12. 2026, `rpg-teorie-rejstrik` + `teorie-stranka`, `tests/KONTROLY.md` #159)
- [x] **E5 Učitelská konzole**: záložka „📖 TEORIE“ (stejný rejstřík) s promítáním přes E2. (hotovo 6. 12. 2026, `rpg-ucitel-teorie`, `tests/KONTROLY.md` #163)
- [x] **E6 Přijímačky**: stávající odkazy na nový režim (`?teorie=`), v novém panelu (rozbor testu nesmí po návratu zmizet), „← ZPĚT“ panel zavře; v procvičování jen po chybě (a opraven odkaz, který se nikdy neukázal), statistiky u úrovně 0. Změřeno: rozbor 1 viditelný odkaz na 1 chybnou úlohu. (hotovo 6. 12. 2026, `prijimacky-teorie-odkazy`, `tests/KONTROLY.md` #164)
- [x] **E7 Dokumentace** (`CLAUDE.md`, `tests/KONTROLY.md` #157–#165), kontrola celé brány na CI. (hotovo 6. 12. 2026: Node brána 98/98 za 907 s lokálně, na CI běh 47667858520 všech 7 jobů zelených, CodeQL čistý; obnoveny časy dílů)

## Hledání v celé teorii (zadání Vojty 6. 12. 2026: „topový search bar pro učitele, který mi dovolí v jakékoliv hodině projít veškerou teorii a ukázat dětem stránku, kde najdou vše“)
Rozhodnutí (moje, lze změnit): hledá se ve VŠEM textu teorie (ne jen v názvech), index se stahuje až při hledání, jádro je jedno pro stránku i konzoli, žádný regulární výraz z dotazu, žádné vkládání HTML. Sloučit se smí průběžně (squash, jeden PR).
- [x] **H1 Index a jádro hledání** (generovaný `rpg-teorie-index.js`, `rpg-teorie-hledani.js`, test `teorie-hledani`, `tests/KONTROLY.md` #166)
- [x] **H2 Stránka Teorie s fulltextem** (`?hledej=`, `?rocnik=`, projektor, filtr s počty, „Zkus hledat“; `teorie-stranka`, #167)
- [x] **H3 Lišta v učitelské konzoli** (nad záložkami, `/` a Ctrl+K, výběr otevře téma v záložce Teorie; `rpg-ucitel-hledani`, #168)
- [x] **H4 „Ukázat dětem“** (promítne `teorie.html` s hledáním, stránka v projektoru napíše svou adresu, odkaz pro žáky; stejný test)
- [x] **H5 Dokumentace** (`CLAUDE.md`, `tests/KONTROLY.md` D52 + #166–#168, nápověda a wiki konzole), brána na CI

## Poznámky pro navázání po přerušení
- Nic z toho se nemíchá s PR #364 (animace); vývoj jede na větvi `claude/a11y-audit-ci-local-diff-iuckn0` a po sloučení #364 se větev restartuje nad `main`.
- Před každou etapou projít `tests/KONTROLY.md` (sloupec „teorie“) a po ní pustit `rpg-learn`, `rpg-teorie-chyby`, `rpg-teorie-jednotky`, `rpg-siroke-obrazovky`, `rpg-pismo`.
