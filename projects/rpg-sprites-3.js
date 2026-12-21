/* ════════════════════════════════════════════════════════════════════
   rpg-sprites-3.js — svět 3. ročníku pro rpg-sprite-core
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
  // Hrdina — lesní průzkumník v zelené kápi (J=zelená tunika, G=hnědý opasek, Y=zlatá spona)
  /* ══ paleta ══
     Ramp 1–4 jsou tokeny --g3-ramp1..4 z fáze 00 beze změny.
     Akcentová dvojice je u 1. stupně o KROK SVĚTLEJI než u 2. stupně:
       A = --g3-rim (#a9f08a), a = --g3-accent (#6fc24a)
     (2. stupeň má A = accent, a = dark — proti #233856 by to u mladších
     dětí bylo zbytečně na hraně, viz README, sekce Kontrast.)
     Znak 'e' = --g3-light (v IDLE0 se nepoužívá — tvář je
     ramp 4 s tmavýma očima; 'e' drží paletu úplnou pro skiny a pózy). Znak 'O' = rim light — v paletě NENÍ,
     barvu dodává jádro z neonu oblasti. */
  const PAL_HERO = {
    K: '#05070c',
    1: '#10240f', 2: '#1e4520', 3: '#2f6b33', 4: '#5da85c',
    A: '#a9f08a', a: '#6fc24a', e: '#d8ffcf',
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
     Sloupce 0–15 tělo, 16–19 rekvizita (listová hůlka, tyč sahá k rameni).
     Řádek 13, sloupce 14–15 je PŘEDLOKTÍ, které rekvizitu drží —
     bez něj se vznáší vedle těla. Drží se v jednom bodě, ne po celé délce. */
  const IDLE0 = [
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

  /* Dech vypouští ZDVOJENÝ řádek 18 (je shodný s 17 včetně sloupců hůlky)
     a zbytek posune o pixel níž. Nohy zůstávají na místě ⇒ nejnižší
     pokreslený řádek je u OBOU snímků 27, chodidla neposkakují a kontaktní
     stín se neodlepí. */
  const IDLE1 = ['.'.repeat(W)].concat(IDLE0.slice(0, 18)).concat(IDLE0.slice(19));

  const WINDUP = stripProp(IDLE0.slice());
  paste(WINDUP, 2, 12, 'KWWWWWK'); paste(WINDUP, 3, 13, 'KwWWWK'); paste(WINDUP, 4, 15, 'KYYK');

  const SLASH = stripProp(IDLE0.slice());
  paste(SLASH, 12, 13, 'KWWWWWK'); paste(SLASH, 13, 13, 'KwWWWwK');

  const CAST = IDLE0.slice();
  paste(CAST, 1, 0, 'AA'); paste(CAST, 2, 0, 'AAA'); paste(CAST, 3, 0, 'aAa'); paste(CAST, 4, 0, '.A.');

  const SHOOT = stripProp(IDLE0.slice());
  paste(SHOOT, 13, 13, 'KGGWWA'); paste(SHOOT, 14, 13, 'KKK');

  const HIT = IDLE0.map(r => r.replace(/A/g, 'a').replace(/O/g, 'K'));

  const PAL_COM = { K:'#0a0c12', S:'#8a5a2e', h:'#b39477', s:'#5e3f18', C:'#e8c878', Y:'#ffb030', W:'#f4f0e0' };
  const COMPANION = [[
    '..K......K....',
    '..KSK..KSK....',
    '...KSSSSSSK...',
    '..KSSSSSSSSK..',
    '..KWWKSSKWWK..',
    '..KWKKSSKKWK..',
    '..KSSKYYKSSK..',
    '..KSCCCCCCSK..',
    '..KSCCCCCCSK..',
    '..KSSCCCCSSK..',
    '..KSSSSSSSSK..',
    '...KsKKKKsK...',
    '...KK....KK...',
    '..............'
  ],[
    '..K......K....',
    '..KSK..KSK....',
    '...KSSSSSSK...',
    '..KSSSSSSSSK..',
    '..KWWKSSKWWK..',
    '..KWKKSSKKWK..',
    '..KSSKYYKSSK..',
    '.KSSCCCCCCSSK.',
    '.KSSCCCCCCSSK.',
    '..KSSCCCCSSK..',
    '..KSSSSSSSSK..',
    '...KsKKKKsK...',
    '...KK....KK...',
    '..............'
  ]];

  /* ── bossové: 7 oblastí, lesní/kouzelná témata ── */
  const BOSS_PALS = {
    1:{A:'#6ab83a',h:'#9ed17f',a:'#3a7a1f',M:'#58a430',m:'#356b1a'},  // zelený brouk strážce — listově zelený
    2:{A:'#e05544',h:'#eb9085',a:'#a02e22',M:'#cc4433',m:'#8a2218'},  // muchomůrka — červená s puntíky
    3:{A:'#ff9133',h:'#ffb87a',a:'#b85618',M:'#e87a22',m:'#9c4a12'},  // lstivá liška — oranžová
    4:{A:'#c2843e',h:'#d7af82',a:'#7e4f20',M:'#a86c2e',m:'#6a4015'},  // jezevec/lasička — teplá hnědá
    5:{A:'#7aab4a',h:'#a9c889',a:'#46692a',M:'#689a3a',m:'#3e5e24'},  // lesní duch (ent) — mechově zelený
    6:{A:'#d2aa52',h:'#e2c88f',a:'#8a6c2c',M:'#bc9440',m:'#705626'},  // sova strážkyně — žlutohnědá
    7:{A:'#94a0b4',h:'#b9c1ce',a:'#54606f',M:'#7c8898',m:'#444e5a'}   // šedý vlk — břidlicově šedý
  };
  const COMMON = { K:'#0a0c12', W:'#e8ecf5', R:'#ff3355' };

  const BOSS_SPRITES = {
    /* zelený brouk strážce */
    1: [[
      '...K..........K...',
      '....K........K....',
      '....KK......KK....',
      '.....KAAAAAAK.....',
      '....KAAWWWWAAK....',
      '....KAWKWWKWAK....',
      '....KAAWWWWAAK....',
      '...KKAAAAAAAAKK...',
      '..KMAAAAAAAAAAMK..',
      '.KMMAAAAAAAAAAMMK.',
      '.KMAAAAKKKKAAAAMK.',
      '.KMAAAAKKKKAAAAMK.',
      '.KMAAAAKKKKAAAAMK.',
      '.KMMAAAAAAAAAAMMK.',
      '..KMMAAAAAAAAMMK..',
      '...KKMMMMMMMMKK...',
      '..KK.K.K..K.K.KK..',
      '..K..K.K..K.K..K..',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '...K..........K...',
      '....K........K....',
      '....KK......KK....',
      '.....KAAAAAAK.....',
      '....KAAWWWWAAK....',
      '....KAWKWWKWAK....',
      '....KAAWWWWAAK....',
      '...KKAAAAAAAAKK...',
      '..KMAAAAAAAAAAMK..',
      '.KMMAAAAAAAAAAMMK.',
      '.KMAAAAKKKKAAAAMK.',
      '.KMAAAAKKKKAAAAMK.',
      '.KMAAAAKKKKAAAAMK.',
      '.KMMAAAAAAAAAAMMK.',
      '..KMMAAAAAAAAMMK..',
      '...KKMMMMMMMMKK...',
      '..KK.K.K..K.K.KK..',
      '..K..K.K..K.K..K..',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    /* muchomůrka */
    2: [[
      '..................',
      '....KKKKKKKKKK....',
      '..KKAAAAAAAAAAKK..',
      '.KAAAWWAAAAWWAAAK.',
      'KAAWWWWAAAAAWWWAAK',
      'KAAAAAAAAWWAAAAAAK',
      'KAAWWAAAAAAAAWWAAK',
      'KAAAAAAAWWAAAAAAAK',
      '.KAAAAAAAAAAAAAAK.',
      '..KKKKKKKKKKKKKK..',
      '....KMMMMMMMMK....',
      '....KMWKMMKWMK....',
      '....KMMMMMMMMK....',
      '....KMMWWWWMMK....',
      '....KMMMMMMMMK....',
      '....KMMMMMMMMK....',
      '...KMMMMMMMMMMK...',
      '...KMMMMMMMMMMK...',
      '..KKMMMMMMMMMMKK..',
      '..KMMMMMMMMMMMMK..',
      '..KKKKKKKKKKKKKK..',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '....KKKKKKKKKK....',
      '..KKAAAAAAAAAAKK..',
      '.KAAAWWAAAAWWAAAK.',
      'KAAWWWWAAAAAWWWAAK',
      'KAAAAAAAAWWAAAAAAK',
      'KAAWWAAAAAAAAWWAAK',
      'KAAAAAAAWWAAAAAAAK',
      '.KAAAAAAAAAAAAAAK.',
      '..KKKKKKKKKKKKKK..',
      '....KMMMMMMMMK....',
      '....KMWKMMKWMK....',
      '....KMMMMMMMMK....',
      '....KMMWWWWMMK....',
      '....KMMMMMMMMK....',
      '....KMMMMMMMMK....',
      '...KMMMMMMMMMMK...',
      '...KMMMMMMMMMMK...',
      '..KKMMMMMMMMMMKK..',
      '..KMMMMMMMMMMMMK..',
      '..KKKKKKKKKKKKKK..',
      '..................',
      '..................',
      '..................'
    ]],
    /* lstivá liška */
    3: [[
      '..................',
      '..K..........K....',
      '..KAK........KAK..',
      '..KAAK......KAAK..',
      '..KAMAK....KAMAK..',
      '..KAAAKKKKKAAAAK..',
      '..KAAAAAAAAAAAAK..',
      '.KAAAAAAAAAAAAAAK.',
      '.KAAWWKAAAAKWWAAK.',
      '.KAAWKKAAAAKKWAAK.',
      '.KAAAAAAAAAAAAAAK.',
      '.KAAAAAMMMMAAAAAK.',
      '.KAAAAMWWWWMAAAAK.',
      '..KAAAMWKKWMAAAK..',
      '..KAAAAMMMMAAAAK..',
      '...KAAAAAAAAAAK...',
      '....KKAAAAAAKK....',
      '......KAAAAK......',
      '......KK..KK......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '..K..........K....',
      '..KAK........KAK..',
      '..KAAK......KAAK..',
      '..KAMAK....KAMAK..',
      '..KAAAKKKKKAAAAK..',
      '..KAAAAAAAAAAAAK..',
      '.KAAAAAAAAAAAAAAK.',
      '.KAAWWKAAAAKWWAAK.',
      '.KAAWKKAAAAKKWAAK.',
      '.KAAAAAAAAAAAAAAK.',
      '.KAAAAAMMMMAAAAAK.',
      '.KAAAAMWWWWMAAAAK.',
      '..KAAAMWKKWMAAAK..',
      '..KAAAAMMMMAAAAK..',
      '...KAAAAAAAAAAK...',
      '....KKAAAAAAKK....',
      '......KAAAAK......',
      '......KK..KK......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    /* jezevec */
    4: [[
      '..................',
      '...KK......KK.....',
      '..KAAK....KAAK....',
      '..KAAKKKKKKAAK....',
      '.KAAAAAAAAAAAAK...',
      '.KAWWWAKKAWWWAK...',
      'KWWWWWAKKAWWWWWK..',
      'KWWKWWAKKAWWKWWK..',
      'KWWWWWAAAAWWWWWK..',
      'KWWWWWAAAAWWWWWK..',
      '.KAAKWWKKWWKAAK...',
      '.KAAAAKKKKAAAAK...',
      '.KAAAAAAAAAAAAK...',
      '..KAAAAAAAAAAK....',
      '..KMAAAAAAAAMK....',
      '..KMMAAAAAAMMK....',
      '..KMMMAAAAMMMK....',
      '...KKMMMMMMKK.....',
      '...K.K....K.K.....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '...KK......KK.....',
      '..KAAK....KAAK....',
      '..KAAKKKKKKAAK....',
      '.KAAAAAAAAAAAAK...',
      '.KAWWWAKKAWWWAK...',
      'KWWWWWAKKAWWWWWK..',
      'KWWKWWAKKAWWKWWK..',
      'KWWWWWAAAAWWWWWK..',
      'KWWWWWAAAAWWWWWK..',
      '.KAAKWWKKWWKAAK...',
      '.KAAAAKKKKAAAAK...',
      '.KAAAAAAAAAAAAK...',
      '..KAAAAAAAAAAK....',
      '..KMAAAAAAAAMK....',
      '..KMMAAAAAAMMK....',
      '..KMMMAAAAMMMK....',
      '...KKMMMMMMKK.....',
      '...K.K....K.K.....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    /* lesní ent (duch) */
    5: [[
      '....K....K...K....',
      '..K.KAK.KAK.KAK...',
      '..KAKAAKKAAKKAK...',
      '...KAAAAAAAAAAK...',
      '..KMAAAAAAAAAAMK..',
      '.KMAAAAAAAAAAAAMK.',
      '.KMAAWWAAAAWWAAMK.',
      '.KMAAWKAAAAKWAAMK.',
      '.KMAAAAAKKAAAAAMK.',
      '.KMAAAAKRRKAAAAMK.',
      '.KMAAAAAKKAAAAAMK.',
      '.KMMAAAAAAAAAAMMK.',
      '..KMAAAmmmmAAAMK..',
      '..KMAAAmKKmAAAMK..',
      '..KMAAAmKKmAAAMK..',
      '..KMAAAmKKmAAAMK..',
      '..KMMAAmKKmAAMMK..',
      '.KMK.KmmKKmmK.KMK.',
      '.KK..KK..KK..KK...',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '....K....K...K....',
      '..K.KAK.KAK.KAK...',
      '..KAKAAKKAAKKAK...',
      '...KAAAAAAAAAAK...',
      '..KMAAAAAAAAAAMK..',
      '.KMAAAAAAAAAAAAMK.',
      '.KMAAWWAAAAWWAAMK.',
      '.KMAAWKAAAAKWAAMK.',
      '.KMAAAAAKKAAAAAMK.',
      '.KMAAAAKRRKAAAAMK.',
      '.KMAAAAAKKAAAAAMK.',
      '.KMMAAAAAAAAAAMMK.',
      '..KMAAAmmmmAAAMK..',
      '..KMAAAmKKmAAAMK..',
      '..KMAAAmKKmAAAMK..',
      '..KMAAAmKKmAAAMK..',
      '..KMMAAmKKmAAMMK..',
      '.KMK.KmmKKmmK.KMK.',
      '.KK..KK..KK..KK...',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    /* sova strážkyně */
    6: [[
      '..K...........K...',
      '..KAK........KAK..',
      '..KAAK......KAAK..',
      '...KAAAAAAAAAAK...',
      '..KAAAAAAAAAAAAK..',
      '.KAAWWWWAAWWWWAAK.',
      '.KAWWKKWAAWKKWWAK.',
      '.KAWWKKWMMWKKWWAK.',
      '.KAWWWWMMMMWWWWAK.',
      '.KAAAAAMMMMAAAAAK.',
      '.KAAAAAAMMAAAAAAK.',
      '.KMAAAAAAAAAAAAMK.',
      '.KMMAAAAAAAAAAMMK.',
      '..KMMAAAAAAAAMMK..',
      '..KMMMAAAAAAMMMK..',
      '...KMMMAAAAMMMK...',
      '....KMMMMMMMMK....',
      '.....KKMMMMKK.....',
      '......K....K......',
      '.....KMK..KMK.....',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..K...........K...',
      '..KAK........KAK..',
      '..KAAK......KAAK..',
      '...KAAAAAAAAAAK...',
      '..KAAAAAAAAAAAAK..',
      '.KAAWWWWAAWWWWAAK.',
      '.KAWWKKWAAWKKWWAK.',
      '.KAWWKKWMMWKKWWAK.',
      '.KAWWWWMMMMWWWWAK.',
      '.KAAAAAMMMMAAAAAK.',
      '.KAAAAAAMMAAAAAAK.',
      '.KMAAAAAAAAAAAAMK.',
      '.KMMAAAAAAAAAAMMK.',
      '..KMMAAAAAAAAMMK..',
      '..KMMMAAAAAAMMMK..',
      '...KMMMAAAAMMMK...',
      '....KMMMMMMMMK....',
      '.....KKMMMMKK.....',
      '......K....K......',
      '.....KMK..KMK.....',
      '..................',
      '..................',
      '..................',
      '..................'
    ]],
    /* šedý vlk */
    7: [[
      '..................',
      '..KK........KK....',
      '.KAAK......KAAK...',
      '.KAaAK....KAaAK...',
      '.KAAAKKKKKKAAAK...',
      '.KAAAAAAAAAAAAAK..',
      'KAAAAAAAAAAAAAAAK.',
      'KAAWWKAAAAAAKWWAK.',
      'KAAWKKAAAAAAKKWAK.',
      'KAAAAAAAKKAAAAAAK.',
      'KAAAAAAKRRKAAAAAK.',
      'KMAAAAAAKKAAAAAMK.',
      'KMAAWWWWWWWWWWAMK.',
      'KMAAWKWKWKWKWKWMK.',
      '.KMAAAAAAAAAAAAMK.',
      '.KMMAAAAAAAAAAMK..',
      '..KMMMAAAAAAMMK...',
      '...KKMMMMMMMKK....',
      '....K.K..K.K......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................'
    ],[
      '..................',
      '..KK........KK....',
      '.KAAK......KAAK...',
      '.KAaAK....KAaAK...',
      '.KAAAKKKKKKAAAK...',
      '.KAAAAAAAAAAAAAK..',
      'KAAAAAAAAAAAAAAAK.',
      'KAAWWKAAAAAAKWWAK.',
      'KAAWKKAAAAAAKKWAK.',
      'KAAAAAAAKKAAAAAAK.',
      'KAAAAAAKRRKAAAAAK.',
      'KMAAAAAAKKAAAAAMK.',
      'KMAAWWWWWWWWWWAMK.',
      'KMAAWKWKWKWKWKWMK.',
      '.KMAAAAAAAAAAAAMK.',
      '.KMMAAAAAAAAAAMK..',
      '..KMMMAAAAAAMMK...',
      '...KKMMMMMMMKK....',
      '....K.K..K.K......',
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

  const G3_WOOD = {
    1: { sky:'#bfe8ff', ground:'#4f9a35', grass:'#6fc24a', trunk:'#7a5230', leaf:'#3f8f3a', leaf2:'#5aaa45', sun:'#ffe060', sunH:'#fff5b0', firefly:false },
    2: { sky:'#a8dcf0', ground:'#45872f', grass:'#5fb040', trunk:'#6e4a2a', leaf:'#357a32', leaf2:'#4f9a3e', sun:'#ffd84a', sunH:'#fff0a0', firefly:false },
    3: { sky:'#ffd9a0', ground:'#8a6a2a', grass:'#b58a30', trunk:'#7a4a22', leaf:'#d07a22', leaf2:'#e8a030', sun:'#ff9c3a', sunH:'#ffd070', firefly:false },
    4: { sky:'#a0d8e8', ground:'#4a8a3a', grass:'#62ad48', trunk:'#6a4626', leaf:'#367a34', leaf2:'#509a42', sun:'#ffe060', sunH:'#fff5b0', firefly:false },
    5: { sky:'#88c0a0', ground:'#356a2a', grass:'#4a8a38', trunk:'#5a3e22', leaf:'#2a6a2e', leaf2:'#3f8a38', sun:'#e8f0c0', sunH:'#f8ffe0', firefly:true },
    6: { sky:'#9a86c0', ground:'#3a3258', grass:'#4e447a', trunk:'#4a3a2a', leaf:'#3a4a6a', leaf2:'#52608a', sun:'#ffe8a0', sunH:'#fff8d8', firefly:true },
    7: { sky:'#2a2c44', ground:'#1c2238', grass:'#2a3450', trunk:'#3a3242', leaf:'#28304a', leaf2:'#3a4664', sun:'#dfe6f5', sunH:'#ffffff', firefly:true }
  };
  function paintSky(g, env, animOK) {
    const W = env.w, H = env.h, now = env.now;
    const wood = G3_WOOD[env.area] || G3_WOOD[1];
    const rnd = env.rnd;
    const groundH = Math.round(H * 0.30);
    const skyH = H - groundH;
    // obloha
    g.fillStyle = wood.sky;
    g.fillRect(0, 0, W, skyH);
    // slunce / měsíc
    const scx = Math.round(W * 0.82), scy = 34, sr = 18;
    g.globalAlpha = 0.85; pxDisc(g, scx, scy, sr, 3, wood.sun);
    g.globalAlpha = 0.5; pxDisc(g, scx - 5, scy - 5, Math.round(sr * 0.55), 3, wood.sunH);
    g.globalAlpha = 1;
    // stromy v pozadí (koruny + kmeny) — deterministicky
    const nTrees = 5;
    for (let i = 0; i < nTrees; i++) {
      const tx = Math.round((i + 0.5) / nTrees * W + (rnd() - 0.5) * 30);
      const th = 40 + Math.round(rnd() * 26);
      const baseY = skyH + 4;
      const trunkW = 8 + Math.round(rnd() * 4);
      // kmen
      g.fillStyle = wood.trunk;
      g.fillRect(tx - trunkW / 2, baseY - th, trunkW, th);
      // koruna
      const cr = 18 + Math.round(rnd() * 10);
      g.globalAlpha = 0.95; pxDisc(g, tx, baseY - th - cr + 6, cr, 4, wood.leaf);
      g.globalAlpha = 0.7; pxDisc(g, tx - cr * 0.4, baseY - th - cr + 2, Math.round(cr * 0.7), 4, wood.leaf2);
      g.globalAlpha = 0.7; pxDisc(g, tx + cr * 0.4, baseY - th - cr + 4, Math.round(cr * 0.6), 4, wood.leaf2);
      g.globalAlpha = 1;
    }
    // zem (tráva)
    g.fillStyle = wood.ground;
    g.fillRect(0, skyH, W, groundH);
    g.fillStyle = wood.grass;
    g.fillRect(0, skyH, W, 6);
    // stébla trávy v popředí
    g.globalAlpha = 0.5;
    g.fillStyle = wood.grass;
    for (let i = 0; i < 14; i++) {
      const gx = rnd() * W;
      const gh = 4 + Math.round(rnd() * 8);
      g.fillRect(gx, skyH + 4 - gh, 2, gh);
      g.fillRect(gx + 3, skyH + 4 - Math.round(gh * 0.7), 2, Math.round(gh * 0.7));
    }
    g.globalAlpha = 1;
    // světlušky / padající listí (jen animace)
    if (animOK && wood.firefly) {
      for (let i = 0; i < 6; i++) {
        const fx = ((rnd() * W) + Math.sin(now / 900 + i) * 18) % W;
        const fy = 30 + ((now / 24 + i * 40) % (skyH - 30));
        const tw = (Math.sin(now / 200 + i * 2) + 1) / 2;
        g.globalAlpha = 0.3 + tw * 0.55;
        g.fillStyle = '#ffee99';
        g.fillRect(Math.round(fx), Math.round(fy), 3, 3);
      }
      g.globalAlpha = 1;
    } else if (animOK) {
      // padající lístky pro denní oblasti
      for (let i = 0; i < 5; i++) {
        const lx = ((rnd() * W) + Math.sin(now / 700 + i * 1.3) * 26) % W;
        const ly = ((now / 30 + i * 55) % (skyH + 10));
        g.globalAlpha = 0.5;
        g.fillStyle = i % 2 ? wood.leaf2 : wood.leaf;
        g.fillRect(Math.round(lx), Math.round(ly), 4, 3);
      }
      g.globalAlpha = 1;
    }
  }

  /* ════════ HD pozadí (jen ?hd=1; 21. 12. 2026, po vzoru 5. ročníku) ════════
     Stejný les jako původní malíř (stromy na stejných místech, barvy z G3_WOOD), ale plynulé přechody a hladké tvary;
     statická vrstva jednou do keše, pohyblivá (světlušky, padající listí) každý snímek. Kontrast siluety hrdiny i bosse
     proti pozadí nesmí klesnout pod původní kresbu (hlídá rpg-hd-arena): denní obloha proto k obzoru SVĚTLÁ, netmavne. */
  const HP = (window.RPGSpriteCore || {}).hdPaint;   // jen při kreslení; soubor ročníku se musí načíst i bez jádra
  /* koruna stromu: JEDEN nepravidelný obrys (sjednocené laloky v jedné barvě, takže uvnitř nejsou žádná kolečka) a stínování
     plynulým přechodem zleva shora doprava dolů; laloky losuje vlastní generátor podle stromu, každá koruna je trochu jiná.
     (První verze měla tmavé spodní a světlé horní laloky zvlášť — Vojta: „vypadají, jako by měly oči nebo zadky“.) */
  function koruna(g, x, y, r, wood, i) {
    const TAU = Math.PI * 2, rr = RPGSpriteCore.srnd(i * 53 + 11), lal = [[x, y + r * 0.08, r * 0.7]];
    for (let k = 0; k < 7; k++) {                                          // laloky po obvodu: dole plošší, nahoře kopečky
      const a = Math.PI * (0.9 + k / 6 * 1.2) + (rr() - 0.5) * 0.35, d = r * (0.42 + rr() * 0.12);
      lal.push([x + Math.cos(a) * d * 1.08, y + Math.sin(a) * d * 0.95, r * (0.4 + rr() * 0.14)]);
    }
    lal.push([x - r * 0.5, y + r * 0.32, r * 0.42], [x + r * 0.5, y + r * 0.3, r * 0.42]);
    const tvar = () => { g.beginPath(); lal.forEach(([lx, ly, lr]) => { g.moveTo(lx + lr, ly); g.arc(lx, ly, lr, 0, TAU); }); };
    tvar(); g.fillStyle = wood.leaf; g.fill();
    g.save(); tvar(); g.clip();
    const sg = g.createLinearGradient(x - r, y - r, x + r * 0.7, y + r);
    sg.addColorStop(0, HP.rgba(wood.leaf2, 0.4)); sg.addColorStop(0.4, HP.rgba(wood.leaf2, 0));
    sg.addColorStop(0.62, HP.rgba(HP.mix(wood.leaf, '#000000', 0.4), 0)); sg.addColorStop(1, HP.rgba(HP.mix(wood.leaf, '#000000', 0.4), 0.6));
    g.fillStyle = sg; g.fillRect(x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2);
    g.restore();
  }
  function paintStaticHD(g, env) {
    const W = env.w, H = env.h, wood = G3_WOOD[env.area] || G3_WOOD[1], rnd = env.rnd, TAU = Math.PI * 2;
    const skyH = H - Math.round(H * 0.30);
    const sg = g.createLinearGradient(0, 0, 0, skyH);
    const noc = env.area === 7;                                            // ve dne světlá k obzoru (postavy jsou tmavší než obloha), v noci tmavá nahoře
    sg.addColorStop(0, noc ? HP.mix(wood.sky, '#000000', 0.16) : wood.sky); sg.addColorStop(noc ? 0.7 : 0.35, wood.sky); sg.addColorStop(1, noc ? wood.sky : HP.mix(wood.sky, '#ffffff', 0.35));
    g.fillStyle = sg; g.fillRect(0, 0, W, skyH);
    const scx = Math.round(W * 0.82), scy = 34, sr = 18;                  // slunce / měsíc se září
    HP.zare(g, scx, scy, sr * 0.8, sr * 3.2, wood.sun, 0.28);
    HP.koule(g, scx, scy, sr, wood.sunH, wood.sun, HP.mix(wood.sun, wood.sky, 0.35));
    HP.hreben(g, W, skyH + 2, 26, HP.mix(wood.leaf, wood.sky, noc ? 0.55 : 0.78), RPGSpriteCore.srnd(env.area * 31 + 7), 26);   // les v dálce (vlastní losy)
    for (let i = 0; i < 5; i++) {                                          // stromy: stejné pořadí losů jako původní malíř
      const tx = Math.round((i + 0.5) / 5 * W + (rnd() - 0.5) * 30), th = 40 + Math.round(rnd() * 26), baseY = skyH + 4;
      const tw = 8 + Math.round(rnd() * 4), cr = 18 + Math.round(rnd() * 10), cy = baseY - th - cr + 6;
      const kg = g.createLinearGradient(tx - tw / 2, 0, tx + tw / 2, 0);
      kg.addColorStop(0, HP.mix(wood.trunk, '#ffffff', 0.12)); kg.addColorStop(0.5, wood.trunk); kg.addColorStop(1, HP.mix(wood.trunk, '#000000', 0.35));
      g.fillStyle = kg; g.beginPath(); g.moveTo(tx - tw / 2 - 2, baseY); g.lineTo(tx - tw / 2 + 1, baseY - th); g.lineTo(tx + tw / 2 - 1, baseY - th); g.lineTo(tx + tw / 2 + 2, baseY); g.closePath(); g.fill();
      koruna(g, tx, cy, cr, wood, i);
    }
    const gg = g.createLinearGradient(0, skyH, 0, H);                      // tráva
    gg.addColorStop(0, wood.ground); gg.addColorStop(0.77, wood.ground); gg.addColorStop(1, HP.mix(wood.ground, '#000000', 0.3));   // tmavne až pod nohama postav
    g.fillStyle = gg; g.fillRect(0, skyH, W, H - skyH);
    g.fillStyle = wood.grass;                                              // zvlněný okraj trávy
    g.beginPath(); g.moveTo(0, skyH + 5);
    for (let x = 0; x <= W; x += 6) g.quadraticCurveTo(x + 3, skyH - 1 - (x % 12 ? 0 : 1), x + 6, skyH + 4);
    g.lineTo(W, skyH); g.lineTo(0, skyH); g.closePath(); g.fill();
    g.globalAlpha = 0.55;                                                  // stébla: tenké špičaté listy (stejná místa)
    for (let i = 0; i < 14; i++) {
      const gx = rnd() * W, gh = 4 + Math.round(rnd() * 8);
      g.beginPath(); g.moveTo(gx, skyH + 4); g.quadraticCurveTo(gx + 0.5, skyH + 4 - gh * 0.6, gx - 1, skyH + 4 - gh); g.lineTo(gx + 2, skyH + 4); g.fill();
      g.beginPath(); g.moveTo(gx + 3, skyH + 4); g.quadraticCurveTo(gx + 4, skyH + 4 - gh * 0.5, gx + 5.5, skyH + 4 - gh * 0.7); g.lineTo(gx + 5, skyH + 4); g.fill();
    }
    for (let i = 0; i < 18; i++) {                                         // drobné kvítky a lístky v trávě
      const fx = rnd() * W, fy = skyH + 8 + rnd() * (H - skyH - 14), c = rnd();
      g.globalAlpha = 0.35 + 0.25 * rnd();
      g.fillStyle = wood.firefly ? HP.mix(wood.grass, '#000000', 0.25) : (c < 0.33 ? '#f4f0d8' : c < 0.66 ? wood.sun : HP.mix(wood.grass, '#000000', 0.25));
      g.beginPath(); g.arc(fx, fy, 0.9, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }
  function paintAnimHD(g, env) {
    const W = env.w, H = env.h, now = env.now, wood = G3_WOOD[env.area] || G3_WOOD[1], rnd = env.rnd, TAU = Math.PI * 2;
    const skyH = H - Math.round(H * 0.30);
    g.save();
    if (wood.firefly) {                                                    // světlušky: měkká záře a jasné jádro
      for (let i = 0; i < 7; i++) {
        const fx = ((rnd() * W) + Math.sin(now / 900 + i) * 18 + W) % W, fy = 30 + ((now / 24 + i * 40) % (skyH - 30));
        const tw = (Math.sin(now / 200 + i * 2) + 1) / 2;
        HP.zare(g, fx, fy, 0.5, 5, '#ffee99', 0.18 + tw * 0.3);
        g.globalAlpha = 0.4 + tw * 0.55; g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(fx, fy, 1.1, 0, TAU); g.fill(); g.globalAlpha = 1;
      }
    } else {                                                               // padající lístky: houpou se a otáčejí
      for (let i = 0; i < 6; i++) {
        const lx = ((rnd() * W) + Math.sin(now / 700 + i * 1.3) * 26 + W) % W, ly = ((now / 30 + i * 55) % (skyH + 10));
        g.globalAlpha = 0.6; g.fillStyle = i % 2 ? wood.leaf2 : wood.leaf;
        g.beginPath(); g.ellipse(lx, ly, 2.6, 1.3, Math.sin(now / 400 + i) * 1.2, 0, TAU); g.fill();
      }
    }
    g.restore();
  }

  const backdrop = {
    /* obloha končí na H*0.70 (groundH = H*0.30). Krok A sem zkopíroval 0.46 z devítky —
       dnes to nikdo nečte, ale fáze 04 by podle toho vrstvila. */
    horizon: 0.7,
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
    1: { neon: '#6ab83a' },
    2: { neon: '#e05544' },
    3: { neon: '#ff9133' },
    4: { neon: '#c2843e' },
    5: { neon: '#7aab4a' },
    6: { neon: '#d2aa52' },
    7: { neon: '#94a0b4' },
  };

  /* ══ HD kresby (jen za ?hd=1; 19. 12. 2026, stejný postup jako 5. ročník) ══
     Ručně dokreslené mřížky ve 2× jemnějším rozlišení (každá buňka původní kresby = 2 × 2 body): zaoblená
     silueta s obrysem 1 bod, oči s leskem, tenká hůlka s lístky, lem hábitu se zoubky. Jádro je v HD kreslí
     ostře v celých bodech displeje; kde HD kresba chybí, kreslí ostře původní. Hrdina jen ve znacích, které
     skiny přebarví (2, 3, 4, A, a) nebo pevných; bossové a sova mají navíc světlý tón `h`. Pózy se odvozují
     z IDLE0_HD stejně jako z IDLE0 (×2): řádky 34–37 jsou shodné (nádech vypouští 36–37), rekvizita ve
     sloupcích 32–39 a předloktí v řádcích 26–27, sloupcích 28–31. Bossové mají shodné snímky jako originál. */
  const padHD = (rows, n, w) => rows.concat(Array(n - rows.length).fill('.'.repeat(w)));
  const W2 = 40;
  const IDLE0_HD = padHD([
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
    '.........KAA11111111AAK..........KaaK...',
    '......KKAAAA44444433AAAAK........KyYK...',
    '......KAAAAA44444433AAAA2KK..KK.KyYK....',
    '.......KOO44444444444433222KKKKGGyYK....',
    '........OO44444444444433222KKKKGGyYK....',
    '........OO4444444444332222K....KKyYK....',
    '........OO444444444433222K.......KyYK...',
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
    '.........KKKKKK....KKKKKK...............'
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
  paste2(WINDUP_HD, 4, 27, 'KKKKKKKKKKKK'); paste2(WINDUP_HD, 5, 26, 'KWWWWWWWWWWWWK');
  paste2(WINDUP_HD, 6, 28, 'KwwWWWWWWWWK'); paste2(WINDUP_HD, 7, 28, 'KKKKKKKKKKKK');
  paste2(WINDUP_HD, 8, 32, 'KYYYYYYK'); paste2(WINDUP_HD, 9, 32, 'KyyyyyyK');
  const SLASH_HD = stripProp2(IDLE0_HD.slice());
  paste2(SLASH_HD, 24, 27, 'KKKKKKKKKKKK'); paste2(SLASH_HD, 25, 26, 'KWWWWWWWWWWWWK');
  paste2(SLASH_HD, 26, 26, 'KwwWWWWWWWWwwK'); paste2(SLASH_HD, 27, 27, 'KKKKKKKKKKKK');
  const SHOOT_HD = stripProp2(IDLE0_HD.slice());
  paste2(SHOOT_HD, 26, 26, 'KGGGGGWWWWAA'); paste2(SHOOT_HD, 27, 26, 'KGGGGGwwwwAA'); paste2(SHOOT_HD, 28, 26, 'KKKKKK');
  /* Ruce (20. 12. 2026, Vojta: „doladit ruce a detaily“): rukáv, manžeta a dlaň u rekvizity, zdvižená paže v nápřahu,
     pěst na jílci v seku a výstřelu, zdvižená dlaň při kouzlu. Paže k pózám se kreslí do kresby BEZ ruky u rekvizity,
     ruka u rekvizity se do IDLE0_HD přidá až potom (nádech, kouzlo i zásah ji zdědí). k2 = paste2, kde '_' nechá bod. */
  const k2 = (gr, r, c, s) => { gr[r] = gr[r].split('').map((z, x) => (x >= c && x < c + s.length && s[x - c] !== '_') ? s[x - c] : z).join(''); };
  k2(WINDUP_HD, 7, 26, '_KKKKK'); k2(WINDUP_HD, 8, 26, 'KAAAAaK'); k2(WINDUP_HD, 9, 26, 'KAKKKaK');
  k2(WINDUP_HD, 10, 26, 'KAAAAaK'); k2(WINDUP_HD, 11, 26, 'KaKKKaK'); k2(WINDUP_HD, 12, 26, 'KaaaaaK');
  k2(WINDUP_HD, 13, 26, 'KKYYyKK'); k2(WINDUP_HD, 14, 28, 'K332K'); k2(WINDUP_HD, 15, 28, 'K332K');
  k2(WINDUP_HD, 16, 28, 'K332K'); k2(WINDUP_HD, 17, 28, 'K332K'); k2(WINDUP_HD, 18, 28, 'K332K');
  k2(WINDUP_HD, 19, 28, 'K332K'); k2(WINDUP_HD, 20, 28, 'K332K'); k2(WINDUP_HD, 21, 28, 'K332K');
  k2(WINDUP_HD, 22, 24, '___K3332K'); k2(WINDUP_HD, 23, 23, '333333333K'); k2(WINDUP_HD, 24, 24, '22222222K');
  k2(WINDUP_HD, 25, 24, 'KKKKKKKK');
  k2(SLASH_HD, 22, 21, '_KKKKK_'); k2(SLASH_HD, 23, 21, 'KAAAAaK'); k2(SLASH_HD, 24, 21, 'KAKKKaK');
  k2(SLASH_HD, 25, 21, 'KAAAAaK'); k2(SLASH_HD, 26, 21, 'KaKKKaK'); k2(SLASH_HD, 27, 21, 'KaaaaaK');
  k2(SLASH_HD, 28, 21, '_KKKKK_'); k2(SLASH_HD, 22, 28, 'KK'); k2(SLASH_HD, 23, 27, 'KYK');
  k2(SLASH_HD, 24, 27, 'KYK'); k2(SLASH_HD, 25, 27, 'KYy'); k2(SLASH_HD, 26, 27, 'KYy');
  k2(SLASH_HD, 27, 27, 'KYK'); k2(SLASH_HD, 28, 27, 'KYK'); k2(SLASH_HD, 29, 27, 'KyK');
  k2(SLASH_HD, 30, 28, 'K');
  k2(SHOOT_HD, 24, 26, '_KKKK_'); k2(SHOOT_HD, 25, 26, 'KAAAaK'); k2(SHOOT_HD, 26, 26, 'KAKKaK');
  k2(SHOOT_HD, 27, 26, 'KAAAaK'); k2(SHOOT_HD, 28, 26, 'KaKKaK'); k2(SHOOT_HD, 29, 26, 'KaaaaK');
  k2(SHOOT_HD, 30, 26, '_KKKK_');
  k2(IDLE0_HD, 25, 26, '_KKKK'); k2(IDLE0_HD, 26, 26, '3333Y'); k2(IDLE0_HD, 27, 26, '2222Y');
  k2(IDLE0_HD, 28, 26, 'KKKKK'); k2(IDLE0_HD, 23, 31, '_KKKKK_'); k2(IDLE0_HD, 24, 31, 'KAAAAaK');
  k2(IDLE0_HD, 25, 31, 'KAKKKaK'); k2(IDLE0_HD, 26, 31, 'KAAAAaK'); k2(IDLE0_HD, 27, 31, 'KaKKKaK');
  k2(IDLE0_HD, 28, 31, 'KaaaaaK'); k2(IDLE0_HD, 29, 31, '_KKKKK_');
  const IDLE1_HD = ['.'.repeat(W2), '.'.repeat(W2)].concat(IDLE0_HD.slice(0, 36)).concat(IDLE0_HD.slice(38));
  const CAST_HD = IDLE0_HD.slice();
  paste2(CAST_HD, 2, 2, 'A'); paste2(CAST_HD, 3, 1, 'AeA'); paste2(CAST_HD, 4, 0, 'AeeeA');
  paste2(CAST_HD, 5, 1, 'AeA'); paste2(CAST_HD, 6, 2, 'A');
  paste2(CAST_HD, 7, 4, 'a'); paste2(CAST_HD, 8, 3, 'aAa'); paste2(CAST_HD, 9, 4, 'a');
  k2(CAST_HD, 14, 1, '_K_K_K_'); k2(CAST_HD, 15, 1, 'KAKAKAK'); k2(CAST_HD, 16, 1, 'KAKAKAK');
  k2(CAST_HD, 17, 1, 'KAAAAaK'); k2(CAST_HD, 18, 1, 'KaaaaaK'); k2(CAST_HD, 19, 1, 'KKYYyKK');
  k2(CAST_HD, 20, 2, 'K332K'); k2(CAST_HD, 21, 2, 'K332K'); k2(CAST_HD, 22, 3, 'K332K');
  k2(CAST_HD, 23, 4, 'K332K'); k2(CAST_HD, 24, 5, 'K32');
  const HIT_HD = IDLE0_HD.map(r => r.replace(/A/g, 'a').replace(/O/g, 'K'));
  const COMPANION_HD = [
padHD([
    '....KK............KK........',
    '....KKK..........KKK........',
    '....KhhKK......KKhSK........',
    '.....KhhhKK..KKhhSSSK.......',
    '......KhShhKKhhSSSSSK.......',
    '......KhSSShhSSSSSSSSKK.....',
    '....KKhSSSSSSSSSSSSSShKK....',
    '....KKSSSSSSSSSSSSSSSSKK....',
    '....KKWWWWKKSSSSKKWWWWKK....',
    '....KKWWWWKKSSSSKKWWWWKK....',
    '....KKWWKKKKSSSSKKKKWWKK....',
    '....KKWWKKKKSSSSKKKKWWKK....',
    '....KKSSSSKKYYYYKKSSSSKK....',
    '....KKSSSSKKYYYYKKSSSSKK....',
    '....KhSSCCCCCCCCCCCCSSSK....',
    '....KhSSCCCCCCCCCCCCSSSK....',
    '....KhSSCCCCCCCCCCCCSSSK....',
    '....KhSSCCCCCCCCCCCCSSSK....',
    '....KhSSSSCCCCCCCCSSSSSK....',
    '....KhSSSSCCCCCCCCSSSSSK....',
    '....KhSSSSSSSSSSSSSSSSSK....',
    '.....KhSSSSSSSSSSSSSSSK.....',
    '.....KhsssSsssssssssSSK.....',
    '......KssssKKKKKKssssK......',
    '......KKsKK......KKsKK......',
    '.......KK..........KK.......'
  ], 28, 28),
padHD([
    '....KK............KK........',
    '....KKK..........KKK........',
    '....KhhKK......KKhSK........',
    '.....KhhhKK..KKhhSSSK.......',
    '......KhShhKKhhSSSSSK.......',
    '......KhSSShhSSSSSSSSKK.....',
    '....KKhSSSSSSSSSSSSSShKK....',
    '....KKSSSSSSSSSSSSSSSSKK....',
    '....KKWWWWKKSSSSKKWWWWKK....',
    '....KKWWWWKKSSSSKKWWWWKK....',
    '....KKWWKKKKSSSSKKKKWWKK....',
    '....KKWWKKKKSSSSKKKKWWKK....',
    '....KKSSSSKKYYYYKKSSSSKK....',
    '...KKKSSSSKKYYYYKKSSSSKKK...',
    '...KhSSSCCCCCCCCCCCCSSSSK...',
    '..KhSSSSCCCCCCCCCCCCSSSSSK..',
    '..KhSSSSCCCCCCCCCCCCSSSSSK..',
    '...KhSSSCCCCCCCCCCCCSSSSK...',
    '...KhSSSSSCCCCCCCCSSSSSSK...',
    '....KhSSSSCCCCCCCCSSSSSK....',
    '....KhSSSSSSSSSSSSSSSSSK....',
    '.....KhSSSSSSSSSSSSSSSK.....',
    '.....KhsssSsssssssssSSK.....',
    '......KssssKKKKKKssssK......',
    '......KKsKK......KKsKK......',
    '.......KK..........KK.......'
  ], 28, 28)];
  const BOSS_HD = {
    1: (g => [g, g])(padHD([
      '......KK....................KK......',
      '......KKK..................KKK......',
      '.......KKK................KKK.......',
      '........KKK..............KKK........',
      '........KKK..............KKK........',
      '.........KKKK..........KKKK.........',
      '..........KhhKKKKKKKKKKhhK..........',
      '..........KhAhhhhhhhhhhAAK..........',
      '.........KhAAAWWWWWWWWAAAAK.........',
      '........KhAAAAWWWWWWWWAAAAhK........',
      '........KhAAWWKKWWWWKKWWAAAK........',
      '........KhAAWWKKWWWWKKWWAAAK........',
      '........KhAAAAWWWWWWWWAAAAAK........',
      '.......KKAAAAAWWWWWWWWAAAAAKK.......',
      '.......KKAAAAAAAAAAAAAAAAAAKK.......',
      '.....KKMAAAAAAAAAAAAAAAAAAAAMKK.....',
      '.....KMMAAAAAAAAAAAAAAAAAAAAMMK.....',
      '...KKMMMAAAAAAAAAAAAAAAAAAAAMMMKK...',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMMMK...',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '..KMMMAAAAAAAAKKKKKKKKAAAAAAAAMMMK..',
      '..KMMMAAAAAAAAKKKKKKKKAAAAAAAAMMMK..',
      '..KMMMAAAAAAAAKKKKKKKKAAAAAAAAMMMK..',
      '..KMMMAAAAAAAAKKKKKKKKAAAAAAAAMMMK..',
      '..KMMMAAAAAAAAKKKKKKKKAAAAAAAAMMMK..',
      '..KMMMAAAAAAAAKKKKKKKKAAAAAAAAMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMMMK...',
      '...KKMMMMMAAAAAAAAAAAAAAAAMMMMMKK...',
      '.....KMMMMAAAAAAAAAAAAAAAAMMMMK.....',
      '......KMMMMMMMMMMMMMMMMMMMMMMK......',
      '......KKKKMMKKMMMKKMMMKKMMKKKK......',
      '.....KKK..KK..KMK..KMK..KK..KKK.....',
      '....KKK...KK..KK....KK..KK...KKK....',
      '....KKK...KK..KK....KK..KK...KKK....',
      '....KK....KK..KK....KK..KK....KK....'
    ], 48, 36)),
    2: (g => [g, g])(padHD([
      '....................................',
      '....................................',
      '.........KKKKKKKKKKKKKKKKKK.........',
      '.......KKhhhhhhhhhhhhhhhhhhKK.......',
      '.....KKhhAAAAAAAAAAAAAAAAAAhhKK.....',
      '...KKhhAAAAAAAAAAAAAAAAAAAAAAhhKK...',
      '...KhAAAAAWWWWAAAAAAAAWWWWAAAAAhK...',
      '.KKAAAAAAAWWWWAAAAAAAAWWWWAAAAAAAKK.',
      'KhhAAAWWWWWWWWAAAAAAAAAAWWWWWWAAAhhK',
      'KhAAAAWWWWWWWWAAAAAAAAAAWWWWWWAAAAAK',
      'KhAAAAAAAAAAAAAAAAWWWWAAAAAAAAAAAAAK',
      'KhAAAAAAAAAAAAAAAAWWWWAAAAAAAAAAAAAK',
      'KhAAAAWWWWAAAAAAAAAAAAAAAAWWWWAAAAAK',
      'KhAAAAWWWWAAAAAAAAAAAAAAAAWWWWAAAAAK',
      'KhAAAAAAAAAAAAAAWWWWAAAAAAAAAAAAAAAK',
      'KhMAAAAAAAAAAAAAWWWWAAAAAAAAAAAAAMMK',
      '.KKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKK.',
      '...KhAAAAAAAAAAAAAAAAAAAAAAAAAAMK...',
      '...KKMMAAAKKKKKKKKKKKKKKKKAAAMMKK...',
      '.....KKKKKKKKKKKKKKKKKKKKKKKKKK.....',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '........KMMMMMMMMMMMMMMMMMMK........',
      '........KMMMWWKKMMMMKKWWMMMK........',
      '........KMMMWWKKMMMMKKWWMMMK........',
      '........KMMMMMMMMMMMMMMMMMMK........',
      '........KMMMMMMMMMMMMMMMMMMK........',
      '........KMMMMMWWWWWWWWMMMMMK........',
      '........KMMMMMWWWWWWWWMMMMMK........',
      '........KMMMMMMMMMMMMMMMMMMK........',
      '........KMMMMMMMMMMMMMMMMMMK........',
      '........KMMMMMMMMMMMMMMMMMMK........',
      '.......KMMMMMMMMMMMMMMMMMMMMK.......',
      '.......KMMMMMMMMMMMMMMMMMMMMK.......',
      '......KMMMMMMMMMMMMMMMMMMMMMMK......',
      '......KMMMMMMMMMMMMMMMMMMMMMMK......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '....KKMMMMMMMMMMMMMMMMMMMMMMMMKK....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '....KMMMMMMMMMMMMMMMMMMMMMMMMMMK....',
      '....KKMMMMMMMMMMMMMMMMMMMMMMMMKK....',
      '.....KKKKKKKKKKKKKKKKKKKKKKKKKK.....'
    ], 48, 36)),
    3: (g => [g, g])(padHD([
      '....................................',
      '....................................',
      '....KK....................KK........',
      '....KKK...................KKK.......',
      '....KhhKK.................KhhKK.....',
      '....KhAhhKK..............KhAAhhK....',
      '....KhAAAhK..............KhAAAAK....',
      '....KhAAAAAKK..........KKAAAAAAK....',
      '....KhAAMMAhK..........KhAMMAAAK....',
      '....KhAAMMAAAKK......KKAAAMMAAAK....',
      '....KhAAAAAAAKKKKKKKKhhAAAAAAAAK....',
      '....KhAAAAAAAAAhhhhhhAAAAAAAAAAK....',
      '....KhAAAAAAAAAAAAAAAAAAAAAAAAAK....',
      '...KhAAAAAAAAAAAAAAAAAAAAAAAAAAAK...',
      '...KhAAAAAAAAAAAAAAAAAAAAAAAAAAAK...',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAK..',
      '..KhAAAAWWWWKKAAAAAAAAKKWWWWAAAAAK..',
      '..KhAAAAWWWWKKAAAAAAAAKKWWWWAAAAAK..',
      '..KhAAAAWWKKKKAAAAAAAAKKKKWWAAAAAK..',
      '..KhAAAAWWKKKKAAAAAAAAKKKKWWAAAAAK..',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAK..',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAK..',
      '..KhAAAAAAAAAAMMMMMMMMAAAAAAAAAAAK..',
      '..KhAAAAAAAAAAMMMMMMMMAAAAAAAAAAAK..',
      '..KhAAAAAAAAMMWWWWWWWWMMAAAAAAAAAK..',
      '...KhAAAAAAAMMWWWWWWWWMMAAAAAAAAK...',
      '...KhAAAAAAAMMWWKKKKWWMMAAAAAAAAK...',
      '....KhAAAAAAMMWWKKKKWWMMAAAAAAAK....',
      '....KhAAAAAAAAMMMMMMMMAAAAAAAAAK....',
      '.....KhAAAAAAAMMMMMMMMAAAAAAAMK.....',
      '.....KKAAAAAAAAAAAAAAAAAAAAAAKK.....',
      '.......KhAAAAAAAAAAAAAAAAAAMK.......',
      '.......KKMMAAAAAAAAAAAAAAMMKK.......',
      '.........KKMAAAAAAAAAAAAMKK.........',
      '...........KhAAAAMMAAAAAK...........',
      '............KhAMMKKMMAAK............',
      '............KKMKK..KKMKK............',
      '.............KK......KK.............'
    ], 48, 36)),
    4: (g => [g, g])(padHD([
      '....................................',
      '....................................',
      '.......KK..............KK...........',
      '.....KKhhKK..........KKhhKK.........',
      '.....KhAAhK..........KhAAhK.........',
      '....KhAAAAAKK......KKAAAAAAK........',
      '....KhAAAAAKKKKKKKKKKAAAAAAK........',
      '...KhAAAAAAAAhhhhhhAAAAAAAAAK.......',
      '...KhAAAAAAAAAAAAAAAAAAAAAAAK.......',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAK......',
      '..KKAAWWWWWWAAKKKKAAWWWWWWAAKK......',
      '.KKKAAWWWWWWAAKKKKAAWWWWWWAAKKK.....',
      'KKWWWWWWWWWWAAKKKKAAWWWWWWWWWWKK....',
      'KKWWWWWWWWWWAAKKKKAAWWWWWWWWWWKK....',
      'KKWWWWKKWWWWAAKKKKAAWWWWKKWWWWKK....',
      'KKWWWWKKWWWWAAKKKKAAWWWWKKWWWWKK....',
      'KKWWWWWWWWWWAAAAAAAAWWWWWWWWWWKK....',
      'KKWWWWWWWWWWAAAAAAAAWWWWWWWWWWKK....',
      'KKWWWWWWWWWWAAAAAAAAWWWWWWWWWWKK....',
      'KKWWWWWWWWWWAAAAAAAAWWWWWWWWWWKK....',
      '.KKKAAAAKKWWWWKKKKWWWWKKAAAAKKK.....',
      '..KKAAAAKKWWWWKKKKWWWWKKAAAAKK......',
      '..KhAAAAAAAAKKKKKKKKAAAAAAAAAK......',
      '..KhAAAAAAAAKKKKKKKKAAAAAAAAAK......',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAK......',
      '...KhAAAAAAAAAAAAAAAAAAAAAAAK.......',
      '...KhAAAAAAAAAAAAAAAAAAAAAAAK.......',
      '....KhAAAAAAAAAAAAAAAAAAAAAK........',
      '....KMMMAAAAAAAAAAAAAAAAMMMK........',
      '....KMMMAAAAAAAAAAAAAAAAMMMK........',
      '....KMMMMMAAAAAAAAAAAAMMMMMK........',
      '....KMMMMMAAAAAAAAAAAAMMMMMK........',
      '....KMMMMMMMAAAAAAAAMMMMMMMK........',
      '.....KMMMMMMAAAAAAAAMMMMMMK.........',
      '.....KMMMMMMMMMMMMMMMMMMMMK.........',
      '......KKKKMMMKKKKKKMMMKKKK..........',
      '......KK..KMK......KMK..KK..........',
      '......KK..KK........KK..KK..........'
    ], 48, 36)),
    5: (g => [g, g])(padHD([
      '........KK........KK......KK........',
      '........KKK......KhhK....KhhK.......',
      '....KK..KhhKK....KhAK....KhAK.......',
      '....KK..KhAhhK..KhAAAK..KhAAAK......',
      '....KhKKAAAAAhKKKAAAAhKKKAAAAK......',
      '.....KhhAAAAAAhhAAAAAAhhAAAAAK......',
      '......KhAAAAAAAAAAAAAAAAAAAAAK......',
      '......KMAAAAAAAAAAAAAAAAAAAAMMK.....',
      '.....KMMAAAAAAAAAAAAAAAAAAAAMMK.....',
      '...KKMMMAAAAAAAAAAAAAAAAAAAAMMMKK...',
      '...KMMAAAAAAAAAAAAAAAAAAAAAAAAMMK...',
      '..KMMMAAAAAAAAAAAAAAAAAAAAAAAAMMMK..',
      '..KMMMAAAAWWWWAAAAAAAAWWWWAAAAMMMK..',
      '..KMMMAAAAWWWWAAAAAAAAWWWWAAAAMMMK..',
      '..KMMMAAAAWWKKAAAAAAAAKKWWAAAAMMMK..',
      '..KMMMAAAAWWKKAAAAAAAAKKWWAAAAMMMK..',
      '..KMMMAAAAAAAAAAKKKKAAAAAAAAAAMMMK..',
      '..KMMMAAAAAAAAAAKKKKAAAAAAAAAAMMMK..',
      '..KMMMAAAAAAAAKKRRRRKKAAAAAAAAMMMK..',
      '..KMMMAAAAAAAAKKRRRRKKAAAAAAAAMMMK..',
      '..KMMMAAAAAAAAAAKKKKAAAAAAAAAAMMMK..',
      '..KMMMAAAAAAAAAAKKKKAAAAAAAAAAMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMMMK...',
      '...KMMMMAAAAAAmmmmmmmmAAAAAAMMMMK...',
      '....KMMMAAAAAAmmmmmmmmAAAAAAMMMK....',
      '....KMMMAAAAAAmmKKKKmmAAAAAAMMMK....',
      '....KMMMAAAAAAmmKKKKmmAAAAAAMMMK....',
      '....KMMMAAAAAAmmKKKKmmAAAAAAMMMK....',
      '....KMMMAAAAAAmmKKKKmmAAAAAAMMMK....',
      '....KMMMAAAAAAmmKKKKmmAAAAAAMMMK....',
      '....KMMMAAAAAAmmKKKKmmAAAAAAMMMK....',
      '....KMMMMMAAAAmmKKKKmmAAAAMMMMMK....',
      '...KMMMMKKAAAAmmKKKKmmAAAMKKMMMMK...',
      '...KMMMK..KmmmmmmKKmmmmmMK..KMMMMK..',
      '..KMMMK...KmmmmKKKKmmmmKK...KMMKKK..',
      '..KKMKK...KKmKK..KKKmKK...KKKKK.....',
      '...KK......KK......KK.....KKK.......'
    ], 48, 36)),
    6: (g => [g, g])(padHD([
      '....KK......................KK......',
      '....KKK....................KhhK.....',
      '....KhhKK..................KhAK.....',
      '....KhAhhKK..............KKAAAAK....',
      '....KhAAAhK..............KhAAAMK....',
      '.....KhAAAAKK..........KKAAAAAK.....',
      '......KhAAAhhKKKKKKKKKKhhAAAAK......',
      '......KhAAAAAhhhhhhhhhhAAAAAAK......',
      '.....KhAAAAAAAAAAAAAAAAAAAAAAAK.....',
      '...KKhAAAAAAAAAAAAAAAAAAAAAAAAhKK...',
      '...KhAAAWWWWWWWWAAAAWWWWWWWWAAAhK...',
      '..KhAAAAWWWWWWWWAAAAWWWWWWWWAAAAAK..',
      '..KhAAWWWWWKKKWWAAAAWWWKKKWWWWAAAK..',
      '..KhAAWWWWKKKKWWAAAAWWKKKKWWWWAAAK..',
      '..KhAAWWWWKKKKWWMMMMWWKKKKWWWWAAAK..',
      '..KhAAWWWWKKKKWWMMMMWWKKKKWWWWAAAK..',
      '..KhAAWWWWWWWWMMMMMMMMWWWWWWWWAAAK..',
      '..KhAAWWWWWWWWMMMMMMMMWWWWWWWWAAAK..',
      '..KhAAAAAAAAAAMMMMMMMMAAAAAAAAAAAK..',
      '..KhAAAAAAAAAAMMMMMMMMAAAAAAAAAAAK..',
      '..KhAAAAAAAAAAAAMMMMAAAAAAAAAAAAAK..',
      '..KhAAAAAAAAAAAAMMMMAAAAAAAAAAAAAK..',
      '..KMMMAAAAAAAAAAAAAAAAAAAAAAAAMMMK..',
      '..KMMMAAAAAAAAAAAAAAAAAAAAAAAAMMMK..',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMMMK..',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMMMK...',
      '...KMMMMMMAAAAAAAAAAAAAAAAMMMMMMK...',
      '....KMMMMMAAAAAAAAAAAAAAAAMMMMMK....',
      '....KMMMMMMMAAAAAAAAAAAAMMMMMMMK....',
      '.....KMMMMMMAAAAAAAAAAAAMMMMMMK.....',
      '.....KKMMMMMMMAAAAAAAAMMMMMMMKK.....',
      '.......KMMMMMMAAAAAAAAMMMMMMK.......',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '.........KMMMMMMMMMMMMMMMMK.........',
      '.........KKMMMMMMMMMMMMMMKK.........',
      '...........KKMKKKKKKKKMKK...........',
      '............KK........KK............',
      '............KK........KK............',
      '..........KKMMKK....KKMMKK..........',
      '..........KKKKKK....KKKKKK..........'
    ], 48, 36)),
    7: (g => [g, g])(padHD([
      '....................................',
      '....................................',
      '.....KK..................KK.........',
      '...KKhhKK..............KKhhKK.......',
      '...KhAAhK..............KhAAhK.......',
      '..KhAAAAAKK..........KKAAAAAAK......',
      '..KhAAaaAhK..........KhAaaAAAK......',
      '..KhAAaaAAAKK......KKAAAaaAAAK......',
      '..KhAAAAAAAKKKKKKKKKKAAAAAAAAK......',
      '..KhAAAAAAAAAhhhhhhAAAAAAAAAAAK.....',
      '..KhAAAAAAAAAAAAAAAAAAAAAAAAAAK.....',
      '.KhAAAAAAAAAAAAAAAAAAAAAAAAAAAAKK...',
      'KhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAhK...',
      'KhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAK..',
      'KhAAAAWWWWKKAAAAAAAAAAAAKKWWWWAAAK..',
      'KhAAAAWWWWKKAAAAAAAAAAAAKKWWWWAAAK..',
      'KhAAAAWWKKKKAAAAAAAAAAAAKKKKWWAAAK..',
      'KhAAAAWWKKKKAAAAAAAAAAAAKKKKWWAAAK..',
      'KhAAAAAAAAAAAAAAKKKKAAAAAAAAAAAAAK..',
      'KhAAAAAAAAAAAAAAKKKKAAAAAAAAAAAAAK..',
      'KhAAAAAAAAAAAAKKRRRRKKAAAAAAAAAAAK..',
      'KhAAAAAAAAAAAAKKRRRRKKAAAAAAAAAAAK..',
      'KMMMAAAAAAAAAAAAKKKKAAAAAAAAAAMMMK..',
      'KMMMAAAAAAAAAAAAKKKKAAAAAAAAAAMMMK..',
      'KMMMAAAAWWWWWWWWWWWWWWWWWWWWAAMMMK..',
      'KMMMAAAAWWWWWWWWWWWWWWWWWWWWAAMMMK..',
      'KMMMAAAAWWKKWWKKWWKKWWKKWWKKWWMMMK..',
      'KMMMAAAAWWKKWWKKWWKKWWKKWWKKWWMMMK..',
      '.KMMMMAAAAAAAAAAAAAAAAAAAAAAAAMMMK..',
      '..KMMMAAAAAAAAAAAAAAAAAAAAAAAAMMK...',
      '..KMMMMMAAAAAAAAAAAAAAAAAAAAMMMKK...',
      '...KMMMMAAAAAAAAAAAAAAAAAAAAMMK.....',
      '...KKMMMMMMMAAAAAAAAAAAAMMMMMKK.....',
      '.....KMMMMMMAAAAAAAAAAAAMMMMK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMKK.......',
      '.......KKMKKMMMKKMMMKKMMMKK.........',
      '.......KKK..KMK..KMK..KMK...........',
      '........KK..KK....KK..KK............'
    ], 48, 36))
  };

  const WORLD3 = {
    id: 3,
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
    ally: { scale: 4, dy: 38, pal: PAL_COM, grids: COMPANION, hd: COMPANION_HD,
            bob: 5, jet: { hot: '#ffd040', cold: '#cc2222', at: [[5, 10]] } },
    /* 5, NE 7 — všech 7 bossů má 24 řádků, starý engine je kreslil
       měřítkem 5 a BSCALE = 7 je mrtvá konstanta. NEOPRAVOVAT. */
    bosses: { scale: 5, pals: BOSS_PALS, common: COMMON, grids: BOSS_SPRITES, hd: BOSS_HD },
    areas: AREAS,
    backdrop: backdrop
  };

  window.RPGSpriteWorld3 = WORLD3;
  if (window.RPGSpriteCore) window.RPGSprites3 = window.RPGSpriteCore.create(WORLD3);
})();
