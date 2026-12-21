/* ════════════════════════════════════════════════════════════════════
   rpg-sprites-6.js — svět 6. ročníku pro rpg-sprite-core
   ────────────────────────────────────────────────────────────────────
   KROK A migrace: jen data + pozadí, engine je ve sdíleném jádru.
   Mřížky jsou ZÁMĚRNĚ ty současné (hrdina 18×24) a rim light ani
   kontaktní stín se nekreslí — tenhle krok NESMÍ změnit vzhled.
   Nové mřížky 20×29 přijdou v kroku B.

   Bez jádra se nedefinuje NIC a hra jede dál na emoji animacích.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ══ paleta ══
     Ramp 1–4 a akcent A/a jsou tokeny --g6-ramp1..4 / --g6-accent z fáze 00,
     takže portrét na kartě hubu a sprite v aréně jsou tatáž postava.
     Znak 'e' = světlý tón (sklo přilby / papyrus / papír).
     Znak 'O' v mřížce = rim light — v paletě NENÍ, barvu dodává jádro. */
  const PAL_HERO = {
    K: '#05070c',
    1: '#141c40', 2: '#243070', 3: '#3a4d9e', 4: '#6f89d8',
    A: '#5dc8f0', a: '#1d5d77', e: '#dff5ff',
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
     Sloupce 0–15 tělo, 16–19 rekvizita (maják na tyči).
     Řádek 13, sloupce 14–15 je PŘEDLOKTÍ, které rekvizitu drží —
     bez něj se vznáší vedle těla. Drží se v jednom bodě, ne po celé délce. */
  const IDLE0 = [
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

  const PAL_COM = { K:'#0a0c12', h:'#c1cedb', S:'#a0b4c8', s:'#606878', C:'#4dc8ff', c:'#2a88bb', Y:'#ffd040', k:'#aa8800' };
  const COMPANION = [[
    '......KYK.....',
    '....KKYYYKK...',
    '...KSSSSSSSK..',
    '..KSSSSSSSSSK.',
    '.KSSKCCCCKSSK.',
    '.KSKCCWWCCKSK.',
    '.KSKCCCCCCKSK.',
    '.KSSKCCCCKSSK.',
    '..KSSSSSSSSSK.',
    '...KSSSSSSSK..',
    '...KKssssKK...',
    '.....KssK.....',
    '....KsssK.....',
    '.....KKK......'
  ],[
    '......KkK.....',
    '....KKYYYKK...',
    '...KSSSSSSSK..',
    '..KSSSSSSSSSK.',
    '.KSSKCCCCKSSK.',
    '.KSKCCCWWCKSK.',
    '.KSKCCCCCCKSK.',
    '.KSSKCCCCKSSK.',
    '..KSSSSSSSSSK.',
    '...KSSSSSSSK..',
    '...KKssssKK...',
    '.....KssK.....',
    '.....KsssK....',
    '......KKK.....'
  ]];

  /* ── bossové (mřížky se v této fázi nemění) ── */
  const BOSS_PALS = {
    1:{A:'#4dc8ff',h:'#8bdbff',a:'#1a6a8a',M:'#2a3a5c',m:'#1a2a42'},   // palubní robot — cyan
    2:{A:'#ff8833',h:'#ffb27a',a:'#994422',M:'#7a4a2a',m:'#54321c'},   // měřicí dron — orange
    3:{A:'#cc66ff',h:'#de9cff',a:'#662288',M:'#6a3a9a',m:'#4a286e'},   // navigační AI — purple
    4:{A:'#88ccff',h:'#b2deff',a:'#3a6a9f',M:'#2a3a66',m:'#1a2a46'},   // oblačný strážce — light blue
    5:{A:'#ff66aa',h:'#ff9cc8',a:'#882244',M:'#a03060',m:'#702045'},   // mlhovinný strážce — pink
    6:{A:'#ffd040',h:'#ffe083',a:'#997a10',M:'#4a3a10',m:'#322a0a'},   // kometární mistr — gold
    7:{A:'#bb94ff',h:'#d3b9ff',a:'#6a3ac0',M:'#6e54a8',m:'#4c3a7a'}    // vládce galaxie — violet
  };
  const COMMON = { K:'#0a0c12', W:'#e8ecf5', R:'#ff3355' };
  const BOSS_SPRITES = {
    1: [[ // palubní robot — kyklopí průzkumný stroj s anténou (18×24 hi-res)
      '........KK........',
      '.......KAAK.......',
      '.......KaaK.......',
      '......KMMMMK......',
      '.....KMMMMMMK.....',
      '....KMMMMMMMMK....',
      '...KMMMMMMMMMMK...',
      '...KMKAAAAAAKMK...',
      '...KMKAAWWAAKMK...',
      '...KMKAAAAAAKMK...',
      '...KMMMMMMMMMMK...',
      '...KmMMMMMMMMmK...',
      '..KKKKKKKKKKKKKK..',
      '..KMMMMMMMMMMMMK..',
      '.KMMAAAAAAAAAAMMK.',
      '.KMMAaKMMMMKaAMMK.',
      '.KMMAAAAAAAAAAMMK.',
      '.KMMMMMMMMMMMMMMK.',
      '.KMmMMMMMMMMMMmMK.',
      '.KMMMMMMMMMMMMMMK.',
      '..KKKKKKKKKKKKKK..',
      '...KMK......KMK...',
      '...KmK......KmK...',
      '..KKKK......KKKK..'
    ],[
      '........KK........',
      '.......KaaK.......',
      '.......KAAK.......',
      '......KMMMMK......',
      '.....KMMMMMMK.....',
      '....KMMMMMMMMK....',
      '...KMMMMMMMMMMK...',
      '...KMKAAAAAAKMK...',
      '...KMKAAAAWWKMK...',
      '...KMKAAAAAAKMK...',
      '...KMMMMMMMMMMK...',
      '...KmMMMMMMMMmK...',
      '..KKKKKKKKKKKKKK..',
      '..KMMMMMMMMMMMMK..',
      '.KMMAAAAAAAAAAMMK.',
      '.KMMAaKMMMMKaAMMK.',
      '.KMMAAAAAAAAAAMMK.',
      '.KMMMMMMMMMMMMMMK.',
      '.KMmMMMMMMMMMMmMK.',
      '.KMMMMMMMMMMMMMMK.',
      '..KKKKKKKKKKKKKK..',
      '...KmK......KmK...',
      '...KMK......KMK...',
      '..KKKK......KKKK..'
    ]],
    2: [[ // prstencová planeta s tváří (18×24 hi-res)
      '..................',
      '..................',
      '......KKKKKK......',
      '....KKMMMMMMKK....',
      '...KMMMMMMMMMMK...',
      '..KMMMMMMMMMMMMK..',
      '..KMMWWMMMMWWMMK..',
      '..KMMWAMMMMWAMMK..',
      '..KMMMMMMMMMMMMK..',
      '.KMMMMMMMMMMMMMMK.',
      'KKKKKKKKKKKKKKKKKK',
      'KAAAAAAAAAAAAAAAAK',
      'KKKKKKKKKKKKKKKKKK',
      '.KMMMMMMMMMMMMMMK.',
      '..KMMMKMMMMKMMMK..',
      '..KMMMKKKKKKMMMK..',
      '...KMMMMMMMMMMK...',
      '....KKMMMMMMKK....',
      '......KKKKKK......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '..................',
      '......KKKKKK......',
      '....KKMMMMMMKK....',
      '...KMMMMMMMMMMK...',
      '..KMMMMMMMMMMMMK..',
      '..KMMWWMMMMWWMMK..',
      '..KMMAWMMMMAWMMK..',
      '..KMMMMMMMMMMMMK..',
      '.KMMMMMMMMMMMMMMK.',
      'KKKKKKKKKKKKKKKKKK',
      'KaAaAaAaAaAaAaAaAK',
      'KKKKKKKKKKKKKKKKKK',
      '.KMMMMMMMMMMMMMMK.',
      '..KMMMKMMMMKMMMK..',
      '..KMMMKKKKKKMMMK..',
      '...KMMMMMMMMMMK...',
      '....KKMMMMMMKK....',
      '......KKKKKK......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    3: [[ // jádro asteroidu — rozeklaná skála se žhnoucíma očima (18×24 hi-res)
      '..................',
      '.....KKKKKK.......',
      '...KKMMMMMMKK.....',
      '..KMMMMmMMMMMK....',
      '.KMMmMMMMMMmMMK...',
      '.KMMMMMMMMMMMMK...',
      'KMMKAAKMMKAAKMMK..',
      'KMMKAAKMMKAAKMMK..',
      'KMMMMMMmmMMMMMMK..',
      'KMmMMMMMMMMMMmMK..',
      '.KMMMMKAAAAKMMMK..',
      '.KMMMMKAAAAKMMMK..',
      '.KMMMMMMMMMMMMMK..',
      '.KMmMMMMMMMMMMMK..',
      '..KMMMMmMMMMMMK...',
      '..KMMMMMMMMMMMK...',
      '...KMMMMMMMMMK....',
      '...KMMmMMMMMMK....',
      '....KMMMMMMMK.....',
      '....KKKKKKKKK.....',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '.....KKKKKK.......',
      '...KKMMMMMMKK.....',
      '..KMMMMmMMMMMK....',
      '.KMMmMMMMMMmMMK...',
      '.KMMMMMMMMMMMMK...',
      'KMMKaaKMMKaaKMMK..',
      'KMMKaaKMMKaaKMMK..',
      'KMMMMMMmmMMMMMMK..',
      'KMmMMMMMMMMMMmMK..',
      '.KMMMMKaaaaKMMMK..',
      '.KMMMMKaaaaKMMMK..',
      '.KMMMMMMMMMMMMMK..',
      '.KMmMMMMMMMMMMMK..',
      '..KMMMMmMMMMMMK...',
      '..KMMMMMMMMMMMK...',
      '...KMMMMMMMMMK....',
      '...KMMmMMMMMMK....',
      '....KMMMMMMMK.....',
      '....KKKKKKKKK.....',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    4: [[ // mlhovinný strážce — vlnící se přízrak se třema očima (18×24 hi-res)
      '......KKKKKK......',
      '....KKAAAAAAKK....',
      '...KAAaaaaaaAAK...',
      '..KAaaaaaaaaaaAK..',
      '.KAaaaaaaaaaaaaAK.',
      '.KAaWKaaaaKWaaaAK.',
      '.KAaaKKaaaaKKaaAK.',
      '.KAaaaaaWKaaaaaAK.',
      '.KAaaaaaKKaaaaaAK.',
      '.KAaaaaaaaaaaaaAK.',
      '.KAaaaaaaaaaaaaAK.',
      '..KAaaaaaaaaaaAK..',
      '..KAaKAaaaaKAaAK..',
      '..KAK.KAaaAK.KAK..',
      '..KAK..KAAK..KAK..',
      '...K...KAK...K....',
      '.......KAK........',
      '........K.........',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '......KKKKKK......',
      '....KKAAAAAAKK....',
      '...KAAaaaaaaAAK...',
      '..KAaaaaaaaaaaAK..',
      '.KAaaaaaaaaaaaaAK.',
      '.KAaKWaaaaWKaaaAK.',
      '.KAaaKKaaaaKKaaAK.',
      '.KAaaaaaWKaaaaaAK.',
      '.KAaaaaaKKaaaaaAK.',
      '.KAaaaaaaaaaaaaAK.',
      '.KAaaaaaaaaaaaaAK.',
      '..KAaaaaaaaaaaAK..',
      '..KAaKAaaaaKAaAK..',
      '..KAK.KAaaAK.KAK..',
      '...KAK.KAAK.KAK...',
      '....K..KAK..K.....',
      '.......KAK........',
      '........K.........',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    5: [[ // zrcadlový měsíc — srpek s tváří a hvězdou (18×24 hi-res)
      '.......KKKKKK.....',
      '.....KKMMMMMMK....',
      '....KMMMMMMKKK....',
      '...KMMMMMKK.......',
      '..KMMMMMK.....K...',
      '..KMMWKMK....KAK..',
      '.KMMMKKMK...KAAAK.',
      '.KMMMMMMK....KAK..',
      '.KMMMMMMK.....K...',
      '.KMMMMMMMK........',
      '.KMMMMMMMK........',
      '..KMMMMMMK........',
      '..KMMMMMMMKK......',
      '...KMMMMMMMMKK....',
      '....KMMMMMMMMK....',
      '.....KKMMMMMK.....',
      '.......KKKKK......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '.......KKKKKK.....',
      '.....KKMMMMMMK....',
      '....KMMMMMMKKK....',
      '...KMMMMMKK.......',
      '..KMMMMMK.........',
      '..KMMKWMK....K....',
      '.KMMMKKMK...KWK...',
      '.KMMMMMMK....K....',
      '.KMMMMMMK.....K...',
      '.KMMMMMMMK........',
      '.KMMMMMMMK........',
      '..KMMMMMMK........',
      '..KMMMMMMMKK......',
      '...KMMMMMMMMKK....',
      '....KMMMMMMMMK....',
      '.....KKMMMMMK.....',
      '.......KKKKK......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    6: [[ // krychlová stanice — servisní kostka s nožičkama (18×24 hi-res)
      '..................',
      '...KKKKKKKKKKKK...',
      '..KMMMMMMMMMMMMK..',
      '.KMMAAAAAAAAAAMMK.',
      '.KMAKKKKKKKKKKAMK.',
      '.KMAKWWKKKKWWKAMK.',
      '.KMAKWAKKKKWAKAMK.',
      '.KMAKKKKKKKKKKAMK.',
      '.KMAKAAAAAAAAKAMK.',
      '.KMAKKKKKKKKKKAMK.',
      '.KMAKAAKKKKAAKAMK.',
      '.KMAKKKKKKKKKKAMK.',
      '.KMMAAAAAAAAAAMMK.',
      '..KMMMMMMMMMMMMK..',
      '...KKKKKKKKKKKK...',
      '....KMK....KMK....',
      '....KmK....KmK....',
      '...KKKK....KKKK...',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '...KKKKKKKKKKKK...',
      '..KMMMMMMMMMMMMK..',
      '.KMMAAAAAAAAAAMMK.',
      '.KMAKKKKKKKKKKAMK.',
      '.KMAKWAKKKKWAKAMK.',
      '.KMAKWWKKKKWWKAMK.',
      '.KMAKKKKKKKKKKAMK.',
      '.KMAKAAAAAAAAKAMK.',
      '.KMAKKKKKKKKKKAMK.',
      '.KMAKAAKKKKAAKAMK.',
      '.KMAKKKKKKKKKKAMK.',
      '.KMMAAAAAAAAAAMMK.',
      '..KMMMMMMMMMMMMK..',
      '...KKKKKKKKKKKK...',
      '....KMK....KMK....',
      '....KmK....KmK....',
      '...KKKK....KKKK...',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    7: [[ // vládce galaxie — UFO mateřská loď s kupolí (18×24 hi-res)
      '.......KKKK.......',
      '......KAAAAK......',
      '.....KAWWKAAK.....',
      '.....KAAAAAAK.....',
      '....KKAAAAAAKK....',
      '..KKMMMMMMMMMMKK..',
      '.KMMMMMMMMMMMMMMK.',
      'KMmAKMmAKMmAKMmAKK',
      'KMMMMMMMMMMMMMMMMK',
      'KMMMMMMMMMMMMMMMMK',
      '.KmmMMMMMMMMMMmmK.',
      '..KKKKKKKKKKKKKK..',
      '....KAK....KAK....',
      '.....KaK..KaK.....',
      '......K....K......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '.......KKKK.......',
      '......KAAAAK......',
      '.....KAAKWWAK.....',
      '.....KAAAAAAK.....',
      '....KKAAAAAAKK....',
      '..KKMMMMMMMMMMKK..',
      '.KMMMMMMMMMMMMMMK.',
      'KAKMmAKMmAKMmAKMK.',
      'KMMMMMMMMMMMMMMMMK',
      'KMMMMMMMMMMMMMMMMK',
      '.KmmMMMMMMMMMMmmK.',
      '..KKKKKKKKKKKKKK..',
      '.....KAK..KAK.....',
      '....KaK....KaK....',
      '.....K......K.....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]]
  };

  /* ── pozadí ──
     pxDisc zůstává u ročníku (jádro ho nemá — 9. ročník ho nepoužívá).
     Statická vrstva se kreslí jednou do off-screen plátna, pohyblivá
     (mihotání hvězd) každý snímek. */
  function pxDisc(g, cx, cy, r, step, color) {
    g.fillStyle = color;
    const rr = r * r;
    for (let y = -r; y <= r; y += step)
      for (let x = -r; x <= r; x += step)
        if (x * x + y * y <= rr) g.fillRect(Math.round(cx + x), Math.round(cy + y), step, step);
  }

  const G6_PLANETS = {
    1: { c: '#b85a2a', h: '#e08a4a', ring: 0, neb: '#5a2a1a' }, // rezavá
    2: { c: '#c8a24a', h: '#ecd28a', ring: 1, neb: '#4a3a1a' }, // prstencová zlatá
    3: { c: '#5a5a6e', h: '#8a8aa0', ring: 0, neb: '#2a2a3a' }, // kamenná šedá
    4: { c: '#6a44b0', h: '#a070e0', ring: 0, neb: '#3a1f6a' }, // fialová mlhovina
    5: { c: '#5aa0c8', h: '#aee0f0', ring: 0, neb: '#1f3a5a' }, // ledová modrá
    6: { c: '#2f8a5a', h: '#5ad08a', ring: 1, neb: '#1a4a2f' }, // zelený plyn
    7: { c: '#9a3a7a', h: '#d06ab0', ring: 0, neb: '#4a1a3a' }  // purpurová
  };

  function paintSky(g, env, animOK) {
    const W = env.w, H = env.h, now = env.now;
    const pl = G6_PLANETS[env.area] || G6_PLANETS[1];
    const rnd = env.rnd;
    // mlhovinný opar
    g.globalAlpha = 0.10; pxDisc(g, Math.round(W * 0.30), 78, 64, 6, pl.neb);
    g.globalAlpha = 0.07; pxDisc(g, Math.round(W * 0.62), 50, 48, 6, pl.neb);
    g.globalAlpha = 1;
    // hvězdy
    for (let i = 0; i < 48; i++) {
      const x = Math.floor(rnd() * W), y = Math.floor(rnd() * (H - 26));
      const base = 0.30 + rnd() * 0.5;
      const tw = animOK ? 0.28 * Math.sin(now / 600 + i * 1.7) : 0;
      g.globalAlpha = Math.max(0.10, base + tw);
      g.fillStyle = rnd() < 0.28 ? '#aee0ff' : '#ffffff';
      const s = rnd() < 0.16 ? 2 : 1;
      g.fillRect(x, y, s, s);
    }
    g.globalAlpha = 1;
    // planeta vpravo nahoře
    const pcx = Math.round(W * 0.82), pcy = 50, pr = 28;
    if (pl.ring) {
      g.globalAlpha = 0.45; g.strokeStyle = pl.h; g.lineWidth = 3;
      g.beginPath(); g.ellipse(pcx, pcy, pr + 17, 7, -0.42, 0, Math.PI * 2); g.stroke();
      g.globalAlpha = 1;
    }
    g.globalAlpha = 0.85; pxDisc(g, pcx, pcy, pr, 3, pl.c);
    g.globalAlpha = 0.5; pxDisc(g, pcx - 8, pcy - 8, Math.round(pr * 0.5), 3, pl.h);
    if (pl.ring) {
      g.globalAlpha = 0.7; g.strokeStyle = pl.h; g.lineWidth = 3;
      g.beginPath(); g.ellipse(pcx, pcy, pr + 17, 7, -0.42, 0.35, Math.PI - 0.35); g.stroke();
    }
    g.globalAlpha = 1;
  }

  /* ════════ HD pozadí (jen ?hd=1; 21. 12. 2026, po vzoru 5. ročníku) ════════
     Stejný vesmír jako původní malíř (hvězdy na stejných místech, planeta z G6_PLANETS), ale měkká mlhovina, kulaté hvězdy
     a nasvícená planeta s atmosférou; statická vrstva jednou do keše, pohyblivá (třpyt hvězd, občas meteor) každý snímek.
     Plátno zůstává průhledné jako dřív — podklad dává CSS boje, za postavami se nic nezesvětlí. */
  const HP = (window.RPGSpriteCore || {}).hdPaint;   // jen při kreslení; soubor ročníku se musí načíst i bez jádra
  function hvezdy6(env) {                                                  // stejné losy jako původní malíř: x, y, jas, barva, velikost
    const rnd = env.rnd, out = [];
    for (let i = 0; i < 48; i++) {
      const x = Math.floor(rnd() * env.w), y = Math.floor(rnd() * (env.h - 26)), base = 0.30 + rnd() * 0.5;
      out.push([x, y, base, rnd() < 0.28 ? '#aee0ff' : '#ffffff', rnd() < 0.16 ? 2 : 1]);
    }
    return out;
  }
  function paintStaticHD(g, env) {
    const W = env.w, pl = G6_PLANETS[env.area] || G6_PLANETS[1], TAU = Math.PI * 2;
    HP.zare(g, Math.round(W * 0.30), 78, 8, 70, pl.neb, 0.16);            // mlhovina: dvě měkké záře (jako dva kotouče původní)
    HP.zare(g, Math.round(W * 0.62), 50, 6, 52, pl.neb, 0.11);
    hvezdy6(env).forEach(([x, y, base, c, s]) => {
      g.globalAlpha = base * 0.85; g.fillStyle = c; g.beginPath(); g.arc(x + 0.5, y + 0.5, s === 2 ? 0.95 : 0.55, 0, TAU); g.fill();
    });
    g.globalAlpha = 1;
    const pcx = Math.round(W * 0.82), pcy = 50, pr = 28;
    const prsten = (od, do_) => {
      g.strokeStyle = HP.rgba(pl.h, 0.55); g.lineWidth = 2.2;
      g.beginPath(); g.ellipse(pcx, pcy, pr + 17, 7, -0.42, od, do_); g.stroke();
      g.strokeStyle = HP.rgba(pl.c, 0.45); g.lineWidth = 0.8;
      g.beginPath(); g.ellipse(pcx, pcy, pr + 12, 5, -0.42, od, do_); g.stroke();
    };
    if (pl.ring) prsten(Math.PI - 0.35, TAU + 0.35);                     // zadní půlka prstence za planetou
    HP.zare(g, pcx, pcy, pr * 0.95, pr * 1.45, pl.h, 0.22);               // atmosféra
    HP.koule(g, pcx, pcy, pr, pl.h, pl.c, HP.mix(pl.c, '#000000', 0.6));
    g.save(); g.beginPath(); g.arc(pcx, pcy, pr, 0, TAU); g.clip();       // pruhy plynu a krátery podle typu planety
    g.globalAlpha = 0.16; g.strokeStyle = HP.mix(pl.c, '#000000', 0.35); g.lineWidth = 2.5;
    for (const dy of [-12, -3, 7, 16]) { g.beginPath(); g.ellipse(pcx, pcy + dy, pr * 1.1, 3.2, -0.12, 0, TAU); g.stroke(); }
    g.globalAlpha = 1; g.restore();
    if (pl.ring) prsten(0.35, Math.PI - 0.35);                            // přední půlka prstence
  }
  function paintAnimHD(g, env) {
    const W = env.w, now = env.now;
    g.save();
    hvezdy6(env).forEach(([x, y, base, c, s], i) => {                      // třpyt: jasnější hvězdy občas zablikají křížkem
      if (s < 2 && i % 3) return;
      const tw = Math.sin(now / 600 + i * 1.7);
      if (tw < 0.55) return;
      const a = (tw - 0.55) * 1.6 * base, d = s === 2 ? 3.2 : 2.2;
      g.globalAlpha = a; g.fillStyle = c;
      g.fillRect(x + 0.5 - d, y + 0.25, d * 2, 0.5); g.fillRect(x + 0.25, y + 0.5 - d, 0.5, d * 2);
    });
    const per = 7000, t = (now % per) / per;                               // meteor jednou za 7 s, letí 0,6 s
    if (t < 0.086) {
      const p = t / 0.086, sx = W * (0.15 + 0.5 * ((Math.floor(now / per) * 0.37) % 1)), sy = 18, x = sx + p * 90, y = sy + p * 40;
      const lg = g.createLinearGradient(x - 26, y - 11.5, x, y);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(230,240,255,' + (0.8 * (1 - p)) + ')');
      g.globalAlpha = 1; g.strokeStyle = lg; g.lineWidth = 1; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - 26, y - 11.5); g.lineTo(x, y); g.stroke();
    }
    g.restore();
  }

  const backdrop = {
    /* vesmír horizont nemá; 0.85 = kde začíná podlaha arény z CSS. Krok A sem zkopíroval 0.46 z devítky —
       dnes to nikdo nečte, ale fáze 04 by podle toho vrstvila. */
    horizon: 0.85,
    seed: a => a * 97 + 13,          // PŮVODNÍ seed — jinak se rozložení posune
    fullAnim: true,
    /* Vesmírné pozadí šestky se odjakživa překreslovalo celé každý snímek
       (hvězdy blikají). Obě vrstvy proto volají TÉHOŽ malíře — statická
       s vypnutým blikáním, pohyblivá se zapnutým. Kdyby se rozdělil na
       „opar+planeta staticky, hvězdy pohyblivě“, změnilo by se pořadí
       kreslení (planeta dnes hvězdy překrývá) a pozadí by nebylo shodné. */
    paintStatic(g, env) { paintSky(g, env, false); },
    paintAnim(g, env)   { paintSky(g, env, env.animOK); },
    /* jen v HD režimu jádra (?hd=1); bez nich nebo mimo HD platí původní malíř výše */
    paintStaticHD, paintAnimHD

  };

  /* Neon oblasti = akcent bosse, takže hrdina „chytá" světlo toho,
     proti komu stojí. V kroku A se nepoužije (rim je vypnutý). */
  const AREAS = {
    1: { neon: '#4dc8ff' },
    2: { neon: '#ff8833' },
    3: { neon: '#cc66ff' },
    4: { neon: '#88ccff' },
    5: { neon: '#ff66aa' },
    6: { neon: '#ffd040' },
    7: { neon: '#bb94ff' },
  };

  /* ══ HD kresby (jen za ?hd=1; 19. 12. 2026, stejný postup jako 3.–5. ročník) ══
     Ručně dokreslené mřížky ve 2× jemnějším rozlišení (každá buňka původní kresby = 2 × 2 body): zaoblená
     silueta s obrysem 1 bod, astronaut s hledím a anténou, robotický parťák. Jádro je v HD kreslí ostře v celých bodech displeje;
     kde HD kresba chybí, kreslí ostře původní. Hrdina jen ve znacích, které skiny přebarví (2, 3, 4, A, a)
     nebo pevných; bossové a parťák mají navíc světlý tón `h`. Pózy se odvozují z IDLE0_HD stejně jako
     z IDLE0 (×2): řádky 40–43 jsou shodné (nádech vypouští 42–43), rekvizita ve sloupcích 32–39 a předloktí
     v řádcích 26–27, sloupcích 28–31. Bossové i parťák mají dva různé snímky, proto i dva HD snímky. */
  const padHD = (rows, n, w) => rows.concat(Array(n - rows.length).fill('.'.repeat(w)));
  const W2 = 40;
  const IDLE0_HD = padHD([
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
    'OOGGggGG44444444444444GGGGggGGKKKwwwwK..',
    '.KOO4444444444444444444444gK....KwwwwK..',
    '..OO44444444444444444444444K....KwwwwK..',
    '..OO44AAAAAAAAAAAAAAAA33222GGGGGGwwwwK..',
    '..OO44AAAAAAAAAAAAAAAA33222GGGGGGwwwwK..',
    '..OO44AAeeeeeeeeeeeeAA33222KK..KKwwwwK..',
    '..OO44AAeeeeeeeeeeeeAA33222K....KwwwwK..',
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
    '.....KKKKKKKKKK....KKKKKKKKKK...........'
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
  k2(WINDUP_HD, 26, 27, 'K'); k2(WINDUP_HD, 27, 27, 'K'); k2(WINDUP_HD, 28, 28, '.');
  k2(WINDUP_HD, 3, 26, '_KKKKK'); k2(WINDUP_HD, 4, 26, 'KggggGK'); k2(WINDUP_HD, 5, 26, 'KgKKKGK');
  k2(WINDUP_HD, 6, 26, 'KggggGK'); k2(WINDUP_HD, 7, 26, 'KGKKKGK'); k2(WINDUP_HD, 8, 26, 'KGGGGGK');
  k2(WINDUP_HD, 9, 26, 'KKAAaKK'); k2(WINDUP_HD, 10, 28, 'K332K'); k2(WINDUP_HD, 11, 28, 'K332K');
  k2(WINDUP_HD, 12, 28, 'K332K'); k2(WINDUP_HD, 13, 28, 'K332K'); k2(WINDUP_HD, 14, 28, 'K332K');
  k2(WINDUP_HD, 15, 28, 'K332K'); k2(WINDUP_HD, 16, 28, 'K332K'); k2(WINDUP_HD, 17, 28, 'K332K');
  k2(WINDUP_HD, 18, 30, 'K3332K'); k2(WINDUP_HD, 19, 29, '333K'); k2(WINDUP_HD, 20, 30, '22K');
  k2(WINDUP_HD, 21, 30, 'KK');
  k2(SLASH_HD, 26, 27, 'K'); k2(SLASH_HD, 27, 27, 'K'); k2(SLASH_HD, 28, 28, '.');
  k2(SLASH_HD, 22, 21, '_KKKKK_'); k2(SLASH_HD, 23, 21, 'KggggGK'); k2(SLASH_HD, 24, 21, 'KgKKKGK');
  k2(SLASH_HD, 25, 21, 'KggggGK'); k2(SLASH_HD, 26, 21, 'KGKKKGK'); k2(SLASH_HD, 27, 21, 'KGGGGGK');
  k2(SLASH_HD, 28, 21, '_KKKKK_'); k2(SLASH_HD, 22, 28, 'KK'); k2(SLASH_HD, 23, 27, 'KYK');
  k2(SLASH_HD, 24, 27, 'KYK'); k2(SLASH_HD, 25, 27, 'KYy'); k2(SLASH_HD, 26, 27, 'KYy');
  k2(SLASH_HD, 27, 27, 'KYK'); k2(SLASH_HD, 28, 27, 'KYK'); k2(SLASH_HD, 29, 27, 'KyK');
  k2(SLASH_HD, 30, 28, 'K');
  k2(SHOOT_HD, 26, 27, 'K'); k2(SHOOT_HD, 27, 27, 'K'); k2(SHOOT_HD, 28, 28, '.');
  k2(SHOOT_HD, 24, 26, '_KKKK_'); k2(SHOOT_HD, 25, 26, 'KgggGK'); k2(SHOOT_HD, 26, 26, 'KgKKGK');
  k2(SHOOT_HD, 27, 26, 'KgggGK'); k2(SHOOT_HD, 28, 26, 'KGKKGK'); k2(SHOOT_HD, 29, 26, 'KGGGGK');
  k2(SHOOT_HD, 30, 26, '_KKKK_');
  k2(IDLE0_HD, 25, 27, 'KKKK'); k2(IDLE0_HD, 26, 27, '3333A'); k2(IDLE0_HD, 27, 27, '2222A');
  k2(IDLE0_HD, 28, 27, 'KKKKK'); k2(IDLE0_HD, 23, 31, '_KKKKK_'); k2(IDLE0_HD, 24, 31, 'KggggGK');
  k2(IDLE0_HD, 25, 31, 'KgKKKGK'); k2(IDLE0_HD, 26, 31, 'KggggGK'); k2(IDLE0_HD, 27, 31, 'KGKKKGK');
  k2(IDLE0_HD, 28, 31, 'KGGGGGK'); k2(IDLE0_HD, 29, 31, '_KKKKK_');
  const IDLE1_HD = ['.'.repeat(W2), '.'.repeat(W2)].concat(IDLE0_HD.slice(0, 42)).concat(IDLE0_HD.slice(44));
  const CAST_HD = IDLE0_HD.slice();
  paste2(CAST_HD, 2, 2, 'A'); paste2(CAST_HD, 3, 1, 'AeA'); paste2(CAST_HD, 4, 0, 'AeeeA');
  paste2(CAST_HD, 5, 1, 'AeA'); paste2(CAST_HD, 6, 2, 'A');
  paste2(CAST_HD, 7, 4, 'a'); paste2(CAST_HD, 8, 3, 'aAa'); paste2(CAST_HD, 9, 4, 'a');
  k2(CAST_HD, 10, 1, '_K_K_K_'); k2(CAST_HD, 11, 1, 'KgKgKgK'); k2(CAST_HD, 12, 1, 'KgKgKgK');
  k2(CAST_HD, 13, 1, 'KggggGK'); k2(CAST_HD, 14, 1, 'KGGGGGK'); k2(CAST_HD, 15, 1, 'KKAAaKK');
  k2(CAST_HD, 16, 2, 'K332K'); k2(CAST_HD, 17, 2, 'K332K'); k2(CAST_HD, 18, 2, 'K332K');
  k2(CAST_HD, 19, 2, 'K332K');
  const HIT_HD = IDLE0_HD.map(r => r.replace(/A/g, 'a').replace(/O/g, 'K'));
  const COMPANION_HD = [
padHD([
    '............KKYYKK..........',
    '...........KYYYYYYK.........',
    '.........KKYYYYYYYYKK.......',
    '.......KKhhSYYYYYYShhKK.....',
    '.......KhSSSSSSSSSSSShK.....',
    '.....KKSSSSSSSSSSSSSSSSKK...',
    '.....KhSSSSSSSSSSSSSSSShK...',
    '...KKSSSSSSSSSSSSSSSSSSSSK..',
    '...KhSSSKKCCCCCCCCKKSSSSSK..',
    '..KhSSSSKKCCCCCCCCKKSSSSSK..',
    '..KhSSKKCCCCWWWWCCCCKKSSSK..',
    '..KhSSKKCCCCWWWWCCCCKKSSSK..',
    '..KhSSKKCCCCCCCCCCCCKKSSSK..',
    '..KhSSKKCCCCCCCCCCCCKKSSSK..',
    '..KhSSSSKKCCCCCCCCKKSSSSSK..',
    '...KhSSSKKCCCCCCCCKKSSSSSK..',
    '...KKSSSSSSSSSSSSSSSSSSSSK..',
    '.....KhSSSSSSSSSSSSSSSSsK...',
    '.....KhSSSSSSSSSSSSSSSSKK...',
    '......KhSSSSSSSSSSSSSsK.....',
    '......KKssssssssssSssKK.....',
    '.......KKKsssssssssKK.......',
    '..........KsssssssK.........',
    '..........KssssssK..........',
    '........KKsssssssK..........',
    '........KsssssssK...........',
    '.........KssssssK...........',
    '..........KKKKKK............'
  ], 28, 28),
padHD([
    '............KKkkKK..........',
    '...........KYYkkYYK.........',
    '.........KKYYYYYYYYKK.......',
    '.......KKhhSYYYYYYShhKK.....',
    '.......KhSSSSSSSSSSSShK.....',
    '.....KKSSSSSSSSSSSSSSSSKK...',
    '.....KhSSSSSSSSSSSSSSSShK...',
    '...KKSSSSSSSSSSSSSSSSSSSSK..',
    '...KhSSSKKCCCCCCCCKKSSSSSK..',
    '..KhSSSSKKCCCCCCCCKKSSSSSK..',
    '..KhSSKKCCCCCCWWWWCCKKSSSK..',
    '..KhSSKKCCCCCCWWWWCCKKSSSK..',
    '..KhSSKKCCCCCCCCCCCCKKSSSK..',
    '..KhSSKKCCCCCCCCCCCCKKSSSK..',
    '..KhSSSSKKCCCCCCCCKKSSSSSK..',
    '...KhSSSKKCCCCCCCCKKSSSSSK..',
    '...KKSSSSSSSSSSSSSSSSSSSSK..',
    '.....KhSSSSSSSSSSSSSSSSsK...',
    '.....KhSSSSSSSSSSSSSSSSKK...',
    '......KhSSSSSSSSSSSSSsK.....',
    '......KKsssssssssssssKK.....',
    '.......KKsssssssssKKK.......',
    '.........KsssssssK..........',
    '..........KssssssK..........',
    '..........KsssssssKK........',
    '...........KsssssssK........',
    '...........KssssssK.........',
    '............KKKKKK..........'
  ], 28, 28)];
  const BOSS_HD = {
    1: [
    padHD([
      '................KKKK................',
      '...............KhhhhK...............',
      '...............KhAAAK...............',
      '..............KhAAAAAK..............',
      '..............KaaaaaaK..............',
      '.............KMMaaaaMMK.............',
      '.............KMMMMMMMMK.............',
      '...........KKMMMMMMMMMMKK...........',
      '...........KMMMMMMMMMMMMK...........',
      '.........KKMMMMMMMMMMMMMMKK.........',
      '.........KMMMMMMMMMMMMMMMMK.........',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '.......KMMMMMMMMMMMMMMMMMMMMK.......',
      '......KMMMMMMMMMMMMMMMMMMMMMMK......',
      '......KMMMKKAAAAAAAAAAAAKKMMMK......',
      '......KMMMKKAAAAAAAAAAAAKKMMMK......',
      '......KMMMKKAAAAWWWWAAAAKKMMMK......',
      '......KMMMKKAAAAWWWWAAAAKKMMMK......',
      '......KMMMKKAAAAAAAAAAAAKKMMMK......',
      '......KMMMKKAAAAAAAAAAAAKKMMMK......',
      '......KMMMMMMMMMMMMMMMMMMMMMMK......',
      '......KMMMMMMMMMMMMMMMMMMMMMMK......',
      '......KmmmMMMMMMMMMMMMMMMMmmmK......',
      '.....KKmmmMMMMMMMMMMMMMMMMmmmKK.....',
      '.....KKKKKKKKKKKKKKKKKKKKKKKKKK.....',
      '....KKMMKKKKKKKKKKKKKKKKKKKKMMKK....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '...KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMMMK...',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMMMAAaaKKMMMMMMMMKKaaAAMMMMMK..',
      '..KMMMMMAAaaKKMMMMMMMMKKaaAAMMMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK..',
      '..KMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK..',
      '..KMMMmmMMMMMMMMMMMMMMMMMMMMmmMMMK..',
      '..KMMMmmMMMMMMMMMMMMMMMMMMMMmmMMMK..',
      '..KMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK..',
      '...KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '...KKMMMKKMMMMMMMMMMMMMMMMKKMMMKK...',
      '.....KKKKKKKKKKKKKKKKKKKKKKKKKK.....',
      '.....KKMMMMKK..........KKMMMMKK.....',
      '......KMMMMK............KMMMMK......',
      '......KmmmmK............KmmmmK......',
      '.....KKmmmmK............KmmmmKK.....',
      '.....KKKmmKK............KKmmKKK.....',
      '.....KKKKKKK............KKKKKKK.....'
    ], 48, 36),
padHD([
      '................KKKK................',
      '...............KaaaaK...............',
      '...............KaaaaK...............',
      '..............KaaaaaaK..............',
      '..............KhAAAAAK..............',
      '.............KMMAAAAMMK.............',
      '.............KMMMMMMMMK.............',
      '...........KKMMMMMMMMMMKK...........',
      '...........KMMMMMMMMMMMMK...........',
      '.........KKMMMMMMMMMMMMMMKK.........',
      '.........KMMMMMMMMMMMMMMMMK.........',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '.......KMMMMMMMMMMMMMMMMMMMMK.......',
      '......KMMMMMMMMMMMMMMMMMMMMMMK......',
      '......KMMMKKAAAAAAAAAAAAKKMMMK......',
      '......KMMMKKAAAAAAAAAAAAKKMMMK......',
      '......KMMMKKAAAAAAAAWWWWKKMMMK......',
      '......KMMMKKAAAAAAAAWWWWKKMMMK......',
      '......KMMMKKAAAAAAAAAAAAKKMMMK......',
      '......KMMMKKAAAAAAAAAAAAKKMMMK......',
      '......KMMMMMMMMMMMMMMMMMMMMMMK......',
      '......KMMMMMMMMMMMMMMMMMMMMMMK......',
      '......KmmmMMMMMMMMMMMMMMMMmmmK......',
      '.....KKmmmMMMMMMMMMMMMMMMMmmmKK.....',
      '.....KKKKKKKKKKKKKKKKKKKKKKKKKK.....',
      '....KKMMKKKKKKKKKKKKKKKKKKKKMMKK....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '...KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMMMK...',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMMMAAaaKKMMMMMMMMKKaaAAMMMMMK..',
      '..KMMMMMAAaaKKMMMMMMMMKKaaAAMMMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK..',
      '..KMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK..',
      '..KMMMmmMMMMMMMMMMMMMMMMMMMMmmMMMK..',
      '..KMMMmmMMMMMMMMMMMMMMMMMMMMmmMMMK..',
      '..KMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK..',
      '...KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '...KKMMMKKMMMMMMMMMMMMMMMMKKMMMKK...',
      '.....KKKKKKKKKKKKKKKKKKKKKKKKKK.....',
      '.....KKmmmmKK..........KKmmmmKK.....',
      '......KmmmmK............KmmmmK......',
      '......KMMMMK............KMMMMK......',
      '.....KKMMMMK............KMMMMKK.....',
      '.....KKKMMKK............KKMMKKK.....',
      '.....KKKKKKK............KKKKKKK.....'
    ], 48, 36)],
    2: [
    padHD([
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '.............KKKKKKKKKK.............',
      '...........KKMMMMMMMMMMKK...........',
      '.........KKMMMMMMMMMMMMMMKK.........',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '.......KMMMMMMMMMMMMMMMMMMMMK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.....KMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '....KMMMMMWWWWMMMMMMMMWWWWMMMMMK....',
      '....KMMMMMWWWWMMMMMMMMWWWWMMMMMK....',
      '....KMMMMMWWAAMMMMMMMMWWAAMMMMMK....',
      '....KMMMMMWWAAMMMMMMMMWWAAMMMMMK....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '...KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '...KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '.KKMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMKK.',
      'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
      'KKAAKKKKKKKKKKKKKKKKKKKKKKKKKKKKAAKK',
      'KhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAK',
      'KhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAK',
      'KKAAKKKKKKKKKKKKKKKKKKKKKKKKKKKKAAKK',
      'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
      '.KKMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMKK.',
      '...KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '...KMMMMMMMMKKMMMMMMMMKKMMMMMMMMK...',
      '....KMMMMMMMKKMMMMMMMMKKMMMMMMMK....',
      '....KMMMMMMMKKKKKKKKKKKKMMMMMMMK....',
      '.....KMMMMMMKKKKKKKKKKKKMMMMMMK.....',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.......KMMMMMMMMMMMMMMMMMMMMK.......',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '.........KKMMMMMMMMMMMMMMKK.........',
      '...........KKMMMMMMMMMMKK...........',
      '.............KKKKKKKKKK.............'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '.............KKKKKKKKKK.............',
      '...........KKMMMMMMMMMMKK...........',
      '.........KKMMMMMMMMMMMMMMKK.........',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '.......KMMMMMMMMMMMMMMMMMMMMK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.....KMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '....KMMMMMWWWWMMMMMMMMWWWWMMMMMK....',
      '....KMMMMMWWWWMMMMMMMMWWWWMMMMMK....',
      '....KMMMMMAAWWMMMMMMMMAAWWMMMMMK....',
      '....KMMMMMAAWWMMMMMMMMAAWWMMMMMK....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '...KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '...KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '.KKMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMKK.',
      'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
      'KKaaKKKKKKKKKKKKKKKKKKKKKKKKKKKKAAKK',
      'KaaaAAaaAAaaAAaaAAaaAAaaAAaaAAaaAAAK',
      'KaaaAAaaAAaaAAaaAAaaAAaaAAaaAAaaAAAK',
      'KKaaKKKKKKKKKKKKKKKKKKKKKKKKKKKKAAKK',
      'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
      '.KKMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMKK.',
      '...KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '...KMMMMMMMMKKMMMMMMMMKKMMMMMMMMK...',
      '....KMMMMMMMKKMMMMMMMMKKMMMMMMMK....',
      '....KMMMMMMMKKKKKKKKKKKKMMMMMMMK....',
      '.....KMMMMMMKKKKKKKKKKKKMMMMMMK.....',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.......KMMMMMMMMMMMMMMMMMMMMK.......',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '.........KKMMMMMMMMMMMMMMKK.........',
      '...........KKMMMMMMMMMMKK...........',
      '.............KKKKKKKKKK.............'
    ], 48, 36)],
    3: [
    padHD([
      '....................................',
      '....................................',
      '...........KKKKKKKKKK...............',
      '.........KKMMMMMMMMMMKK.............',
      '.......KKMMMMMMMMMMMMMMKK...........',
      '.....KKMMMMMMMMMMMMMMMMMMKK.........',
      '.....KMMMMMMMMmmMMMMMMMMMMK.........',
      '...KKMMMMMMMMMmmMMMMMMMMMMMKK.......',
      '...KMMMMmmMMMMMMMMMMMMmmMMMMK.......',
      '..KMMMMMmmMMMMMMMMMMMMmmMMMMMK......',
      '..KMMMMMMMMMMMMMMMMMMMMMMMMMMK......',
      '.KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      'KMMMMMKKAAAAKKMMMMKKAAAAKKMMMMK.....',
      'KMMMMMKKAAAAKKMMMMKKAAAAKKMMMMMK....',
      'KMMMMMKKAAAAKKMMMMKKAAAAKKMMMMMK....',
      'KMMMMMKKAAAAKKMMMMKKAAAAKKMMMMMK....',
      'KMMMMMMMMMMMMMmmmmMMMMMMMMMMMMMK....',
      'KMMMMMMMMMMMMMmmmmMMMMMMMMMMMMMK....',
      'KMMMmmMMMMMMMMMMMMMMMMMMMMmmMMMK....',
      'KMMMmmMMMMMMMMMMMMMMMMMMMMmmMMMK....',
      '.KMMMMMMMMMMKKAAAAAAAAKKMMMMMMMK....',
      '..KMMMMMMMMMKKAAAAAAAAKKMMMMMMMK....',
      '..KMMMMMMMMMKKAAAAAAAAKKMMMMMMMK....',
      '..KMMMMMMMMMKKAAAAAAAAKKMMMMMMMK....',
      '..KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '..KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '..KMMMmmMMMMMMMMMMMMMMMMMMMMMMMK....',
      '...KMMmmMMMMMMMMMMMMMMMMMMMMMMK.....',
      '...KMMMMMMMMMMmmMMMMMMMMMMMMMMK.....',
      '....KMMMMMMMMMmmMMMMMMMMMMMMMK......',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMK......',
      '.....KMMMMMMMMMMMMMMMMMMMMMMK.......',
      '.....KMMMMMMMMMMMMMMMMMMMMMMK.......',
      '......KMMMMMMMMMMMMMMMMMMMMK........',
      '......KMMMMMmmMMMMMMMMMMMMMK........',
      '.......KMMMMmmMMMMMMMMMMMMK.........',
      '.......KMMMMMMMMMMMMMMMMMMK.........',
      '........KMMMMMMMMMMMMMMMMK..........',
      '........KKMMMMMMMMMMMMMMKK..........',
      '.........KKKKKKKKKKKKKKKK...........'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '...........KKKKKKKKKK...............',
      '.........KKMMMMMMMMMMKK.............',
      '.......KKMMMMMMMMMMMMMMKK...........',
      '.....KKMMMMMMMMMMMMMMMMMMKK.........',
      '.....KMMMMMMMMmmMMMMMMMMMMK.........',
      '...KKMMMMMMMMMmmMMMMMMMMMMMKK.......',
      '...KMMMMmmMMMMMMMMMMMMmmMMMMK.......',
      '..KMMMMMmmMMMMMMMMMMMMmmMMMMMK......',
      '..KMMMMMMMMMMMMMMMMMMMMMMMMMMK......',
      '.KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      'KMMMMMKKaaaaKKMMMMKKaaaaKKMMMMK.....',
      'KMMMMMKKaaaaKKMMMMKKaaaaKKMMMMMK....',
      'KMMMMMKKaaaaKKMMMMKKaaaaKKMMMMMK....',
      'KMMMMMKKaaaaKKMMMMKKaaaaKKMMMMMK....',
      'KMMMMMMMMMMMMMmmmmMMMMMMMMMMMMMK....',
      'KMMMMMMMMMMMMMmmmmMMMMMMMMMMMMMK....',
      'KMMMmmMMMMMMMMMMMMMMMMMMMMmmMMMK....',
      'KMMMmmMMMMMMMMMMMMMMMMMMMMmmMMMK....',
      '.KMMMMMMMMMMKKaaaaaaaaKKMMMMMMMK....',
      '..KMMMMMMMMMKKaaaaaaaaKKMMMMMMMK....',
      '..KMMMMMMMMMKKaaaaaaaaKKMMMMMMMK....',
      '..KMMMMMMMMMKKaaaaaaaaKKMMMMMMMK....',
      '..KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '..KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '..KMMMmmMMMMMMMMMMMMMMMMMMMMMMMK....',
      '...KMMmmMMMMMMMMMMMMMMMMMMMMMMK.....',
      '...KMMMMMMMMMMmmMMMMMMMMMMMMMMK.....',
      '....KMMMMMMMMMmmMMMMMMMMMMMMMK......',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMK......',
      '.....KMMMMMMMMMMMMMMMMMMMMMMK.......',
      '.....KMMMMMMMMMMMMMMMMMMMMMMK.......',
      '......KMMMMMMMMMMMMMMMMMMMMK........',
      '......KMMMMMmmMMMMMMMMMMMMMK........',
      '.......KMMMMmmMMMMMMMMMMMMK.........',
      '.......KMMMMMMMMMMMMMMMMMMK.........',
      '........KMMMMMMMMMMMMMMMMK..........',
      '........KKMMMMMMMMMMMMMMKK..........',
      '.........KKKKKKKKKKKKKKKK...........'
    ], 48, 36)],
    4: [
    padHD([
      '............KKKKKKKKKKKK............',
      '...........KhhhhhhhhhhhhK...........',
      '.........KKhAAAAAAAAAAAAhKK.........',
      '.......KKhhAAAAAAAAAAAAAAhhKK.......',
      '.......KhAAAaaaaaaaaaaaaAAAhK.......',
      '.....KKAAAAAaaaaaaaaaaaaAAAAAKK.....',
      '.....KhAaaaaaaaaaaaaaaaaaaaaAhK.....',
      '...KKAAAaaaaaaaaaaaaaaaaaaaaAAAKK...',
      '...KhAaaaaaaaaaaaaaaaaaaaaaaaaAhK...',
      '..KhAAaaaaaaaaaaaaaaaaaaaaaaaaAAAK..',
      '..KhAAaaWWKKaaaaaaaaKKWWaaaaaaAAAK..',
      '..KhAAaaWWKKaaaaaaaaKKWWaaaaaaAAAK..',
      '..KhAAaaaaKKKKaaaaaaaaKKKKaaaaAAAK..',
      '..KhAAaaaaKKKKaaaaaaaaKKKKaaaaAAAK..',
      '..KhAAaaaaaaaaaaWWKKaaaaaaaaaaAAAK..',
      '..KhAAaaaaaaaaaaWWKKaaaaaaaaaaAAAK..',
      '..KhAAaaaaaaaaaaKKKKaaaaaaaaaaAAAK..',
      '..KhAAaaaaaaaaaaKKKKaaaaaaaaaaAAAK..',
      '..KhAAaaaaaaaaaaaaaaaaaaaaaaaaAAAK..',
      '..KhAAaaaaaaaaaaaaaaaaaaaaaaaaAAAK..',
      '..KhAAaaaaaaaaaaaaaaaaaaaaaaaaAAAK..',
      '...KhAaaaaaaaaaaaaaaaaaaaaaaaaAAK...',
      '...KhAAAaaaaaaaaaaaaaaaaaaaaAAAAK...',
      '....KhAAaaaaaaaaaaaaaaaaaaaaAAAK....',
      '....KhAAaaaMAAaaaaaaaaaAMMaaAAAK....',
      '....KhAAaaKKMAaaaaaaaaaMKKaaAAAK....',
      '....KhAAaK..KhAAaaaaAAAK..KhAAAK....',
      '....KhAAAK...KhAaaaaAMK...KhAAAK....',
      '....KhAAAK...KhAAAAAAKK...KhAMMK....',
      '.....KhAK.....KhAAAAK.....KhMKK.....',
      '.....KhMK.....KhAAAAK.....KKK.......',
      '......KK......KhAAAK......KK........',
      '..............KhAAAK................',
      '...............KhAK.................',
      '...............KhMK.................',
      '................KK..................'
    ], 48, 36),
padHD([
      '............KKKKKKKKKKKK............',
      '...........KhhhhhhhhhhhhK...........',
      '.........KKhAAAAAAAAAAAAhKK.........',
      '.......KKhhAAAAAAAAAAAAAAhhKK.......',
      '.......KhAAAaaaaaaaaaaaaAAAhK.......',
      '.....KKAAAAAaaaaaaaaaaaaAAAAAKK.....',
      '.....KhAaaaaaaaaaaaaaaaaaaaaAhK.....',
      '...KKAAAaaaaaaaaaaaaaaaaaaaaAAAKK...',
      '...KhAaaaaaaaaaaaaaaaaaaaaaaaaAhK...',
      '..KhAAaaaaaaaaaaaaaaaaaaaaaaaaAAAK..',
      '..KhAAaaKKWWaaaaaaaaWWKKaaaaaaAAAK..',
      '..KhAAaaKKWWaaaaaaaaWWKKaaaaaaAAAK..',
      '..KhAAaaaaKKKKaaaaaaaaKKKKaaaaAAAK..',
      '..KhAAaaaaKKKKaaaaaaaaKKKKaaaaAAAK..',
      '..KhAAaaaaaaaaaaWWKKaaaaaaaaaaAAAK..',
      '..KhAAaaaaaaaaaaWWKKaaaaaaaaaaAAAK..',
      '..KhAAaaaaaaaaaaKKKKaaaaaaaaaaAAAK..',
      '..KhAAaaaaaaaaaaKKKKaaaaaaaaaaAAAK..',
      '..KhAAaaaaaaaaaaaaaaaaaaaaaaaaAAAK..',
      '..KhAAaaaaaaaaaaaaaaaaaaaaaaaaAAAK..',
      '..KhAAaaaaaaaaaaaaaaaaaaaaaaaaAAAK..',
      '...KhAaaaaaaaaaaaaaaaaaaaaaaaaAAK...',
      '...KhAAAaaaaaaaaaaaaaaaaaaaaAAAAK...',
      '....KhAAaaaaaaaaaaaaaaaaaaaaAAAK....',
      '....KhAAaaaMAAaaaaaaaaaAMMaaAAAK....',
      '....KhAAaaKKMAaaaaaaaaaMKKaaAAAK....',
      '....KhAAaK..KhAAaaaaAAMK..KhAAAK....',
      '.....KhAAK...KhAaaaaAMK...KhAMK.....',
      '.....KKAAAKK..KhAAAAAK...KhMMKK.....',
      '.......KhAhK..KhAAAAK...KhMKK.......',
      '.......KhMK...KhAAAAK...KKK.........',
      '........KK....KhAAAK....KK..........',
      '..............KhAAAK................',
      '...............KhAK.................',
      '...............KhMK.................',
      '................KK..................'
    ], 48, 36)],
    5: [
    padHD([
      '..............KKKKKKKKKKKK..........',
      '.............KMMMMMMMMMMMMK.........',
      '...........KKMMMMMMMMMMMMMK.........',
      '.........KKMMMMMMMMMMMMMMMMK........',
      '.........KMMMMMMMMMMMMMMMMKK........',
      '.......KKMMMMMMMMMMMMMMKKKK.........',
      '.......KMMMMMMMMMMMMMKK.............',
      '.....KKMMMMMMMMMMMMKK...............',
      '.....KMMMMMMMMMMMMK.........KK......',
      '....KMMMMMMMMMMMMK.........KhhK.....',
      '....KMMMMMWWKKMMMK.........KhAK.....',
      '...KMMMMMMWWKKMMMK.......KKAAAAKK...',
      '...KMMMMMMKKKKMMMK......KhhAAAAhhK..',
      '..KMMMMMMMKKKKMMMK......KhMAAAAMMK..',
      '..KMMMMMMMMMMMMMMK.......KKAAAAKK...',
      '..KMMMMMMMMMMMMMMK.........KhAK.....',
      '..KMMMMMMMMMMMMMMK.........KhMK.....',
      '..KMMMMMMMMMMMMMMMK.........KK......',
      '..KMMMMMMMMMMMMMMMK.................',
      '..KMMMMMMMMMMMMMMMMK................',
      '..KMMMMMMMMMMMMMMMMK................',
      '...KMMMMMMMMMMMMMMMK................',
      '...KMMMMMMMMMMMMMMMK................',
      '....KMMMMMMMMMMMMMMMK...............',
      '....KMMMMMMMMMMMMMMMMKK.............',
      '.....KMMMMMMMMMMMMMMMMMKK...........',
      '.....KKMMMMMMMMMMMMMMMMMMKK.........',
      '.......KMMMMMMMMMMMMMMMMMMKK........',
      '.......KKMMMMMMMMMMMMMMMMMMK........',
      '.........KMMMMMMMMMMMMMMMMK.........',
      '.........KKMMMMMMMMMMMMMMKK.........',
      '...........KKMMMMMMMMMMMK...........',
      '.............KKMMMMMMMMKK...........',
      '...............KKKKKKKK.............'
    ], 48, 36),
padHD([
      '..............KKKKKKKKKKKK..........',
      '.............KMMMMMMMMMMMMK.........',
      '...........KKMMMMMMMMMMMMMK.........',
      '.........KKMMMMMMMMMMMMMMMMK........',
      '.........KMMMMMMMMMMMMMMMMKK........',
      '.......KKMMMMMMMMMMMMMMKKKK.........',
      '.......KMMMMMMMMMMMMMKK.............',
      '.....KKMMMMMMMMMMMMKK...............',
      '.....KMMMMMMMMMMMMK.................',
      '....KMMMMMMMMMMMMK..................',
      '....KMMMMMKKWWMMMK........KK........',
      '...KMMMMMMKKWWMMMK.......KKKK.......',
      '...KMMMMMMKKKKMMMK......KKWWKK......',
      '..KMMMMMMMKKKKMMMK......KKWWKK......',
      '..KMMMMMMMMMMMMMMK.......KKK........',
      '..KMMMMMMMMMMMMMMK........KK........',
      '..KMMMMMMMMMMMMMMK.........KKK......',
      '..KMMMMMMMMMMMMMMMK.........KK......',
      '..KMMMMMMMMMMMMMMMK.................',
      '..KMMMMMMMMMMMMMMMMK................',
      '..KMMMMMMMMMMMMMMMMK................',
      '...KMMMMMMMMMMMMMMMK................',
      '...KMMMMMMMMMMMMMMMK................',
      '....KMMMMMMMMMMMMMMMK...............',
      '....KMMMMMMMMMMMMMMMMKK.............',
      '.....KMMMMMMMMMMMMMMMMMKK...........',
      '.....KKMMMMMMMMMMMMMMMMMMKK.........',
      '.......KMMMMMMMMMMMMMMMMMMKK........',
      '.......KKMMMMMMMMMMMMMMMMMMK........',
      '.........KMMMMMMMMMMMMMMMMK.........',
      '.........KKMMMMMMMMMMMMMMKK.........',
      '...........KKMMMMMMMMMMMK...........',
      '.............KKMMMMMMMMKK...........',
      '...............KKKKKKKK.............'
    ], 48, 36)],
    6: [
    padHD([
      '....................................',
      '....................................',
      '.......KKKKKKKKKKKKKKKKKKKKKK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.....KMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMMMKK...',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMMMK...',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMAAKKWWWWKKKKKKKKWWWWKKAAMMMK..',
      '..KMMMAAKKWWWWKKKKKKKKWWWWKKAAMMMK..',
      '..KMMMAAKKWWAAKKKKKKKKWWAAKKAAMMMK..',
      '..KMMMAAKKWWAAKKKKKKKKWWAAKKAAMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMAAKKAAAAAAAAAAAAAAAAKKAAMMMK..',
      '..KMMMAAKKAAAAAAAAAAAAAAAAKKAAMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMAAKKAAAAKKKKKKKKAAAAKKAAMMMK..',
      '..KMMMAAKKAAAAKKKKKKKKAAAAKKAAMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMMMK...',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMMMKK...',
      '.....KMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '.....KKMMMKKMMMMMMMMMMMMKKMMMKK.....',
      '.......KKKKKKKKKKKKKKKKKKKKKK.......',
      '.......KKMMMMKK......KKMMMMKK.......',
      '........KMMMMK........KMMMMK........',
      '........KmmmmK........KmmmmK........',
      '.......KKmmmmK........KmmmmKK.......',
      '......KKKKmmKK........KKmmKKKK......',
      '......KKKKKKK..........KKKKKKK......'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '.......KKKKKKKKKKKKKKKKKKKKKK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.....KMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMMMKK...',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMMMK...',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMAAKKWWAAKKKKKKKKWWAAKKAAMMMK..',
      '..KMMMAAKKWWAAKKKKKKKKWWAAKKAAMMMK..',
      '..KMMMAAKKWWWWKKKKKKKKWWWWKKAAMMMK..',
      '..KMMMAAKKWWWWKKKKKKKKWWWWKKAAMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMAAKKAAAAAAAAAAAAAAAAKKAAMMMK..',
      '..KMMMAAKKAAAAAAAAAAAAAAAAKKAAMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMAAKKAAAAKKKKKKKKAAAAKKAAMMMK..',
      '..KMMMAAKKAAAAKKKKKKKKAAAAKKAAMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMAAKKKKKKKKKKKKKKKKKKKKAAMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMMMK...',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMMMKK...',
      '.....KMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '.....KKMMMKKMMMMMMMMMMMMKKMMMKK.....',
      '.......KKKKKKKKKKKKKKKKKKKKKK.......',
      '.......KKMMMMKK......KKMMMMKK.......',
      '........KMMMMK........KMMMMK........',
      '........KmmmmK........KmmmmK........',
      '.......KKmmmmK........KmmmmKK.......',
      '......KKKKmmKK........KKmmKKKK......',
      '......KKKKKKK..........KKKKKKK......'
    ], 48, 36)],
    7: [
    padHD([
      '..............KKKKKKKK..............',
      '.............KhhhhhhhhK.............',
      '............KKhAAAAAAAK.............',
      '...........KKKAAAAAAAAAKK...........',
      '...........KhAWWWWKKAAAhK...........',
      '..........KhAAWWWWKKAAAAAK..........',
      '..........KhAAAAAAAAAAAAAK..........',
      '.........KKAAAAAAAAAAAAAAKK.........',
      '.........KKAAAAAAAAAAAAAAKK.........',
      '.......KKMMMAAAAAAAAAAAAMMMKK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMMMKK...',
      '...KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '.KKMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMKK.',
      'KMMMmmAAKKMMmmAAKKMMmmAAKKMMmmAAAKKK',
      'KMMMmmAAKKMMmmAAKKMMmmAAKKMMmmAAMMKK',
      'KMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK',
      'KMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK',
      'KMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK',
      'KMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK',
      '.KKmmmmmMMMMMMMMMMMMMMMMMMMMmmmmMKK.',
      '...KmmmmMMMMMMMMMMMMMMMMMMMMmmmmK...',
      '...KKmmmMMKKMMMMMMMMMMMMKKMMmmmKK...',
      '.....KKKKKKKKKKKKKKKKKKKKKKKKKK.....',
      '.......KKAAAAK........KhAAAKK.......',
      '.........KhAaK........KaAMK.........',
      '.........KKaaaKK....KKaaAKK.........',
      '...........KaaaK....KaaaK...........',
      '...........KaaK......KaaK...........',
      '............KK........KK............'
    ], 48, 36),
padHD([
      '..............KKKKKKKK..............',
      '.............KhhhhhhhhK.............',
      '.............KhAAAAAAAKK............',
      '...........KKAAAAAAAAAKKK...........',
      '...........KhAAAKKWWWWAhK...........',
      '..........KhAAAAKKWWWWAAAK..........',
      '..........KhAAAAAAAAAAAAAK..........',
      '.........KKAAAAAAAAAAAAAAKK.........',
      '.........KKAAAAAAAAAAAAAAKK.........',
      '.......KKMMMAAAAAAAAAAAAMMMKK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMMMKK...',
      '...KMMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '.KKAMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK..',
      'KhhAKKMMmmAAKKMMmmAAKKMMmmAAKKMMMK..',
      'KhAAKKMMmmAAKKMMmmAAKKMMmmAAKKMMMMK.',
      'KMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK',
      'KMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK',
      'KMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK',
      'KMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK',
      '.KKmmmmmMMMMMMMMMMMMMMMMMMMMmmmmMKK.',
      '...KmmmmMMMMMMMMMMMMMMMMMMMMmmmmK...',
      '...KKmmmMMMMKKMMMMMMMMKKMMMMmmmKK...',
      '.....KKKKKKKKKKKKKKKKKKKKKKKKKK.....',
      '..........KhAAAKK..KKAAAAK..........',
      '..........KaAMK......KhAaK..........',
      '........KKaaAKK......KKaaaKK........',
      '........KaaaK..........KaaaK........',
      '.........KaaK..........KaaK.........',
      '..........KK............KK..........'
    ], 48, 36)]
  };

  const WORLD6 = {
    id: 6,
    theme: 'Vesmírná expedice',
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
    /* dx 96 = staré hp.x + 18*SCALE + 6. Bez toho parťák uskočí o 10 px
       doleva, protože výchozí (18−2)*5+6 dá 86. */
    /* `jet` = iontový pohon sondy (dva čtverečky pod trupem, střídavě
       studený/horký podle tick%2). Bez něj se sonda kreslí, ale plamínky
       zmizí — a pod reduced-motion se to NEPOZNÁ, protože se stejně
       nekreslí. Odhaleno až srovnáním animované vrstvy se zmrazeným časem. */
    ally: { scale: 4, dy: 34, pal: PAL_COM, grids: COMPANION, hd: COMPANION_HD,
            jet: { hot: '#4dc8ff', cold: '#1a6a8a', at: [[5, 13], [6, 13]] } },
    /* 5, NE 7 — všech 7 bossů má 24 řádků, starý engine je kreslil
       měřítkem 5 a BSCALE = 7 je mrtvá konstanta. NEOPRAVOVAT. */
    bosses: { scale: 5, pals: BOSS_PALS, common: COMMON, grids: BOSS_SPRITES, hd: BOSS_HD },
    areas: AREAS,
    backdrop: backdrop
  };

  window.RPGSpriteWorld6 = WORLD6;
  if (window.RPGSpriteCore) window.RPGSprites6 = window.RPGSpriteCore.create(WORLD6);
})();
