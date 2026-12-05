/* GENEROVÁNO nástrojem tools/teorie-rejstrik.cjs z AREAS (rpg-mat-N.html) a rpg-learn-N.js — neupravuj ručně.
   Seznam všech témat s teorií po ročnících; používá ho stránka teorie.html a učitelská konzole.
   Příznaky: teorie (téma má výklad), video (YouTube), anim (mp4 v repu), inter (interaktivní kresba). */
(function (root) {
  const R = {
    3: { cislo: 3, stupen: 1, svet: "Kouzelný les", hra: "rpg-mat-3.html", oblasti: [
      { id: 1, nazev: "PALOUK ČÍSEL", mise: [
        {"id":"1-1","nazev":"Čísla do 1000","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"1-2","nazev":"Porovnávání čísel","pod":"ANO / NE","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"1-3","nazev":"Zaokrouhlování","pod":"na desítky a stovky","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 2, nazev: "HOUBOVÁ MÝTINA", mise: [
        {"id":"2-1","nazev":"Sčítání do 1000","pod":"sčítání po řádech","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"2-2","nazev":"Odčítání do 1000","pod":"odčítání s výpůjčkou","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"2-3","nazev":"Slovní úlohy +/−","pod":"příběhové úlohy","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 3, nazev: "LIŠČÍ DOUPĚ", mise: [
        {"id":"3-1","nazev":"Malá násobilka","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"3-2","nazev":"Násobení 10 a 100","pod":"počítání s nulami","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"3-3","nazev":"Slovní úlohy násobení","pod":"příběhové úlohy","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 4, nazev: "VEVERČÍ SKRÝŠ", mise: [
        {"id":"4-1","nazev":"Dělení bez zbytku","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"4-2","nazev":"Dělení se zbytkem","pod":"zbytek po dělení","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"4-3","nazev":"Slovní úlohy dělení","pod":"příběhové úlohy","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 5, nazev: "STARÝ DUB", mise: [
        {"id":"5-1","nazev":"Obvod trojúhelníku","pod":"sečti délky stran","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"5-2","nazev":"Obvod čtverce a obdélníku","pod":"sečti všechny strany","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"5-3","nazev":"Úsečky a obrazce","pod":"délky a rovinné obrazce","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 6, nazev: "SOVÍ VĚŽ", mise: [
        {"id":"6-1","nazev":"Jednotky délky","pod":"m, dm, cm, mm","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"6-2","nazev":"Hmotnost a čas","pod":"kg, g, hodiny, minuty","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"6-3","nazev":"Peníze","pod":"Kč, slovní úlohy","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 7, nazev: "VLČÍ SOUTĚSKA", mise: [
        {"id":"7-1","nazev":"Počítání do 1000","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"7-2","nazev":"Násobení a dělení 10, 100","pod":"počítání s nulami","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"7-3","nazev":"Finální duel","pod":"opakování všech témat","teorie":true,"video":false,"anim":false,"inter":false},
      ] },
    ] },
    4: { cislo: 4, stupen: 1, svet: "Pirátská plavba", hra: "rpg-mat-4.html", oblasti: [
      { id: 1, nazev: "PŘÍSTAV PIRÁTŮ", mise: [
        {"id":"1-1","nazev":"Čísla do 10 000","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"1-2","nazev":"Porovnávání čísel","pod":"ANO / NE","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"1-3","nazev":"Zaokrouhlování","pod":"na desítky, stovky, tisíce","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 2, nazev: "ZÁTOKA VÝPOČTŮ", mise: [
        {"id":"2-1","nazev":"Sčítání do 10 000","pod":"písemné sčítání","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"2-2","nazev":"Odčítání do 10 000","pod":"odčítání s výpůjčkou","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"2-3","nazev":"Slovní úlohy +/−","pod":"příběhové úlohy","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 3, nazev: "BITVA VLAJEK", mise: [
        {"id":"3-1","nazev":"Násobilka 1–10","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"3-2","nazev":"Násobení ×10 a ×100","pod":"přesuny číslic","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"3-3","nazev":"Násobení dvojciferného","pod":"dvojciferné × jednociferné","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 4, nazev: "ZLATÝ POKLAD", mise: [
        {"id":"4-1","nazev":"Dělení bez zbytku","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"4-2","nazev":"Dělení se zbytkem","pod":"zbytek po dělení","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"4-3","nazev":"Slovní úlohy dělení","pod":"příběhové úlohy","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 5, nazev: "MOŘSKÁ MAPA", mise: [
        {"id":"5-1","nazev":"Obvod obdélníku a čtverce","pod":"O = 2×(a+b), O = 4×a","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"5-2","nazev":"Obsah obdélníku a čtverce","pod":"S = a×b, S = a²","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"5-3","nazev":"Souřadnice a síť","pod":"čtvercová síť, body","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 6, nazev: "NÁMOŘNÍ NAVIGACE", mise: [
        {"id":"6-1","nazev":"Délkové jednotky","pod":"km, m, dm, cm, mm","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"6-2","nazev":"Hmotnost a čas","pod":"kg, g, hod, min, s","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"6-3","nazev":"Peníze a míry","pod":"Kč, slovní úlohy","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 7, nazev: "KRAKÉNŮV DUEL", mise: [
        {"id":"7-1","nazev":"Čísla do 1 000 000","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"7-2","nazev":"Operace s velkými čísly","pod":"sčítání, odčítání, násobení","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"7-3","nazev":"Finální duel","pod":"opakování všech témat","teorie":true,"video":false,"anim":false,"inter":false},
      ] },
    ] },
    5: { cislo: 5, stupen: 1, svet: "Dračí říše", hra: "rpg-mat-5.html", oblasti: [
      { id: 1, nazev: "DRAČÍ HNÍZDO", mise: [
        {"id":"1-1","nazev":"Čísla do milionu","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"1-2","nazev":"Porovnávání velkých čísel","pod":"ANO / NE","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"1-3","nazev":"Zaokrouhlování","pod":"na tisíce, desetitisíce, statisíce","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 2, nazev: "OHNIVÁ SLUJ", mise: [
        {"id":"2-1","nazev":"Násobení × jednociferným","pod":"písemné násobení","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"2-2","nazev":"Násobení dvojciferným","pod":"dva řádky a součet","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"2-3","nazev":"Slovní úlohy násobení","pod":"příběhové úlohy","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 3, nazev: "DRAČÍ KOVÁRNA", mise: [
        {"id":"3-1","nazev":"Dělení jednociferným","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"3-2","nazev":"Dělení se zbytkem","pod":"zbytek po dělení","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"3-3","nazev":"Slovní úlohy dělení","pod":"příběhové úlohy","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 4, nazev: "KRYSTALOVÁ JESKYNĚ", mise: [
        {"id":"4-1","nazev":"Zlomek z čísla","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"4-2","nazev":"Sčítání a odčítání zlomků","pod":"stejný jmenovatel","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"4-3","nazev":"Slovní úlohy se zlomky","pod":"část z celku","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 5, nazev: "LÁVOVÁ PROPAST", mise: [
        {"id":"5-1","nazev":"Porovnávání desetinných","pod":"ANO / NE","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"5-2","nazev":"Sčítání a odčítání desetinných","pod":"čárka pod čárku","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"5-3","nazev":"Násobení a dělení 10, 100","pod":"posun desetinné čárky","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 6, nazev: "DRAČÍ ŠTÍT", mise: [
        {"id":"6-1","nazev":"Obvod a obsah","pod":"obdélník a čtverec","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"6-2","nazev":"Převody jednotek","pod":"délka, hmotnost, objem, čas","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"6-3","nazev":"Aritmetický průměr","pod":"součet : počet","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 7, nazev: "SOUBOJ S DRAKEM", mise: [
        {"id":"7-1","nazev":"Velká čísla","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"7-2","nazev":"Operace s čísly","pod":"×, :, desetinná, zlomky","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"7-3","nazev":"Finální duel","pod":"opakování všech témat","teorie":true,"video":false,"anim":false,"inter":false},
      ] },
    ] },
    6: { cislo: 6, stupen: 2, svet: "Vesmírná expedice", hra: "rpg-mat-6.html", oblasti: [
      { id: 1, nazev: "ODLETOVÁ STANICE", mise: [
        {"id":"1-1","nazev":"Přirozená čísla","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"1-2","nazev":"Obvod a obsah","pod":"obdélník a čtverec","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"1-3","nazev":"Logika a slovní úlohy","pod":"přemýšlení","teorie":true,"video":false,"anim":false,"inter":false},
      ] },
      { id: 2, nazev: "PLANETA DESETIN", mise: [
        {"id":"2-1","nazev":"Desetinná čísla","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"2-2","nazev":"Počítání s desetinnými","pod":"+ − × :","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"2-3","nazev":"Zlomky a průměr","pod":"stejný jmenovatel, průměr","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 3, nazev: "POLE DĚLITELNOSTI", mise: [
        {"id":"3-1","nazev":"Znaky dělitelnosti","pod":"2, 3, 4, 5, 9, 10","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"3-2","nazev":"Prvočísla a dělitelé","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"3-3","nazev":"NSD a NSN","pod":"společný dělitel a násobek","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 4, nazev: "MLHOVINA ÚHLŮ", mise: [
        {"id":"4-1","nazev":"Druhy a velikosti úhlů","pod":"ostrý · pravý · tupý","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"4-2","nazev":"Vedlejší a vrcholové úhly","pod":"dvojice úhlů","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"4-3","nazev":"Úhly ve stupních a minutách","pod":"sčítání, odčítání, převody","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 5, nazev: "ZRCADLOVÝ MĚSÍC", mise: [
        {"id":"5-1","nazev":"Osová souměrnost","pod":"počet os souměrnosti","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"5-2","nazev":"Zobrazení v osové souměrnosti","pod":"souřadnice obrazu","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"5-3","nazev":"Shodnost útvarů","pod":"stejné rozměry","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 6, nazev: "KRYCHLOVÁ STANICE", mise: [
        {"id":"6-1","nazev":"Objem krychle a kvádru","pod":"V = a·b·c","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"6-2","nazev":"Povrch krychle a kvádru","pod":"S = součet stěn","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"6-3","nazev":"Jednotky objemu a sítě","pod":"převody a tělesa","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 7, nazev: "TROJÚHELNÍKOVÁ GALAXIE", mise: [
        {"id":"7-1","nazev":"Úhly v trojúhelníku","pod":"součet 180°","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"7-2","nazev":"Vlastnosti trojúhelníku","pod":"strany, výšky, kružnice","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"7-3","nazev":"Finální duel s Vládcem galaxie","pod":"mix všech témat","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
    ] },
    7: { cislo: 7, stupen: 2, svet: "Ztracený chrám", hra: "rpg-mat-7.html", oblasti: [
      { id: 1, nazev: "VSTUPNÍ BRÁNA", mise: [
        {"id":"1-1","nazev":"Počítání zpaměti","pod":"rychlovka · výběr ze 4","teorie":true,"video":false,"anim":false,"inter":false},
        {"id":"1-2","nazev":"Desetinná čísla","pod":"+ − × : s čárkou","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"1-3","nazev":"Obvod a obsah","pod":"obdélník, čtverec, trojúhelník","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 2, nazev: "SÍŇ ZLOMKŮ", mise: [
        {"id":"2-1","nazev":"Krácení a rozšiřování","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"2-2","nazev":"Sčítání a odčítání zlomků","pod":"různé jmenovatele","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"2-3","nazev":"Násobení a dělení zlomků","pod":"× : a zlomkem z čísla","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 3, nazev: "PODZEMNÍ MRAZÍRNA", mise: [
        {"id":"3-1","nazev":"Sčítání a odčítání celých čísel","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"3-2","nazev":"Násobení a dělení celých čísel","pod":"pravidla znamének","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"3-3","nazev":"Racionální čísla","pod":"záporné zlomky a desetinná","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 4, nazev: "VÁŽNICE POMĚRŮ", mise: [
        {"id":"4-1","nazev":"Poměr","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"4-2","nazev":"Trojčlenka","pod":"přímá a nepřímá úměrnost","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"4-3","nazev":"Měřítko mapy a plánu","pod":"skutečnost ↔ mapa","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 5, nazev: "ZLATÁ POKLADNICE", mise: [
        {"id":"5-1","nazev":"Procentová část","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"5-2","nazev":"Počet procent a základ","pod":"kolik % · ze kterého celku","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"5-3","nazev":"Slovní úlohy s procenty","pod":"sleva, zdražení, daň","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 6, nazev: "ZRCADLOVÁ SVATYNĚ", mise: [
        {"id":"6-1","nazev":"Osová souměrnost","pod":"obraz podle osy","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"6-2","nazev":"Středová souměrnost","pod":"obraz podle středu","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"6-3","nazev":"Shodnost trojúhelníků","pod":"věty sss · sus · usu","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 7, nazev: "VELKÁ PYRAMIDA", mise: [
        {"id":"7-1","nazev":"Obsah čtyřúhelníků","pod":"rovnoběžník a lichoběžník","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"7-2","nazev":"Hranoly — povrch a objem","pod":"kvádr a krychle","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"7-3","nazev":"Finální duel se Strážcem pyramidy","pod":"mix všech témat","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
    ] },
    8: { cislo: 8, stupen: 2, svet: "Matematická akademie", hra: "rpg-mat-8.html", oblasti: [
      { id: 1, nazev: "ÚDOLÍ OPAKOVÁNÍ", mise: [
        {"id":"1-1","nazev":"Celá čísla","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"1-2","nazev":"Zlomky a desetinná čísla","pod":"racionální čísla","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"1-3","nazev":"Procenta","pod":"výpočet procentové hodnoty","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 2, nazev: "HORA PYTHAGOROVA", mise: [
        {"id":"2-1","nazev":"Mocniny a odmocniny","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"2-2","nazev":"Pythagorova věta — přepona","pod":"c² = a² + b²","teorie":true,"video":true,"anim":true,"inter":true},
        {"id":"2-3","nazev":"Pythagorova věta — odvěsna","pod":"b² = c² - a²","teorie":true,"video":true,"anim":true,"inter":false},
      ] },
      { id: 3, nazev: "BAŽINY ROVNIC", mise: [
        {"id":"3-1","nazev":"Jednoduché rovnice","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"3-2","nazev":"Dvojkrokové rovnice","pod":"rovnice s více kroky","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"3-3","nazev":"Slovní úlohy","pod":"rovnice ze zadání","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 4, nazev: "VĚŽE ALGEBRY", mise: [
        {"id":"4-1","nazev":"Dosazování","pod":"výrazy · rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"4-2","nazev":"Závorky a vzorce","pod":"čtverec součtu a rozdílu","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"4-3","nazev":"Vytýkání","pod":"NSD a rozklad výrazů","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 5, nazev: "JEZERO KRUŽNIC", mise: [
        {"id":"5-1","nazev":"Obvod a obsah kruhu","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"5-2","nazev":"Válec — povrch a objem","pod":"3D tvar","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"5-3","nazev":"Kružnice — slovní úlohy","pod":"obvod, obsah, válec v praxi","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 6, nazev: "DÍLNA KONSTR.", mise: [
        {"id":"6-1","nazev":"Množiny bodů","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"6-2","nazev":"Thaletova kružnice","pod":"pravý úhel a středová souměrnost","teorie":true,"video":true,"anim":true,"inter":true},
        {"id":"6-3","nazev":"Osy a souměrnosti","pod":"praktické konstrukční úlohy","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 7, nazev: "CITADELA ARCIMÁGA", mise: [
        {"id":"7-1","nazev":"Zkouška ohněm","pod":"kombinace všech témat","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"7-2","nazev":"Přijímačkový trénink","pod":"úlohy jako CERMAT","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"7-3","nazev":"Finální duel","pod":"nejtěžší výzva · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
    ] },
    9: { cislo: 9, stupen: 2, svet: "NULL_BYTE", hra: "rpg-mat-9.html", oblasti: [
      { id: 1, nazev: "VSTUPNÍ TERMINÁL", mise: [
        {"id":"1-1","nazev":"Bootovací sekvence","pod":"rychlovka · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"1-2","nazev":"Procentní skener","pod":"procenta a promile","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"1-3","nazev":"Záporná zóna","pod":"celá čísla se znaménky","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 2, nazev: "MOCNINOVÝ REAKTOR", mise: [
        {"id":"2-1","nazev":"Energetické články","pod":"mocniny a odmocniny · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"2-2","nazev":"Pravidla mocnin","pod":"sčítání a odčítání exponentů","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"2-3","nazev":"Vědecký zápis & Pythagoras","pod":"a·10ⁿ a pravoúhlý trojúhelník","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 3, nazev: "ROVNICOVÝ PROCESOR", mise: [
        {"id":"3-1","nazev":"Základní rovnice","pod":"najdi x · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"3-2","nazev":"Rovnice se závorkami","pod":"neznámá na obou stranách","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"3-3","nazev":"Vyjádři ze vzorce","pod":"dosazování a slovní rovnice","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 4, nazev: "SEKTOR LOMENÉHO KÓDU", mise: [
        {"id":"4-1","nazev":"Podmínky řešitelnosti","pod":"kdy nesmí být jmenovatel nula · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"4-2","nazev":"Hodnota výrazu","pod":"dosazování a krácení","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"4-3","nazev":"Rovnice ve jmenovateli","pod":"neznámá ve jmenovateli","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 5, nazev: "SÍŤOVÝ UZEL", mise: [
        {"id":"5-1","nazev":"Soustavy rovnic","pod":"najdi x · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"5-2","nazev":"Směsi a práce","pod":"roztoky, slitiny, výkon","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"5-3","nazev":"Úlohy o pohybu","pod":"dráha, rychlost, čas","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 6, nazev: "GRAFOVÝ MONITOR", mise: [
        {"id":"6-1","nazev":"Lineární funkce","pod":"y = kx + q · výběr ze 4","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"6-2","nazev":"Vlastnosti funkcí","pod":"rostoucí / klesající, průsečíky","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"6-3","nazev":"Lomená funkce","pod":"nepřímá úměrnost y = k/x","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
      { id: 7, nazev: "JÁDRO SYSTÉMU", mise: [
        {"id":"7-1","nazev":"Podobnost a měřítko","pod":"koeficient podobnosti","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"7-2","nazev":"Objem a povrch těles","pod":"válec, kužel, koule (π ≈ 3,14)","teorie":true,"video":true,"anim":false,"inter":false},
        {"id":"7-3","nazev":"FINÁLNÍ PRŮLOM — Systémové jádro","pod":"mix všech témat","teorie":true,"video":true,"anim":false,"inter":false},
      ] },
    ] },
  };
  root.RPG_TEORIE_REJSTRIK = R;
  if (typeof module !== 'undefined' && module.exports) module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
