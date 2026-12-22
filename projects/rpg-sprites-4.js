/* ════════════════════════════════════════════════════════════════════
   rpg-sprites-4.js — svět 4. ročníku pro rpg-sprite-core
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
     Ramp 1–4 jsou tokeny --g4-ramp1..4 z fáze 00 beze změny.
     Akcentová dvojice je u 1. stupně o KROK SVĚTLEJI než u 2. stupně:
       A = --g4-rim (#8fd9ff), a = --g4-accent (#4ab0e0)
     Znak 'e' = --g4-light (sklo lucerny, tvář). Znak 'O' = rim light —
     v paletě NENÍ, barvu dodává jádro z neonu oblasti. */
  const PAL_HERO = {
    K: '#05070c',
    1: '#0e2438', 2: '#173e5c', 3: '#255e85', 4: '#4e97c4',
    A: '#8fd9ff', a: '#4ab0e0', e: '#d6f3ff',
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
     Řádek 2 je krempa trojrohého klobouku (nejširší bod celého spritu),
     řádek 3 celý na ramp 3 = stín pod krempou (viz README, Rozhodnutí 2).
     Sloupce 0–15 tělo, 16–19 rekvizita (lodní lucerna, visí z ruky).
     Řádek 13, sloupce 14–15 je PŘEDLOKTÍ (manžeta), které rekvizitu drží —
     bez něj se vznáší vedle těla. Drží se v jednom bodě, ne po celé délce. */
  const IDLE0 = [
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
  ];

  /* ── pózy se ODVOZUJÍ z IDLE0, neopisují se ── */
  const W = IDLE0[0].length;
  const paste = (gr, r, c, s) => { gr[r] = (gr[r].slice(0, c) + s + gr[r].slice(c + s.length)).slice(0, W); };

  /* Ruší rekvizitu I to předloktí — meč a rekvizita se vylučují a bez druhého
     kroku by v pózách s mečem zůstal viset dvoupixelový stub. */
  function stripProp(gr) {
    const out = gr.map(r => r.slice(0, 16) + '....');
    paste(out, 13, 14, '..');
    return out;
  }

  /* Dech vypouští ZDVOJENÝ řádek 17 (je shodný s 16 včetně sloupců lucerny)
     a zbytek posune o pixel níž. Nohy zůstávají na místě ⇒ nejnižší
     pokreslený řádek je u OBOU snímků 27, chodidla neposkakují a kontaktní
     stín se neodlepí. */
  const IDLE1 = ['.'.repeat(W)].concat(IDLE0.slice(0, 17)).concat(IDLE0.slice(18));

  const WINDUP = stripProp(IDLE0.slice());
  paste(WINDUP, 0, 13, 'KWWWWWK'); paste(WINDUP, 1, 14, 'KwWWWK'); paste(WINDUP, 2, 16, 'KYYK');

  const SLASH = stripProp(IDLE0.slice());
  paste(SLASH, 12, 13, 'KWWWWWK'); paste(SLASH, 13, 13, 'KwWWWwK');

  /* Kouzlo u 1. stupně startuje NÍŽ (řádky 4–7) — nad tím je klobouk
     přes celou šířku a jiskry by mu jedla krempa. */
  const CAST = IDLE0.slice();
  paste(CAST, 4, 0, 'AA'); paste(CAST, 5, 0, 'AAA'); paste(CAST, 6, 0, 'aAa'); paste(CAST, 7, 0, '.A.');

  const SHOOT = stripProp(IDLE0.slice());
  paste(SHOOT, 13, 13, 'KGGWWA'); paste(SHOOT, 14, 13, 'KKK');

  const HIT = IDLE0.map(r => r.replace(/A/g, 'a').replace(/O/g, 'K'));

  const PAL_COM = { K:'#0a0c12', S:'#1f9e3a', h:'#6dc07f', s:'#13692a', C:'#e23b2b', c:'#9c1d12', Y:'#ffcf3a', B:'#2bb6e0', W:'#e8ecf5' };
  const COMPANION = [[
    '....KCCK......',
    '...KCCCCK.Y...',
    '..KCCCCKKYY...',
    '..KCCKWKSYYK..',
    '..KCKWWKSSK...',
    '.KSCCKSSSSSK..',
    'KSSSSSSSSSSK..',
    'KSBBSSSSSBSK..',
    '.KSBSSSSSBK...',
    '.KSSSSSSSK....',
    '..KSYSYSK.....',
    '...KKsKK......',
    '....KsK.......',
    '...KssK.......'
  ],[
    '....KCCK......',
    '...KCCCCK.Y...',
    '..KCCCCKKYY...',
    '..KCCKWKSYYK..',
    '..KCKWWKSSK...',
    '..KCCKSSSSK...',
    '.KSSSSSSSSK...',
    'KSBBSSSSSBSK..',
    'KSBBSSSSSBSK..',
    '.KSSSSSSSK....',
    '..KSYSYSK.....',
    '...KKsKK......',
    '...KssK.......',
    '..KssK........'
  ]];

  /* ── bossové: 7 oblastí, pirátská/mořská témata ── */
  const BOSS_PALS = {
    1:{A:'#ff6633',h:'#ff9c7a',a:'#993322',M:'#cc4422',m:'#882211'},  // mořský krab — oranžovočervený
    2:{A:'#aa44cc',h:'#c885de',a:'#6622aa',M:'#883aaa',m:'#552288'},  // chobotnice — fialová
    3:{A:'#cccccc',h:'#dedede',a:'#888888',M:'#aaaaaa',m:'#666666'},  // kostra piráta — šedivá
    4:{A:'#2266cc',h:'#6f9cde',a:'#112288',M:'#1a44aa',m:'#0d2266'},  // žraločí kapitán — námořnická
    5:{A:'#22bbaa',h:'#6fd3c8',a:'#117788',M:'#1a9988',m:'#0d5555'},  // mořská čarodějnice — tyrkys
    6:{A:'#667799',h:'#9ca7bd',a:'#334466',M:'#445577',m:'#223344'},  // bouřkový golem — šedavě modrá
    7:{A:'#881144',h:'#b26485',a:'#440022',M:'#660833',m:'#440022'}   // kraken — temně purpurová
  };
  const COMMON = { K:'#0a0c12', W:'#e8ecf5', R:'#ff3355' };

  const BOSS_SPRITES = {
    1: [[ // mořský krab — tělo + klepeta + oči na stopkách (18×24)
      '..................',
      '....K........K....',
      '...KAK......KAK...',
      '..KAAK......KAAK..',
      'KAAAK........KAAAK',
      'KAAAAmmmmmmmAAAAAK',
      '.KAAAmmMMMMMmmAAK.',
      '.KAAAmMMMMMMmAAAK.',
      '.KAAAmMWWWWMmAAAK.',
      '.KAAAmMMMMMMmAAAK.',
      '.KAAAmmMMMMMmmAAK.',
      '.KAAAAmmmmmAAAAAK.',
      '..KAAAAAAAAAAAK...',
      '..KKKKKKKKKKKKK...',
      '..KaK..KaK..KaK...',
      '..KaK..KaK..KaK...',
      '..KAK..KAK..KAK...',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '.....K......K.....',
      '....KAK....KAK....',
      '...KAAK....KAAK...',
      'KAAAK........KAAAK',
      'KAAAAmmmmmmmAAAAAK',
      '.KAAAmmMMMMMmmAAK.',
      '.KAAAmMMMMMMmAAAK.',
      '.KAAAmMWWWWMmAAAK.',
      '.KAAAmMMMMMMmAAAK.',
      '.KAAAmmMMMMMmmAAK.',
      '.KAAAAmmmmmAAAAAK.',
      '..KAAAAAAAAAAAK...',
      '..KKKKKKKKKKKKK...',
      '..KAK..KAK..KAK...',
      '..KAK..KAK..KAK...',
      '..KaK..KaK..KaK...',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    2: [[ // chobotnice — kulatá hlava + chapadla (18×24)
      '......KKKKKK......',
      '....KKAAAAAAKK....',
      '...KAAAAAAAAaAK...',
      '..KAAAaaaaaaaAAAK.',
      '.KAAAaMMMMMMMaAAAK',
      '.KAAaaMMMMMMMaaAAK',
      '.KAAAaMMMMMMMaAAAK',
      '.KAAAaMWWWWWMaAAAK',
      '.KAAAaMMMMMMMaAAAK',
      '.KAAaaMMMMMMMaaAAK',
      '.KAAAaaaaaaaAAAAK.',
      '..KAAAAAAAAAAAAAK.',
      '...KKAAAAAAAAKK...',
      '..KaK.KAK.KAK.KaK.',
      '.KaAK.KAaK.KaAK.K.',
      '..KAK.KaK.KAK.KaK.',
      '..KaK..KAK..KaK...',
      '...KAK.......KaK..',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '......KKKKKK......',
      '....KKAAAAAAKK....',
      '...KAAAAAAAAaAK...',
      '..KAAAaaaaaaaAAAK.',
      '.KAAAaMMMMMMMaAAAK',
      '.KAAaaMMMMMMMaaAAK',
      '.KAAAaMMMMMMMaAAAK',
      '.KAAAaWWWWWWWaAAAK',
      '.KAAAaMMMMMMMaAAAK',
      '.KAAaaMMMMMMMaaAAK',
      '.KAAAaaaaaaaAAAAK.',
      '..KAAAAAAAAAAAAAK.',
      '...KKAAAAAAAAKK...',
      '..KAK.KaK.KAK.KAK.',
      '.KAaK.KaAK.KAaK.K.',
      '..KaK.KAK.KaK.KAK.',
      '..KAK..KaK..KAK...',
      '...KaK.......KAK..',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    3: [[ // kostra piráta — lebka s kloboukem a zkříženými kostmi (18×24)
      '.......KKKK.......',
      '......KMMMMK......',
      '.....KMMMMMMK.....',
      '.....KMKaaKMK.....',
      '.....KMMMMMMK.....',
      '....KKMMMMMMKK....',
      '...KMKAAAAAAKMK...',
      '...KMKAWWWAAKMK...',
      '...KMKAAAAAAKMK...',
      '...KmMMMMMMMMmK...',
      '....KWWMMMWWWK....',
      '.....KWMmKWWK.....',
      '......KMMMMK......',
      '.......KMMK.......',
      '....KMK....KMK....',
      '...KMMK....KMMK...',
      '..KMMMKKKKKKMMMK..',
      '...KMMK....KMMK...',
      '....KMK....KMK....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '.......KKKK.......',
      '......KMmMMK......',
      '.....KMMmMMMK.....',
      '.....KMKaaKMK.....',
      '.....KMMmMMMK.....',
      '....KKMMmMMMKK....',
      '...KMKAAAAAAKMK...',
      '...KMKAWWWaaKMK...',
      '...KMKAAAAAAKMK...',
      '...KmMMMMMMMMmK...',
      '....KWWWWWMWWK....',
      '.....KWWmKMWK.....',
      '......KMMMMK......',
      '.......KMMK.......',
      '....KMK....KMK....',
      '...KMMK....KMMK...',
      '..KMMMKKKKKKMMMK..',
      '...KMMK....KMMK...',
      '....KMK....KMK....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    4: [[ // žraločí kapitán — žralok s kapitánskou čepicí (18×24)
      '..................',
      '..................',
      '........KK........',
      '.......KMMK.......',
      '......KMMMMK......',
      '......KMMMMK......',
      '.....KKMMMMKK.....',
      '....KKKKKKKKKK....',
      '...KAAAAAAAAAAK...',
      '..KAAAAAAAAAAAAMK.',
      '.KAAAAaaAAAAAAAAK.',
      'KAAAAaaMMMaAAAAaaK',
      'KAAAAaaMMMaAAAAaaK',
      '.KAAAAMAAAMKAAAAK.',
      '..KAAAKWWWKAAAAK..',
      '...KAAAAAAAAAAK...',
      '....KAAAAAAAAAK...',
      '.....KAAAAAAAAK...',
      '......KAAAAAK.....',
      '.......KAAAK......',
      '........KAK.......',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '..................',
      '........KK........',
      '.......KmMK.......',
      '......KMmMMK......',
      '......KMMmMK......',
      '.....KKMMmMKK.....',
      '....KKKKKKKKKK....',
      '...KAAAAAAAAAAK...',
      '..KAAAAAAAAAAAAMK.',
      '.KAAAAaaAAAAAAAAK.',
      'KAAAAaaMMMaAAAAaaK',
      'KAAAAaaMMMaAAAAaaK',
      '.KAAAAMAAAMKAAAAK.',
      '..KAAAKWWWKAAAAK..',
      '...KAAAAAAAAAAK...',
      '....KAAAAAAAAAK...',
      '.....KAAAAAAAAK...',
      '......KAAAAAK.....',
      '.......KAAAK......',
      '........KAK.......',
      '..................',
      '..................',
      '..................'
    ]],
    5: [[ // mořská čarodějnice — záhadná postava v mořských řasách (18×24)
      '......KKKKKK......',
      '.....KAAAAAAK.....',
      '....KAAaaaAAK.....',
      '....KAaKWKaAK.....',
      '....KAaKKKaAK.....',
      '....KAAaaaAAK.....',
      '...KKAAAAAAAAmK...',
      '..KAAAAAMAAAAAK...',
      '.KAAAAMAMAAAAAAMK.',
      '.KAAAAAAMAAAAAAAAm',
      '.KAAAAAaMAAAAAMAK.',
      '.KAAAAAAMAAAAAAAAm',
      '.KAAAAMAMAAAAAAMK.',
      '..KAMAAAAAAAAAMAK.',
      '...KAAAAAAAAAAK...',
      '...KaK.KaK.KaK....',
      '...KAK.KAK.KAK....',
      '...KaK.KaK.KaK....',
      '...KAK.KAK.KAK....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '......KKKKKK......',
      '.....KAAAAAAK.....',
      '....KAAaaaAAK.....',
      '....KAaKWKaAK.....',
      '....KAaKKKaAK.....',
      '....KAAaaaAAK.....',
      '...KKAAAAAAAAmK...',
      '..KAAAAAAMAAAAAK..',
      '.KAAAAAaMAAAAMAMm.',
      '.KAAAAAAaMAAAAMAm.',
      '.KAAAAAAAMAMAAAAAK',
      '.KAAAAAAaMAAAAMAm.',
      '.KAAAAAaMAAAAMAMm.',
      '..KAAAAAAMAAAAAK..',
      '...KAAAAAAAAAAK...',
      '...KAK.KAK.KAK....',
      '...KaK.KaK.KaK....',
      '...KAK.KAK.KAK....',
      '...KaK.KaK.KaK....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    6: [[ // bouřkový golem — tvor z bouřkových mraků s blesky (18×24)
      '......KKKKKK......',
      '....KKAAAAAAKK....',
      '...KAAAAAAAAAaK...',
      '..KAaAAAAAAAAAaAK.',
      '.KAAaAAAAAAAAaaAMK',
      '.KAAAaAMAAMAaaAAMK',
      '.KAAAaAMAAMAaaAAMK',
      '.KAAAAaAAAAAAaAAMK',
      '.KAAAAAAAAAAAAAMmK',
      '.KAAAAAKWWWKAAAAK.',
      '..KAAAAKWaWKAAAAK.',
      '..KAAAAKWWWKAAAAmK',
      '..KKAAAAAAAAAAmKK.',
      '.KMMKAAAAAAAAAAKm.',
      '.KAAAKAAAAAAAAAK..',
      '..KKKKAAAAAAKKKK..',
      '...KAK......KAK...',
      '..KAaK......KAaK..',
      '.KAaaK......KAaaK.',
      '..KAK.......KAK...',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '......KKKKKK......',
      '....KKAAAAaAKK....',
      '...KAAAAAAAAAaK...',
      '..KAaAAAAAAAAAaAK.',
      '.KAAaAAAAAAAAaaAMK',
      '.KAAAaAMAAMAaaAAMK',
      '.KAAAaAMAAMAaaAAMK',
      '.KAAAAaAAAAAAaAAMK',
      '.KAAAAAAAAAAAAAMmK',
      '.KAAAAAKWWWKAAAAK.',
      '..KAAAAKWaWKAAAAK.',
      '..KAAAAKWWWKAAAAmK',
      '..KKAAAAAAAAAAmKK.',
      '.KMMKAAAAAAAAAAKm.',
      '.KAAAKAAAAAAAAAK..',
      '..KKKKAAAAAAKKKK..',
      '...KaK......KaK...',
      '..KaaK......KaaK..',
      '.KAaaK......KAaaK.',
      '..KaK.......KaK...',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    7: [[ // kraken — obrovský chobotnicovitý démon temných hlubin (18×24)
      '....K........K....',
      '...KAK......KAK...',
      '..KAAaK....KaAAK..',
      '.KAAAmAK..KAmAAAK.',
      'KAAAmmAAKKAAmmmAAK',
      'KAAAmMAAAAAAAmMAAK',
      'KAAAmMAAAAAAAmMAAK',
      '.KAAAmMAMMAMAmAAAK',
      '.KAAAAaMMMMMaAAAAK',
      '.KAAAAaMWWWWaAAAAK',
      '.KAAAAaMWaWMaAAAAK',
      '.KAAAAaMWWWWaAAAAK',
      '.KAAAAaMMMMMaAAAAK',
      '.KAAAAAAAAAAAAAAaK',
      '..KKAAAAAAAAAAAKK.',
      'KaK.KaK.KAK.KaK.Ka',
      'KAK.KAK.KaK.KAK.KA',
      'KaK.KaK.KAK.KaK.Ka',
      '.K...K...K...K...K',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '....K........K....',
      '...KaK......KaK...',
      '..KAAAK....KAAAa..',
      '.KAAAmAK..KAmAAAK.',
      'KAAAmmAAKKAAmmMAAK',
      'KAAAmMAAAAAAAmMAAK',
      'KAAAmMAAAAAAAmMAAK',
      '.KAAAmMAMMAMAmAAAK',
      '.KAAAAaMMMMMaAAAAK',
      '.KAAAAaWWWWWaAAAAK',
      '.KAAAAaMWaWMaAAAAK',
      '.KAAAAaWWWWWaAAAAK',
      '.KAAAAaMMMMMaAAAAK',
      '.KAAAAAAAAAAAAAAaK',
      '..KKAAAAAAAAAAAKK.',
      'KAK.KAK.KaK.KAK.KA',
      'KaK.KaK.KAK.KaK.Ka',
      'KAK.KAK.KaK.KAK.KA',
      '.K...K...K...K...K',
      '..................',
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

  const G4_SEAS = {
    1: { sky:'#87ceeb', sky2:'#b0deff', water:'#1a6a9a', wave:'#4dc8ff', sun:'#ffd040', sunH:'#fff090', cloud:true },
    2: { sky:'#5599cc', sky2:'#88aadd', water:'#0d4a7a', wave:'#3399cc', sun:'#ffcc00', sunH:'#ffe066', cloud:true },
    3: { sky:'#445566', sky2:'#667788', water:'#223344', wave:'#336677', sun:'#cc9933', sunH:'#ddaa44', cloud:false },
    4: { sky:'#40c8c0', sky2:'#60e8d8', water:'#158878', wave:'#30c0b0', sun:'#fff000', sunH:'#ffff80', cloud:true },
    5: { sky:'#7788aa', sky2:'#99aabb', water:'#334455', wave:'#557788', sun:'#eeddcc', sunH:'#fff0e8', cloud:false },
    6: { sky:'#ff9944', sky2:'#ffcc66', water:'#1a3366', wave:'#3355aa', sun:'#ff5511', sunH:'#ff9944', cloud:false },
    7: { sky:'#1a1a33', sky2:'#222233', water:'#0a0d22', wave:'#1a2244', sun:'#334455', sunH:'#445566', cloud:false }
  };
  function paintSky(g, env, animOK) {
    const W = env.w, H = env.h, now = env.now;
    const sea = G4_SEAS[env.area] || G4_SEAS[1];
    const rnd = env.rnd;
    const skyH = Math.round(H * 0.58);
    // obloha
    g.fillStyle = sea.sky;
    g.fillRect(0, 0, W, skyH);
    // slunce
    const scx = Math.round(W * 0.82), scy = 36, sr = 20;
    g.globalAlpha = 0.85; pxDisc(g, scx, scy, sr, 3, sea.sun);
    g.globalAlpha = 0.55; pxDisc(g, scx - 6, scy - 6, Math.round(sr * 0.55), 3, sea.sunH);
    g.globalAlpha = 1;
    // mraky
    if (sea.cloud) {
      g.globalAlpha = 0.40;
      pxDisc(g, Math.round(W * 0.18), 30, 22, 4, '#e8f4ff');
      pxDisc(g, Math.round(W * 0.30), 24, 15, 4, '#ffffff');
      g.globalAlpha = 1;
    }
    // moře
    g.fillStyle = sea.water;
    g.fillRect(0, skyH, W, H - skyH);
    // vlny
    if (animOK) {
      const woff = (now / 700) % 1;
      g.globalAlpha = 0.35;
      for (let i = 0; i < 4; i++) {
        g.fillStyle = sea.wave;
        const wx = ((woff + i * 0.25) % 1) * W;
        const wy = skyH + 4 + i * 10;
        g.fillRect(wx, wy, 38, 3);
        g.fillRect((wx + W * 0.5) % W, wy + 2, 28, 2);
      }
      g.globalAlpha = 1;
    }
    // lodní vlnky v popředí
    g.globalAlpha = 0.15;
    g.fillStyle = sea.wave;
    for (let i = 0; i < 5; i++) {
      const wx2 = rnd() * W;
      g.fillRect(wx2, H - 28 - Math.round(rnd() * 20), 22 + Math.round(rnd() * 20), 2);
    }
    g.globalAlpha = 1;
  }

  /* ════════ HD pozadí (HD režim; 21. 12. 2026, po vzoru 5. ročníku) ════════
     Stejné moře jako původní malíř (barvy z G4_SEAS), ale plynulé přechody, měkké mraky a hladké vlny; statická vrstva
     jednou do keše, pohyblivá (vlny a třpyt) každý snímek. Denní obloha k obzoru SVĚTLÁ (sky2), protože postavy
     jsou tmavší než ona: kontrast siluety hrdiny i bosse nesmí klesnout pod původní kresbu (hlídá rpg-hd-arena). */
  const HP = (window.RPGSpriteCore || {}).hdPaint;   // jen při kreslení; soubor ročníku se musí načíst i bez jádra
  function mrak(g, x, y, r, c, a) {                                       // měkký mrak z pěti kopečků
    /* JEDNA cesta a jedno vyplnění: každý kopeček zvlášť průhledně se v překryvech sčítal a mrak vypadal jako bubliny (22. 12. 2026) */
    const m = g.createLinearGradient(0, y - r, 0, y + r);
    m.addColorStop(0, HP.rgba(c, Math.min(1, a * 1.6))); m.addColorStop(1, HP.rgba(c, a * 0.75));
    g.fillStyle = m; g.beginPath();
    [[0, 0, 1], [-0.9, 0.25, 0.7], [0.9, 0.3, 0.65], [-0.4, -0.35, 0.7], [0.45, -0.25, 0.6]].forEach(([dx, dy, rr]) => {
      g.moveTo(x + dx * r + rr * r, y + dy * r); g.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2);
    });
    g.fill();
  }
  function paintStaticHD(g, env) {
    const W = env.w, H = env.h, sea = G4_SEAS[env.area] || G4_SEAS[1], rnd = env.rnd;
    const skyH = Math.round(H * 0.58);
    const sg = g.createLinearGradient(0, 0, 0, skyH);
    const noc = env.area === 7;                                            // ve dne světlá k obzoru (barva sky2), v noci tmavá nahoře
    sg.addColorStop(0, noc ? HP.mix(sea.sky, '#000000', 0.16) : sea.sky); sg.addColorStop(noc ? 0.75 : 0.35, sea.sky); sg.addColorStop(1, noc ? sea.sky : sea.sky2);
    g.fillStyle = sg; g.fillRect(0, 0, W, skyH);
    const scx = Math.round(W * 0.82), scy = 36, sr = 20;                  // slunce se září
    HP.zare(g, scx, scy, sr * 0.8, sr * 3, sea.sun, 0.26);
    HP.koule(g, scx, scy, sr, sea.sunH, sea.sun, HP.mix(sea.sun, sea.sky, 0.3));
    if (sea.cloud) {                                                       // mraky na stejných místech jako původní
      mrak(g, Math.round(W * 0.18), 30, 15, '#e8f4ff', 0.42);
      mrak(g, Math.round(W * 0.30), 24, 10, '#ffffff', 0.42);
    }
    const r2 = RPGSpriteCore.srnd(env.area * 41 + 3);                      // vzdálený ostrov / pobřeží (vlastní losy)
    HP.hreben(g, W, skyH, 7, HP.mix(sea.water, sea.sky, 0.45), r2, 48);
    const wg = g.createLinearGradient(0, skyH, 0, H);                      // moře
    wg.addColorStop(0, sea.water); wg.addColorStop(0.83, sea.water); wg.addColorStop(1, HP.mix(sea.water, '#000000', 0.3));   // tmavne až pod nohama postav
    g.fillStyle = wg; g.fillRect(0, skyH, W, H - skyH);
    g.fillStyle = HP.rgba(sea.wave, 0.35); g.fillRect(0, skyH, W, 1);      // linka obzoru
    g.strokeStyle = HP.rgba(sea.wave, 0.18); g.lineWidth = 1; g.lineCap = 'round';
    for (let i = 0; i < 5; i++) {                                          // lodní vlnky v popředí (stejná místa)
      const wx = rnd() * W, wy = H - 28 - Math.round(rnd() * 20), wl = 22 + Math.round(rnd() * 20);
      g.beginPath(); g.moveTo(wx, wy);
      for (let x = 0; x <= wl; x += 4) g.lineTo(wx + x, wy + Math.sin(x / 4) * 0.8);
      g.stroke();
    }
  }
  function paintAnimHD(g, env) {
    const W = env.w, H = env.h, now = env.now, sea = G4_SEAS[env.area] || G4_SEAS[1], rnd = env.rnd;
    const skyH = Math.round(H * 0.58), woff = (now / 700) % 1;
    g.save(); g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {                                          // hřebeny vln: posouvají se jako původní
      const wy = skyH + 4 + i * 10, wx = ((woff + i * 0.25) % 1) * W;
      g.strokeStyle = HP.rgba(sea.wave, 0.32 + i * 0.03); g.lineWidth = 1.4 + i * 0.3;
      for (const [x0, len, dy] of [[wx, 38, 0], [(wx + W * 0.5) % W, 28, 2]]) {
        g.beginPath();
        for (let x = 0; x <= len; x += 2) { const y = wy + dy - Math.sin(x / len * Math.PI) * 1.6; x ? g.lineTo(x0 + x, y) : g.moveTo(x0 + x, y); }
        g.stroke();
      }
    }
    for (let i = 0; i < 7; i++) {                                          // třpyt na hladině
      const tw = Math.sin(now / 260 + i * 2.3);
      if (tw < 0.4) continue;
      const x = rnd() * W, y = skyH + 3 + rnd() * (H - skyH - 10);
      g.globalAlpha = (tw - 0.4) * 0.9; g.fillStyle = '#ffffff';
      g.fillRect(x - 1.5, y, 3, 0.6); g.fillRect(x - 0.3, y - 1.2, 0.6, 3);
    }
    g.restore();
  }

  const backdrop = {
    /* moře začíná na H*0.58 (skyH). Krok A sem zkopíroval 0.46 z devítky —
       dnes to nikdo nečte, ale fáze 04 by podle toho vrstvila. */
    horizon: 0.58,
    seed: a => a * 97 + 13,   // PŮVODNÍ seed — jinak se rozložení posune
    /* Pozadí se odjakživa překresluje celé každý snímek, proto `fullAnim`
       a obě vrstvy volají téhož malíře: statická s vypnutým blikáním,
       pohyblivá se zapnutým. Rozdělit ho na „staticky pozadí, pohyblivě
       jen blikání“ nejde — změnilo by se pořadí kreslení. */
    fullAnim: true,
    paintStatic(g, env) { paintSky(g, env, false); },
    paintAnim(g, env)   { paintSky(g, env, env.animOK); },
    /* jen v HD režimu jádra; bez nich nebo mimo HD platí původní malíř výše */
    paintStaticHD, paintAnimHD
  };

  /* Neon oblasti = akcent bosse. V kroku A se nepoužije (rim je vypnutý). */
  const AREAS = {
    1: { neon: '#ff6633' },
    2: { neon: '#aa44cc' },
    3: { neon: '#cccccc' },
    4: { neon: '#2266cc' },
    5: { neon: '#22bbaa' },
    6: { neon: '#667799' },
    7: { neon: '#881144' },
  };

  /* ══ HD kresby (HD režim; 19. 12. 2026, stejný postup jako 5. a 3. ročník) ══
     Ručně dokreslené mřížky ve 2× jemnějším rozlišení (každá buňka původní kresby = 2 × 2 body): zaoblená
     silueta s obrysem 1 bod; pirát má oko s leskem, pásku přes druhé oko, ústa, sponu opasku a lucernu se
     svíčkou, papoušek zornici s leskem. Jádro je v HD kreslí ostře v celých bodech displeje; kde HD kresba
     chybí, kreslí ostře původní. Hrdina jen ve znacích, které skiny přebarví (2, 3, 4, A, a) nebo pevných;
     bossové a papoušek mají navíc světlý tón `h`. Pózy se odvozují z IDLE0_HD stejně jako z IDLE0 (×2):
     řádky 32–35 jsou shodné (nádech vypouští 34–35), rekvizita ve sloupcích 32–39 a předloktí v řádcích
     26–27, sloupcích 28–31. Bossové 4. ročníku mají dva různé snímky, proto i dva HD snímky. */
  const padHD = (rows, n, w) => rows.concat(Array(n - rows.length).fill('.'.repeat(w)));
  const W2 = 40;
  const IDLE0_HD = padHD([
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
    '......OO4444444444444444333K............',
    '......OO444444YY44444444333K............',
    '......OO444444YY44444444333K............',
    '......OO4444444444444444333K............',
    '.....KOO4444444444444444333KK...........',
    '.....O444444444444444444333KGGGG...KK...',
    '...KOO44444444444444444433AKGGGG..K..K..',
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
    '.............KKKKKKKK...................'
  ], 58, W2);
  const paste2 = (gr, r, c, s) => { gr[r] = (gr[r].slice(0, c) + s + gr[r].slice(c + s.length)).slice(0, W2); };
  function stripProp2(gr) {
    const out = gr.map(r => r.slice(0, 32) + '........');
    paste2(out, 26, 28, '....'); paste2(out, 27, 28, '....');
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
  k2(WINDUP_HD, 9, 26, 'KKYYyKK'); k2(WINDUP_HD, 10, 28, 'K332K'); k2(WINDUP_HD, 11, 28, 'K332K');
  k2(WINDUP_HD, 12, 28, 'K332K'); k2(WINDUP_HD, 13, 28, 'K332K'); k2(WINDUP_HD, 14, 28, 'K332K');
  k2(WINDUP_HD, 15, 28, 'K332K'); k2(WINDUP_HD, 16, 28, 'K332K'); k2(WINDUP_HD, 17, 27, 'K3332K');
  k2(WINDUP_HD, 18, 26, '333333K'); k2(WINDUP_HD, 19, 27, '22222K'); k2(WINDUP_HD, 20, 27, 'KKKKK');
  k2(SLASH_HD, 22, 21, '_KKKKK_'); k2(SLASH_HD, 23, 21, 'KAAAAaK'); k2(SLASH_HD, 24, 21, 'KAKKKaK');
  k2(SLASH_HD, 25, 21, 'KAAAAaK'); k2(SLASH_HD, 26, 21, 'KaKKKaK'); k2(SLASH_HD, 27, 21, 'KaaaaaK');
  k2(SLASH_HD, 28, 21, '_KKKKK_'); k2(SLASH_HD, 22, 28, 'KK'); k2(SLASH_HD, 23, 27, 'KYK');
  k2(SLASH_HD, 24, 27, 'KYK'); k2(SLASH_HD, 25, 27, 'KYy'); k2(SLASH_HD, 26, 27, 'KYy');
  k2(SLASH_HD, 27, 27, 'KYK'); k2(SLASH_HD, 28, 27, 'KYK'); k2(SLASH_HD, 29, 27, 'KyK');
  k2(SLASH_HD, 30, 28, 'K');
  k2(SHOOT_HD, 24, 26, '_KKKK_'); k2(SHOOT_HD, 25, 26, 'KAAAaK'); k2(SHOOT_HD, 26, 26, 'KAKKaK');
  k2(SHOOT_HD, 27, 26, 'KAAAaK'); k2(SHOOT_HD, 28, 26, 'KaKKaK'); k2(SHOOT_HD, 29, 26, 'KaaaaK');
  k2(SHOOT_HD, 30, 26, '_KKKK_');
  k2(IDLE0_HD, 26, 28, '....'); k2(IDLE0_HD, 27, 28, '....'); k2(IDLE0_HD, 22, 27, 'KKKK');
  k2(IDLE0_HD, 23, 27, '3333Y'); k2(IDLE0_HD, 24, 27, '3333Y'); k2(IDLE0_HD, 25, 27, '2222Y');
  k2(IDLE0_HD, 26, 27, 'KKKKK'); k2(IDLE0_HD, 21, 32, '_KKKKK_'); k2(IDLE0_HD, 22, 32, 'KAAAAaK');
  k2(IDLE0_HD, 23, 32, 'KAKKKaK'); k2(IDLE0_HD, 24, 32, 'KAAAAaK'); k2(IDLE0_HD, 25, 32, 'KaKKKaK');
  k2(IDLE0_HD, 26, 32, 'KaaaaaK'); k2(IDLE0_HD, 27, 32, '_KKKKK_');
  const IDLE1_HD = ['.'.repeat(W2), '.'.repeat(W2)].concat(IDLE0_HD.slice(0, 34)).concat(IDLE0_HD.slice(36));
  const CAST_HD = IDLE0_HD.slice();
  paste2(CAST_HD, 8, 2, 'A'); paste2(CAST_HD, 9, 1, 'AeA'); paste2(CAST_HD, 10, 0, 'AeeeA');
  paste2(CAST_HD, 11, 1, 'AeA'); paste2(CAST_HD, 12, 2, 'A');
  paste2(CAST_HD, 13, 4, 'a'); paste2(CAST_HD, 14, 3, 'aAa'); paste2(CAST_HD, 15, 4, 'a');
  k2(CAST_HD, 16, 1, '_K_K_K_'); k2(CAST_HD, 17, 1, 'KAKAKAK'); k2(CAST_HD, 18, 1, 'KAKAKAK');
  k2(CAST_HD, 19, 1, 'KAAAAaK'); k2(CAST_HD, 20, 1, 'KaaaaaK'); k2(CAST_HD, 21, 1, 'KKYYyKK');
  k2(CAST_HD, 22, 2, 'K332K'); k2(CAST_HD, 23, 2, 'K332K'); k2(CAST_HD, 24, 2, 'K332K');
  k2(CAST_HD, 25, 3, 'K332'); k2(CAST_HD, 26, 4, 'K32');
  const HIT_HD = IDLE0_HD.map(r => r.replace(/A/g, 'a').replace(/O/g, 'K'));
  const COMPANION_HD = [
padHD([
    '........KKCCCCKK............',
    '.......KCCCCCCCCK...........',
    '.......KCCCCCCCCK...YY......',
    '.....KKCCCCCCCCCCK..YY......',
    '.....KCCCCCCCCKKKYYYYY......',
    '....KCCCCCCCCCKKSSYYYYK.....',
    '....KCCCCCKKWWKKSSYYYYYK....',
    '....KCCCCCKKWWKKSSYYYYKK....',
    '....KCCCKKWWWWKKSSSSYK......',
    '...KhSCCKKWWWWKKSSSSSK......',
    '...KhSCCCCKKSSSSSSSSSSK.....',
    '.KKSSSCCCCKKSSSSSSSSSShK....',
    'KhhSSSSSSSSSSSSSSSSSSSSK....',
    'KhSSSSSSSSSSSSSSSSSSSSSK....',
    'KhSSBBBBSSSSSSSSSSBBSSSK....',
    'KhSSBBBBSSSSSSSSSSBBSsK.....',
    '.KhSSSBBSSSSSSSSSSBBSKK.....',
    '..KhSSBBSSSSSSSSSSBBK.......',
    '..KhSSSSSSSSSSSSSSBKK.......',
    '...KhSSSSSSSSSSSSsK.........',
    '...KKSSSYYSSYYSSSKK.........',
    '.....KhSYYSSYYSsK...........',
    '.....KKsYsssYYSKK...........',
    '.......KKssssKK.............',
    '........KssssKK.............',
    '........KssssK..............',
    '.......KsssssK..............',
    '.......KKKKKKK..............'
  ], 28, 28),
padHD([
    '........KKCCCCKK............',
    '.......KCCCCCCCCK...........',
    '.......KCCCCCCCCK...YY......',
    '.....KKCCCCCCCCCCK..YY......',
    '.....KCCCCCCCCKKKYYYYY......',
    '....KCCCCCCCCCKKSSYYYYK.....',
    '....KCCCCCKKWWKKSSYYYYYK....',
    '....KCCCCCKKWWKKSSYYYYYK....',
    '....KCCCKKWWWWKKSSSSYYK.....',
    '....KCCCKKWWWWKKSSSSSK......',
    '....KCCCCCKKSSSSSSSSSK......',
    '...KhSCCCCKKSSSSSSSSSK......',
    '...KhSSSSSSSSSSSSSSSSK......',
    '.KKSSSSSSSSSSSSSSSSSSSK.....',
    'KhhSBBBBSSSSSSSSSSBBSSK.....',
    'KhSSBBBBSSSSSSSSSSBBSSSK....',
    'KhSSBBBBSSSSSSSSSSBBSssK....',
    'KhsSBBBBSSSSSSSSSSBBsKK.....',
    '.KKSSSSSSSSSSSSSSSBKK.......',
    '...KhSSSSSSSSSSSSsK.........',
    '...KKSSSYYSSYYSSSKK.........',
    '.....KhSYYSSYYSsK...........',
    '.....KhSKKssYYSKK...........',
    '......KKKKsssKK.............',
    '......KssssssKK.............',
    '.....KssssssK...............',
    '.....KssssssK...............',
    '.....KKKKKKK................'
  ], 28, 28)];
  const BOSS_HD = {
    1: [
    padHD([
      '....................................',
      '....................................',
      '........KK................KK........',
      '.......KhhK..............KhhK.......',
      '.......KhAK..............KhAK.......',
      '.....KKAAAAK............KhAAAKK.....',
      '.....KhAAAMK............KhAAAhK.....',
      '...KKAAAAAK..............KhAAAAKK...',
      'KKKhhAAAAK................KhAAAhhKKK',
      'KhhAAAAAAK................KhAAAAAhhK',
      'KhAAAAAAAAKKKKKKKKKKKKKKKKAAAAAAAAAK',
      'KhAAAAAAAAmmmmmmmmmmmmmmhhAAAAAAAAMK',
      '.KhAAAAAAAmmmmMMMMMMMMMMmmmmAAAAAAK.',
      '..KhAAAAAAmmmmMMMMMMMMMMmmmmAAAAAK..',
      '..KhAAAAAAmmMMMMMMMMMMMMmmAAAAAAAK..',
      '..KhAAAAAAmmMMMMMMMMMMMMmmAAAAAAAK..',
      '..KhAAAAAAmmMMWWWWWWWWMMmmAAAAAAAK..',
      '..KhAAAAAAmmMMWWWWWWWWMMmmAAAAAAAK..',
      '..KhAAAAAAmmMMMMMMMMMMMMmmAAAAAAAK..',
      '..KhAAAAAAmmMMMMMMMMMMMMmmAAAAAAAK..',
      '..KhAAAAAAmmmmMMMMMMMMMMmmmmAAAAAK..',
      '..KhAAAAAAmmmmMMMMMMMMMMmmmmAAAAAK..',
      '..KhAAAAAAAAmmmmmmmmmmAAAAAAAAAMMK..',
      '...KhAAAAAAAmmmmmmmmmmAAAAAAAAMKK...',
      '...KhAAAAAAAAAAAAAAAAAAAAAAAAAK.....',
      '....KhAAAAAAAAAAAAAAAAAAAAAAAK......',
      '....KKKKAAAMMAAAKKAAAMMAAAKKKK......',
      '....KKKKKKKKKKKKKKKKKKKKKKKKKK......',
      '....KaaaaKK..KKaaaaKK..KKaaaaK......',
      '....KaaaaK....KaaaaK....KaaaaK......',
      '....KaaaaK....KaaaaK....KaaaaK......',
      '....KaaaaK....KaaaaK....KaaaaK......',
      '....KhMMMK....KhMMMK....KhMMMK......',
      '.....KKKK......KKKK......KKKK.......'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '..........KK............KK..........',
      '.........KhhK..........KhhK.........',
      '.........KhAK..........KhAK.........',
      '.......KKAAAAK........KhAAAKK.......',
      '.......KhAMMMK........KhMMAhK.......',
      '.....KKAAAKKK..........KKKAAAKK.....',
      'KKKKKhhAAK................KhAhhKKKKK',
      'KhhhhAAAAK................KhAAAhhhhK',
      'KhAAAAAAAAKKKKKKKKKKKKKKKKAAAAAAAAAK',
      'KhAAAAAAAAmmmmmmmmmmmmmmhhAAAAAAAAMK',
      '.KhAAAAAAAmmmmMMMMMMMMMMmmmmAAAAAAK.',
      '..KhAAAAAAmmmmMMMMMMMMMMmmmmAAAAAK..',
      '..KhAAAAAAmmMMMMMMMMMMMMmmAAAAAAAK..',
      '..KhAAAAAAmmMMMMMMMMMMMMmmAAAAAAAK..',
      '..KhAAAAAAmmMMWWWWWWWWMMmmAAAAAAAK..',
      '..KhAAAAAAmmMMWWWWWWWWMMmmAAAAAAAK..',
      '..KhAAAAAAmmMMMMMMMMMMMMmmAAAAAAAK..',
      '..KhAAAAAAmmMMMMMMMMMMMMmmAAAAAAAK..',
      '..KhAAAAAAmmmmMMMMMMMMMMmmmmAAAAAK..',
      '..KhAAAAAAmmmmMMMMMMMMMMmmmmAAAAAK..',
      '..KhAAAAAAAAmmmmmmmmmmAAAAAAAAAMMK..',
      '...KhAAAAAAAmmmmmmmmmmAAAAAAAAMKK...',
      '...KhAAAAAAAAAAAAAAAAAAAAAAAAAK.....',
      '....KhAAAAAAAAAAAAAAAAAAAAAAAK......',
      '....KKKKAAAMMAAAKKAAAMMAAAKKKK......',
      '....KKKKKKKKKKKKKKKKKKKKKKKKKK......',
      '....KhAAAKK..KKAAAAKK..KKAAAAK......',
      '....KhAAAK....KhAAAK....KhAAAK......',
      '....KhAAAK....KhAAAK....KhAAAK......',
      '....KhAAAK....KhAAAK....KhAAAK......',
      '....KaaaaK....KaaaaK....KaaaaK......',
      '.....KKKK......KKKK......KKKK.......'
    ], 48, 36)],
    2: [
    padHD([
      '............KKKKKKKKKKKK............',
      '...........KhhhhhhhhhhhhK...........',
      '.........KKhAAAAAAAAAAAAhKK.........',
      '.......KKhhAAAAAAAAAAAAAaahKK.......',
      '.......KhAAAAAAAAAAAAAAAaaAhK.......',
      '.....KKAAAAAAAAAAAAAAAAAaaAAAKK.....',
      '.....KhAAAAAaaaaaaaaaaaaaaAAAhhKK...',
      '...KKAAAAAAAaaaaaaaaaaaaaaAAAAAhhKK.',
      '...KhAAAAAaaMMMMMMMMMMMMMMaaAAAAAhhK',
      '..KhAAAAAAaaMMMMMMMMMMMMMMaaAAAAAAAK',
      '..KhAAAAaaaaMMMMMMMMMMMMMMaaaaAAAAAK',
      '..KhAAAAaaaaMMMMMMMMMMMMMMaaaaAAAAAK',
      '..KhAAAAAAaaMMMMMMMMMMMMMMaaAAAAAAAK',
      '..KhAAAAAAaaMMMMMMMMMMMMMMaaAAAAAAAK',
      '..KhAAAAAAaaMMWWWWWWWWWWMMaaAAAAAAAK',
      '..KhAAAAAAaaMMWWWWWWWWWWMMaaAAAAAAAK',
      '..KhAAAAAAaaMMMMMMMMMMMMMMaaAAAAAAAK',
      '..KhAAAAAAaaMMMMMMMMMMMMMMaaAAAAAAAK',
      '..KhAAAAaaaaMMMMMMMMMMMMMMaaaaAAAAAK',
      '..KhAAAAaaaaMMMMMMMMMMMMMMaaaaAAAAMK',
      '..KhAAAAAAaaaaaaaaaaaaaaAAAAAAAAAAK.',
      '...KhAAAAAaaaaaaaaaaaaaaAAAAAAAAAK..',
      '...KKMAAAAAAAAAAAAAAAAAAAAAAAAMMMK..',
      '.....KhAAAAAAAAAAAAAAAAAAAAAAAKKK...',
      '......KhAAMMAAAAAAMMAAAAAAMMAK......',
      '......KaKAKKAAAAAAKKMAAAAAKKKK......',
      '.....KaaaK..KhAAAK..KhAAAK..KaKKK...',
      '...KKaaaaK..KhAAaK...KhAaK..KaKKaK..',
      '..KaaaAAAK..KhAAaaKK..KaaaKKAK..KK..',
      '..KaaaAAAK..KhAAaaKK..KhaaKKAK..KK..',
      '...KaAAAAK..KaaaaK..KKMAaK..KaKKaK..',
      '....KhAAAK...KaaAK..KKKMMK..KaKKK...',
      '....KaaaaK...KKMMMKKK..KKaKKaK......',
      '.....KaaAAK....KKKKK.....KaaaK......',
      '.....KKMMMhK.............KKaaaKK....',
      '.......KKKKK...............KKKKK....'
    ], 48, 36),
padHD([
      '............KKKKKKKKKKKK............',
      '...........KhhhhhhhhhhhhK...........',
      '.........KKhAAAAAAAAAAAAhKK.........',
      '.......KKhhAAAAAAAAAAAAAaahKK.......',
      '.......KhAAAAAAAAAAAAAAAaaAhK.......',
      '.....KKAAAAAAAAAAAAAAAAAaaAAAKK.....',
      '.....KhAAAAAaaaaaaaaaaaaaaAAAhhKK...',
      '...KKAAAAAAAaaaaaaaaaaaaaaAAAAAhhKK.',
      '...KhAAAAAaaMMMMMMMMMMMMMMaaAAAAAhhK',
      '..KhAAAAAAaaMMMMMMMMMMMMMMaaAAAAAAAK',
      '..KhAAAAaaaaMMMMMMMMMMMMMMaaaaAAAAAK',
      '..KhAAAAaaaaMMMMMMMMMMMMMMaaaaAAAAAK',
      '..KhAAAAAAaaMMMMMMMMMMMMMMaaAAAAAAAK',
      '..KhAAAAAAaaMMMMMMMMMMMMMMaaAAAAAAAK',
      '..KhAAAAAAaaWWWWWWWWWWWWWWaaAAAAAAAK',
      '..KhAAAAAAaaWWWWWWWWWWWWWWaaAAAAAAAK',
      '..KhAAAAAAaaMMMMMMMMMMMMMMaaAAAAAAAK',
      '..KhAAAAAAaaMMMMMMMMMMMMMMaaAAAAAAAK',
      '..KhAAAAaaaaMMMMMMMMMMMMMMaaaaAAAAAK',
      '..KhAAAAaaaaMMMMMMMMMMMMMMaaaaAAAAMK',
      '..KhAAAAAAaaaaaaaaaaaaaaAAAAAAAAAAK.',
      '...KhAAAAAaaaaaaaaaaaaaaAAAAAAAAAK..',
      '...KKMAAAAAAAAAAAAAAAAAAAAAAAAMMMK..',
      '.....KhAAAAAAAAAAAAAAAAAAAAAAAKKK...',
      '......KhAAMMAAAAAAMMAAAAAAMMAK......',
      '......KhKAKKAAAAAAKKMAAAAAKKKK......',
      '.....KhAAK..KaaaAK..KhAAAK..KhKKK...',
      '...KKhAAAK..KaaaAK...KhAAK..KhKKhK..',
      '..KhhAaaaK..KaaaAAKK..KhAAKKaK..KK..',
      '..KhAAaaaK..KaaaAAKK..KaAAKKaK..KK..',
      '...KhaaaaK..KhAAAK..KKaaAK..KhKKMK..',
      '....KaaaaK...KhAaK..KKKaaK..KhKKK...',
      '....KhAAAK...KKaaaKKK..KKAKKAK......',
      '.....KhAaaK....KKKKK.....KhhAK......',
      '.....KKaaaaK.............KKMMMKK....',
      '.......KKKKK...............KKKKK....'
    ], 48, 36)],
    3: [
    padHD([
      '..............KKKKKKKK..............',
      '.............KMMMMMMMMK.............',
      '.............KMMMMMMMMK.............',
      '...........KKMMMMMMMMMMKK...........',
      '...........KMMMMMMMMMMMMK...........',
      '..........KMMMMMMMMMMMMMMK..........',
      '..........KMMMKKaaaaKKMMMK..........',
      '..........KMMMKKaaaaKKMMMK..........',
      '..........KMMMMMMMMMMMMMMK..........',
      '.........KKMMMMMMMMMMMMMMKK.........',
      '.........KKMMMMMMMMMMMMMMKK.........',
      '.......KKMKMMMMMMMMMMMMMMKMKK.......',
      '.......KMMKKAAAAAAAAAAAAKKMMK.......',
      '......KMMMKKAAAAAAAAAAAAKKMMMK......',
      '......KMMMKKAAWWWWWWAAAAKKMMMK......',
      '......KMMMKKAAWWWWWWAAAAKKMMMK......',
      '......KMMMKKAAAAAAAAAAAAKKMMMK......',
      '......KMMMKKAAAAAAAAAAAAKKMMMK......',
      '......KmmmMMMMMMMMMMMMMMMMmmmK......',
      '.......KmmMMMMMMMMMMMMMMMMmmK.......',
      '.......KKKWWWWMMMMMMWWWWWWKKK.......',
      '........KKWWWWMMMMMMWWWWWWKK........',
      '.........KKKWWMMmmKKWWWWKKK.........',
      '..........KKWWMMmmKKWWWWKK..........',
      '...........KKKMMMMMMMMKKK...........',
      '............KKMMMMMMMMKK............',
      '..............KMMMMMMK..............',
      '...............KKKKKK...............',
      '.........KKKK..........KKKK.........',
      '.......KKMMMMK........KMMMMKK.......',
      '.......KMMMMMK........KMMMMMK.......',
      '.....KKMMMMMMKK......KKMMMMMMKK.....',
      '....KMMMMMMMMKKKKKKKKKKMMMMMMMMK....',
      '....KMMMMMMMMKKKKKKKKKKMMMMMMMMK....',
      '.....KKMMMMMMKK......KKMMMMMMKK.....',
      '.......KMMMMMK........KMMMMMK.......',
      '.......KKMMMMK........KMMMMKK.......',
      '.........KKKK..........KKKK.........'
    ], 48, 36),
padHD([
      '..............KKKKKKKK..............',
      '.............KMMmmMMMMK.............',
      '.............KMMmmMMMMK.............',
      '...........KKMMMmmMMMMMKK...........',
      '...........KMMMMmmMMMMMMK...........',
      '..........KMMMMMmmMMMMMMMK..........',
      '..........KMMMKKaaaaKKMMMK..........',
      '..........KMMMKKaaaaKKMMMK..........',
      '..........KMMMMMmmMMMMMMMK..........',
      '.........KKMMMMMmmMMMMMMMKK.........',
      '.........KKMMMMMmmMMMMMMMKK.........',
      '.......KKMKMMMMMmmMMMMMMMKMKK.......',
      '.......KMMKKAAAAAAAAAAAAKKMMK.......',
      '......KMMMKKAAAAAAAAAAAAKKMMMK......',
      '......KMMMKKAAWWWWWWaaaaKKMMMK......',
      '......KMMMKKAAWWWWWWaaaaKKMMMK......',
      '......KMMMKKAAAAAAAAAAAAKKMMMK......',
      '......KMMMKKAAAAAAAAAAAAKKMMMK......',
      '......KmmmMMMMMMMMMMMMMMMMmmmK......',
      '.......KmmMMMMMMMMMMMMMMMMmmK.......',
      '.......KKKWWWWWWWWWWMMWWWWKKK.......',
      '........KKWWWWWWWWWWMMWWWWKK........',
      '.........KKKWWWWmmKKMMWWKKK.........',
      '..........KKWWWWmmKKMMWWKK..........',
      '...........KKKMMMMMMMMKKK...........',
      '............KKMMMMMMMMKK............',
      '..............KMMMMMMK..............',
      '...............KKKKKK...............',
      '.........KKKK..........KKKK.........',
      '.......KKMMMMK........KMMMMKK.......',
      '.......KMMMMMK........KMMMMMK.......',
      '.....KKMMMMMMKK......KKMMMMMMKK.....',
      '....KMMMMMMMMKKKKKKKKKKMMMMMMMMK....',
      '....KMMMMMMMMKKKKKKKKKKMMMMMMMMK....',
      '.....KKMMMMMMKK......KKMMMMMMKK.....',
      '.......KMMMMMK........KMMMMMK.......',
      '.......KKMMMMK........KMMMMKK.......',
      '.........KKKK..........KKKK.........'
    ], 48, 36)],
    4: [
    padHD([
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '.................KK.................',
      '...............KKMMKK...............',
      '...............KMMMMK...............',
      '.............KKMMMMMMKK.............',
      '.............KMMMMMMMMK.............',
      '............KMMMMMMMMMMK............',
      '............KMMMMMMMMMMK............',
      '...........KKMMMMMMMMMMKK...........',
      '...........KKMMMMMMMMMMKK...........',
      '.........KKKKMMMMMMMMMMKKKK.........',
      '.........KKKKKKKKKKKKKKKKKK.........',
      '.......KKAAAKKKKKKKKKKKKAAAKK.......',
      '.......KhAAAAAAAAAAAAAAAAAAhK.......',
      '.....KKAAAAAAAAAAAAAAAAAAAAAAKK.....',
      '.....KhAAAAAAAAAAAAAAAAAAAAAAhMKK...',
      '...KKAAAAAAAAAAAAAAAAAAAAAAAAAMMMK..',
      '...KhAAAAAAAaaaaAAAAAAAAAAAAAAAAAK..',
      '.KKAAAAAAAAAaaaaAAAAAAAAAAAAAAAAaaK.',
      'KhhAAAAAAAaaaaMMMMMMaaAAAAAAAAaaaaaK',
      'KhAAAAAAAAaaaaMMMMMMaaAAAAAAAAaaaaaK',
      'KhAAAAAAAAaaaaMMMMMMaaAAAAAAAAaaaaaK',
      'KhMAAAAAAAaaaaMMMMMMaaAAAAAAAAaaaaaK',
      '.KKAAAAAAAAAMMAAAAAAMMKKAAAAAAAAaKK.',
      '...KhAAAAAAAMMAAAAAAMMKKAAAAAAAMK...',
      '...KKAAAAAAAKKWWWWWWKKAAAAAAAAAKK...',
      '.....KhAAAAAKKWWWWWWKKAAAAAAAAK.....',
      '.....KKAAAAAAAAAAAAAAAAAAAAAAAK.....',
      '.......KhAAAAAAAAAAAAAAAAAAAAK......',
      '.......KKAAAAAAAAAAAAAAAAAAAAK......',
      '.........KhAAAAAAAAAAAAAAAAAAK......',
      '.........KKAAAAAAAAAAAAAAAAMMK......',
      '...........KhAAAAAAAAAAAAMMKK.......',
      '...........KKAAAAAAAAAAAAKK.........',
      '.............KhAAAAAAAAMK...........',
      '.............KKAAAAAAAAKK...........',
      '...............KhAAAAMK.............',
      '...............KKMMMMKK.............',
      '.................KKKK...............'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '.................KK.................',
      '...............KKmMKK...............',
      '...............KmmMMK...............',
      '.............KKMmmMMMKK.............',
      '.............KMMmmMMMMK.............',
      '............KMMMmmMMMMMK............',
      '............KMMMMMmmMMMK............',
      '...........KKMMMMMmmMMMKK...........',
      '...........KKMMMMMmmMMMKK...........',
      '.........KKKKMMMMMmmMMMKKKK.........',
      '.........KKKKKKKKKKKKKKKKKK.........',
      '.......KKAAAKKKKKKKKKKKKAAAKK.......',
      '.......KhAAAAAAAAAAAAAAAAAAhK.......',
      '.....KKAAAAAAAAAAAAAAAAAAAAAAKK.....',
      '.....KhAAAAAAAAAAAAAAAAAAAAAAhMKK...',
      '...KKAAAAAAAAAAAAAAAAAAAAAAAAAMMMK..',
      '...KhAAAAAAAaaaaAAAAAAAAAAAAAAAAAK..',
      '.KKAAAAAAAAAaaaaAAAAAAAAAAAAAAAAaaK.',
      'KhhAAAAAAAaaaaMMMMMMaaAAAAAAAAaaaaaK',
      'KhAAAAAAAAaaaaMMMMMMaaAAAAAAAAaaaaaK',
      'KhAAAAAAAAaaaaMMMMMMaaAAAAAAAAaaaaaK',
      'KhMAAAAAAAaaaaMMMMMMaaAAAAAAAAaaaaaK',
      '.KKAAAAAAAAAMMAAAAAAMMKKAAAAAAAAaKK.',
      '...KhAAAAAAAMMAAAAAAMMKKAAAAAAAMK...',
      '...KKAAAAAAAKKWWWWWWKKAAAAAAAAAKK...',
      '.....KhAAAAAKKWWWWWWKKAAAAAAAAK.....',
      '.....KKAAAAAAAAAAAAAAAAAAAAAAAK.....',
      '.......KhAAAAAAAAAAAAAAAAAAAAK......',
      '.......KKAAAAAAAAAAAAAAAAAAAAK......',
      '.........KhAAAAAAAAAAAAAAAAAAK......',
      '.........KKAAAAAAAAAAAAAAAAMMK......',
      '...........KhAAAAAAAAAAAAMMKK.......',
      '...........KKAAAAAAAAAAAAKK.........',
      '.............KhAAAAAAAAMK...........',
      '.............KKAAAAAAAAKK...........',
      '...............KhAAAAMK.............',
      '...............KKMMMMKK.............',
      '.................KKKK...............'
    ], 48, 36)],
    5: [
    padHD([
      '............KKKKKKKKKKKK............',
      '...........KhhhhhhhhhhhhK...........',
      '...........KhAAAAAAAAAAAK...........',
      '.........KKAAAAAAAAAAAAAAK..........',
      '.........KhAAAaaaaaaAAAAAK..........',
      '........KhAAAAaaaaaaAAAAAK..........',
      '........KhAAaaKKWWKKaaAAAK..........',
      '........KhAAaaKKWWKKaaAAAK..........',
      '........KhAAaaKKKKKKaaAAAK..........',
      '........KhAAaaKKKKKKaaAAAK..........',
      '........KhAAAAaaaaaaAAAAAK..........',
      '.......KKAAAAAaaaaaaAAAAAAK.........',
      '.......KKAAAAAAAAAAAAAAAAAmKK.......',
      '.....KKAAAAAAAAAAAAAAAAAAAmmmK......',
      '.....KhAAAAAAAAAMMAAAAAAAAAAAK......',
      '...KKAAAAAAAAAAAMMAAAAAAAAAAAAK.....',
      '...KhAAAAAAAMMAAMMAAAAAAAAAAAAMKK...',
      '..KhAAAAAAAAMMAAMMAAAAAAAAAAAAMMhKK.',
      '..KhAAAAAAAAAAAAMMAAAAAAAAAAAAAAAhmK',
      '..KhAAAAAAAAAAAAMMAAAAAAAAAAAAAAAAKK',
      '..KhAAAAAAAAAAaaMMAAAAAAAAAAMMAAAK..',
      '..KhAAAAAAAAAAaaMMAAAAAAAAAAMMAAAK..',
      '..KhAAAAAAAAAAAAMMAAAAAAAAAAAAAAAAKK',
      '..KhAAAAAAAAAAAAMMAAAAAAAAAAAAAAAAmK',
      '..KhAAAAAAAAMMAAMMAAAAAAAAAAAAMMAAK.',
      '...KhAAAAAAAMMAAMMAAAAAAAAAAAAMMMK..',
      '...KKAAAMMAAAAAAAAAAAAAAAAAAMMAMMK..',
      '.....KhAMMAAAAAAAAAAAAAAAAAAMMMKK...',
      '.....KhAAAAAMMAAAAAAMMAAAAAAMKK.....',
      '......KhAAAAKKAAAAAAKKAAAAAAK.......',
      '......KaaaAK..KaaaAK..KaaaAAK.......',
      '......KaaaaK..KaaaaK..KaaaaK........',
      '......KhAAAK..KhAAAK..KhAAAK........',
      '......KhAAAK..KhAAAK..KhAAAK........',
      '......KaaaaK..KaaaaK..KaaaaK........',
      '......KaaaaK..KaaaaK..KaaaaK........',
      '......KhMMMK..KhMMMK..KhMMMK........',
      '.......KKKK....KKKK....KKKK.........'
    ], 48, 36),
padHD([
      '............KKKKKKKKKKKK............',
      '...........KhhhhhhhhhhhhK...........',
      '...........KhAAAAAAAAAAAK...........',
      '.........KKAAAAAAAAAAAAAAK..........',
      '.........KhAAAaaaaaaAAAAAK..........',
      '........KhAAAAaaaaaaAAAAAK..........',
      '........KhAAaaKKWWKKaaAAAK..........',
      '........KhAAaaKKWWKKaaAAAK..........',
      '........KhAAaaKKKKKKaaAAAK..........',
      '........KhAAaaKKKKKKaaAAAK..........',
      '........KhAAAAaaaaaaAAAAAK..........',
      '.......KKAAAAAaaaaaaAAAAAAK.........',
      '.......KKAAAAAAAAAAAAAAAAAmKK.......',
      '.....KKAAAAAAAAAAAAAAAAAAAmmhKK.....',
      '.....KhAAAAAAAAAAAMMAAAAAAAAAhK.....',
      '...KKAAAAAAAAAAAAAMMAAAAAAAAAAMKK...',
      '...KhAAAAAAAAAaaMMAAAAAAAAMMAAMMK...',
      '..KhAAAAAAAAAAaaMMAAAAAAAAMMAAMMmK..',
      '..KhAAAAAAAAAAAAaaMMAAAAAAAAMMAAmK..',
      '..KhAAAAAAAAAAAAaaMMAAAAAAAAMMAAmmK.',
      '..KhAAAAAAAAAAAAAAMMAAMMAAAAAAAAAAhK',
      '..KhAAAAAAAAAAAAAAMMAAMMAAAAAAAAAAMK',
      '..KhAAAAAAAAAAAAaaMMAAAAAAAAMMAAmmK.',
      '..KhAAAAAAAAAAAAaaMMAAAAAAAAMMAAmK..',
      '..KhAAAAAAAAAAaaMMAAAAAAAAMMAAMMmK..',
      '...KhAAAAAAAAAaaMMAAAAAAAAMMAAMMK...',
      '...KKAAAAAAAAAAAAAMMAAAAAAAAAAMKK...',
      '.....KhAAAAAAAAAAAMMAAAAAAAAAMK.....',
      '.....KhAAAAAMMAAAAAAMMAAAAAAAKK.....',
      '......KhAAAAKKAAAAAAKKAAAAAAK.......',
      '......KhAAAK..KhAAAK..KhAAAAK.......',
      '......KhAAAK..KhAAAK..KhAAAK........',
      '......KaaaaK..KaaaaK..KaaaaK........',
      '......KaaaaK..KaaaaK..KaaaaK........',
      '......KhAAAK..KhAAAK..KhAAAK........',
      '......KhAAAK..KhAAAK..KhAAAK........',
      '......KaaaaK..KaaaaK..KaaaaK........',
      '.......KKKK....KKKK....KKKK.........'
    ], 48, 36)],
    6: [
    padHD([
      '............KKKKKKKKKKKK............',
      '...........KhhhhhhhhhhhhK...........',
      '.........KKhAAAAAAAAAAAAhKK.........',
      '.......KKhhAAAAAAAAAAAAAAhaKK.......',
      '.......KhAAAAAAAAAAAAAAAAAaaK.......',
      '.....KKAAAAAAAAAAAAAAAAAAAaaaKK.....',
      '.....KhAaaAAAAAAAAAAAAAAAAAAaahKK...',
      '...KKAAAaaAAAAAAAAAAAAAAAAAAaaAhMKK.',
      '...KhAAAaaAAAAAAAAAAAAAAAAaaaaAAMMMK',
      '..KhAAAAaaAAAAAAAAAAAAAAAAaaaaAAMMMK',
      '..KhAAAAAAaaAAMMAAAAMMAAaaaaAAAAMMMK',
      '..KhAAAAAAaaAAMMAAAAMMAAaaaaAAAAMMMK',
      '..KhAAAAAAaaAAMMAAAAMMAAaaaaAAAAMMMK',
      '..KhAAAAAAaaAAMMAAAAMMAAaaaaAAAAMMMK',
      '..KhAAAAAAAAaaAAAAAAAAAAAAaaAAAAMMMK',
      '..KhAAAAAAAAaaAAAAAAAAAAAAaaAAAAMMMK',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAMMmmmK',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAMMmmmK',
      '..KhAAAAAAAAAAKKWWWWWWKKAAAAAAAAmmK.',
      '...KhAAAAAAAAAKKWWWWWWKKAAAAAAAAAK..',
      '...KhAAAAAAAAAKKWWaaWWKKAAAAAAAAAK..',
      '....KhAAAAAAAAKKWWaaWWKKAAAAAAAAmmK.',
      '....KhAAAAAAAAKKWWWWWWKKAAAAAAAAmmmK',
      '....KhAAAAAAAAKKWWWWWWKKAAAAAAAAmmmK',
      '....KKKKAAAAAAAAAAAAAAAAAAAAmmKKmmK.',
      '...KMMKKAAAAAAAAAAAAAAAAAAAAmmKKmK..',
      '...KMMMMKKAAAAAAAAAAAAAAAAAAAAAmmK..',
      '..KMMMMMKKAAAAAAAAAAAAAAAAAAAAAmK...',
      '..KhAAAAAAKKAAAAAAAAAAAAAAAAAAAKK...',
      '...KhAAAAAKKAAAAAAAAAAAAAAAAAAAK....',
      '...KKMAAKKKAAMMMMMMMMMMAAAKKAAKK....',
      '.....KKKKKKAMKKKKKKKKKKMAKKKKKK.....',
      '......KhAAAKK..........KKAAAAK......',
      '......KhAAAK............KhAAaK......',
      '.....KhAaaaK............KhAAaaK.....',
      '...KKhAAaaaK............KhAAaaaKK...',
      '..KhhAaaaaaK............KhAAaaaaaK..',
      '..KhMAaaaaK.............KhAAaaaKKK..',
      '...KKMMMaKK.............KhMMaKK.....',
      '.....KKKK................KKKK.......'
    ], 48, 36),
padHD([
      '............KKKKKKKKKKKK............',
      '...........KhhhhhhhhaahhK...........',
      '.........KKhAAAAAAAAaaAAhKK.........',
      '.......KKhhAAAAAAAAAaaAAAhaKK.......',
      '.......KhAAAAAAAAAAAAAAAAAaaK.......',
      '.....KKAAAAAAAAAAAAAAAAAAAaaaKK.....',
      '.....KhAaaAAAAAAAAAAAAAAAAAAaahKK...',
      '...KKAAAaaAAAAAAAAAAAAAAAAAAaaAhMKK.',
      '...KhAAAaaAAAAAAAAAAAAAAAAaaaaAAMMMK',
      '..KhAAAAaaAAAAAAAAAAAAAAAAaaaaAAMMMK',
      '..KhAAAAAAaaAAMMAAAAMMAAaaaaAAAAMMMK',
      '..KhAAAAAAaaAAMMAAAAMMAAaaaaAAAAMMMK',
      '..KhAAAAAAaaAAMMAAAAMMAAaaaaAAAAMMMK',
      '..KhAAAAAAaaAAMMAAAAMMAAaaaaAAAAMMMK',
      '..KhAAAAAAAAaaAAAAAAAAAAAAaaAAAAMMMK',
      '..KhAAAAAAAAaaAAAAAAAAAAAAaaAAAAMMMK',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAMMmmmK',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAMMmmmK',
      '..KhAAAAAAAAAAKKWWWWWWKKAAAAAAAAmmK.',
      '...KhAAAAAAAAAKKWWWWWWKKAAAAAAAAAK..',
      '...KhAAAAAAAAAKKWWaaWWKKAAAAAAAAAK..',
      '....KhAAAAAAAAKKWWaaWWKKAAAAAAAAmmK.',
      '....KhAAAAAAAAKKWWWWWWKKAAAAAAAAmmmK',
      '....KhAAAAAAAAKKWWWWWWKKAAAAAAAAmmmK',
      '....KKKKAAAAAAAAAAAAAAAAAAAAmmKKmmK.',
      '...KMMKKAAAAAAAAAAAAAAAAAAAAmmKKmK..',
      '...KMMMMKKAAAAAAAAAAAAAAAAAAAAAmmK..',
      '..KMMMMMKKAAAAAAAAAAAAAAAAAAAAAmK...',
      '..KhAAAAAAKKAAAAAAAAAAAAAAAAAAAKK...',
      '...KhAAAAAKKAAAAAAAAAAAAAAAAAAAK....',
      '...KKMAAKKKAAMMMMMMMMMMAAAKKAAKK....',
      '.....KKKKKKAMKKKKKKKKKKMAKKKKKK.....',
      '......KaaaaKK..........KKaaaaK......',
      '......KaaaaK............KaaaaK......',
      '.....KaaaaaK............KaaaaaK.....',
      '...KKhaaaaaK............KaaaaaaKK...',
      '..KhhAaaaaaK............KhAAaaaaaK..',
      '..KhMAaaaaK.............KhAAaaaKKK..',
      '...KKaaaaKK.............KaaaaKK.....',
      '.....KKKK................KKKK.......'
    ], 48, 36)],
    7: [
    padHD([
      '........KK................KK........',
      '.......KhhK..............KhhK.......',
      '.......KhAK..............KhAK.......',
      '.....KKAAAaKK..........KKaAAAKK.....',
      '.....KhAAAaaK..........KaaAAAhK.....',
      '...KKAAAAAaaAKK......KKAaaAAAAAKK...',
      '...KhAAAAAmmAhK......KhAmmAAAAAhK...',
      '.KKAAAAAAAmmAAAKK..KKAAAmmAAAAAAAKK.',
      'KhhAAAAAmmmmAAAhhKKhhAAAmmmmmmAAAhhK',
      'KhAAAAAAmmmmAAAAAhhAAAAAmmmmmmAAAAAK',
      'KhAAAAAAmmMMAAAAAAAAAAAAAAmmMMAAAAAK',
      'KhAAAAAAmmMMAAAAAAAAAAAAAAmmMMAAAAAK',
      'KhAAAAAAmmMMAAAAAAAAAAAAAAmmMMAAAAAK',
      'KhAAAAAAmmMMAAAAAAAAAAAAAAmmMMAAAAAK',
      '.KhAAAAAAAmmMMAAMMMMAAMMAAmmAAAAAAAK',
      '..KhAAAAAAmmMMAAMMMMAAMMAAmmAAAAAAAK',
      '..KhAAAAAAAAaaMMMMMMMMMMaaAAAAAAAAAK',
      '..KhAAAAAAAAaaMMMMMMMMMMaaAAAAAAAAAK',
      '..KhAAAAAAAAaaMMWWWWWWWWaaAAAAAAAAAK',
      '..KhAAAAAAAAaaMMWWWWWWWWaaAAAAAAAAAK',
      '..KhAAAAAAAAaaMMWWaaWWMMaaAAAAAAAAAK',
      '..KhAAAAAAAAaaMMWWaaWWMMaaAAAAAAAAAK',
      '..KhAAAAAAAAaaMMWWWWWWWWaaAAAAAAAAAK',
      '..KhAAAAAAAAaaMMWWWWWWWWaaAAAAAAAAAK',
      '..KhAAAAAAAAaaMMMMMMMMMMaaAAAAAAAAAK',
      '..KhAAAAAAAAaaMMMMMMMMMMaaAAAAAAAAAK',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAAAaaaK',
      '...KhAAAAAAAAAAAAAAAAAAAAAAAAAAAaaKK',
      '....KhMMAAAAAAMMAAAAAAMMAAAAAAMMaK..',
      '....KKKKAAAAAAKKAAAAAAKKAAAAAAKKKK..',
      'KKKKaK..KaaaAK..KhAAAK..KaaaAK..KaKK',
      'KaaaaK..KaaaaK..KhAAAK..KaaaaK..KaaK',
      'KhAAAK..KhAAAK..KaaaaK..KhAAAK..KhAK',
      'KhAAAK..KhAAAK..KaaaaK..KhAAAK..KhAK',
      'KaaaaK..KaaaaK..KhAAAK..KaaaaK..KaaK',
      'KaaaK....KaaK....KhAK....KaaK....KaK',
      '.KaaK....KaaK....KhMK....KaaK....KKK',
      '..KK......KK......KK......KK........'
    ], 48, 36),
padHD([
      '........KK................KK........',
      '.......KaaK..............KaaK.......',
      '.......KaaK..............KaaK.......',
      '.....KKAaaAKK..........KKAaaAKK.....',
      '.....KhAAAAhK..........KhAAAAhK.....',
      '...KKAAAAAAAAKK......KKAAAAAAAaKK...',
      '...KhAAAAAmmAhK......KhAmmAAAAAhK...',
      '.KKAAAAAAAmmAAAKK..KKAAAmmAAAAAAAKK.',
      'KhhAAAAAmmmmAAAhhKKhhAAAmmmmMMAAAhhK',
      'KhAAAAAAmmmmAAAAAhhAAAAAmmmmMMAAAAAK',
      'KhAAAAAAmmMMAAAAAAAAAAAAAAmmMMAAAAAK',
      'KhAAAAAAmmMMAAAAAAAAAAAAAAmmMMAAAAAK',
      'KhAAAAAAmmMMAAAAAAAAAAAAAAmmMMAAAAAK',
      'KhAAAAAAmmMMAAAAAAAAAAAAAAmmMMAAAAAK',
      '.KhAAAAAAAmmMMAAMMMMAAMMAAmmAAAAAAAK',
      '..KhAAAAAAmmMMAAMMMMAAMMAAmmAAAAAAAK',
      '..KhAAAAAAAAaaMMMMMMMMMMaaAAAAAAAAAK',
      '..KhAAAAAAAAaaMMMMMMMMMMaaAAAAAAAAAK',
      '..KhAAAAAAAAaaWWWWWWWWWWaaAAAAAAAAAK',
      '..KhAAAAAAAAaaWWWWWWWWWWaaAAAAAAAAAK',
      '..KhAAAAAAAAaaMMWWaaWWMMaaAAAAAAAAAK',
      '..KhAAAAAAAAaaMMWWaaWWMMaaAAAAAAAAAK',
      '..KhAAAAAAAAaaWWWWWWWWWWaaAAAAAAAAAK',
      '..KhAAAAAAAAaaWWWWWWWWWWaaAAAAAAAAAK',
      '..KhAAAAAAAAaaMMMMMMMMMMaaAAAAAAAAAK',
      '..KhAAAAAAAAaaMMMMMMMMMMaaAAAAAAAAAK',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAAAaaaK',
      '...KhAAAAAAAAAAAAAAAAAAAAAAAAAAAaaKK',
      '....KhMMAAAAAAMMAAAAAAMMAAAAAAMMaK..',
      '....KKKKAAAAAAKKAAAAAAKKAAAAAAKKKK..',
      'KKKKAK..KhAAAK..KaaaAK..KhAAAK..KhKK',
      'KhhhAK..KhAAAK..KaaaaK..KhAAAK..KhhK',
      'KaaaaK..KaaaaK..KhAAAK..KaaaaK..KaaK',
      'KaaaaK..KaaaaK..KhAAAK..KaaaaK..KaaK',
      'KhAAAK..KhAAAK..KaaaaK..KhAAAK..KhAK',
      'KhAAK....KhAK....KaaK....KhAK....KhK',
      '.KhMK....KhMK....KaaK....KhMK....KKK',
      '..KK......KK......KK......KK........'
    ], 48, 36)]
  };

  const WORLD4 = {
    id: 4,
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

  window.RPGSpriteWorld4 = WORLD4;
  if (window.RPGSpriteCore) window.RPGSprites4 = window.RPGSpriteCore.create(WORLD4);
})();
