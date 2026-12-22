/* ════════════════════════════════════════════════════════════════════
   rpg-sprites-8.js — svět 8. ročníku pro rpg-sprite-core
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
  // Hrdina ve fialovém akademickém rouchu
  /* ══ paleta ══
     Ramp 1–4 a akcent A/a jsou tokeny --g8-ramp1..4 / --g8-accent z fáze 00,
     takže portrét na kartě hubu a sprite v aréně jsou tatáž postava.
     Znak 'e' = světlý tón (sklo přilby / papyrus / papír).
     Znak 'O' v mřížce = rim light — v paletě NENÍ, barvu dodává jádro. */
  const PAL_HERO = {
    K: '#05070c',
    1: '#1c1440', 2: '#302566', 3: '#4b3c94', 4: '#8576cb',
    A: '#b39ddb', a: '#4b3b78', e: '#f0e8ff',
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
     Sloupce 0–15 tělo, 16–19 rekvizita (svitek).
     Řádek 13, sloupce 14–15 je PŘEDLOKTÍ, které rekvizitu drží —
     bez něj se vznáší vedle těla. Drží se v jednom bodě, ne po celé délce. */
  const IDLE0 = [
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

  /* Dech vypouští ZDVOJENÝ řádek 20 a zbytek posune o pixel níž.
     Nohy zůstávají na místě ⇒ oba snímky mají 28 pokreslených řádků,
     chodidla neposkakují a kontaktní stín se neodlepí. */
  const IDLE1 = ['.'.repeat(W)].concat(IDLE0.slice(0, 20)).concat(IDLE0.slice(21));

  const WINDUP = stripProp(IDLE0.slice());
  paste(WINDUP, 0, 12, 'KWWWWWK'); paste(WINDUP, 1, 13, 'KwWWWK'); paste(WINDUP, 2, 15, 'KYYK');

  const SLASH = stripProp(IDLE0.slice());
  paste(SLASH, 10, 13, 'KWWWWWK'); paste(SLASH, 11, 13, 'KwWWWwK');

  const CAST = IDLE0.slice();
  paste(CAST, 1, 0, 'AA'); paste(CAST, 2, 0, 'AAA'); paste(CAST, 3, 0, 'aAa'); paste(CAST, 4, 0, '.A.');

  const SHOOT = stripProp(IDLE0.slice());
  paste(SHOOT, 11, 13, 'KGGWWA'); paste(SHOOT, 12, 13, 'KKK');

  const HIT = IDLE0.map(r => r.replace(/A/g, 'a').replace(/O/g, 'K'));

  const PAL_COM = { K:'#0a0c12', h:'#b39e83', B:'#8a6a40', b:'#5a4428', W:'#e8ecf5', Y:'#f4d03f', y:'#c8a020', k:'#3a2c18', G:'#c8b090' };
  const COMPANION = [[
    '..KKKKKKKKK...',
    '.KBBBBBBBBbK..',
    '.KBWWWWWWBbK..',
    '.KBWYYYYWBbK..',
    '.KBWYyyYWBbK..',
    '.KBWYYYYWBbK..',
    '.KBWWWWWWBbK..',
    '.KBBBBBBBBbK..',
    '.KBWWWWWWBbK..',
    '.KBWYYYYWBbK..',
    '.KBBBBBBBBbK..',
    '..KbbbbbbbK...',
    '..KK.....KK...',
    '...K.....K....'
  ],[
    '..KKKKKKKKK...',
    '.KBBBBBBBBbK..',
    '.KBWWWWWWBbK..',
    '.KBWWYYWWBbK..',
    '.KBWWyyWWBbK..',
    '.KBWWYYWWBbK..',
    '.KBWWWWWWBbK..',
    '.KBBBBBBBBbK..',
    '.KBWWWWWWBbK..',
    '.KBWYYYYWBbK..',
    '.KBBBBBBBBbK..',
    '..KBBBBBBBbK..',
    '...K.....K....',
    '..KK.....KK...'
  ]];

  /* ── bossové: 7 oblastí, akademická/fantasy témata ── */
  const BOSS_PALS = {
    1:{A:'#7a98ff',h:'#7f8fc6',a:'#3355cc',M:'#3a52a8',m:'#263878'},   // strážce čísel — modrá
    2:{A:'#cc44ee',h:'#9575ac',a:'#7a2aa0',M:'#5c2a80',m:'#3e1c58'},   // čaroděj procent — fialová
    3:{A:'#88cc44',h:'#89a96e',a:'#3a6618',M:'#4a7a20',m:'#325512'},   // krokodýl algebry — bažinná zelená
    4:{A:'#44eecc',h:'#759e95',a:'#118866',M:'#2a6a5c',m:'#1a4840'},   // alchymista výrazů — teal
    5:{A:'#44aaee',h:'#89a9c1',a:'#1166aa',M:'#4a7aa0',m:'#335570'},   // chobotnice kruhu — jezerní modrá
    6:{A:'#ffaa22',h:'#ffc86f',a:'#aa5510',M:'#6e3e0e',m:'#321808'},   // mistr rozkladu — jantar
    7:{A:'#bb99ff',h:'#d3bdff',a:'#6a44cc',M:'#503498',m:'#382468'}    // arcimág — arcanová fialová
  };
  const COMMON = { K:'#0a0c12', W:'#e8ecf5', R:'#ff3355' };

  const BOSS_SPRITES = {
    1: [[ // runový kamenný golem (18×24 hi-res)
      '..................',
      '..................',
      '.....KKKKKKKK.....',
      '....KMMMMMMMMK....',
      '...KMMKWKKWKMMK...',
      '...KMMKKKKKKMMK...',
      '...KMMMKAAKMMMK...',
      '....KMMMMMMMMK....',
      '..KKKKMMMMMMKKKK..',
      '.KMMKMMAaAAMMKMMK.',
      '.KMmKMAMMMMAMKmMK.',
      '.KMMKMAMaAMAMKMMK.',
      '.KmMKMMAAAAMMKMmK.',
      '.KKKKMMMMMMMMKKKK.',
      '....KMMMMMMMMK....',
      '....KMmMMMMmMK....',
      '....KMMMMMMMMK....',
      '....KMMK..KMMK....',
      '....KMmK..KmMK....',
      '...KMMMK..KMMMK...',
      '...KKKKK..KKKKK...',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '..................',
      '.....KKKKKKKK.....',
      '....KMMMMMMMMK....',
      '...KMMKKWKWKMMK...',
      '...KMMKKKKKKMMK...',
      '...KMMMKAAKMMMK...',
      '....KMMMMMMMMK....',
      '..KKKKMMMMMMKKKK..',
      '.KMMKMMAAaAMMKMMK.',
      '.KMmKMAMMMMAMKmMK.',
      '.KMMKMAMAaMAMKMMK.',
      '.KmMKMMAAAAMMKMmK.',
      '.KKKKMMMMMMMMKKKK.',
      '....KMMMMMMMMK....',
      '....KMmMMMMmMK....',
      '....KMMMMMMMMK....',
      '....KMMK..KMMK....',
      '....KMmK..KmMK....',
      '...KMMMK..KMMMK...',
      '...KKKKK..KKKKK...',
      '..................',
      '..................',
      '..................'
    ]],
    2: [[ // čaroděj geometrie — horský mág (18×24 hi-res)
      '........KAK.......',
      '.......KAAAK......',
      '......KAAaAAK.....',
      '.....KAAAAAAAK....',
      '....KAAaAAAaAAK...',
      '...KKKKKKKKKKKK...',
      '....KMWKMMKWMK....',
      '....KMKKMMKKMK....',
      '....KMMMmmMMMK....',
      '...KMMMMMMMMMMK...',
      '..KMAKMMAAMMKAMK..',
      '.KMAAKMAMMAMKAAMK.',
      '.KMAAKMMAAMMKAAMK.',
      '..KKKKMMMMMMKKKK..',
      '....KMMMMMMMMK....',
      '....KmMMMMMmMK....',
      '....KMMMMMMMMK....',
      '.....KMMKKMMK.....',
      '.....KmMKKMmK.....',
      '....KKKKKKKKKK....',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '........KAK.......',
      '.......KAAAK......',
      '......KAAaAAK.....',
      '.....KAAAAAAAK....',
      '....KAAaAAAaAAK...',
      '...KKKKKKKKKKKK...',
      '....KMKWMMKWMK....',
      '....KMKKMMKKMK....',
      '....KMMMmmMMMK....',
      '...KMMMMMMMMMMK...',
      '..KMAKMAMMAMKAMK..',
      '.KMAAKMMAAMMKAAMK.',
      '.KMAAKMAMMAMKAAMK.',
      '..KKKKMMMMMMKKKK..',
      '....KMMMMMMMMK....',
      '....KmMMMMMmMK....',
      '....KMMMMMMMMK....',
      '.....KMMKKMMK.....',
      '.....KmMKKMmK.....',
      '....KKKKKKKKKK....',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    3: [[ // krokodýl algebry — bažinný ještěr (18×24 hi-res)
      '..................',
      '..................',
      '..................',
      '..KKK.............',
      '.KMWKKKKKK........',
      'KMKWMMMMMMKKKKKK..',
      'KMKKMMMMMMMMMMMMK.',
      'KMMMMMMMMMMMMMMMMK',
      '.KWKWKWKWKMMMMMMK.',
      '..KKKKKKKMMMMMMK..',
      '.KWKWKWKMMMMMMMK..',
      'KMMMMMMMMMMMMMMK..',
      'KMmMMMMMMMMMMMMMK.',
      '.KKMMMMMMMMMMMMMK.',
      '..KMMKKMMMMKKMMK..',
      '..KMmK.KMMK.KmMK..',
      '..KKKK.KKKK.KKKK..',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '..................',
      '..................',
      '..KKK.............',
      '.KMWKKKKKK........',
      'KMKWMMMMMMKKKKKK..',
      'KMKKMMMMMMMMMMMMK.',
      'KMMMMMMMMMMMMMMMMK',
      '.KKWKWKWKWKMMMMMK.',
      '..KKKKKKKMMMMMMK..',
      '.KKWKWKWKMMMMMMK..',
      'KMMMMMMMMMMMMMMK..',
      'KMmMMMMMMMMMMMMMK.',
      '.KKMMMMMMMMMMMMMK.',
      '..KMMKKMMMMKKMMK..',
      '..KMmK.KMMK.KmMK..',
      '..KKKK.KKKK.KKKK..',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    4: [[ // alchymista výrazů — věžní mág s baňkou (18×24 hi-res)
      '..................',
      '.......KKKK.......',
      '......KMMMMK......',
      '.....KMMMMMMK.....',
      '.....KMWKWKMK.....',
      '.....KMKKKKMK.....',
      '.....KMMmmMMK.....',
      '....KKKKKKKKKK....',
      '...KMMMAAAAMMMK...',
      '..KMKMMAaAAMMKMK..',
      '..KMKMMAAAAMMKMK..',
      '.KAAKMMMAAMMMKMK..',
      '.KAaAKMMMMMMKKK...',
      '.KAAAKMMMMMMK.....',
      '..KKK.KMMMMK......',
      '......KMMMMMK.....',
      '.....KKKKKKKK.....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '.......KKKK.......',
      '......KMMMMK......',
      '.....KMMMMMMK.....',
      '.....KMKWKWMK.....',
      '.....KMKKKKMK.....',
      '.....KMMmmMMK.....',
      '....KKKKKKKKKK....',
      '...KMMMAAAAMMMK...',
      '..KMKMMAAaAMMKMK..',
      '..KMKMMAAAAMMKMK..',
      '.KAaKMMMAAMMMKMK..',
      '.KAAAKMMMMMMKKK...',
      '.KAaAKMMMMMMK.....',
      '..KKK.KMMMMK......',
      '......KMMMMMK.....',
      '.....KKKKKKKK.....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    5: [[ // chobotnice kruhu — jezerní hlavonožec (18×24 hi-res)
      '..................',
      '......KKKKKK......',
      '....KKMMMMMMKK....',
      '...KMMMMMMMMMMK...',
      '..KMMWWKMMKWWMMK..',
      '..KMMWAKMMKWAMMK..',
      '..KMMKKMMMMKKMMK..',
      '..KMMMMMmmMMMMMK..',
      '...KMMMMMMMMMMK...',
      '..KMKMKMKKMKMKMK..',
      '.KMKMKMKMMKMKMKMK.',
      '.KMKMKMKMMKMKMKMK.',
      '.KmKMKmKMMKmKMKmK.',
      '.KMK.KMKmmKMK.KMK.',
      '..K..KmK..KmK..K..',
      '......K....K......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '......KKKKKK......',
      '....KKMMMMMMKK....',
      '...KMMMMMMMMMMK...',
      '..KMMWWKMMKWWMMK..',
      '..KMMAWKMMKAWMMK..',
      '..KMMKKMMMMKKMMK..',
      '..KMMMMMmmMMMMMK..',
      '...KMMMMMMMMMMK...',
      '..KMKMKMKKMKMKMK..',
      '.KMKMKMKMMKMKMKMK.',
      '.KmKMKMKMMKMKMKmK.',
      '.KmKMKmKMMKmKMKmK.',
      '.KMK.KMKmmKMK.KMK.',
      '..K..KmK..KmK..K..',
      '......K....K......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    6: [[ // rýsovač záhad — mechanické kružítko (18×24 hi-res)
      '..................',
      '........KK........',
      '.......KAAK.......',
      '......KAAAAK......',
      '......KAWWAK......',
      '......KAWWAK......',
      '......KAAAAK......',
      '.....KAAKKAAK.....',
      '.....KAK..KAK.....',
      '....KAAK..KAAK....',
      '....KAK....KAK....',
      '...KAAK....KAAK...',
      '...KAK......KAK...',
      '..KMAK......KAMK..',
      '..KMMK......KMMK..',
      '.KMmMK......KMmMK.',
      '.KKKKK......KKKKK.',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '........KK........',
      '.......KAAK.......',
      '......KAAAAK......',
      '......KAWWAK......',
      '......KWAAWK......',
      '......KAAAAK......',
      '.....KAAKKAAK.....',
      '.....KAK..KAK.....',
      '...KAK......KAK...',
      '...KAAK....KAAK...',
      '..KAK........KAK..',
      '...KAK......KAK...',
      '..KMAK......KAMK..',
      '..KMMK......KMMK..',
      '.KMmMK......KMmMK.',
      '.KKKKK......KKKKK.',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    7: [[ // arcimág — levitující mistr s hůlkou (18×24 hi-res)
      '..................',
      '.....KKKKKKK......',
      '....KAAAAAAAK.....',
      '...KAAaAAAaAAK....',
      '...KKKKKKKKKKK....',
      '....KMWKKWKMK..KK.',
      '....KMKKKKKMK.KAK.',
      '....KMMMmmMMK.KAK.',
      '...KKKMMMMKKK.KAK.',
      '..KMMAKMMKAMMKKAK.',
      '.KMMMAKMMKAMMMKAK.',
      '.KmMMAKMMKAMMmKAK.',
      '..KKKAKMMKAKKKKAK.',
      '.....KMMMMK...KAK.',
      '....KAAAAAAK..KAK.',
      '...KAAaAAaAAK.KaK.',
      '....KKKKKKKK...K..',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '.....KKKKKKK......',
      '....KAAAAAAAK.....',
      '...KAAAaAaAAAK....',
      '...KKKKKKKKKKK....',
      '....KMKWKWKMK..KK.',
      '....KMKKKKKMK.KWK.',
      '....KMMMmmMMK.KAK.',
      '...KKKMMMMKKK.KAK.',
      '..KMMAKMMKAMMKKAK.',
      '.KMMMAKMMKAMMMKAK.',
      '.KmMMAKMMKAMMmKAK.',
      '..KKKAKMMKAKKKKAK.',
      '.....KMMMMK...KAK.',
      '....KAAAAAAK..KAK.',
      '...KAAAaAaAAK.KaK.',
      '....KKKKKKKK...K..',
      '..................',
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

  const G8_TH = {
    1: { rune: '#7a9ad0', glow: '#33406e' }, // modrá
    2: { rune: '#e0964a', glow: '#5a3a1a' }, // procenta oranžová
    3: { rune: '#5ac88a', glow: '#1c4a32' }, // algebra zelená
    4: { rune: '#c86ad0', glow: '#451f56' }, // alchymie fialová
    5: { rune: '#4ac8d0', glow: '#1a4654' }, // chobotnice tyrkys
    6: { rune: '#d0c04a', glow: '#544619' }, // rýsování zlatá
    7: { rune: '#d04a6a', glow: '#551a2f' }  // arcimág rudá
  };
  const G8_GLYPHS = ['+', '−', '×', '÷', 'π', '√', '%', '∞', '=', 'x²', 'Σ', '½'];
  function paintSky(g, env, animOK) {
    const W = env.w, H = env.h, now = env.now;
    const th = G8_TH[env.area] || G8_TH[1];
    const rnd = env.rnd;
    const fy = H - 30;
    // klenuté okno (měsíční svit) za bossem
    const wx = Math.round(W * 0.72), wtop = 26, ww = 54;
    g.globalAlpha = 0.16; g.fillStyle = th.glow;
    g.fillRect(wx - ww / 2, wtop, ww, fy - wtop);
    pxDisc(g, wx, wtop, ww / 2, 3, th.glow);
    g.globalAlpha = 0.5; g.strokeStyle = '#23273a'; g.lineWidth = 3;
    g.strokeRect(wx - ww / 2, wtop, ww, fy - wtop);
    g.beginPath(); g.moveTo(wx, wtop); g.lineTo(wx, fy);
    g.moveTo(wx - ww / 2, (wtop + fy) / 2); g.lineTo(wx + ww / 2, (wtop + fy) / 2); g.stroke();
    g.globalAlpha = 1;
    // rámující kamenné sloupy
    function col(px) {
      g.globalAlpha = 0.6; g.fillStyle = '#262a3a';
      g.fillRect(px, 20, 18, fy - 20);
      g.fillStyle = '#343a52'; g.fillRect(px - 3, 16, 24, 7); g.fillRect(px - 3, fy - 7, 24, 7);
      g.fillStyle = '#1b1f30'; for (let yy = 28; yy < fy - 10; yy += 10) g.fillRect(px + 5, yy, 2, 6);
      g.globalAlpha = 1;
    }
    col(3); col(W - 21);
    // arkánový kruh na podlaze
    g.globalAlpha = 0.38; g.strokeStyle = th.rune; g.lineWidth = 2;
    g.beginPath(); g.ellipse(Math.round(W * 0.5), fy - 3, 118, 13, 0, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.ellipse(Math.round(W * 0.5), fy - 3, 94, 10, 0, 0, Math.PI * 2); g.stroke();
    g.globalAlpha = 1;
    // plovoucí matematické symboly
    g.font = '12px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 9; i++) {
      const gx = 22 + rnd() * (W - 44);
      const drift = animOK ? Math.sin(now / 900 + i * 1.7) * 6 : 0;
      const gyy = 24 + rnd() * (fy - 64) + drift;
      g.globalAlpha = 0.20 + 0.14 * rnd();
      g.fillStyle = th.rune;
      g.fillText(G8_GLYPHS[Math.floor(rnd() * G8_GLYPHS.length)], gx, gyy);
    }
    g.globalAlpha = 1; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  }

  /* ════════ HD pozadí (HD režim; 21. 12. 2026, po vzoru 5. ročníku) ════════
     Stejná síň akademie jako původní malíř (okno, sloupy, arkánový kruh, symboly; barvy z G8_TH), ale klenuté okno se
     svitem a příčlemi, oblé sloupy, tenký kruh s runami; statická vrstva jednou do keše, pohyblivá (dech kruhu a plovoucí
     symboly) každý snímek. Plátno zůstává průhledné jako dřív a okno svítí stejně slabě, za bossem nic nezesvětlí. */
  const HP = (window.RPGSpriteCore || {}).hdPaint;   // jen při kreslení; soubor ročníku se musí načíst i bez jádra
  function paintStaticHD(g, env) {
    const W = env.w, H = env.h, th = G8_TH[env.area] || G8_TH[1], fy = H - 30, TAU = Math.PI * 2;
    const wx = Math.round(W * 0.72), wtop = 26, ww = 54, r = ww / 2;
    const okno = () => { g.beginPath(); g.moveTo(wx - r, fy); g.lineTo(wx - r, wtop); g.arc(wx, wtop, r, Math.PI, 0); g.lineTo(wx + r, fy); g.closePath(); };
    const sg = g.createLinearGradient(0, wtop - r, 0, fy);                // svit okna: nahoře jasnější, dolů slábne
    sg.addColorStop(0, HP.rgba(th.glow, 0.24)); sg.addColorStop(1, HP.rgba(th.glow, 0.1));
    okno(); g.fillStyle = sg; g.fill();
    g.save(); okno(); g.clip();                                            // šikmé paprsky měsíce
    g.globalAlpha = 0.06; g.fillStyle = th.rune;
    for (const k of [-0.6, 0, 0.6]) { g.beginPath(); g.moveTo(wx + k * r - 6, wtop - r); g.lineTo(wx + k * r + 6, wtop - r); g.lineTo(wx + k * r - 14, fy); g.lineTo(wx + k * r - 26, fy); g.closePath(); g.fill(); }
    g.restore(); g.globalAlpha = 1;
    g.strokeStyle = HP.rgba('#23273a', 0.6); g.lineWidth = 2.4; okno(); g.stroke();   // rám a příčle
    g.lineWidth = 1.6; g.beginPath(); g.moveTo(wx, wtop - r); g.lineTo(wx, fy); g.moveTo(wx - r, (wtop + fy) / 2); g.lineTo(wx + r, (wtop + fy) / 2); g.stroke();
    g.lineWidth = 1; g.beginPath(); g.arc(wx, wtop, r * 0.55, Math.PI, 0); g.stroke();
    function col(px) {                                                     // sloup: oblý dřík, hlavice, patka, kanelury
      const dg = g.createLinearGradient(px, 0, px + 18, 0);
      dg.addColorStop(0, '#343a52'); dg.addColorStop(0.35, '#262a3a'); dg.addColorStop(1, '#141724');
      g.globalAlpha = 0.65; g.fillStyle = dg; g.fillRect(px, 20, 18, fy - 20);
      g.fillStyle = '#343a52'; g.fillRect(px - 3, 16, 24, 7); g.fillRect(px - 3, fy - 7, 24, 7);
      g.fillStyle = '#454c6a'; g.fillRect(px - 3, 16, 24, 1); g.fillRect(px - 3, fy - 7, 24, 1);
      g.fillStyle = '#1b1f30'; for (const kx of [5, 9, 13]) g.fillRect(px + kx, 26, 1, fy - 36);
      g.globalAlpha = 1;
    }
    col(3); col(W - 21);
    const cx = Math.round(W * 0.5), cy = fy - 3;                           // arkánový kruh: dvě tenké elipsy a runy mezi nimi
    g.strokeStyle = HP.rgba(th.rune, 0.32); g.lineWidth = 1.2;
    g.beginPath(); g.ellipse(cx, cy, 118, 13, 0, 0, TAU); g.stroke();
    g.beginPath(); g.ellipse(cx, cy, 94, 10, 0, 0, TAU); g.stroke();
    g.fillStyle = HP.rgba(th.rune, 0.3);
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.fillRect(cx + Math.cos(a) * 106 - 0.5, cy + Math.sin(a) * 11.5 - 0.5, 1, 1); }
  }
  function paintAnimHD(g, env) {
    const W = env.w, H = env.h, now = env.now, th = G8_TH[env.area] || G8_TH[1], fy = H - 30, rnd = env.rnd, TAU = Math.PI * 2;
    g.save();
    const cx = Math.round(W * 0.5), cy = fy - 3, p = 0.5 + 0.5 * Math.sin(now / 900);
    g.strokeStyle = HP.rgba(th.rune, 0.08 + 0.1 * p); g.lineWidth = 3;   // kruh dýchá
    g.beginPath(); g.ellipse(cx, cy, 106, 11.5, 0, 0, TAU); g.stroke();
    for (let i = 0; i < 3; i++) {                                          // tři světélka obíhají po kruhu
      const a = now / 2400 + i * TAU / 3;
      g.globalAlpha = 0.6; g.fillStyle = th.rune; g.beginPath(); g.arc(cx + Math.cos(a) * 106, cy + Math.sin(a) * 11.5, 1.1, 0, TAU); g.fill();
    }
    g.font = '12px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';   // plovoucí symboly (stejné losy jako původní)
    for (let i = 0; i < 9; i++) {
      const gx = 22 + rnd() * (W - 44), gyy = 24 + rnd() * (fy - 64) + Math.sin(now / 900 + i * 1.7) * 6;
      g.globalAlpha = 0.20 + 0.14 * rnd(); g.fillStyle = th.rune;
      g.fillText(G8_GLYPHS[Math.floor(rnd() * G8_GLYPHS.length)], gx, gyy);
    }
    g.restore();
  }

  const backdrop = {
    /* podlaha začíná na fy = H − 30. Krok A sem zkopíroval 0.46 z devítky —
       dnes to nikdo nečte, ale fáze 04 by podle toho vrstvila. */
    horizon: 0.85,
    seed: a => a * 149 + 5,   // PŮVODNÍ seed — jinak se rozložení posune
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
    1: { neon: '#7a98ff' },
    2: { neon: '#cc44ee' },
    3: { neon: '#88cc44' },
    4: { neon: '#44eecc' },
    5: { neon: '#44aaee' },
    6: { neon: '#ffaa22' },
    7: { neon: '#bb99ff' },
  };

  /* ══ HD kresby (HD režim; 20. 12. 2026, stejný postup jako 3.–7. ročník) ══
     Mřížky ve 2× jemnějším rozlišení (každá buňka původní kresby = 2 × 2 body): zaoblená silueta s obrysem 1 bod,
     světlo nahoře a stín dole, mág v kápi se znakem místo tváře a se svitkem, kniha jako parťák. Oči a ostatní detaily (bělmo, červená, obrys či zornice u nich, drobné samostatné
     kousky) jsou PŘESNĚ 2× původní kresby — strojové zjemnění je jinak kazí (KONTROLY #184). Jádro je v HD kreslí ostře
     v celých bodech displeje. Hrdina jen ve znacích, které skiny přebarví, nebo pevných; bossové a parťák mají navíc
     světlý tón `h` své hlavní barvy. Pózy se odvozují z IDLE0_HD stejně jako z IDLE0 (×2): řádky 38–41 = původní řádky 19 a 20, které jsou shodné; nádech vypouští 40–41 (jako původní řádek 20).
     Bossové i parťák mají dva různé snímky, proto i dva HD snímky. */
  const padHD = (rows, n, w) => rows.concat(Array(n - rows.length).fill('.'.repeat(w)));
  const W2 = 40;
  /* tabulka (sloupce 34–37) má od 22. 12. 2026 vpravo obrys a šedou obrazovku 2× podle původní kresby; dřív končila rovnou hranou bez obrysu */
  const IDLE0_HD = padHD([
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
    '......KA333333333333332222K......KKKKKK.',
    '.....O443333333333333333222KKKKKKKWWWWK.',
    '....OO443333333333333333222GKKKGKKWWWWK.',
    '....OO443333333333333333222K...KKKWWggK.',
    '...KOO443333333333333333222K....KKWWggK.',
    '...O443333333333333333333322KK..KKWWggK.',
    '..OO443333333333333333333322KK..KKWWggK.',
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
    '.......KKKKKKKK....KKKKKKKK.............'
  ], 58, W2);
  const paste2 = (gr, r, c, s) => { gr[r] = (gr[r].slice(0, c) + s + gr[r].slice(c + s.length)).slice(0, W2); };
  function stripProp2(gr) {                     // jako stripProp: sloupce 32+ a předloktí (řádky 26–27, sloupce 28–31)
    const out = gr.map(r => r.slice(0, 32) + '........');
    paste2(out, 26, 28, '....'); paste2(out, 27, 28, '....');
    return bezOstruvku(out);
  }
  /* Zbytky rekvizity po odebrání: ostrůvek pod 10 bodů, který se tělesa nedotýká ani rohem, pryč (jako ve 3.–7. ročníku). */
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
  paste2(SLASH_HD, 20, 27, 'KKKKKKKKKKKK'); paste2(SLASH_HD, 21, 26, 'KWWWWWWWWWWWWK');
  paste2(SLASH_HD, 22, 26, 'KwwWWWWWWWWwwK'); paste2(SLASH_HD, 23, 27, 'KKKKKKKKKKKK');
  const SHOOT_HD = stripProp2(IDLE0_HD.slice());
  paste2(SHOOT_HD, 22, 26, 'KGGGGGWWWWAA'); paste2(SHOOT_HD, 23, 26, 'KGGGGGwwwwAA'); paste2(SHOOT_HD, 24, 26, 'KKKKKK');
  /* Ruce (20. 12. 2026, Vojta: „doladit ruce a detaily“): rukáv, manžeta a dlaň u rekvizity, zdvižená paže v nápřahu,
     pěst na jílci v seku a výstřelu, zdvižená dlaň při kouzlu. Paže k pózám se kreslí do kresby BEZ ruky u rekvizity,
     ruka u rekvizity se do IDLE0_HD přidá až potom (nádech, kouzlo i zásah ji zdědí). k2 = paste2, kde '_' nechá bod. */
  const k2 = (gr, r, c, s) => { gr[r] = gr[r].split('').map((z, x) => (x >= c && x < c + s.length && s[x - c] !== '_') ? s[x - c] : z).join(''); };
  k2(WINDUP_HD, 27, 27, 'K'); k2(WINDUP_HD, 3, 26, '_KKKKK'); k2(WINDUP_HD, 4, 26, 'KeeeeAK');
  k2(WINDUP_HD, 5, 26, 'KeKKKAK'); k2(WINDUP_HD, 6, 26, 'KeeeeAK'); k2(WINDUP_HD, 7, 26, 'KAKKKAK');
  k2(WINDUP_HD, 8, 26, 'KAAAAAK'); k2(WINDUP_HD, 9, 26, 'KKYYyKK'); k2(WINDUP_HD, 10, 28, 'K332K');
  k2(WINDUP_HD, 11, 28, 'K332K'); k2(WINDUP_HD, 12, 28, 'K332K'); k2(WINDUP_HD, 13, 28, 'K332K');
  k2(WINDUP_HD, 14, 28, 'K332K'); k2(WINDUP_HD, 15, 28, 'K332K'); k2(WINDUP_HD, 16, 25, '__K3332K');
  k2(WINDUP_HD, 17, 24, '33333333K'); k2(WINDUP_HD, 18, 25, '2222222K'); k2(WINDUP_HD, 19, 25, 'KKKKKKK');
  k2(SLASH_HD, 27, 27, 'K'); k2(SLASH_HD, 18, 21, '_KKKKK_'); k2(SLASH_HD, 19, 21, 'KeeeeAK');
  k2(SLASH_HD, 20, 21, 'KeKKKAK'); k2(SLASH_HD, 21, 21, 'KeeeeAK'); k2(SLASH_HD, 22, 21, 'KAKKKAK');
  k2(SLASH_HD, 23, 21, 'KAAAAAK'); k2(SLASH_HD, 24, 21, '_KKKKK_'); k2(SLASH_HD, 18, 28, 'KK');
  k2(SLASH_HD, 19, 27, 'KYK'); k2(SLASH_HD, 20, 27, 'KYK'); k2(SLASH_HD, 21, 27, 'KYy');
  k2(SLASH_HD, 22, 27, 'KYy'); k2(SLASH_HD, 23, 27, 'KYK'); k2(SLASH_HD, 24, 27, 'KYK');
  k2(SLASH_HD, 25, 27, 'KyK'); k2(SLASH_HD, 26, 28, 'K');
  k2(SHOOT_HD, 27, 27, 'K'); k2(SHOOT_HD, 20, 26, '_KKKK_'); k2(SHOOT_HD, 21, 26, 'KeeeAK');
  k2(SHOOT_HD, 22, 26, 'KeKKAK'); k2(SHOOT_HD, 23, 26, 'KeeeAK'); k2(SHOOT_HD, 24, 26, 'KAKKAK');
  k2(SHOOT_HD, 25, 26, 'KAAAAK'); k2(SHOOT_HD, 26, 26, '_KKKK_');
  k2(IDLE0_HD, 25, 27, '_KKKKK_'); k2(IDLE0_HD, 26, 27, 'KeeeeAK'); k2(IDLE0_HD, 27, 27, 'KeKKKAK');
  k2(IDLE0_HD, 28, 27, 'KeeeeAK'); k2(IDLE0_HD, 29, 27, 'KAKKKAK'); k2(IDLE0_HD, 30, 27, 'KAAAAAK');
  k2(IDLE0_HD, 31, 27, '_KKKKK_');
  const IDLE1_HD = ['.'.repeat(W2), '.'.repeat(W2)].concat(IDLE0_HD.slice(0, 40)).concat(IDLE0_HD.slice(42));
  const CAST_HD = IDLE0_HD.slice();
  paste2(CAST_HD, 2, 2, 'A'); paste2(CAST_HD, 3, 1, 'AeA'); paste2(CAST_HD, 4, 0, 'AeeeA');
  paste2(CAST_HD, 5, 1, 'AeA'); paste2(CAST_HD, 6, 2, 'A');
  paste2(CAST_HD, 7, 4, 'a'); paste2(CAST_HD, 8, 3, 'aAa'); paste2(CAST_HD, 9, 4, 'a');
  k2(CAST_HD, 10, 1, '_K_K_K_'); k2(CAST_HD, 11, 1, 'KeKeKeK'); k2(CAST_HD, 12, 1, 'KeKeKeK');
  k2(CAST_HD, 13, 1, 'KeeeeAK'); k2(CAST_HD, 14, 1, 'KAAAAAK'); k2(CAST_HD, 15, 1, 'KKYYyKK');
  k2(CAST_HD, 16, 2, 'K332K'); k2(CAST_HD, 17, 3, 'K332K'); k2(CAST_HD, 18, 4, 'K32');
  const HIT_HD = IDLE0_HD.map(r => r.replace(/A/g, 'a').replace(/O/g, 'K'));
  const COMPANION_HD = [
padHD([
    '....KKKKKKKKKKKKKKKKKK......',
    '...KhhhhhhhhhhhhhhhhbbK.....',
    '...KhBBBBBBBBBBBBBBBbbK.....',
    '..KhBBBBBBBBBBBBBBBBbbbK....',
    '..KhBBWWWWWWWWWWWWBBbbbK....',
    '..KhBBWWWWWWWWWWWWBBbbbK....',
    '..KhBBWWYYYYYYYYWWBBbbbK....',
    '..KhBBWWYYYYYYYYWWBBbbbK....',
    '..KhBBWWYYyyyyYYWWBBbbbK....',
    '..KhBBWWYYyyyyYYWWBBbbbK....',
    '..KhBBWWYYYYYYYYWWBBbbbK....',
    '..KhBBWWYYYYYYYYWWBBbbbK....',
    '..KhBBWWWWWWWWWWWWBBbbbK....',
    '..KhBBWWWWWWWWWWWWBBbbbK....',
    '..KhBBBBBBBBBBBBBBBBbbbK....',
    '..KhBBBBBBBBBBBBBBBBbbbK....',
    '..KhBBWWWWWWWWWWWWBBbbbK....',
    '..KhBBWWWWWWWWWWWWBBbbbK....',
    '..KhBBWWYYYYYYYYWWBBbbbK....',
    '..KhBBWWYYYYYYYYWWBBbbbK....',
    '..KhBBBBBBBBBBBBBBBBbbbK....',
    '...KhBBBBBBBBBBBBBBBbbK.....',
    '...KhbbbbbbbbbbbbbbbbbK.....',
    '....KbbbbKKKKKKKKbbbbK......',
    '....KKbbK........KbbKK......',
    '.....KKK..........KKK.......',
    '.....KKK..........KKK.......',
    '......KK..........KK........'
  ], 28, 28),
padHD([
    '....KKKKKKKKKKKKKKKKKK......',
    '...KhhhhhhhhhhhhhhhhbbK.....',
    '...KhBBBBBBBBBBBBBBBbbK.....',
    '..KhBBBBBBBBBBBBBBBBbbbK....',
    '..KhBBWWWWWWWWWWWWBBbbbK....',
    '..KhBBWWWWWWWWWWWWBBbbbK....',
    '..KhBBWWWWYYYYWWWWBBbbbK....',
    '..KhBBWWWWYYYYWWWWBBbbbK....',
    '..KhBBWWWWyyyyWWWWBBbbbK....',
    '..KhBBWWWWyyyyWWWWBBbbbK....',
    '..KhBBWWWWYYYYWWWWBBbbbK....',
    '..KhBBWWWWYYYYWWWWBBbbbK....',
    '..KhBBWWWWWWWWWWWWBBbbbK....',
    '..KhBBWWWWWWWWWWWWBBbbbK....',
    '..KhBBBBBBBBBBBBBBBBbbbK....',
    '..KhBBBBBBBBBBBBBBBBbbbK....',
    '..KhBBWWWWWWWWWWWWBBbbbK....',
    '..KhBBWWWWWWWWWWWWBBbbbK....',
    '..KhBBWWYYYYYYYYWWBBbbbK....',
    '..KhBBWWYYYYYYYYWWBBbbbK....',
    '..KhBBBBBBBBBBBBBBBBbbbK....',
    '...KhBBBBBBBBBBBBBBBbbbK....',
    '...KKbBBBbbbbbbbbBBBbbbK....',
    '.....KhBbKKKKKKKKbBBKKK.....',
    '......KhK........KhK........',
    '......KK..........KK........',
    '....KKKK..........KKKK......',
    '....KKKK..........KKKK......'
  ], 28, 28)];
  const BOSS_HD = {
    1: [
    padHD([
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '...........KKKKKKKKKKKKKK...........',
      '.........KKhhhhhhhhhhhhhhKK.........',
      '.........KhMMMMMMMMMMMMMMhK.........',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '.......KhMMMKKWWKKKKWWKKMMMhK.......',
      '......KhMMMMKKWWKKKKWWKKMMMMMK......',
      '......KhMMMMKKKKKKKKKKKKMMMMMK......',
      '......KhMMMMKKKKKKKKKKKKMMMMMK......',
      '......KhMMMMMMKKAAAAKKMMMMMMmK......',
      '.......KhMMMMMKKAAAAKKMMMMMMK.......',
      '........KhMMMMMMMMMMMMMMMMMK........',
      '........KhMMMMMMMMMMMMMMMMMK........',
      '.....KKKKKKKMMMMMMMMMMMMKKKKKKK.....',
      '...KKhhhKKKKMMMMMMMMMMMMKKKKhhhKK...',
      '...KhMMMKKMMMMAAaaAAAAMMMMKKMMMhK...',
      '..KhMMMMKKMMMMAAaaAAAAMMMMKKMMMMMK..',
      '..KhMMmmKKMMAAMMMMMMMMAAMMKKmmMMMK..',
      '..KhMMmmKKMMAAMMMMMMMMAAMMKKmmMMMK..',
      '..KhMMMMKKMMAAMMaaAAMMAAMMKKMMMMMK..',
      '..KhMMMMKKMMAAMMaaAAMMAAMMKKMMMMMK..',
      '..KmmmMMKKMMMMAAAAAAAAMMMMKKMMmmmK..',
      '..KmmmMMKKMMMMAAAAAAAAMMMMKKMMmmmK..',
      '..KKmmmMKMMMMMMMMMMMMMMMMMMKMmmmKK..',
      '...KKKKKKMMMMMMMMMMMMMMMMMMKKKKKK...',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '........KhMMMMMMMMMMMMMMMMMK........',
      '........KhMMmmMMMMMMMMmmMMMK........',
      '........KhMMmmMMMMMMMMmmMMMK........',
      '........KhMMMMMMMmmMMMMMMMMK........',
      '........KhMMMMMMmKKmMMMMMMMK........',
      '........KhMMMMMMK..KhMMMMMMK........',
      '........KhMMMMMK....KhMMMMMK........',
      '........KhMMmmmK....KmmmMMMK........',
      '.......KhMMMmmmK....KmmmMMMMK.......',
      '.......KhMMMMMMK....KhMMMMMMK.......',
      '......KhMMMMMMMK....KhMMMMMMMK......',
      '......KKmmmmmmKK....KKmmmmmmKK......',
      '.......KKKKKKKK......KKKKKKKK.......'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '...........KKKKKKKKKKKKKK...........',
      '.........KKhhhhhhhhhhhhhhKK.........',
      '.........KhMMMMMMMMMMMMMMhK.........',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '.......KhMMMKKKKWWKKWWKKMMMhK.......',
      '......KhMMMMKKKKWWKKWWKKMMMMMK......',
      '......KhMMMMKKKKKKKKKKKKMMMMMK......',
      '......KhMMMMKKKKKKKKKKKKMMMMMK......',
      '......KhMMMMMMKKAAAAKKMMMMMMmK......',
      '.......KhMMMMMKKAAAAKKMMMMMMK.......',
      '........KhMMMMMMMMMMMMMMMMMK........',
      '........KhMMMMMMMMMMMMMMMMMK........',
      '.....KKKKKKKMMMMMMMMMMMMKKKKKKK.....',
      '...KKhhhKKKKMMMMMMMMMMMMKKKKhhhKK...',
      '...KhMMMKKMMMMAAAAaaAAMMMMKKMMMhK...',
      '..KhMMMMKKMMMMAAAAaaAAMMMMKKMMMMMK..',
      '..KhMMmmKKMMAAMMMMMMMMAAMMKKmmMMMK..',
      '..KhMMmmKKMMAAMMMMMMMMAAMMKKmmMMMK..',
      '..KhMMMMKKMMAAMMAAaaMMAAMMKKMMMMMK..',
      '..KhMMMMKKMMAAMMAAaaMMAAMMKKMMMMMK..',
      '..KmmmMMKKMMMMAAAAAAAAMMMMKKMMmmmK..',
      '..KmmmMMKKMMMMAAAAAAAAMMMMKKMMmmmK..',
      '..KKmmmMKMMMMMMMMMMMMMMMMMMKMmmmKK..',
      '...KKKKKKMMMMMMMMMMMMMMMMMMKKKKKK...',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '........KhMMMMMMMMMMMMMMMMMK........',
      '........KhMMmmMMMMMMMMmmMMMK........',
      '........KhMMmmMMMMMMMMmmMMMK........',
      '........KhMMMMMMMmmMMMMMMMMK........',
      '........KhMMMMMMmKKmMMMMMMMK........',
      '........KhMMMMMMK..KhMMMMMMK........',
      '........KhMMMMMK....KhMMMMMK........',
      '........KhMMmmmK....KmmmMMMK........',
      '.......KhMMMmmmK....KmmmMMMMK.......',
      '.......KhMMMMMMK....KhMMMMMMK.......',
      '......KhMMMMMMMK....KhMMMMMMMK......',
      '......KKmmmmmmKK....KKmmmmmmKK......',
      '.......KKKKKKKK......KKKKKKKK.......'
    ], 48, 36)],
    2: [
    padHD([
      '................KKKKKK..............',
      '...............KAAAAAAK.............',
      '...............KAAAAAAK.............',
      '.............KKAAAAAAAAKK...........',
      '.............KAAAAaaAAAAK...........',
      '...........KKAAAAAaaAAAAAKK.........',
      '...........KAAAAAAAAAAAAAAK.........',
      '.........KKAAAAAAAAAAAAAAAAKK.......',
      '.........KAAAAaaAAAAAAaaAAAAK.......',
      '.......KKAAAAAaaAAAAAAaaAAAAAK......',
      '......KKKKKKKKKKKKKKKKKKKKAAKK......',
      '......KKKKKKKKKKKKKKKKKKKKKKK.......',
      '.......KKMMMWWKKMMMMKKWWMMMKK.......',
      '........KhMMWWKKMMMMKKWWMMMK........',
      '........KhMMKKKKMMMMKKKKMMMK........',
      '........KhMMKKKKMMMMKKKKMMMK........',
      '........KhMMMMMMmmmmMMMMMMMK........',
      '.......KhMMMMMMMmmmmMMMMMMMMK.......',
      '.......KhMMMMMMMMMMMMMMMMMMMK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.....KhMAAKKMMMMAAAAMMMMKKAAMhK.....',
      '...KKMMMAAKKMMMMAAAAMMMMKKAAMMMKK...',
      '...KhMAAAAKKMMAAMMMMAAMMKKAAAAMhK...',
      '..KhMMAAAAKKMMAAMMMMAAMMKKAAAAMMMK..',
      '..KhMMAAAAKKMMMMAAAAMMMMKKAAAAMMMK..',
      '...KhMAAAAKKMMMMAAAAMMMMKKAAAAMmK...',
      '...KKmAAAAKKMMMMMMMMMMMMKKAAAAmKK...',
      '.....KKKKKKKMMMMMMMMMMMMKKKKKKK.....',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '........KhMMMMMMMMMMMMMMMMMK........',
      '........KmmmMMMMMMMMMMmmMMMK........',
      '........KmmmMMMMMMMMMMmmMMMK........',
      '........KhMMMMMMMMMMMMMMMMMK........',
      '.........KhMMMMMMMMMMMMMMMK.........',
      '.........KhMMMMMKKKKMMMMMMK.........',
      '..........KhMMMMKKKKMMMMMK..........',
      '..........KmmmMMKKKKMMmmmK..........',
      '.........KKmmmMMKKKKMMmmmKK.........',
      '........KKKKmmmmKKKKmmmmKKKK........',
      '........KKKKKKKKKKKKKKKKKKKK........'
    ], 48, 36),
padHD([
      '................KKKKKK..............',
      '...............KAAAAAAK.............',
      '...............KAAAAAAK.............',
      '.............KKAAAAAAAAKK...........',
      '.............KAAAAaaAAAAK...........',
      '...........KKAAAAAaaAAAAAKK.........',
      '...........KAAAAAAAAAAAAAAK.........',
      '.........KKAAAAAAAAAAAAAAAAKK.......',
      '.........KAAAAaaAAAAAAaaAAAAK.......',
      '.......KKAAAAAaaAAAAAAaaAAAAAK......',
      '......KKKKKKKKKKKKKKKKKKKKAAKK......',
      '......KKKKKKKKKKKKKKKKKKKKKKK.......',
      '.......KKMMMKKWWMMMMKKWWMMMKK.......',
      '........KhMMKKWWMMMMKKWWMMMK........',
      '........KhMMKKKKMMMMKKKKMMMK........',
      '........KhMMKKKKMMMMKKKKMMMK........',
      '........KhMMMMMMmmmmMMMMMMMK........',
      '.......KhMMMMMMMmmmmMMMMMMMMK.......',
      '.......KhMMMMMMMMMMMMMMMMMMMK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.....KhMAAKKMMAAMMMMAAMMKKAAMhK.....',
      '...KKMMMAAKKMMAAMMMMAAMMKKAAMMMKK...',
      '...KhMAAAAKKMMMMAAAAMMMMKKAAAAMhK...',
      '..KhMMAAAAKKMMMMAAAAMMMMKKAAAAMMMK..',
      '..KhMMAAAAKKMMAAMMMMAAMMKKAAAAMMMK..',
      '...KhMAAAAKKMMAAMMMMAAMMKKAAAAMmK...',
      '...KKmAAAAKKMMMMMMMMMMMMKKAAAAmKK...',
      '.....KKKKKKKMMMMMMMMMMMMKKKKKKK.....',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '........KhMMMMMMMMMMMMMMMMMK........',
      '........KmmmMMMMMMMMMMmmMMMK........',
      '........KmmmMMMMMMMMMMmmMMMK........',
      '........KhMMMMMMMMMMMMMMMMMK........',
      '.........KhMMMMMMMMMMMMMMMK.........',
      '.........KhMMMMMKKKKMMMMMMK.........',
      '..........KhMMMMKKKKMMMMMK..........',
      '..........KmmmMMKKKKMMmmmK..........',
      '.........KKmmmMMKKKKMMmmmKK.........',
      '........KKKKmmmmKKKKmmmmKKKK........',
      '........KKKKKKKKKKKKKKKKKKKK........'
    ], 48, 36)],
    3: [
    padHD([
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '....KKKKKK..........................',
      '...KKKKKKKK.........................',
      '...KhMWWKKKKKKKKKKK.................',
      '.KKMMMWWKKMhhhhhhhhKK...............',
      'KhhMKKWWMMMMMMMMMMMhhKKKKKKKKKK.....',
      'KhMMKKWWMMMMMMMMMMMMMhhhhhhhhhhKK...',
      'KhMMKKKKMMMMMMMMMMMMMMMMMMMMMMMhK...',
      'KhMMKKKKMMMMMMMMMMMMMMMMMMMMMMMMMKK.',
      'KhMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMhhK',
      'KhmMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMmmK',
      '.KKKWWKKWWKKWWKKWWKKMMMMMMMMMMMMMKK.',
      '..KKWWKKWWKKWWKKWWKKMMMMMMMMMMMMK...',
      '....KKKKKKKKKKKKKKMMMMMMMMMMMMMMK...',
      '....KKKKKKKKKKKKKKMMMMMMMMMMMMMK....',
      '..KKWWKKWWKKWWKKMMMMMMMMMMMMMMMK....',
      '.KKKWWKKWWKKWWKKMMMMMMMMMMMMMMMK....',
      'KhhMMMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      'KhMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      'KhMMmmMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      'KhmMmmMMMMMMMMMMMMMMMMMMMMMMMMMMMK..',
      '.KKMmMMMMMMMMMMMMMMMMMMMMMMMMMMMMK..',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '...KKMMMMMMMmmMMMMMMMMmmMMMMMMMMK...',
      '....KhMMMMMKKKMMMMMMMMKKKMMMMMMK....',
      '....KhMMmmmK..KhMMMMMK..KmmmMMMK....',
      '....KhMMmmmK..KhMMMMMK..KmmmMMMK....',
      '....KKmmmmKK..KKmmmmKK..KKmmmmKK....',
      '.....KKKKKK....KKKKKK....KKKKKK.....'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '....KKKKKK..........................',
      '...KKKKKKKK.........................',
      '...KhMWWKKKKKKKKKKK.................',
      '.KKMMMWWKKMhhhhhhhhKK...............',
      'KhhMKKWWMMMMMMMMMMMhhKKKKKKKKKK.....',
      'KhMMKKWWMMMMMMMMMMMMMhhhhhhhhhhKK...',
      'KhMMKKKKMMMMMMMMMMMMMMMMMMMMMMMhK...',
      'KhMMKKKKMMMMMMMMMMMMMMMMMMMMMMMMMKK.',
      'KhMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMhhK',
      'KhmMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMmmK',
      '.KKmKKWWKKWWKKWWKKWWKKMMMMMMMMMMMKK.',
      '...KKKWWKKWWKKWWKKWWKKMMMMMMMMMMK...',
      '....KKKKKKKKKKKKKKMMMMMMMMMMMMMMK...',
      '....KKKKKKKKKKKKKKMMMMMMMMMMMMMK....',
      '...KKKWWKKWWKKWWKKMMMMMMMMMMMMMK....',
      '.KKhKKWWKKWWKKWWKKMMMMMMMMMMMMMK....',
      'KhhMMMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      'KhMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      'KhMMmmMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      'KhmMmmMMMMMMMMMMMMMMMMMMMMMMMMMMMK..',
      '.KKMmMMMMMMMMMMMMMMMMMMMMMMMMMMMMK..',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '...KKMMMMMMMmmMMMMMMMMmmMMMMMMMMK...',
      '....KhMMMMMKKKMMMMMMMMKKKMMMMMMK....',
      '....KhMMmmmK..KhMMMMMK..KmmmMMMK....',
      '....KhMMmmmK..KhMMMMMK..KmmmMMMK....',
      '....KKmmmmKK..KKmmmmKK..KKmmmmKK....',
      '.....KKKKKK....KKKKKK....KKKKKK.....'
    ], 48, 36)],
    4: [
    padHD([
      '....................................',
      '....................................',
      '...............KKKKKK...............',
      '.............KKhhhhhhKK.............',
      '.............KhMMMMMMhK.............',
      '...........KKMMMMMMMMMMKK...........',
      '...........KhMMMMMMMMMMhK...........',
      '..........KhMMMMMMMMMMMMMK..........',
      '..........KhMMWWKKWWKKMMMK..........',
      '..........KhMMWWKKWWKKMMMK..........',
      '..........KhMMKKKKKKKKMMMK..........',
      '..........KhMMKKKKKKKKMMMK..........',
      '..........KhMMMMmmmmMMMMMK..........',
      '.........KKMMMMMmmmmMMMMMKK.........',
      '.........KKKKKKKKKKKKKKKKKK.........',
      '.......KKMMMKKKKKKKKKKKKMMMKK.......',
      '.......KhMMMMMAAAAAAAAMMMMMhK.......',
      '.....KKMMMMMMMAAAAAAAAMMMMMMMKK.....',
      '.....KhMKKMMMMAAaaAAAAMMMMKKMhK.....',
      '....KhMMKKMMMMAAaaAAAAMMMMKKMMMK....',
      '....KhMMKKMMMMAAAAAAAAMMMMKKMMMK....',
      '...KAAMMKKMMMMAAAAAAAAMMMMKKMMMK....',
      '...KAAAAKKMMMMMMAAAAMMMMMMKKMMMK....',
      '..KAAAAAKKMMMMMMAAAAMMMMMMKKMmK.....',
      '..KAAAaaAAKKMMMMMMMMMMMMMMKKmKK.....',
      '..KAAAaaAAKKMMMMMMMMMMMMMKKKK.......',
      '..KAAAAAAAAmMMMMMMMMMMMMmKK.........',
      '...KAAAAAAKKMMMMMMMMMMMMK...........',
      '...KKAAAAK..KhMMMMMMMMMK............',
      '.....KKKK...KhMMMMMMMMMK............',
      '............KhMMMMMMMMMMK...........',
      '...........KKMMMMMMMMMMMhK..........',
      '..........KKKKmmmmmmmmmmKK..........',
      '..........KKKKKKKKKKKKKKK...........'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '...............KKKKKK...............',
      '.............KKhhhhhhKK.............',
      '.............KhMMMMMMhK.............',
      '...........KKMMMMMMMMMMKK...........',
      '...........KhMMMMMMMMMMhK...........',
      '..........KhMMMMMMMMMMMMMK..........',
      '..........KhMMKKWWKKWWMMMK..........',
      '..........KhMMKKWWKKWWMMMK..........',
      '..........KhMMKKKKKKKKMMMK..........',
      '..........KhMMKKKKKKKKMMMK..........',
      '..........KhMMMMmmmmMMMMMK..........',
      '.........KKMMMMMmmmmMMMMMKK.........',
      '.........KKKKKKKKKKKKKKKKKK.........',
      '.......KKMMMKKKKKKKKKKKKMMMKK.......',
      '.......KhMMMMMAAAAAAAAMMMMMhK.......',
      '.....KKMMMMMMMAAAAAAAAMMMMMMMKK.....',
      '.....KhMKKMMMMAAAAaaAAMMMMKKMhK.....',
      '....KhMMKKMMMMAAAAaaAAMMMMKKMMMK....',
      '....KhMMKKMMMMAAAAAAAAMMMMKKMMMK....',
      '...KAAMMKKMMMMAAAAAAAAMMMMKKMMMK....',
      '...KAAaaKKMMMMMMAAAAMMMMMMKKMMMK....',
      '..KAAAaaKKMMMMMMAAAAMMMMMMKKMmK.....',
      '..KAAAAAAAKKMMMMMMMMMMMMMMKKmKK.....',
      '..KAAAAAAAKKMMMMMMMMMMMMMKKKK.......',
      '..KAAAaaAAAmMMMMMMMMMMMMmKK.........',
      '...KAAaaAAKKMMMMMMMMMMMMK...........',
      '...KKAaaAK..KhMMMMMMMMMK............',
      '.....KKKK...KhMMMMMMMMMK............',
      '............KhMMMMMMMMMMK...........',
      '...........KKMMMMMMMMMMMhK..........',
      '..........KKKKmmmmmmmmmmKK..........',
      '..........KKKKKKKKKKKKKKK...........'
    ], 48, 36)],
    5: [
    padHD([
      '....................................',
      '....................................',
      '.............KKKKKKKKKK.............',
      '...........KKhhhhhhhhhhKK...........',
      '.........KKhhMMMMMMMMMMhhKK.........',
      '.......KKhhMMMMMMMMMMMMMMhhKK.......',
      '.......KhMMMMMMMMMMMMMMMMMMhK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.....KhMMMWWWWKKMMMMKKWWWWMMMhK.....',
      '....KhMMMMWWWWKKMMMMKKWWWWMMMMMK....',
      '....KhMMMMWWAAKKMMMMKKWWAAMMMMMK....',
      '....KhMMMMWWAAKKMMMMKKWWAAMMMMMK....',
      '....KhMMMMKKKKMMMMMMMMKKKKMMMMMK....',
      '....KhMMMMKKKKMMMMMMMMKKKKMMMMMK....',
      '....KhMMMMMMMMMMmmmmMMMMMMMMMMmK....',
      '.....KhMMMMMMMMMmmmmMMMMMMMMMMK.....',
      '......KhMMMMMMMMMMMMMMMMMMMMMK......',
      '......KhMMMMMMMMMMMMMMMMMMMMMK......',
      '.....KhMKKMMKKMMKKKKMMKKMMKKMMK.....',
      '...KKhMMKKMMKKMMKKKKMMKKMMKKMMhKK...',
      '...KhMKKMMKKMMKKMMMMKKMMKKMMKKMhK...',
      '..KhMMKKMMKKMMKKMMMMKKMMKKMMKKMMMK..',
      '..KhMMKKMMKKMMKKMMMMKKMMKKMMKKMMMK..',
      '..KhMMKKMMKKMMKKMMMMKKMMKKMMKKMMMK..',
      '..KmmmmMmmMmmmKKMMMMKKmmmMmmMmmmmK..',
      '..KmmmmmKKMmmmKKMMMMKKmmmMKKmmmmmK..',
      '..KhMMMK..KhMMMmmmmmmMMMMK..KhMMMK..',
      '...KhMK...KhMMMmmKKmmMMMMK...KhMK...',
      '...KhmK...KmmmmKK..KKmmmmK...KhmK...',
      '....KK.....KmmK......KmmK.....KK....',
      '...........KmmK......KmmK...........',
      '............KK........KK............'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '.............KKKKKKKKKK.............',
      '...........KKhhhhhhhhhhKK...........',
      '.........KKhhMMMMMMMMMMhhKK.........',
      '.......KKhhMMMMMMMMMMMMMMhhKK.......',
      '.......KhMMMMMMMMMMMMMMMMMMhK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.....KhMMMWWWWKKMMMMKKWWWWMMMhK.....',
      '....KhMMMMWWWWKKMMMMKKWWWWMMMMMK....',
      '....KhMMMMAAWWKKMMMMKKAAWWMMMMMK....',
      '....KhMMMMAAWWKKMMMMKKAAWWMMMMMK....',
      '....KhMMMMKKKKMMMMMMMMKKKKMMMMMK....',
      '....KhMMMMKKKKMMMMMMMMKKKKMMMMMK....',
      '....KhMMMMMMMMMMmmmmMMMMMMMMMMmK....',
      '.....KhMMMMMMMMMmmmmMMMMMMMMMMK.....',
      '......KhMMMMMMMMMMMMMMMMMMMMMK......',
      '......KhMMMMMMMMMMMMMMMMMMMMMK......',
      '.....KhMKKMMKKMMKKKKMMKKMMKKMMK.....',
      '...KKhMMKKMMKKMMKKKKMMKKMMKKMMhKK...',
      '...KhMKKMMKKMMKKMMMMKKMMKKMMKKMhK...',
      '..KhMMKKMMKKMMKKMMMMKKMMKKMMKKMMMK..',
      '..KmmmKKMMKKMMKKMMMMKKMMKKMMKKmmmK..',
      '..KmmmKKMMKKMMKKMMMMKKMMKKMMKKmmmK..',
      '..KmmmmMmmMmmmKKMMMMKKmmmMmmMmmmmK..',
      '..KmmmmmKKMmmmKKMMMMKKmmmMKKmmmmmK..',
      '..KhMMMK..KhMMMmmmmmmMMMMK..KhMMMK..',
      '...KhMK...KhMMMmmKKmmMMMMK...KhMK...',
      '...KhmK...KmmmmKK..KKmmmmK...KhmK...',
      '....KK.....KmmK......KmmK.....KK....',
      '...........KmmK......KmmK...........',
      '............KK........KK............'
    ], 48, 36)],
    6: [
    padHD([
      '....................................',
      '....................................',
      '.................KK.................',
      '...............KKhhKK...............',
      '...............KhAAhK...............',
      '.............KKAAAAAAKK.............',
      '.............KhAAAAAAhK.............',
      '............KhAAAAAAAAAK............',
      '............KhAAWWWWAAAK............',
      '............KhAAWWWWAAAK............',
      '............KhAAWWWWAAAK............',
      '............KhAAWWWWAAAK............',
      '............KhAAAAAAAAAK............',
      '...........KhAAAAAAAAAAAK...........',
      '...........KhAAAAaaAAAAAK...........',
      '..........KhAAAAaKKaAAAAAK..........',
      '..........KhAAAAK..KhAAAAK..........',
      '.........KhAAAAK....KhAAAAK.........',
      '.........KhAAAAK....KhAAAAK.........',
      '........KhAAAAK......KhAAAAK........',
      '........KhAAAAK......KhAAAAK........',
      '.......KhAAAAK........KhAAAAK.......',
      '.......KhAAAAK........KhAAAAK.......',
      '......KhAAAAK..........KhAAAAK......',
      '......KhAAAAK..........KhAAAAK......',
      '.....KMMAAAK............KhAAMMK.....',
      '.....KMMAAAK............KhAAMMK.....',
      '....KMMMAAAK............KhAAMMMK....',
      '....KMMMMMMK............KMMMMMMK....',
      '...KMMMMMMMK............KMMMMMMMK...',
      '...KMMmmMMMK............KMMMmmMMK...',
      '..KMMMmmMMMK............KMMMmmMMMK..',
      '..KKMMmmMMKK............KKMMmmMMKK..',
      '...KKKKKKKK..............KKKKKKKK...'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '.................KK.................',
      '...............KKhhKK...............',
      '...............KhAAhK...............',
      '.............KKAAAAAAKK.............',
      '.............KhAAAAAAhK.............',
      '............KhAAAAAAAAAK............',
      '............KKAAWWWWAAKK............',
      '............KKAAWWWWAAKK............',
      '............KKWWAAAAWWKK............',
      '............KKWWAAAAWWKK............',
      '............KKAAAAAAAAKK............',
      '...........KKKAAAAAAAAKKK...........',
      '...........KhAAAAaaAAAAAK...........',
      '..........KhAAAaaKKaaAAAAK..........',
      '..........KhaaaKK..KKaaaAK..........',
      '.........KKAKKK......KKKAKK.........',
      '.......KKhAK............KhhKK.......',
      '......KhhAAK............KhAhhK......',
      '......KhAAaaKK........KKaaAAAK......',
      '.....KhAAAKKKK........KKKKAAAAK.....',
      '....KhAAAK................KhAAhK....',
      '....KKAAAK................KhAAKK....',
      '......KhAAK..............KhAAK......',
      '......KMAAhK............KhAAMK......',
      '.....KMMAAAK............KhAAMMK.....',
      '....KMMMAAAK............KhAAMMMK....',
      '....KMMMMMMK............KMMMMMMK....',
      '...KMMMMMMMK............KMMMMMMMK...',
      '...KMMmmMMMK............KMMMmmMMK...',
      '..KMMMmmMMMK............KMMMmmMMMK..',
      '..KKMMmmMMKK............KKMMmmMMKK..',
      '...KKKKKKKK..............KKKKKKKK...'
    ], 48, 36)],
    7: [
    padHD([
      '....................................',
      '....................................',
      '...........KKKKKKKKKKKK.............',
      '.........KKhhhhhhhhhhhhKK...........',
      '.........KhAAAAAAAAAAAAhK...........',
      '.......KKAAAAAAAAAAAAAAAAKK.........',
      '.......KhAAAaaAAAAAAaaAAAhK.........',
      '......KhAAAAaaAAAAAAaaAAAAAK........',
      '......KKAAKKKKKKKKKKKKKKAAKK........',
      '.......KKKKKKKKKKKKKKKKKKKK.........',
      '.......KKMMMWWKKKKWWKKMMMKK....KK...',
      '........KMMMWWKKKKWWKKMMMK...KKhKK..',
      '........KMMMKKKKKKKKKKMMMK...KhAAK..',
      '........KMMMKKKKKKKKKKMMMK..KhAAAK..',
      '........KMMMMMMMmmmmMMMMMK..KhAAAK..',
      '.......KKMMMMMMMmmmmMMMMMK..KhAAAK..',
      '.......KKKKKMMMMMMMMKKKKKK..KhAAAK..',
      '.....KKMMMKKMMMMMMMMKKKKMK..KhAAAK..',
      '.....KMMMMAAKKMMMMKKAAMMMMKKKAAAAK..',
      '...KKMMMMMAAKKMMMMKKAAMMMMMMKAAAAK..',
      '...KMMMMMMAAKKMMMMKKAAMMMMMMKKAAAK..',
      '..KMMMMMMMAAKKMMMMKKAAMMMMMMKKAAAK..',
      '..KmmmMMMMAAKKMMMMKKAAMMMMmmKKAAAK..',
      '...KmmMMMMAAKKMMMMKKAAMMMMmmKKAAAK..',
      '...KKmMMMaAAKKMMMMKKAAMMMMmmKAAAAK..',
      '.....KKKKKAAKKMMMMKKAAKKKKKKKAAAAK..',
      '..........KMMMMMMMMMAK.....KKAAAAK..',
      '..........KhMMMMMMMMAK......KhAAAK..',
      '.........KhAAAAAAAAAAAK.....KhAAAK..',
      '.......KKhAAAAAAAAAAAAhKK...KhAAAK..',
      '......KhhAAAaaAAAAaaAAAhhK..KaaaaK..',
      '......KhaAAAaaAAAAaaAAAaaK...KaaK...',
      '.......KKaaaaaaaaaaaaaaKK....KaaK...',
      '.........KKKKKKKKKKKKKK.......KK....'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '...........KKKKKKKKKKKK.............',
      '.........KKhhhhhhhhhhhhKK...........',
      '.........KhAAAAAAAAAAAAhK...........',
      '.......KKAAAAAAAAAAAAAAAAKK.........',
      '.......KhAAAAAaaAAaaAAAAAhK.........',
      '......KhAAAAAAaaAAaaAAAAAAAK........',
      '......KKAAKKKKKKKKKKKKKKAAKK........',
      '.......KKKKKKKKKKKKKKKKKKKK.........',
      '.......KKMMMKKWWKKWWKKMMMKK...KKKK..',
      '........KMMMKKWWKKWWKKMMMK...KKKKK..',
      '........KMMMKKKKKKKKKKMMMK..KKWWKK..',
      '........KMMMKKKKKKKKKKMMMK..KKWWKK..',
      '........KMMMMMMMmmmmMMMMMK..KKAAKK..',
      '.......KKMMMMMMMmmmmMMMMMK..KKAAKK..',
      '.......KKKKKMMMMMMMMKKKKKK..KhAAAK..',
      '.....KKMMMKKMMMMMMMMKKKKMK..KhAAAK..',
      '.....KMMMMAAKKMMMMKKAAMMMMKKKAAAAK..',
      '...KKMMMMMAAKKMMMMKKAAMMMMMMKAAAAK..',
      '...KMMMMMMAAKKMMMMKKAAMMMMMMKKAAAK..',
      '..KMMMMMMMAAKKMMMMKKAAMMMMMMKKAAAK..',
      '..KmmmMMMMAAKKMMMMKKAAMMMMmmKKAAAK..',
      '...KmmMMMMAAKKMMMMKKAAMMMMmmKKAAAK..',
      '...KKmMMMaAAKKMMMMKKAAMMMMmmKAAAAK..',
      '.....KKKKKAAKKMMMMKKAAKKKKKKKAAAAK..',
      '..........KMMMMMMMMMAK.....KKAAAAK..',
      '..........KhMMMMMMMMAK......KhAAAK..',
      '.........KhAAAAAAAAAAAK.....KhAAAK..',
      '.......KKhAAAAAAAAAAAAhKK...KhAAAK..',
      '......KhhAAAAAaaAAaaAAAhhK..KaaaaK..',
      '......KhaAAAAAaaAAaaAAAaaK...KaaK...',
      '.......KKaaaaaaaaaaaaaaKK....KaaK...',
      '.........KKKKKKKKKKKKKK.......KK....'
    ], 48, 36)]
  };

  const WORLD8 = {
    id: 8,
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
            jet: { hot: '#aa88ff', cold: '#5533aa', at: [[3, 13], [6, 13]] } },
    /* 5, NE 7 — všech 7 bossů má 24 řádků, starý engine je kreslil
       měřítkem 5 a BSCALE = 7 je mrtvá konstanta. NEOPRAVOVAT. */
    bosses: { scale: 5, pals: BOSS_PALS, common: COMMON, grids: BOSS_SPRITES, hd: BOSS_HD },
    areas: AREAS,
    backdrop: backdrop
  };

  window.RPGSpriteWorld8 = WORLD8;
  if (window.RPGSpriteCore) window.RPGSprites8 = window.RPGSpriteCore.create(WORLD8);
})();
