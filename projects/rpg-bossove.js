/* RPG Matematika — malíř bossů (od 22. 12. 2026).
   Každá mise má vlastního protivníka (`mname`), kresba se skládá z částí až ve chvíli, kdy ji hra potřebuje.
   Plátno má 36 × 48 bodů = HD kresba; hrubá verze 18 × 24 (obrazovky, kde bod HD kresby nevyjde na celé body, a `?hd=0`)
   se z ní odvodí a oči, zuby a drobné detaily jí dokreslí `lo`. Kresby jsou v `rpg-bossove-<ročník>.js`.

   Zásady: `cast` = jedna část těla s vlastním obrysem K, světlem vlevo nahoře a stínem vpravo dole; obličej a detaily
   se kreslí po bodech až na hotové tělo. Boss stojí na posledním řádku, létající nechá dole aspoň 6 prázdných řádků
   (jádro ho pak pohupuje). Zornice míří doleva k hrdinovi. Před „hotovo“ prohlédni každého zvlášť: `tools/bossove-velke.cjs`. */
(function () {
  'use strict';
  const W = 36, H = 48;

  class Platno {
    constructor() { this.g = Array.from({ length: H }, () => Array(W).fill('.')); }
    set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) this.g[y][x] = c; return this; }
    get(x, y) { return (this.g[y] && this.g[y][x]) || '.'; }
    kazdy(fn) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = fn(x, y, this.g[y][x]); if (c) this.g[y][x] = c; } return this; }
    /* tvary: elipsa, obdélník, mnohoúhelník, lomená čára tloušťky t, ruční body ('.' = nech být) */
    el(cx, cy, rx, ry, c) { return this.kazdy((x, y) => { const a = (x - cx) / rx, b = (y - cy) / ry; return a * a + b * b <= 1 ? c : 0; }); }
    box(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, c); return this; }
    poly(p, c) {
      return this.kazdy((x, y) => {
        let uvnitr = false;
        for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
          const [xa, ya] = p[a], [xb, yb] = p[b];
          if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) uvnitr = !uvnitr;
        }
        return uvnitr ? c : 0;
      });
    }
    line(p, c, t) {
      t = t || 1;
      const o = (t - 1) / 2;
      for (let i = 1; i < p.length; i++) {
        const [a, b] = p[i - 1], [d, e] = p[i], n = Math.max(Math.abs(d - a), Math.abs(e - b), 1) * 2;
        for (let k = 0; k <= n; k++) for (let v = 0; v < t; v++) for (let u = 0; u < t; u++)
          this.set(Math.floor(a + (d - a) * k / n - o + u + 0.01), Math.floor(b + (e - b) * k / n - o + v + 0.01), c);
      }
      return this;
    }
    px(x, y, radky) { radky.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') this.set(x + i, y + j, c); })); return this; }

    /* část těla: nakreslí se stranou, dostane stínování (`stiny` = { barva: [světlo, stín, široký stín?] }) a obrys
       (`obrys` = jiná barva, null = žádný), pak se přiloží */
    cast(fn, stiny, obrys) {
      const l = new Platno(); fn(l);
      for (const m in stiny || {}) {
        const [svetlo, stin, siroky] = stiny[m], o = l.g.map(r => r.slice()), je = (x, y) => !!o[y] && o[y][x] === m;
        l.kazdy((x, y) => {
          if (!je(x, y)) return 0;
          if (!je(x, y - 1) || !je(x - 1, y)) return svetlo;
          return !je(x, y + 1) || !je(x + 1, y) || (siroky && (!je(x + 2, y) || !je(x, y + 2))) ? stin : 0;
        });
      }
      const plne = (x, y) => l.get(x, y) !== '.';
      return this.kazdy((x, y) => plne(x, y) ? l.g[y][x]
        : obrys !== null && (plne(x + 1, y) || plne(x - 1, y) || plne(x, y + 1) || plne(x, y - 1)) ? obrys || 'K' : 0);
    }
    /* světlo na horní a levé hraně barvy `c` v řádcích y0–y1 (kde by stínování části dělalo zbloudilé body) */
    lesk(c, svetlo, y0, y1) {
      const o = this.g.map(r => r.slice());
      return this.kazdy((x, y, z) => z === c && y >= y0 && y <= y1 && ((o[y - 1] || [])[x] === 'K' || o[y][x - 1] === 'K') ? svetlo : 0);
    }
    /* detail nakreslený až na hotové tělo může vyčnívat přes jeho obrys — tady se obrys dokreslí kolem něj */
    uzavri() { const o = this.g.map(r => r.slice()), je = (x, y) => { const c = (o[y] || [])[x]; return !!c && c !== '.' && c !== 'K'; };
      return this.kazdy((x, y, c) => c === '.' && (je(x + 1, y) || je(x - 1, y) || je(x, y + 1) || je(x, y - 1)) ? 'K' : 0); }
    /* zbytky barev (nejvýš n bodů) uvězněné mezi obrysy dvou částí → obrys */
    uklid(barvy, n) {
      const bylo = new Set();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (bylo.has(y * W + x) || !barvy.includes(this.get(x, y))) continue;
        const kus = [[x, y]]; bylo.add(y * W + x); let volny = false;
        for (let i = 0; i < kus.length; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const u = kus[i][0] + a, v = kus[i][1] + b, c = this.get(u, v);
          if (barvy.includes(c)) { if (!bylo.has(v * W + u)) { bylo.add(v * W + u); kus.push([u, v]); } } else if (c !== 'K') volny = true;
        }
        if (!volny && kus.length <= (n || 3)) for (const [u, v] of kus) this.set(u, v, 'K');
      }
      return this;
    }
    /* na pravém skloněném okraji dělá stínování osamělé světlé body `h` → základní barva `A` */
    pravyOkraj() {
      const o = this.radky(), z = (x, y) => (o[y] || '')[x] || '.';
      return this.kazdy((x, y, c) => c === 'h' && 'Kn'.includes(z(x, y - 1)) && 'Kn'.includes(z(x + 1, y)) && !'Kh'.includes(z(x - 1, y)) ? 'A' : 0);
    }
    /* celou kresbu o n řádků výš (létající boss musí dole nechat 6 prázdných řádků) */
    nahoru(n) { this.g = this.g.slice(n).concat(Array.from({ length: n }, () => Array(W).fill('.'))); return this; }
    /* oči: přímo na kůži (4 × 3) / kulaté s obrysem a leskem */
    oko(x, y) { return this.box(x, y, x + 3, y + 2, 'W').box(x, y + 1, x + 1, y + 2, 'K'); }
    okoKulate(cx, cy, rx, ry) {
      this.cast(l => l.el(cx, cy, rx, ry, 'W'));
      const x = Math.floor(cx), y = Math.floor(cy);
      return this.box(x - 1, y, x, y + 2, 'K').set(x - 1, y, 'W');
    }
    radky() { return this.g.map(r => r.join('')); }
  }

  /* hrubá verze: blok 2 × 2 → jedna buňka. Na okraji siluety vyhrává obrys, uvnitř barva (obrys jen při 3 ze 4) —
     jinak by z ní zmizely obličeje, nebo by měla obrys jen místy. */
  function zhrub(g) {
    const blok = (x, y) => (y < 0 || y >= H || x < 0 || x >= W) ? '....' : g[y][x] + g[y][x + 1] + g[y + 1][x] + g[y + 1][x + 1];
    const prazdny = (x, y) => (blok(x, y).match(/\./g) || []).length >= 3, o = [];
    for (let y = 0; y < H; y += 2) {
      let r = '';
      for (let x = 0; x < W; x += 2) {
        const c = {};
        for (const z of blok(x, y)) c[z] = (c[z] || 0) + 1;
        const t = c['.'] || 0, k = c.K || 0, barvy = Object.keys(c).filter(z => z !== '.' && z !== 'K').sort((a, b) => c[b] - c[a]);
        const kraj = prazdny(x - 2, y) || prazdny(x + 2, y) || prazdny(x, y - 2) || prazdny(x, y + 2);
        r += t >= 3 ? '.' : k && (t || k >= 3 || !barvy.length || (k === 2 && kraj)) ? 'K' : barvy.length ? barvy[0] : '.';
      }
      o.push(r);
    }
    return o;
  }

  /* krystal: mnohoúhelník se světlou levou a tmavou pravou ploškou a hranou odshora dolů */
  const krystal = (g, p, [svetlo, barva, stin]) => {
    const xs = p.map(q => q[0]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, w = (Math.max(...xs) - Math.min(...xs)) / 6;
    g.cast(l => { l.poly(p, barva); l.kazdy((x, y, c) => c !== barva ? 0 : x < cx - w ? svetlo : x > cx + w ? stin : 0); });
  };
  /* tučné znaky (tah 2 body, na sudých souřadnicích vydrží i v hrubé verzi) */
  const ZNAK = {
    '-': ['......', '......', '......', '......', 'KKKK..', 'KKKK..'],
    '0': ['KKKKKK', 'KKKKKK', 'KK..KK', 'KK..KK', 'KK..KK', 'KK..KK', 'KK..KK', 'KK..KK', 'KKKKKK', 'KKKKKK'],
    '1': ['..KK..', '..KK..', 'KKKK..', 'KKKK..', '..KK..', '..KK..', '..KK..', '..KK..', '..KK..', '..KK..'],
    '2': ['KKKKKK', 'KKKKKK', '....KK', '....KK', 'KKKKKK', 'KKKKKK', 'KK....', 'KK....', 'KKKKKK', 'KKKKKK'],
    '3': ['KKKKKK', 'KKKKKK', '....KK', '....KK', '..KKKK', '..KKKK', '....KK', '....KK', 'KKKKKK', 'KKKKKK'],
    '4': ['KK..KK', 'KK..KK', 'KK..KK', 'KK..KK', 'KKKKKK', 'KKKKKK', '....KK', '....KK', '....KK', '....KK'],
    '5': ['KKKKKK', 'KKKKKK', 'KK....', 'KK....', 'KKKKKK', 'KKKKKK', '....KK', '....KK', 'KKKKKK', 'KKKKKK'],
    '6': ['KKKKKK', 'KKKKKK', 'KK....', 'KK....', 'KKKKKK', 'KKKKKK', 'KK..KK', 'KK..KK', 'KKKKKK', 'KKKKKK'],
    '7': ['KKKKKK', 'KKKKKK', '....KK', '....KK', '..KK..', '..KK..', '..KK..', '..KK..', '..KK..', '..KK..'],
    ',': ['KK', 'KK', '.K', 'K.'],
    x: ['KK..KK', 'KK..KK', '.KKKK.', '..KK..', '..KK..', '.KKKK.', 'KK..KK', 'KK..KK']
  };
  const ZNAK2 = ['KKKKKK', 'KKKKKK', '....KK', 'KKKKKK', 'KKKKKK', 'KK....', 'KKKKKK', 'KKKKKK'];      // malá dvojka = mocnina
  const znak = (g, x, y, co, barva) => g.px(x, y, ZNAK[co].map(r => r.replace(/K/g, barva || 'K')));

  const SADY = {};      // ročník → { mise: { pal, kresli(g, d), lo } }
  /* lo = [[x, y, řádky], …] na mřížce 18 × 24; `lo1` = totéž navíc pro druhý snímek */
  function sestav(b) {
    const hd = [], grids = [];
    for (const d of [0, 1]) {
      const p = new Platno(); b.kresli(p, d); const h = p.uzavri().radky();
      const l = zhrub(h).map(r => [...r]);
      for (const [x, y, radky] of (b.lo || []).concat(d ? b.lo1 || [] : []))
        radky.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') l[y + j][x + i] = c; }));
      hd.push(h); grids.push(l.map(r => r.join('')));
    }
    return { hd, grids };
  }
  /* tři mapy mise → kresba se stejnou stavbou, jakou mají `bosses` ve světech; kreslí se až při prvním čtení */
  function svet(rocnik) {
    const sada = SADY[rocnik] || {}, grids = {}, hd = {}, pals = {}, hotove = {};
    const h = m => hotove[m] || (hotove[m] = sestav(sada[m]));
    for (const m of Object.keys(sada)) {
      pals[m] = sada[m].pal;
      Object.defineProperty(grids, m, { enumerable: true, get: () => h(m).grids });
      Object.defineProperty(hd, m, { enumerable: true, get: () => h(m).hd });
    }
    return { grids, hd, pals };
  }

  window.RPGBossove = { Platno, zhrub, sestav, svet, krystal, znak, ZNAK2, zr: p => p.map(([x, y]) => [W - 1 - x, y]),       // zrcadlení bodů pro pravou stranu
    /* `po(g)` = dokončení společné všem kresbám ročníku */
    pridej: (rocnik, sada, po) => {
      if (po) for (const m in sada) { const kresli = sada[m].kresli; sada[m].kresli = (g, d) => { kresli(g, d); po(g); }; }
      SADY[rocnik] = sada;
    }, sada: rocnik => SADY[rocnik] || null };
})();
