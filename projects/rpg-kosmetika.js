/* ═══════════════════════════════════════════════════════════════════════
   Pixelová kosmetika RPG (rámy avatara; později aury, jmenovky, mazlíčci)

   Proč: dosavadní „rám“ byl `drop-shadow` na avataru 54×72 px v profilu — téměř neviditelný,
   bez tvaru a bez pohybu (změřeno 29. 10. 2026, viz tests/KONTROLY.md). Tady je rám pixelová
   kresba s vlastním tvarem hran a rohů a se čtyřmi druhy pohybu: LED (běžící světýlka), lesk
   (pruh světla přes rám), jiskry a duha. Všechno se kreslí do plátna o logických rozměrech
   (avatar 18 × 24 + rám) a zvětšuje se celým číslem (`image-rendering: pixelated`).

   Jedno místo pro obojí: čistá funkce `renderFrame(id, W, H, step)` vrací RGBA buffer, takže ji
   používá plátno ve hře i test (otisky, kontrast, žádná magenta) bez prohlížeče.
   `step` je celé číslo (jeden krok = 80 ms); stejné `step` = stejné pixely (žádné Math.random).
   Pod `reduced-motion` se kreslí jen krok 0.
   ═══════════════════════════════════════════════════════════════════════ */
window.RPGKosmetika = (function () {
  'use strict';
  const VERSION = 1;
  const STEP_MS = 80;

  /* ── barvy ── */
  const _hexCache = {};
  function rgb(hex) {
    if (_hexCache[hex]) return _hexCache[hex];
    const h = hex.replace('#', '');
    return (_hexCache[hex] = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
  }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [f(0) * 255, f(8) * 255, f(4) * 255];
  }
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

  /* ═══ KATALOG RÁMŮ ═══════════════════════════════════════════════════
     b = tloušťka okraje (logické px), c = velikost rohové mřížky (≥ b),
     edge = vzor okraje (b řádků, opakuje se po obvodu), corner = c × c (levý horní roh,
     ostatní se zrcadlí), pal = znak → barva, fx = vrstvy pohybu.
     Světlo je vlevo nahoře: spodní a pravá hrana se ztmaví. */
  const FRAMES = {
    /* 40 kr — ocelová deska s nýty; po ní občas přejede lesk */
    'border-silver': {
      b: 4, c: 6, glow: ['#cfd8e8', 3, 6],
      pal: { r: '#171b23', d: '#f4f8ff', v: '#ffffff', c: '#c9d2e0', b: '#8e99ab', a: '#5a6577', s: '#2b323f' },
      edge: ['rrrrrrrr', 'vdddddcd', 'abbbbbbb', 'ssssssss'],
      corner: ['.rrrrr', 'rdddcb', 'rdvcbb', 'rdcbba', 'rcbbas', 'rbbass'],
      fx: [{ k: 'sweep', w: 3, speed: 0.7, gap: 26, color: '#ffffff', amount: 0.85 }]
    },
    /* 80 kr — modrý kyberový krystal; po obvodu běží světýlka */
    'border-cyan': {
      b: 5, c: 7, glow: ['#35c8ff', 4, 9],
      pal: { r: '#06142a', k: '#0d3a6e', m: '#1b79c9', c: '#3fd4ff', w: '#c8f6ff', s: '#0a2750', l: '#2a5fa8' },
      edge: ['rrrrrrrr', 'kmmkmmmk', 'mcwcmcwc', 'lmkmlmkm', 'ssssssss'],
      corner: ['.rrrrrr', 'rkmmmcw', 'rmcwwcc', 'rmwwcmk', 'rkcmkls', 'rcckssl', 'rwmlsll'],
      fx: [{ k: 'led', inset: 2, pitch: 4, speed: 0.9, tail: 9, on: '#ffffff', off: '#0f5fa8' },
           { k: 'sweep', w: 2, speed: 0.5, gap: 40, color: '#bfeeff', amount: 0.6 }]
    },
    /* 130 kr — zlatý ornament; lesk a jiskry */
    'border-gold': {
      b: 5, c: 7, glow: ['#ffd24a', 4, 10],
      pal: { r: '#3a2300', o: '#7a4b08', g: '#d99a1c', y: '#ffd24a', w: '#fff3b0', d: '#a8680f', e: '#e23b3b' },
      edge: ['rrrrrrrrrr', 'oyyywyyyyo', 'gyggdggdyg', 'oddgddgddo', 'rrrrrrrrrr'],
      corner: ['.rrrrrrr', 'roywyyyy', 'royggdgo', 'rwyrerdo', 'royeeedr', 'ryddrdor', 'rygdorrr'.slice(0, 7) + 'r'].map(s => s.slice(0, 7)),
      fx: [{ k: 'sweep', w: 3, speed: 0.8, gap: 22, color: '#ffffff', amount: 0.9 },
           { k: 'sparkle', n: 3, life: 8, color: '#ffffff', size: 1, seed: 11 }]
    },
    /* 220 kr — hologram: duhový přeliv, scanline, LED v barvách duhy */
    'border-holo': {
      b: 5, c: 7, glow: ['#9b6bff', 5, 12],
      pal: { r: '#0a0618', h: '*hue', k: '#1a1038', w: '#ffffff', s: '#140c2c' },
      edge: ['rrrrrrrr', 'hhhhhhhh', 'kwkhkkwk', 'hhhhhhhh', 'ssssssss'],
      corner: ['.rrrrrr', 'rhhhhhh', 'rhwwkhk', 'rhwhhhh', 'rhkhsss', 'rhhhsrr', 'rhhhsrr'],
      fx: [{ k: 'led', inset: 2, pitch: 3, speed: 1.2, tail: 7, on: '*hue', off: '#2a1c52' },
           { k: 'scan', gap: 4, amount: 0.22 },
           { k: 'glitch', every: 23, amount: 3 }]
    },
    /* 600 kr — květinový věnec: listy a růžové květy se vlní, padají okvětní lístky */
    'border-wreath': {
      b: 6, c: 8, glow: ['#ff9edb', 3, 8],
      pal: { r: '#0d2a14', g: '#2f9b45', l: '#58d06a', d: '#1c6a30', p: '#ff7ab8', q: '#ffc2e0', y: '#ffe36a', w: '#fff6fb' },
      edge: ['rrrrrrrrrrrr', 'rgldgdlgrrgg', 'dllgllgldlgl', 'lgdlppqllgdl', 'rdlgpyplgdlr', 'rrdgdqqdgdrr'],
      corner: ['.rrrrrrr', 'rgglllpq', 'rglpqpyp', 'rdlpywpq', 'rlgqpqll', 'rgdlllgd', 'rrdgdlgr', '.rrrrrrr'],
      fx: [{ k: 'sway', amp: 1.5, speed: 0.12 },
           { k: 'drift', n: 4, color: '#ffc2e0', color2: '#ff7ab8', seed: 5 }]
    },
    /* 800 kr — pirátské lano: kroucené, rohy s kotvou, lucerna mrká */
    'border-anchor': {
      b: 5, c: 8, glow: ['#ffb347', 3, 7],
      pal: { r: '#241606', t: '#d9b779', u: '#a77a3b', v: '#6e4a1c', n: '#1b4f86', m: '#3a8fe0', w: '#bfe4ff', y: '#ffb347', z: '#ff7a1a' },
      edge: ['rrrrrrrr', 'ttuuvvtt', 'tuuvvttu', 'uuvvttuu', 'rrrrrrrr'],
      corner: ['.rrrrrrr', 'rttuuvvt', 'rtnnnnuv', 'ruwmmnvt', 'rvmnnnrt', 'rvnnyzrr', 'rtuvyzr.', 'rrrrrr..'].map(s => s.slice(0, 8)),
      fx: [{ k: 'flicker', ch: 'yz', a: '#ffb347', b: '#ff5a10', every: 2 },
           { k: 'sweep', w: 2, speed: 0.4, gap: 34, color: '#8fd0ff', amount: 0.5 }]
    },
    /* 1 600 kr — dračí šupiny: zlato a zeleň, oči v rozích žhnou, vzlétají jiskry */
    'border-dragon': {
      b: 6, c: 8, glow: ['#3ddc84', 4, 11],
      pal: { r: '#06200f', g: '#14703c', l: '#46d67c', d: '#0a3d20', y: '#ffd24a', o: '#ff7a1a', e: '#ff3b2b', w: '#fff0a0' },
      edge: ['rrrrrrrr', 'gllggylg', 'llldllld', 'lggllggl', 'ldllldll', 'rrrrrrrr'],
      corner: ['.rrrrrrr', 'rgllgyll', 'rlldlldl', 'rylewwdl', 'rlddeoyl', 'rdlyooyg', 'rrdlgdgr', '..rrrrrr'],
      fx: [{ k: 'flicker', ch: 'eo', a: '#ff3b2b', b: '#ffb02b', every: 2 },
           { k: 'drift', n: 5, color: '#ffb02b', color2: '#ff5a10', seed: 9, up: 1 },
           { k: 'sweep', w: 3, speed: 0.6, gap: 30, color: '#fff0a0', amount: 0.7 }]
    },
    /* 1 600 kr (podzim) — dýňový rám: dýně a liány, svíčka v obličeji mrká */
    'border-dyne': {
      b: 6, c: 8, glow: ['#ff8c1a', 4, 10],
      pal: { r: '#2a1100', o: '#ff8c1a', u: '#d9630a', d: '#8a3304', g: '#3a8a2a', v: '#1f5a18', y: '#ffe36a' },
      edge: ['rrrrrrrr', 'rrrggrrr', 'roooooor', 'ooyooyoo', 'ouooouuo', 'oyuyuyuo'].slice(0, 5).concat(['rddddddr']),
      corner: ['.rrrrrrr', 'rouoddov', 'rodrrdog', 'ruoryyou', 'rdoryyrd', 'rouodddr', 'rvgvrrrr', '.rrrrr..'].map(s => s.slice(0, 8)),
      fx: [{ k: 'flicker', ch: 'y', a: '#ffe36a', b: '#ff9a1a', every: 2 },
           { k: 'led', inset: 3, pitch: 5, speed: 0.5, tail: 5, on: '#ffe36a', off: '#8a3a05' }]
    },
    /* 2 000 kr (únor) — srdce v řetězu; tep a vznášející se srdíčka */
    'border-srdce': {
      b: 5, c: 7, glow: ['#ff5c8a', 4, 12],
      pal: { r: '#3a0a1c', p: '#ff5c8a', q: '#ffb0c8', d: '#c2305f', w: '#ffe0ec', k: '#6e1432' },
      edge: ['rqqrqqrr', 'qpppppdr', 'rpppppdr', 'rrpppdrr', 'rrrpdrrr'],
      corner: ['.rrrrrr', 'rqqrqqr', 'qpwpppd', 'rpppppd', 'rrpppdr', 'rrrpdrr', 'rrrrrr.'],
      fx: [{ k: 'pulse', amp: 0.35, speed: 0.25 },
           { k: 'sweep', w: 2, speed: 0.6, gap: 30, color: '#ffe0ec', amount: 0.8 },
           { k: 'sparkle', n: 3, life: 8, color: '#ffe0ec', size: 1, seed: 17 },
           { k: 'drift', n: 4, color: '#ffb0c8', color2: '#ff5c8a', seed: 21, up: 1 }]
    },
    /* nekoupitelný — diamantová aura: fazety, duha, hodně jisker */
    'border-diamond': {
      b: 6, c: 8, glow: ['#bff3ff', 6, 14],
      pal: { r: '#0b2233', w: '#ffffff', c: '#bff3ff', b: '#6fc8ff', d: '#2f86c9', h: '*hue', k: '#14486e' },
      edge: ['rrrrrrrr', 'wcbcwcbc', 'cwbdbwbd', 'bdhkdbhk', 'dbkddbkd', 'rrrrrrrr'],
      corner: ['.rrrrrrr', 'rwwcbhdr', 'rwcbhdkr', 'rcbwwhdr', 'rbhwwcbr', 'rdkhbcdr', 'rrdrdbrr', '..rrrrrr'],
      fx: [{ k: 'sweep', w: 3, speed: 1.1, gap: 18, color: '#ffffff', amount: 1 },
           { k: 'sparkle', n: 6, life: 8, color: '#ffffff', size: 2, seed: 3 },
           { k: 'led', inset: 3, pitch: 3, speed: 1.4, tail: 8, on: '*hue', off: '#1c5a8a' }]
    }
  };

  /* ═══ ČISTÁ KRESBA ═══════════════════════════════════════════════════ */
  function ringIndex(W, H, inset) {                   // body obdélníku po směru hodin (levý horní → …)
    const pts = [], x0 = inset, y0 = inset, x1 = W - 1 - inset, y1 = H - 1 - inset;
    for (let x = x0; x <= x1; x++) pts.push([x, y0]);
    for (let y = y0 + 1; y <= y1; y++) pts.push([x1, y]);
    for (let x = x1 - 1; x >= x0; x--) pts.push([x, y1]);
    for (let y = y1 - 1; y > y0; y--) pts.push([x0, y]);
    return pts;
  }

  function renderFrame(id, W, H, step) {
    const def = FRAMES[id];
    const buf = new Uint8ClampedArray(W * H * 4);
    if (!def) return buf;
    step = step | 0;
    const b = def.b, c = def.c, P = def.edge[0].length, pal = def.pal;
    const fxs = def.fx || [];
    const sway = fxs.find(f => f.k === 'sway');
    const flick = fxs.filter(f => f.k === 'flicker');
    const swayShift = sway ? Math.round(Math.sin(step * sway.speed * 2 * Math.PI) * sway.amp) : 0;

    function put(x, y, col, a) {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      const o = (y * W + x) * 4;
      buf[o] = col[0]; buf[o + 1] = col[1]; buf[o + 2] = col[2]; buf[o + 3] = a == null ? 255 : a;
    }
    function charColor(ch, x, y) {
      let v = pal[ch];
      if (v == null) return null;
      for (const f of flick) if (f.ch.indexOf(ch) >= 0) return rgb(((step / (f.every || 2) | 0) % 2 === 0) ? f.a : f.b);
      if (v === '*hue') return hsl(x * 14 + y * 14 + step * 18, 90, 62);
      return rgb(v);
    }
    const isRing = (x, y) => x < b || y < b || x >= W - b || y >= H - b;

    /* 1) základ: okraj ze vzoru, rohy z mřížky */
    const ringPix = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const inL = x < c, inR = x >= W - c, inT = y < c, inB = y >= H - c;
      let ch = null, shade = 1;
      if ((inL || inR) && (inT || inB)) {
        const cx = inL ? x : W - 1 - x, cy = inT ? y : H - 1 - y;
        ch = def.corner[cy][cx];
        shade = (inB && inR) ? 0.74 : (inB || inR) ? 0.87 : 1;
      } else if (isRing(x, y)) {
        let row, col;
        if (y < b) { row = y; col = x - c; shade = 1; }
        else if (y >= H - b) { row = H - 1 - y; col = x - c; shade = 0.78; }
        else if (x < b) { row = x; col = y - c; shade = 1; }
        else { row = W - 1 - x; col = y - c; shade = 0.78; }
        const sh = (row === 0 || row === b - 1) ? 0 : swayShift;
        ch = def.edge[row][(((col + sh) % P) + P) % P];
      }
      if (ch == null || ch === '.') continue;
      const cc = charColor(ch, x, y);
      if (!cc) continue;
      put(x, y, cc.map(v => v * shade));
      ringPix.push([x, y]);
    }

    /* 2) pohyb */
    for (let fi = 0; fi < fxs.length; fi++) {
      const f = fxs[fi];
      if (f.k === 'sweep') {                                        // lesk: úhlopříčný pruh světla
        const period = W + H + f.gap, pos = (step * f.speed * 2) % period;
        for (const [x, y] of ringPix) {
          const d = Math.abs((x + y) - pos);
          if (d <= f.w) {
            const o = (y * W + x) * 4, t = (1 - d / (f.w + 0.5)) * f.amount, w = rgb(f.color);
            const m = mix([buf[o], buf[o + 1], buf[o + 2]], w, t);
            buf[o] = m[0]; buf[o + 1] = m[1]; buf[o + 2] = m[2];
          }
        }
      } else if (f.k === 'led') {                                    // běžící světýlka po obvodu
        const pts = ringIndex(W, H, f.inset), n = pts.length, head = Math.floor(step * f.speed) % n;
        for (let i = 0; i < n; i += f.pitch) {
          const dist = ((head - i) % n + n) % n, lit = dist < f.tail * f.pitch ? 1 - dist / (f.tail * f.pitch) : 0;
          const off = rgb(f.off), on = f.on === '*hue' ? hsl(i * 9 + step * 20, 95, 66) : rgb(f.on);
          const m = mix(off, on, lit);
          put(pts[i][0], pts[i][1], m);
        }
      } else if (f.k === 'sparkle') {                                // hvězdičky: kříž 3 / 5 px, jeden pixel střed
        for (let k = 0; k < f.n; k++) {
          const period = f.life * 2 + (k % 3) * 3, ph = (step + k * 5) % period, cyc = Math.floor((step + k * 5) / period);
          if (ph >= f.life) continue;
          const r = rng(f.seed * 131 + k * 17 + cyc * 7919), p = ringPix[Math.floor(r() * ringPix.length)];
          if (!p) continue;
          const inten = 1 - Math.abs(ph - f.life / 2) / (f.life / 2), col = rgb(f.color), a = Math.round(255 * Math.min(1, inten * 1.4));
          put(p[0], p[1], col, a);
          if (inten > 0.45) { const s = f.size; for (let q = 1; q <= s; q++) { put(p[0] + q, p[1], col, a); put(p[0] - q, p[1], col, a); put(p[0], p[1] + q, col, a); put(p[0], p[1] - q, col, a); } }
        }
      } else if (f.k === 'scan') {                                   // vodorovné scanline (hologram)
        for (const [x, y] of ringPix) if ((y + step) % f.gap === 0) {
          const o = (y * W + x) * 4, m = mix([buf[o], buf[o + 1], buf[o + 2]], [255, 255, 255], f.amount);
          buf[o] = m[0]; buf[o + 1] = m[1]; buf[o + 2] = m[2];
        }
      } else if (f.k === 'glitch') {                                 // krátké zacuknutí: posun jednoho řádku okraje
        if (step % f.every < 2) {
          const y = 1 + ((step / f.every | 0) * 7) % (H - 2), sh = (step % 2 ? 1 : -1) * f.amount;
          const row = []; for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; row.push([buf[o], buf[o + 1], buf[o + 2], buf[o + 3]]); }
          for (let x = 0; x < W; x++) { const s = row[((x - sh) % W + W) % W], o = (y * W + x) * 4; if (s[3]) { buf[o] = s[0]; buf[o + 1] = s[1]; buf[o + 2] = s[2]; buf[o + 3] = 255; } }
        }
      } else if (f.k === 'drift') {                                  // lístky / jiskry u vnitřního okraje
        for (let k = 0; k < f.n; k++) {
          const r = rng(f.seed * 97 + k * 31), side = r() < 0.5 ? b : W - b - 1, y0 = r() * H, vy = 0.35 + r() * 0.5, wob = 1 + r() * 2;
          let y = (y0 + step * vy * (f.up ? -1 : 1)) % H; if (y < 0) y += H;
          const x = Math.round(side + (side === b ? 1 : -1) * (1 + Math.sin(step * 0.3 + k) * wob));
          if (y > b && y < H - b) put(x, Math.round(y), rgb((k % 2) ? f.color : f.color2), 230);
        }
      }
    }
    return buf;
  }

  /* skutečné světlo za rámem: [barva, min, max px] podle kroku (tep) */
  function glowAt(id, step) {
    const def = FRAMES[id]; if (!def) return null;
    const g = def.glow || ['#ffffff', 2, 5], pulse = (def.fx || []).find(f => f.k === 'pulse');
    const t = 0.5 + 0.5 * Math.sin(step * (pulse ? pulse.speed : 0.16) * 2 * Math.PI);
    return { color: g[0], blur: g[1] + (g[2] - g[1]) * t };
  }

  /* ═══ POPISY PRO OBCHOD ═════════════════════════════════════════════ */
  const META = {
    'border-silver':  { tier: 'běžný',      motion: 'lesk přejíždí po oceli' },
    'border-cyan':    { tier: 'běžný',      motion: 'běžící světýlka a lesk' },
    'border-gold':    { tier: 'vzácný',     motion: 'zlatý lesk a jiskry' },
    'border-holo':    { tier: 'vzácný',     motion: 'duha, scanline a cuknutí' },
    'border-wreath':  { tier: 'epický',     motion: 'vlnění a padající okvětní lístky' },
    'border-anchor':  { tier: 'epický',     motion: 'mrkající lucerny a vlny' },
    'border-dragon':  { tier: 'legendární', motion: 'žhnoucí oči, jiskry a zlatý lesk' },
    'border-dyne':    { tier: 'sezónní',    motion: 'svíčka mrká, světýlka' },
    'border-srdce':   { tier: 'sezónní',    motion: 'tep srdce a vznášející se srdíčka' },
    'border-diamond': { tier: 'za úspěch',  motion: 'duhová světýlka, lesk a hodně jisker' }
  };
  /* Katalog obchodu (`rpg-wallet.js`) pojmenovává rámy jinak než tento modul: srdce je tam `border-srdce`,
     dýně `border-dyne` — stejně jako zde. Ostatní id sedí. Test `rpg-kosmetika` hlídá, že se oba seznamy kryjí. */

  /* ═══ PLÁTNO VE STRÁNCE ═══════════════════════════════════════════════ */
  const mounted = new Set();
  let timer = 0, t0 = 0;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const reduced = () => {
    try { return document.documentElement.classList.contains('reduced-motion') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  };
  /* Vnitřní okraj mezi rámem a hrdinou (logické px): hrdina je ořezaný na výřez avatara, takže bez něj dosedal hlavou i nohama přímo na rám. */
  const PAD = 2;
  const GLOW_U = 4;   // měřítko rámu (CSS px na logický px), pro které platí záře z katalogu FRAMES
  const has = id => !!(id && FRAMES[id]);
  function geom(id, aw, ah) { const b = has(id) ? FRAMES[id].b : 0; return { b, W: aw + 2 * b, H: ah + 2 * b }; }
  function place(m) {
    const g = geom(m.id, m.aw, m.ah);
    m.W = g.W; m.H = g.H;
    if (m.cv.width !== g.W) m.cv.width = g.W;
    if (m.cv.height !== g.H) m.cv.height = g.H;
    const st = m.cv.style;
    st.left = (-g.b * m.u) + 'px'; st.top = (-g.b * m.u) + 'px'; st.width = (g.W * m.u) + 'px'; st.height = (g.H * m.u) + 'px';
  }
  function paint(m, step) {
    place(m);
    const ctx = m.cv.getContext('2d');
    if (!has(m.id)) { ctx.clearRect(0, 0, m.cv.width, m.cv.height); m.cv.style.filter = ''; return; }
    const img = ctx.createImageData(m.W, m.H);
    img.data.set(renderFrame(m.id, m.W, m.H, step));
    ctx.putImageData(img, 0, 0);
    const g = glowAt(m.id, step);
    /* Záře z katalogu je v px pro rám v měřítku GLOW_U; menší rám (obchod 3×, hub 2×) ji dostane úměrně menší, jinak by u malého rámu
       zalévala hrdinu (okraj kolem postavy se řídí tímtéž měřítkem). */
    const k = Math.min(1, m.u / GLOW_U);
    m.cv.style.filter = 'drop-shadow(0 0 ' + (g.blur * k).toFixed(1) + 'px ' + g.color + ')';
  }
  function curStep() { return reduced() ? 0 : Math.floor((now() - t0) / STEP_MS); }
  /* Plátno mimo obrazovku se nekreslí: v obchodě je až 11 podií s rámy a ta pod okrajem okna nikdo nevidí (naměřeno při zpomalení CPU 4×: vytížení
     vlákna v obchodě her 37 % → viz tests/KONTROLY.md #172). Rezerva 60 px, aby se plátno stihlo vykreslit dřív, než se při rolování ukáže. */
  function naObrazovce(cv) {
    /* Prvek na SKRYTÉ obrazovce (`display:none`) má obdélník 0,0,0,0, takže níž vypadal jako viditelný v levém horním rohu a rámy z obchodu a profilu
       se překreslovaly i v boji (22. 12. 2026: 3.–8. ročník ≈ 5 ms každých 80 ms; na telefonu s 6× zpomalením 36–50 místo 60 snímků/s). */
    if (!cv.getClientRects().length) return false;
    const r = cv.getBoundingClientRect(), w = window.innerWidth || document.documentElement.clientWidth || 0, h = window.innerHeight || document.documentElement.clientHeight || 0;
    return r.bottom > -60 && r.top < h + 60 && r.right > -60 && r.left < w + 60;
  }
  function tick() {
    const step = curStep();
    mounted.forEach(m => { if (!m.cv.isConnected) { mounted.delete(m); return; } if (m.step !== step && naObrazovce(m.cv)) { m.step = step; paint(m, step); } });
    if (!mounted.size) { clearInterval(timer); timer = 0; }
  }
  function start() { if (!timer && !reduced()) { t0 = t0 || now(); timer = setInterval(tick, STEP_MS); } }

  /* Rám nad prvkem `host` (ten musí mít velikost avatara a position: relative). */
  function mountFrame(host, id, o) {
    o = o || {};
    const m = { cv: document.createElement('canvas'), id: id || null, u: o.u || 3, aw: o.aw || 18, ah: o.ah || 24, step: -1, W: 0, H: 0 };
    m.cv.className = 'kos-frame';
    m.cv.setAttribute('aria-hidden', 'true');
    m.cv.style.cssText = 'position:absolute;image-rendering:pixelated;pointer-events:none;z-index:2';
    host.appendChild(m.cv);
    mounted.add(m); paint(m, 0); start();
    return {
      set(next) { m.id = next || null; m.step = -1; paint(m, curStep()); start(); },
      resize(u, aw, ah) { if (m.u === u && m.aw === aw && m.ah === ah) return; m.u = u; m.aw = aw; m.ah = ah; m.step = -1; paint(m, curStep()); },
      get id() { return m.id; },
      destroy() { mounted.delete(m); m.cv.remove(); },
      canvas: m.cv
    };
  }

  /* Hrdina hráče na plátně aw×ah logických px (3× zvětšeno) — stejný výřez jako profilová karta ve hrách. */
  function drawHero(cv) {
    const ctx = cv.getContext && cv.getContext('2d');
    if (!ctx) return false;
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.imageSmoothingEnabled = false;
    for (let n = 3; n <= 9; n++) {
      const sp = window['RPGSprites' + n];
      if (sp && typeof sp.drawHeroOn === 'function') { try { sp.drawHeroOn(ctx, 0, 0, 3, 0, false); return true; } catch (e) { return false; } }
    }
    return false;
  }

  /* Profil / hub: rám na avataru. `el` je buď plátno avatara (obalí se), nebo hotový obal (`o.inside`). */
  function applyAvatar(el, id, o) {
    if (!el) return null;
    o = o || {};
    const u = o.u || 3;
    let host = el;
    if (!o.inside) {
      host = el.parentNode && el.parentNode.classList && el.parentNode.classList.contains('kos-av') ? el.parentNode : null;
      if (!host) {
        host = document.createElement('span'); host.className = 'kos-av';
        if (el.parentNode) el.parentNode.insertBefore(host, el);
        host.appendChild(el);
      }
      host.style.cssText = 'position:relative;display:inline-block;line-height:0;flex:none;margin:' + (6 * u) + 'px;padding:' + (o.flush ? 0 : PAD * u) + 'px';
    } else if (!host.style.position) host.style.position = 'relative';
    const pad = (o.inside || o.flush) ? 0 : PAD;
    const aw = o.aw || (o.inside ? 18 : Math.round((el.clientWidth || el.width || 54) / u)) + 2 * pad;
    const ah = o.ah || (o.inside ? 24 : Math.round((el.clientHeight || el.height || 72) / u)) + 2 * pad;
    if (host._kos) { host._kos.resize(u, aw, ah); host._kos.set(id); return host._kos; }
    host._kos = mountFrame(host, id, { u, aw, ah });
    return host._kos;
  }

  /* ═══ OBCHOD: živý náhled rámu na hrdinovi a „Vyzkoušet“ ═══════════════
     Náhledy (pruh nahoře i karty) jsou stejné podium jako profil — hrdina v celých čtvercích, okraj kolem něj, aura a rám — jen
     v měřítku 3× (na telefonu 2×: pruh je přilepený nahoře a na úzké obrazovce by zabral příliš). Dřív to byl výřez 18 × 24 čtverců
     s okrajem 2: hrdinovi chyběla hlava (horní 4 řádky) i hrot meče a rám mu dosedal na boty. Bez zdroje hrdiny (stránka bez sprite
     modulu) zůstává starý náhled bez podia. */
  let tryHandle = null, tryName = null, tryCv = null;
  function shopS() { return (window.innerWidth || 1024) < 600 ? 2 : 3; }
  /* starý náhled: 18 × 24 čtverců 3×, okraj PAD (jen bez zdroje hrdiny) */
  function legacyPreview(cv, id, marginCss) {
    cv.width = 54; cv.height = 72; cv.style.cssText = 'width:54px;height:72px;image-rendering:pixelated;display:block';
    const av = document.createElement('span'); av.className = 'kos-av'; av.style.cssText = 'position:relative;display:inline-block;line-height:0;margin:' + marginCss + ';padding:' + (PAD * 3) + 'px';
    av.appendChild(cv); drawHero(cv);
    return { av, handle: mountFrame(av, id, { u: 3, aw: 18 + 2 * PAD, ah: 24 + 2 * PAD }) };
  }
  function ensureStrip(grid) {
    let strip = document.getElementById('kos-try');
    if (strip && strip.parentNode !== grid.parentNode) { strip.remove(); strip = null; tryHandle = null; tryCv = null; }
    if (strip) return strip;
    strip = document.createElement('div');
    strip.id = 'kos-try'; strip.className = 'kos-try'; strip.hidden = true;
    const cv = document.createElement('canvas'); tryCv = cv;
    strip.appendChild(cv);
    const txt = document.createElement('div'); txt.className = 'kos-try-t';
    const t1 = document.createElement('b'); t1.id = 'kos-try-name'; const t2 = document.createElement('span'); t2.id = 'kos-try-hint';
    txt.append(t1, t2);
    const off = document.createElement('button'); off.type = 'button'; off.className = 'btn sm'; off.id = 'kos-try-off'; off.textContent = 'ZPĚT';
    off.addEventListener('click', () => tryOn(null));
    strip.append(txt, off);
    grid.parentNode.insertBefore(strip, grid);
    tryHandle = podium(cv, null, { S: shopS() });
    if (!tryHandle) {
      const lp = legacyPreview(cv, null, '18px'); tryCv = null;
      strip.insertBefore(lp.av, txt); tryHandle = lp.handle;
    }
    return strip;
  }
  function activeBorder() { try { return (window.RPGWallet && RPGWallet.activeId && RPGWallet.activeId('border')) || null; } catch (e) { return null; } }
  function itemName(id) { try { const it = RPGWallet.itemById(id); return it ? it.name : id; } catch (e) { return id; } }
  function tryOn(id) {
    tryName = id || null;
    const strip = document.getElementById('kos-try'); if (!strip || !tryHandle) return;
    const shown = id || activeBorder();
    if (tryCv && tryCv.dataset.podium) tryHandle = podium(tryCv, shown, { S: shopS() }) || tryHandle;   // znovu: rám, aura i hrdina (skin) se obnoví
    else tryHandle.set(shown);
    const n = document.getElementById('kos-try-name'), h = document.getElementById('kos-try-hint'), off = document.getElementById('kos-try-off');
    n.textContent = shown ? itemName(shown) : 'Bez rámu';
    h.textContent = id ? ' — vyzkoušeno na tvém hrdinovi, ještě to nemáš nasazené' : ' — tvůj hrdina teď';
    off.hidden = !id;
  }
  /* Karty obchodu mají v každé hře jiné třídy (g3–8 `.shop-card .shop-ic .shop-nm`, g9 `.shop-item .si-ic .si-nm`,
     hub `.sc .ic .nm`) — hledá se podle seznamu. */
  const SEL_IC = '.si-ic,.shop-ic,.ic', SEL_NM = '.si-nm,.shop-nm,.nm', SEL_BTN = '.si-btn';
  function decorateCard(card, item) {
    if (!item || item.cat !== 'border' || !has(item.id) || card.querySelector('.kos-av')) return;
    const ic = card.querySelector(SEL_IC); if (!ic) return;
    const cv = document.createElement('canvas');
    const av = podium(cv, item.id, { S: shopS() }) ? cv.parentNode : legacyPreview(cv, item.id, '18px auto 14px').av;
    ic.replaceWith(av);
    const m = META[item.id];
    if (m) {
      const t = document.createElement('div'); t.className = 'kos-meta';
      const tier = document.createElement('span'); tier.className = 'kos-tier kos-tier-' + (m.tier === 'běžný' ? 'a' : m.tier === 'vzácný' ? 'b' : m.tier === 'epický' ? 'c' : m.tier === 'legendární' ? 'd' : 'e'); tier.textContent = m.tier;
      const mo = document.createElement('span'); mo.textContent = m.motion;
      t.append(tier, mo);
      const nm = card.querySelector(SEL_NM); if (nm) nm.after(t);
    }
    const tb = document.createElement('button'); tb.type = 'button'; tb.className = 'btn sm kos-try-btn'; tb.textContent = 'VYZKOUŠET'; tb.setAttribute('aria-label', 'Vyzkoušet rám ' + item.name + ' na mém hrdinovi');
    tb.addEventListener('click', () => { tryOn(item.id); const s = document.getElementById('kos-try'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); });
    (card.querySelector(SEL_BTN) || card).appendChild(tb);
  }
  /* Obchod, kategorie „Výhra efekt“: u každé karty tlačítko „▶ UKÁZKA“ (modul efektů je ve hrách i v hubu; bez modulu se tlačítko neukáže). */
  function decorateVictory(card, item) {
    const V = window.RPGVitezstvi;
    if (!V || !item || item.cat !== 'victory' || !V.META[item.id] || card.querySelector('.kos-uk')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm kos-uk'; b.textContent = '▶ UKÁZKA';
    b.setAttribute('aria-label', 'Ukázka efektu vítězství ' + item.name);
    b.addEventListener('click', () => V.ukaz(item.id, item.cssKey));
    (card.querySelector(SEL_BTN) || card).appendChild(b);
  }
  /* Obchod, kategorie „Mazlíčci“: živý náhled (sprite z `rpg-mazlicci.js`, mrká a vrtí se), popis pohybu a tlačítko
     „▶ UKÁZKA“ (zaplesá, uhne, zaskáče). Plátno nemá obsluhu událostí, takže nic nechytá. */
  /* Skin v obchodě ukazuje HRDINU v těch barvách, ne medaili nebo barevné kolečko (25. 12. 2026) — dítě vidí, co kupuje. */
  function decorateSkin(card, item) {
    if (!item || item.cat !== 'skin' || card.querySelector('.kos-skin')) return;
    const ic = card.querySelector(SEL_IC); if (!ic) return;
    const cv = document.createElement('canvas'); if (!podium(cv, null, { S: 2, skin: item.skinKey || null, stoji: true })) return;
    const box = document.createElement('div'); box.className = 'kos-skin'; box.style.cssText = 'display:flex;justify-content:center;margin:4px auto 8px;line-height:0';
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Tvůj hrdina jako ' + item.name); ic.replaceWith(box); box.append(cv.closest('.kos-av') || cv);
  }
  function decoratePet(card, item) {
    const M = window.RPGMazlicci;
    if (!M || !item || item.cat !== 'pet' || !M.has(item.id) || card.querySelector('.kos-pet')) return;
    const box = document.createElement('div'); box.className = 'kos-pet'; box.style.cssText = 'display:flex;justify-content:center;margin:8px auto 4px;line-height:0';
    const cv = document.createElement('canvas'); cv.className = 'kos-pet-cv'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Mazlíček ' + item.name + ' – živý náhled');
    box.appendChild(cv);
    const h = M.mount(cv, item.id, { S: 4 });
    const ic = card.querySelector(SEL_IC); if (ic) ic.replaceWith(box); else card.insertBefore(box, card.firstChild);
    const m = M.META[item.id];
    if (m) {
      const t = document.createElement('div'); t.className = 'kos-meta';
      const mo = document.createElement('span'); mo.textContent = m.anim; t.appendChild(mo);
      const nm = card.querySelector(SEL_NM); if (nm) nm.after(t);
    }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm kos-pet-uk'; b.textContent = '▶ UKÁZKA';
    b.setAttribute('aria-label', 'Ukázka mazlíčka ' + item.name);
    b.addEventListener('click', () => { if (h) h.ukazka(); });
    (card.querySelector(SEL_BTN) || card).appendChild(b);
  }
  /* Náhled tématu: zapne ho na 4 s i bez vlastnictví a vrátí to, co je zrovna aktivní (čte se až po uplynutí času). */
  function aktivniTema() {
    try {
      const W = window.RPGWallet; if (!W || !W.get) return '';
      const id = W.get().cosmetics.active.theme, it = W.itemById && W.itemById(id);
      return (it && it.cssKey) || '';
    } catch (e) { return ''; }
  }
  function decorateTheme(card, item) {
    const T = window.RPGTemata;
    if (!T || !item || item.cat !== 'theme' || !T.hasPage(item.cssKey) || card.querySelector('.kos-nahled')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm kos-nahled'; b.textContent = '▶ NÁHLED 4 s';
    b.setAttribute('aria-label', 'Náhled tématu ' + item.name + ' na 4 sekundy');
    b.addEventListener('click', () => T.nahled(item.cssKey, aktivniTema, 4000));
    (card.querySelector(SEL_BTN) || card).appendChild(b);
  }
  /* Volá se na konci každého `renderShop()` — jedna funkce pro všech 7 her i hub. `items` jsou položky vykreslené v `grid` ve stejném pořadí. */
  function shopRendered(grid, items, cat) {
    if (!grid) return;
    const strip = ensureStrip(grid);
    strip.hidden = cat !== 'border';
    if (cat === 'theme') { const kz = Array.from(grid.children); items.forEach((it, i) => { if (kz[i]) decorateTheme(kz[i], it); }); return; }
    if (cat === 'victory') { const kz = Array.from(grid.children); items.forEach((it, i) => { if (kz[i]) decorateVictory(kz[i], it); }); return; }
    if (cat === 'pet') { const kz = Array.from(grid.children); items.forEach((it, i) => { if (kz[i]) decoratePet(kz[i], it); }); return; }
    if (cat === 'skin') { const kz = Array.from(grid.children); items.forEach((it, i) => { if (kz[i]) decorateSkin(kz[i], it); }); return; }
    if (cat !== 'border') return;
    tryOn(tryName && has(tryName) ? tryName : null);
    const cards = Array.from(grid.children);
    items.forEach((it, i) => { if (cards[i]) decorateCard(cards[i], it); });
  }

  /* Styl sdílený všemi hrami (jedno místo, ne kopie v osmi souborech). */
  function injectCss() {
    if (typeof document === 'undefined' || document.getElementById('kos-css')) return;
    const st = document.createElement('style'); st.id = 'kos-css';
    st.textContent = '.kos-try{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:6px 14px;background:var(--panel,#0e1630);border:2px solid var(--gold,#f4d03f);margin:0 0 12px;padding:2px 14px 2px 2px;flex-wrap:wrap}' +
      '.kos-try[hidden],#kos-try-off[hidden]{display:none}.kos-try-t{display:flex;flex-direction:column;gap:2px;flex:1;min-width:160px;font-size:13px}.kos-try-t b{font-size:15px;color:var(--gold,#f4d03f)}' +
      '.kos-meta{display:flex;flex-direction:column;gap:2px;align-items:center;font-size:12px;opacity:.9;margin:2px 0 4px}' +
      '.kos-tier{font-weight:700;letter-spacing:1px;text-transform:uppercase;font-size:12px}.kos-tier-a{color:#b9c4d6}.kos-tier-b{color:#6ec6ff}.kos-tier-c{color:#c58bff}.kos-tier-d{color:#ffb23e}.kos-tier-e{color:#ff7ab8}' +
      '.kos-try-btn{margin-left:4px}' +
      /* profil: hrdina na podiu a na širokém tabletu dva sloupce (jedno místo pro všech 7 her) */
      '#s-profile div:has(> .kos-av){flex-wrap:wrap}' +
      '@media (max-width:520px){#s-profile .kos-av{margin:24px auto!important}#s-profile div:has(> .kos-av){justify-content:center;text-align:center}}' +
      '@media (min-width:900px){' +
      /* dva sloupce bez zásahu do HTML: panely 2–4 plynou do dvou vyvážených sloupců, záhlaví a zbytek přes celou šířku */
      '#s-profile .wrap{max-width:1080px;display:block;column-count:2;column-gap:14px}' +
      '#s-profile .wrap>*{break-inside:avoid;margin:0 0 14px}' +
      '#s-profile .wrap>.topnav,#s-profile .wrap>.panel:nth-child(n+5){column-span:all}' +
      '#s-profile .ach-grid{grid-template-columns:repeat(auto-fill,minmax(88px,1fr))}#s-profile #pr-gach .rw-gach{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px}' +
      '}';
    (document.head || document.documentElement).appendChild(st);
  }
  try { injectCss(); } catch (e) {}

  /* ═══ HRDINA NA PODIU (profil, mapa, obchod, hub) ═════════════════════
     Plátno hrdiny (`#pr-avatar` v profilu, `#map-hrdina-cv` na mapě, náhledy v obchodě, avatar v hubu) převezme tento modul: hrdina se
     kreslí v celočíselném měřítku S, uvnitř je okraj PODIUM_PAD logických px, za ním aura rámu (ořezaná na plátno) a kolem plátna rám
     v pixelech téže velikosti. Bez modulu kreslí hra hrdinu 3× jako dřív.

     Okraj: rám má záři (drop-shadow, v katalogu až 14 px) a kreslí se přes hrdinu, takže při malém okraji postavu přebarvoval a tlustý rám
     ji „překrýval“ (Vojtova výtka 11. 12. 2026). Okraj PODIUM_PAD = 5 logických px je větší než nejsilnější záře a záře se zmenšuje
     s měřítkem (GLOW_U), takže poměr platí v každém měřítku (4× na mapě a v profilu, 3× v obchodě, 2× v hubu na telefonu).

     Výška: `drawHeroOn` kotví sprite k CHODIDLŮM 24řádkového výřezu (`legacyRows`), jenže silueta je 28 řádků vysoká, takže horní 4 řádky
     (hlava) vyčnívají NAD zadané y. Na plátně, které začíná v y, se uřízly (obchod, mini hrdina) a na podiu zůstala hlava 4 px od horního
     okraje, tedy v záři rámu (naměřeno 11. 12. 2026: 12–256 pixelů hlavy přebarvených až o 55 úrovní; dřívější měření výřez 24 řádků
     nevidělo). `heroView` proto změří skutečnou siluetu a podium ji kreslí celou s okrajem všude stejně. tests/KONTROLY.md D55. */
  const PODIUM_S = 4, PODIUM_PAD = 5, HERO_COLS = 20;
  const podia = new Set();
  let podiumTimer = 0, heroSource = null;
  /* Zdroj hrdiny bez sprite modulu her (hub): `{rows, x0, x1, draw(ctx, x, y, S)}`; `draw` kreslí mřížku se sloupcem 0 na x a prvním
     nakresleným řádkem na y. Hub ho nastaví z `RPGHeroPortrait.source`. */
  function setHeroSource(src) { heroSource = src && typeof src.draw === 'function' && src.rows > 0 ? src : null; }
  function heroSprite() {
    for (let n = 3; n <= 9; n++) { const sp = window['RPGSprites' + n]; if (sp && typeof sp.drawHeroOn === 'function') return sp; }
    return heroSource;
  }
  /* Skutečná silueta: `up` = o kolik řádků vyčnívá nad y, `rows` = výška v řádcích, `x0`/`x1` = první a poslední sloupec. Měří se z pixelů
     (měřítko 1) jednou za sprite; `draw(ctx, x, y, S)` pak kreslí tak, že první řádek siluety leží na y. */
  const viewCache = new WeakMap();
  /* Hrdina v CIZÍM skinu (spolužák): `drawHeroSkin` je v jádře sprite; starší jádro (nevázaný soubor v mezipaměti) ho nemá, pak `null`
     a volající použije zálohu — nikdy se nekreslí hráčův vlastní skin místo cizího. */
  const skinDraw = (sp, up) => typeof sp.drawHeroSkin === 'function' ? (ctx, px, py, S, skin) => sp.drawHeroSkin(ctx, px, py + up * S, S, 0, false, skin) : null;
  /* HD (19. 12. 2026): hrdina v BODECH DISPLEJE (`kx` bodů bitmapy na logický px), kde jádro umí `drawHeroPx` a HD je zapnuté
     (`hdKX() > 1`); jinak `null` a kreslí se jako dřív. `skin` undefined = hráčův, jinak cizí skin. */
  const pxDraw = (sp, up) => typeof sp.drawHeroPx === 'function' ? (ctx, px, py, S, kx, skin) => sp.drawHeroPx(ctx, px, py + up * S, S, 0, false, kx, skin) : null;
  const kxOf = (sp, v) => (v && v.drawPx && sp && typeof sp.hdKX === 'function') ? Math.max(1, Number(sp.hdKX()) || 1) : 1;
  function heroView(sp) {
    if (!sp) return null;
    if (viewCache.has(sp)) return viewCache.get(sp);
    let v = null;
    if (typeof sp.draw === 'function') {
      v = { up: 0, rows: sp.rows, x0: sp.x0 || 0, x1: sp.x1 != null ? sp.x1 : HERO_COLS - 1, draw: (ctx, x, y, S) => sp.draw(ctx, x, y, S),
            drawAs: typeof sp.drawAs === 'function' ? (ctx, x, y, S, skin) => sp.drawAs(ctx, x, y, S, skin) : null,
            drawPx: typeof sp.drawPx === 'function' ? (ctx, x, y, S, kx, skin) => sp.drawPx(ctx, x, y, S, kx, skin) : null };
    } else {
      try {
        const AN = 24, W = HERO_COLS + 4, H = AN + 24, c = document.createElement('canvas'); c.width = W; c.height = H;
        const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; sp.drawHeroOn(x, 2, AN, 1, 0, false);
        const d = x.getImageData(0, 0, W, H).data; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
        for (let r = 0; r < H; r++) for (let k = 0; k < W; k++) if (d[(r * W + k) * 4 + 3] > 0) { if (k < x0) x0 = k; if (k > x1) x1 = k; if (r < y0) y0 = r; if (r > y1) y1 = r; }
        if (x1 >= 0) { const up = AN - y0; v = { up, rows: y1 - y0 + 1, x0: x0 - 2, x1: x1 - 2, draw: (ctx, px, py, S) => sp.drawHeroOn(ctx, px, py + up * S, S, 0, false), drawAs: skinDraw(sp, up), drawPx: pxDraw(sp, up) }; }
      } catch (e) {}
      if (!v) v = { up: 4, rows: 28, x0: 0, x1: HERO_COLS - 1, draw: (ctx, px, py, S) => sp.drawHeroOn(ctx, px, py + 4 * S, S, 0, false), drawAs: skinDraw(sp, 4), drawPx: pxDraw(sp, 4) };
    }
    viewCache.set(sp, v);
    return v;
  }
  /* Hrdina se kreslí do vlastního plátna jednou (při `podium()`) a v každém kroku se jen kopíruje — v obchodě je podií osm a kreslit
     v každém kroku ~400 čtverečků × 8 by tablet zbytečně zatížilo. Skin se mění jen přes `applyCosmetics()`/`paintAvatars()`, které
     `podium()` volají znovu. */
  function podiumHero(m) {
    if (m.bmp) return m.bmp;
    const S = m.S, v = m.v, b = document.createElement('canvas');
    if (m.kx > 1) {                                  // HD: bitmapa v bodech displeje, hrdina z HD kresby v celých bodech
      /* rezerva kolem: bod zaokrouhlený na celé body displeje může postavu o pár procent zvětšit a ta by se u hlavy ořízla;
         chodidla zůstávají na spodku siluety (podium bitmapu kreslí s posunem `m.off`) */
      const mx = 2 * S, my = 4 * S; m.off = [mx, my];
      b.width = Math.round((HERO_COLS * S + 2 * mx) * m.kx); b.height = Math.round((v.rows * S + my) * m.kx);
      try { v.drawPx(b.getContext('2d'), mx, my, S, m.kx, m.skin); } catch (e) {}
      return (m.bmp = b);
    }
    b.width = HERO_COLS * S; b.height = v.rows * S;
    const x = b.getContext('2d'); x.imageSmoothingEnabled = false;
    try { if (m.skin === undefined) v.draw(x, 0, 0, S); else v.drawAs(x, 0, 0, S, m.skin); } catch (e) {}
    return (m.bmp = b);
  }
  function podiumPaint(m, now) {
    const cv = m.cv, ctx = cv.getContext('2d'); if (!ctx) return;
    const kx = m.kx || 1, w = cv.width / kx, h = cv.height / kx, S = m.S, v = m.v;
    if (kx > 1) ctx.setTransform(kx, 0, 0, kx, 0, 0);   // HD: logické px → body bitmapy (pozadí, aura, stín)
    ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a1224'); g.addColorStop(1, '#101c36'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const hx = PODIUM_PAD * S, hy = PODIUM_PAD * S, feet = hy + v.rows * S;
    if (m.aura) {
      /* aura dostává výšku 6/7 siluety (u 28řádkového hrdiny přesně 24 řádků jako dřív) a chodidla; hrdina je tedy v záři na stejném místě */
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
      try { m.aura(ctx, { x: hx, y: hy, w: HERO_COLS * S, h: Math.round(v.rows * 6 / 7) * S, feet: feet, S: S, now: now, rm: reduced() }); } catch (e) { m.aura = null; }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    const stin = Math.round(S * 1.6);   // stín pod nohama: odsazení 1,6 a výška 0,6 logického px
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(hx + stin, feet, HERO_COLS * S - 2 * stin, Math.max(2, Math.round(S * 0.6)));
    if (kx > 1) { const b = podiumHero(m), o = m.off || [0, 0]; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(b, Math.round((hx - o[0]) * kx), Math.round((hy - o[1]) * kx)); ctx.restore(); }
    else ctx.drawImage(podiumHero(m), hx, hy);
  }
  /* Podium se překresluje každých 40 ms (25 snímků/s); je-li jich na obrazovce víc než MNOHO (obchod: pruh a až 10 karet), každý druhý krok
     se přeskočí (12,5 snímku/s jako u rámů) — aura se mění pomalu, a naměřené vytížení vlákna se tím zhruba půlí. */
  const MNOHO = 3;
  let podiumKrok = 0;
  function podiumTick() {
    const now = (window.performance && performance.now) ? performance.now() : Date.now();
    const vidi = [];
    podia.forEach(m => {
      if (!m.cv.isConnected) { podia.delete(m); return; }
      if (m.cv.offsetParent === null || !naObrazovce(m.cv)) return;   // skrytá obrazovka a plátno mimo okno se nekreslí
      vidi.push(m);
    });
    if (!(vidi.length > MNOHO && (podiumKrok++ & 1))) vidi.forEach(m => podiumPaint(m, now));
    if (!podia.size) { clearInterval(podiumTimer); podiumTimer = 0; }
  }
  /* `o.skin` = cizí skin (náhled v obchodě; bez něj hráčův), `o.stoji` = nic se nehýbe, takže se nepřekresluje.
     `o.S` = měřítko (výchozí PODIUM_S). Plátno je (20 + 2 okraje) × (výška siluety + 2 okraje) logických čtverců. */
  function podium(cv, frameId, o) {
    const sp = heroSprite(), v = heroView(sp);
    if (!cv || !sp || !v || !cv.getContext) return null;
    o = o || {}; if (o.skin !== undefined && !v.drawAs) return null;
    const S = Math.max(1, Math.floor(o.S) || PODIUM_S);
    const w = (HERO_COLS + 2 * PODIUM_PAD) * S, h = (v.rows + 2 * PODIUM_PAD) * S, kx = kxOf(sp, v);
    if (cv.width !== Math.round(w * kx)) cv.width = Math.round(w * kx);   // HD: bitmapa kx× větší, CSS rozměr stejný
    if (cv.height !== Math.round(h * kx)) cv.height = Math.round(h * kx);
    cv.style.cssText = 'width:' + w + 'px;height:' + h + 'px;image-rendering:pixelated;display:block';
    cv.dataset.podium = '1';
    let m = null; podia.forEach(x => { if (x.cv === cv) m = x; });
    if (!m) { m = { cv: cv }; podia.add(m); }
    m.sp = sp; m.v = v; m.S = S; m.kx = kx; m.skin = o.skin; m.bmp = null; m.aura = arenaAura(frameId || null);
    /* rozměr předáváme: plátno mimo stránku nebo na skryté obrazovce má clientWidth 0 a náhradní `cv.width` je bitmapa, na iPadu v HD
       dvojnásobná — rámy v obchodě pak byly 204 px místo 114 px přes sousední karty (22.–26. 12. 2026) */
    const el = applyAvatar(cv, frameId || null, { u: S, flush: true, aw: w / S, ah: h / S });
    podiumPaint(m, 0); if (o.stoji) podia.delete(m);
    if (podia.size && !podiumTimer && !reduced()) podiumTimer = setInterval(podiumTick, 40);
    return el;
  }

  /* ═══ AVATAR SPOLUŽÁKA (žebříček třídy, čekárna a pořadí živého souboje, žebříček Věže) ═════════════════
     Pixelový hrdina místo iniciály (Vojtův pokyn 12. 12. 2026): poprsí (horních ROW_BUST řádků siluety) ve skinu hráče, kolem něj volitelně
     rám z obchodu. Vše v měřítku 1 CSS px na logický px, takže hrdina i rám mají pixely stejně velké — rám z katalogu má tloušťku 4–6 px
     a po mřížce 32 × 32 mu uvnitř zůstane (změřeno) 20 × 20 px, přesně poprsí. Siluetu kreslí sprite STRÁNKY (ve hře jejího světa, v hubu
     zlatý avatar), takže spolužák vypadá tak, jak se vidí hráč sám; skin je ten spolužákův (`drawAs`), skin přihlášeného hráče se nemění.
     Vrací `<canvas>` ROW_SLOT × ROW_SLOT, nebo `null`, když stránka nemá čím hrdinu nakreslit (starší jádro sprite, hub bez zdroje) —
     volající pak kreslí starý rámeček s iniciálou. Bitmapa se po kombinaci rám + skin pamatuje, takže 30 řádků žebříčku stojí 30 kopií. */
  const ROW_SLOT = 32, ROW_BUST = 20;
  const rowCache = new WeakMap();
  function rowBitmap(sp, v, frame, skin) {
    let m = rowCache.get(sp); if (!m) rowCache.set(sp, m = new Map());
    const q = v.drawPx ? Math.round(kxOf(sp, v)) : 1;                      // HD: celé body displeje na logický px (poprsí 1 × 2 = HD kresba)
    const k = (frame || '') + '|' + (skin || '') + '|' + q;
    if (m.has(k)) return m.get(k);
    const W = ROW_SLOT, b = document.createElement('canvas'); b.width = W * q; b.height = W * q;
    const ctx = b.getContext('2d'); if (!ctx) return null;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0a1224'; ctx.fillRect(0, 0, W * q, W * q);            // tmavá dlaždice jako na podiu
    const t = document.createElement('canvas'); t.width = HERO_COLS * q; t.height = v.rows * q;
    const tc = t.getContext('2d'); if (!tc) return null;
    tc.imageSmoothingEnabled = false;
    if (q > 1) v.drawPx(tc, 0, 0, 1, q, skin); else v.drawAs(tc, 0, 0, 1, skin);   // celá silueta v měřítku 1 …
    const h = Math.min(ROW_BUST, v.rows), od = Math.floor((W - HERO_COLS) / 2);
    ctx.drawImage(t, 0, 0, HERO_COLS * q, h * q, od * q, od * q, HERO_COLS * q, h * q);   // … a z ní poprsí doprostřed
    if (frame) {
      const img = ctx.createImageData(W, W); img.data.set(renderFrame(frame, W, W, 0));
      const f = document.createElement('canvas'); f.width = W; f.height = W; f.getContext('2d').putImageData(img, 0, 0);
      ctx.drawImage(f, 0, 0, W * q, W * q);                                 // rám přes celé plátno; průhledný vnitřek hrdinu nezakryje
    }
    m.set(k, b);
    return b;
  }
  function rowAvatar(o) {
    try {
      o = o || {};
      const sp = heroSprite(), v = heroView(sp);
      if (!sp || !v || typeof v.drawAs !== 'function') return null;
      const frame = o.frame && has(o.frame) ? o.frame : null;
      const skin = typeof o.skin === 'string' ? o.skin : null;
      const b = rowBitmap(sp, v, frame, skin); if (!b) return null;
      const cv = document.createElement('canvas'); cv.width = b.width; cv.height = b.height;
      if (b.width !== ROW_SLOT) cv.style.cssText = 'width:' + ROW_SLOT + 'px;height:' + ROW_SLOT + 'px';   // HD: bitmapa větší, CSS rozměr stejný
      const ctx = cv.getContext('2d'); if (!ctx) return null;
      ctx.drawImage(b, 0, 0);
      return cv;
    } catch (e) { return null; }
  }

  /* ═══ ARÉNA: aura pod hrdinou ═══════════════════════════════════════════
     Kreslí se do plátna arény PŘED hrdinou (jádro `setAura`), takže ho nikdy nezakryje. Barva je z rámu (`glow`),
     počet světýlek z úrovně, pohyb z `fx` rámu. Bez rámu se nekreslí nic (`null`). Jméno se v aréně NEpíše —
     barva jména z obchodu se ukazuje tam, kde se jméno vypisuje (profil, mapa, hub, žebříček, lišta přihlášení). */
  const TIER_MOTES = { 'běžný': 4, 'vzácný': 6, 'epický': 8, 'legendární': 10 };
  function arenaAura(frameId) {
    const def = has(frameId) ? FRAMES[frameId] : null;
    if (!def) return null;
    const fx = (def.fx || []).map(f => f.k);
    const hue = Object.keys(def.pal).some(k => def.pal[k] === '*hue');
    const motes = TIER_MOTES[(META[frameId] || {}).tier] || 4;
    const base = def.glow[0];
    const colAt = now => hue ? 'hsl(' + Math.floor((now / 18) % 360) + ',90%,62%)' : base;
    const withA = (c, al) => c.charAt(0) === '#'
      ? 'rgba(' + parseInt(c.slice(1, 3), 16) + ',' + parseInt(c.slice(3, 5), 16) + ',' + parseInt(c.slice(5, 7), 16) + ',' + al + ')'
      : c.replace('hsl(', 'hsla(').replace(')', ',' + al + ')');
    return function (ctx, g) {
      const still = g.rm, now = still ? 0 : g.now, S = g.S, cx = g.x + g.w / 2;
      const c = colAt(now);
      const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(now / 420);
      /* záře za hrdinou — jediné přechodové plátno, zbytek jsou čtverečky */
      const gcy = g.feet - g.h * 0.45, gR = g.h * 0.8;
      const gr = ctx.createRadialGradient(cx, gcy, 2, cx, gcy, gR);
      gr.addColorStop(0, withA(c, (0.38 + 0.2 * pulse).toFixed(2))); gr.addColorStop(1, withA(c, 0));
      ctx.globalAlpha = 1; ctx.fillStyle = gr;
      ctx.fillRect(Math.round(cx - gR), Math.round(gcy - gR), Math.round(2 * gR), Math.round(2 * gR));
      let a = 0.3 + 0.3 * pulse;
      if (!still && fx.indexOf('flicker') >= 0 && Math.sin(now / 90) + Math.sin(now / 53) > 0.6) a *= 0.6;
      ctx.fillStyle = c;
      const rows = [0.9, 1.4, 0.9];
      for (let k = 0; k < 3; k++) { ctx.globalAlpha = a; ctx.fillRect(Math.round(cx - g.w * rows[k] / 2), Math.round(g.feet - S + k * S), Math.round(g.w * rows[k]), S); }
      for (let k = 0; k < 3; k++) { ctx.globalAlpha = Math.min(1, a * 1.6); ctx.fillRect(Math.round(cx - g.w * rows[k] * 0.3), Math.round(g.feet - S + k * S), Math.round(g.w * rows[k] * 0.6), S); }
      if (!still) {
        if (fx.indexOf('sweep') >= 0) {
          ctx.globalAlpha = 0.7; ctx.fillStyle = '#fff';
          ctx.fillRect(Math.round(g.x - g.w * 0.2 + ((now / 1200) % 1) * g.w * 1.4), Math.round(g.feet), S * 3, S);
        }
        if (fx.indexOf('led') >= 0 || fx.indexOf('scan') >= 0) {
          for (let k = 0; k < 8; k++) {
            const an = now / 1100 + k * Math.PI / 4;
            ctx.globalAlpha = 0.85; ctx.fillStyle = k % 2 ? '#fff' : c;
            ctx.fillRect(Math.round(cx + Math.cos(an) * g.w * 0.78) - 1, Math.round(g.feet - g.h * 0.5 + Math.sin(an) * g.h * 0.46) - 1, S, S);
          }
        }
        for (let i = 0; i < motes; i++) {
          const ph = (now / (1500 + i * 130) + i * 0.618) % 1;
          ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.9; ctx.fillStyle = i % 3 === 0 ? '#fff' : c;
          ctx.fillRect(Math.round(g.x + g.w * (0.05 + ((i * 0.381) % 0.9)) + Math.sin(now / 500 + i) * S), Math.round(g.feet - ph * g.h * 1.05), S + 1, S + 1);
        }
      }
      ctx.globalAlpha = 1;
    };
  }

  return { VERSION, STEP_MS, PAD, PODIUM_S, PODIUM_PAD, FRAMES, arenaAura, podium, META, has, ids: () => Object.keys(FRAMES), renderFrame, glowAt, mountFrame, applyAvatar, drawHero, shopRendered, tryOn, rgb, hsl, rng, setHeroSource, heroView, heroSprite, HERO_COLS, rowAvatar, ROW_SLOT, ROW_BUST };
})();
