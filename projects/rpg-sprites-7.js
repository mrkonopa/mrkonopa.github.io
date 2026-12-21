/* ════════════════════════════════════════════════════════════════════
   rpg-sprites-7.js — svět 7. ročníku pro rpg-sprite-core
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
  // Hrdina v průzkumném obleku (olivová/khaki)
  /* ══ paleta ══
     Ramp 1–4 a akcent A/a jsou tokeny --g7-ramp1..4 / --g7-accent z fáze 00,
     takže portrét na kartě hubu a sprite v aréně jsou tatáž postava.
     Znak 'e' = světlý tón (sklo přilby / papyrus / papír).
     Znak 'O' v mřížce = rim light — v paletě NENÍ, barvu dodává jádro. */
  const PAL_HERO = {
    K: '#05070c',
    1: '#2b1d0c', 2: '#4c3419', 3: '#715228', 4: '#ab834a',
    A: '#f2c14e', a: '#7a5a12', e: '#fff2cf',
    W: '#eef4ff', w: '#93a1bd',
    Y: '#f4d03f', y: '#9a7a12',
    G: '#3d465e', g: '#8b98b5'
  };

  /* Přepisují jen ramp 2–4 a akcent; K, e, W/w, Y/y, G/g zůstávají, takže
     žádný znak nezůstane nedefinovaný. ID stejná — obchod je prodává. */
  const HERO_SKINS = {
    'skin-gold': { 2: '#4a3a0e', 3: '#8a6a12', 4: '#caa12a', A: '#fff0b0', a: '#c9a227' },
    'skin-red': { 2: '#3d0d14', 3: '#7a1a26', 4: '#c23a48', A: '#ff6b6b', a: '#a02020' },
    'skin-emerald': { 2: '#0a3323', 3: '#0f6b45', 4: '#2aa877', A: '#39ff9e', a: '#1a8a5a' },
    'skin-ghost': { 2: '#1d1733', 3: '#3a2d63', 4: '#6a55a8', A: '#c08aff', a: '#7a4fd0' },
    'skin-stealth': { 2: '#14161c', 3: '#262a33', 4: '#4a515e', A: '#9fb0c8', a: '#5a6a85' }
  };

  /* ══ hrdina — 20 × 29, 28 pokreslených řádků (spodní je rezerva pro stín) ══
     Sloupce 0–15 tělo, 16–19 rekvizita (pochodeň).
     Řádek 13, sloupce 14–15 je PŘEDLOKTÍ, které rekvizitu drží —
     bez něj se vznáší vedle těla. Drží se v jednom bodě, ne po celé délce. */
  const IDLE0 = [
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

  /* Dech vypouští ZDVOJENÝ řádek 21 a zbytek posune o pixel níž.
     Nohy zůstávají na místě ⇒ oba snímky mají 28 pokreslených řádků,
     chodidla neposkakují a kontaktní stín se neodlepí. */
  const IDLE1 = ['.'.repeat(W)].concat(IDLE0.slice(0, 21)).concat(IDLE0.slice(22));

  const WINDUP = stripProp(IDLE0.slice());
  paste(WINDUP, 0, 12, 'KWWWWWK'); paste(WINDUP, 1, 13, 'KwWWWK'); paste(WINDUP, 2, 15, 'KYYK');

  const SLASH = stripProp(IDLE0.slice());
  paste(SLASH, 12, 13, 'KWWWWWK'); paste(SLASH, 13, 13, 'KwWWWwK');

  const CAST = IDLE0.slice();
  paste(CAST, 1, 0, 'AA'); paste(CAST, 2, 0, 'AAA'); paste(CAST, 3, 0, 'aAa'); paste(CAST, 4, 0, '.A.');

  const SHOOT = stripProp(IDLE0.slice());
  paste(SHOOT, 13, 13, 'KGGWWA'); paste(SHOOT, 14, 13, 'KKK');

  const HIT = IDLE0.map(r => r.replace(/A/g, 'a').replace(/O/g, 'K'));

  const PAL_COM = { K:'#0a0c12', h:'#dbc183', G:'#c8a040', g:'#806820', S:'#e8d090', T:'#40a8c0' };
      const COMPANION = [[
    '.....KGGK.....',
    '...KKGGGGKK...',
    '..KGGGggGGGK..',
    '.KGGGgGGgGGGK.',
    '.KGTGgGGgGTGK.',
    'KGGGGggggGGGGK',
    'KGGgGGGGGGgGGK',
    '.KGGGggggGGGK.',
    '..KGGGggGGGK..',
    '...KKGggGKK...',
    '..KGK.KK.KGK..',
    '.KGK......KGK.',
    'KGK........KGK',
    '.K..........K.'
  ],[
    '.....KGGK.....',
    '...KKGGGGKK...',
    '..KGGGggGGGK..',
    '.KGGGgGGgGGGK.',
    '.KGTGgGGgGTGK.',
    'KGGggGGGGggGGK',
    'KGGgGGGGGGgGGK',
    '.KGGGggggGGGK.',
    '..KGGGggGGGK..',
    '...KKGggGKK...',
    '..KGK.KK.KGK..',
    'KGK........KGK',
    '.KGK......KGK.',
    '.K..........K.'
  ]];

  /* ── bossové: 7 oblastí, egyptská/chrámová témata ── */
  const BOSS_PALS = {
    1:{A:'#e8c060',h:'#f0d698',a:'#806820',M:'#5c3a10',m:'#3d2808'},   // strážce karavany — zlatá
    2:{A:'#e0c050',h:'#ebd68d',a:'#8a7020',M:'#a89858',m:'#706438'},   // had hieroglyfů — pískový
    3:{A:'#88ddff',h:'#b2e9ff',a:'#3a7a9f',M:'#2a3a5c',m:'#1a2840'},   // ledový strážce — modrá
    4:{A:'#d4a820',h:'#e3c66e',a:'#8a6810',M:'#5c3a10',m:'#3d2808'},   // strážce vah — bronz
    5:{A:'#c0c8d8',h:'#d6dbe6',a:'#6a7888',M:'#3a4050',m:'#282a38'},   // strážce zrcadla — stříbro
    6:{A:'#e84040',h:'#f08383',a:'#881818',M:'#c4bca0',m:'#8a8268'},   // mumie — obvazy + rudé oči
    7:{A:'#f0c830',h:'#f5db78',a:'#9a7a10',M:'#4a3810',m:'#322808'}    // strážce pyramidy — královské zlato
  };
  const COMMON = { K:'#0a0c12', W:'#e8ecf5', R:'#ff3355' };

  const BOSS_SPRITES = {
    1: [[ // strážce karavany — kamenná socha Anubise (18×24 hi-res)
      '...KK......KK.....',
      '..KMMK....KMMK....',
      '..KMMKKKKKKMMK....',
      '..KMMMMMMMMMMK....',
      '..KMMMMMMMMMMK....',
      '..KMMWAKKAWMMK....',
      '..KMMMMMMMMMMK....',
      '...KMMmmMMK.......',
      '...KMMMMMMK.......',
      '..KKAAAAAAAAKK....',
      '..KMMAaAAaAMMK....',
      '..KMMMAAAAMMMK....',
      '..KMMMMMMMMMMK....',
      '..KMMMMMMMMMMK....',
      '..KMmMMMMMMmMK....',
      '..KMMMMMMMMMMK....',
      '..KMMKMMMMKMMK....',
      '..KMMKMMMMKMMK....',
      '..KmmKMmmMKmmK....',
      '..KKKKMMMMKKKK....',
      '.....KKKKKK.......',
      '..................',
      '..................',
      '..................'
    ],[
      '...KK......KK.....',
      '..KMMK....KMMK....',
      '..KMMKKKKKKMMK....',
      '..KMMMMMMMMMMK....',
      '..KMMMMMMMMMMK....',
      '..KMMAWKKWAMMK....',
      '..KMMMMMMMMMMK....',
      '...KMMmmMMK.......',
      '...KMMMMMMK.......',
      '..KKAAAAAAAAKK....',
      '..KMMAaAAaAMMK....',
      '..KMMMAAAAMMMK....',
      '..KMMMMMMMMMMK....',
      '..KMMMMMMMMMMK....',
      '..KMmMMMMMMmMK....',
      '..KMMMMMMMMMMK....',
      '..KMMKMMMMKMMK....',
      '..KMMKMMMMKMMK....',
      '..KmmKMmmMKmmK....',
      '..KKKKMMMMKKKK....',
      '.....KKKKKK.......',
      '..................',
      '..................',
      '..................'
    ]],
    2: [[ // had hieroglyfů — vztyčená kobra (18×24 hi-res)
      '......KKKK........',
      '.....KMMMMK.......',
      '....KMMMMMMK......',
      '...KMMWAKKAWMMK...',
      '...KMMMMMMMMMK....',
      '..KMMAAAAAAAAMMK..',
      '..KMAaAAAAAAaAMMK.',
      '..KMMAAAAAAAAMMK..',
      '...KMMMMMMMMMMK...',
      '....KMMMMMMMK.....',
      '.....KMMMMK.......',
      '.....KAMMAK.......',
      '......KMMAK.......',
      '......KAMMK.......',
      '.....KMMAMMK......',
      '....KMMAMMMMK.....',
      '...KMMMMMAMMMK....',
      '..KMmMMMMMMAMmMK..',
      '..KKKKKKKKKKKKKK..',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '......KKKK........',
      '.....KMMMMK.......',
      '....KMMMMMMK......',
      '...KMMWAKKAWMMK...',
      '...KMMMMMMMMMK....',
      '..KMMAAAAAAAAMMK..',
      '..KMAAaAAAAaAAMMK.',
      '..KMMAAAAAAAAMMK..',
      '...KMMMMMMMMMMK...',
      '....KMMMMMMMK.....',
      '.....KMMMMK.......',
      '.....KAMMAK.......',
      '......KMMAK.......',
      '......KAMMK.......',
      '.....KMMAMMK......',
      '....KMMAMMMMK.....',
      '...KMMMMMAMMMK....',
      '..KMmMMMAMMMMMmMK.',
      '..KKKKKKKKKKKKKK..',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    3: [[ // ledový strážce — krystalický golem (18×24 hi-res)
      '..................',
      '..................',
      '........KK........',
      '.......KAAK.......',
      '......KAAAAK......',
      '.....KAAAAAAK.....',
      '....KAAWKKWAAK....',
      '....KAAKKKKAAK....',
      '....KAAAAAAAAK....',
      '...KKAAaaaaAAKK...',
      '..KAKAaAAAAaAKAK..',
      '.KAAKAAAAAAAAKAAK.',
      '.KaAKAaAAAAaAKAaK.',
      '..KKKAAAAAAAAKKK..',
      '....KAaAAAAaAK....',
      '....KAAAAAAAAK....',
      '....KAAK..KAAK....',
      '....KaAK..KAaK....',
      '...KKKKK..KKKKK...',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '..................',
      '........KK........',
      '.......KAAK.......',
      '......KAAAAK......',
      '.....KAAAAAAK.....',
      '....KAWAKKAAWK....',
      '....KAAKKKKAAK....',
      '....KAAAAAAAAK....',
      '...KKAAaaaaAAKK...',
      '..KAKAAaAAaAAKAK..',
      '.KAAKAAAAAAAAKAAK.',
      '.KaAKAAaAAaAAKAaK.',
      '..KKKAAAAAAAAKKK..',
      '....KAaAAAAaAK....',
      '....KAAAAAAAAK....',
      '....KAAK..KAAK....',
      '....KaAK..KAaK....',
      '...KKKKK..KKKKK...',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    4: [[ // strážce vah — oživlé zlaté váhy (18×24 hi-res)
      '........KK........',
      '.......KAAK.......',
      '....KKKKAAKKKK....',
      '..KKAAAAAAAAAAKK..',
      '.KAK...KAAK...KAK.',
      '.KAK..KAAAAK..KAK.',
      'KAWAK.KAAAAK.KAWAK',
      'KAAAK.KAAAAK.KAAAK',
      '.KKK..KAAAAK..KKK.',
      '......KAAAAK......',
      '......KAAAAK......',
      '.....KAAAAAAK.....',
      '....KAAaAAaAAK....',
      '...KMMMMMMMMMMK...',
      '..KMMMMMMMMMMMMK..',
      '..KMmMMMMMMMMmMK..',
      '..KMMMMMMMMMMMMK..',
      '..KKKKKKKKKKKKKK..',
      '...KMK......KMK...',
      '...KKK......KKK...',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '........KK........',
      '.......KAAK.......',
      '....KKKKAAKKKK....',
      '..KKAAAAAAAAAAKK..',
      '.KAK...KAAK...KAK.',
      '.KAK...KAAK...KAK.',
      'KAAK..KAAAAK..KAAK',
      'KAAAK.KAAAAK.KAAAK',
      '.KKK..KAAAAK..KKK.',
      '......KAAAAK......',
      '......KAAAAK......',
      '.....KAAAAAAK.....',
      '....KAAAaaAAAK....',
      '...KMMMMMMMMMMK...',
      '..KMMMMMMMMMMMMK..',
      '..KMmMMMMMMMMmMK..',
      '..KMMMMMMMMMMMMK..',
      '..KKKKKKKKKKKKKK..',
      '...KMK......KMK...',
      '...KKK......KKK...',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    5: [[ // pokladník faraona — žijící truhla (18×24 hi-res)
      '..................',
      '..................',
      '...KKKKKKKKKKKK...',
      '..KMMMMMMMMMMMMK..',
      '.KMMAAAAAAAAAAMMK.',
      '.KMAAaAAAAAAaAAMK.',
      '.KMMAAAAAAAAAAMMK.',
      '.KKKKKKKKKKKKKKKK.',
      '.KMWWKAAAAAAKWWMK.',
      '.KMWAKAaAAaAKAWMK.',
      '.KMMMKAAAAAAKMMMK.',
      '.KMAAAAKKKKAAAAMK.',
      '.KMMAAAAAAAAAAMMK.',
      '.KMMMAAaAAaAAMMMK.',
      '.KmMMMMMMMMMMMMmK.',
      '..KKKKKKKKKKKKKK..',
      '..KMK........KMK..',
      '..KKK........KKK..',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '..................',
      '...KKKKKKKKKKKK...',
      '..KMMMMMMMMMMMMK..',
      '.KMMAAAAAAAAAAMMK.',
      '.KMAAaAAAAAAaAAMK.',
      '.KMMAAAAAAAAAAMMK.',
      '.KKKKKKKKKKKKKKKK.',
      '.KMAWKAAAAAAKWAMK.',
      '.KMWWKAAaaAAKWWMK.',
      '.KMMMKAAAAAAKMMMK.',
      '.KMAAAAKKKKAAAAMK.',
      '.KMMAAAAAAAAAAMMK.',
      '.KMMMAAaAAaAAMMMK.',
      '.KmMMMMMMMMMMMMmK.',
      '..KKKKKKKKKKKKKK..',
      '..KMK........KMK..',
      '..KKK........KKK..',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    6: [[ // kněz shodnosti — prastará mumie (18×24 hi-res)
      '......KKKKKK......',
      '.....KMMMMMMK.....',
      '....KMMmMMmMMK....',
      '....KMRWKKWRMK....',
      '....KMKKKKKKMK....',
      '....KMMmKKmMMK....',
      '.....KMMMMMMK.....',
      '....KKKMmmMKKK....',
      '...KMMKMMMMKMMK...',
      '..KMmMKmMMmKMmMK..',
      '..KMMMKMMMMKMMMK..',
      '..KmMKKMmmMKKMmK..',
      '..KMMMKMMMMKMMMK..',
      '...KKK.KMMK.KKK...',
      '.......KMmMK......',
      '.......KMMMK......',
      '......KKKKKK......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '......KKKKKK......',
      '.....KMMMMMMK.....',
      '....KMMmMMmMMK....',
      '....KMWRKKRWMK....',
      '....KMKKKKKKMK....',
      '....KMMmKKmMMK....',
      '.....KMMMMMMK.....',
      '....KKKMmmMKKK....',
      '...KMMKMMMMKMMK...',
      '..KMmMKMmmMKMmMK..',
      '..KMMMKMMMMKMMMK..',
      '..KmMKKmMMmKKMmK..',
      '..KMMMKMMMMKMMMK..',
      '...KKK.KMMK.KKK...',
      '.......KMmMK......',
      '.......KMMMK......',
      '......KKKKKK......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    7: [[ // strážce pyramidy — zlatý sarkofág faraona (18×24 hi-res)
      '.....KKKKKKKK.....',
      '....KAAAAAAAAK....',
      '...KAAMMMMMMAAK...',
      '...KAMKWKKWKMAK...',
      '...KAMKKKKKKMAK...',
      '...KAAMMmmMMAAK...',
      '...KAAAMMMMAAAK...',
      '..KAKAAAAAAAAKAK..',
      '..KAKAaAAAAaAKAK..',
      '..KAKAAAAAAAAKAK..',
      '..KAKAAaAAaAAKAK..',
      '..KAKAAAAAAAAKAK..',
      '..KAKAAaAAaAAKAK..',
      '...KAAaAAAAaAAK...',
      '...KAAAAAAAAAAK...',
      '....KAAAAAAAAK....',
      '....KMMMMMMMMK....',
      '...KKKKKKKKKKKK...',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '.....KKKKKKKK.....',
      '....KAAAAAAAAK....',
      '...KAAMMMMMMAAK...',
      '...KAMKKWWKKMAK...',
      '...KAMKKKKKKMAK...',
      '...KAAMMmmMMAAK...',
      '...KAAAMMMMAAAK...',
      '..KAKAAAAAAAAKAK..',
      '..KAKAAaAAaAAKAK..',
      '..KAKAAAAAAAAKAK..',
      '..KAKAaAAAAaAKAK..',
      '..KAKAAAAAAAAKAK..',
      '..KAKAAaAAaAAKAK..',
      '...KAAaAAAAaAAK...',
      '...KAAAAAAAAAAK...',
      '....KAAAAAAAAK....',
      '....KMMMMMMMMK....',
      '...KKKKKKKKKKKK...',
      '..................',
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

  const G7_TH = {
    1: { sun: '#e8a23a', pyr: '#43321c' }, // úsvit
    2: { sun: '#e0c050', pyr: '#4a3a1e' }, // zlatá
    3: { sun: '#bfe0f0', pyr: '#33414e' }, // ledová oblast — chladnější
    4: { sun: '#f0d060', pyr: '#46361c' },
    5: { sun: '#e8b040', pyr: '#3e2e16' },
    6: { sun: '#d8c068', pyr: '#403420' },
    7: { sun: '#f0c040', pyr: '#46351a' }
  };
  function paintSky(g, env, animOK) {
    const W = env.w, H = env.h, now = env.now;
    const th = G7_TH[env.area] || G7_TH[1];
    const rnd = env.rnd;
    const fy = H - 30;
    // noční hvězdy
    for (let i = 0; i < 22; i++) {
      const x = Math.floor(rnd() * W), y = Math.floor(rnd() * (fy - 50));
      g.globalAlpha = animOK ? 0.28 + 0.3 * Math.abs(Math.sin(now / 700 + i * 1.3)) : 0.4;
      g.fillStyle = '#f0e0b0'; g.fillRect(x, y, 1, 1);
    }
    g.globalAlpha = 1;
    // slunce / měsíc vlevo nahoře
    const scx = Math.round(W * 0.30), scy = 40, sr = 17;
    g.globalAlpha = 0.25; pxDisc(g, scx, scy, sr + 6, 3, th.sun);
    g.globalAlpha = 0.85; pxDisc(g, scx, scy, sr, 3, th.sun);
    g.globalAlpha = 1;
    // pyramidy na horizontu
    function pyr(px, w, col) {
      g.fillStyle = col;
      for (let yy = 0; yy < w / 2; yy++) { const ww = w - yy * 2; g.fillRect(Math.round(px - ww / 2), fy - yy * 2, ww, 2); }
    }
    g.globalAlpha = 0.55;
    pyr(Math.round(W * 0.54), 52, th.pyr);
    pyr(Math.round(W * 0.70), 40, th.pyr);
    pyr(Math.round(W * 0.84), 30, th.pyr);
    pyr(Math.round(W * 0.20), 38, th.pyr);
    g.globalAlpha = 1;
    // rámující chrámové sloupy
    function pillar(px) {
      g.globalAlpha = 0.55; g.fillStyle = '#2c2418';
      g.fillRect(px, 26, 16, fy - 26);
      g.fillStyle = '#3a3020'; g.fillRect(px - 3, 22, 22, 6); g.fillRect(px - 3, fy - 6, 22, 6);
      g.fillStyle = '#1f190f'; for (let yy = 32; yy < fy - 8; yy += 9) g.fillRect(px + 4, yy, 2, 5);
      g.globalAlpha = 1;
    }
    pillar(4); pillar(W - 20);
  }

  /* ════════ HD pozadí (jen ?hd=1; 21. 12. 2026, po vzoru 5. ročníku) ════════
     Stejný chrám jako původní malíř (hvězdy na stejných místech, slunce, pyramidy a sloupy, barvy z G7_TH), ale měkká záře,
     pyramidy s osvětlenou a stinnou stěnou, kanelované sloupy; statická vrstva jednou do keše, pohyblivá (třpyt hvězd,
     zlatý prach) každý snímek. Plátno zůstává průhledné jako dřív, podklad dává CSS boje. */
  const HP = (window.RPGSpriteCore || {}).hdPaint;   // jen při kreslení; soubor ročníku se musí načíst i bez jádra
  function hvezdy7(env, fy) {                                              // stejné losy jako původní malíř
    const rnd = env.rnd, out = [];
    for (let i = 0; i < 22; i++) out.push([Math.floor(rnd() * env.w), Math.floor(rnd() * (fy - 50))]);
    return out;
  }
  function paintStaticHD(g, env) {
    const W = env.w, H = env.h, th = G7_TH[env.area] || G7_TH[1], fy = H - 30, TAU = Math.PI * 2;
    g.fillStyle = '#f0e0b0';
    hvezdy7(env, fy).forEach(([x, y]) => { g.globalAlpha = 0.36; g.beginPath(); g.arc(x + 0.5, y + 0.5, 0.55, 0, TAU); g.fill(); });
    g.globalAlpha = 1;
    const scx = Math.round(W * 0.30), scy = 40, sr = 17;                   // slunce / měsíc vlevo nahoře se září
    HP.zare(g, scx, scy, sr * 0.9, sr + 12, th.sun, 0.26);
    g.globalAlpha = 0.9; HP.koule(g, scx, scy, sr, HP.mix(th.sun, '#ffffff', 0.35), th.sun, HP.mix(th.sun, '#000000', 0.3)); g.globalAlpha = 1;
    const svetla = th.pyr, stin = HP.mix(th.pyr, '#000000', 0.4);          // osvětlená stěna = barva původní pyramidy, stinná tmavší
    function pyr(px, w) {                                                  // pyramida: světlo zleva (slunce), vpravo stín, schody
      const vy = fy - w;
      g.globalAlpha = 0.55;
      g.fillStyle = svetla; g.beginPath(); g.moveTo(px - w / 2, fy); g.lineTo(px, vy); g.lineTo(px + w * 0.06, fy); g.closePath(); g.fill();
      g.fillStyle = stin; g.beginPath(); g.moveTo(px + w * 0.06, fy); g.lineTo(px, vy); g.lineTo(px + w / 2, fy); g.closePath(); g.fill();
      g.globalAlpha = 0.18; g.strokeStyle = '#000000'; g.lineWidth = 0.6;
      for (let s = 6; s < w; s += 6) { const k = s / w; g.beginPath(); g.moveTo(px - w / 2 * (1 - k), fy - s); g.lineTo(px + w / 2 * (1 - k), fy - s); g.stroke(); }
      g.globalAlpha = 1;
    }
    pyr(Math.round(W * 0.54), 52); pyr(Math.round(W * 0.70), 40); pyr(Math.round(W * 0.84), 30); pyr(Math.round(W * 0.20), 38);
    function pillar(px) {                                                  // sloup: oblý dřík, hlavice, patka, kanelury
      const dg = g.createLinearGradient(px, 0, px + 16, 0);
      dg.addColorStop(0, '#3a3020'); dg.addColorStop(0.35, '#2c2418'); dg.addColorStop(1, '#16110a');
      g.globalAlpha = 0.6; g.fillStyle = dg; g.fillRect(px, 26, 16, fy - 26);
      g.fillStyle = '#3a3020'; g.fillRect(px - 3, 22, 22, 6); g.fillRect(px - 3, fy - 6, 22, 6);
      g.fillStyle = '#4a3e28'; g.fillRect(px - 3, 22, 22, 1); g.fillRect(px - 3, fy - 6, 22, 1);
      g.fillStyle = '#1f190f'; for (const kx of [4, 8, 12]) g.fillRect(px + kx, 30, 1, fy - 38);
      g.globalAlpha = 1;
    }
    pillar(4); pillar(W - 20);
    const pg = g.createLinearGradient(0, fy - 2, 0, H);                    // písek u paty pyramid: tenký měkký přechod
    pg.addColorStop(0, HP.rgba(th.pyr, 0)); pg.addColorStop(0.3, HP.rgba(th.pyr, 0.12)); pg.addColorStop(1, HP.rgba(th.pyr, 0));
    g.fillStyle = pg; g.fillRect(0, fy - 2, W, H - fy + 2);
  }
  function paintAnimHD(g, env) {
    const W = env.w, H = env.h, now = env.now, th = G7_TH[env.area] || G7_TH[1], fy = H - 30, TAU = Math.PI * 2;
    g.save();
    hvezdy7(env, fy).forEach(([x, y], i) => {                              // třpyt hvězd
      const a = 0.3 * Math.abs(Math.sin(now / 700 + i * 1.3));
      if (a < 0.12) return;
      g.globalAlpha = a; g.fillStyle = '#f0e0b0'; g.beginPath(); g.arc(x + 0.5, y + 0.5, 0.9, 0, TAU); g.fill();
    });
    for (let i = 0; i < 10; i++) {                                         // zlatý prach stoupá od písku
      const per = fy - 20, x = ((i * 0.137 + 0.05) % 1) * W + Math.sin(now / 900 + i * 2.1) * 8, y = fy - ((now / 40 + i * 37) % per);
      g.globalAlpha = 0.25 + 0.25 * Math.sin(now / 300 + i); g.fillStyle = HP.mix(th.sun, '#ffffff', 0.3);
      g.beginPath(); g.arc(x, y, 0.7, 0, TAU); g.fill();
    }
    g.restore();
  }

  const backdrop = {
    /* písek začíná na fy = H − 30. Krok A sem zkopíroval 0.46 z devítky —
       dnes to nikdo nečte, ale fáze 04 by podle toho vrstvila. */
    horizon: 0.85,
    seed: a => a * 131 + 7,   // PŮVODNÍ seed — jinak se rozložení posune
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
    1: { neon: '#e8c060' },
    2: { neon: '#e0c050' },
    3: { neon: '#88ddff' },
    4: { neon: '#d4a820' },
    5: { neon: '#c0c8d8' },
    6: { neon: '#e84040' },
    7: { neon: '#f0c830' },
  };

  /* ══ HD kresby (jen za ?hd=1; 19. 12. 2026, stejný postup jako 3.–5. ročník) ══
     Ručně dokreslené mřížky ve 2× jemnějším rozlišení (každá buňka původní kresby = 2 × 2 body): zaoblená
     silueta s obrysem 1 bod, průzkumník s kloboukem, pochodní a bičem, skarabeus. Jádro je v HD kreslí ostře v celých bodech displeje;
     kde HD kresba chybí, kreslí ostře původní. Hrdina jen ve znacích, které skiny přebarví (2, 3, 4, A, a)
     nebo pevných; bossové a parťák mají navíc světlý tón `h`. Pózy se odvozují z IDLE0_HD stejně jako
     z IDLE0 (×2): řádky 40–43 jsou shodné (nádech vypouští 42–43), rekvizita ve sloupcích 32–39 a předloktí
     v řádcích 26–27, sloupcích 28–31. Bossové i parťák mají dva různé snímky, proto i dva HD snímky. */
  const padHD = (rows, n, w) => rows.concat(Array(n - rows.length).fill('.'.repeat(w)));
  const W2 = 40;
  const IDLE0_HD = padHD([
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
    '....OO44ww444444444444444K......KwwwwK..',
    '....OO4433ww3333333333222K......KwwwwK..',
    '....OO4433ww333333333322GGK....KKwwwwK..',
    '....OO443333ww33333322KKGGGGGGGGGwwwwK..',
    '....OO443333ww33333322KKGGGGGGGGGwwwwK..',
    '....OO44333333ww333322KKggGG...KKwwwwK..',
    '....OO44333333ww333322KKggGG....KwwwwK..',
    '....OO44YYYYYYYYYYYYYY22gGGGGG..KYYYYK..',
    '....OO44YYYYYYYYYYYYYY222KGGGG...KYYK...',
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
    '.......KKKKKKKK....KKKKKKKK.............'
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
  k2(WINDUP_HD, 25, 22, '222K....'); k2(WINDUP_HD, 26, 20, '22222K....'); k2(WINDUP_HD, 27, 20, '22222K....');
  k2(WINDUP_HD, 28, 20, '22222K....'); k2(WINDUP_HD, 29, 20, '22222K....'); k2(WINDUP_HD, 30, 22, '222K......');
  k2(WINDUP_HD, 31, 22, '222K......'); k2(WINDUP_HD, 3, 26, '_KKKKK'); k2(WINDUP_HD, 4, 26, 'K44443K');
  k2(WINDUP_HD, 5, 26, 'K4KKK3K'); k2(WINDUP_HD, 6, 26, 'K44443K'); k2(WINDUP_HD, 7, 26, 'K3KKK3K');
  k2(WINDUP_HD, 8, 26, 'K33333K'); k2(WINDUP_HD, 9, 26, 'KKYYyKK'); k2(WINDUP_HD, 10, 28, 'K332K');
  k2(WINDUP_HD, 11, 28, 'K332K'); k2(WINDUP_HD, 12, 28, 'K332K'); k2(WINDUP_HD, 13, 28, 'K332K');
  k2(WINDUP_HD, 14, 28, 'K332K'); k2(WINDUP_HD, 15, 28, 'K332K'); k2(WINDUP_HD, 16, 28, 'K332K');
  k2(WINDUP_HD, 17, 28, 'K332K'); k2(WINDUP_HD, 18, 26, '_K3332K'); k2(WINDUP_HD, 19, 25, '3333333K');
  k2(WINDUP_HD, 20, 26, '222222K'); k2(WINDUP_HD, 21, 26, 'KKKKKK');
  k2(SLASH_HD, 25, 22, '222K....'); k2(SLASH_HD, 26, 20, '22222K....'); k2(SLASH_HD, 27, 20, '22222K....');
  k2(SLASH_HD, 28, 20, '22222K....'); k2(SLASH_HD, 29, 20, '22222K....'); k2(SLASH_HD, 30, 22, '222K......');
  k2(SLASH_HD, 31, 22, '222K......'); k2(SLASH_HD, 22, 21, '_KKKKK_'); k2(SLASH_HD, 23, 21, 'K44443K');
  k2(SLASH_HD, 24, 21, 'K4KKK3K'); k2(SLASH_HD, 25, 21, 'K44443K'); k2(SLASH_HD, 26, 21, 'K3KKK3K');
  k2(SLASH_HD, 27, 21, 'K33333K'); k2(SLASH_HD, 28, 21, '_KKKKK_'); k2(SLASH_HD, 22, 28, 'KK');
  k2(SLASH_HD, 23, 27, 'KYK'); k2(SLASH_HD, 24, 27, 'KYK'); k2(SLASH_HD, 25, 27, 'KYy');
  k2(SLASH_HD, 26, 27, 'KYy'); k2(SLASH_HD, 27, 27, 'KYK'); k2(SLASH_HD, 28, 27, 'KYK');
  k2(SLASH_HD, 29, 27, 'KyK'); k2(SLASH_HD, 30, 28, 'K');
  k2(SHOOT_HD, 25, 22, '222K....'); k2(SHOOT_HD, 26, 20, '22222K....'); k2(SHOOT_HD, 27, 20, '22222K....');
  k2(SHOOT_HD, 28, 20, '22222K....'); k2(SHOOT_HD, 29, 20, '22222K....'); k2(SHOOT_HD, 30, 22, '222K......');
  k2(SHOOT_HD, 31, 22, '222K......'); k2(SHOOT_HD, 24, 26, '_KKKK_'); k2(SHOOT_HD, 25, 26, 'K4443K');
  k2(SHOOT_HD, 26, 26, 'K4KK3K'); k2(SHOOT_HD, 27, 26, 'K4443K'); k2(SHOOT_HD, 28, 26, 'K3KK3K');
  k2(SHOOT_HD, 29, 26, 'K3333K'); k2(SHOOT_HD, 30, 26, '_KKKK_');
  k2(IDLE0_HD, 25, 22, '222K....'); k2(IDLE0_HD, 26, 20, '22222K....'); k2(IDLE0_HD, 27, 20, '22222K....');
  k2(IDLE0_HD, 28, 20, '22222K....'); k2(IDLE0_HD, 29, 20, '22222K....'); k2(IDLE0_HD, 30, 22, '222K......');
  k2(IDLE0_HD, 31, 22, '222K......'); k2(IDLE0_HD, 25, 25, 'KKKKKK'); k2(IDLE0_HD, 26, 25, '333333Y');
  k2(IDLE0_HD, 27, 25, '222222Y'); k2(IDLE0_HD, 28, 25, 'KKKKKKK'); k2(IDLE0_HD, 23, 31, '_KKKKK_');
  k2(IDLE0_HD, 24, 31, 'K44443K'); k2(IDLE0_HD, 25, 31, 'K4KKK3K'); k2(IDLE0_HD, 26, 31, 'K44443K');
  k2(IDLE0_HD, 27, 31, 'K3KKK3K'); k2(IDLE0_HD, 28, 31, 'K33333K'); k2(IDLE0_HD, 29, 31, '_KKKKK_');
  const IDLE1_HD = ['.'.repeat(W2), '.'.repeat(W2)].concat(IDLE0_HD.slice(0, 42)).concat(IDLE0_HD.slice(44));
  const CAST_HD = IDLE0_HD.slice();
  paste2(CAST_HD, 2, 2, 'A'); paste2(CAST_HD, 3, 1, 'AeA'); paste2(CAST_HD, 4, 0, 'AeeeA');
  paste2(CAST_HD, 5, 1, 'AeA'); paste2(CAST_HD, 6, 2, 'A');
  paste2(CAST_HD, 7, 4, 'a'); paste2(CAST_HD, 8, 3, 'aAa'); paste2(CAST_HD, 9, 4, 'a');
  k2(CAST_HD, 10, 1, '_K_K_K_'); k2(CAST_HD, 11, 1, 'K4K4K4K'); k2(CAST_HD, 12, 1, 'K4K4K4K');
  k2(CAST_HD, 13, 1, 'K44443K'); k2(CAST_HD, 14, 1, 'K33333K'); k2(CAST_HD, 15, 1, 'KKYYyKK');
  k2(CAST_HD, 16, 2, 'K332K'); k2(CAST_HD, 17, 2, 'K332K'); k2(CAST_HD, 18, 2, 'K332K');
  k2(CAST_HD, 19, 3, 'K332K'); k2(CAST_HD, 20, 4, 'K32');
  const HIT_HD = IDLE0_HD.map(r => r.replace(/A/g, 'a').replace(/O/g, 'K'));
  const COMPANION_HD = [
padHD([
    '..........KKKKKKKK..........',
    '.........KhhhhhhhhK.........',
    '.......KKhGGGGGGGGhKK.......',
    '.....KKhhGGGGGGGGGGhhKK.....',
    '.....KhGGGGGggggGGGGGhK.....',
    '...KKGGGGGGGggggGGGGGGGKK...',
    '...KhGGGGGggGGGGggGGGGGhK...',
    '..KhGGGGGGggGGGGggGGGGGGGK..',
    '..KhGGTTGGggGGGGggGGTTGGGK..',
    '.KhGGGTTGGggGGGGggGGTTGGGGK.',
    'KhGGGGGGGGggggggggGGGGGGGGhK',
    'KhGGGGGGGGggggggggGGGGGGGGGK',
    'KhGGGGggGGGGGGGGGGGGggGGGGGK',
    'KhgGGGggGGGGGGGGGGGGggGGGggK',
    '.KKGGGGGGGggggggggGGGGGGGKK.',
    '...KhGGGGGggggggggGGGGGgK...',
    '...KKgGGGGGGggggGGGGGGgKK...',
    '.....KhGGGGGggggGGGGGGK.....',
    '......KhGGggggggggGGGK......',
    '......KhKgKKggggKKgKGK......',
    '.....KhGGK..KggK..KhGGK.....',
    '...KKhGgK....KK....KhGhKK...',
    '...KhGGKK..........KKGGhK...',
    '.KKGGgK..............KhGGKK.',
    'KhhGGKK..............KKGGhhK',
    'KhGGK..................KhGgK',
    '.KhgK..................KhgK.',
    '..KK....................KK..'
  ], 28, 28),
padHD([
    '..........KKKKKKKK..........',
    '.........KhhhhhhhhK.........',
    '.......KKhGGGGGGGGhKK.......',
    '.....KKhhGGGGGGGGGGhhKK.....',
    '.....KhGGGGGggggGGGGGhK.....',
    '...KKGGGGGGGggggGGGGGGGKK...',
    '...KhGGGGGggGGGGggGGGGGhK...',
    '..KhGGGGGGggGGGGggGGGGGGGK..',
    '..KhGGTTGGggGGGGggGGTTGGGK..',
    '.KhGGGTTGGggGGGGggGGTTGGGGK.',
    'KhGGGGggggGGGGGGGGggggGGGGhK',
    'KhGGGGggggGGGGGGGGggggGGGGGK',
    'KhGGGGggGGGGGGGGGGGGggGGGGGK',
    'KhgGGGggGGGGGGGGGGGGggGGGggK',
    '.KKGGGGGGGggggggggGGGGGGGKK.',
    '...KhGGGGGggggggggGGGGGgK...',
    '...KKgGGGGGGggggGGGGGGgKK...',
    '.....KhGGGGGggggGGGGGGK.....',
    '......KhGGggggggggGGGK......',
    '......KhKgKKggggKKgKGK......',
    '.....KhggK..KggK..KhggK.....',
    '...KKhKKK....KK....KKKhKK...',
    'KKKhhK................KhhKKK',
    'KhhGGK................KhGhhK',
    '.KhGGgKK............KKgGGGK.',
    '..KhgKKK............KKKgGK..',
    '..KKK..................KKK..',
    '..KK....................KK..'
  ], 28, 28)];
  const BOSS_HD = {
    1: [
    padHD([
      '......KKKK............KKKK..........',
      '.....KMMMMK..........KMMMMK.........',
      '.....KMMMMK..........KMMMMK.........',
      '....KMMMMMMKK......KKMMMMMMK........',
      '....KMMMMMMKKKKKKKKKKMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMWWAAKKKKAAWWMMMMMK........',
      '....KMMMMMWWAAKKKKAAWWMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '.....KMMMMMMMMMMMMMMMMMKKKK.........',
      '.....KMMMMMMmmmmMMMMMMK.............',
      '......KMMMMMmmmmMMMMMK..............',
      '......KMMMMMMMMMMMMMMK..............',
      '.....KKMMMMMMMMMMMMMAAK.............',
      '.....KKAAAAAAAAAAAAAAAhKKKK.........',
      '....KKMMAAAAAAAAAAAAAAAhMMKK........',
      '....KMMMMMAAaaAAAAaaAAMMMMMK........',
      '....KMMMMMAAaaAAAAaaAAMMMMMK........',
      '....KMMMMMMMAAAAAAAAMMMMMMMK........',
      '....KMMMMMMMAAAAAAAAMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMmmMMMMMMMMMMMMmmMMMK........',
      '....KMMMmmMMMMMMMMMMMMmmMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMKKMMMMMMMMKKMMMMMK........',
      '....KMMMMMKKMMMMMMMMKKMMMMMK........',
      '....KMMMMMKKMMMMMMMMKKMMMMMK........',
      '....KMMMMMKKMMMMMMMMKKMMMMMK........',
      '....KmmmmmKKMMmmmmMMKKmmmmmK........',
      '....KmmmmmKKMMmmmmMMKKmmmmmK........',
      '....KKmmmmKMMMMMMMMMMKmmmmKK........',
      '.....KKKKKKMMMMMMMMMMKKKKKK.........',
      '.........KKKMMMMMMMMKKK.............',
      '...........KKKKKKKKKK...............'
    ], 48, 36),
padHD([
      '......KKKK............KKKK..........',
      '.....KMMMMK..........KMMMMK.........',
      '.....KMMMMK..........KMMMMK.........',
      '....KMMMMMMKK......KKMMMMMMK........',
      '....KMMMMMMKKKKKKKKKKMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMAAWWKKKKWWAAMMMMMK........',
      '....KMMMMMAAWWKKKKWWAAMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '.....KMMMMMMMMMMMMMMMMMKKKK.........',
      '.....KMMMMMMmmmmMMMMMMK.............',
      '......KMMMMMmmmmMMMMMK..............',
      '......KMMMMMMMMMMMMMMK..............',
      '.....KKMMMMMMMMMMMMMAAK.............',
      '.....KKAAAAAAAAAAAAAAAhKKKK.........',
      '....KKMMAAAAAAAAAAAAAAAhMMKK........',
      '....KMMMMMAAaaAAAAaaAAMMMMMK........',
      '....KMMMMMAAaaAAAAaaAAMMMMMK........',
      '....KMMMMMMMAAAAAAAAMMMMMMMK........',
      '....KMMMMMMMAAAAAAAAMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMmmMMMMMMMMMMMMmmMMMK........',
      '....KMMMmmMMMMMMMMMMMMmmMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMMMMMMMMMMMMMMMMMMK........',
      '....KMMMMMKKMMMMMMMMKKMMMMMK........',
      '....KMMMMMKKMMMMMMMMKKMMMMMK........',
      '....KMMMMMKKMMMMMMMMKKMMMMMK........',
      '....KMMMMMKKMMMMMMMMKKMMMMMK........',
      '....KmmmmmKKMMmmmmMMKKmmmmmK........',
      '....KmmmmmKKMMmmmmMMKKmmmmmK........',
      '....KKmmmmKMMMMMMMMMMKmmmmKK........',
      '.....KKKKKKMMMMMMMMMMKKKKKK.........',
      '.........KKKMMMMMMMMKKK.............',
      '...........KKKKKKKKKK...............'
    ], 48, 36)],
    2: [
    padHD([
      '............KKKKKKKK................',
      '...........KMMMMMMMMK...............',
      '...........KMMMMMMMMK...............',
      '.........KKMMMMMMMMMMKK.............',
      '.........KMMMMMMMMMMMMKK............',
      '.......KKMMMMMMMMMMMMMKKK...........',
      '.......KMMMMWWAAKKKKAAWWMKKKKK......',
      '......KMMMMMWWAAKKKKAAWWMMMMKK......',
      '......KMMMMMMMMMMMMMMMMMMMMK........',
      '.....KMMMMMMMMMMMMMMMMMMMMMK........',
      '.....KMMMMAAAAAAAAAAAAAAAAMMKKK.....',
      '....KMMMMMAAAAAAAAAAAAAAAAMMMMMKK...',
      '....KMMMAAaaAAAAAAAAAAAAaaAAMMMMMK..',
      '....KMMMAAaaAAAAAAAAAAAAaaAAMMMMMK..',
      '....KMMMMMAAAAAAAAAAAAAAAAMMMMMKK...',
      '.....KMMMMAAAAAAAAAAAAAAAAMMMMK.....',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.......KMMMMMMMMMMMMMMMMMMMKK.......',
      '.......KKMMMMMMMMMMMMMMMMKK.........',
      '.........KMMMMMMMMMMMMMKK...........',
      '.........KMMMMMMMMMMMMK.............',
      '..........KMMMMMMMMMMK..............',
      '..........KhAAMMMMAAAK..............',
      '...........KhAMMMMAAAK..............',
      '...........KhMMMMMAAAK..............',
      '............KMMMMMAAAK..............',
      '............KhAAMMMMMK..............',
      '...........KMMAAMMMMMMK.............',
      '...........KMMMMAAMMMMK.............',
      '.........KKMMMMMAAMMMMMKK...........',
      '.........KMMMMAAMMMMMMMMK...........',
      '.......KKMMMMMAAMMMMMMMMMKK.........',
      '.......KMMMMMMMMMMAAMMMMMMK.........',
      '.....KKMMMMMMMMMMMAAMMMMMMmKK.......',
      '.....KMMmmMMMMMMMMMMMMAAMMmmMKK.....',
      '....KMMMmmMMMMMMMMMMMMAAMMmmMMMK....',
      '....KKMMmmMMMMMMMMMMMMMMMMmmMMKK....',
      '.....KKKKKKKKKKKKKKKKKKKKKKKKKK.....'
    ], 48, 36),
padHD([
      '............KKKKKKKK................',
      '...........KMMMMMMMMK...............',
      '...........KMMMMMMMMK...............',
      '.........KKMMMMMMMMMMKK.............',
      '.........KMMMMMMMMMMMMKK............',
      '.......KKMMMMMMMMMMMMMKKK...........',
      '.......KMMMMWWAAKKKKAAWWMKKKKK......',
      '......KMMMMMWWAAKKKKAAWWMMMMKK......',
      '......KMMMMMMMMMMMMMMMMMMMMK........',
      '.....KMMMMMMMMMMMMMMMMMMMMMK........',
      '.....KMMMMAAAAAAAAAAAAAAAAMMKKK.....',
      '....KMMMMMAAAAAAAAAAAAAAAAMMMMMKK...',
      '....KMMMAAAAaaAAAAAAAAaaAAAAMMMMMK..',
      '....KMMMAAAAaaAAAAAAAAaaAAAAMMMMMK..',
      '....KMMMMMAAAAAAAAAAAAAAAAMMMMMKK...',
      '.....KMMMMAAAAAAAAAAAAAAAAMMMMK.....',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.......KMMMMMMMMMMMMMMMMMMMKK.......',
      '.......KKMMMMMMMMMMMMMMMMKK.........',
      '.........KMMMMMMMMMMMMMKK...........',
      '.........KMMMMMMMMMMMMK.............',
      '..........KMMMMMMMMMMK..............',
      '..........KhAAMMMMAAAK..............',
      '...........KhAMMMMAAAK..............',
      '...........KhMMMMMAAAK..............',
      '............KMMMMMAAAK..............',
      '............KhAAMMMMMK..............',
      '...........KMMAAMMMMMMK.............',
      '...........KMMMMAAMMMMK.............',
      '.........KKMMMMMAAMMMMMKK...........',
      '.........KMMMMAAMMMMMMMMK...........',
      '.......KKMMMMMAAMMMMMMMMMKK.........',
      '.......KMMMMMMMMMMAAMMMMMMK.........',
      '.....KKMMMMMMMMMMMAAMMMMMMMKK.......',
      '.....KMMmmMMMMMMAAMMMMMMMMMMmKKKKK..',
      '....KMMMmmMMMMMMAAMMMMMMMMMMmmMMMK..',
      '....KKMMmmMMMMMMMMMMMMMMMMMMmmMKK...',
      '.....KKKKKKKKKKKKKKKKKKKKKKKKKK.....'
    ], 48, 36)],
    3: [
    padHD([
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '.................KK.................',
      '...............KKhhKK...............',
      '...............KhAAhK...............',
      '.............KKAAAAAAKK.............',
      '.............KhAAAAAAhK.............',
      '...........KKAAAAAAAAAAKK...........',
      '...........KhAAAAAAAAAAhK...........',
      '.........KKAAAAAAAAAAAAAAKK.........',
      '.........KhAAAWWKKKKWWAAAhK.........',
      '........KhAAAAWWKKKKWWAAAAAK........',
      '........KhAAAAKKKKKKKKAAAAAK........',
      '........KhAAAAKKKKKKKKAAAAAK........',
      '........KhAAAAAAAAAAAAAAAAAK........',
      '.......KKAAAAAAAAAAAAAAAAAAKK.......',
      '.......KKAAAAAaaaaaaaaAAAAAKK.......',
      '.....KKAKAAAAAaaaaaaaaAAAAAKAKK.....',
      '.....KhAKKAAaaAAAAAAAAaaAAKKAhK.....',
      '...KKAAAKKAAaaAAAAAAAAaaAAKKAAAKK...',
      '...KhAAAKKAAAAAAAAAAAAAAAAKKAAAhK...',
      '..KhAAAAKKAAAAAAAAAAAAAAAAKKAAAAAK..',
      '..KaaaAAKKAAaaAAAAAAAAaaAAKKAAaaaK..',
      '...KaaAAKKAAaaAAAAAAAAaaAAKKAAaaK...',
      '...KKaMAKAAAAAAAAAAAAAAAAAAKAMaKK...',
      '.....KKKKAAAAAAAAAAAAAAAAAAKKKK.....',
      '.......KKAAAaaAAAAAAAAaaAAAKK.......',
      '........KhAAaaAAAAAAAAaaAAAK........',
      '........KhAAAAAAAMMAAAAAAAAK........',
      '........KhAAAAAAMKKMAAAAAAAK........',
      '........KhAAAAAAK..KhAAAAAAK........',
      '........KhAAAAAK....KhAAAAAK........',
      '........KaaaAAAK....KhAAaaaK........',
      '.......KKaaaAAAK....KhAAaaaKK.......',
      '......KKKKaaMMKK....KKMMaaKKKK......',
      '......KKKKKKKKK......KKKKKKKKK......'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '.................KK.................',
      '...............KKhhKK...............',
      '...............KhAAhK...............',
      '.............KKAAAAAAKK.............',
      '.............KhAAAAAAhK.............',
      '...........KKAAAAAAAAAAKK...........',
      '..........KKhAAAAAAAAAAhKK..........',
      '.........KKKAAAAAAAAAAAAKKK.........',
      '.........KhAWWAAKKKKAAAAWWKK........',
      '........KhAAWWAAKKKKAAAAWWKK........',
      '........KhAAAAKKKKKKKKAAAAKK........',
      '........KhAAAAKKKKKKKKAAAAKK........',
      '........KhAAAAAAAAAAAAAAAAAK........',
      '.......KKAAAAAAAAAAAAAAAAAAKK.......',
      '.......KKAAAAAaaaaaaaaAAAAAKK.......',
      '.....KKAKAAAAAaaaaaaaaAAAAAKAKK.....',
      '.....KhAKKAAAAaaAAAAaaAAAAKKAhK.....',
      '...KKAAAKKAAAAaaAAAAaaAAAAKKAAAKK...',
      '...KhAAAKKAAAAAAAAAAAAAAAAKKAAAhK...',
      '..KhAAAAKKAAAAAAAAAAAAAAAAKKAAAAAK..',
      '..KaaaAAKKAAAAaaAAAAaaAAAAKKAAaaaK..',
      '...KaaAAKKAAAAaaAAAAaaAAAAKKAAaaK...',
      '...KKaMAKAAAAAAAAAAAAAAAAAAKAMaKK...',
      '.....KKKKAAAAAAAAAAAAAAAAAAKKKK.....',
      '.......KKAAAaaAAAAAAAAaaAAAKK.......',
      '........KhAAaaAAAAAAAAaaAAAK........',
      '........KhAAAAAAAMMAAAAAAAAK........',
      '........KhAAAAAAMKKMAAAAAAAK........',
      '........KhAAAAAAK..KhAAAAAAK........',
      '........KhAAAAAK....KhAAAAAK........',
      '........KaaaAAAK....KhAAaaaK........',
      '.......KKaaaAAAK....KhAAaaaKK.......',
      '......KKKKaaMMKK....KKMMaaKKKK......',
      '......KKKKKKKKK......KKKKKKKKK......'
    ], 48, 36)],
    4: [
    padHD([
      '................KKKK................',
      '...............KhhhhK...............',
      '...............KhAAAK...............',
      '.............KKAAAAAAKK.............',
      '.........KKKKKKAAAAAAKKKKKK.........',
      '.......KKhhhhAAAAAAAAAAhhhhKK.......',
      '.....KKhhMMMMMAAAAAAAAMMMMMhhKK.....',
      '...KKhKAMKKKKKAAAAAAAAKKKKKMAKhKK...',
      '...KhAAKK.....KhAAAAAK.....KKAAhK...',
      '..KhAAAK......KhAAAAAK......KhAAAK..',
      '..KKAAKK.....KhAAAAAAAK.....KKAAKK..',
      '.KKKAAKKK...KhAAAAAAAAhK...KKKAAKKK.',
      'KhAAWWAAK...KhAAAAAAAAAK...KhAWWAAhK',
      'KhAAWWAAAK..KhAAAAAAAAAK..KhAAWWAAAK',
      'KhAAAAAAAK..KhAAAAAAAAAK..KhAAAAAAAK',
      'KhMAAAAMK...KhAAAAAAAAAK...KhAAAAMMK',
      '.KKMMMMKK...KhAAAAAAAAAK...KKMMMMKK.',
      '...KKKK.....KhAAAAAAAAAK.....KKKK...',
      '............KhAAAAAAAAAK............',
      '............KhAAAAAAAAAK............',
      '............KhAAAAAAAAAK............',
      '...........KhAAAAAAAAAAAK...........',
      '...........KhAAAAAAAAAAAK...........',
      '.........KKAAAAAAAAAAAAAAKK.........',
      '.........KhAAAaaAAAAaaAAAhK.........',
      '.......KKMAAAAaaAAAAaaAAAAMKK.......',
      '.......KMMMMMMMMMMMMMMMMMMMMK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.....KMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '....KMMMmmMMMMMMMMMMMMMMMMmmMMMK....',
      '....KMMMmmMMMMMMMMMMMMMMMMmmMMMK....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '....KKMMKKMMMMMMMMMMMMMMMMKKMMKK....',
      '.....KKKKKKKKKKKKKKKKKKKKKKKKKK.....',
      '.....KKMMMMKK..........KKMMMMKK.....',
      '......KMMMMK............KMMMMK......',
      '......KKMMKK............KKMMKK......',
      '.......KKKK..............KKKK.......'
    ], 48, 36),
padHD([
      '................KKKK................',
      '...............KhhhhK...............',
      '...............KhAAAK...............',
      '.............KKAAAAAAKK.............',
      '.........KKKKKKAAAAAAKKKKKK.........',
      '.......KKhhhhAAAAAAAAAAhhhhKK.......',
      '.....KKhhMMMMAAAAAAAAAAMMMMhhKK.....',
      '...KKhKAMKKKKMAAAAAAAAMKKKKMAKhKK...',
      '...KhAAKK....KhAAAAAAAK....KKAAhK...',
      '..KhAAAK......KhAAAAAK......KhAAAK..',
      '..KhAAAK......KhAAAAAK......KhAAAK..',
      '.KhAAAAK.....KhAAAAAAAK.....KhAAAAK.',
      'KhAAAAAK.....KhAAAAAAAK.....KhAAAAhK',
      'KhAAAAAAK...KhAAAAAAAAAK...KhAAAAAAK',
      'KhAAAAAAhK..KhAAAAAAAAAK..KhAAAAAAAK',
      'KhMAAAAMMK..KhAAAAAAAAAK..KhMAAAAMMK',
      '.KKMMMMKK...KhAAAAAAAAAK...KKMMMMKK.',
      '...KKKK.....KhAAAAAAAAAK.....KKKK...',
      '............KhAAAAAAAAAK............',
      '............KhAAAAAAAAAK............',
      '............KhAAAAAAAAAK............',
      '...........KhAAAAAAAAAAAK...........',
      '...........KhAAAAAAAAAAAK...........',
      '.........KKAAAAAAAAAAAAAAKK.........',
      '.........KhAAAAAaaaaAAAAAhK.........',
      '.......KKMAAAAAAaaaaAAAAAAMKK.......',
      '.......KMMMMMMMMMMMMMMMMMMMMK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.....KMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '....KMMMmmMMMMMMMMMMMMMMMMmmMMMK....',
      '....KMMMmmMMMMMMMMMMMMMMMMmmMMMK....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '....KKMMKKMMMMMMMMMMMMMMMMKKMMKK....',
      '.....KKKKKKKKKKKKKKKKKKKKKKKKKK.....',
      '.....KKMMMMKK..........KKMMMMKK.....',
      '......KMMMMK............KMMMMK......',
      '......KKMMKK............KKMMKK......',
      '.......KKKK..............KKKK.......'
    ], 48, 36)],
    5: [
    padHD([
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '.......KKKKKKKKKKKKKKKKKKKKKK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.....KMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMMMKK...',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMMMK...',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMAAAAaaAAAAAAAAAAAAaaAAAAMMMK..',
      '..KMMMAAAAaaAAAAAAAAAAAAaaAAAAMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK..',
      '..KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK..',
      '..KMMMWWWWKKAAAAAAAAAAAAKKWWWWMMMK..',
      '..KMMMWWWWKKAAAAAAAAAAAAKKWWWWMMMK..',
      '..KMMMWWAAKKAAaaAAAAaaAAKKAAWWMMMK..',
      '..KMMMWWAAKKAAaaAAAAaaAAKKAAWWMMMK..',
      '..KMMMMMMMKKAAAAAAAAAAAAKKMMMMMMMK..',
      '..KMMMMMMMKKAAAAAAAAAAAAKKMMMMMMMK..',
      '..KMMMAAAAAAAAKKKKKKKKAAAAAAAAMMMK..',
      '..KMMMAAAAAAAAKKKKKKKKAAAAAAAAMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMMMMMAAAAaaAAAAaaAAAAMMMMMMMK..',
      '..KMMMMMMMAAAAaaAAAAaaAAAAMMMMMMMK..',
      '..KmmmMMMMMMMMMMMMMMMMMMMMMMMMmmmK..',
      '...KmmMMMMMMMMMMMMMMMMMMMMMMMMmmK...',
      '...KmmKKMMMMMMMMMMMMMMMMMMMMKKmmK...',
      '....KKKKKKKKKKKKKKKKKKKKKKKKKKKK....',
      '....KMMMMKK..............KKMMMMK....',
      '....KMMMMK................KMMMMK....',
      '....KKMMKK................KKMMKK....',
      '.....KKKK..................KKKK.....'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '.......KKKKKKKKKKKKKKKKKKKKKK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.....KMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMMMKK...',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMMMK...',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMAAAAaaAAAAAAAAAAAAaaAAAAMMMK..',
      '..KMMMAAAAaaAAAAAAAAAAAAaaAAAAMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK..',
      '..KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK..',
      '..KMMMAAWWKKAAAAAAAAAAAAKKWWAAMMMK..',
      '..KMMMAAWWKKAAAAAAAAAAAAKKWWAAMMMK..',
      '..KMMMWWWWKKAAAAaaaaAAAAKKWWWWMMMK..',
      '..KMMMWWWWKKAAAAaaaaAAAAKKWWWWMMMK..',
      '..KMMMMMMMKKAAAAAAAAAAAAKKMMMMMMMK..',
      '..KMMMMMMMKKAAAAAAAAAAAAKKMMMMMMMK..',
      '..KMMMAAAAAAAAKKKKKKKKAAAAAAAAMMMK..',
      '..KMMMAAAAAAAAKKKKKKKKAAAAAAAAMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMMMMMAAAAaaAAAAaaAAAAMMMMMMMK..',
      '..KMMMMMMMAAAAaaAAAAaaAAAAMMMMMMMK..',
      '..KmmmMMMMMMMMMMMMMMMMMMMMMMMMmmmK..',
      '...KmmMMMMMMMMMMMMMMMMMMMMMMMMmmK...',
      '...KmmKKMMMMMMMMMMMMMMMMMMMMKKmmK...',
      '....KKKKKKKKKKKKKKKKKKKKKKKKKKKK....',
      '....KMMMMKK..............KKMMMMK....',
      '....KMMMMK................KMMMMK....',
      '....KKMMKK................KKMMKK....',
      '.....KKKK..................KKKK.....'
    ], 48, 36)],
    6: [
    padHD([
      '............KKKKKKKKKKKK............',
      '...........KMMMMMMMMMMMMK...........',
      '...........KMMMMMMMMMMMMK...........',
      '.........KKMMMMMMMMMMMMMMKK.........',
      '.........KMMMMmmMMMMmmMMMMK.........',
      '........KMMMMMmmMMMMmmMMMMMK........',
      '........KMMMRRWWKKKKWWRRMMMK........',
      '........KMMMRRWWKKKKWWRRMMMK........',
      '........KMMMKKKKKKKKKKKKMMMK........',
      '........KMMMKKKKKKKKKKKKMMMK........',
      '........KMMMMMmmKKKKmmMMMMMK........',
      '.........KMMMMmmKKKKmmMMMMK.........',
      '..........KMMMMMMMMMMMMMMK..........',
      '..........KMMMMMMMMMMMMMMK..........',
      '.........KKKKKMMmmmmMMKKKKK.........',
      '.......KKMMMKKMMmmmmMMKKMMMKK.......',
      '.......KMMMMKKMMMMMMMMKKMMMMK.......',
      '.....KKMMMMMKKMMMMMMMMKKMMMMMKK.....',
      '.....KMMmmMMKKmmMMMMmmKKMMmmMMK.....',
      '....KMMMmmMMKKmmMMMMmmKKMMmmMMMK....',
      '....KMMMMMMMKKMMMMMMMMKKMMMMMMMK....',
      '....KMMMMMMMKKMMMMMMMMKKMMMMMMMK....',
      '....KmmmMMKKKKMMmmmmMMKKKKMMmmmK....',
      '....KmmmMMKKKKMMmmmmMMKKKKMMmmmK....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '.....KMMMMMMKKMMMMMMMMKKMMMMMMK.....',
      '.....KKMMMMK..KMMMMMMK..KMMMMKK.....',
      '.......KKKK...KMMMMMMK...KKKK.......',
      '..............KMMMmmMMK.............',
      '..............KMMMmmMMMK............',
      '..............KMMMMMMMMK............',
      '.............KKMMMMMMMMK............',
      '............KKKKMMMMMMKK............',
      '............KKKKKKKKKKK.............'
    ], 48, 36),
padHD([
      '............KKKKKKKKKKKK............',
      '...........KMMMMMMMMMMMMK...........',
      '...........KMMMMMMMMMMMMK...........',
      '.........KKMMMMMMMMMMMMMMKK.........',
      '.........KMMMMmmMMMMmmMMMMK.........',
      '........KMMMMMmmMMMMmmMMMMMK........',
      '........KMMMWWRRKKKKRRWWMMMK........',
      '........KMMMWWRRKKKKRRWWMMMK........',
      '........KMMMKKKKKKKKKKKKMMMK........',
      '........KMMMKKKKKKKKKKKKMMMK........',
      '........KMMMMMmmKKKKmmMMMMMK........',
      '.........KMMMMmmKKKKmmMMMMK.........',
      '..........KMMMMMMMMMMMMMMK..........',
      '..........KMMMMMMMMMMMMMMK..........',
      '.........KKKKKMMmmmmMMKKKKK.........',
      '.......KKMMMKKMMmmmmMMKKMMMKK.......',
      '.......KMMMMKKMMMMMMMMKKMMMMK.......',
      '.....KKMMMMMKKMMMMMMMMKKMMMMMKK.....',
      '.....KMMmmMMKKMMmmmmMMKKMMmmMMK.....',
      '....KMMMmmMMKKMMmmmmMMKKMMmmMMMK....',
      '....KMMMMMMMKKMMMMMMMMKKMMMMMMMK....',
      '....KMMMMMMMKKMMMMMMMMKKMMMMMMMK....',
      '....KmmmMMKKKKmmMMMMmmKKKKMMmmmK....',
      '....KmmmMMKKKKmmMMMMmmKKKKMMmmmK....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '.....KMMMMMMKKMMMMMMMMKKMMMMMMK.....',
      '.....KKMMMMK..KMMMMMMK..KMMMMKK.....',
      '.......KKKK...KMMMMMMK...KKKK.......',
      '..............KMMMmmMMK.............',
      '..............KMMMmmMMMK............',
      '..............KMMMMMMMMK............',
      '.............KKMMMMMMMMK............',
      '............KKKKMMMMMMKK............',
      '............KKKKKKKKKKK.............'
    ], 48, 36)],
    7: [
    padHD([
      '..........KKKKKKKKKKKKKKKK..........',
      '.........KhhhhhhhhhhhhhhhhK.........',
      '.........KhAAAAAAAAAAAAAAAK.........',
      '.......KKAAAAAAAAAAAAAAAAAAKK.......',
      '.......KhAAAMMMMMMMMMMMMAAAhK.......',
      '......KhAAAAMMMMMMMMMMMMAAAAAK......',
      '......KhAAMMKKWWKKKKWWKKMMAAAK......',
      '......KhAAMMKKWWKKKKWWKKMMAAAK......',
      '......KhAAMMKKKKKKKKKKKKMMAAAK......',
      '......KhAAMMKKKKKKKKKKKKMMAAAK......',
      '......KhAAAAMMMMmmmmMMMMAAAAAK......',
      '......KhAAAAMMMMmmmmMMMMAAAAAK......',
      '......KhAAAAAAMMMMMMMMAAAAAAAK......',
      '.....KhAAAAAAAMMMMMMMMAAAAAAAAK.....',
      '.....KhAKKAAAAAAAAAAAAAAAAKKAAK.....',
      '....KhAAKKAAAAAAAAAAAAAAAAKKAAAK....',
      '....KhAAKKAAaaAAAAAAAAaaAAKKAAAK....',
      '....KhAAKKAAaaAAAAAAAAaaAAKKAAAK....',
      '....KhAAKKAAAAAAAAAAAAAAAAKKAAAK....',
      '....KhAAKKAAAAAAAAAAAAAAAAKKAAAK....',
      '....KhAAKKAAAAaaAAAAaaAAAAKKAAAK....',
      '....KhAAKKAAAAaaAAAAaaAAAAKKAAAK....',
      '....KhAAKKAAAAAAAAAAAAAAAAKKAAAK....',
      '....KhAAKKAAAAAAAAAAAAAAAAKKAAAK....',
      '....KhAAKKAAAAaaAAAAaaAAAAKKAAAK....',
      '.....KhAKKAAAAaaAAAAaaAAAAKKAAK.....',
      '.....KhAAAAAaaAAAAAAAAaaAAAAAAK.....',
      '......KhAAAAaaAAAAAAAAaaAAAAAK......',
      '......KhAAAAAAAAAAAAAAAAAAAAAK......',
      '.......KhAAAAAAAAAAAAAAAAAAAK.......',
      '.......KhAAAAAAAAAAAAAAAAAAAK.......',
      '........KhAAAAAAAAAAAAAAAAAK........',
      '........KMMMMMMMMMMMMMMMMMMK........',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '......KKKKMMMMMMMMMMMMMMMMKKKK......',
      '......KKKKKKKKKKKKKKKKKKKKKKKK......'
    ], 48, 36),
padHD([
      '..........KKKKKKKKKKKKKKKK..........',
      '.........KhhhhhhhhhhhhhhhhK.........',
      '.........KhAAAAAAAAAAAAAAAK.........',
      '.......KKAAAAAAAAAAAAAAAAAAKK.......',
      '.......KhAAAMMMMMMMMMMMMAAAhK.......',
      '......KhAAAAMMMMMMMMMMMMAAAAAK......',
      '......KhAAMMKKKKWWWWKKKKMMAAAK......',
      '......KhAAMMKKKKWWWWKKKKMMAAAK......',
      '......KhAAMMKKKKKKKKKKKKMMAAAK......',
      '......KhAAMMKKKKKKKKKKKKMMAAAK......',
      '......KhAAAAMMMMmmmmMMMMAAAAAK......',
      '......KhAAAAMMMMmmmmMMMMAAAAAK......',
      '......KhAAAAAAMMMMMMMMAAAAAAAK......',
      '.....KhAAAAAAAMMMMMMMMAAAAAAAAK.....',
      '.....KhAKKAAAAAAAAAAAAAAAAKKAAK.....',
      '....KhAAKKAAAAAAAAAAAAAAAAKKAAAK....',
      '....KhAAKKAAAAaaAAAAaaAAAAKKAAAK....',
      '....KhAAKKAAAAaaAAAAaaAAAAKKAAAK....',
      '....KhAAKKAAAAAAAAAAAAAAAAKKAAAK....',
      '....KhAAKKAAAAAAAAAAAAAAAAKKAAAK....',
      '....KhAAKKAAaaAAAAAAAAaaAAKKAAAK....',
      '....KhAAKKAAaaAAAAAAAAaaAAKKAAAK....',
      '....KhAAKKAAAAAAAAAAAAAAAAKKAAAK....',
      '....KhAAKKAAAAAAAAAAAAAAAAKKAAAK....',
      '....KhAAKKAAAAaaAAAAaaAAAAKKAAAK....',
      '.....KhAKKAAAAaaAAAAaaAAAAKKAAK.....',
      '.....KhAAAAAaaAAAAAAAAaaAAAAAAK.....',
      '......KhAAAAaaAAAAAAAAaaAAAAAK......',
      '......KhAAAAAAAAAAAAAAAAAAAAAK......',
      '.......KhAAAAAAAAAAAAAAAAAAAK.......',
      '.......KhAAAAAAAAAAAAAAAAAAAK.......',
      '........KhAAAAAAAAAAAAAAAAAK........',
      '........KMMMMMMMMMMMMMMMMMMK........',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '......KKKKMMMMMMMMMMMMMMMMKKKK......',
      '......KKKKKKKKKKKKKKKKKKKKKKKK......'
    ], 48, 36)]
  };

  const WORLD7 = {
    id: 7,
    /* bossPad 14: starý engine měl bosse na pevných 186 px. */
    arena: { h: 200, groundPad: 14, bossPad: 14, heroX: 0.12, bossX: 0.58 },
    hero: {
      cols: 20, rows: 29, legacyRows: 24,   // legacyRows = kotva drawHeroOn (Věž legend)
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
            jet: { hot: '#e8c060', cold: '#a07820', at: [[5, 13]] } },
    /* 5, NE 7 — všech 7 bossů má 24 řádků, starý engine je kreslil
       měřítkem 5 a BSCALE = 7 je mrtvá konstanta. NEOPRAVOVAT. */
    bosses: { scale: 5, pals: BOSS_PALS, common: COMMON, grids: BOSS_SPRITES, hd: BOSS_HD },
    areas: AREAS,
    backdrop: backdrop
  };

  window.RPGSpriteWorld7 = WORLD7;
  if (window.RPGSpriteCore) window.RPGSprites7 = window.RPGSpriteCore.create(WORLD7);
})();
