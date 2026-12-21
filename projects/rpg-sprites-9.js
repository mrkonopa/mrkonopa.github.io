/* ════════════════════════════════════════════════════════════════════
   rpg-sprites-9.js — svět 9. ročníku (NULL_BYTE) pro rpg-sprite-core
   ────────────────────────────────────────────────────────────────────
   Fáze 03. Tenhle soubor je JEN DATA + pozadí. Žádná smyčka, žádné
   kreslení spritu, žádné efekty — to všechno je ve sdíleném jádru.

   Načítat POŘADÍ (obojí plain <script>, bez defer):
     <script src="rpg-sprite-core.js"></script>
     <script src="rpg-sprites-9.js"></script>

   Bez jádra se nedefinuje NIC (window.RPGSprites9 zůstane undefined)
   a hra jede dál na emoji animacích. Žádná záložní kopie enginu.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ══════════════ HRDINA — 20 × 29, kouká doprava ══════════════
     Znaky: K obrys · 1–4 čtyřtónový ramp světa (1 = nejtmavší, JEN vnitřní
     stín) · O rim light (barvu dodává jádro z neonu oblasti) · A/a akcent ·
     W/w čepel · Y/y zlato · G/g bota.
     Ramp 1–4 i sdílené barvy jsou TOTOŽNÉ s fází 01 (rpg-hero-portraits.js). */
  const PAL_HERO = {
    K: '#05070c',
    1: '#082029', 2: '#0f3a48', 3: '#175a6b', 4: '#2f92a4',
    A: '#19e6e6', a: '#0e8a8a',
    W: '#eef4ff', w: '#93a1bd',
    Y: '#f4d03f', y: '#9a7a12',
    G: '#3d465e', g: '#8b98b5'
  };

  /* Skiny z obchodu — přebarvují jen ramp a akcent; obrys K, čepel W/w,
     zlato Y/y a boty G/g zůstávají, takže žádný znak nezůstane nedefinovaný.
     ID zůstávají stejná jako dnes (obchod je prodává). */
  const HERO_SKINS = {
    'skin-gold':    { 2: '#4a3a0e', 3: '#8a6a12', 4: '#caa12a', A: '#fff0b0', a: '#c9a227' },
    'skin-red':     { 2: '#3d0d14', 3: '#7a1a26', 4: '#c23a48', A: '#ff6b6b', a: '#a02020' },
    'skin-emerald': { 2: '#0a3323', 3: '#0f6b45', 4: '#2aa877', A: '#39ff9e', a: '#1a8a5a' },
    'skin-ghost':   { 2: '#1d1733', 3: '#3a2d63', 4: '#6a55a8', A: '#c08aff', a: '#7a4fd0' },
    'skin-stealth': { 2: '#14161c', 3: '#262a33', 4: '#4a515e', A: '#9fb0c8', a: '#5a6a85' }
  };

  const IDLE0 = [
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
  ];

  /* ── pomocné transformace: pózy vznikají z IDLE, ne opisem ──
     Šetří to ~3 kB a hlavně to zaručuje, že se pózy nerozejdou. */
  const W = IDLE0[0].length;
  function clone(g) { return g.slice(); }
  function paste(g, r, c, s) {
    const row = g[r];
    g[r] = (row.slice(0, c) + s + row.slice(c + s.length)).slice(0, W);
  }
  function stripSword(g) {                       // odebere svislý meč (sl. 14–18, jen ř. 0–19: pravá bota v ř. 24–27 sahá do sl. 14
    return g.map((row, y) => y >= 20 ? row : row.slice(0, 14) + '.....' + row.slice(19));   // a v nápřahu, seku i výstřelu byla useknutá, 20. 12. 2026)
  }

  /* Dýchání: o řádek níž se posune JEN horní polovina (hlava, trup, meč).
     Nohy a boty zůstávají — chodidla se nesmí hýbat, jinak sprite poskakuje
     nad zemí a kontaktní stín se odlepí. Oba snímky mají 28 pokreslených řádků. */
  const IDLE1 = ['.'.repeat(W)].concat(IDLE0.slice(0, 17)).concat(IDLE0.slice(18));

  const WINDUP = stripSword(clone(IDLE0));                    // nápřah nad hlavu
  paste(WINDUP, 0, 12, 'KWWWWWK');
  paste(WINDUP, 1, 13, 'KwWWWK');
  paste(WINDUP, 2, 15, 'KYYK');

  const SLASH = stripSword(clone(IDLE0));                     // seknutí vodorovně
  paste(SLASH, 12, 13, 'KWWWWWK');
  paste(SLASH, 13, 13, 'KwWWWwK');

  const CAST = clone(IDLE0);                                  // kouzlo: orb u ruky
  paste(CAST, 1, 0, 'AA');
  paste(CAST, 2, 0, 'AAA');
  paste(CAST, 3, 0, 'aAa');
  paste(CAST, 4, 0, '.A.');

  const SHOOT = stripSword(clone(IDLE0));                     // střelba: paže vpřed
  paste(SHOOT, 13, 13, 'KGGWWA');
  paste(SHOOT, 14, 13, 'KKK');

  /* Zásah: akcent zhasne, rim se schová (hrdina „ztmavne"). Bez nových znaků. */
  const HIT = IDLE0.map(r => r.replace(/A/g, 'a').replace(/O/g, 'K'));

  /* ══════════════ ANDROID PARŤÁK — 14 × 14, levituje ══════════════
     Beze změny proti dnešnímu enginu (funguje, neredesignujeme ho). */
  const PAL_AND = { K: '#0a0c12', h: '#b3bbca', G: '#8a97ad', g: '#5a6a85', C: '#19e6e6', W: '#e8ecf5' };
  const ANDROID = [[
    '......KC......',
    '......KK......',
    '....KKKKKK....',
    '...KGGGGGGK...',
    '..KGgWCCWgGK..',
    '..KGgWCCWgGK..',
    '..KGgCCCCgGK..',
    '..KGgWCCWgGK..',
    '..KGgWCCWgGK..',
    '...KGGGGGGK...',
    '....KKKKKK....',
    '....KG..GK....',
    '.....K..K.....',
    '......KK......'
  ], [
    '......KC......',
    '......KK......',
    '....KKKKKK....',
    '...KGGGGGGK...',
    '..KGgWWWWgGK..',
    '..KGgWCCWgGK..',
    '..KGgCCCCgGK..',
    '..KGgWCCWgGK..',
    '..KGgWCCWgGK..',
    '...KGGGGGGK...',
    '....KKKKKK....',
    '....KG..GK....',
    '.....K..K.....',
    '......KK......'
  ]];

  /* ══════════════ BOSSOVÉ — 18 × 24, koukají doleva ══════════════
     Mřížky se ve fázi 03 NEMĚNÍ (7 archetypů, ověřené v provozu).
     Rim light dostávají automaticky z jádra — proto v mřížkách žádné 'O'.
     Znaky: K obrys · A/a akcent oblasti · M/m tělo · W bílá · R oko. */
  const BOSS_PALS = {
    1: { A: '#19e6e6', h: '#7f899c', a: '#0d7a7a', M: '#3a4a66', m: '#28354d' },
    2: { A: '#f4d03f', h: '#f8e082', a: '#9a7d10', M: '#5c4a22', m: '#3d3217' },
    3: { A: '#39ff9e', h: '#76897f', a: '#157a4a', M: '#2d4a3a', m: '#1d3328' },
    4: { A: '#ff5dd5', h: '#897689', a: '#8a2a72', M: '#4a2d4a', m: '#331d33' },
    5: { A: '#5dade2', h: '#767f89', a: '#28628f', M: '#2d3a4a', m: '#1d2833' },
    6: { A: '#45e0c0', h: '#86ebd6', a: '#1d7a66', M: '#2d4a44', m: '#1d332f' },
    7: { A: '#ff5d7f', h: '#89767c', a: '#8f2a44', M: '#4a2d35', m: '#331d23' }
  };
  const COMMON = { K: '#0a0c12', W: '#e8ecf5', R: '#ff3355' };

  const E = '..................';
  const BOSS = {
    1: [[  // strážní bot
      E, '...KKKKKKKKKK.....', '..KMMMMMMMMMMK....', '..KMKKKKKKKKMK....',
      '..KMKAAKKAAKMK....', '..KMKAAKKAAKMK....', '..KMKKKKKKKKMK....', '..KmMMMMMMMMmK....',
      '...KKKMMMMKKK.....', '..KAAKMmmMKAAK....', '.KMMMKMmmMKMMMK...', '.KmmmKMMMMKmmmK...',
      '.KKKKKMMMMKKKKK...', '....KMMMMMMMMK....', '....KmMMMMMmMK....', '....KMMMMMMMMK....',
      '....KMMKKMMK......', '....KMMK.KMMK.....', '....KmmK.KmmK.....', '...KKKKK.KKKKK....',
      E, E, E, E
    ], [
      E, E, '...KKKKKKKKKK.....', '..KMMMMMMMMMMK....', '..KMKKKKKKKKMK....',
      '..KMKAAKKAAKMK....', '..KMKAAKKAAKMK....', '..KMKKKKKKKKMK....', '..KmMMMMMMMMmK....',
      '...KKKMMMMKKK.....', '..KAAKMmmMKAAK....', '.KMMMKMmmMKMMMK...', '.KmmmKMMMMKmmmK...',
      '.KKKKKMMMMKKKKK...', '....KMMMMMMMMK....', '....KmMMMMMmMK....', '....KMMMMMMMMK....',
      '....KMMKKMMK......', '....KMMK.KMMK.....', '....KmmK.KmmK.....', '...KKKKK.KKKKK....',
      E, E, E
    ]],
    2: [[  // reaktorové jádro
      E, '......KKKKKK......', '....KKAAAAAAKK....', '...KAAaaaaaaAAK...',
      '..KAaaMMMMMMaaAK..', '.KAaMMWWWWMMMMaAK.', '.KAaMWWAAWWMMMaAK.', 'KAaMMWAAAAWMMMMaAK',
      'KAaMMWAAAAWMMMMaAK', 'KAaMMWWAAWWMMMMaAK', '.KAaMMWWWWMMMMaAK.', '.KAaaMMMMMMMMaaAK.',
      '..KAaaaaaaaaaaAK..', '...KAAaaaaaaAAK...', '....KKAAAAAAKK....', '......KKKKKK......',
      E, E, E, E, E, E, E, E
    ], [
      E, '......KKKKKK......', '....KKAAAAAAKK....', '...KAAaaaaaaAAK...',
      '..KAaaMMMMMMaaAK..', '.KAaMMMWWWWMMMaAK.', '.KAaMMWWAAWWMMaAK.', 'KAaMMMWAAAAWMMMaAK',
      'KAaMMMWAAAAWMMMaAK', 'KAaMMMWWAAWWMMMaAK', '.KAaMMMWWWWMMMaAK.', '.KAaaMMMMMMMMaaAK.',
      '..KAaaaaaaaaaaAK..', '...KAAaaaaaaAAK...', '....KKAAAAAAKK....', '......KKKKKK......',
      E, E, E, E, E, E, E, E
    ]],
    3: [[  // procesorový golem
      E, '..KK..........KK..', '..KAK........KAK..', '...KAK......KAK...',
      '..KKKKKKKKKKKKKK..', '.KMMMMMMMMMMMMMMK.', '.KMKKKKKKKKKKKKMK.', '.KMKAAKAAKAAKAKMK.',
      '.KMKKKKKKKKKKKKMK.', '.KMKAKAAKAAKAAKMK.', '.KMKKKKKKKKKKKKMK.', '.KmMMMMMMMMMMMMmK.',
      '..KKKKKKKKKKKKKK..', '...KAK......KAK...', '..KAK........KAK..', '..KK..........KK..',
      E, E, E, E, E, E, E, E
    ], [
      E, '..KK..........KK..', '...KAK......KAK...', '..KAK........KAK..',
      '..KKKKKKKKKKKKKK..', '.KMMMMMMMMMMMMMMK.', '.KMKKKKKKKKKKKKMK.', '.KMKAKAAKAAKAAKMK.',
      '.KMKKKKKKKKKKKKMK.', '.KMKAAKAAKAKAAKMK.', '.KMKKKKKKKKKKKKMK.', '.KmMMMMMMMMMMMMmK.',
      '..KKKKKKKKKKKKKK..', '..KAK........KAK..', '...KAK......KAK...', '..KK..........KK..',
      E, E, E, E, E, E, E, E
    ]],
    4: [[  // glitch wraith
      E, '.....KKKKKKK......', '...KKMMMMMMMKK....', '..KMMMMMMMMMMMK...',
      '.KMMRRKMMMKRRMMK..', '.KMMRRKMMMKRRMMK..', '.KMMMMMMMMMMMMMK..', '..KMMMKKKKKMMMK...',
      '.KMMMMMMMMMMMMMK..', 'KAAKMMMMMMMMMKAAK.', '.KKMMMKMMMKMMMKK..', '..KMMK.KMK.KMMK...',
      '..KMK...K...KMK...', '...K..KAK.K..K....', '......K.K.A.......', '....A.....K.......',
      E, E, E, E, E, E, E, E
    ], [
      E, '.....KKKKKKK......', '...KKMMMMMMMKK....', '..KMMMMMMMMMMMK...',
      '.KMMRRKMMMKRRMMK..', '.KMMRRKMMMKRRMMK..', '.KMMMMMMMMMMMMMK..', '..KMMMKKKKKMMMK...',
      '.KMMMMMMMMMMMMMK..', 'KAAKMMMMMMMMMKAAK.', '.KKMMKMMMMKMMMKK..', '..KMK.KMMK..KMK...',
      '..KK...KK....K....', '....K.A...KA......', '...A....K....K....', '......K....A......',
      E, E, E, E, E, E, E, E
    ]],
    5: [[  // síťový pavouk
      E, '.KK.....KK.....KK.', '..KK...KAK....KK..', '...KK..KAK...KK...',
      '....KKKKKKKKKK....', '...KKMMMMMMMKK....', '..KMMMMMMMMMMMK...', '.KMMKAAKMKAAKMMK..',
      '.KMMKAAKMKAAKMMK..', '.KMMMMMMMMMMMMK...', '..KmMMKKKKKMMmK...', '...KKKMMMMMKKK....',
      '..KK..KMMMK..KK...', '.KK...KKKKK...KK..', 'KK...KK...KK...KK.', 'K....K.....K....K.',
      E, E, E, E, E, E, E, E
    ], [
      E, '.KK.....KK.....KK.', '..KK...KAK....KK..', '...KK..KAK...KK...',
      '....KKKKKKKKKK....', '...KKMMMMMMMKK....', '..KMMMMMMMMMMMK...', '.KMMKAAKMKAAKMMK..',
      '.KMMKAAKMKAAKMMK..', '.KMMMMMMMMMMMMK...', '..KmMMKKKKKMMmK...', '...KKKMMMMMKKK....',
      '...KK.KMMMK.KK....', '..KK..KKKKK..KK...', '.KK..KK...KK..KK..', '.K...K.....K...K..',
      E, E, E, E, E, E, E, E
    ]],
    6: [[  // monitor s anténou
      '........KAK.......', '........KAK.......', '....KKKKKKKKKK....', '..KKMMMMMMMMMMKK..',
      '.KMMKKKKKKKKKKMMK.', '.KMKAAAAAAAAAAKMK.', '.KMKAWAAAAAWAAKMK.', '.KMKAAAAAAAAAAKMK.',
      '.KMKAAKAAAKAAAKMK.', '.KMKAAAAAAAAAAKMK.', '.KMMKKKKKKKKKKMMK.', '..KKMMMMMMMMMMKK..',
      '....KKKKKKKKKK....', '.....KMK..KMK.....', '.....KMK..KMK.....', '.....KmK..KmK.....',
      '....KKKK..KKKK....', E, E, E, E, E, E, E
    ], [
      '........KAK.......', '........KAK.......', '....KKKKKKKKKK....', '..KKMMMMMMMMMMKK..',
      '.KMMKKKKKKKKKKMMK.', '.KMKAAAAAAAAAAKMK.', '.KMKAAWAAAAAWAKMK.', '.KMKAAAAAAAAAAKMK.',
      '.KMKAAAKAAAKAAKMK.', '.KMKAAAAAAAAAAKMK.', '.KMMKKKKKKKKKKMMK.', '..KKMMMMMMMMMMKK..',
      '....KKKKKKKKKK....', '.....KMK..KMK.....', '.....KMK..KMK.....', '.....KmK..KmK.....',
      '....KKKK..KKKK....', E, E, E, E, E, E, E
    ]],
    7: [[  // jádro systému
      E, '....KKKKKKKKKK....', '..KKMMMMMMMMMMKK..', '.KMMMKKKKKKKKMMMK.',
      '.KMKKAAAAAAAAKKMK.', 'KMKAAaaaaaaaaAAKMK', 'KMKAaWWWWWWWWaAKMK', 'KMKAaWWRRRRWWaAKMK',
      'KMKAaWRRRRRRWaAKMK', 'KMKAaWRRKKRRWaAKMK', 'KMKAaWWRRRRWWaAKMK', 'KMKAaWWWWWWWWaAKMK',
      '.KMKAAaaaaaaAAKMK.', '.KMKKAAAAAAAAKKMK.', '.KMMMKKKKKKKKMMMK.', '..KKMMMMMMMMMMKK..',
      '....KKKKKKKKKK....', E, E, E, E, E, E, E
    ], [
      E, '....KKKKKKKKKK....', '..KKMMMMMMMMMMKK..', '.KMMMKKKKKKKKMMMK.',
      '.KMKKAAAAAAAAKKMK.', 'KMKAAaaaaaaaaAAKMK', 'KMKAaWWWWWWWWaAKMK', 'KMKAaWWWWWWWWaAKMK',
      'KMKAaWWRRRRWWaAKMK', 'KMKAaWRRKKRRWaAKMK', 'KMKAaWWRRRRWWaAKMK', 'KMKAaWWWWWWWWaAKMK',
      '.KMKAAaaaaaaAAKMK.', '.KMKKAAAAAAAAKKMK.', '.KMMMKKKKKKKKMMMK.', '..KKMMMMMMMMMMKK..',
      '....KKKKKKKKKK....', E, E, E, E, E, E, E
    ]]
  };

  /* ══════════════ OBLASTI: neon = barva rim lightu i pozadí ══════════════ */
  const AREAS = {
    1: { neon: '#3fd6e0', name: 'brána systému' },
    2: { neon: '#ff5a8a', name: 'reaktor' },
    3: { neon: '#5affc0', name: 'procesor' },
    4: { neon: '#c06aff', name: 'glitch zóna' },
    5: { neon: '#ffb03a', name: 'síť' },
    6: { neon: '#4a8aff', name: 'monitoring' },
    7: { neon: '#3fe06a', name: 'jádro' }
  };

  /* ══════════════ POZADÍ ══════════════
     Rozdělené na statické (jednou do off-screen plátna) a pohyblivé
     (jen dvě vrstvy, ať to na Chromebooku neskáče). Žádné filtry ani blur. */
  /* ════════ HD pozadí (jen ?hd=1; 21. 12. 2026, po vzoru 5. ročníku) ════════
     Stejné město jako původní malíř (věže a okna na stejných místech, neon oblasti), ale tenké čáry v bodech displeje,
     věže se střechou v neonu, měkká záře obzoru; statická vrstva jednou do keše, pohyblivá (ubíhající mřížka a datový déšť)
     každý snímek. Plátno zůstává průhledné jako dřív a pod obzorem nic nesvítí víc než v původní kresbě. */
  function paintStaticHD(g, env) {
    const { w, h, horizon, rnd, rgba, neon } = env;
    for (let i = 0; i < 24; i++) {                                         // datové tečky (stejné losy)
      const x = Math.floor(rnd() * w), y = Math.floor(rnd() * (horizon - 6));
      g.globalAlpha = 0.45; g.fillStyle = rnd() < 0.5 ? rgba(1) : '#6a7a98';
      g.fillRect(x + 0.25, y + 0.25, 0.6, 0.6);
    }
    g.globalAlpha = 1;
    let tx = 8;                                                            // věže: tmavé, nahoře lem v neonu, okna menší a ostřejší
    while (tx < w) {
      const tw = 14 + Math.floor(rnd() * 22), th = 18 + Math.floor(rnd() * 48);
      const vg = g.createLinearGradient(0, horizon - th, 0, horizon);
      vg.addColorStop(0, '#121726'); vg.addColorStop(1, '#0a0d15');
      g.globalAlpha = 0.9; g.fillStyle = vg; g.fillRect(tx, horizon - th, tw, th);
      g.globalAlpha = 0.5; g.fillStyle = rgba(1); g.fillRect(tx, horizon - th, tw, 0.5);
      for (let wy = horizon - th + 4; wy < horizon - 4; wy += 6)
        for (let wx = tx + 3; wx < tx + tw - 2; wx += 5)
          if (rnd() < 0.45) { g.globalAlpha = 0.35 + rnd() * 0.4; g.fillStyle = rgba(1); g.fillRect(wx + 0.25, wy, 1.5, 1.5); }
      tx += tw + 5 + Math.floor(rnd() * 10);
    }
    const zg = g.createLinearGradient(0, horizon - 10, 0, horizon);        // záře nad obzorem
    zg.addColorStop(0, rgba(0)); zg.addColorStop(1, rgba(0.16));
    g.globalAlpha = 1; g.fillStyle = zg; g.fillRect(0, horizon - 10, w, 10);
    g.globalAlpha = 0.8; g.fillStyle = rgba(1); g.fillRect(0, horizon - 1, w, 0.75);
    const dg = g.createLinearGradient(0, horizon, 0, horizon + 5);         // pás pod obzorem jako původní (0,12), jen měkce
    dg.addColorStop(0, rgba(0.14)); dg.addColorStop(1, rgba(0));
    g.globalAlpha = 1; g.fillStyle = dg; g.fillRect(0, horizon, w, 5);
    g.strokeStyle = rgba(0.3); g.lineWidth = 0.6;                         // perspektivní paprsky
    for (let gx = -6; gx <= 6; gx++) { g.beginPath(); g.moveTo(w * 0.5, horizon); g.lineTo(w / 2 + gx * (w / 9), h); g.stroke(); }
  }
  function paintAnimHD(g, env) {
    const { w, h, horizon, now, rgba, rnd } = env;
    g.save();
    g.strokeStyle = rgba(0.32); g.lineWidth = 0.6;
    const scroll = (now / 1400) % 1;                                       // ubíhající mřížka
    for (let r = 0; r < 8; r++) {
      const t = (r + scroll) / 8, y = horizon + t * t * (h - horizon);
      g.globalAlpha = 0.08 + 0.3 * t; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 9; i++) {                                          // datový déšť: tenké pruhy, hlava jasná, ocas slábne
      const x = Math.floor((i / 9) * w) + Math.floor(rnd() * 8);
      const yy = ((now / 1000 * (36 + rnd() * 60)) + rnd() * h) % (horizon + 18);
      const lg = g.createLinearGradient(0, yy - 22, 0, yy + 2);
      lg.addColorStop(0, rgba(0)); lg.addColorStop(1, rgba(0.55));
      g.fillStyle = lg; g.fillRect(x, yy - 22, 0.8, 24);
      g.fillStyle = rgba(0.8); g.fillRect(x - 0.2, yy, 1.2, 1.2);
    }
    g.restore();
  }

  const backdrop = {
    horizon: 0.46,
    paintStatic(g, env) {
      const { w, h, horizon, rnd, rgba, neon } = env;
      for (let i = 0; i < 24; i++) {                       // datové tečky
        const x = Math.floor(rnd() * w), y = Math.floor(rnd() * (horizon - 6));
        g.globalAlpha = 0.4;
        g.fillStyle = rnd() < 0.5 ? rgba(1) : '#6a7a98';
        g.fillRect(x, y, 1, 1);
      }
      g.globalAlpha = 1;
      let tx = 8;                                          // silueta věží s okny
      while (tx < w) {
        const tw = 14 + Math.floor(rnd() * 22), th = 18 + Math.floor(rnd() * 48);
        g.globalAlpha = 0.85; g.fillStyle = '#0d1019';
        g.fillRect(tx, horizon - th, tw, th);
        for (let wy = horizon - th + 4; wy < horizon - 4; wy += 6)
          for (let wx = tx + 3; wx < tx + tw - 2; wx += 5)
            if (rnd() < 0.45) { g.globalAlpha = 0.4 + rnd() * 0.4; g.fillStyle = rgba(1); g.fillRect(wx, wy, 2, 2); }
        tx += tw + 5 + Math.floor(rnd() * 10);
      }
      g.globalAlpha = 0.7; g.fillStyle = rgba(1); g.fillRect(0, horizon - 1, w, 1);
      g.globalAlpha = 0.12; g.fillStyle = neon; g.fillRect(0, horizon, w, 4);
      g.globalAlpha = 1;
      g.strokeStyle = rgba(0.32); g.lineWidth = 1;          // perspektivní paprsky
      for (let gx = -6; gx <= 6; gx++) {
        g.beginPath(); g.moveTo(Math.round(w * 0.5), horizon); g.lineTo(w / 2 + gx * (w / 9), h); g.stroke();
      }
    },
    paintAnim(g, env) {
      const { w, h, horizon, now, rgba, rnd } = env;
      g.strokeStyle = rgba(0.32); g.lineWidth = 1;
      const scroll = (now / 1400) % 1;                      // ubíhající mřížka
      for (let r = 0; r < 8; r++) {
        const t = (r + scroll) / 8, y = horizon + t * t * (h - horizon);
        g.globalAlpha = 0.08 + 0.3 * t;
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      }
      g.globalAlpha = 1;
      for (let i = 0; i < 9; i++) {                         // datový déšť
        const x = Math.floor((i / 9) * w) + Math.floor(rnd() * 8);
        const yy = ((now / 1000 * (36 + rnd() * 60)) + rnd() * h) % (horizon + 18);
        for (let k = 0; k < 5; k++) {
          g.globalAlpha = 0.5 - k * 0.1; g.fillStyle = rgba(1);
          g.fillRect(x, yy - k * 5, 1, 3);
        }
      }
      g.globalAlpha = 1;
    },
    /* jen v HD režimu jádra (?hd=1); bez nich nebo mimo HD platí původní malíř výše */
    paintStaticHD, paintAnimHD
  };

  /* ══════════════ popis světa ══════════════ */
  /* ══ HD kresby (jen za ?hd=1; 20. 12. 2026, stejný postup jako 3.–7. ročník) ══
     Mřížky ve 2× jemnějším rozlišení (každá buňka původní kresby = 2 × 2 body): zaoblená silueta s obrysem 1 bod,
     světlo nahoře a stín dole, hacker v kápi s hledím a mečem, android jako parťák. Oči a ostatní detaily (bělmo, červená, obrys či zornice u nich, drobné samostatné
     kousky) jsou PŘESNĚ 2× původní kresby — strojové zjemnění je jinak kazí (KONTROLY #184). Jádro je v HD kreslí ostře
     v celých bodech displeje. Hrdina jen ve znacích, které skiny přebarví, nebo pevných; bossové a parťák mají navíc
     světlý tón `h` své hlavní barvy. Pózy se odvozují z IDLE0_HD stejně jako z IDLE0 (×2): nádech vypouští řádky 34–35 (jako původní řádek 17) a posune o ně jen horní polovinu, nohy zůstávají.
     Bossové i parťák mají dva různé snímky, proto i dva HD snímky. */
  const padHD = (rows, n, w) => rows.concat(Array(n - rows.length).fill('.'.repeat(w)));
  const W2 = 40;
  const IDLE0_HD = padHD([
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
    '....OO44YYYYYYYYYYYY3333222YYYYYYYYYYK..',
    '....OO44YYYYYYYYYYYY3333222YYYYYYYYYYK..',
    '....OO443333333333333333222K..KyyyYKK...',
    '....OO443333333333333333222K..KyyyK.....',
    '....K2223333333333333322222K..KKyKK.....',
    '.....K2233333333KK333322222K...KK.......',
    '.....K233333333K..K33333333K............',
    '......KO3333333K..KO3333333K............',
    '......OO4433333K..OO4433333K............',
    '......OO4433333K..OO4433333K............',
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
    '.....KKKKKKKKKK....KKKKKKKKKK...........'
  ], 58, W2);
  const paste2 = (gr, r, c, s) => { gr[r] = (gr[r].slice(0, c) + s + gr[r].slice(c + s.length)).slice(0, W2); };
  function stripProp2(gr) {                     // jako stripSword: svislý meč ve sloupcích 28–37
    return bezOstruvku(gr.map((r, y) => y >= 40 ? r : r.slice(0, 28) + '..........' + r.slice(38)));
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
  paste2(SLASH_HD, 24, 27, 'KKKKKKKKKKKK'); paste2(SLASH_HD, 25, 26, 'KWWWWWWWWWWWWK');
  paste2(SLASH_HD, 26, 26, 'KwwWWWWWWWWwwK'); paste2(SLASH_HD, 27, 27, 'KKKKKKKKKKKK');
  const SHOOT_HD = stripProp2(IDLE0_HD.slice());
  paste2(SHOOT_HD, 26, 26, 'KGGGGGWWWWAA'); paste2(SHOOT_HD, 27, 26, 'KGGGGGwwwwAA'); paste2(SHOOT_HD, 28, 26, 'KKKKKK');
  /* Ruce (20. 12. 2026, Vojta: „doladit ruce a detaily“): rukáv, manžeta a dlaň u rekvizity, zdvižená paže v nápřahu,
     pěst na jílci v seku a výstřelu, zdvižená dlaň při kouzlu. Paže k pózám se kreslí do kresby BEZ ruky u rekvizity,
     ruka u rekvizity se do IDLE0_HD přidá až potom (nádech, kouzlo i zásah ji zdědí). k2 = paste2, kde '_' nechá bod. */
  const k2 = (gr, r, c, s) => { gr[r] = gr[r].split('').map((z, x) => (x >= c && x < c + s.length && s[x - c] !== '_') ? s[x - c] : z).join(''); };
  k2(WINDUP_HD, 3, 26, '_KKKKK'); k2(WINDUP_HD, 4, 26, 'K44442K'); k2(WINDUP_HD, 5, 26, 'K4KKK2K');
  k2(WINDUP_HD, 6, 26, 'K44442K'); k2(WINDUP_HD, 7, 26, 'K2KKK2K'); k2(WINDUP_HD, 8, 26, 'K22222K');
  k2(WINDUP_HD, 9, 26, 'KKAAaKK'); k2(WINDUP_HD, 10, 28, 'K332K'); k2(WINDUP_HD, 11, 28, 'K332K');
  k2(WINDUP_HD, 12, 28, 'K332K'); k2(WINDUP_HD, 13, 28, 'K332K'); k2(WINDUP_HD, 14, 28, 'K332K');
  k2(WINDUP_HD, 15, 28, 'K332K'); k2(WINDUP_HD, 16, 28, 'K332K'); k2(WINDUP_HD, 17, 27, 'K3332K');
  k2(WINDUP_HD, 18, 26, '333332K'); k2(WINDUP_HD, 19, 27, '22222K'); k2(WINDUP_HD, 20, 27, 'KKKKK');
  k2(SLASH_HD, 22, 21, '_KKKKK_'); k2(SLASH_HD, 23, 21, 'K44442K'); k2(SLASH_HD, 24, 21, 'K4KKK2K');
  k2(SLASH_HD, 25, 21, 'K44442K'); k2(SLASH_HD, 26, 21, 'K2KKK2K'); k2(SLASH_HD, 27, 21, 'K22222K');
  k2(SLASH_HD, 28, 21, '_KKKKK_'); k2(SLASH_HD, 22, 28, 'KK'); k2(SLASH_HD, 23, 27, 'KYK');
  k2(SLASH_HD, 24, 27, 'KYK'); k2(SLASH_HD, 25, 27, 'KYy'); k2(SLASH_HD, 26, 27, 'KYy');
  k2(SLASH_HD, 27, 27, 'KYK'); k2(SLASH_HD, 28, 27, 'KYK'); k2(SLASH_HD, 29, 27, 'KyK');
  k2(SLASH_HD, 30, 28, 'K'); k2(SLASH_HD, 30, 27, 'K'); k2(SLASH_HD, 31, 27, 'K');
  k2(SHOOT_HD, 24, 26, '_KKKK_'); k2(SHOOT_HD, 25, 26, 'K4442K'); k2(SHOOT_HD, 26, 26, 'K4KK2K');
  k2(SHOOT_HD, 27, 26, 'K4442K'); k2(SHOOT_HD, 28, 26, 'K2KK2K'); k2(SHOOT_HD, 29, 26, 'K2222K');
  k2(SHOOT_HD, 30, 26, '_KKKK_'); k2(SHOOT_HD, 30, 27, 'K'); k2(SHOOT_HD, 31, 27, 'K');
  k2(IDLE0_HD, 30, 27, 'K'); k2(IDLE0_HD, 31, 27, 'K'); k2(IDLE0_HD, 32, 26, 'K332A');
  k2(IDLE0_HD, 33, 26, 'K332A'); k2(IDLE0_HD, 34, 26, 'K332A'); k2(IDLE0_HD, 35, 26, 'KKKKA');
  k2(IDLE0_HD, 31, 29, '_KKKKK_'); k2(IDLE0_HD, 32, 29, 'K44442K'); k2(IDLE0_HD, 33, 29, 'K4KKK2K');
  k2(IDLE0_HD, 34, 29, 'K44442K'); k2(IDLE0_HD, 35, 29, 'K2KKK2K'); k2(IDLE0_HD, 36, 29, 'K22222K');
  k2(IDLE0_HD, 37, 29, '_KKKKK_'); k2(IDLE0_HD, 38, 31, 'KYK'); k2(IDLE0_HD, 39, 32, 'K');
  const IDLE1_HD = ['.'.repeat(W2), '.'.repeat(W2)].concat(IDLE0_HD.slice(0, 34)).concat(IDLE0_HD.slice(36));
  const CAST_HD = IDLE0_HD.slice();
  paste2(CAST_HD, 2, 2, 'A'); paste2(CAST_HD, 3, 1, 'AAA'); paste2(CAST_HD, 4, 0, 'AAAAA');
  paste2(CAST_HD, 5, 1, 'AAA'); paste2(CAST_HD, 6, 2, 'A');
  paste2(CAST_HD, 7, 4, 'a'); paste2(CAST_HD, 8, 3, 'aAa'); paste2(CAST_HD, 9, 4, 'a');
  k2(CAST_HD, 10, 1, '_K_K_K_'); k2(CAST_HD, 11, 1, 'K4K4K4K'); k2(CAST_HD, 12, 1, 'K4K4K4K');
  k2(CAST_HD, 13, 1, 'K44442K'); k2(CAST_HD, 14, 1, 'K22222K'); k2(CAST_HD, 15, 1, 'KKAAaKK');
  k2(CAST_HD, 16, 2, 'K332K'); k2(CAST_HD, 17, 2, 'K332K'); k2(CAST_HD, 18, 3, 'K332');
  k2(CAST_HD, 19, 4, 'K32');
  const HIT_HD = IDLE0_HD.map(r => r.replace(/A/g, 'a').replace(/O/g, 'K'));
  const ANDROID_HD = [
padHD([
    '............KKCC............',
    '............KCCC............',
    '............KKCK............',
    '...........KKKKKK...........',
    '.........KKKKKKKKKK.........',
    '.......KKhhGGGGGGhhKK.......',
    '.......KhGGGGGGGGGGhK.......',
    '.....KKGGGGGGGGGGGGGGKK.....',
    '.....KhGggWWCCCCWWggGhK.....',
    '....KhGGggWWCCCCWWggGGGK....',
    '....KhGGggWWCCCCWWggGGGK....',
    '....KhGGggWWCCCCWWggGGGK....',
    '....KhGGggCCCCCCCCggGGGK....',
    '....KhGGggCCCCCCCCggGGGK....',
    '....KhGGggWWCCCCWWggGGGK....',
    '....KhGGggWWCCCCWWggGGGK....',
    '....KhGGggWWCCCCWWggGGGK....',
    '.....KhGggWWCCCCWWggGgK.....',
    '.....KKGGGGGGGGGGGGGGKK.....',
    '.......KhGGGGGGGGGGGK.......',
    '.......KhGGGGggGGGGGK.......',
    '........KKGGKKKKGGKK........',
    '........KhGGK..KhGGK........',
    '.........KhK....KhK.........',
    '.........KhK....KhK.........',
    '..........KK....KK..........',
    '............KKKK............',
    '............KKKK............'
  ], 28, 28),
padHD([
    '............KKCC............',
    '............KCCC............',
    '............KKCK............',
    '...........KKKKKK...........',
    '.........KKKKKKKKKK.........',
    '.......KKhhGGGGGGhhKK.......',
    '.......KhGGGGGGGGGGhK.......',
    '.....KKGGGGGGGGGGGGGGKK.....',
    '.....KhGggWWWWWWWWggGhK.....',
    '....KhGGggWWWWWWWWggGGGK....',
    '....KhGGggWWCCCCWWggGGGK....',
    '....KhGGggWWCCCCWWggGGGK....',
    '....KhGGggCCCCCCCCggGGGK....',
    '....KhGGggCCCCCCCCggGGGK....',
    '....KhGGggWWCCCCWWggGGGK....',
    '....KhGGggWWCCCCWWggGGGK....',
    '....KhGGggWWCCCCWWggGGGK....',
    '.....KhGggWWCCCCWWggGgK.....',
    '.....KKGGGGGGGGGGGGGGKK.....',
    '.......KhGGGGGGGGGGGK.......',
    '.......KhGGGGggGGGGGK.......',
    '........KKGGKKKKGGKK........',
    '........KhGGK..KhGGK........',
    '.........KhK....KhK.........',
    '.........KhK....KhK.........',
    '..........KK....KK..........',
    '............KKKK............',
    '............KKKK............'
  ], 28, 28)];
  const BOSS_HD = {
    1: [
    padHD([
      '....................................',
      '....................................',
      '.......KKKKKKKKKKKKKKKKKK...........',
      '.....KKhhhhhhhhhhhhhhhhhhKK.........',
      '.....KhMMMMMMMMMMMMMMMMMMhK.........',
      '....KhMMMMMMMMMMMMMMMMMMMMMK........',
      '....KhMMKKKKKKKKKKKKKKKKMMMK........',
      '....KhMMKKKKKKKKKKKKKKKKMMMK........',
      '....KhMMKKAAAAKKKKAAAAKKMMMK........',
      '....KhMMKKAAAAKKKKAAAAKKMMMK........',
      '....KhMMKKAAAAKKKKAAAAKKMMMK........',
      '....KhMMKKAAAAKKKKAAAAKKMMMK........',
      '....KhMMKKKKKKKKKKKKKKKKMMMK........',
      '....KhMMKKKKKKKKKKKKKKKKMMMK........',
      '....KmmmMMMMMMMMMMMMMMMMmmmK........',
      '.....KmmMMMMMMMMMMMMMMMMmmK.........',
      '......KmKKKKMMMMMMMMKKKKmK..........',
      '......KAKKKKMMMMMMMMKKKKAK..........',
      '.....KAAAAKKMMmmmmMMKKAAAAK.........',
      '...KKhAAAAKKMMmmmmMMKKAAAAhKK.......',
      '...KhMMMMMKKMMmmmmMMKKMMMMMhK.......',
      '..KhMMMMMMKKMMmmmmMMKKMMMMMMMK......',
      '..KmmmmmmmKKMMMMMMMMKKmmmmmmmK......',
      '..KmmmmmmmKKMMMMMMMMKKmmmmmmmK......',
      '..KKmmmmmmKKMMMMMMMMKKKKKKmmKK......',
      '...KKKKKKKKKMMMMMMMMKKKKKKKKK.......',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '........KhMMMMMMMMMMMMMMMMMK........',
      '........KmmmMMMMMMMMMMmmMMMK........',
      '........KmmmMMMMMMMMMMmmMMMK........',
      '........KhMMMMMMMMMMMMMMmmmK........',
      '........KhMMMMMMMMMMMMMMKKK.........',
      '........KhMMMMMMmmMMMMMK............',
      '........KhMMMMMKKKMMMMMK............',
      '........KhMMMMMK..KhMMMMK...........',
      '........KhMMMMMK..KhMMMMhK..........',
      '........KmmmmmmK..KmmmmmmK..........',
      '.......KKmmmmmmK..KmmmmmmKK.........',
      '......KKKKmmmmKK..KKmmmmKKKK........',
      '......KKKKKKKKK....KKKKKKKKK........'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '....................................',
      '....................................',
      '.......KKKKKKKKKKKKKKKKKK...........',
      '.....KKhhhhhhhhhhhhhhhhhhKK.........',
      '.....KhMMMMMMMMMMMMMMMMMMhK.........',
      '....KhMMMMMMMMMMMMMMMMMMMMMK........',
      '....KhMMKKKKKKKKKKKKKKKKMMMK........',
      '....KhMMKKKKKKKKKKKKKKKKMMMK........',
      '....KhMMKKAAAAKKKKAAAAKKMMMK........',
      '....KhMMKKAAAAKKKKAAAAKKMMMK........',
      '....KhMMKKAAAAKKKKAAAAKKMMMK........',
      '....KhMMKKAAAAKKKKAAAAKKMMMK........',
      '....KhMMKKKKKKKKKKKKKKKKMMMK........',
      '....KhMMKKKKKKKKKKKKKKKKMMMK........',
      '....KmmmMMMMMMMMMMMMMMMMmmmK........',
      '.....KmmMMMMMMMMMMMMMMMMmmK.........',
      '......KmKKKKMMMMMMMMKKKKmK..........',
      '......KAKKKKMMMMMMMMKKKKAK..........',
      '.....KAAAAKKMMmmmmMMKKAAAAK.........',
      '...KKhAAAAKKMMmmmmMMKKAAAAhKK.......',
      '...KhMMMMMKKMMmmmmMMKKMMMMMhK.......',
      '..KhMMMMMMKKMMmmmmMMKKMMMMMMMK......',
      '..KmmmmmmmKKMMMMMMMMKKmmmmmmmK......',
      '..KmmmmmmmKKMMMMMMMMKKmmmmmmmK......',
      '..KKmmmmmmKKMMMMMMMMKKKKKKmmKK......',
      '...KKKKKKKKKMMMMMMMMKKKKKKKKK.......',
      '.......KKMMMMMMMMMMMMMMMMMMKK.......',
      '........KhMMMMMMMMMMMMMMMMMK........',
      '........KmmmMMMMMMMMMMmmMMMK........',
      '........KmmmMMMMMMMMMMmmMMMK........',
      '........KhMMMMMMMMMMMMMMmmmK........',
      '........KhMMMMMMMMMMMMMMKKK.........',
      '........KhMMMMMMmmMMMMMK............',
      '........KhMMMMMKKKMMMMMK............',
      '........KhMMMMMK..KhMMMMK...........',
      '........KhMMMMMK..KhMMMMhK..........',
      '........KmmmmmmK..KmmmmmmK..........',
      '.......KKmmmmmmK..KmmmmmmKK.........',
      '......KKKKmmmmKK..KKmmmmKKKK........',
      '......KKKKKKKKK....KKKKKKKKK........'
    ], 48, 36)],
    2: [
    padHD([
      '....................................',
      '....................................',
      '.............KKKKKKKKKK.............',
      '...........KKhhhhhhhhhhKK...........',
      '.........KKhhAAAAAAAAAAhhKK.........',
      '.......KKhhAAAAAAAAAAAAAAhhKK.......',
      '.......KhAAAaaaaaaaaaaaaAAAhK.......',
      '.....KKAAAAAaaaaaaaaaaaaAAAAAKK.....',
      '.....KhAaaaaMMMMMMMMMMMMaaaaAhK.....',
      '...KKAAAaaaaMMMMMMMMMMMMaaaaAAAKK...',
      '...KhAaaMMMMWWWWWWWWMMMMMMMMaaAhK...',
      '..KhAAaaMMMMWWWWWWWWMMMMMMMMaaAAAK..',
      '..KhAAaaMMWWWWAAAAWWWWMMMMMMaaAAAK..',
      '.KhAAAaaMMWWWWAAAAWWWWMMMMMMaaAAAAK.',
      'KhAAaaMMMMWWAAAAAAAAWWMMMMMMMMaaAAhK',
      'KhAAaaMMMMWWAAAAAAAAWWMMMMMMMMaaAAAK',
      'KhAAaaMMMMWWAAAAAAAAWWMMMMMMMMaaAAAK',
      'KhAAaaMMMMWWAAAAAAAAWWMMMMMMMMaaAAAK',
      'KhAAaaMMMMWWWWAAAAWWWWMMMMMMMMaaAAAK',
      'KhAAaaMMMMWWWWAAAAWWWWMMMMMMMMaaAAaK',
      '.KhAAAaaMMMMWWWWWWWWMMMMMMMMaaAAAAK.',
      '..KhAAaaMMMMWWWWWWWWMMMMMMMMaaAAAK..',
      '..KhAAaaaaMMMMMMMMMMMMMMMMaaaaAAAK..',
      '...KhAaaaaMMMMMMMMMMMMMMMMaaaaAaK...',
      '...KKAAAaaaaaaaaaaaaaaaaaaaaAAAKK...',
      '.....KhAaaaaaaaaaaaaaaaaaaaaAaK.....',
      '.....KKAAAAAaaaaaaaaaaaaAAAAAKK.....',
      '.......KhAAAaaaaaaaaaaaaAAAaK.......',
      '.......KKaaAAAAAAAAAAAAAAaaKK.......',
      '.........KKaaAAAAAAAAAAaaKK.........',
      '...........KKaaaaaaaaaaKK...........',
      '.............KKKKKKKKKK.............'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '.............KKKKKKKKKK.............',
      '...........KKhhhhhhhhhhKK...........',
      '.........KKhhAAAAAAAAAAhhKK.........',
      '.......KKhhAAAAAAAAAAAAAAhhKK.......',
      '.......KhAAAaaaaaaaaaaaaAAAhK.......',
      '.....KKAAAAAaaaaaaaaaaaaAAAAAKK.....',
      '.....KhAaaaaMMMMMMMMMMMMaaaaAhK.....',
      '...KKAAAaaaaMMMMMMMMMMMMaaaaAAAKK...',
      '...KhAaaMMMMMMWWWWWWWWMMMMMMaaAhK...',
      '..KhAAaaMMMMMMWWWWWWWWMMMMMMaaAAAK..',
      '..KhAAaaMMMMWWWWAAAAWWWWMMMMaaAAAK..',
      '.KhAAAaaMMMMWWWWAAAAWWWWMMMMaaAAAAK.',
      'KhAAaaMMMMMMWWAAAAAAAAWWMMMMMMaaAAhK',
      'KhAAaaMMMMMMWWAAAAAAAAWWMMMMMMaaAAAK',
      'KhAAaaMMMMMMWWAAAAAAAAWWMMMMMMaaAAAK',
      'KhAAaaMMMMMMWWAAAAAAAAWWMMMMMMaaAAAK',
      'KhAAaaMMMMMMWWWWAAAAWWWWMMMMMMaaAAAK',
      'KhAAaaMMMMMMWWWWAAAAWWWWMMMMMMaaAAaK',
      '.KhAAAaaMMMMMMWWWWWWWWMMMMMMaaAAAAK.',
      '..KhAAaaMMMMMMWWWWWWWWMMMMMMaaAAAK..',
      '..KhAAaaaaMMMMMMMMMMMMMMMMaaaaAAAK..',
      '...KhAaaaaMMMMMMMMMMMMMMMMaaaaAaK...',
      '...KKAAAaaaaaaaaaaaaaaaaaaaaAAAKK...',
      '.....KhAaaaaaaaaaaaaaaaaaaaaAaK.....',
      '.....KKAAAAAaaaaaaaaaaaaAAAAAKK.....',
      '.......KhAAAaaaaaaaaaaaaAAAaK.......',
      '.......KKaaAAAAAAAAAAAAAAaaKK.......',
      '.........KKaaAAAAAAAAAAaaKK.........',
      '...........KKaaaaaaaaaaKK...........',
      '.............KKKKKKKKKK.............'
    ], 48, 36)],
    3: [
    padHD([
      '....................................',
      '....................................',
      '.....KK......................KK.....',
      '....KKAKK..................KKAKK....',
      '....KAAAK..................KAAAK....',
      '.....KAAAKK..............KKAAAK.....',
      '......KAAAK..............KAAAK......',
      '......KAAAAKK..........KKAAAAK......',
      '.....KKKKKKKKKKKKKKKKKKKKKKKKKK.....',
      '...KKhMMKKMMMhhhhhhhhhhMMMKKMMhKK...',
      '...KhMMMMMMMMMMMMMMMMMMMMMMMMMMhK...',
      '..KhMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK..',
      '..KhMMKKKKKKKKKKKKKKKKKKKKKKKKMMMK..',
      '..KhMMKKKKKKKKKKKKKKKKKKKKKKKKMMMK..',
      '..KhMMKKAAAAKKAAAAKKAAAAKKAAKKMMMK..',
      '..KhMMKKAAAAKKAAAAKKAAAAKKAAKKMMMK..',
      '..KhMMKKKKKKKKKKKKKKKKKKKKKKKKMMMK..',
      '..KhMMKKKKKKKKKKKKKKKKKKKKKKKKMMMK..',
      '..KhMMKKAAKKAAAAKKAAAAKKAAAAKKMMMK..',
      '..KhMMKKAAKKAAAAKKAAAAKKAAAAKKMMMK..',
      '..KhMMKKKKKKKKKKKKKKKKKKKKKKKKMMMK..',
      '..KhMMKKKKKKKKKKKKKKKKKKKKKKKKMMMK..',
      '..KmmmMMMMMMMMMMMMMMMMMMMMMMMMmmmK..',
      '...KmmMMMMMMMMMMMMMMMMMMMMMMMMmmK...',
      '...KKmMMKKMMMmmmmmmmmmmMMMKKMMmKK...',
      '.....KKKKKKKKKKKKKKKKKKKKKKKKKK.....',
      '......KAAAAKK..........KKAAAAK......',
      '......KAAAK..............KAAAK......',
      '.....KAAAKK..............KKAAAK.....',
      '....KAAAK..................KAAAK....',
      '....KKAKK..................KKAKK....',
      '.....KK......................KK.....'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '....KKK......................KKK....',
      '....KKKKK..................KKKKK....',
      '......KAAKKK............KKKAAK......',
      '......KAAAKK............KKAAAK......',
      '.....KAAAK................KAAAK.....',
      '....KAAAAK................KAAAAK....',
      '....KKKKKKKKKKKKKKKKKKKKKKKKKKKK....',
      '...KhMKKMMhhhhhhhhhhhhhhhhMMKKMMK...',
      '...KhMMMMMMMMMMMMMMMMMMMMMMMMMMMK...',
      '..KhMMMMMMMMMMMMMMMMMMMMMMMMMMMMMK..',
      '..KhMMKKKKKKKKKKKKKKKKKKKKKKKKMMMK..',
      '..KhMMKKKKKKKKKKKKKKKKKKKKKKKKMMMK..',
      '..KhMMKKAAKKAAAAKKAAAAKKAAAAKKMMMK..',
      '..KhMMKKAAKKAAAAKKAAAAKKAAAAKKMMMK..',
      '..KhMMKKKKKKKKKKKKKKKKKKKKKKKKMMMK..',
      '..KhMMKKKKKKKKKKKKKKKKKKKKKKKKMMMK..',
      '..KhMMKKAAAAKKAAAAKKAAKKAAAAKKMMMK..',
      '..KhMMKKAAAAKKAAAAKKAAKKAAAAKKMMMK..',
      '..KhMMKKKKKKKKKKKKKKKKKKKKKKKKMMMK..',
      '..KhMMKKKKKKKKKKKKKKKKKKKKKKKKMMMK..',
      '..KmmmMMMMMMMMMMMMMMMMMMMMMMMMmmmK..',
      '...KmmMMMMMMMMMMMMMMMMMMMMMMMMmmK...',
      '...KmmKKMMmmmmmmmmmmmmmmmmMMKKmmK...',
      '....KKKKKKKKKKKKKKKKKKKKKKKKKKKK....',
      '....KAAAAK................KAAAAK....',
      '.....KAAAK................KAAAK.....',
      '......KAAAKK............KKAAAK......',
      '......KAAKKK............KKKAAK......',
      '....KKKKK..................KKKKK....',
      '....KKK......................KKK....'
    ], 48, 36)],
    4: [
    padHD([
      '....................................',
      '....................................',
      '...........KKKKKKKKKKKK.............',
      '.........KKhhhhhhhhhhhhKK...........',
      '.......KKhhMMMMMMMMMMMMhhKK.........',
      '.....KKhhMMMMMMMMMMMMMMMMhhKK.......',
      '.....KhMMMMMMMMMMMMMMMMMMMMhK.......',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '...KhMMMRRRRKKMMMMMMKKRRRRMMMhK.....',
      '..KhMMMMRRRRKKMMMMMMKKRRRRMMMMMK....',
      '..KhMMMMRRRRKKMMMMMMKKRRRRMMMMMK....',
      '..KhMMMMRRRRKKMMMMMMKKRRRRMMMMMK....',
      '..KhMMMMMMMMMMMMMMMMMMMMMMMMMMmK....',
      '...KhMMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '....KhMMMMMMKKKKKKKKKKMMMMMMMK......',
      '....KhMMMMMMKKKKKKKKKKMMMMMMMK......',
      '...KhMMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '.KKAMMMMMMMMMMMMMMMMMMMMMMMMMMAKK...',
      'KAAAAAKKMMMMMMMMMMMMMMMMMMKKAAAAAK..',
      'KAAAAAKKMMMMMMMMMMMMMMMMMMKKAAAAAK..',
      '.KKAAMMMMMMMmmMMMMMMmmMMMMMMAAAKK...',
      '...KKMMMMMMmKKmMMMMmKKmMMMMMMKK.....',
      '...KKMMMMMMK..KhMMMK..KhMMMMMKK.....',
      '....KhMMMmK....KhMK....KhMMMMK......',
      '....KhMMMKK.....KhK....KKMMMMK......',
      '.....KhMK.......KK.......KhMK.......',
      '.....KhmK....KKKAK..KK...KhmK.......',
      '......KK....KAKKAK..KK....KK........',
      '............KK..KK..AA..............',
      '............KK..KK..AA..............',
      '........AA..........KK..............',
      '........AA..........KK..............'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '...........KKKKKKKKKKKK.............',
      '.........KKhhhhhhhhhhhhKK...........',
      '.......KKhhMMMMMMMMMMMMhhKK.........',
      '.....KKhhMMMMMMMMMMMMMMMMhhKK.......',
      '.....KhMMMMMMMMMMMMMMMMMMMMhK.......',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '...KhMMMRRRRKKMMMMMMKKRRRRMMMhK.....',
      '..KhMMMMRRRRKKMMMMMMKKRRRRMMMMMK....',
      '..KhMMMMRRRRKKMMMMMMKKRRRRMMMMMK....',
      '..KhMMMMRRRRKKMMMMMMKKRRRRMMMMMK....',
      '..KhMMMMMMMMMMMMMMMMMMMMMMMMMMmK....',
      '...KhMMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '....KhMMMMMMKKKKKKKKKKMMMMMMMK......',
      '....KhMMMMMMKKKKKKKKKKMMMMMMMK......',
      '...KhMMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '.KKAMMMMMMMMMMMMMMMMMMMMMMMMMMAKK...',
      'KAAAAAKKMMMMMMMMMMMMMMMMMMKKAAAAAK..',
      'KAAAAAKKMMMMMMMMMMMMMMMMMMKKAAAAAK..',
      '.KKAAMMMMMmmMMMMMMMMMmmMMMMMAAAKK...',
      '...KKMMMMmKKmMMMMMMmmKKmmMMMMKK.....',
      '...KKMMMmK..KhMMMMMKK..KKMMMMKK.....',
      '....KhMmK....KhMMmK......KhMK.......',
      '....KKmK......KhmKK......KhmK.......',
      '.....KK........KK.........KK........',
      '........KK..KK......KKAA............',
      '........KK..KK......KKAA............',
      '......KKK.......KK........KK........',
      '......KK........KK........KK........',
      '............KK........AA............',
      '............KK........AA............'
    ], 48, 36)],
    5: [
    padHD([
      '....................................',
      '....................................',
      '..KKKK...........KK...........KKKK..',
      '..KKKK.........KKAKK..........KKKK..',
      '....KKKK.......KAAAK........KKKK....',
      '....KKKK......KAAAAK........KKKK....',
      '......KKKK....KAAAAK......KKKK......',
      '......KKKKK..KKAAAAKK....KKKKK......',
      '........KKKKKKKKKKKKKKKKKKKKK.......',
      '........KKMhhMMMKKMMMhhhKKKK........',
      '.......KKMMMMMMMMMMMMMMMKKKK........',
      '.....KKhMMMMMMMMMMMMMMMMKKMMK.......',
      '.....KhMMMMMMMMMMMMMMMMMMMMMK.......',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '...KhMMMKKAAAAKKMMKKAAAAKKMMMhK.....',
      '..KhMMMMKKAAAAKKMMKKAAAAKKMMMMMK....',
      '..KhMMMMKKAAAAKKMMKKAAAAKKMMMMMK....',
      '..KhMMMMKKAAAAKKMMKKAAAAKKMMMMK.....',
      '..KhMMMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '...KhMMMMMMMMMMMMMMMMMMMMMMMMK......',
      '...KKmmmMMMMKKKKKKKKKKMMMMmmmK......',
      '.....KmmMMMMKKKKKKKKKKMMMMmmK.......',
      '......KmMmmMMMMMMMMMMMMmmMmK........',
      '......KKKKKmMMMMMMMMMMmKKKKK........',
      '....KKKKK..KhMMMMMMMMMK..KKKKK......',
      '....KKKK....KhMMMMMMMK....KKKK......',
      '..KKKK......KKMmmmmMKK......KKKK....',
      '..KKKK.....KKKKKKKKKKKK.....KKKK....',
      'KKKK......KKKKK....KKKKK......KKKK..',
      'KKKK......KKKK......KKKK......KKKK..',
      'KK........KK..........KK........KK..',
      'KK........KK..........KK........KK..'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '..KKKK...........KK...........KKKK..',
      '..KKKK.........KKAKK..........KKKK..',
      '....KKKK.......KAAAK........KKKK....',
      '....KKKK......KAAAAK........KKKK....',
      '......KKKK....KAAAAK......KKKK......',
      '......KKKKK..KKAAAAKK....KKKKK......',
      '........KKKKKKKKKKKKKKKKKKKKK.......',
      '........KKMhhMMMKKMMMhhhKKKK........',
      '.......KKMMMMMMMMMMMMMMMKKKK........',
      '.....KKhMMMMMMMMMMMMMMMMKKMMK.......',
      '.....KhMMMMMMMMMMMMMMMMMMMMMK.......',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '...KhMMMKKAAAAKKMMKKAAAAKKMMMhK.....',
      '..KhMMMMKKAAAAKKMMKKAAAAKKMMMMMK....',
      '..KhMMMMKKAAAAKKMMKKAAAAKKMMMMMK....',
      '..KhMMMMKKAAAAKKMMKKAAAAKKMMMMK.....',
      '..KhMMMMMMMMMMMMMMMMMMMMMMMMMMK.....',
      '...KhMMMMMMMMMMMMMMMMMMMMMMMMK......',
      '...KKmmmMMMMKKKKKKKKKKMMMMmmmK......',
      '.....KmmMMMMKKKKKKKKKKMMMMmmK.......',
      '.....KmmMMmmMMMMMMMMMMmmMMmmK.......',
      '......KKKKKKMMMMMMMMMMKKKKKK........',
      '......KKKK..KhMMMMMMMK..KKKK........',
      '.....KKKKK..KhMMMMMMMK..KKKKK.......',
      '....KKKK....KKMmmmmMKK....KKKK......',
      '....KKKK...KKKKKKKKKKKK...KKKK......',
      '..KKKK....KKKKK....KKKKK....KKKK....',
      '..KKKK....KKKK......KKKK....KKKK....',
      '..KK......KK..........KK......KK....',
      '..KK......KK..........KK......KK....'
    ], 48, 36)],
    6: [
    padHD([
      '................KKKKKK..............',
      '................KhhhhK..............',
      '................KhAAAK..............',
      '...............KKAAAAKK.............',
      '.........KKKKKKKKKKKKKKKKKK.........',
      '.......KKMMMMMMMMMKKMMMMMMMKK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMMMKK...',
      '...KMMMMKKKKKKKKKKKKKKKKKKKKMMMMK...',
      '..KMMMMMKKKKKKKKKKKKKKKKKKKKMMMMMK..',
      '..KMMMKKAAAAAAAAAAAAAAAAAAAAKKMMMK..',
      '..KMMMKKAAAAAAAAAAAAAAAAAAAAKKMMMK..',
      '..KMMMKKAAWWAAAAAAAAAAWWAAAAKKMMMK..',
      '..KMMMKKAAWWAAAAAAAAAAWWAAAAKKMMMK..',
      '..KMMMKKAAAAAAAAAAAAAAAAAAAAKKMMMK..',
      '..KMMMKKAAAAAAAAAAAAAAAAAAAAKKMMMK..',
      '..KMMMKKAAAAKKAAAAAAKKAAAAAAKKMMMK..',
      '..KMMMKKAAAAKKAAAAAAKKAAAAAAKKMMMK..',
      '..KMMMKKAAAAAAAAAAAAAAAAAAAAKKMMMK..',
      '..KMMMKKAAAAAAAAAAAAAAAAAAAAKKMMMK..',
      '..KMMMMMKKKKKKKKKKKKKKKKKKKKMMMMMK..',
      '...KMMMMKKKKKKKKKKKKKKKKKKKKMMMMK...',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMMMKK...',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.......KKMMMKKMMMMMMMMKKMMMKK.......',
      '.........KKKKKKKKKKKKKKKKKK.........',
      '.........KKMMMMKK..KKMMMMKK.........',
      '..........KMMMMK....KMMMMK..........',
      '..........KMMMMK....KMMMMK..........',
      '..........KMMMMK....KMMMMK..........',
      '..........KmmmmK....KmmmmK..........',
      '.........KKmmmmK....KmmmmKK.........',
      '........KKKKmmKK....KKmmKKKK........',
      '........KKKKKKK......KKKKKKK........'
    ], 48, 36),
padHD([
      '................KKKKKK..............',
      '................KhhhhK..............',
      '................KhAAAK..............',
      '...............KKAAAAKK.............',
      '.........KKKKKKKKKKKKKKKKKK.........',
      '.......KKMMMMMMMMMKKMMMMMMMKK.......',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMMMKK...',
      '...KMMMMKKKKKKKKKKKKKKKKKKKKMMMMK...',
      '..KMMMMMKKKKKKKKKKKKKKKKKKKKMMMMMK..',
      '..KMMMKKAAAAAAAAAAAAAAAAAAAAKKMMMK..',
      '..KMMMKKAAAAAAAAAAAAAAAAAAAAKKMMMK..',
      '..KMMMKKAAAAWWAAAAAAAAAAWWAAKKMMMK..',
      '..KMMMKKAAAAWWAAAAAAAAAAWWAAKKMMMK..',
      '..KMMMKKAAAAAAAAAAAAAAAAAAAAKKMMMK..',
      '..KMMMKKAAAAAAAAAAAAAAAAAAAAKKMMMK..',
      '..KMMMKKAAAAAAKKAAAAAAKKAAAAKKMMMK..',
      '..KMMMKKAAAAAAKKAAAAAAKKAAAAKKMMMK..',
      '..KMMMKKAAAAAAAAAAAAAAAAAAAAKKMMMK..',
      '..KMMMKKAAAAAAAAAAAAAAAAAAAAKKMMMK..',
      '..KMMMMMKKKKKKKKKKKKKKKKKKKKMMMMMK..',
      '...KMMMMKKKKKKKKKKKKKKKKKKKKMMMMK...',
      '...KKMMMMMMMMMMMMMMMMMMMMMMMMMMKK...',
      '.....KKMMMMMMMMMMMMMMMMMMMMMMKK.....',
      '.......KKMMMKKMMMMMMMMKKMMMKK.......',
      '.........KKKKKKKKKKKKKKKKKK.........',
      '.........KKMMMMKK..KKMMMMKK.........',
      '..........KMMMMK....KMMMMK..........',
      '..........KMMMMK....KMMMMK..........',
      '..........KMMMMK....KMMMMK..........',
      '..........KmmmmK....KmmmmK..........',
      '.........KKmmmmK....KmmmmKK.........',
      '........KKKKmmKK....KKmmKKKK........',
      '........KKKKKKK......KKKKKKK........'
    ], 48, 36)],
    7: [
    padHD([
      '....................................',
      '....................................',
      '.........KKKKKKKKKKKKKKKKKK.........',
      '.......KKhhhhhhhhhhhhhhhhhhKK.......',
      '.....KKhhMMMMMMMMMMMMMMMMMMhhKK.....',
      '...KKhhMMMMMMMMMMMMMMMMMMMMMMhhKK...',
      '...KhMMMMMKKKKKKKKKKKKKKKKMMMMMhK...',
      '..KhMMMMMMKKKKKKKKKKKKKKKKMMMMMMMK..',
      '..KhMMKKKKAAAAAAAAAAAAAAAAKKKKMMMK..',
      '.KhMMMKKKKAAAAAAAAAAAAAAAAKKKKMMMMK.',
      'KhMMKKAAAAaaaaaaaaaaaaaaaaAAAAKKMMhK',
      'KhMMKKAAAAaaaaaaaaaaaaaaaaAAAAKKMMMK',
      'KhMMKKAAaaWWWWWWWWWWWWWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWWWWWWWWWWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWRRRRRRRRWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWRRRRRRRRWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWRRRRRRRRRRRRWWaaAAKKMMMK',
      'KhMMKKAAaaWWRRRRRRRRRRRRWWaaAAKKMMMK',
      'KhMMKKAAaaWWRRRRKKKKRRRRWWaaAAKKMMMK',
      'KhMMKKAAaaWWRRRRKKKKRRRRWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWRRRRRRRRWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWRRRRRRRRWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWWWWWWWWWWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWWWWWWWWWWWWWaaAAKKMMmK',
      '.KhMMMKKAAAAaaaaaaaaaaaaAAAAKKMMMMK.',
      '..KhMMKKAAAAaaaaaaaaaaaaAAAAKKMMMK..',
      '..KhMMKKKKAAAAAAAAAAAAAAAAKKKKMMMK..',
      '..KhMMKKKKAAAAAAAAAAAAAAAAKKKKMMMK..',
      '..KhMMMMMMKKKKKKKKKKKKKKKKMMMMMMMK..',
      '...KhMMMMMKKKKKKKKKKKKKKKKMMMMMmK...',
      '...KKmmMMMMMMMMMMMMMMMMMMMMMMmmKK...',
      '.....KKmmMMMMMMMMMMMMMMMMMMmmKK.....',
      '.......KKmmmmmmmmmmmmmmmmmmKK.......',
      '.........KKKKKKKKKKKKKKKKKK.........'
    ], 48, 36),
padHD([
      '....................................',
      '....................................',
      '.........KKKKKKKKKKKKKKKKKK.........',
      '.......KKhhhhhhhhhhhhhhhhhhKK.......',
      '.....KKhhMMMMMMMMMMMMMMMMMMhhKK.....',
      '...KKhhMMMMMMMMMMMMMMMMMMMMMMhhKK...',
      '...KhMMMMMKKKKKKKKKKKKKKKKMMMMMhK...',
      '..KhMMMMMMKKKKKKKKKKKKKKKKMMMMMMMK..',
      '..KhMMKKKKAAAAAAAAAAAAAAAAKKKKMMMK..',
      '.KhMMMKKKKAAAAAAAAAAAAAAAAKKKKMMMMK.',
      'KhMMKKAAAAaaaaaaaaaaaaaaaaAAAAKKMMhK',
      'KhMMKKAAAAaaaaaaaaaaaaaaaaAAAAKKMMMK',
      'KhMMKKAAaaWWWWWWWWWWWWWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWWWWWWWWWWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWWWWWWWWWWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWWWWWWWWWWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWRRRRRRRRWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWRRRRRRRRWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWRRRRKKKKRRRRWWaaAAKKMMMK',
      'KhMMKKAAaaWWRRRRKKKKRRRRWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWRRRRRRRRWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWRRRRRRRRWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWWWWWWWWWWWWWaaAAKKMMMK',
      'KhMMKKAAaaWWWWWWWWWWWWWWWWaaAAKKMMmK',
      '.KhMMMKKAAAAaaaaaaaaaaaaAAAAKKMMMMK.',
      '..KhMMKKAAAAaaaaaaaaaaaaAAAAKKMMMK..',
      '..KhMMKKKKAAAAAAAAAAAAAAAAKKKKMMMK..',
      '..KhMMKKKKAAAAAAAAAAAAAAAAKKKKMMMK..',
      '..KhMMMMMMKKKKKKKKKKKKKKKKMMMMMMMK..',
      '...KhMMMMMKKKKKKKKKKKKKKKKMMMMMmK...',
      '...KKmmMMMMMMMMMMMMMMMMMMMMMMmmKK...',
      '.....KKmmMMMMMMMMMMMMMMMMMMmmKK.....',
      '.......KKmmmmmmmmmmmmmmmmmmKK.......',
      '.........KKKKKKKKKKKKKKKKKK.........'
    ], 48, 36)]
  };

  const WORLD9 = {
    id: 9,
    theme: 'NULL_BYTE',
    arena: { h: 200, groundPad: 14, heroX: 0.12, bossX: 0.58 },
    hero: {
      cols: 20, rows: 29, legacyRows: 24,      // legacyRows = kotva pro drawHeroOn
      scale: 5, pal: PAL_HERO, skins: HERO_SKINS,
      grids: { idle: [IDLE0, IDLE1], windup: WINDUP, slash: SLASH, cast: CAST, shoot: SHOOT, hit: HIT },
      hd: { idle: [IDLE0_HD, IDLE1_HD], windup: WINDUP_HD, slash: SLASH_HD, cast: CAST_HD, shoot: SHOOT_HD, hit: HIT_HD }
    },
    ally: {
      scale: 4, dy: 34, pal: PAL_AND, grids: ANDROID, hd: ANDROID_HD,
      jet: { hot: '#19e6e6', cold: '#0e8a8a', at: [[4, 13], [9, 13]] }
    },
    bosses: { scale: 5, pals: BOSS_PALS, common: COMMON, grids: BOSS, hd: BOSS_HD },
    areas: AREAS,
    backdrop: backdrop
  };

  window.RPGSpriteWorld9 = WORLD9;                          // pro testy a kontaktní list
  if (window.RPGSpriteCore) window.RPGSprites9 = window.RPGSpriteCore.create(WORLD9);
})();
