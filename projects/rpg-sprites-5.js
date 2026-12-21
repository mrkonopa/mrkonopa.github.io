/* ════════════════════════════════════════════════════════════════════
   rpg-sprites-5.js — svět 5. ročníku pro rpg-sprite-core
   ────────────────────────────────────────────────────────────────────
   KROK A migrace: jen data + pozadí, engine je ve sdíleném jádru.
   Mřížky jsou ZÁMĚRNĚ ty současné (hrdina 18×24) a rim light ani
   kontaktní stín se nekreslí — tenhle krok NESMÍ změnit vzhled.
   Nové mřížky 20×29 přijdou v kroku B.

   Bez jádra se nedefinuje NIC a hra jede dál na emoji animacích.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── palety ── */
  // Hrdina — mladý pirát v námořnické vestě
  /* ══ paleta ══
     Ramp 1–3 jsou tokeny --g5-ramp1..3 z fáze 00 beze změny.
     RAMP 4 JE ZMĚNĚNÝ — dvakrát, a druhá změna je ta podstatná:
       token --g5-ramp4 #ad6252 dává proti aréně #233856 kontrast 2,62,
       jediná hodnota sedmiletky pod prahem 3,0 ⇒ musí se zesvětlit.
       První pokus #d08b74 prošel (4,31), ale H 15° / S 0,49 / L 0,64 je
       tělový odstín a ramp 4 zabírá 36 % pixelů spritu ⇒ rytina četla jako
       nahé tělo, ať měla jakýkoli tvar.
       Platí #e25132: H 11° (jako token), S 0,75, L 0,54, kontrast 3,08 —
       zesvětleno do SYTOSTI, ne do jasu, takže to čte jako zbroj.
     Tuhle jednu hodnotu přepiš i v tokens.css a v rpg-hero-portraits.js,
     jinak se rozšlape vazba portrét ↔ sprite.
     Akcentová dvojice je u 1. stupně o KROK SVĚTLEJI než u 2. stupně:
       A = --g5-rim (#ff9a86), a = --g5-accent (#e0584a)
     A zůstává beze změny: je to 7 % pixelů (hřeben, emblem, opasek), tedy
     světlé hrany na zbroji, ne plocha — tělový dojem nedrželo ono.
     Znak 'e' = --g5-light (průzor přilby). Znak 'O' = rim light —
     v paletě NENÍ, barvu dodává jádro z neonu oblasti. */
  const PAL_HERO = {
    K: '#05070c',
    1: '#2b1013', 2: '#4d1f22', 3: '#743430', 4: '#e25132',
    A: '#ff9a86', a: '#e0584a', e: '#ffd9d3',
    W: '#eef4ff', w: '#93a1bd',
    Y: '#f4d03f', y: '#9a7a12',
    G: '#3d465e', g: '#8b98b5'
  };

  /* Přepisují jen ramp 2–4 a akcent; K, e, W/w, Y/y, G/g zůstávají, takže
     žádný znak nezůstane nedefinovaný. ID stejná — obchod je prodává.
     Tabulka je shodná se 2. stupněm (sdílená kosmetika v peněžence). */
  const HERO_SKINS = {
    'skin-gold': { 2: '#4a3a0e', 3: '#8a6a12', 4: '#caa12a', A: '#fff0b0', a: '#c9a227' },
    'skin-red': { 2: '#3d0d14', 3: '#7a1a26', 4: '#c23a48', A: '#ff6b6b', a: '#a02020' },
    'skin-emerald': { 2: '#0a3323', 3: '#0f6b45', 4: '#2aa877', A: '#39ff9e', a: '#1a8a5a' },
    'skin-ghost': { 2: '#1d1733', 3: '#3a2d63', 4: '#6a55a8', A: '#c08aff', a: '#7a4fd0' },
    'skin-stealth': { 2: '#14161c', 3: '#262a33', 4: '#4a515e', A: '#9fb0c8', a: '#5a6a85' }
  };

  /* ══ hrdina — 20 × 29, 28 pokreslených řádků (spodní je rezerva pro stín) ══
     Sloupce 0–15 tělo, 16–19 rekvizita (šupinový štít).
     Řádky 13 a 14, sloupce 14–15 jsou PŘEDLOKTÍ, které rekvizitu drží —
     bez něj se vznáší vedle těla. Drží se v jednom bodě, ne po celé délce. */
  /* Nová kresba 16. 12. 2026 (Vojtova výtka: původní hrdina je nepovedený — hlava se zorným pruhem místo tváře, nohy jako chůdy
     daleko od sebe). Stejná mřížka 20 × 29 a stejné pevné body jako dřív: předloktí a štít (řádky 11–16, sloupce 13–19, řádky 13 a 14
     shodné pro dech), pravý okraj těla ve sloupci 12 (13 u loktu), nohy až do řádku 27. Hlava je větší a má tvář (písmeno A = tón kůže,
     W/K = oči, Y = čelenka a rohy), trup kratší, nohy a boty blízko u sebe. Pózy se odvozují z IDLE0 jako dřív. */
  const IDLE0 = [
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
  ];

  /* ── pózy se ODVOZUJÍ z IDLE0, neopisují se ── */
  const W = IDLE0[0].length;
  const paste = (gr, r, c, s) => { gr[r] = (gr[r].slice(0, c) + s + gr[r].slice(c + s.length)).slice(0, W); };

  /* Ruší rekvizitu I to předloktí — meč a rekvizita se vylučují a bez druhého
     kroku by v pózách s mečem zůstal viset dvoupixelový stub. */
  function stripProp(gr) {
    const out = gr.map(r => r.slice(0, 16) + '....');
    paste(out, 13, 14, '..');
    paste(out, 14, 14, '..');   // předloktí je u pětky dva řádky vysoké
    return out;
  }

  /* Dech vypouští ZDVOJENÝ řádek 14 (je shodný s 13 včetně sloupců štítu)
     a zbytek posune o pixel níž. Nohy zůstávají na místě ⇒ nejnižší
     pokreslený řádek je u OBOU snímků 27, chodidla neposkakují a kontaktní
     stín se neodlepí. */
  const IDLE1 = ['.'.repeat(W)].concat(IDLE0.slice(0, 14)).concat(IDLE0.slice(15));

  const WINDUP = stripProp(IDLE0.slice());
  paste(WINDUP, 0, 13, 'KWWWWWK'); paste(WINDUP, 1, 14, 'KwWWWK'); paste(WINDUP, 2, 16, 'KYYK');

  const SLASH = stripProp(IDLE0.slice());
  paste(SLASH, 12, 13, 'KWWWWWK'); paste(SLASH, 13, 13, 'KwWWWwK');

  /* Kouzlo u 1. stupně startuje NÍŽ (řádky 4–7) — nad tím je hřeben přilby
     a jiskry by se v jeho zubech ztratily. */
  const CAST = IDLE0.slice();
  paste(CAST, 4, 0, 'AA'); paste(CAST, 5, 0, 'AAA'); paste(CAST, 6, 0, 'aAa'); paste(CAST, 7, 0, '.A.');

  const SHOOT = stripProp(IDLE0.slice());
  paste(SHOOT, 13, 13, 'KGGWWA'); paste(SHOOT, 14, 13, 'KKK');

  const HIT = IDLE0.map(r => r.replace(/A/g, 'a').replace(/O/g, 'K'));

  const PAL_COM = { K:'#0a0c12', S:'#c0392b', s:'#7e1d12', C:'#ffcf3a', Y:'#e8c24a', W:'#f4f0e0', R:'#ff5a4a', h:'#d67e75' };  // h = světlý tón jen pro HD kresbu
  const COMPANION = [[
    '..Y......Y....',
    '..YK....KY....',
    '...KSSSSSSK...',
    '..KSWRSSRWSK..',
    '..KSSSKKSSSK..',
    '.KsKSSYYSSKsK.',
    'KssKSSSSSSKssK',
    '.KsKSSSSSSKsK.',
    '..KSCCCCCCSK..',
    '..KSCCCCCCSK..',
    '...KSSSSSSK...',
    '...KKKKKK.Y...',
    '....KsK..YY...',
    '...KsK...Y....'
  ],[
    '..Y......Y....',
    '..YK....KY....',
    '...KSSSSSSK...',
    '..KSWRSSRWSK..',
    '..KSSSKKSSSK..',
    'KKsKSSYYSSKsKK',
    '.KsKSSSSSSKsK.',
    '..KSSSSSSSSK..',
    '..KSCCCCCCSK..',
    '..KSCCCCCCSK..',
    '...KSSSSSSK...',
    '...KKKKKK.Y...',
    '...KsK...YY...',
    '..KsK....Y....'
  ]];

  /* ── bossové: 7 oblastí, pirátská/mořská témata ── */
  const BOSS_PALS = {
    1:{A:'#e04040',a:'#902020',M:'#c83434',m:'#7a1c1c',h:'#eb8383'},  // červený drak — ohnivě červený
    2:{A:'#ff8a2e',a:'#b85418',M:'#e87622',m:'#9c4a12',h:'#ffb377'},  // ohnivá ještěrka — oranžová
    3:{A:'#c89040',a:'#8a601f',M:'#b07c2e',m:'#6e4c18',h:'#dbb783'},  // kovářský golem — bronzový
    4:{A:'#a060d8',a:'#6638a0',M:'#8c4ec0',m:'#542a7a',h:'#c198e6'},  // krystalový wyrm — fialový
    5:{A:'#ff7028',a:'#b84614',M:'#e85e1c',m:'#9c3c10',h:'#ffa273'},  // lávová bestie — žhavě oranžová
    6:{A:'#4a92d8',a:'#2a5a9a',M:'#3a7cc0',m:'#234a72',h:'#89b8e6'},  // bouřkový drak — modrý
    7:{A:'#e0b038',a:'#9a7420',M:'#c8982e',m:'#6e5418',h:'#ebcc7e'}   // dračí král — zlatý
  };
  const COMMON = { K:'#0a0c12', W:'#e8ecf5', R:'#ff3355' };

  const BOSS_SPRITES = {
    /* červený drak */
    1: [[
      '...K........K.....',
      '..KAK......KAK....',
      '..KAAK....KAAK....',
      '..KAAAKKKKAAAAK...',
      '.KAAAAAAAAAAAAAK..',
      '.KAAWWRAAARWWAAK..',
      '.KAAWKRAAARKWAAK..',
      '.KAAAAAAAAAAAAAK..',
      'KMAAAAAAAAAAAAAMK.',
      'KMAAAKKKKKKKKAAMK.',
      'KMAAKWKWKWKWKWAMK.',
      'KMAAKRRRRRRRRKAMK.',
      'KMAAKWKWKWKWKWAMK.',
      '.KMAAKKKKKKKKAAMK.',
      '.KMMAAAAAAAAAAMMK.',
      '..KMMAAAAAAAAMMK..',
      '...KKMAAAAAAMKK...',
      '..KM.KMAAAAMK.MK..',
      '..K...KMMMMK...K..',
      '......KK..KK......',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '...K........K.....',
      '..KAK......KAK....',
      '..KAAK....KAAK....',
      '..KAAAKKKKAAAAK...',
      '.KAAAAAAAAAAAAAK..',
      '.KAAWWRAAARWWAAK..',
      '.KAAWKRAAARKWAAK..',
      '.KAAAAAAAAAAAAAK..',
      'KMAAAAAAAAAAAAAMK.',
      'KMAAAKKKKKKKKAAMK.',
      'KMAAKWKWKWKWKWAMK.',
      'KMAAKRRRRRRRRKAMK.',
      'KMAAKWKWKWKWKWAMK.',
      '.KMAAKKKKKKKKAAMK.',
      '.KMMAAAAAAAAAAMMK.',
      '..KMMAAAAAAAAMMK..',
      '...KKMAAAAAAMKK...',
      '..KM.KMAAAAMK.MK..',
      '..K...KMMMMK...K..',
      '......KK..KK......',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    /* ohnivá ještěrka */
    2: [[
      '..................',
      '........RR........',
      '.......RWWR.......',
      '......RWAAWR......',
      '.....KKAAAAKK.....',
      '....KAAAAAAAAK....',
      '...KAAWWAAWWAAK...',
      '...KAAWKAAWKAAK...',
      '...KAAAAAAAAAAK...',
      '..KMAAAKKKKAAAMKK.',
      '..KMAAKWWWWKAAMAK.',
      '..KMAAAAAAAAAAMAK.',
      '.KMMAAAAAAAAAAMMAK',
      '.KMAAAAAAAAAAAMKAK',
      '.KMAAAAAAAAAAMMKK.',
      '..KMMAAAAAAMMMK...',
      '...KKMMAAMMKK.....',
      '.....KMAAMK..MK...',
      '....KMK.KMK.MAK...',
      '....KK...KK.KK....',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '........RR........',
      '.......RWWR.......',
      '......RWAAWR......',
      '.....KKAAAAKK.....',
      '....KAAAAAAAAK....',
      '...KAAWWAAWWAAK...',
      '...KAAWKAAWKAAK...',
      '...KAAAAAAAAAAK...',
      '..KMAAAKKKKAAAMKK.',
      '..KMAAKWWWWKAAMAK.',
      '..KMAAAAAAAAAAMAK.',
      '.KMMAAAAAAAAAAMMAK',
      '.KMAAAAAAAAAAAMKAK',
      '.KMAAAAAAAAAAMMKK.',
      '..KMMAAAAAAMMMK...',
      '...KKMMAAMMKK.....',
      '.....KMAAMK..MK...',
      '....KMK.KMK.MAK...',
      '....KK...KK.KK....',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    /* kovářský golem */
    3: [[
      '..................',
      '...KKKKKKKKKKKK...',
      '..KAAAAAAAAAAAAK..',
      '..KAMMAMMMMAMMAK..',
      '..KAMRRMAAMRRMAK..',
      '..KAMRRMAAMRRMAK..',
      '..KAMMMAAAMMMMAK..',
      '..KAAAAKKKKAAAAK..',
      '..KAAAKWWWWKAAAK..',
      '..KKKKKKKKKKKKKK..',
      'KKAAAAAAAAAAAAAAKK',
      'KMAAMMAAAAAAMMAAMK',
      'KMAAMMAAAAAAMMAAMK',
      'KMAAAAAAAAAAAAAAMK',
      'KMAAAAAAAAAAAAAAMK',
      'KKAAAAAAAAAAAAAAKK',
      '..KKKKAAAAAAKKKK..',
      '..KMMK.KAAK.KMMK..',
      '..KMMK.KAAK.KMMK..',
      '..KKKK.KKKK.KKKK..',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '...KKKKKKKKKKKK...',
      '..KAAAAAAAAAAAAK..',
      '..KAMMAMMMMAMMAK..',
      '..KAMRRMAAMRRMAK..',
      '..KAMRRMAAMRRMAK..',
      '..KAMMMAAAMMMMAK..',
      '..KAAAAKKKKAAAAK..',
      '..KAAAKWWWWKAAAK..',
      '..KKKKKKKKKKKKKK..',
      'KKAAAAAAAAAAAAAAKK',
      'KMAAMMAAAAAAMMAAMK',
      'KMAAMMAAAAAAMMAAMK',
      'KMAAAAAAAAAAAAAAMK',
      'KMAAAAAAAAAAAAAAMK',
      'KKAAAAAAAAAAAAAAKK',
      '..KKKKAAAAAAKKKK..',
      '..KMMK.KAAK.KMMK..',
      '..KMMK.KAAK.KMMK..',
      '..KKKK.KKKK.KKKK..',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    /* krystalový wyrm */
    4: [[
      '.......KK.........',
      '......KAAK....K...',
      '..K..KAAAAK..KAK..',
      '..KK.KAWWAK.KAAK..',
      '..KAKKAWWAKKKAAK..',
      '..KAAKAAAAKAAAAK..',
      '...KAAAAAAAAAAAK..',
      '...KAAAMMMMAAAAK..',
      '...KAAMWWWWMAAAK..',
      '..KAAAMWKKWMAAAAK.',
      '..KAAAMWWWWMAAAAK.',
      '..KAAAAMMMMAAAAAK.',
      '...KAAAAAAAAAAAKK.',
      '....KAAAAAAAAAKKA.',
      '.....KKAAAAAKK.KAK',
      '...K...KAAAK....KK',
      '..KAK..KAAAK......',
      '..KAAK.KAAAK......',
      '...KKKKKAAAKK.....',
      '......KKKKKK......',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '.......KK.........',
      '......KAAK....K...',
      '..K..KAAAAK..KAK..',
      '..KK.KAWWAK.KAAK..',
      '..KAKKAWWAKKKAAK..',
      '..KAAKAAAAKAAAAK..',
      '...KAAAAAAAAAAAK..',
      '...KAAAMMMMAAAAK..',
      '...KAAMWWWWMAAAK..',
      '..KAAAMWKKWMAAAAK.',
      '..KAAAMWWWWMAAAAK.',
      '..KAAAAMMMMAAAAAK.',
      '...KAAAAAAAAAAAKK.',
      '....KAAAAAAAAAKKA.',
      '.....KKAAAAAKK.KAK',
      '...K...KAAAK....KK',
      '..KAK..KAAAK......',
      '..KAAK.KAAAK......',
      '...KKKKKAAAKK.....',
      '......KKKKKK......',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    /* lávová bestie */
    5: [[
      '..................',
      '....R......R......',
      '...RWR....RWR.....',
      '..KKAKK..KKAKK....',
      '.KAAaAAKKAAaAAK...',
      'KAARRAAAAAARRAAK..',
      'KAAWWAAAAAAWWAAK..',
      'KAAAAAaaaaAAAAAK..',
      'KAARAAaRRaAAARAK..',
      'KAAARAAaaAAARAAAK.',
      'KAAAARRRRRRRAAAAK.',
      'KAARAAAAAAAAAARAK.',
      '.KAAAARRRRRRAAAK..',
      '.KAARAAAAAAAARAK..',
      '..KAAAARRRRAAAAK..',
      '..KAARAAAAAARAK...',
      '...KAAAARRAAAAK...',
      '...KAARAAAARAK....',
      '....KAAAAAAAK.....',
      '.....KKKKKKK......',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '....R......R......',
      '...RWR....RWR.....',
      '..KKAKK..KKAKK....',
      '.KAAaAAKKAAaAAK...',
      'KAARRAAAAAARRAAK..',
      'KAAWWAAAAAAWWAAK..',
      'KAAAAAaaaaAAAAAK..',
      'KAARAAaRRaAAARAK..',
      'KAAARAAaaAAARAAAK.',
      'KAAAARRRRRRRAAAAK.',
      'KAARAAAAAAAAAARAK.',
      '.KAAAARRRRRRAAAK..',
      '.KAARAAAAAAAARAK..',
      '..KAAAARRRRAAAAK..',
      '..KAARAAAAAARAK...',
      '...KAAAARRAAAAK...',
      '...KAARAAAARAK....',
      '....KAAAAAAAK.....',
      '.....KKKKKKK......',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    /* ledový drak */
    6: [[
      '..W..........W....',
      '.WKW........WKW...',
      '.WKAW......WAKW...',
      '..KAAKK..KKAAK....',
      '..KAAAKKKKAAAAK...',
      '.KAAAAAAAAAAAAAK..',
      '.KAAWWWAAWWWAAAK..',
      '.KAAWKWAAWKWAAAK..',
      '.KMAAAAAAAAAAAMK..',
      'KMAAAKKKKKKKKAAMK.',
      'KMAAKWKWKWKWKWAMK.',
      'KMAAAKKKKKKKKAAMK.',
      '.KMMAAAAAAAAAAMK..',
      '..KMMAAAAAAAAMMK..',
      '.W.KKMAAAAAAMKK.W.',
      'WKW.KMAAAAAAMK.WKW',
      '.W..KMAAAAAAMK..W.',
      '....KKMMMMMMKK....',
      '......KK..KK......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..W..........W....',
      '.WKW........WKW...',
      '.WKAW......WAKW...',
      '..KAAKK..KKAAK....',
      '..KAAAKKKKAAAAK...',
      '.KAAAAAAAAAAAAAK..',
      '.KAAWWWAAWWWAAAK..',
      '.KAAWKWAAWKWAAAK..',
      '.KMAAAAAAAAAAAMK..',
      'KMAAAKKKKKKKKAAMK.',
      'KMAAKWKWKWKWKWAMK.',
      'KMAAAKKKKKKKKAAMK.',
      '.KMMAAAAAAAAAAMK..',
      '..KMMAAAAAAAAMMK..',
      '.W.KKMAAAAAAMKK.W.',
      'WKW.KMAAAAAAMK.WKW',
      '.W..KMAAAAAAMK..W.',
      '....KKMMMMMMKK....',
      '......KK..KK......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    /* dračí král */
    7: [[
      '..K..K....K..K....',
      '.KAKKAK..KAKKAK...',
      '.KAAAAK..KAAAAK...',
      '..KAAAKKKKAAAK....',
      '...KWAWAAWAWK.....',
      '..KAAAAAAAAAAK....',
      '.KAAAKKKKKKAAAK...',
      '.KAAKWRWWRWKAAAK..',
      'KMAAKWKWWKWKAAAMK.',
      'KMAAAAAAAAAAAAAMK.',
      'KMAAAKKKKKKKKAAMK.',
      'KMAAKRRRRRRRRKAMK.',
      'KMAAAKWKWKWKKAAMK.',
      '.KMAAAAAAAAAAAMK..',
      '.KMMAAAWWWWAAAMMK.',
      '..KMMAAWWWWAAMMK..',
      '...KKMAAAAAAMKK...',
      '..KM.KMAAAAMK.MK..',
      '..K...KMMMMK...K..',
      '......KK..KK......',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..K..K....K..K....',
      '.KAKKAK..KAKKAK...',
      '.KAAAAK..KAAAAK...',
      '..KAAAKKKKAAAK....',
      '...KWAWAAWAWK.....',
      '..KAAAAAAAAAAK....',
      '.KAAAKKKKKKAAAK...',
      '.KAAKWRWWRWKAAAK..',
      'KMAAKWKWWKWKAAAMK.',
      'KMAAAAAAAAAAAAAMK.',
      'KMAAAKKKKKKKKAAMK.',
      'KMAAKRRRRRRRRKAMK.',
      'KMAAAKWKWKWKKAAMK.',
      '.KMAAAAAAAAAAAMK..',
      '.KMMAAAWWWWAAAMMK.',
      '..KMMAAWWWWAAMMK..',
      '...KKMAAAAAAMKK...',
      '..KM.KMAAAAMK.MK..',
      '..K...KMMMMK...K..',
      '......KK..KK......',
      '..................',
      '..................',
      '..................',
      '..................'
    ]]
  };

  function pxDisc(g, cx, cy, r, step, color) {
    g.fillStyle = color;
    const rr = r * r;
    for (let y = -r; y <= r; y += step)
      for (let x = -r; x <= r; x += step)
        if (x * x + y * y <= rr) g.fillRect(Math.round(cx + x), Math.round(cy + y), step, step);
  }

  const G5_DRAGON = {
    1: { sky:'#3a2228', glow:'#6a2818', ground:'#3a2420', rock:'#52352c', lava:'#ff6a22', orb:'#ff8a40', orbH:'#ffd070', ember:true },
    2: { sky:'#4a2418', glow:'#a83a10', ground:'#3a2014', rock:'#5a3220', lava:'#ff7a18', orb:'#ff9020', orbH:'#ffe080', ember:true },
    3: { sky:'#3a2e1a', glow:'#7a5210', ground:'#352a18', rock:'#564224', lava:'#ffaa30', orb:'#ffc040', orbH:'#fff0a0', ember:true },
    4: { sky:'#2a1e3e', glow:'#5a2a8a', ground:'#241c34', rock:'#3a2e52', lava:'#b070e0', orb:'#c890f0', orbH:'#f0d8ff', ember:true },
    5: { sky:'#3e1e12', glow:'#d84410', ground:'#341810', rock:'#522a1c', lava:'#ff5a14', orb:'#ff7a20', orbH:'#ffd060', ember:true },
    6: { sky:'#1c2a44', glow:'#2a5a9a', ground:'#1a2436', rock:'#2e3e58', lava:'#4a92d8', orb:'#6ab0f0', orbH:'#d0ecff', ember:false },
    7: { sky:'#2a1416', glow:'#9a2818', ground:'#260f10', rock:'#42201e', lava:'#ff4422', orb:'#ffb030', orbH:'#fff0c0', ember:true }
  };
  function paintSky(g, env, animOK) {
    const W = env.w, H = env.h, now = env.now;
    const den = G5_DRAGON[env.area] || G5_DRAGON[1];
    const rnd = env.rnd;
    const groundH = Math.round(H * 0.26);
    const skyH = H - groundH;
    // obloha (temná jeskyně)
    g.fillStyle = den.sky;
    g.fillRect(0, 0, W, skyH);
    // lávová záře u dna oblohy
    g.globalAlpha = 0.4;
    g.fillStyle = den.glow;
    g.fillRect(0, skyH - 30, W, 30);
    g.globalAlpha = 1;
    // dračí orb (sopečné slunce / měsíc)
    const scx = Math.round(W * 0.82), scy = 32, sr = 17;
    g.globalAlpha = 0.85; pxDisc(g, scx, scy, sr, 3, den.orb);
    g.globalAlpha = 0.5; pxDisc(g, scx - 5, scy - 5, Math.round(sr * 0.55), 3, den.orbH);
    g.globalAlpha = 1;
    // skály / stalagmity v pozadí (špičaté siluety)
    const nRock = 5;
    for (let i = 0; i < nRock; i++) {
      const rx = Math.round((i + 0.5) / nRock * W + (rnd() - 0.5) * 30);
      const rh = 34 + Math.round(rnd() * 34);
      const rw = 22 + Math.round(rnd() * 14);
      const baseY = skyH + 2;
      g.fillStyle = den.rock;
      // trojúhelníková skála (řádky se zužují nahoru)
      for (let yy = 0; yy < rh; yy++) {
        const t = yy / rh;
        const half = Math.round((rw / 2) * (1 - t));
        g.fillRect(rx - half, baseY - yy, half * 2, 1);
      }
    }
    // dno (skála)
    g.fillStyle = den.ground;
    g.fillRect(0, skyH, W, groundH);
    // lávové praskliny ve dně
    g.globalAlpha = animOK ? (0.55 + Math.sin(now / 400) * 0.2) : 0.55;
    g.fillStyle = den.lava;
    for (let i = 0; i < 6; i++) {
      const lx = rnd() * W;
      const lw = 14 + Math.round(rnd() * 28);
      g.fillRect(lx, skyH + 4 + Math.round(rnd() * (groundH - 8)), lw, 2);
    }
    g.globalAlpha = 1;
    // jiskry / popel stoupající vzhůru (animace)
    if (animOK && den.ember) {
      for (let i = 0; i < 8; i++) {
        const ex = ((rnd() * W) + Math.sin(now / 600 + i * 1.4) * 16) % W;
        const ey = skyH - ((now / 22 + i * 36) % (skyH - 10));
        const tw = (Math.sin(now / 180 + i * 2) + 1) / 2;
        g.globalAlpha = 0.3 + tw * 0.55;
        g.fillStyle = i % 3 ? '#ff8a30' : '#ffd060';
        g.fillRect(Math.round(ex), Math.round(ey), 3, 3);
      }
      g.globalAlpha = 1;
    } else if (animOK) {
      // sněhové/ledové vločky pro ledovou oblast (6)
      for (let i = 0; i < 6; i++) {
        const fx = ((rnd() * W) + Math.sin(now / 700 + i) * 20) % W;
        const fy = ((now / 26 + i * 50) % (skyH + 10));
        g.globalAlpha = 0.5;
        g.fillStyle = '#cfe6ff';
        g.fillRect(Math.round(fx), Math.round(fy), 3, 3);
      }
      g.globalAlpha = 1;
    }
  }

  /* ════════ HD pozadí (pilot, jen s ?hd=1 — viz rpg-sprite-core.js, „HD režim“) ════════
     Původní malíř kreslí pruhy po celých pixelech a CELÉ pozadí každý snímek. HD pozadí má plynulé přechody, hladké siluety
     a dvě vrstvy: statickou (jednou do keše) a pohyblivou (záře prasklin, jiskry). Barvy bere z G5_DRAGON stejně jako původní
     malíř, takže se všech 7 oblastí pozná. Dno zůstává tmavé, aby neklesl kontrast spritů (rim light je navržený na tmu). */
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mixc(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return 'rgb(' + [0, 1, 2].map(i => Math.round(A[i] + (B[i] - A[i]) * t)).join(',') + ')'; }
  function rgbaHex(h, a) { const c = hexRgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function ridgeHD(g, W, baseY, hMax, color, rnd) {
    const n = Math.ceil(W / 34) + 1, pts = [];
    for (let i = 0; i <= n; i++) pts.push([Math.round(i * W / n), baseY - hMax * (0.2 + 0.8 * rnd())]);
    g.fillStyle = color; g.beginPath(); g.moveTo(0, baseY); g.lineTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      g.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], (pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2);
    }
    g.lineTo(W, pts[pts.length - 1][1]); g.lineTo(W, baseY); g.closePath(); g.fill();
  }
  /* Body prasklin bere z env.rnd JAKO PRVNÍ — statická i pohyblivá vrstva dostanou stejné (env.rnd je při každém volání
     nový generátor se stejným semínkem), takže záře sedí přesně na prasklinách. */
  function cracksHD(env, W, skyH, H) {
    const rnd = env.rnd, out = [];
    for (let i = 0; i < 7; i++) out.push([rnd() * W, skyH + 5 + rnd() * (H - skyH - 9), 16 + rnd() * 34, (rnd() - 0.5) * 6]);
    return out;
  }
  function crackPath(g, c) { g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[0] + c[2] * 0.5, c[1] + c[3]); g.lineTo(c[0] + c[2], c[1] - c[3] * 0.4); }
  function paintStaticHD(g, env) {
    const W = env.w, H = env.h, den = G5_DRAGON[env.area] || G5_DRAGON[1];
    const skyH = H - Math.round(H * 0.26), K = cracksHD(env, W, skyH, H), rnd = env.rnd, TAU = Math.PI * 2;
    // obloha: tmavý strop → barva oblasti → žhavý opar u obzoru
    const sg = g.createLinearGradient(0, 0, 0, skyH);
    sg.addColorStop(0, mixc(den.sky, '#000000', 0.5)); sg.addColorStop(0.6, den.sky); sg.addColorStop(1, mixc(den.sky, den.glow, 0.45));
    g.fillStyle = sg; g.fillRect(0, 0, W, skyH);
    // orb: záře, kotouč a světlo vlevo nahoře
    const ox = Math.round(W * 0.82), oy = 32, orr = 17;
    let rg = g.createRadialGradient(ox, oy, orr * 0.5, ox, oy, orr * 4.5);
    // slabá záře: sahá až za bosse (0,32 mu v oblasti 5 snížila kontrast obrysu o 13 %, 21. 12. 2026)
    rg.addColorStop(0, rgbaHex(den.orb, 0.12)); rg.addColorStop(1, rgbaHex(den.orb, 0));
    g.fillStyle = rg; g.fillRect(0, 0, W, skyH);
    g.globalAlpha = 0.9; g.fillStyle = den.orb; g.beginPath(); g.arc(ox, oy, orr, 0, TAU); g.fill(); g.globalAlpha = 1;
    rg = g.createRadialGradient(ox - 6, oy - 6, 1, ox - 5, oy - 5, orr * 0.9);
    rg.addColorStop(0, rgbaHex(den.orbH, 0.85)); rg.addColorStop(1, rgbaHex(den.orbH, 0));
    g.fillStyle = rg; g.beginPath(); g.arc(ox, oy, orr, 0, TAU); g.fill();
    // dálka: dva hřebeny
    ridgeHD(g, W, skyH + 1, 58, mixc(den.sky, den.glow, 0.22), rnd);
    ridgeHD(g, W, skyH + 1, 36, mixc(den.rock, '#000000', 0.3), rnd);
    // stalagmity: hladké trojúhelníky, vlevo nahoře světlejší hrana
    for (let i = 0; i < 5; i++) {
      const rx = Math.round((i + 0.5) / 5 * W + (rnd() - 0.5) * 30), rh = 34 + Math.round(rnd() * 34), rw = 22 + Math.round(rnd() * 14), by = skyH + 2;
      const lg = g.createLinearGradient(rx - rw / 2, 0, rx + rw / 2, 0);
      lg.addColorStop(0, mixc(den.rock, den.glow, 0.2)); lg.addColorStop(0.5, den.rock); lg.addColorStop(1, mixc(den.rock, '#000000', 0.45));
      g.fillStyle = lg; g.beginPath(); g.moveTo(rx - rw / 2, by); g.lineTo(rx, by - rh); g.lineTo(rx + rw / 2, by); g.closePath(); g.fill();
    }
    // dno: přechod od žhavého obzoru do tmy
    const gg = g.createLinearGradient(0, skyH, 0, H);
    gg.addColorStop(0, mixc(den.ground, den.glow, 0.16)); gg.addColorStop(0.35, den.ground); gg.addColorStop(1, mixc(den.ground, '#000000', 0.5));
    g.fillStyle = gg; g.fillRect(0, skyH, W, H - skyH);
    // kamínky
    for (let i = 0; i < 26; i++) {
      const px = rnd() * W, py = skyH + 3 + rnd() * (H - skyH - 5), pr = 0.6 + rnd() * 1.1;
      g.globalAlpha = 0.18 + rnd() * 0.18; g.fillStyle = i % 2 ? '#000000' : den.rock;
      g.beginPath(); g.arc(px, py, pr, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    // lávové praskliny: základ (záři dodá pohyblivá vrstva; pod reduced-motion zůstane jen tohle)
    g.strokeStyle = rgbaHex(den.lava, 0.55); g.lineWidth = 1.4; g.lineCap = 'round';
    K.forEach(c => { crackPath(g, c); g.stroke(); });
  }
  function paintAnimHD(g, env) {
    const W = env.w, H = env.h, now = env.now, den = G5_DRAGON[env.area] || G5_DRAGON[1];
    const skyH = H - Math.round(H * 0.26), K = cracksHD(env, W, skyH, H), rnd = env.rnd, TAU = Math.PI * 2;
    g.save();
    g.lineCap = 'round';
    K.forEach((c, i) => {
      const p = 0.5 + 0.5 * Math.sin(now / 420 + i * 1.7);
      g.strokeStyle = rgbaHex(den.lava, 0.10 + 0.14 * p); g.lineWidth = 4; crackPath(g, c); g.stroke();
      g.strokeStyle = rgbaHex(den.lava, 0.45 + 0.35 * p); g.lineWidth = 1.2; crackPath(g, c); g.stroke();
    });
    if (den.ember) {
      for (let i = 0; i < 12; i++) {                         // jiskry stoupají od obzoru
        const ex = ((rnd() * W) + Math.sin(now / 600 + i * 1.4) * 16 + W) % W, ey = skyH + 6 - ((now / 24 + i * 34) % (skyH + 6));
        const tw = (Math.sin(now / 180 + i * 2) + 1) / 2;
        g.globalAlpha = 0.25 + tw * 0.6; g.fillStyle = i % 3 ? '#ff8a30' : '#ffd060';
        g.beginPath(); g.arc(ex, ey, 0.9 + tw * 1.3, 0, TAU); g.fill();
      }
    } else {
      for (let i = 0; i < 9; i++) {                          // ledová oblast: vločky padají
        const fx = ((rnd() * W) + Math.sin(now / 700 + i) * 20 + W) % W, fy = ((now / 30 + i * 46) % (skyH + 10)) - 4;
        g.globalAlpha = 0.5; g.fillStyle = '#cfe6ff';
        g.beginPath(); g.arc(fx, fy, 1.3, 0, TAU); g.fill();
      }
    }
    g.restore();
  }

  const backdrop = {
    /* dno jeskyně na H*0.74 (groundH = H*0.26). Krok A sem zkopíroval 0.46 z devítky —
       dnes to nikdo nečte, ale fáze 04 by podle toho vrstvila. */
    horizon: 0.74,
    seed: a => a * 97 + 13,   // PŮVODNÍ seed — jinak se rozložení posune
    /* Pozadí se odjakživa překresluje celé každý snímek, proto `fullAnim`
       a obě vrstvy volají téhož malíře: statická s vypnutým blikáním,
       pohyblivá se zapnutým. Rozdělit ho na „staticky pozadí, pohyblivě
       jen blikání“ nejde — změnilo by se pořadí kreslení. */
    fullAnim: true,
    paintStatic(g, env) { paintSky(g, env, false); },
    paintAnim(g, env)   { paintSky(g, env, env.animOK); },
    /* jen v HD režimu jádra (?hd=1); bez nich nebo mimo HD platí původní malíř výše */
    paintStaticHD, paintAnimHD
  };

  /* Neon oblasti = akcent bosse. V kroku A se nepoužije (rim je vypnutý). */
  const AREAS = {
    1: { neon: '#e04040' },
    2: { neon: '#ff8a2e' },
    3: { neon: '#c89040' },
    4: { neon: '#a060d8' },
    5: { neon: '#ff7028' },
    6: { neon: '#4a92d8' },
    7: { neon: '#e0b038' },
  };

  /* ══ HD kresby (jen za ?hd=1; 16.–17. 12. 2026, Vojtova výtka „HD vypadá strašně uměle“) ══
     Strojové vyhlazení (Scale2x + filtr) si u malých postav tvary domýšlelo: z úst udělalo zubatou tlamu,
     z opasku ovál, světelný lem rozteklo. Místo něj jsou tady RUČNĚ dokreslené mřížky ve 2× jemnějším
     rozlišení (každá buňka původní kresby = 2 × 2 body). Jádro je v HD kreslí ostře (bez rozmazání) přes
     stejné pole jako původní mřížku; kde HD kresba chybí, kreslí ostře původní. Jen znaky existujících
     palet: hrdina nesmí mít nový znak, protože skiny přebarvují jen 2, 3, 4, A, a. Bossové a parťák mají
     navíc světlý tón `h` ve své paletě. Pózy hrdiny se odvozují z IDLE0_HD stejně jako z IDLE0 (×2):
     řádky 26–29 jsou stejné (nádech je vypouští), předloktí a štít ve sloupcích 28–39. */
  const padHD = (rows, n, w) => rows.concat(Array(n - rows.length).fill('.'.repeat(w)));
  const W2 = 40;
  const IDLE0_HD = padHD([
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
    '....KAAAAa4444444444A4433K.......KAAAAK.',
    '......O4A444YWYY44444433K.......KAAAAAaK',
    '......O4A444yYYy44444433K.......KAAAAAaK',
    '......O4A44444444444444433KKGGGGKAAAYYaK',
    '......O4A44444444444444433KKGGGGKAAAYYaK',
    '......O4A44444444444444433KKGGGGKAAAYYaK',
    '......O4A44444444444444433KKGGGGKAAAYYaK',
    '......O4A444444444444433K.......KAAAAaaK',
    '......O4A444444444444433K.......KaAAaaaK',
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
    '.....KKKKKKKKKKKKKKKKKKKKKK.............'
  ], 58, W2);
  const paste2 = (gr, r, c, s) => { gr[r] = (gr[r].slice(0, c) + s + gr[r].slice(c + s.length)).slice(0, W2); };
  function stripProp2(gr) {
    const out = gr.map(r => r.slice(0, 32) + '........');
    for (let r = 26; r <= 29; r++) paste2(out, r, 28, '....');
    return bezOstruvku(out);
  }
  /* Zbytky rekvizity po odebrání (19. 12. 2026): ostrůvek pod 10 bodů, který se tělesa nedotýká ani rohem, pryč — jinak u ruky
     ve švihu, seku a výstřelu visely tečky z hůlky či pochodně (3. roč. 6 + 2 + 1 bod, 6. a 7. roč. 1–2 body). */
  function bezOstruvku(g) {
    const h = g.length, w = g[0].length, seen = new Uint8Array(h * w), rows = g.map(r => r.split(''));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (rows[y][x] === '.' || seen[y * w + x]) continue;
      const st = [[y, x]], cells = []; seen[y * w + x] = 1;
      while (st.length) {
        const [a, b] = st.pop(); cells.push([a, b]);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const yy = a + dy, xx = b + dx;
          if (yy >= 0 && yy < h && xx >= 0 && xx < w && rows[yy][xx] !== '.' && !seen[yy * w + xx]) { seen[yy * w + xx] = 1; st.push([yy, xx]); }
        }
      }
      if (cells.length < 10) cells.forEach(([a, b]) => { rows[a][b] = '.'; });
    }
    return rows.map(r => r.join(''));
  }
  const WINDUP_HD = stripProp2(IDLE0_HD.slice());
  paste2(WINDUP_HD, 0, 27, 'KKKKKKKKKKKK'); paste2(WINDUP_HD, 1, 26, 'KWWWWWWWWWWWWK');
  paste2(WINDUP_HD, 2, 28, 'KwwWWWWWWWWK'); paste2(WINDUP_HD, 3, 28, 'KKKKKKKKKKKK');
  paste2(WINDUP_HD, 4, 32, 'KYYYYYYK'); paste2(WINDUP_HD, 5, 32, 'KyyyyyyK');
  const SLASH_HD = stripProp2(IDLE0_HD.slice());
  paste2(SLASH_HD, 24, 27, 'KKKKKKKKKKKK'); paste2(SLASH_HD, 25, 26, 'KWWWWWWWWWWWWK');
  paste2(SLASH_HD, 26, 26, 'KwwWWWWWWWWwwK'); paste2(SLASH_HD, 27, 27, 'KKKKKKKKKKKK');
  const SHOOT_HD = stripProp2(IDLE0_HD.slice());
  paste2(SHOOT_HD, 26, 26, 'KGGGGGWWWWAA'); paste2(SHOOT_HD, 27, 26, 'KGGGGGwwwwAA'); paste2(SHOOT_HD, 28, 26, 'KKKKKK');
  /* Ruce (20. 12. 2026, Vojta: „doladit ruce a detaily“): rukáv, manžeta a dlaň u rekvizity, zdvižená paže v nápřahu,
     pěst na jílci v seku a výstřelu, zdvižená dlaň při kouzlu. Paže k pózám se kreslí do kresby BEZ ruky u rekvizity,
     ruka u rekvizity se do IDLE0_HD přidá až potom (nádech, kouzlo i zásah ji zdědí). k2 = paste2, kde '_' nechá bod. */
  const k2 = (gr, r, c, s) => { gr[r] = gr[r].split('').map((z, x) => (x >= c && x < c + s.length && s[x - c] !== '_') ? s[x - c] : z).join(''); };
  k2(WINDUP_HD, 3, 26, '_KKKKK'); k2(WINDUP_HD, 4, 26, 'KAAAAaK'); k2(WINDUP_HD, 5, 26, 'KAKKKaK');
  k2(WINDUP_HD, 6, 26, 'KAAAAaK'); k2(WINDUP_HD, 7, 26, 'KaKKKaK'); k2(WINDUP_HD, 8, 26, 'KaaaaaK');
  k2(WINDUP_HD, 9, 26, 'KKYYyKK'); k2(WINDUP_HD, 10, 27, 'K4443K'); k2(WINDUP_HD, 11, 27, 'K4443K');
  k2(WINDUP_HD, 12, 27, 'K4443K'); k2(WINDUP_HD, 13, 27, 'K4443K'); k2(WINDUP_HD, 14, 27, 'K4443K');
  k2(WINDUP_HD, 15, 27, 'K4443K'); k2(WINDUP_HD, 16, 27, 'K4443K'); k2(WINDUP_HD, 17, 27, 'K4443K');
  k2(WINDUP_HD, 18, 27, 'K4443K'); k2(WINDUP_HD, 19, 27, 'K4443K'); k2(WINDUP_HD, 20, 26, 'K44443K');
  k2(WINDUP_HD, 21, 25, 'K444443K'); k2(WINDUP_HD, 22, 24, '4444443K'); k2(WINDUP_HD, 23, 25, '333333K');
  k2(WINDUP_HD, 24, 25, 'KKKKKK'); k2(WINDUP_HD, 26, 26, 'K.'); k2(WINDUP_HD, 27, 26, 'K.');
  k2(WINDUP_HD, 28, 26, 'K.'); k2(WINDUP_HD, 29, 26, 'K.');
  k2(SLASH_HD, 22, 21, '_KKKKK_'); k2(SLASH_HD, 23, 21, 'KAAAAaK'); k2(SLASH_HD, 24, 21, 'KAKKKaK');
  k2(SLASH_HD, 25, 21, 'KAAAAaK'); k2(SLASH_HD, 26, 21, 'KaKKKaK'); k2(SLASH_HD, 27, 21, 'KaaaaaK');
  k2(SLASH_HD, 28, 21, '_KKKKK_'); k2(SLASH_HD, 22, 28, 'KK'); k2(SLASH_HD, 23, 27, 'KYK');
  k2(SLASH_HD, 24, 27, 'KYK'); k2(SLASH_HD, 25, 27, 'KYy'); k2(SLASH_HD, 26, 27, 'KYy');
  k2(SLASH_HD, 27, 27, 'KYK'); k2(SLASH_HD, 28, 27, 'KYK'); k2(SLASH_HD, 29, 27, 'KyK');
  k2(SLASH_HD, 30, 28, 'K');
  k2(SHOOT_HD, 24, 26, '_KKKK_'); k2(SHOOT_HD, 25, 26, 'KAAAaK'); k2(SHOOT_HD, 26, 26, 'KAKKaK');
  k2(SHOOT_HD, 27, 26, 'KAAAaK'); k2(SHOOT_HD, 28, 26, 'KaKKaK'); k2(SHOOT_HD, 29, 26, 'KaaaaK');
  k2(SHOOT_HD, 30, 26, '_KKKK_');
  k2(IDLE0_HD, 23, 25, '____KKK'); k2(IDLE0_HD, 24, 25, '___KKAAK'); k2(IDLE0_HD, 25, 25, 'KKKKAAAaK');
  k2(IDLE0_HD, 26, 25, '443YKAAaK'); k2(IDLE0_HD, 27, 25, '443YKAAaK'); k2(IDLE0_HD, 28, 25, '443YKAAaK');
  k2(IDLE0_HD, 29, 25, '443YKAAaK'); k2(IDLE0_HD, 30, 25, 'KKKKKaaaK'); k2(IDLE0_HD, 31, 25, '____KKKK');
  const IDLE1_HD = ['.'.repeat(W2), '.'.repeat(W2)].concat(IDLE0_HD.slice(0, 28)).concat(IDLE0_HD.slice(30));
  const CAST_HD = IDLE0_HD.slice();
  paste2(CAST_HD, 8, 2, 'A'); paste2(CAST_HD, 9, 1, 'AeA'); paste2(CAST_HD, 10, 0, 'AeeeA');
  paste2(CAST_HD, 11, 1, 'AeA'); paste2(CAST_HD, 12, 2, 'A');
  paste2(CAST_HD, 13, 4, 'a'); paste2(CAST_HD, 14, 3, 'aAa'); paste2(CAST_HD, 15, 4, 'a');
  k2(CAST_HD, 16, 1, '_K_K_K_'); k2(CAST_HD, 17, 1, 'KAKAKAK'); k2(CAST_HD, 18, 1, 'KAKAKAK');
  k2(CAST_HD, 19, 1, 'KAAAAaK'); k2(CAST_HD, 20, 1, 'KaaaaaK'); k2(CAST_HD, 21, 1, 'KKYYyKK');
  k2(CAST_HD, 22, 1, '_K443KK'); k2(CAST_HD, 23, 1, '_K4443'); k2(CAST_HD, 24, 1, '__KK33');
  const HIT_HD = IDLE0_HD.map(r => r.replace(/A/g, 'a').replace(/O/g, 'K'));
  const COMPANION_HD = [[
    '....YY............YY........',
    '....YYK..........KYY........',
    '....YYK..........KYY........',
    '.....YYKK......KKSYYK.......',
    '......KKhKKKKKKhhSSSKK......',
    '......KKShhhhhhSSSSSKKK.....',
    '.....KhSWWRRSSSSRRWWShK.....',
    '....KhSSWWRRSSSSRRWWSSSK....',
    '....KhSSSSSSKKKKSSSSSSSK....',
    '...KssSSSSSSKKKKSSSSSSssK...',
    '...KssKKSSSSYYYYSSSSKKssK...',
    '.KKsssKKSSSSYYYYSSSSKKsssKK.',
    'KsssssKKSSSSSSSSSSSSKKsssssK',
    'KsssssKKSSSSSSSSSSSSKKsssssK',
    '.KKsssKKSSSSSSSSSSSSKKsssKK.',
    '...KssKKSSSSSSSSSSSSKKssK...',
    '...KsSSSCCCCCCCCCCCCSSssK...',
    '....KhSSCCCCCCCCCCCCSSSK....',
    '....KhSSCCCCCCCCCCCCSSSK....',
    '.....KhSCCCCCCCCCCCCSSK.....',
    '.....KhSSSSSSSSSSSssSSK.....',
    '......KhSSSSSSSSSsKKYK......',
    '......KKSSKKSSSssK..YY......',
    '.......KKKKKKKKKK...YY......',
    '........KssssKK....YYY......',
    '........KsssK.....YYY.......',
    '.......KssssK.....YYK.......',
    '.......KKKKK......YY........'
  ], [
    '....YY............YY........',
    '....YYK..........KYY........',
    '....YYK..........KYY........',
    '.....YYKK......KKSYYK.......',
    '......KKhKKKKKKhhSSSKK......',
    '......KKShhhhhhSSSSSKKK.....',
    '.....KhSWWRRSSSSRRWWShK.....',
    '....KhSSWWRRSSSSRRWWSSSK....',
    '....KhSSSSSSKKKKSSSSSSSK....',
    '...KssSSSSSSKKKKSSSSSSssK...',
    'KKKsssKKSSSSYYYYSSSSKKsssKKK',
    'KKKsssKKSSSSYYYYSSSSKKsssKKK',
    '.KKsssKKSSSSSSSSSSSSKKsssKK.',
    '...KssKKSSSSSSSSSSSSKKssK...',
    '...KsSSSSSSSSSSSSSSSSSssK...',
    '....KhSSSSSSSSSSSSSSSSSK....',
    '....KhSSCCCCCCCCCCCCSSSK....',
    '....KhSSCCCCCCCCCCCCSSSK....',
    '....KhSSCCCCCCCCCCCCSSSK....',
    '.....KhSCCCCCCCCCCCCSSK.....',
    '.....KhSSSSSSSSSSSssSSK.....',
    '......KhSSSSSSSSSsKKYK......',
    '......KKKKSSSssssK..YY......',
    '......KKKKKKKKKKK...YY......',
    '......KssssKK......YYY......',
    '.....KssssK.......YYY.......',
    '.....KssssK.......YYK.......',
    '.....KKKKK........YY........'
  ]];
  /* Oba snímky bosse jsou v předloze shodné (pohyb dělá jádro), proto i HD má jeden. */
  const BOSS_HD = {
    1: (g => [g, g])(padHD([
      '......KK..................KK........',
      '.....KhK..................KhK.......',
      '.....KhAK................KAhK.......',
      '....KhAAK................KAAhK......',
      '....KhAAAK..............AAAAhK......',
      '....KhAAAMK............KMAAAhK......',
      '...KhAAAAAMKKKKKKKKKKKAMAAAAAhK.....',
      '..KhAAAAAAAhhhhhhhhhhhhAAAAAAAhK....',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAhK....',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAhK....',
      '..KhAAAAWWWWRRAAAAAARRWWWWAAAAhK....',
      '..KhAAAAWWWWRRAAAAAARRWWWWAAAAhK....',
      '..KhAAAAWWKKRRAAAAAARRKKWWAAAAhK....',
      '..KhAAAAWWKKRRAAAAAARRKKWWAAAAhK....',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAhK....',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAhK....',
      '.KMMAAAAAAAAAAAAAAAAAAAAAAAAAAMMK...',
      '.KMMAAAAAAAAAAAAAAAAAAAAAAAAAAMMK...',
      '.KMMAAAAAAKKKKKKKKKKKKKKKKAAAAMMK...',
      '.KMMAAAAAAKKKKKKKKKKKKKKKKAAAAMMK...',
      '.KMMAAAAKKWWKKWWKKWWKKWWKKWWAAMMK...',
      '.KMMAAAAKKWWKKWWKKWWKKWWKKWWAAMMK...',
      '.KMMAAAAKKRRRRRRRRRRRRRRRRKKAAMMK...',
      '.KMMAAAAKKRRRRRRRRRRRRRRRRKKAAMMK...',
      '.KMMAAAAKKWWKKWWKKWWKKWWKKWWAAMMK...',
      '.KMMAAAAKKWWKKWWKKWWKKWWKKWWAAMMK...',
      '..KMMMAAAAKKKKKKKKKKKKKKKKAAAMMM....',
      '..KMMMAAAAKKKKKKKKKKKKKKKKAAAMMM....',
      '...KMMMMAAAAAAAAAAAAAAAAAAAMMMK.....',
      '...KMMMMAAAAAAAAAAAAAAAAAAAMMMK.....',
      '....KMMMMMAAAAAAAAAAAAAAAAMMMK......',
      '.....KMMMMAAAAAAAAAAAAAAAMMMK.......',
      '......KKMMAAAAAAAAAAAAAAMMKK........',
      '........KMMMAAAAAAAAAAMMMK..........',
      '....KMK..KMMMMAAAAAAMMMMK..KMK......',
      '....KMK...KMMMMMMMMMMMMK...KMK......',
      '....KK......KMMMMMMMMK......KK......',
      '............KMMKKKKMMK..............',
      '............KMMK..KMMK..............',
      '............KKKK..KKKK..............'
    ], 48, 36)),
    2: (g => [g, g])(padHD([
      '....................................',
      '....................................',
      '................RRRR................',
      '...............KRRRRK...............',
      '..............RRWWWWRR..............',
      '.............KRRWWWWRRK.............',
      '............RRWWAAAAWWRR............',
      '...........KRRWWAAAAWWRRK...........',
      '..........KKKKAAAAAAAAKKKK..........',
      '.........KKKKKAAAAAAAAKKKKK.........',
      '.........KhAAAAAAAAAAAAAAhK.........',
      '.......KKAAAAAAAAAAAAAAAAAAKK.......',
      '.......KhAAAWWWWAAAAWWWWAAAhK.......',
      '......KhAAAAWWWWAAAAWWWWAAAAAK......',
      '......KhAAAAWWKKAAAAWWKKAAAAAK......',
      '......KhAAAAWWKKAAAAWWKKAAAAAK......',
      '......KhAAAAAAAAAAAAAAAAAAAAAK......',
      '.....KMMAAAAAAAAAAAAAAAAAAAAMMK.....',
      '.....KMMAAAAAAKKKKKKKKAAAAAAMMMKK...',
      '....KMMMAAAAAAKKKKKKKKAAAAAAMMAhKK..',
      '....KMMMAAAAKKWWWWWWWWKKAAAAMMAAAK..',
      '....KMMMAAAAKKWWWWWWWWKKAAAAMMAAAK..',
      '....KMMMAAAAAAAAAAAAAAAAAAAAMMAAAK..',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMAAAAK.',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMMMAAhK',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMAAAK',
      '..KMMMAAAAAAAAAAAAAAAAAAAAAAMMKKAAAK',
      '..KMMMAAAAAAAAAAAAAAAAAAAAAAMMKKAMMK',
      '..KMMMAAAAAAAAAAAAAAAAAAAAMMMMMKMKK.',
      '...KMMAAAAAAAAAAAAAAAAAAAAMMMMMKK...',
      '...KKMMMMMAAAAAAAAAAAAMMMMMMMKK.....',
      '.....KMMMMAAAAAAAAAAAAMMMMKKK.......',
      '.....KKMMMMMMMAAAAMMMMMMMK..........',
      '.......KKKMMMMAAAAMMMMMKK...........',
      '..........KMMMMMAAMMMMK....KK.......',
      '..........KMMMKKMAMMMK....KMMK......',
      '.........KMMMK..KMMMMK...KhAAK......',
      '........KMMMK....KMMMK..KMAMK.......',
      '........KKMKK....KKMKK..KMMKK.......',
      '.........KK........KK....KK.........'
    ], 48, 36)),
    3: (g => [g, g])(padHD([
      '....................................',
      '....................................',
      '.......KKKKKKKKKKKKKKKKKKKKKK.......',
      '.....KKhhhhhhhhhhhhhhhhhhhhhhKK.....',
      '.....KhAAAAAAAAAAAAAAAAAAAAAAhK.....',
      '....KhAAAAAAAAAAAAAAAAAAAAAAAAAK....',
      '....KhAAMMMMAAMMMMMMMMAAMMMMAAAK....',
      '....KhAAMMMMAAMMMMMMMMAAMMMMAAAK....',
      '....KhAAMMRRRRMMAAAAMMRRRRMMAAAK....',
      '....KhAAMMRRRRMMAAAAMMRRRRMMAAAK....',
      '....KhAAMMRRRRMMAAAAMMRRRRMMAAAK....',
      '....KhAAMMRRRRMMAAAAMMRRRRMMAAAK....',
      '....KhAAMMMMMMAAAAAAMMMMMMMMAAAK....',
      '....KhAAMMMMMMAAAAAAMMMMMMMMAAAK....',
      '....KhAAAAAAAAKKKKKKKKAAAAAAAAAK....',
      '....KhAAAAAAAAKKKKKKKKAAAAAAAAAK....',
      '....KhAAAAAAKKWWWWWWWWKKAAAAAAAK....',
      '....KhAAAAAAKKWWWWWWWWKKAAAAAAAK....',
      '....KKKKKKKKKKKKKKKKKKKKKKKKKKKK....',
      '...KKaKKKKKKKKKKKKKKKKKKKKKKKKaKK...',
      'KKKhAAAAAAAAAAAAAAAAAAAAAAAAAAAAhKKK',
      'KKMMAAAAAAAAAAAAAAAAAAAAAAAAAAAAMMKK',
      'KMMMAAAAMMMMAAAAAAAAAAAAMMMMAAAAMMMK',
      'KMMMAAAAMMMMAAAAAAAAAAAAMMMMAAAAMMMK',
      'KMMMAAAAMMMMAAAAAAAAAAAAMMMMAAAAMMMK',
      'KMMMAAAAMMMMAAAAAAAAAAAAMMMMAAAAMMMK',
      'KMMMAAAAAAAAAAAAAAAAAAAAAAAAAAAAMMMK',
      'KMMMAAAAAAAAAAAAAAAAAAAAAAAAAAAAMMMK',
      'KMMMAAAAAAAAAAAAAAAAAAAAAAAAAAAAMMMK',
      'KMMMAAAAAAAAAAAAAAAAAAAAAAAAAAAAMMMK',
      'KKMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMMKK',
      'KKKMAAAAAAAAAAAAAAAAAAAAAAAAAAAAMKKK',
      '...KhAKKKKAAMMAAAAAAAAMMAAKKKKAAK...',
      '....KKKKKKKAKKAAAAAAAAKKAKKKKKKK....',
      '....KMMMMMMK..KhAAAAAK..KMMMMMMK....',
      '....KMMMMMMK..KhAAAAAK..KMMMMMMK....',
      '....KMMMMMMK..KhAAAAAK..KMMMMMMK....',
      '....KMMMMMMK..KhAAAAAK..KMMMMMMK....',
      '....KKMMMMKK..KKMMMMKK..KKMMMMKK....',
      '.....KKKKKK....KKKKKK....KKKKKK.....'
    ], 48, 36)),
    4: (g => [g, g])(padHD([
      '..............KKKK..................',
      '.............KhhhhK.................',
      '.............KhAAAK.........KK......',
      '...........KKAAAAAAKK......KhhK.....',
      '....KK.....KhAAAAAAhK......KhAK.....',
      '....KKK...KhAAAAAAAAAK...KKAAAAK....',
      '....KKK...KhAAWWWWAAAK...KhAAAAK....',
      '....KKAK..KhAAWWWWAAAK..KhAAAAAK....',
      '....KhAhKKKAAAWWWWAAAKKKKAAAAAAK....',
      '....KhAAhhKAAAWWWWAAAKhhAAAAAAAK....',
      '....KhAAAAKKAAAAAAAAKKAAAAAAAAAK....',
      '.....KhAAAKKAAAAAAAAKKAAAAAAAAAK....',
      '.....KhAAAAAAAAAAAAAAAAAAAAAAAAK....',
      '......KhAAAAAAAAAAAAAAAAAAAAAAAK....',
      '......KhAAAAAAMMMMMMMMAAAAAAAAAK....',
      '......KhAAAAAAMMMMMMMMAAAAAAAAAK....',
      '......KhAAAAMMWWWWWWWWMMAAAAAAAK....',
      '.....KhAAAAAMMWWWWWWWWMMAAAAAAAAK...',
      '.....KhAAAAAMMWWKKKKWWMMAAAAAAAAK...',
      '....KhAAAAAAMMWWKKKKWWMMAAAAAAAAAK..',
      '....KhAAAAAAMMWWWWWWWWMMAAAAAAAAAK..',
      '....KhAAAAAAMMWWWWWWWWMMAAAAAAAAAK..',
      '....KhAAAAAAAAMMMMMMMMAAAAAAAAAAAK..',
      '.....KhAAAAAAAMMMMMMMMAAAAAAAAAAAK..',
      '.....KKAAAAAAAAAAAAAAAAAAAAAAAKKKK..',
      '.......KhAAAAAAAAAAAAAAAAAAAAAKKAK..',
      '.......KKAAAAAAAAAAAAAAAAAAAMMKAAK..',
      '.........KhAAAAAAAAAAAAAAAAMKKKAAAK.',
      '.........KKMMAAAAAAAAAAAAMMK..KhAAhK',
      '...........KKMAAAAAAAAAAMKK....KhAAK',
      '......KK.....KhAAAAAAAAAK......KKMKK',
      '.....KhhK.....KhAAAAAAAK.........KKK',
      '.....KhAK.....KhAAAAAAAK............',
      '....KhAAAKK...KhAAAAAAAK............',
      '....KhAAAhK...KhAAAAAAAK............',
      '.....KhAAAAK..KhAAAAAAAKK...........',
      '.....KKMMMKKKKKAAAAAAAAKKK..........',
      '.......KKKKKKKKAAAAAAAAKKK..........',
      '...........KKKKKMMMMMMKKK...........',
      '.............KKKKKKKKKK.............'
    ], 48, 36)),
    5: (g => [g, g])(padHD([
      '....................................',
      '....................................',
      '........RR............RR............',
      '.......KRRK..........KRRK...........',
      '......RRWWRR........RRWWRR..........',
      '.....KRRWWRRK......KRRWWRRK.........',
      '....KKKKAAKKKK....KKKKAAKKKK........',
      '...KKKKKAAKKKKK..KKKKKAAKKKKK.......',
      '...KhAAAaaAAAhhKKhhAAAaaAAAhK.......',
      '.KKAAAAAaaAAAAAhhAAAAAaaAAAAAKK.....',
      'KhhAAARRRRAAAAAAAAAAAARRRRAAAhK.....',
      'KhAAAARRRRAAAAAAAAAAAARRRRAAAAAK....',
      'KhAAAAWWWWAAAAAAAAAAAAWWWWAAAAAK....',
      'KhAAAAWWWWAAAAAAAAAAAAWWWWAAAAAK....',
      'KhAAAAAAAAAAaaaaaaaaAAAAAAAAAAAK....',
      'KhAAAAAAAAAAaaaaaaaaAAAAAAAAAAAK....',
      'KhAAAARRAAAAaaRRRRaaAAAAAARRAAAK....',
      'KhAAAARRAAAAaaRRRRaaAAAAAARRAAAAK...',
      'KhAAAAAARRAAAAaaaaAAAAAARRAAAAAAK...',
      'KhAAAAAARRAAAAaaaaAAAAAARRAAAAAAAK..',
      'KhAAAAAAAARRRRRRRRRRRRRRAAAAAAAAAK..',
      'KhAAAAAAAARRRRRRRRRRRRRRAAAAAAAAAK..',
      'KhAAAARRAAAAAAAAAAAAAAAAAAAARRAAAK..',
      'KhAAAARRAAAAAAAAAAAAAAAAAAAARRAAK...',
      '.KhAAAAAAAAARRRRRRRRRRRRAAAAAAKKK...',
      '..KhAAAAAAAARRRRRRRRRRRRAAAAAAKK....',
      '..KhAAAARRAAAAAAAAAAAAAAAARRAAAK....',
      '...KhAAARRAAAAAAAAAAAAAAAARRAAAK....',
      '...KhAAAAAAAAARRRRRRRRAAAAAAAAAK....',
      '....KhAAAAAAAARRRRRRRRAAAAAAAAK.....',
      '....KhAAAARRAAAAAAAAAAAARRAAAAK.....',
      '.....KhAAARRAAAAAAAAAAAARRAAAK......',
      '.....KhAAAAAAAAARRRRAAAAAAAAAK......',
      '......KhAAAAAAAARRRRAAAAAAAMK.......',
      '......KhAAAARRAAAAAAAARRAAAKK.......',
      '.......KhAAARRAAAAAAAARRAMK.........',
      '.......KKAAAAAAAAAAAAAAAKKK.........',
      '.........KhAAAAAAAAAAAAMKK..........',
      '.........KKMMMMMMMMMMMMKK...........',
      '...........KKKKKKKKKKKK.............'
    ], 48, 36)),
    6: (g => [g, g])(padHD([
      '....WW....................WW........',
      '...KWWK..................KWWK.......',
      '..WWKKWW................WWKKWW......',
      '..WWKKWWK..............KWWKKWW......',
      '..WWKKAAWW............WWAAKKWW......',
      '..WWKKAAWWK..........KWWAAKKWW......',
      '...KKKAAAAKKK......KKKAAAAKK........',
      '....KKAAAAKKKKK..KKKKKAAAAKK........',
      '....KhAAAAAAAKKKKKKAAAAAAAAAK.......',
      '...KhAAAAAAAAAAhhAAAAAAAAAAAhKK.....',
      '...KhAAAAAAAAAAAAAAAAAAAAAAAAhK.....',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAAK....',
      '..KhAAAAWWWWWWAAAAWWWWWWAAAAAAAK....',
      '..KhAAAAWWWWWWAAAAWWWWWWAAAAAAAK....',
      '..KhAAAAWWKKWWAAAAWWKKWWAAAAAAAK....',
      '..KhAAAAWWKKWWAAAAWWKKWWAAAAAAAK....',
      '..KMMMAAAAAAAAAAAAAAAAAAAAAAMMMK....',
      '.KMMMMAAAAAAAAAAAAAAAAAAAAAAMMMMK...',
      'KMMMAAAAAAKKKKKKKKKKKKKKKKAAAAMMK...',
      'KMMMAAAAAAKKKKKKKKKKKKKKKKAAAAMMMK..',
      'KMMMAAAAKKWWKKWWKKWWKKWWKKWWAAMMMK..',
      'KMMMAAAAKKWWKKWWKKWWKKWWKKWWAAMMMK..',
      'KMMMAAAAAAKKKKKKKKKKKKKKKKAAAAMMMK..',
      'KMMMAAAAAAKKKKKKKKKKKKKKKKAAAAMMK...',
      '.KKMMMMMAAAAAAAAAAAAAAAAAAAAMMMMK...',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMMK....',
      '....KKMMMMAAAAAAAAAAAAAAAAMMMMKK....',
      '....KKMMMMAAAAAAAAAAAAAAAAMMMMKK....',
      '..WW..KKMMMMAAAAAAAAAAAAMMMMKK..WW..',
      '.KWW..KKKMMMAAAAAAAAAAAAMMMKKK..WWK.',
      'WWKKWW..KMMMAAAAAAAAAAAAMMMK..WWKKWW',
      'WWKKWW..KMMMAAAAAAAAAAAAMMMK..WWKKWW',
      '.KWWK...KMMMAAAAAAAAAAAAMMMK...KWWK.',
      '..WW....KMMMAAAAAAAAAAAAMMMK....WW..',
      '........KKMMMMMMMMMMMMMMMMKK........',
      '.........KKMMMMMMKKMMMMMMKK.........',
      '...........KKMMKK..KKMMKK...........',
      '.............KK......KK.............'
    ], 48, 36)),
    7: (g => [g, g])(padHD([
      '....KK....KK........KK....KK........',
      '...KhhK..KhhK......KhhK..KhhK.......',
      '...KhAhKKhAAK......KhAhKKhAAK.......',
      '..KhAAAhhAAAAK....KhAAAhhAAAAK......',
      '..KhAAAAAAAAAK....KhAAAAAAAAAK......',
      '...KhAAAAAAAAKK..KKAAAAAAAAMK.......',
      '...KKMAAAAAAKKKKKKKKAAAAAAMKK.......',
      '.....KhAAAAAKKKKKKKKAAAAAAK.........',
      '......KKWWAAWWAAAAWWAAWWKK..........',
      '......KKWWAAWWAAAAWWAAWWKK..........',
      '.....KhAAAAAAAAAAAAAAAAAAAK.........',
      '...KKhAAAAAAAAAAAAAAAAAAAAhKK.......',
      '...KhAAAAAKKKKKKKKKKKKAAAAAhK.......',
      '..KhAAAAAAKKKKKKKKKKKKAAAAAAAKK.....',
      '..KhAAAAKKWWRRWWWWRRWWKKAAAAAhK.....',
      '.KMMAAAAKKWWRRWWWWRRWWKKAAAAAAMKK...',
      'KMMMAAAAKKWWKKWWWWKKWWKKAAAAAAMMK...',
      'KMMMAAAAKKWWKKWWWWKKWWKKAAAAAAMMMK..',
      'KMMMAAAAAAAAAAAAAAAAAAAAAAAAAAMMMK..',
      'KMMMAAAAAAAAAAAAAAAAAAAAAAAAAAMMMK..',
      'KMMMAAAAAAKKKKKKKKKKKKKKKKAAAAMMMK..',
      'KMMMAAAAAAKKKKKKKKKKKKKKKKAAAAMMMK..',
      'KMMMAAAAKKRRRRRRRRRRRRRRRRKKAAMMMK..',
      'KMMMAAAAKKRRRRRRRRRRRRRRRRKKAAMMMK..',
      'KMMMAAAAAAKKWWKKWWKKWWKKKKAAAAMMMK..',
      'KMMMAAAAAAKKWWKKWWKKWWKKKKAAAAMMK...',
      '.KMMMMAAAAAAAAAAAAAAAAAAAAAAMMMK....',
      '..KMMMAAAAAAAAAAAAAAAAAAAAAAMMMK....',
      '..KMMMMMAAAAAAWWWWWWWWAAAAAAMMMMKK..',
      '...KMMMMAAAAAAWWWWWWWWAAAAAAMMMMMK..',
      '...KKMMMMMAAAAWWWWWWWWAAAAMMMMMKK...',
      '.....KMMMMAAAAWWWWWWWWAAAAMMMMK.....',
      '......KMMMMMAAAAAAAAAAAAMMMMMK......',
      '......KMKKMMAAAAAAAAAAAAMMKKMK......',
      '.....KMK..KMMMAAAAAAAAMMMK..KMK.....',
      '....KMK....KMMAAAAAAAAMMK....KMK....',
      '....KKK....KMMMMMMMMMMMMK....KKK....',
      '....KK......KMMMMKKMMMMK......KK....',
      '............KKMKK..KKMKK............',
      '.............KK......KK.............'
    ], 48, 36))
  };

  const WORLD5 = {
    id: 5,
    /* bossPad 14: starý engine měl bosse na pevných 186 px. */
    arena: { h: 200, groundPad: 14, bossPad: 14, heroX: 0.12, bossX: 0.58 },
    hero: {
      cols: 20, rows: 29, legacyRows: 24,   // legacyRows = kotva drawHeroOn
      scale: 5, pal: PAL_HERO, skins: HERO_SKINS,
      grids: { idle: [IDLE0, IDLE1], windup: WINDUP, slash: SLASH,
               cast: CAST, shoot: SHOOT, hit: HIT },
      hd: { idle: [IDLE0_HD, IDLE1_HD], windup: WINDUP_HD, slash: SLASH_HD,
            cast: CAST_HD, shoot: SHOOT_HD, hit: HIT_HD }
    },
    /* dx 96 = staré hp.x + 18*SCALE + 6; výchozí (18−2)*5+6 = 86 by parťáka
       posunulo o 10 px doleva.  `jet` = jiskřičky pod parťákem — bez nich
       se parťák kreslí, ale efekt tiše zmizí, a pod reduced-motion se to
       NEPOZNÁ, protože se stejně nekreslí. */
    ally: { scale: 4, dy: 34, pal: PAL_COM, grids: COMPANION, hd: COMPANION_HD,
            bob: 5, jet: { hot: '#ffd040', cold: '#cc2222', at: [[5, 10]] } },
    /* 5, NE 7 — všech 7 bossů má 24 řádků, starý engine je kreslil
       měřítkem 5 a BSCALE = 7 je mrtvá konstanta. NEOPRAVOVAT. */
    bosses: { scale: 5, pals: BOSS_PALS, common: COMMON, grids: BOSS_SPRITES, hd: BOSS_HD },
    areas: AREAS,
    backdrop: backdrop
  };

  window.RPGSpriteWorld5 = WORLD5;
  if (window.RPGSpriteCore) window.RPGSprites5 = window.RPGSpriteCore.create(WORLD5);
})();
