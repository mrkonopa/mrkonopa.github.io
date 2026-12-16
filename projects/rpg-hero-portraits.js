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
      pal: { K: '#05070c', 1: '#0e2438', 2: '#173e5c', 3: '#255e85', 4: '#4e97c4', A: '#8fd9ff', a: '#4ab0e0', e: '#d6f3ff', W: '#eef4ff', w: '#93a1bd', Y: '#f4d03f', y: '#9a7a12', G: '#3d465e', g: '#8b98b5' }
    },
    g5: {
      grid: [
        '....Y......Y........',
        '...KYK....KYK.......',
        '...KY4AAAA4YK.......',
        '...K4AA44433K.......',
        '...KYYYYYYYYK.......',
        '...K4AAAAAA3K.......',
        '...K4AWAAWA3K.......',
        '...K4AKAAKA3K.......',
        '...K4aAAAAa3K.......',
        '...K4AAKKAA3K.......',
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

  /* ── vykreslení ───────────────────────────────────────────────────────
     opts.shadow     false = bez kontaktního stínu (avatar v profilu)
     opts.silhouette true  = silueta: vše kromě rim se kreslí tónem `a`   */
  function paint(cv, g, pal, opts) {
    if (!cv || !cv.getContext || !g || !g.length) return;
    var o = opts || {}, ctx = cv.getContext('2d');
    if (!ctx || !cv.width || !cv.height) return;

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
      drawAs: function (ctx, x, y, S, skinKey) { rows(ctx, x, y, S, palette(key, skinKey)); }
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
    grid: grid, palette: palette, paint: paint, source: source, missingChars: missingChars,
    keys: function () { return Object.keys(THEMES); }
  };
})();
