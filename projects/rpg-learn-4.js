/* rpg-learn-4.js — RPG Matematika 4 — teorie (21 misí)
   Pirátská plavba 🏴‍☠️ | Matýskova matematika 4. ročník
   window.RPG_LEARN_4 = { '<mid>': {intro, sections[], formulas[], examples[], video} }
*/
/* Diagramy kreslí sdílený modul rpg-learn-svg.js (jeden zdroj pro 3.–5. ročník).
   Bez něj má výklad zůstat TEXTOVÝ, ne zmizet celý — proto náhrada vracející
   prázdný řetězec místo výjimky, která by shodila celé window.RPG_LEARN_4.

   Schválně `var`, ne `const`: samoopravná větev v rpg-mat-4.html umí modul
   přenačíst, a druhé provedení `const` by skončilo na „Identifier already
   declared". */
var DIA = window.RPGDia || new Proxy({}, { get: () => () => '' });

window.RPG_LEARN_4 = {
  '1-1': {
    intro: '🦀 Krab strážce klepety přebírá mince po hromádkách. „Kolik jich je v tisících?“ cvaká. Nauč se řády v číslech do 10 000.',
    sections: [
      { title: 'Číselná řada do 10 000', body: 'Čísla od 1 000 do 10 000 se skládají ze čtyř číslic. Největší čtyřciferné číslo je 9 999, největší číslo do 10 000 je 10 000.' },
      { title: 'Rozklad čísla', p: [
        'Každé číslo můžeme rozložit: tisíce + stovky + desítky + jednotky. Např. 4 725 = 4 tisíce + 7 stovek + 2 desítky + 5 jednotek.',
        DIA.rady(4725, 'Číslo 4 725 rozložené na 4 tisíce, 7 stovek, 2 desítky a 5 jednotek')
      ] },
      { title: 'Mezera po třech cifrách není ozdoba', body: 'Velká čísla se píšou s mezerou po každých třech cifrách zprava: 4 725, ne 4725. Mezera pomáhá číslo hned přečíst — vlevo od ní jsou tisíce. Zakryj prstem poslední tři cifry a zbyde ti počet tisíců.' }
    ],
    formulas: ['4 725 = 4 000 + 700 + 20 + 5'],
    examples: [
      { q: 'Jaká cifra je na místě stovek v čísle 3 618?',
        s: [
          'Řády čtu zprava: 8 jednotek, 1 desítka, 6 stovek, 3 tisíce.',
          'Stovky jsou třetí číslice zprava.',
          'Výsledek: na místě stovek je 6.'
        ] },
      { q: 'Kolik tisíců je v čísle 7 042?',
        s: [
          'Tisíce jsou čtvrtá číslice zprava.',
          'V čísle 7 042 tam stojí 7.',
          'Výsledek: 7 tisíců.'
        ] },
      { q: 'Rozlož číslo 6 205 na řády.',
        s: [
          'Zleva čtu řády: 6 tisíc, 2 stovky, 0 desítek, 5 jednotek.',
          'Zapíšu jako součet: 6 000 + 200 + 0 + 5.',
          'Výsledek: 6 205 = 6 tisíc + 2 stovky + 5 jednotek. Na místě desítek je nula, tu v součtu psát nemusím.'
        ] },
    ],
    mistakes: [
      { wrong: 'V čísle 7 042 je na prvním místě 7 stovek', right: 'V čísle 7 042 je na prvním místě 7 tisíců', why: 'Řády se čtou zprava: jednotky, desítky, stovky, tisíce. Cifra nejvíc vlevo u čtyřciferného čísla jsou tisíce.' },
      { wrong: '3 618 → na místě stovek je 8', right: '3 618 → na místě stovek je 6', why: '8 je na místě jednotek. Stovky jsou třetí cifra zprava.' },
      { wrong: '6 205 čteme „šest set dvacet pět“', right: '6 205 čteme „šest tisíc dvě stě pět“', why: 'Nula na místě desítek se nesmí přeskočit — mění hodnotu celého čísla.' },
    ],
    video: { id: 'XE9E4ReifS0', title: 'Vyvození číselného oboru 0–10 000 · 4. roč., 1. díl, s. 18' }
  },
  '1-2': {
    intro: '🐚 Lastury moře se srovnávají od nejmenší k největší. „Která je která?“ šumí. Nauč se porovnávat čísla do 10 000.',
    sections: [
      { title: 'Jak porovnat dvě čísla', p: [
        'Porovnáváme vždy od nejvyššího řádu. Nejprve tisíce — kdo má více tisíců, má větší číslo. Jsou-li tisíce stejné, porovnáme stovky, pak desítky, pak jednotky.',
        DIA.osaPorovnani('4 050', '4 500')
      ] },
      { title: 'Nejdřív spočítej cifry', body: 'Než začneš porovnávat po řádech, podívej se, kolik má které číslo cifer. Čtyřciferné je vždycky větší než trojciferné. Teprve při stejném počtu cifer jdeš zleva řád po řádu. Nikdy neporovnávej podle toho, které číslo „vypadá delší“ na papíře.' }
    ],
    formulas: ['3 456 < 4 123 (3 tisíce < 4 tisíce)', '5 200 > 5 180 (stovky: 2 > 1)'],
    examples: [
      { q: 'Porovnej: 6 789 a 6 798',
        s: [
          'Porovnávám zleva, řád po řádu.',
          'Tisíce 6 = 6, stovky 7 = 7, desítky 8 a 9 → tady se čísla poprvé liší.',
          'Výsledek: 6 789 < 6 798.'
        ] },
      { q: 'Porovnej: 4 050 a 4 500',
        s: [
          'Zleva: tisíce 4 = 4, jdu dál.',
          'Stovky: 0 a 5 → první rozdíl.',
          'Výsledek: 4 050 < 4 500.'
        ] },
    ],
    mistakes: [
      { wrong: '980 > 1 020', right: '980 < 1 020', why: 'Číslo s více ciframi (čtyřciferné 1 020) je vždy větší než trojciferné. Nejdřív porovnáváme počet cifer / nejvyšší řád.' },
      { wrong: '6 789 > 6 798', right: '6 789 < 6 798', why: 'Porovnává se od nejvyššího řádu. Tisíce i stovky jsou stejné, rozhoduje první odlišný řád zleva — desítky (8 < 9).' },
      { wrong: '4 050 = 4 500', right: '4 050 < 4 500', why: 'Na pořadí cifer záleží — 0 a 5 jsou prohozené na místě stovek a desítek, hodnota je jiná.' },
    ],
    video: { id: 'De1FgIanQkg', title: 'Porovnávání čísel · 4. roč., 1. díl, s. 23' }
  },
  '1-3': {
    intro: '🌊 Vlna příboje smaže z písku poslední číslice. „Co zbude?“ hučí. Nauč se zaokrouhlovat na desítky, stovky a tisíce.',
    sections: [
      { title: 'Pravidlo zaokrouhlování', body: 'Podíváme se na číslici vpravo od místa, na které zaokrouhlujeme. Je-li 0–4, zaokrouhlíme dolů (zbývající číslice nahradíme nulami). Je-li 5–9, zaokrouhlíme nahoru.' },
      { title: 'Příklady', p: [
        '3 247 zaokrouhleno na stovky: cifra desítek je 4 → dolů → 3 200. Na tisíce: cifra stovek je 2 → dolů → 3 000.',
        DIA.osaZaokrouhleni('3 200', '3 300', '3 250')
      ] },
      { title: 'Zaokrouhlené číslo se píše s ≈', body: 'Zaokrouhlením se číslo změní, proto se mezi ně nepíše rovnítko, ale vlnovka: 3 247 ≈ 3 200. Nižší řády se nahradí nulami — nezmizí, jen se vynulují. Rozhoduje vždy jen jedna cifra: ta hned vpravo od místa, na které zaokrouhluješ.' }
    ],
    formulas: ['Zaokrouhlování na stovky: dívám se na desítky', 'Zaokrouhlování na tisíce: dívám se na stovky'],
    examples: [
      { q: 'Zaokrouhli 4 680 na stovky.',
        s: [
          'Zaokrouhluji na stovky → dívám se na desítky: 8.',
          '8 je 5 nebo víc → jdu nahoru.',
          'Výsledek: 4 680 ≈ 4 700.'
        ] },
      { q: 'Zaokrouhli 7 349 na tisíce.',
        s: [
          'Zaokrouhluji na tisíce → dívám se na stovky: 3.',
          '3 je méně než 5 → jdu dolů.',
          'Výsledek: 7 349 ≈ 7 000.'
        ] },
      { q: 'Zaokrouhli 2 950 na stovky.',
        s: [
          'Na stovky → rozhodují desítky: 5.',
          '5 je 5 nebo víc → jdu nahoru: z 29 stovek se stane 30 stovek.',
          'Výsledek: 2 950 ≈ 3 000.'
        ] },
    ],
    mistakes: [
      { wrong: '4 680 na stovky = 4 600', right: '4 680 na stovky = 4 700', why: 'Při zaokrouhlení na stovky rozhoduje cifra desítek (8 ≥ 5), zaokrouhlujeme nahoru na 4 700.' },
      { wrong: '7 349 na tisíce: rozhodují desítky (4)', right: '7 349 na tisíce: rozhodují stovky (3)', why: 'Při zaokrouhlení na tisíce rozhoduje cifra o řád níž — stovky, ne desítky.' },
      { wrong: '2 950 na stovky = 2 900', right: '2 950 na stovky = 3 000', why: 'Desítky jsou 5 → nahoru. 29 stovek se zvětší na 30 stovek, což je celý tisíc navíc — snadno se zapomene přenos.' },
    ],
    video: { id: 'Jtkyh_Y1jRI', title: 'Zaokrouhlování na desítky, stovky, tisíce · 4. roč., 1. díl, s. 25' }
  },
  '2-1': {
    intro: '🐙 Mini chobotnice si osmi chapadly přidává náklad. „Kolik toho uneseš dohromady?“ Nauč se sčítat pod sebou do 10 000.',
    sections: [
      { title: 'Sčítání pod sebou', body: 'Čísla zapíšeme pod sebe, jednotky pod jednotky, desítky pod desítky atd. Sčítáme zprava. Přesáhne-li součet 9, zapíšeme jednotku přenosu do vyššího řádu.' },
      { title: 'Zarovnání je půlka úspěchu', body: 'Nejčastější chyba při sčítání pod sebou není v počítání, ale v zápisu: jednotky musí být pod jednotkami. Když čísla nemají stejný počet cifer, zarovnej je doprava, ne doleva. Přenos si piš drobně nad další sloupec, ať na něj nezapomeneš.' }
    ],
    formulas: ['2 456 + 1 738 = 4 194'],
    examples: [
      { q: '3 567 + 2 489 = ?',
        s: [
          'Sčítám pod sebou zprava. Jednotky: 7 + 9 = 16 → píšu 6, přenáším 1.',
          'Desítky: 6 + 8 + 1 = 15 → píšu 5, přenáším 1. Stovky: 5 + 4 + 1 = 10 → píšu 0, přenáším 1.',
          'Tisíce: 3 + 2 + 1 = 6. Výsledek: 6 056.'
        ] },
      { q: '4 785 + 1 936 = ?',
        s: [
          'Jednotky: 5 + 6 = 11 → píšu 1, přenáším 1.',
          'Desítky: 8 + 3 + 1 = 12 → píšu 2, přenáším 1. Stovky: 7 + 9 + 1 = 17 → píšu 7, přenáším 1.',
          'Tisíce: 4 + 1 + 1 = 6. Výsledek: 6 721.'
        ] },
    ],
    mistakes: [
      { wrong: '3 567 + 2 489 = 5 946', right: '3 567 + 2 489 = 6 056', why: 'Zapomenutý přenos: 7+9=16, píšu 6 a 1 přenáším do desítek. Bez přenosu vyjde chybně.' },
      { wrong: 'Čísla pod sebou zarovnám zleva', right: 'Čísla pod sebou zarovnám zprava', why: 'Při psaní pod sebe musí být řády přesně zarovnané zprava, jinak sčítáme nesprávné cifry.' },
      { wrong: '4 785 + 1 936 = 5 711', right: '4 785 + 1 936 = 6 721', why: 'Postupné přenosy se řetězí (11 → 12 → 17). Když jeden přenos vypadne, chybí i tisíc ve výsledku.' },
    ],
    video: { id: 'vUbjhuvGEfY', title: 'Pamětné sčítání a odčítání · 4. roč., 1. díl, s. 26' }
  },
  '2-2': {
    intro: '🦈 Žralouček ukusuje z nákladu. „Kolik ti zbyde?“ cení zuby. Nauč se odčítat pod sebou a půjčovat si z vyššího řádu.',
    sections: [
      { title: 'Odčítání pod sebou', body: 'Zapíšeme čísla pod sebe. Odčítáme zprava. Je-li menšenec menší než menšitel na daném místě, půjčíme si z vyššího řádu (přenosem).' },
      { title: 'Půjčování přes nuly', body: 'U příkladu jako 8 000 − 3 456 není odkud si půjčit v sousedním sloupci, protože tam je nula. Půjčuje se proto přes několik sloupců najednou: z osmičky se stane 7 a nuly se změní na devítky. Poslední sloupec dostane celou desítku: 10 − 6 = 4.' }
    ],
    formulas: ['5 003 − 2 487 = 2 516'],
    examples: [
      { q: '8 000 − 3 456 = ?',
        s: [
          'Odčítám pod sebou zprava. Nahoře jsou samé nuly, takže si budu půjčovat z vyššího řádu.',
          'Jednotky: 10 − 6 = 4. Desítky: 9 − 5 = 4. Stovky: 9 − 4 = 5.',
          'Tisíce: 7 − 3 = 4. Výsledek: 4 544.'
        ] },
      { q: '6 204 − 1 837 = ?',
        s: [
          'Jednotky: 4 − 7 nejde → půjčím si desítku: 14 − 7 = 7.',
          'Desítky: zbyla 0 → půjčím ze stovek: 10 − 3 = 7. Stovky: zbyla 1 → půjčím z tisíců: 11 − 8 = 3.',
          'Tisíce: 5 − 1 = 4. Výsledek: 4 367.'
        ] },
    ],
    mistakes: [
      { wrong: '8 000 − 3 456 = 5 456', right: '8 000 − 3 456 = 4 544', why: 'Odčítání od nul vyžaduje postupné půjčování přes několik řádů. Kdo nepůjčí, odečte špatně.' },
      { wrong: '6 204 − 1 837, jednotky: 7 − 4 = 3', right: '6 204 − 1 837, jednotky: 14 − 7 = 7', why: 'Nelze prohodit menšence a menšitele. Je-li horní cifra menší, půjčíme si z vyššího řádu.' },
      { wrong: 'Když si půjčím, vyšší řád nechám, jak je', right: 'Když si půjčím, vyšší řád zmenším o 1', why: 'Půjčka musí být „zaplacena“ — vyšší řád se sníží o 1, jinak výsledek přeroste.' },
    ],
    video: { id: '558wydnw5WY', title: 'Písemné sčítání a odčítání · 4. roč., 1. díl, s. 33' }
  },
  '2-3': {
    intro: '🪸 Korálový duch mluví v hádankách. „Přibývá, nebo ubývá?“ Nauč se ve slovní úloze poznat, kdy sčítat a kdy odčítat.',
    sections: [
      { title: 'Postup řešení slovní úlohy', body: '1. Přečtu úlohu a vyznačím, co hledám.\n2. Zapíšu rovnici nebo výpočet.\n3. Vypočítám.\n4. Odpovím celou větou.' },
      { title: 'Slova napovídají operaci', body: '„Celkem“, „dohromady“, „přibylo“ vedou na sčítání. „Zbylo“, „utratil“, „o kolik víc“ na odčítání. Než počítáš, řekni si nahlas, co hledáš. Odpověz vždy celou větou s jednotkou — samotné číslo není odpověď.' }
    ],
    formulas: [],
    examples: [
      { q: 'Loď naložila 2 400 kg nákladu a ještě 850 kg. Celkem?',
        s: [
          'Náklad přibývá → budu sčítat.',
          '2 400 + 850 = 3 250.',
          'Výsledek: loď veze celkem 3 250 kg.'
        ] },
      { q: 'V truhle bylo 3 500 mincí, piráti utratili 1 275. Kolik zbylo?',
        s: [
          'Mince ubyly → budu odčítat.',
          '3 500 − 1 275 = 2 225.',
          'Výsledek: v truhle zbylo 2 225 mincí.'
        ] },
    ],
    mistakes: [
      { wrong: '„Utratili 1 275 z 3 500“ → 3 500 + 1 275', right: '„Utratili 1 275 z 3 500“ → 3 500 − 1 275', why: 'Slova „zbylo, ubylo, utratili, méně“ znamenají odčítání; „celkem, přibylo, více“ znamenají sčítání.' },
      { wrong: 'Odpověď: 3 250', right: 'Odpověď: Dohromady je to 3 250 kg.', why: 'Slovní úloha vyžaduje jednotku a odpověď větou — samotné číslo je neúplné řešení.' },
    ],
    video: { id: 'poRfIJwimEE', title: 'Výpočet jednoho a více dílů · 4. roč., 1. díl, s. 16' }
  },
  '3-1': {
    intro: '🏴‍☠️ Pirátský kapitán dělí kořist na stejné hromádky. „Kolik dohromady?“ hřímá. Procvič si násobilku do deseti.',
    sections: [
      { title: 'Násobilka jako základ', p: [
        'Násobilka jsou výsledky součinů čísel 1 až 10. Musíme ji znát zpaměti! Platí i zákon zaměnitelnosti: 3 × 7 = 7 × 3.',
        DIA.mrizka(3, 7, 'Tři řady po sedmi kuličkách, dohromady dvacet jedna')
      ] },
      { title: 'Když si na spoj nevzpomeneš', body: 'Zapomenutý spoj si dopočítáš od něčeho, co víš. 7 × 8 vezmi jako 7 × 10 = 70 mínus dvě sedmičky: 70 − 14 = 56. 9 × 6 spočítáš jako 10 × 6 = 60 mínus jedna šestka: 54. Zákon zaměnitelnosti ti navíc půlí učení — stačí jedna polovina tabulky.' }
    ],
    formulas: ['a × b = b × a (zákon zaměnitelnosti)'],
    examples: [
      { q: '7 × 8 = ?',
        s: [
          'Projdu řadu osmičky: 8, 16, 24, 32, 40, 48, 56.',
          'Sedmý člen je 56.',
          'Výsledek: 7 × 8 = 56.'
        ] },
      { q: '9 × 6 = ?',
        s: [
          'Devítku spočítám chytře přes desítku: 10 × 6 = 60.',
          'Jednu šestku jsem přidal navíc, tak ji odečtu: 60 − 6 = 54.',
          'Výsledek: 9 × 6 = 54.'
        ] },
      { q: '8 × 7 = ? (a porovnej se 7 × 8)',
        s: [
          '8 × 7 = 56.',
          '7 × 8 je taky 56 → na pořadí činitelů nezáleží.',
          'Výsledek: 56, stejně jako 7 × 8.'
        ] },
    ],
    mistakes: [
      { wrong: '7 × 8 = 54', right: '7 × 8 = 56', why: 'Časté přehození s 9 × 6 = 54. Násobilku 7 a 8 je třeba mít pevně zpaměti.' },
      { wrong: '6 × 7 = 13', right: '6 × 7 = 42', why: 'Násobení se plete se sčítáním (6 + 7 = 13). Násobení znamená opakované sčítání: 6 sedmkrát.' },
      { wrong: '8 × 7 není totéž co 7 × 8', right: '8 × 7 je totéž co 7 × 8', why: 'Na pořadí činitelů nezáleží — platí zákon zaměnitelnosti.' },
    ],
    video: { id: 'C4ZTCULcSck', title: 'Násobení a dělení · 4. roč., 1. díl, s. 8' }
  },
  '3-2': {
    intro: '💣 Lodní dělostřelec počítá kule po desítkách a stovkách. „Kolik nábojů?“ Nauč se násobit desítkami a stovkami zkráceně.',
    sections: [
      { title: 'Násobení 10 a 100', body: 'Násobíme-li číslo 10, připíšeme na konec nulu. Násobíme-li 100, připíšeme dvě nuly.' },
      { title: 'Násobení desítkami', body: '6 × 40 = 6 × 4 × 10 = 24 × 10 = 240. Využíváme násobilku a přidáme nulu.' },
      { title: 'Nuly připiš až nakonec', p: [
        'U 7 × 300 nejdřív vynásob 7 × 3 = 21 a teprve pak připiš dvě nuly: 2 100. Když nuly připíšeš dřív, snadno jich napíšeš víc nebo míň. Kolik nul je v činiteli, tolik jich připiš k výsledku.',
        DIA.nasobeniRadu(7, 300)
      ] }
    ],
    formulas: ['n × 10 → přidám jednu 0', 'n × 100 → přidám dvě 0', '6 × 40 = (6 × 4) × 10 = 240'],
    examples: [
      { q: '7 × 300 = ?',
        s: [
          'Nejdřív vynásobím bez nul: 7 × 3 = 21.',
          'Ve 300 jsou dvě nuly → připíšu je.',
          'Výsledek: 7 × 300 = 2 100.'
        ] },
      { q: '5 × 80 = ?',
        s: [
          'Bez nuly: 5 × 8 = 40.',
          'V 80 je jedna nula → připíšu ji.',
          'Výsledek: 5 × 80 = 400.'
        ] },
      { q: '4 × 600 = ?',
        s: [
          'Bez nul: 4 × 6 = 24.',
          'V 600 jsou dvě nuly → připíšu je.',
          'Výsledek: 4 × 600 = 2 400.'
        ] },
    ],
    mistakes: [
      { wrong: '7 × 300 = 210', right: '7 × 300 = 2 100', why: 'U násobení stovkami se přidávají DVĚ nuly, ne jedna. 7 × 3 = 21, pak +00 → 2 100.' },
      { wrong: '5 × 80 = 40', right: '5 × 80 = 400', why: 'Nula z čísla 80 se musí připsat k výsledku: 5 × 8 = 40, +0 → 400.' },
      { wrong: '4 × 600 = 240', right: '4 × 600 = 2 400', why: 'Chybí jedna nula. Počet přidaných nul = počet nul u čísla (600 → dvě nuly).' },
    ],
    video: { id: 'GXNrokepgIw', title: 'Násobení a dělení čísly 10, 100 a 1 000 · 4. roč., 1. díl, s. 44' }
  },
  '3-3': {
    intro: '🔮 Mořský mág rozkládá čísla na kousky. „Zvládneš 47 × 5 z hlavy?“ Nauč se rozklad na desítky a jednotky.',
    sections: [
      { title: 'Rozklad na desítky a jednotky', body: 'Dvoumístné číslo rozložíme na desítky a jednotky: 34 = 30 + 4. Pak násobíme každou část zvlášť a výsledky sečteme.' },
      { title: 'Rozklad si vždycky zkontroluj odhadem', body: 'U 47 × 5 rozlož 47 na 40 + 7, vynásob obě části a sečti: 200 + 35 = 235. Odhad: 47 je skoro 50, a 50 × 5 = 250 — výsledek 235 tomu odpovídá. Kdyby ti vyšlo 2 350 nebo 23, hned víš, že je někde chyba.' }
    ],
    formulas: ['34 × 6 = (30 + 4) × 6 = 30 × 6 + 4 × 6 = 180 + 24 = 204'],
    examples: [
      { q: '47 × 5 = ?',
        s: [
          'Rozložím 47 na desítky a jednotky: 40 + 7.',
          '40 × 5 = 200 a 7 × 5 = 35.',
          'Sečtu obě části: 200 + 35 = 235. Výsledek: 47 × 5 = 235.'
        ] },
      { q: '63 × 4 = ?',
        s: [
          'Rozložím 63 na 60 + 3.',
          '60 × 4 = 240 a 3 × 4 = 12.',
          'Sečtu: 240 + 12 = 252. Výsledek: 63 × 4 = 252.'
        ] },
    ],
    mistakes: [
      { wrong: '47 × 5 = 200 + 5 = 205', right: '47 × 5 = 200 + 35 = 235', why: 'Obě dílčí násobení se musí sečíst celá: 40×5=200 a 7×5=35, součet 235.' },
      { wrong: '63 × 4 = 240 + 3 = 243', right: '63 × 4 = 240 + 12 = 252', why: 'Číslem se násobí OBĚ části rozkladu — i jednotky (3 × 4 = 12), ne jen desítky.' },
    ],
    video: { id: '2u9h67FEiEw', title: 'Písemné násobení dvojciferným činitelem · 4. roč., 1. díl, s. 36' }
  },
  '4-1': {
    intro: '💀 Kostlivec pirát rozdává kosti spravedlivě. „Kolik na každého?“ chrastí. Nauč se dělit beze zbytku.',
    sections: [
      { title: 'Dělení jako opak násobení', body: 'Dělení je opakem násobení. Hledáme číslo, kterým musíme vynásobit dělitele, abychom dostali dělenec. Např. 56 : 7 = ? → ptáme se: 7 × ? = 56 → 7 × 8 = 56 → výsledek je 8.' },
      { title: 'Dělení si ověříš násobením', body: 'Každé dělení jde zkontrolovat obráceně: vyjde-li 48 : 6 = 8, musí platit 6 × 8 = 48. Kontrola zabere pár vteřin a odhalí většinu chyb. Když ti nesedí, výsledek je špatně — ne kontrola.' }
    ],
    formulas: ['a : b = c  ⟺  b × c = a'],
    examples: [
      { q: '72 : 9 = ?',
        s: [
          'Ptám se: kolikrát se devítka vejde do 72?',
          'Projdu řadu devítky: 9, 18, 27, 36, 45, 54, 63, 72 → osmý člen.',
          'Výsledek: 72 : 9 = 8, protože 9 × 8 = 72.'
        ] },
      { q: '48 : 6 = ?',
        s: [
          'Ptám se: čím vynásobím 6, abych dostal 48?',
          '6 × 8 = 48.',
          'Výsledek: 48 : 6 = 8.'
        ] },
    ],
    mistakes: [
      { wrong: '72 : 9 = 9', right: '72 : 9 = 8', why: 'Kontrola zpětným násobením: 9 × 9 = 81 ≠ 72, kdežto 9 × 8 = 72. Vždy si výsledek ověř násobením.' },
      { wrong: '48 : 6 = 7', right: '48 : 6 = 8', why: 'Sousední spoj z násobilky (6 × 7 = 42) se plete se správným 6 × 8 = 48.' },
    ],
    video: { id: 'yzNEt1-St5w', title: 'Písemné dělení jednociferným dělitelem · 4. roč., 1. díl, s. 38' }
  },
  '4-2': {
    intro: '🪝 Kapitán s hákem nikdy nerozdělí všechno. „A co s tím, co zbyde?“ Nauč se dělit se zbytkem a hlídat, že zbytek < dělitel.',
    sections: [
      { title: 'Zbytek po dělení', p: [
        'Ne vždy vyjde dělení přesně. Zbytek je část, která zbyde po dělení. Platí: dělenec = dělitel × podíl + zbytek. Zbytek musí být vždy menší než dělitel!',
        DIA.skupiny(29, 6, 'Dvacet devět kuliček rozdělených do čtyř skupin po šesti, pět zbývá')
      ] },
      { title: 'Zbytek musí být menší než dělitel', body: 'Kdyby byl zbytek stejný nebo větší než dělitel, znamenalo by to, že se do něj dělitel vejde ještě jednou. U 29 : 6 nemůže vyjít „3 zbytek 11“ — jedenáct šestek by pobralo ještě jednu. Správně je 4 (zbytek 5), protože 5 &lt; 6.' }
    ],
    formulas: ['a = b × q + r  (r < b)', '23 : 4 = 5 zbytek 3  (4×5=20, 23−20=3)'],
    examples: [
      { q: '29 : 6 = ? zbytek ?',
        s: [
          'Hledám největší násobek šestky, který se do 29 vejde: 6 × 4 = 24.',
          'Co zbude: 29 − 24 = 5.',
          'Výsledek: 29 : 6 = 4 (zbytek 5). Zbytek musí být menší než dělitel — a 5 < 6 sedí.'
        ] },
      { q: '38 : 5 = ? zbytek ?',
        s: [
          'Největší násobek pětky do 38: 5 × 7 = 35.',
          'Zbytek: 38 − 35 = 3.',
          'Výsledek: 38 : 5 = 7 (zbytek 3). Kontrola: 3 < 5 sedí.'
        ] },
    ],
    mistakes: [
      { wrong: '29 : 6 = 3 zbytek 11', right: '29 : 6 = 4 zbytek 5', why: 'Zbytek 11 je větší než dělitel 6 — to je vždy chyba. Vešel by se ještě jeden dělitel, podíl má být 4.' },
      { wrong: '38 : 5 = 7 zbytek 8', right: '38 : 5 = 7 zbytek 3', why: 'Zbytek MUSÍ být menší než dělitel (r < b). Zbytek 8 ≥ 5 znamená, že podíl je malý.' },
      { wrong: 'Výsledek dělení se zbytkem je jen podíl', right: 'Výsledek dělení se zbytkem je podíl i zbytek', why: 'Dělenec = dělitel × podíl + zbytek — bez zbytku je odpověď neúplná.' },
    ],
    video: { id: 'SU2ApqdkfJY', title: 'Dělení se zbytkem · 4. roč., 1. díl, s. 14' }
  },
  '4-3': {
    intro: '🎲 Hazardní duch sází na to, že se spleteš. „Kolik plných měšců a kolik zbyde?“ Nauč se slovní úlohy s dělením.',
    sections: [
      { title: 'Kdy dělíme?', body: 'Dělíme, když rozdělujeme stejnoměrně (kolika lidem?, kolik každému?) nebo zjišťujeme, kolikrát se vejde menší číslo do většího.' },
      { title: 'Ptá se úloha na plné díly, nebo na zbytek?', body: 'Stejné dělení může mít dvě různé odpovědi podle otázky. U 50 dukátů po 8: plných měšců je 6 a zbydou 2 dukáty. Když se úloha ptá „kolik plných“, odpověz 6. Když „kolik zbyde“, odpověz 2. Přečti si otázku ještě jednou, než odpovíš.' }
    ],
    formulas: [],
    examples: [
      { q: '42 sušenek rozdělíme do 6 pytlíků rovnoměrně. Kolik v každém?',
        s: [
          'Rozděluji na stejné díly → budu dělit.',
          '42 : 6 = 7.',
          'Výsledek: v každém pytlíku je 7 sušenek.'
        ] },
      { q: '50 dukátů dáme po 8 do měšců. Kolik plných měšců a kolik zbyde?',
        s: [
          'Ptám se, kolikrát se 8 vejde do 50: 8 × 6 = 48.',
          'Zbytek: 50 − 48 = 2.',
          'Výsledek: naplníme 6 měšců a 2 dukáty zbydou.'
        ] },
    ],
    mistakes: [
      { wrong: '42 rozdělíme rovnoměrně mezi 6 → 42 × 6', right: '42 rozdělíme rovnoměrně mezi 6 → 42 : 6', why: 'Slova „rozdělit, každému stejně, po kolika“ znamenají dělení, ne násobení.' },
      { wrong: '50 dukátů po 8 → 6 měšců', right: '50 dukátů po 8 → 6 měšců a 2 dukáty zbydou', why: 'Ve slovní úloze má zbytek význam (dukáty, které se do měšce nevešly) — nesmí se zahodit.' },
    ],
    video: { id: 'RLZwFjRyDmQ', title: 'Výpočet jednoho a více dílů · 4. roč., 1. díl, s. 17' }
  },
  '5-1': {
    intro: '🐠 Ohnivá rybka plave dokola kolem obdélníkového útesu. „Jak dlouhá je ta cesta?“ Nauč se počítat obvod.',
    sections: [
      { title: 'Obvod = součet všech stran', p: [
        'Obvod je celková délka hranice (obrysu) tvaru. U obdélníku jsou dvě dvojice rovnoběžných stran (a a b). U čtverce jsou všechny strany stejně dlouhé.',
        DIA.ctverecObdelnik(7, 8, 5)
      ] },
      { title: 'Obvod obcházíš po hranici', body: 'Představ si, že po obrysu jdeš prstem dokola — délka té cesty je obvod. U obdélníku stačí sečíst dvě sousední strany a výsledek vzít dvakrát: 2 × (8 + 5) = 26 cm. Než začneš sčítat, zkontroluj, že jsou všechny strany ve stejné jednotce.' }
    ],
    formulas: ['Obvod obdélníku: O = 2 × (a + b)', 'Obvod čtverce: O = 4 × a'],
    examples: [
      { q: 'Obdélník: a = 8 cm, b = 5 cm. Obvod?',
        s: [
          'Obvod je délka celého okraje. U obdélníku O = 2 × (a + b).',
          'Sečtu sousední strany: 8 + 5 = 13.',
          'Zdvojnásobím: 2 × 13 = 26. Výsledek: O = 26 cm.'
        ] },
      { q: 'Čtverec: a = 7 cm. Obvod?',
        s: [
          'Čtverec má čtyři stejné strany → O = 4 × a.',
          '4 × 7 = 28.',
          'Výsledek: O = 28 cm.'
        ] },
      { q: 'Obdélník: a = 12 cm, b = 3 cm. Obvod?',
        s: [
          'O = 2 × (a + b).',
          '12 + 3 = 15, pak 2 × 15 = 30.',
          'Výsledek: O = 30 cm.'
        ] },
    ],
    mistakes: [
      { wrong: 'Obvod obdélníku 8 a 5 cm = 8 + 5 = 13 cm', right: 'Obvod obdélníku 8 a 5 cm = 2 × (8 + 5) = 26 cm', why: 'Obdélník má strany dvě dvojice — každou délku i šířku počítáme dvakrát.' },
      { wrong: 'Obvod čtverce se stranou 7 cm = 7 × 7 = 49 cm', right: 'Obvod čtverce se stranou 7 cm = 4 × 7 = 28 cm', why: 'a × a je vzorec pro OBSAH. Obvod je součet čtyř stran (4 × a).' },
      { wrong: 'Obvod píšeme v cm²', right: 'Obvod píšeme v cm', why: 'Obvod je délka čáry — jednotka je cm/m, nikdy ne čtvereční.' },
    ],
    video: { id: 'RMTEOCd99rA', title: 'Obvod čtverce a obdélníku · Geometrie 4, s. 29' }
  },
  '5-2': {
    intro: '🐡 Nafukovač se roztahuje do plochy. „Kolik čtverečků mě pokryje?“ Nauč se počítat obsah obdélníku a čtverce.',
    sections: [
      { title: 'Obsah = počet čtverečků uvnitř', p: [
        'Obsah říká, kolik čtverečků (čtvercových jednotek) leží uvnitř tvaru. Obdélník se dá vyplnit čtverečky po řadách: a řad po b čtverečcích.',
        DIA.ctverecky(6, 4)
      ] },
      { title: 'Obsah má jiné jednotky než obvod', body: 'Obvod se měří v centimetrech, obsah ve čtverečních centimetrech (cm²), protože počítáš čtverečky uvnitř. Když u obsahu napíšeš jen cm, je odpověď neúplná. Pomůcka: obvod je cesta kolem, obsah je koberec uvnitř.' }
    ],
    formulas: ['Obsah obdélníku: S = a × b', 'Obsah čtverce: S = a × a = a²', 'Jednotky: cm², m², dm²'],
    examples: [
      { q: 'Obdélník: 6 cm × 4 cm. Obsah?',
        s: [
          'Obsah je plocha uvnitř. U obdélníku S = a × b.',
          '6 × 4 = 24.',
          'Výsledek: S = 24 cm². U obsahu se píší čtvereční centimetry.'
        ] },
      { q: 'Čtverec: strana 9 cm. Obsah?',
        s: [
          'U čtverce jsou obě strany stejné → S = a × a.',
          '9 × 9 = 81.',
          'Výsledek: S = 81 cm².'
        ] },
      { q: 'Obdélník: 10 cm × 7 cm. Obsah?',
        s: [
          'S = a × b.',
          '10 × 7 = 70.',
          'Výsledek: S = 70 cm².'
        ] },
    ],
    mistakes: [
      { wrong: 'Obsah obdélníku 6 a 4 cm = 2 × (6 + 4) = 20 cm²', right: 'Obsah obdélníku 6 a 4 cm = 6 × 4 = 24 cm²', why: 'To je vzorec pro obvod. Obsah se počítá násobením stran (a × b).' },
      { wrong: 'Obsah píšeme v cm', right: 'Obsah píšeme v cm²', why: 'Obsah je plocha — jednotka je vždy čtvereční (cm², m²…).' },
      { wrong: 'Obvod = a × b, obsah = 2 × (a + b)', right: 'Obvod = 2 × (a + b), obsah = a × b', why: 'Vzorce se často prohodí. Obsah = plocha uvnitř (násobení), obvod = hranice okolo (sčítání).' },
    ],
    video: { id: 'Rf57hSPekUQ', title: 'Obsah čtverce a obdélníku · Geometrie 4, s. 30' }
  },
  '5-3': {
    intro: '🧭 Navigační duch čte polohu ze sítě. „Kolik doprava a kolik nahoru?“ Nauč se souřadnice a osy souměrnosti.',
    sections: [
      { title: 'Souřadnicová síť', p: [
        'V síti určujeme polohu bodu dvojicí čísel (x, y). První číslo je vzdálenost od svislé osy (vpravo), druhé od vodorovné osy (nahoru). Píšeme do závorky: bod A(3, 4).',
        DIA.sit(5, 2)
      ] },
      { title: 'Osy souměrnosti', body: 'Osa souměrnosti je přímka, která dělí tvar na dvě stejné (zrcadlové) části. Obdélník má 2 osy, čtverec má 4 osy souměrnosti.' },
      { title: 'Na pořadí souřadnic záleží', body: 'První číslo je posun vpravo, druhé nahoru. Bod [5; 2] a bod [2; 5] leží na úplně jiných místech. Zapisuje se do hranatých závorek a odděluje středníkem. Než zapíšeš, ukaž si prstem: nejdřív doprava, potom nahoru.' }
    ],
    formulas: ['Bod: A(x, y) — x vpravo, y nahoru'],
    examples: [
      { q: 'Kolik os souměrnosti má obdélník (ne čtverec)?',
        s: [
          'Osa souměrnosti je čára, podle které se obrazec dá přeložit tak, aby se poloviny přesně kryly.',
          'U obdélníku to jde vodorovně středem a svisle středem. Přes úhlopříčku ne — půlky by se nepřekryly.',
          'Výsledek: obdélník má 2 osy souměrnosti.'
        ] },
      { q: 'Zapiš souřadnice bodu, který je 5 vpravo a 2 nahoru.',
        s: [
          'V souřadnicích se píše nejdřív posun vpravo, potom nahoru.',
          'Vpravo 5, nahoru 2.',
          'Výsledek: B[5; 2]. Kdybych čísla prohodil, ukazoval bych na úplně jiný bod.'
        ] },
    ],
    mistakes: [
      { wrong: 'Bod A(3, 4): 3 nahoru a 4 vpravo', right: 'Bod A(3, 4): 3 vpravo a 4 nahoru', why: 'Pořadí souřadnic je pevné: první je vodorovná (x, vpravo), druhá svislá (y, nahoru).' },
      { wrong: 'Obdélník má 4 osy souměrnosti', right: 'Obdélník má 2 osy souměrnosti', why: 'Úhlopříčné osy u obdélníku nedělí tvar na zrcadlové poloviny — má jen 2 osy.' },
    ],
    video: { id: '3xxPqG-IFfE', title: 'Obsah mnohoúhelníku · Geometrie 4, s. 22' }
  },
  '6-1': {
    intro: '🌀 Vírový stroj mele metry na centimetry. „Kolik je to v jiné jednotce?“ Nauč se převádět jednotky délky.',
    sections: [
      { title: 'Přehled jednotek', p: [
        '1 km = 1 000 m\n1 m = 10 dm\n1 dm = 10 cm\n1 cm = 10 mm',
        DIA.zebrik(['km', 'm', 'dm', 'cm', 'mm'], [1000, 10, 10, 10])
      ] },
      { title: 'Převody', body: 'Při převodu na menší jednotky násobíme. Při převodu na větší jednotky dělíme.' },
      { title: 'Menší jednotka, větší číslo', body: 'Při převodu na menší jednotku číslo vzroste — 5 km je 5 000 m, protože metry jsou drobnější. Při převodu na větší jednotku číslo klesne. Než výsledek napíšeš, zeptej se: mělo mi vyjít větší, nebo menší číslo? Chytíš tím většinu překlepů.' }
    ],
    formulas: ['1 km = 1 000 m', '1 m = 10 dm = 100 cm = 1 000 mm'],
    examples: [
      { q: '5 km = ? m',
        s: [
          '1 km = 1 000 m.',
          '5 × 1 000 = 5 000.',
          'Výsledek: 5 km = 5 000 m.'
        ] },
      { q: '30 cm = ? dm',
        s: [
          '1 dm = 10 cm → z centimetrů na decimetry dělím deseti.',
          '30 : 10 = 3.',
          'Výsledek: 30 cm = 3 dm.'
        ] },
      { q: '2 m = ? cm',
        s: [
          '1 m = 100 cm.',
          '2 × 100 = 200.',
          'Výsledek: 2 m = 200 cm.'
        ] },
    ],
    mistakes: [
      { wrong: '5 km = 500 m', right: '5 km = 5 000 m', why: 'Špatný počet nul. 1 km = 1 000 m (tři nuly), takže 5 km = 5 000 m.' },
      { wrong: '2 m = 20 cm', right: '2 m = 200 cm', why: '1 m = 100 cm (dvě nuly). Chybí jedna nula — 2 m = 200 cm.' },
      { wrong: '30 cm = 300 dm', right: '30 cm = 3 dm', why: 'Převod na VĚTŠÍ jednotku (cm → dm) se dělí, ne násobí: 30 : 10 = 3 dm.' },
    ],
    video: { id: 'QTk6cWovM_I', title: 'Základní převody jednotek · 4. roč., 1. díl, s. 51' }
  },
  '6-2': {
    intro: '⏳ Časový čaroděj váží náklad a měří hodiny. „Kolik gramů a kolik minut?“ Nauč se jednotky hmotnosti a času.',
    sections: [
      { title: 'Hmotnost', body: '1 kg = 1 000 g. Hmotnost měříme na váze. Běžné jednotky: g (gram), kg (kilogram), t (tuna = 1 000 kg).' },
      { title: 'Čas', p: [
        '1 hodina = 60 minut. 1 minuta = 60 sekund. 1 den = 24 hodin. 1 týden = 7 dní.',
        DIA.hodiny(1, 15, ['1 h = 60 min', '1 min = 60 s', '1 den = 24 h'],
          'Ciferník ukazující čtvrt na dvě, tedy 1 hodinu a 15 minut')
      ] },
      { title: 'Čas se nepočítá po desítkách', body: 'U délky i hmotnosti se posouváš po desítkách, stovkách a tisících, ale u času ne — hodina má 60 minut, ne 100. Proto 1 h 15 min není 115 minut, ale 75 minut. Vždy nejdřív převeď hodiny na minuty a teprve pak přičti zbytek.' }
    ],
    formulas: ['1 kg = 1 000 g', '1 h = 60 min', '1 min = 60 s'],
    examples: [
      { q: '3 kg = ? g',
        s: [
          '1 kg = 1 000 g.',
          '3 × 1 000 = 3 000.',
          'Výsledek: 3 kg = 3 000 g.'
        ] },
      { q: '2 h 30 min = ? min',
        s: [
          '1 hodina = 60 minut → 2 hodiny = 2 × 60 = 120 minut.',
          'Přičtu zbývajících 30 minut: 120 + 30 = 150.',
          'Výsledek: 2 h 30 min = 150 minut.'
        ] },
      { q: '1 h 15 min = ? min',
        s: [
          '1 hodina = 60 minut.',
          '60 + 15 = 75.',
          'Výsledek: 1 h 15 min = 75 minut.'
        ] },
    ],
    mistakes: [
      { wrong: '3 kg = 300 g', right: '3 kg = 3 000 g', why: 'Špatný počet nul. 1 kg = 1 000 g (tři nuly), takže 3 kg = 3 000 g.' },
      { wrong: '2 h 30 min = 230 min', right: '2 h 30 min = 150 min', why: 'Hodiny a minuty se nesčítají jako cifry. 2 h = 120 min, +30 = 150 min.' },
      { wrong: '1 h = 100 min', right: '1 h = 60 min', why: 'Čas není desítková soustava — hodina má 60 minut, ne 100.' },
    ],
    video: { id: 'SyIrthU_Lz8', title: 'Převody jednotek času, šedesátková soustava · 4. roč., 2. díl, s. 45' }
  },
  '6-3': {
    intro: '💰 Zlatý duch počítá dukáty do posledního. „Kolik zaplatíš a kolik ti vrátí?“ Nauč se počítat s penězi.',
    sections: [
      { title: 'Peníze v ČR', p: [
        '1 Kč = 100 haléřů (haléře se dnes nepoužívají). Běžné mince: 1, 2, 5, 10, 20, 50 Kč. Bankovky: 100, 200, 500, 1 000, 2 000, 5 000 Kč.',
        DIA.penize(null, [100, 200, 500, 1000, 2000, 5000])
      ] },
      { title: 'Vrácená částka musí být menší', body: 'Při nákupu ceny sčítáš. Když platíš větší bankovkou, vrácené peníze jsou rozdíl: kolik jsi dal mínus kolik to stálo. Zkontroluj se selským rozumem — vrácená částka musí být menší než to, cos podal. Kdyby vyšla větší, máš prohozené odčítání.' }
    ],
    formulas: [],
    examples: [
      { q: 'Knížka stojí 149 Kč, pero 35 Kč. Zaplatíme celkem?',
        s: [
          'Platím obojí → sčítám.',
          '149 + 35 = 184.',
          'Výsledek: zaplatíme 184 Kč.'
        ] },
      { q: 'Platíš 200 Kč za nákup za 165 Kč. Kolik ti vrátí?',
        s: [
          'Vrácené peníze = kolik dám mínus kolik to stojí.',
          '200 − 165 = 35.',
          'Výsledek: vrátí ti 35 Kč.'
        ] },
    ],
    mistakes: [
      { wrong: 'Platím 200 Kč za nákup 165 Kč → vrátí 200 + 165', right: 'Platím 200 Kč za nákup 165 Kč → vrátí 200 − 165', why: 'Vrácené peníze = zaplaceno mínus cena. Slovo „vrátí/zbyde“ znamená odčítání.' },
      { wrong: 'Odpověď: 184', right: 'Odpověď: Nákup stojí 184 Kč.', why: 'U peněz vždy uvádíme jednotku Kč a odpovídáme celou větou.' },
    ],
    video: { id: 'FSYHNW4qdXM', title: 'Jednotky a základní převody jednotek… · 4. roč., 2. díl, s. 37' }
  },
  '7-1': {
    intro: '🐙 Kraken se vynořil z hloubky, kde se počítá na miliony. „Přečteš tak velké číslo?“ Nauč se čísla do 1 000 000.',
    sections: [
      { title: 'Od tisíce k milionu', body: '1 000 = tisíc\n10 000 = deset tisíc\n100 000 = sto tisíc\n1 000 000 = jeden milion = 1 000 tisíc.' },
      { title: 'Zápis velkých čísel', body: 'Velká čísla píšeme s mezerou po každých třech cifrách zprava: 345 678 (tři sta čtyřicet pět tisíc šest set sedmdesát osm).' },
      { title: 'Velká čísla čti po trojicích', p: [
        'Mezery rozdělují číslo na trojice a každá trojice má své jméno: 345 678 přečteš jako „tři sta čtyřicet pět tisíc — šest set sedmdesát osm“. Nejdřív si číslo rozděl očima, teprve pak čti. Milion je tisíc tisíců, tedy 1 000 000.',
        DIA.trojice('345 678')
      ] }
    ],
    formulas: ['1 000 000 = 1 000 × 1 000 = milion'],
    examples: [
      { q: 'Jak zapíšeme: dvě stě třicet tisíc šest set deset?',
        s: [
          'Rozdělím si to na tisíce a zbytek: dvě stě třicet tisíc a šest set deset.',
          '230 tisíc = 230, za tím patří tři místa pro stovky, desítky a jednotky: 610.',
          'Výsledek: 230 610.'
        ] },
      { q: 'Kolik tisíců je v čísle 405 000?',
        s: [
          'Poslední tři číslice jsou pod tisícem → zakryji je.',
          'Zbyde 405.',
          'Výsledek: 405 tisíc.'
        ] },
    ],
    mistakes: [
      { wrong: 'dvě stě třicet tisíc šest set deset = 23 610', right: 'dvě stě třicet tisíc šest set deset = 230 610', why: 'Ve „dvě stě třicet tisíc“ musí být tři cifry tisíců (230), pak tři cifry pro stovky/desítky/jednotky. Chybějící nula zmenší číslo desetkrát.' },
      { wrong: '405 000 čteme „čtyřicet pět tisíc“', right: '405 000 čteme „čtyři sta pět tisíc“', why: 'Nula uprostřed (405) drží místo desítek tisíc — nesmí se přeskočit při čtení.' },
      { wrong: 'Velké číslo píšeme takhle: 405000', right: 'Velké číslo píšeme takhle: 405 000', why: 'Mezera po trojicích zprava usnadní čtení a brání záměně řádů.' },
    ],
    video: { id: 'R8jHl3Tt-EU', title: 'Vyvození číselného oboru 0–1 000 000 · 4. roč., 2. díl, s. 4' }
  },
  '7-2': {
    intro: '🌪️ Bouřka žene vlny po statisících. „Sečti je, než tě smetou!“ Opakování sčítání a odčítání velkých čísel.',
    sections: [
      { title: 'Postup je stejný jako pro menší čísla', body: 'Sčítáme a odčítáme stejně jako u menších čísel — pod sebou, zprava. Jenom máme více sloupců. Dávat pozor na přenosy!' },
      { title: 'Víc sloupců, stejný postup', body: 'Sčítání a odčítání velkých čísel se od menších liší jen počtem sloupců — postup je úplně stejný. Když čísla končí nulami, můžeš je na chvíli odmyslet: 600 000 − 245 000 spočítej jako 600 − 245 = 355 a nuly vrať. Hlídej si přenosy, těch je u dlouhých čísel víc.' }
    ],
    formulas: ['256 780 + 143 220 = 400 000', '500 000 − 123 456 = 376 544'],
    examples: [
      { q: '345 000 + 78 500 = ?',
        s: [
          'Sčítám pod sebou zprava. Jednotky i desítky jsou nuly, stovky: 0 + 5 = 5.',
          'Tisíce: 5 + 8 = 13 → píšu 3, přenáším 1. Desetitisíce: 4 + 7 + 1 = 12 → píšu 2, přenáším 1.',
          'Statisíce: 3 + 1 = 4. Výsledek: 423 500.'
        ] },
      { q: '600 000 − 245 000 = ?',
        s: [
          'Obě čísla končí třemi nulami → na chvíli je odmyslím a počítám v tisících.',
          '600 − 245 = 355.',
          'Nuly vrátím zpátky. Výsledek: 355 000.'
        ] },
    ],
    mistakes: [
      { wrong: '345 000 + 78 500 = 1 130 000', right: '345 000 + 78 500 = 423 500', why: 'Čísla s různým počtem cifer se musí zarovnat zprava, jinak sčítáme špatné řády.' },
      { wrong: '600 000 − 245 000 = 445 000', right: '600 000 − 245 000 = 355 000', why: 'Postupné půjčování přes nuly. Kontrola: 355 000 + 245 000 = 600 000 ✓.' },
    ],
    video: { id: 'C_WBLKg35OU', title: 'Kombinované početní operace – se závorkami i… · 4. roč., 2. díl, s. 34' }
  },
  '7-3': {
    intro: '👑 Mořský vládce čeká na dně. „Ukaž mi všechno, co ses naučil.“ Finální přehled celého 4. ročníku.',
    sections: [
      { title: 'Přehled 4. ročníku', body: 'V 4. ročníku jsme se naučili: počítat do 10 000 a dál do 1 000 000, násobilku a dělení, obvody a obsahy, jednotky délky, hmotnosti a času.' },
      { title: 'Na co si dát pozor v závěru', body: 'Nejčastější chyby ročníku: zapomenutý přenos, špatné zarovnání pod sebou, zbytek větší než dělitel, smíchané jednotky v jednom příkladu a rovnítko místo ≈ u zaokrouhlení. U obsahu nezapomeň na cm². Když si na tohle dáš pozor, projdeš.' }
    ],
    formulas: [],
    examples: [
      { q: 'Zaokrouhli 456 789 na tisíce.',
        s: [
          'Zaokrouhluji na tisíce → rozhodují stovky: 7.',
          '7 je 5 nebo víc → jdu nahoru: ze 456 tisíc se stane 457 tisíc.',
          'Výsledek: 456 789 ≈ 457 000.'
        ] },
      { q: 'Obdélníková zahrada 25 m × 8 m — obvod a obsah?',
        s: [
          'Obvod: O = 2 × (25 + 8) = 2 × 33 = 66 m.',
          'Obsah: S = 25 × 8 = 200 m².',
          'Výsledek: plot kolem zahrady měří 66 m a plocha je 200 m².'
        ] },
    ],
    mistakes: [
      { wrong: '456 789 na tisíce = 456 000', right: '456 789 na tisíce = 457 000', why: 'Při zaokrouhlení na tisíce rozhoduje cifra stovek (7 ≥ 5) → nahoru.' },
      { wrong: 'Zahrada má obvod 66 m a obsah 200 m', right: 'Zahrada má obvod 66 m a obsah 200 m²', why: 'Obvod je délka (m), obsah je plocha (m²) — jednotky se liší, i vzorce.' },
    ],
    video: null
  }
};
