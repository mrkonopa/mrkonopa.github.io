/* ═════════════════════════════════════════════════════════════════════
   RPG MATEMATIKA — portréty hrdinů na kartách hubu  (window.RPGHeroPortrait)

   REFERENČNÍ MODUL k převzetí do repa jako projects/rpg-hero-portraits.js.
   Vanilla, žádné závislosti, žádný build step — stejně jako rpg-icons.js.

   ── Proč to takhle ───────────────────────────────────────────────────
   Sedm ročníků NENÍ sedm kreseb. Sdílí se jedno tělo (16×29 znaků);
   mění se jen:
     • první tři řádky   → pokrývka hlavy podle tématu ročníku
     • sloupce 16–19     → předmět v ruce
     • paleta            → čtyřtónový ramp barev světa
   Držíme tím velikost souboru dole a vzhled konzistentní. Stejný princip
   používají stávající sprite enginy rpg-sprites-3..9.js.

   ── Znaky mřížky ─────────────────────────────────────────────────────
     .  průhledné
     K  obrys (tmavý)          G g  bota tmavá / světlá
     1 2 3 4  ramp těla        W w  čepel / papír, světlá / tmavá
        (stín → základ →       Y y  zlatý detail / jeho stín
         světlo → hrana)
     A  accent světa           a  tmavý tón světa
     e  světlý tón světa       R  obrysové světlo (rim light)

   KAŽDÝ znak v mřížce musí existovat v paletě. Chybějící znak se vykreslí
   magentou #f0f — je to záměrný signál chyby, ne dekorace. Hlídej testem.

   ── Použití ──────────────────────────────────────────────────────────
     <script src="rpg-hero-portraits.js"></script>
     const P = RPGHeroPortrait;
     P.paint(canvas, P.grid('g7'), P.palette('g7'));            // hrdina
     P.paint(canvas, P.BOSS, P.palette('g7'), {silhouette:true}); // nerozehráno
     P.paint(canvas, P.grid('g9'), P.palette('g9'), {shadow:false}); // avatar
     P.paint(canvas, P.grid('avatar'), P.palette('avatar', 'skin-red'), {shadow:false}); // avatar v zapnutém skinu z obchodu

   Statické. Žádná animace, žádný requestAnimationFrame — hub je rozcestník
   a musí být okamžitě čitelný i na školním Chromebooku.
   ═════════════════════════════════════════════════════════════════════ */

window.RPGHeroPortrait = (function () {
  'use strict';

  /* ── sdílené tělo, 16 sloupců × 29 řádků ─────────────────────────────
     Řádky 0–2 přepisuje pokrývka hlavy (HEADS), takže tu jsou prázdné. */
  var BODY = [
    '................', '................', '................',
    '.....K443333321R', '.....K443333321R', '.....KaaAAAAAAaR',
    '.....KaAeeeeAAaR', '.....KaaAAAAAAaR', '.....K443333321R',
    '......K4433321R.', '.......KK333KR..', '......KK22222KR.',
    '...KKKK2222222KR', '..KgggK2222222KR', '..Kg4gK2Y2Y2K4gR',
    '..Kg4gK2222222gR', '..KKgK42222224gR', '...KKK42222224gR',
    '....K4222YYY221R', '....K4222122221R', '....K4222K22221R',
    '....K4222K22221R', '....K1222K22221R', '....KG22K.K222GR',
    '....KG22K.K222GR', '....KG11K.K111GR', '...KKGGK..KGGKR.',
    '..KGGGGK..KGGGGR', '..KKKKKK..KKKKKR'
  ];

  /* ── pokrývky hlavy = téma ročníku (řádky 0–2) ─────────────────────── */
  var HEADS = {
    leaf:   ['.......KAAK.....', '......KAeeAK....', '......KK4444KK..'],  // listová čapka
    pirate: ['.......KYK......', '....KK3333KK....', '...K33333333K...'],  // šátek
    horns:  ['.....A.....A....', '.....KA...AK....', '......KK4444KK..'],  // rohy
    dome:   ['.......KKKK.....', '.....KKeeeeKK...', '....KKe4444eKK..'],  // helma
    hat:    ['.......K44K.....', '......K3333K....', '...KK33333333KK.'],  // klobouk
    board:  ['................', '..KKKKKKKKKKKK..', '..KYYYYYYYYYYK..'],  // talár
    hood:   ['........KAK.....', '.......KA4AK....', '......KK4444KK..']   // kápě
  };

  /* ── předměty v ruce, sloupce 16–19 (4 znaky na řádek) ─────────────── */
  function rod(fill, tip) {                       // hůl / maják / žezlo
    var o = { 5: '..' + tip + '.', 6: '.' + tip + 'e' + tip, 7: '..' + tip + '.',
              8: '..K.', 14: 'KY' + fill + 'K' };
    for (var r = 9; r <= 16; r++) if (!o[r]) o[r] = '.K' + fill + 'K';
    return o;
  }

  var PROPS = (function () {
    var sword = { 3: '..W.', 14: 'KYYY', 15: '.gyg', 16: '.KgK' };
    for (var r = 4; r <= 13; r++) sword[r] = '.KWw';

    var torch = { 4: '..Y.', 5: '.YAY', 6: '.YeY', 7: '.YAY', 8: '..Y.', 9: '..K.', 14: 'KY3K' };
    for (var t = 10; t <= 17; t++) if (!torch[t]) torch[t] = '.K3K';

    return {
      sword:  sword,
      wand:   rod('3', 'A'),
      beacon: rod('4', 'A'),
      torch:  torch,
      scroll: { 11: '..KK', 12: '.KWW', 13: '.KWw', 14: 'KYWw',
                15: '.KWw', 16: '.KWW', 17: '..KK' }
    };
  })();

  /* ── silueta bosse pro nerozehranou kartu, 20×24 ───────────────────── */
  var BOSS = [
    '......KKKKKKKR......', '.....K33444433R.....', '....K3444444443R....',
    '....K3KKKKKKKK3R....', 'KKK.K3KaAAAAaK3R....', 'KggK.K3KAeeeeAK3R...',
    'KggKKK3KaAAAAaK3R...', 'Kgg4333KKKKKKK3R....', 'KggA33333333333R....',
    'KKK333311113333R....', '...K3333KKKK3333R...', '..K33333333333KR....',
    '.K3333KKKKKK3333R...', '.K333K111111K333R...', '.K333K1aAAa1K333R...',
    '.K333K111111K333R...', '.K3333333333333R....', '..KK3333333333KR....',
    '....K333KK333KR.....', '....K33K..K33KR.....', '....K11K..K11KR.....',
    '...KKGGK..KGGKKR....', '...KGGGK..KGGGKR....', '...KKKKK..KKKKKR....'
  ];

  /* ── mřížky hrdinů: DOSLOVNÁ KOPIE z rpg-sprites-3..9.js ─────────────
     Portrét na kartě musí být tatáž postava jako v aréně. Dřív se skládal
     ze sdíleného BODY + pokrývky hlavy, takže všech sedm ročníků mělo
     stejné tělo a lišila se jen barva — přesně to, co Vojta na spritech
     odmítl. Teď se kreslí SKUTEČNÁ arénová mřížka.

     Je to kopie, ne odkaz: hub je rozcestník a načítat kvůli portrétům
     ~146 kB sprite modulů by ho zbytečně zpomalilo. Že se kopie nerozejde
     s originálem, hlídá tests/rpg-portrait-sync.test.cjs — porovnává
     mřížky i palety znak po znaku. */
  var HERO_ART = {
    g3: {
      grid: [
        '..........KAK.......',
        '.........KaAK.......',
        '........K4aK........',
        '.......K43K.........',
        '......K443K.........',
        '.....K4443K.........',
        '....K44443K.........',
        '....K444432K........',
        '....O444444K........',
        '....O4K44K4K.....A..',
        '.....K4444K.....AaA.',
        '.....K1111K......A..',
        '...KAA4443AAK...KyK.',
        '....O44444432KGGKyK.',
        '....O4444432K...KyK.',
        '....O4YYYY43K...KyK.',
        '....O4444432K...KyK.',
        '....O4444432K...KyK.',
        '....O4444432K...KyK.',
        '...O443A44443K..KyK.',
        '...K444444432K..KyK.',
        '...K.4K.4K.4K...KyK.',
        '.....K4K.K4K........',
        '.....K4K.K4K........',
        '.....K4K.K4K........',
        '....KGGK.KGGK.......',
        '....KGgK.KGgK.......',
        '....KKKK.KKKK.......',
        '....................'
      ],
      hd: [
        '....................KKAAKK..............',
        '...................KaaAAAK..............',
        '...................KaaAAAK..............',
        '.................KK4aaAAK...............',
        '.................KA4aaAKK...............',
        '...............KK444aaK.................',
        '...............KA433aaK.................',
        '.............KK444333K..................',
        '.............KA444333K..................',
        '...........KK44444333K..................',
        '...........KA44444333K..................',
        '.........KK4444444333K..................',
        '.........KA4444444333K..................',
        '........KA444444443322K.................',
        '........KA444444443322K.................',
        '........KO4444444433222K................',
        '........OO4444444444444K................',
        '........OO44KK4444KK444K..........KK....',
        '........OO44WK4444WK444K.........KAeK...',
        '.........O44KK4444KK44K........KK.KAK.KK',
        '.........KAa444444444aK.......KAeKKaKKeK',
        '..........KA44KKKK444K........KaAAKaKAAK',
        '..........K1111111111K.........KKaAaAaK.',
        '.........KAA11111111AAK.........KKKKK...',
        '......KKAAAA44444433AAAAK......KAAAAaK..',
        '......KAAAAA44444433AAAA2KKKKKKKAKKKaK..',
        '.......KOO44444444444433223333YKAAAAaK..',
        '........OO44444444444433222222YKaKKKaK..',
        '........OO4444444444332222KKKKKKaaaaaK..',
        '........OO444444444433222K......KKKKK...',
        '........OO44YYYYyyYY44333K.......KyYK...',
        '........OO44YYYYyyYY44333K.......KyYK...',
        '........OO444444444433222K.......KyYK...',
        '........OO444444444433222K.......KyYK...',
        '........OO444444444433222K.......KyYK...',
        '........OO444444444433222K.......KyYK...',
        '........OO444444444433222K.......KyYK...',
        '........OO444444444433222K.......KyYK...',
        '.......O44444444444444433322K....KyYK...',
        '......OO44444444444444433322K....KyYK...',
        '......K44444444444444443322K.....KyYK...',
        '......K44K44K44K44K44K33K22K.....KyYK...',
        '.......KK.KK.KK.KK.KK.KK.KK......KyYK...',
        '...........K443K..K443K..........KKKK...',
        '...........K443K..K443K.................',
        '...........K443K..K443K.................',
        '...........K443K..K443K.................',
        '...........K443K..K443K.................',
        '...........K443K..K443K.................',
        '.........KGGGGGK..KGGGGGK...............',
        '.........KGGGGGK..KGGGGGK...............',
        '........KGGGGGGK..KGGGGGGK..............',
        '........KGGGgggK..KGGGgggK..............',
        '........KGGGgggK..KGGGgggK..............',
        '........KKGGggKK..KKGGggKK..............',
        '.........KKKKKK....KKKKKK...............',
        '........................................',
        '........................................'
      ],
      pal: { K: '#05070c', 1: '#10240f', 2: '#1e4520', 3: '#2f6b33', 4: '#5da85c', A: '#a9f08a', a: '#6fc24a', e: '#d8ffcf', W: '#eef4ff', w: '#93a1bd', Y: '#f4d03f', y: '#9a7a12', G: '#3d465e', g: '#8b98b5' }
    },
    g4: {
      grid: [
        '.......K44K.........',
        '......K44443K.......',
        '.KKK444444444KKK....',
        '...K33333333K.......',
        '....K444443K........',
        '....K4K4K43K........',
        '.....K4443K.........',
        '.....K1111K.........',
        '....K444443K........',
        '...K4A4444A43K......',
        '...O444444443K......',
        '...O444Y44443K......',
        '...O444444443K......',
        '..O4444444443KGG.KK.',
        '.OA4444444444AK.K..K',
        '..O4YYYY44443K..KYYK',
        '..O44444444443K.KeeK',
        '..O44444444443K.KeeK',
        '..O44444444443K.KYYK',
        '..K44444444443K..KK.',
        '..K44444444443K.....',
        '..K43K.K4K.K43K.....',
        '..K3K..K4K..K3K.....',
        '.......K4K..........',
        '.......K4K..........',
        '......KGGGK.........',
        '......KGgGK.........',
        '......KKKKK.........',
        '....................'
      ],
      hd: [
        '..............KKKKKKKK..................',
        '.............KAAAAAAAAK.................',
        '.............KA44444443KK...............',
        '...........KK44444444433AKK.............',
        '..KKKKKKKKKAA444444444444AAKKKKK........',
        '..KKKKKAAAA4444444444444433KKKKK........',
        '.....KK333333333333333334KK.............',
        '.......K3333333333333333K...............',
        '.......K34444444444K3333K...............',
        '........KA44444444K4333K................',
        '........KA44WK44WK44333K................',
        '.........KA4KK44KK4433K.................',
        '.........KA44444443333K.................',
        '..........KA44KK44333K..................',
        '..........K1111111111K..................',
        '.........KA41111111133K.................',
        '.........KA44444444433K.................',
        '.......KK44444444444334KK...............',
        '.......KA4AA44444444AA4A3KK.............',
        '......KO44AA44444444AA44333K............',
        '......OO4444444444444444333K............',
        '......OO4444444444444444333K.....KKKKK..',
        '......OO444444YY44444444333KKKK.KAAAAaK.',
        '......OO444444YY444444443333333YKAKKKaK.',
        '......OO44444444444444443333333YKAAAAaK.',
        '.....KOO44444444444444443332222YKaKKKaK.',
        '.....O444444444444444444333KKKKKKaaaaaK.',
        '...KOO44444444444444444433AK.....KKKKK..',
        '..OOAA44444444444444444444AAK.....K..K..',
        '..OOAA44444444444444444444AK....KYYYYYYK',
        '...KOO44YYYyyYYY4444444433AK....KyyyyyyK',
        '....OO44YYYyyYYY44444444333K....KWeYYeeK',
        '....OO44444444444444444444333K..KeeYYeeK',
        '....OO44444444444444444444333K..KeeYYeeK',
        '....OO44444444444444444444333K..KeeYYeeK',
        '....OO44444444444444444444333K..KeeYYeeK',
        '....OO44444444444444444444333K..KYYYYYYK',
        '....OO44444444444444444444333K..KyyyyyyK',
        '....KA44444444444444444444333K...KKKKKK.',
        '....KA44444444444444444444333K..........',
        '....KA44444433444444334444333K..........',
        '....KA444443KK444444KK3444333K..........',
        '....KA44334K..KA444K..KA44333K..........',
        '....KA4433K...KA444K...KA4333K..........',
        '....K3333KK...KA444K...KK3333K..........',
        '.....KKKK.....KA444K.....KKKK...........',
        '..............KA444K....................',
        '..............KA444K....................',
        '..............KA444K....................',
        '.............KGG44GGK...................',
        '.............KGGGGGGK...................',
        '............KGGGGGGGGK..................',
        '............KGGGggGGGK..................',
        '............KGGGggGGGK..................',
        '............KKGGggGGKK..................',
        '.............KKKKKKKK...................',
        '........................................',
        '........................................'
      ],
      pal: { K: '#05070c', 1: '#0e2438', 2: '#173e5c', 3: '#255e85', 4: '#4e97c4', A: '#8fd9ff', a: '#4ab0e0', e: '#d6f3ff', W: '#eef4ff', w: '#93a1bd', Y: '#f4d03f', y: '#9a7a12', G: '#3d465e', g: '#8b98b5' }
    },
    g5: {
      grid: [
        '....Y......Y........',
        '...KYK....KYK.......',
        '...KY4AAAA4YK.......',
        '...K4AA44433K.......',
        '...KYYYYYYYYK.......',
        '...K4AWAAWA3K.......',
        '...K4AKAAKA3K.......',
        '...K4aAAAAa3K.......',
        '...K4KAAAAK3K.......',
        '...K4AKKKKA3K.......',
        '....KYYYYYYK........',
        '..KAA44444AAK....KK.',
        '...O44YY4443K...KAAK',
        '...O444444443KGGKAYK',
        '...O444444443KGGKAYK',
        '...O44444443K...KAAK',
        '..O4YYYYYY443K...KK.',
        '..O4111111443K......',
        '..K4444444443K......',
        '..K3444444443K......',
        '...K443KK344K.......',
        '...K443KK344K.......',
        '...K4YYKKYY4K.......',
        '...K443KK344K.......',
        '..KGGGGKKGGGGK......',
        '..KGgGGKKGGgGK......',
        '..KGGGGKKGGGGK......',
        '..KKKKKKKKKKKK......',
        '....................'
      ],
      hd: [
        '......KK................KK..............',
        '......KYK..............KYK..............',
        '......KYYK............KYYK..............',
        '.......KYyKKKKKKKKKKKKyYK...............',
        '.......KYYAAA444444433YYK...............',
        '.......K44AA444444443332K...............',
        '.......K4A44444444444333K...............',
        '.......K3333333333333333K...............',
        '.......KYYYYYYYYYYYYYYYyK...............',
        '.......KyyyyyyyyyyyyyyyyK...............',
        '.......K44AAAAAAAAAAAA33K...............',
        '.......K44AAKKAAAAKKAA33K...............',
        '.......K44AAWKAAAAWKAA33K...............',
        '.......K44AAKKAAAAKKAA33K...............',
        '.......K44AAAAAAAAAAAA33K...............',
        '.......K44aaAAAAAAAAaa33K...............',
        '.......K44AKAAAAAAAAKA33K...............',
        '.......K44AAK111111KAA33K...............',
        '.......K44AAAKKKKKKAAA33K...............',
        '.......K44AAAAAAAAAAAA33K...............',
        '........KYYYYYYYYYYYYYYK................',
        '........KyyyyyyyyyyyyyyK................',
        '.....KAAAA4444444444A443K.........KKKK..',
        '....KAAAAa4444444444A4433K...KKK.KAAAAK.',
        '......O4A444YWYY44444433K...KKAAKAAAAAaK',
        '......O4A444yYYy44444433KKKKKAAAaKAAAAaK',
        '......O4A4444444444444443443YKAAaKAAYYaK',
        '......O4A4444444444444443443YKAAaKAAYYaK',
        '......O4A4444444444444443443YKAAaKAAYYaK',
        '......O4A4444444444444443443YKAAaKAAYYaK',
        '......O4A444444444444433KKKKKKaaaKAAAaaK',
        '......O4A444444444444433K....KKKKaAAaaaK',
        '....O444YYYYyWWyYYYY444433K......KaaaaK.',
        '....O444yyyyywwyyyyy444433K.......KKKK..',
        '....O444111111111111444433K.............',
        '....O444222222222222444433K.............',
        '....K4A4444444444444444433K.............',
        '....K444444444444444444433K.............',
        '....K344444444444444444433K.............',
        '....K333333333333333333333K.............',
        '.......KA44443K..KA44443K...............',
        '.......KA44443K..KA44443K...............',
        '.......KA44443K..KA44443K...............',
        '.......KA44443K..KA44443K...............',
        '.......KA4YYYyK..KA4YYYyK...............',
        '.......KA4yyy3K..KA4yyy3K...............',
        '.......KA44443K..KA44443K...............',
        '.......KA44443K..KA44443K...............',
        '.....KgggggggGK..KgggggggGK.............',
        '.....KGGGGGGGGK..KGGGGGGGGK.............',
        '.....KGwGGGGGGK..KGwGGGGGGK.............',
        '.....KGGGGGGGGK..KGGGGGGGGK.............',
        '.....KGGGGGGGGK..KGGGGGGGGK.............',
        '.....KGGGGGGGGK..KGGGGGGGGK.............',
        '.....KGGGGGGGGKKKKGGGGGGGGK.............',
        '.....KKKKKKKKKKKKKKKKKKKKKK.............',
        '........................................',
        '........................................'
      ],
      pal: { K: '#05070c', 1: '#2b1013', 2: '#4d1f22', 3: '#743430', 4: '#e25132', A: '#ff9a86', a: '#e0584a', e: '#ffd9d3', W: '#eef4ff', w: '#93a1bd', Y: '#f4d03f', y: '#9a7a12', G: '#3d465e', g: '#8b98b5' }
    },
    g6: {
      grid: [
        '.......OAO..........',
        '......O4A4O.........',
        '....OO444444OO......',
        '...O4444444444O.....',
        '..O444444444444.OAO.',
        '..O4eeeeeeee4O..OeO.',
        '..O4eAaAAaAe4O..OAO.',
        '..O4eeeeeeee4O..KwK.',
        '..O444444444K...KwK.',
        '...K11111111K...KwK.',
        'OGGG44444444GGGKKwK.',
        'OGgG4444444GGgGKKwK.',
        '.O44444444444K..KwK.',
        '.O4AAAAAAAA32KGGKwK.',
        '.O4AeeeeeeA32K..KwK.',
        '.O4YYYYYYYY32K..KYK.',
        '.O44444444432K......',
        '.K2444444442K.......',
        '..K33333333333K.....',
        '..K3333K.K3333K.....',
        '..O4332K.O4332K.....',
        '..O4332K.O4332K.....',
        '..O4322K.O4322K.....',
        '..K3322K.K3322K.....',
        '..KGGGGK.KGGGGK.....',
        '..KgGGGK.KgGGGK.....',
        '..KGGGGK.KGGGGK.....',
        '..KKKKKK.KKKKKK.....',
        '....................'
      ],
      hd: [
        '..............OOAAOO....................',
        '.............KOOAAOOK...................',
        '.............O44AA44O...................',
        '...........KOO44AA44OOK.................',
        '.........OOO4444444444AKOOO.............',
        '.......KOOOO44444444444AOOOOK...........',
        '.......O44444444444444444444O...........',
        '.....KOO44444444444444444444OO..........',
        '.....O44444444444444444444444K...OAAO...',
        '....OO4444444444444444444444K...OOAAOO..',
        '....OO44eeeeeeeeeeeeeeee44OOK...OOeeOO..',
        '....OO44eeeeeeeeeeeeeeee44OO....OOeeOO..',
        '....OO44eeAAaaAAAAaaAAee44OO....OOAAOO..',
        '....OO44eeAAaaAAAAaaAAee44OO....OOAAOO..',
        '....OO44eeeeeeeeeeeeeeee44OO....KwwwOK..',
        '....OO44eeeeeeeeeeeeeeee44O.....KwwwwK..',
        '....OO44444444444444444444K.....KwwwwK..',
        '.....O4444444444444444444K......KwwwwK..',
        '......K111111111111111111K......KwwwwK..',
        '......KG1111111111111111GGK....KKwwwwK..',
        'OOGGGGGG4444444444444444GGGGGGKKKwwwwK..',
        'OOGGGGGG4444444444444444GGGGGGGKKwwwwK..',
        'OOGGggGG44444444444444GGGGggGGGKKwwwwK..',
        'OOGGggGG44444444444444GGGGggGGKKKKKKKK..',
        '.KOO4444444444444444444444gK...KggggGK..',
        '..OO44444444444444444444444KKKKKgKKKGK..',
        '..OO44AAAAAAAAAAAAAAAA332223333KggggGK..',
        '..OO44AAAAAAAAAAAAAAAA332222222KGKKKGK..',
        '..OO44AAeeeeeeeeeeeeAA33222KKKKKGGGGGK..',
        '..OO44AAeeeeeeeeeeeeAA33222K....KKKKKK..',
        '..OO44YYYYYYYYYYYYYYYY33222K....KYYYYK..',
        '..OO44YYYYYYYYYYYYYYYY33222K.....KYYK...',
        '..OO44444444444444444433222K............',
        '..OO4444444444444444443322K.............',
        '..K2224444444444444444222K..............',
        '...K224444444444444444223K..............',
        '...K2333333333333333333333KKK...........',
        '....K33333333333KK33333333333K..........',
        '....K3333333333K..K3333333333K..........',
        '....KO333333333K..KO333333333K..........',
        '....OO443333222K..OO443333222K..........',
        '....OO443333222K..OO443333222K..........',
        '....OO443333222K..OO443333222K..........',
        '....OO443333222K..OO443333222K..........',
        '....OO443322222K..OO443322222K..........',
        '....OO443322222K..OO443322222K..........',
        '....K3333322222K..K3333322222K..........',
        '....K3333322222K..K3333322222K..........',
        '....KGGGGGGGGGGK..KGGGGGGGGGGK..........',
        '....KGGGGGGGGGGK..KGGGGGGGGGGK..........',
        '....KgggGGGGGGGK..KgggGGGGGGGK..........',
        '....KgggGGGGGGGK..KgggGGGGGGGK..........',
        '....KGGGGGGGGGGK..KGGGGGGGGGGK..........',
        '....KGGGGGGGGGGK..KGGGGGGGGGGK..........',
        '....KKGGGGGGGGKK..KKGGGGGGGGKK..........',
        '.....KKKKKKKKKK....KKKKKKKKKK...........',
        '........................................',
        '........................................'
      ],
      pal: { K: '#05070c', 1: '#141c40', 2: '#243070', 3: '#3a4d9e', 4: '#6f89d8', A: '#5dc8f0', a: '#1d5d77', e: '#dff5ff', W: '#eef4ff', w: '#93a1bd', Y: '#f4d03f', y: '#9a7a12', G: '#3d465e', g: '#8b98b5' }
    },
    g7: {
      grid: [
        '.......K44K.........',
        '......K3333K........',
        '...KKKKKKKKKK.......',
        '...K33333333K....A..',
        '...KK444444KK...AeA.',
        '....O44444K.....AYA.',
        '....O4eAAe4K....YAY.',
        '....O44444K......Y..',
        '.....K444K......KwK.',
        '.....K111K......KwK.',
        '...O44444444K...KwK.',
        '..O4w4444444K...KwK.',
        '..O43w333332K...KwK.',
        '..O433w3332KGGGGKwK.',
        '..O4333w332KgG..KwK.',
        '..O4YYYYYYY2KGG.KYK.',
        '..O43333332K........',
        '..K23333322K........',
        '...K3333333K........',
        '...K333K.K333K......',
        '...O433K.O433K......',
        '...O433K.O433K......',
        '...OG3GK.OG3GK......',
        '...KGGGK.KGGGK......',
        '...KgGGK.KgGGK......',
        '...KGGGK.KGGGK......',
        '...KGGGK.KGGGK......',
        '...KKKKK.KKKKK......',
        '....................'
      ],
      hd: [
        '..............KKKKKKKK..................',
        '.............K33AAAA33K.................',
        '.............K33333333K.................',
        '...........KK3333333333KK...............',
        '.......KKKKKKKKKKKKKKKKKK...............',
        '......KK333333KKKKKKKK33KK..............',
        '......K333333333333333333K........AA....',
        '......K333333333333333333K.......KAAK...',
        '......KK3444444444444433KK.......AeeA...',
        '.......KOO444444444444KKK.......AAeeAA..',
        '.......KOO44444444444K..........AAYYAA..',
        '........OO44444444444K..........AAYYAA..',
        '........OO44eKAAAAeK44KK........YYAAYY..',
        '........OO44eKAAAAeK43AK.........YAAY...',
        '........OO44444444444KK...........YY....',
        '.........O4444KK4444K.............YY....',
        '.........KA444444444K............KwwK...',
        '..........KA4444444K............KwwwwK..',
        '..........K11111111K............KwwwwK..',
        '.........KA411111144K...........KwwwwK..',
        '.......OKA4444444444AKKKK.......KwwwwK..',
        '.....KOOA444444444444AAAAK......KwwwwK..',
        '.....O44ww444444444444444K......KwwwwK..',
        '....OO44ww444444444444444K......KKKKKK..',
        '....OO4433ww3333333333222K.....K44443K..',
        '....OO4433ww3333333333222KKKKKKK4KKK3K..',
        '....OO443333ww33333322222333333K44443K..',
        '....OO443333ww33333322222222222K3KKK3K..',
        '....OO44333333ww333322222KKKKKKK33333K..',
        '....OO44333333ww333322222K......KKKKKK..',
        '....OO44YYYYYYYYYYYYYY222K......KYYYYK..',
        '....OO44YYYYYYYYYYYYYY222K.......KYYK...',
        '....OO443333333333332222K...............',
        '....OO44333333333333222K................',
        '....K222333333333322222K................',
        '.....K22333333333322222K................',
        '.....K23333333333333333K................',
        '......K333333333KK333333K...............',
        '......K33333333K..K333333KK.............',
        '......KO3333333K..KO3333333K............',
        '......OO4433333K..OO4433333K............',
        '......OO4433333K..OO4433333K............',
        '......OO4433333K..OO4433333K............',
        '......OO4433333K..OO4433333K............',
        '......OOGG33GGGK..OOGG33GGGK............',
        '......OOGG33GGGK..OOGG33GGGK............',
        '......KGGGGGGGGK..KGGGGGGGGK............',
        '......KGGGGGGGGK..KGGGGGGGGK............',
        '......KgggGGGGGK..KgggGGGGGK............',
        '......KgggGGGGGK..KgggGGGGGK............',
        '......KGGGGGGGGK..KGGGGGGGGK............',
        '......KGGGGGGGGK..KGGGGGGGGK............',
        '......KGGGGGGGGK..KGGGGGGGGK............',
        '......KGGGGGGGGK..KGGGGGGGGK............',
        '......KKGGGGGGKK..KKGGGGGGKK............',
        '.......KKKKKKKK....KKKKKKKK.............',
        '........................................',
        '........................................'
      ],
      pal: { K: '#05070c', 1: '#2b1d0c', 2: '#4c3419', 3: '#715228', 4: '#ab834a', A: '#f2c14e', a: '#7a5a12', e: '#fff2cf', W: '#eef4ff', w: '#93a1bd', Y: '#f4d03f', y: '#9a7a12', G: '#3d465e', g: '#8b98b5' }
    },
    g8: {
      grid: [
        '......K44K..........',
        '.....K3333K.........',
        '....K433334K........',
        '....O43ee34K........',
        '....O4eAAe4K........',
        '....O43ee34K........',
        '....K433334K........',
        '....K4444K..........',
        '...K444444K.........',
        '..K444444442K.......',
        '..O44YY44432K.......',
        '..O444444432K.......',
        '...K33333332K....KK.',
        '..O4333333332KGGKWW.',
        '..O4333333332K..KWw.',
        '.O433333333332K.KWw.',
        '.O43333333332K..KWW.',
        '.O433333333332K..KK.',
        '.O433333333332K.....',
        'O43333333333332K....',
        'O43333333333332K....',
        'K22222222222222K....',
        '...K433K.K433K......',
        '...O433K.O433K......',
        '...O432K.O432K......',
        '...KGGGK.KGGGK......',
        '...KgGGK.KgGGK......',
        '...KKKKK.KKKKK......',
        '....................'
      ],
      hd: [
        '............KKKKKKKK....................',
        '...........K33AAAA33K...................',
        '...........K33333333K...................',
        '.........KK4333333334KK.................',
        '.........KA4333333334AK.................',
        '........KO4433333333444K................',
        '........OO4433eeee33444K................',
        '........OO4433eeee33444K................',
        '........OO44eeAAAAee444K................',
        '........OO44eeAAAAee444K................',
        '........OO4433eeee33444K................',
        '........OO4433eeee33444K................',
        '........KA4433333333333K................',
        '........KA4433333333KKK.................',
        '........KA444444443K....................',
        '.......KA4444444444K....................',
        '.......KA44444444444K...................',
        '.....KK4444444444444AKK.................',
        '.....KA44444444444444A2KK...............',
        '....KO4444444444444444222K..............',
        '....OO4444YYYY44444433222K..............',
        '....OO4444YYYY44444433222K..............',
        '....OO4444444444444433222K..............',
        '.....O4444444444444433222K..............',
        '......K333333333333333222K........KKKK..',
        '......KA333333333333332222K.KKKKKKKKKKK.',
        '.....O443333333333333333222KeeeeAKWWWWK.',
        '....OO443333333333333333222KeKKKAKWWWWK.',
        '....OO443333333333333333222KeeeeAKWWggK.',
        '...KOO443333333333333333222KAKKKAKWWggK.',
        '...O44333333333333333333332KAAAAAKWWggK.',
        '..OO443333333333333333333322KKKKKKWWggK.',
        '..OO44333333333333333333222K....KKWWWWK.',
        '..OO44333333333333333333222K....KKWWWWK.',
        '..OO443333333333333333333322K....KKKKKK.',
        '..OO4433333333333333333333222K....KKKK..',
        '..OO4433333333333333333333222K..........',
        '.KOO44333333333333333333332222K.........',
        'OO4433333333333333333333333322K.........',
        'OO44333333333333333333333333222K........',
        'OO44333333333333333333333333222K........',
        'OO44333333333333333333333333222K........',
        'K222222222222222222222222222222K........',
        'KKKKK22222222222KK22222222222KK.........',
        '.....K244433332K..KA44333322K...........',
        '......KO4433333K..KO4433333K............',
        '......OO4433333K..OO4433333K............',
        '......OO4433333K..OO4433333K............',
        '......OO4433222K..OO4433222K............',
        '......OO4433222K..OO4433222K............',
        '......KGGGGGGGGK..KGGGGGGGGK............',
        '......KGGGGGGGGK..KGGGGGGGGK............',
        '......KgggGGGGGK..KgggGGGGGK............',
        '......KgggGGGGGK..KgggGGGGGK............',
        '......KKggGGGGKK..KKggGGGGKK............',
        '.......KKKKKKKK....KKKKKKKK.............',
        '........................................',
        '........................................'
      ],
      pal: { K: '#05070c', 1: '#1c1440', 2: '#302566', 3: '#4b3c94', 4: '#8576cb', A: '#b39ddb', a: '#4b3b78', e: '#f0e8ff', W: '#eef4ff', w: '#93a1bd', Y: '#f4d03f', y: '#9a7a12', G: '#3d465e', g: '#8b98b5' }
    },
    g9: {
      grid: [
        '.......OAO..........',
        '......O4A4O....wWO..',
        '.....O444444O..wWO..',
        '....O44444444O.wWO..',
        '....O4AAAAAA4O.wWO..',
        '....O4AAAAAA4K.wWO..',
        '....O43333332K.wWO..',
        '.....O333332K..wWO..',
        '......K1111K...wWO..',
        '...O444444444K.wWO..',
        '..O4444444444K.wWO..',
        '..O4333333333K.wWO..',
        '..O4333A33332K.wWO..',
        '..O4333A33332K.wWO..',
        '..O4333333332K.wWO..',
        '..O4YYYYYY332KYYYYK.',
        '..O4333333332K.KyK..',
        '..K2333333322K.KK...',
        '...K333K.K333K......',
        '...O433K.O433K......',
        '...O433K.O433K......',
        '...O432K.O432K......',
        '...K332K.K332K......',
        '...K222K.K222K......',
        '..KGGGGK.KGGGGK.....',
        '..KgggGK.KgggGK.....',
        '..KGGGGK.KGGGGK.....',
        '..KKKKKK.KKKKKK.....',
        '....................'
      ],
      hd: [
        '..............OOAAOO....................',
        '.............KOOAAOOK...................',
        '.............O44AA44O..........KWWO.....',
        '...........KOO44AA44OOK.......KwWWOO....',
        '...........O4444444444AKO.....KwWWOO....',
        '.........KOO44444444444AOOK...KwWWOO....',
        '.........O4444444444444444O...KwWWOO....',
        '........OO4444444444444444OO..KwWWOO....',
        '........OO44AAAAAAAAAAAA44OO..KwWWOO....',
        '........OO44AAAAAAAAAAAA44OO..KwWWOO....',
        '........OO44AAAAAAAAAAAA44OK..KwWWOO....',
        '........OO44AAAAAAAAAAAA444K..KwWWOO....',
        '........OO44333333333333222K..KwWWOO....',
        '.........O4433333333333322K...KwWWOO....',
        '.........KOO3333333333222KK...KwWWOO....',
        '...........O333333333322K.....KwWWOO....',
        '............K1111111112K......KwWWOO....',
        '............KA111111114K......KwWWOO....',
        '.......OKKKK444444444444KKK...KwWWOO....',
        '.....KOOAAAA444444444444AAAK..KwWWOO....',
        '.....O444444444444444444444K..KwWWOO....',
        '....OO444444444444444444444K..KwWWOO....',
        '....OO443333333333333333333K..KwWWOO....',
        '....OO443333333333333333333K..KwWWOO....',
        '....OO44333333AA33333333222K..KwWWOO....',
        '....OO44333333AA33333333222K..KwWWOO....',
        '....OO44333333AA33333333222K..KwWWOO....',
        '....OO44333333AA33333333222K..KwWWOO....',
        '....OO443333333333333333222K..KwWWOO....',
        '....OO443333333333333333222K..KwWWOOK...',
        '....OO44YYYYYYYYYYYY3333222KYYYYYYYYYK..',
        '....OO44YYYYYYYYYYYY3333222KYYKKKKKYYK..',
        '....OO44333333333333333322K33K44442KK...',
        '....OO44333333333333333322K33K4KKK2K....',
        '....K222333333333333332222K33K44442K....',
        '.....K2233333333KK33332222KKKK2KKK2K....',
        '.....K233333333K..K33333333K.K22222K....',
        '......KO3333333K..KO3333333K..KKKKK.....',
        '......OO4433333K..OO4433333K...KYK......',
        '......OO4433333K..OO4433333K....K.......',
        '......OO4433333K..OO4433333K............',
        '......OO4433333K..OO4433333K............',
        '......OO4433222K..OO4433222K............',
        '......OO4433222K..OO4433222K............',
        '......K33333222K..K33333222K............',
        '......K33333222K..K33333222K............',
        '......K22222222K..K22222222K............',
        '.....KGG2222222K..K2222222GGK...........',
        '.....KGGGGGGGGGK..KGGGGGGGGGK...........',
        '....KGGGGGGGGGGK..KGGGGGGGGGGK..........',
        '....KgggggggGGGK..KgggggggGGGK..........',
        '....KgggggggGGGK..KgggggggGGGK..........',
        '....KGGGGGGGGGGK..KGGGGGGGGGGK..........',
        '....KGGGGGGGGGGK..KGGGGGGGGGGK..........',
        '....KKGGGGGGGGKK..KKGGGGGGGGKK..........',
        '.....KKKKKKKKKK....KKKKKKKKKK...........',
        '........................................',
        '........................................'
      ],
      pal: { K: '#05070c', 1: '#082029', 2: '#0f3a48', 3: '#175a6b', 4: '#2f92a4', A: '#19e6e6', a: '#0e8a8a', W: '#eef4ff', w: '#93a1bd', Y: '#f4d03f', y: '#9a7a12', G: '#3d465e', g: '#8b98b5' }
    }
  };

  /* ── témata ročníků ───────────────────────────────────────────────── */
  var THEMES = {
    g3: { name: 'Kouzelný les',          head: 'leaf',   prop: 'wand',
          accent: '#6fc24a', dark: '#2f5c22', light: '#d8ffcf', rim: '#a9f08a',
          ramp: ['#10240f', '#1e4520', '#2f6b33', '#5da85c'] },
    g4: { name: 'Pirátská plavba',       head: 'pirate', prop: 'sword',
          accent: '#4ab0e0', dark: '#1c5573', light: '#d6f3ff', rim: '#8fd9ff',
          ramp: ['#0e2438', '#173e5c', '#255e85', '#4e97c4'] },
    g5: { name: 'Dračí říše',            head: 'horns',  prop: 'sword',
          accent: '#e0584a', dark: '#6e2019', light: '#ffd9d3', rim: '#ff9a86',
          ramp: ['#2b1013', '#4d1f22', '#743430', '#e25132' ] },
    g6: { name: 'Vesmírná expedice',     head: 'dome',   prop: 'beacon',
          accent: '#5dc8f0', dark: '#1d5d77', light: '#dff5ff', rim: '#9adcff',
          ramp: ['#141c40', '#243070', '#3a4d9e', '#6f89d8'] },
    g7: { name: 'Ztracený chrám',        head: 'hat',    prop: 'torch',
          accent: '#f2c14e', dark: '#7a5a12', light: '#fff2cf', rim: '#ffd98a',
          ramp: ['#2b1d0c', '#4c3419', '#715228', '#ab834a'] },
    g8: { name: 'Matematická akademie',  head: 'board',  prop: 'scroll',
          accent: '#b39ddb', dark: '#4b3b78', light: '#f0e8ff', rim: '#d3c2f5',
          ramp: ['#1c1440', '#302566', '#4b3c94', '#8576cb'] },
    g9: { name: 'NULL_BYTE',             head: 'hood',   prop: 'sword',
          accent: '#19e6e6', dark: '#0e8a8a', light: '#d7ffff', rim: '#7fe9ff',
          ramp: ['#082029', '#0f3a48', '#175a6b', '#2f92a4'] }
  };

  /* Zlatý ramp pro avatar v profilu — profil není vázaný na jeden svět. */
  var AVATAR = { head: 'hood', prop: 'sword',
                 accent: '#f4d03f', dark: '#7a6410', light: '#fff6cf', rim: '#ffd98a',
                 ramp: ['#2a2410', '#4a3f18', '#6e5d24', '#a8903c'] };

  function theme(key) { return THEMES[key] || AVATAR; }

  /* Mřížka ročníku = jeho ARÉNOVÁ mřížka, ne skládanka ze sdíleného těla.
     Avatar v profilu není vázaný na svět, ten se dál skládá z BODY. */
  function grid(key) {
    if (HERO_ART[key]) return HERO_ART[key].grid;
    var t = theme(key), h = HEADS[t.head], p = PROPS[t.prop];
    return BODY.map(function (row, i) {
      return (i < 3 ? h[i] : row) + (p[i] || '....');
    });
  }

  /* Skiny z obchodu (palette swap) — kopie `HERO_SKINS` ze sprite modulů; všech sedm světů má týchž pět. Kopie je schválně (hub kvůli
     nim nenačítá sprity) a shodu s arénou i s katalogem obchodu hlídá tests/rpg-portrait-sync.test.cjs. Přebarvují jen ramp (2, 3, 4)
     a akcent (A, a), přesně jako v aréně; obrys, čepel, zlato a boty zůstávají, takže žádný znak nezůstane nedefinovaný. */
  var SKINS = {
    'skin-gold':    { 2: '#4a3a0e', 3: '#8a6a12', 4: '#caa12a', A: '#fff0b0', a: '#c9a227' },
    'skin-red':     { 2: '#3d0d14', 3: '#7a1a26', 4: '#c23a48', A: '#ff6b6b', a: '#a02020' },
    'skin-emerald': { 2: '#0a3323', 3: '#0f6b45', 4: '#2aa877', A: '#39ff9e', a: '#1a8a5a' },
    'skin-ghost':   { 2: '#1d1733', 3: '#3a2d63', 4: '#6a55a8', A: '#c08aff', a: '#7a4fd0' },
    'skin-stealth': { 2: '#14161c', 3: '#262a33', 4: '#4a515e', A: '#9fb0c8', a: '#5a6a85' }
  };

  /* `skinKey` (volitelný) = zapnutý skin z peněženky, např. 'skin-red'. Neznámý klíč (i `__proto__`) se ignoruje. */
  function palette(key, skinKey) {
    var t = theme(key), r = t.ramp;
    /* Základ pokrývá znaky sdílené napříč ročníky i mřížku bosse, takže
       ani po výměně palety nezůstane znak nedefinovaný (= magenta). */
    var out = {
      K: '#05070c',
      1: r[0], 2: r[1], 3: r[2], 4: r[3],
      G: '#3d465e', g: '#8b98b5',
      W: '#eef4ff', w: '#93a1bd',
      Y: '#f4d03f', y: '#9a7a12',
      A: t.accent, a: t.dark, e: t.light, R: t.rim
    };
    /* Ročník kreslí arénovou mřížku, takže musí dostat i ARÉNOVOU paletu —
       jinak by se akcent lišil. 1. stupeň má v portrétu accent o stupeň
       tmavší než v aréně (kartě to sluší), ale na postavě by to bylo vidět.
       `O` je znak rim lightu v arénových mřížkách; v aréně ho dodává jádro
       z neonu oblasti, na kartě je pevný podle světa. */
    var art = HERO_ART[key];
    if (art) { for (var ch in art.pal) out[ch] = art.pal[ch]; }
    out.O = t.rim;
    if (skinKey && Object.prototype.hasOwnProperty.call(SKINS, skinKey)) {
      var sk = SKINS[skinKey];
      for (var sc in sk) out[sc] = sk[sc];
    }
    return out;
  }

  /* ── HD (19. 12. 2026, Vojta: „rozšířit všude“) ───────────────────────
     Zapíná se stejně jako v aréně: `?hd=1` / `?hd=0` v adrese se v zařízení pamatuje (localStorage `RPG_HD`), jinak platí uložená
     volba; bez ní je od 22. 12. 2026 ZAPNUTO (stejné pravidlo jako `HD0` v rpg-sprite-core.js — měň obě místa). Hub a konzole nenačítají sprite moduly, proto má každý ročník v HERO_ART i KOPII
     ručně dokreslené 2× mřížky klidové pózy (`hd`, = `hero.hd.idle[0]` světa; shodu hlídá tests/rpg-portrait-sync.test.cjs).
     V HD se kreslí v BODECH DISPLEJE (bitmapa `kx`× větší, CSS rozměr stejný), takže se pixely při měřítku Windows 125/150 % nerozmažou. */
  var HD = (function () {
    try {
      var m = /[?&]hd=([01])(?:&|$)/.exec(location.search);
      if (m) { try { localStorage.setItem('RPG_HD', m[1]); } catch (e) {} return m[1] === '1'; }
      return localStorage.getItem('RPG_HD') !== '0';
    } catch (e) { return typeof location !== 'undefined'; }
  })();
  /* body displeje na CSS px (jako `hdK` v jádře: poměr pixelů displeje včetně lupy prohlížeče, nejvýš 3); bez HD 1 */
  function hdKX() {
    if (!HD) return 1;
    var d = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    return Math.min(3, Math.max(1, d));
  }
  var HDG = new Map();                                   // původní mřížka → HD mřížka
  Object.keys(HERO_ART).forEach(function (k) { if (HERO_ART[k].hd) HDG.set(HERO_ART[k].grid, HERO_ART[k].hd); });
  /* Velikost bodu: `ph` = cílový bod HD kresby v bodech displeje (polovina bodu původní mřížky). HD kresba v celých bodech, liší-li se
     od cíle nejvýš o 12 %; jinak původní mřížka v celých bodech (ta má jemnější krok velikosti). */
  function bod(ph, maHD) {
    var p = Math.round(ph);
    if (maHD && p >= 1 && Math.abs(p - ph) <= ph * 0.12) return { hd: true, p: p };
    return { hd: false, p: Math.max(1, Math.round(ph * 2)) };
  }
  /* Bod pro `drawPx` (podium, avatar v řádku) — stejné pravidlo jako `drawHeroPx` v jádře: postava nepřeroste cíl (`2·ph` bodů na bod
     původní mřížky) o víc než 3 %, HD kresba v ⌊q/2⌋, je-li nejvýš o 12 % menší. */
  function bodPx(ph, maHD) {
    var q = Math.max(1, Math.floor(ph * 2 * 1.03 + 1e-9)), p = Math.floor(q / 2);
    return maHD && p >= 1 && 2 * p >= q * 0.88 ? { hd: true, p: p } : { hd: false, p: q };
  }
  /* o jeden stupeň menší bod: HD p → původní 2p − 1 → HD p − 1 … (při stejné velikosti má přednost HD kresba) */
  function mensi(b, maHD) {
    if (b.hd) return { hd: false, p: 2 * b.p - 1 };
    var q = b.p - 1;
    return maHD && q % 2 === 0 && q >= 2 ? { hd: true, p: q / 2 } : { hd: false, p: Math.max(1, q) };
  }
  function rozsah(g) {                                   // první a poslední nakreslený řádek
    var first = -1, last = -1;
    for (var r = 0; r < g.length; r++) if (/[^.]/.test(g[r])) { if (first < 0) first = r; last = r; }
    return { first: first, last: last };
  }
  /* Mřížka v bodě `p` se SPODKEM nakreslené části na `by` a středem šířky mřížky na `cx` (vše v bodech bitmapy, celé body);
     `naStred` = na `cx` přijde střed NAKRESLENÝCH sloupců (portrét na kartě: postava s předmětem v ruce je mimo střed mřížky
     a v HD vyplní plátno skoro celé, takže by se na jedné straně dotkla okraje). */
  function bunky(ctx, g, pal, p, cx, by, silueta, naStred) {
    var gw = Math.max.apply(null, g.map(function (r) { return r.length; })), z = rozsah(g);
    if (z.first < 0) return;
    var c0 = 0, c1 = gw - 1;
    if (naStred) {
      c0 = gw; c1 = -1;
      g.forEach(function (row) { for (var c = 0; c < row.length; c++) if (row[c] !== '.') { if (c < c0) c0 = c; if (c > c1) c1 = c; } });
    }
    var ox = Math.round(cx - (c0 + c1 + 1) * p / 2), oy = Math.round(by) - (z.last + 1) * p;
    for (var r = z.first; r <= z.last; r++) {
      var row = g[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row[c];
        if (ch === '.') continue;
        ctx.fillStyle = silueta ? (ch === 'R' ? pal.R : pal.a) : (pal[ch] || '#f0f');
        ctx.fillRect(ox + c * p, oy + r * p, p, p);
      }
    }
  }

  /* HD vykreslení pro `paint`: bitmapa = CSS šířka × kx, hrdina v celých bodech displeje. Velikost postavy zůstane, jaká byla (bod
     původní mřížky `sc` logických px), jen se zaokrouhlí na celé body; nevejde-li se, zmenší se o stupeň. `o.roste` = plátno smí být
     o kus vyšší (karta hubu má výšku `auto`, takže se jen o pár px prodlouží; hlavička má výšku pevnou a nesmí). Vrací false = kreslit
     postaru. */
  function paintPx(cv, ctx, g, pal, o, lw, lh, css) {
    var k = hdKX(); if (!(css > 0) || k <= 0) return false;
    var f = css * k / lw, W = Math.round(lw * f), H = Math.round(lh * f);
    var gw = Math.max.apply(null, g.map(function (r) { return r.length; })), gh = g.length, z = rozsah(g);
    if (z.first < 0) return false;
    var sc = o.scale > 0 ? Math.floor(o.scale) : Math.max(1, Math.min(Math.floor((lw - 8) / gw), Math.floor((lh - 14) / gh)));
    var hd = o.silhouette ? null : HDG.get(g) || null, zh = hd ? rozsah(hd) : null;
    var dole = o.scale > 0 ? 0 : Math.round((8 + (gh - 1 - z.last) * sc) * f);   // od spodku plátna k chodidlům, jako postaru
    var b = bod(sc * f / 2, !!hd), vys = function (b) { return b.hd ? (zh.last - zh.first + 1) * b.p : (z.last - z.first + 1) * b.p; },
        sir = function (b) { return b.hd ? 2 * gw * b.p : gw * b.p; };
    if (o.roste) H = Math.max(H, Math.min(Math.round(H * 1.12), vys(b) + dole + Math.round(2 * f)));
    for (var i = 0; i < 12 && (vys(b) + dole > H || sir(b) > W) && (b.hd || b.p > 1); i++) b = mensi(b, !!hd);
    cv.setAttribute('data-lw', lw); cv.setAttribute('data-lh', lh);
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    var by = H - dole, h = vys(b);
    if (o.shadow !== false) {
      var s = b.hd ? b.p * 2 : b.p;                       // bod původní mřížky v bodech bitmapy
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.ellipse(W / 2, Math.min(H - 2, by + 2 * f), gw * s * 0.27, Math.max(2 * f, s * 0.9), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    bunky(ctx, b.hd ? hd : g, pal, b.p, W / 2, by, o.silhouette, true);
    cv.setAttribute('data-hd', b.hd ? 'hd' + b.p : 'px' + b.p);   // pro testy: čím a v jakém bodě se kreslilo
    return h > 0;
  }

  /* ── vykreslení ───────────────────────────────────────────────────────
     opts.shadow     false = bez kontaktního stínu (avatar v profilu)
     opts.silhouette true  = silueta: vše kromě rim se kreslí tónem `a`
     opts.roste      true  = v HD smí být plátno o kus vyšší (CSS výška auto)
     opts.css        CSS šířka plátna (bez ní se změří `clientWidth`; skryté plátno = postaru)   */
  function paint(cv, g, pal, opts) {
    if (!cv || !cv.getContext || !g || !g.length) return;
    var o = opts || {}, ctx = cv.getContext('2d');
    if (!ctx || !cv.width || !cv.height) return;
    /* logický rozměr = atributy plátna při prvním kreslení (HD bitmapu zvětšuje, rozměr se proto pamatuje v `data-lw`/`data-lh`) */
    var ga = typeof cv.getAttribute === 'function', lw = (ga && +cv.getAttribute('data-lw')) || cv.width, lh = (ga && +cv.getAttribute('data-lh')) || cv.height;
    if (HD && ga && paintPx(cv, ctx, g, pal, o, lw, lh, o.css > 0 ? o.css : cv.clientWidth)) return;
    if (ga && cv.getAttribute('data-lw')) {               // návrat z HD bitmapy (karta mezitím skrytá) na logický rozměr
      cv.width = lw; cv.height = lh;
      cv.removeAttribute('data-lw'); cv.removeAttribute('data-lh'); cv.removeAttribute('data-hd');
    }

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cv.width, cv.height);

    var gw = Math.max.apply(null, g.map(function (r) { return r.length; }));
    var gh = g.length;

    // Celočíselné měřítko — neceločíselné by pixely rozmazalo.
    // `opts.scale` (celé číslo) = pevné měřítko; plátno pak může mít přesně velikost mřížky a zobrazuje se 1 : 1 (hlavička hubu).
    var sc = o.scale > 0 ? Math.floor(o.scale) : Math.max(1, Math.min(
      Math.floor((cv.width - 8) / gw),
      Math.floor((cv.height - 14) / gh)
    ));
    var ox = Math.round((cv.width - gw * sc) / 2);
    var oy = o.scale > 0 ? cv.height - gh * sc : Math.round(cv.height - 8 - gh * sc);

    if (o.shadow !== false) {
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.ellipse(cv.width / 2, oy + gh * sc + 2,
                  gw * sc * 0.27, Math.max(2, sc * 0.9), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    for (var r = 0; r < gh; r++) {
      var row = g[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row[c];
        if (ch === '.') continue;
        ctx.fillStyle = o.silhouette
          ? (ch === 'R' ? pal.R : pal.a)
          : (pal[ch] || '#f0f');          // #f0f = chybějící znak v paletě
        ctx.fillRect(ox + c * sc, oy + r * sc, sc, sc);
      }
    }
  }

  /* Zdroj hrdiny pro `RPGKosmetika.podium` (hub nenačítá sprite moduly her, takže podium nemá z čeho kreslit): mřížka `key` v paletě
     se skinem, který vrací `skinGetter` (čte se při každém vykreslení, takže po koupi nebo zapnutí skinu stačí podium zavolat znovu).
     `rows` = výška nakreslené části, `x0`/`x1` = první a poslední nakreslený sloupec; `draw` kreslí sloupec 0 na x a první nakreslený řádek na y. */
  function source(key, skinGetter) {
    var g = grid(key), first = -1, last = -1, x0 = 1e9, x1 = -1;
    g.forEach(function (row, i) {
      for (var c = 0; c < row.length; c++) if (row[c] !== '.') { if (first < 0) first = i; last = i; if (c < x0) x0 = c; if (c > x1) x1 = c; }
    });
    if (first < 0) return null;
    function rows(ctx, x, y, S, pal) {
      for (var r = first; r <= last; r++) {
        var row = g[r];
        for (var c = 0; c < row.length; c++) {
          var ch = row[c];
          if (ch === '.') continue;
          ctx.fillStyle = pal[ch] || '#f0f';
          ctx.fillRect(x + c * S, y + (r - first) * S, S, S);
        }
      }
    }
    return {
      rows: last - first + 1, x0: x0, x1: x1,
      draw: function (ctx, x, y, S) {
        var skin = null; try { skin = skinGetter ? skinGetter() : null; } catch (e) {}
        rows(ctx, x, y, S, palette(key, skin));
      },
      /* totéž v ZADANÉM skinu (spolužák v žebříčku a čekárně souboje); `null` = výchozí barvy, skin hráče se nečte */
      drawAs: function (ctx, x, y, S, skinKey) { rows(ctx, x, y, S, palette(key, skinKey)); },
      /* HD: totéž v BODECH DISPLEJE — `kx` bodů bitmapy na logický px, plátno bez transformace; hrdina v celých bodech (HD kresba, jinak
         původní mřížka), spodek nakreslené části na (y + rows·S)·kx a střed šířky mřížky na (x + šířka·S/2)·kx. `skinKey` undefined = skin
         hráče z `skinGetter`, jinak zadaný (null = výchozí barvy). Volá `RPGKosmetika` (podium, avatar v žebříčku), jen když `hdKX() > 1`. */
      drawPx: function (ctx, x, y, S, kx, skinKey) {
        var skin = skinKey;
        if (skin === undefined) { skin = null; try { skin = skinGetter ? skinGetter() : null; } catch (e) {} }
        var hd = HDG.get(g) || null, b = bodPx(S * kx / 2, !!hd), gw = Math.max.apply(null, g.map(function (r) { return r.length; }));
        bunky(ctx, b.hd ? hd : g, palette(key, skin), b.p, (x + gw * S / 2) * kx, (y + (last - first + 1) * S) * kx, false);
      },
      hdKX: hdKX
    };
  }

  /* Vrátí seznam znaků, které v paletě chybí. Pro test — má být prázdný. */
  function missingChars(g, pal) {
    var bad = {};
    g.forEach(function (row) {
      for (var i = 0; i < row.length; i++) {
        var ch = row[i];
        if (ch !== '.' && !(ch in pal)) bad[ch] = 1;
      }
    });
    return Object.keys(bad);
  }

  return {
    BODY: BODY, HEADS: HEADS, PROPS: PROPS, BOSS: BOSS, THEMES: THEMES, HERO_ART: HERO_ART, SKINS: SKINS,
    grid: grid, palette: palette, paint: paint, source: source, missingChars: missingChars, hdKX: hdKX, hdGrid: function (g) { return HDG.get(g) || null; },
    keys: function () { return Object.keys(THEMES); }
  };
})();
