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

  /* ── bossové: každá z 21 misí má vlastního, kresby jsou v `rpg-bossove-4.js` (musí se načíst dřív) ── */
  const COMMON = { K:'#0a0c12', W:'#e8ecf5', R:'#ff3355' };

  const BOSSOVE = window.RPGBossove ? window.RPGBossove.svet(4) : { grids: {}, hd: {}, pals: {} };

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
     papoušek má navíc světlý tón `h`. Pózy se odvozují z IDLE0_HD stejně jako z IDLE0 (×2):
     řádky 32–35 jsou shodné (nádech vypouští 34–35), rekvizita ve sloupcích 32–39 a předloktí v řádcích
     26–27, sloupcích 28–31. */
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
    /* 5, NE 7 — bossové mají 24 řádků, starý engine je kreslil měřítkem 5 (BSCALE = 7 byla mrtvá konstanta). NEOPRAVOVAT.
       Klíče kreseb jsou mise ('1-1' … '7-3'), ne oblasti. */
    bosses: { scale: 5, pals: BOSSOVE.pals, common: COMMON, grids: BOSSOVE.grids, hd: BOSSOVE.hd },
    areas: AREAS,
    backdrop: backdrop
  };

  window.RPGSpriteWorld4 = WORLD4;
  if (window.RPGSpriteCore) window.RPGSprites4 = window.RPGSpriteCore.create(WORLD4);
})();
