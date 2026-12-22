/* hrdina-mer.cjs — společné měřidlo „hrdina na podiu“ (rpg-mapa-hrdina, rpg-hrdina-ramy): kde v plátně SKUTEČNĚ stojí silueta hrdiny
   a přebarvuje ji rám?

   NEZÁVISÍ na modulu rámů. Silueta se vykreslí z toho, co hrdinu kreslí (sprite hry `RPGSprites<N>.drawHeroOn`, v hubu mřížka
   `RPGHeroPortrait`) na velké plátno bez ořezu, a její NEPRŮHLEDNÉ pixely se hledají na plátně podia přesnou shodou barvy (hrdina se
   kreslí poslední, takže se musí shodovat přesně; nenalezen nebo nalezen víckrát = vada). Výsledek:
     • `najdi`    — kde silueta je a kolik px zbývá do čtyř okrajů plátna (uříznutá hlava = silueta se na plátně nenajde celá),
     • `prekryv`  — kolik pixelů siluety rám (okraj, záře, jiskry) změnil o víc než `tol` úrovní: snímek plátna s rámem a bez něj, porovnává
                    se jen to, co patří hrdinovi.

   Proč CELÁ silueta (tests/KONTROLY.md D55): měření v #368 mělo masku jen z 24řádkového výřezu, ke kterému `drawHeroOn` kotví sprite
   chodidly, a horní 4 řádky hlavy (silueta má 28 řádků) nevidělo — hlava byla 4 px od horního okraje plátna v záři rámu (12–256 pixelů
   hlavy přebarvených až o 55 úrovní). Měřidlo, které ví, kde hrdina stojí jen z jeho vlastního popisu, tu vadu schová.

   Použití:  const HM = require('./hrdina-mer.cjs');
             await HM.nainstaluj(page);                                       // po každém načtení stránky
             const m = await HM.najdi(page, '#map-hrdina-cv', { zdroj: 'hra', g: 9, S: 4 });
             const p = await HM.prekryv(page, '#pr-avatar', { zdroj: 'hra', g: 9, S: 4 }, 5);
   `o.zdroj` je 'hra' (sprite hry `g`, 3–9) nebo 'hub' (mřížka avataru, `o.skin` = klíč skinu z peněženky nebo null). `o.S` = měřítko podia. */
'use strict';

const PRELUDE = `
window.__hm = (function () {
  /* silueta v měřítku S na velkém plátně: nic se neuřízne (silueta je nejvýš 20 × 29 čtverců a drawHeroOn ji může vynést 4 řádky nad y) */
  function silueta(zdroj, g, S, skin) {
    const OX = 8 * S, OY = 12 * S, W = 40 * S, H = 60 * S;
    const m = document.createElement('canvas'); m.width = W; m.height = H;
    const x = m.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false;
    if (zdroj === 'hra') {
      const sp = window['RPGSprites' + g];
      if (!sp || typeof sp.drawHeroOn !== 'function') return null;
      sp.drawHeroOn(x, OX, OY, S, 0, false);
    } else {
      const P = window.RPGHeroPortrait; if (!P) return null;
      const gr = P.grid('avatar'), pal = P.palette('avatar', skin || null);
      gr.forEach((row, r) => { for (let c = 0; c < row.length; c++) { const ch = row[c]; if (ch === '.') continue; x.fillStyle = pal[ch] || '#f0f'; x.fillRect(OX + c * S, OY + r * S, S, S); } });
    }
    const d = x.getImageData(0, 0, W, H).data; const op = [];
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let i = 0; i < W * H; i++) {
      const a = d[i * 4 + 3]; if (a === 0) continue;
      const px = i % W, py = (i - px) / W; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
      if (a === 255) op.push(i);
    }
    if (!op.length) return null;
    return { W, H, d, op, bbox: [x0, x1, y0, y1], ox: OX, oy: OY };
  }
  /* rozměry siluety v řádcích a sloupcích mřížky (měřítko 1): up = o kolik řádků vyčnívá NAD kotvu y (drawHeroOn kotví chodidly 24řádkového výřezu) */
  function meritSiluetu(zdroj, g, skin) {
    const sl = silueta(zdroj, g, 1, skin); if (!sl) return null; const b = sl.bbox;
    return { up: sl.oy - b[2], rows: b[3] - b[2] + 1, x0: b[0] - sl.ox, x1: b[1] - sl.ox };
  }
  /* Shodují se pixely celého plátna sel s výřezem siluety? Výřez začíná sloupcem 0 mřížky (x) a PRVNÍM NAKRESLENÝM řádkem (y) a má velikost
     plátna (mini hrdina, hlavička hubu). Vrací počet pixelů, které se liší (RGBA na bajt), a kolik jich je nakreslených. */
  function vyrez(sel, o) {
    const cv = document.querySelector(sel); if (!cv) return { chyba: 'plátno ' + sel + ' nenalezeno' };
    const sl = silueta(o.zdroj, o.g, o.S, o.skin); if (!sl) return { chyba: 'silueta hrdiny se nevykreslila' };
    const W = cv.width, H = cv.height, cd = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
    let rozdil = 0, nakreslene = 0, polopruhledne = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const sx = sl.ox + x, sy = sl.bbox[2] + y, q = (y * W + x) * 4, uvnitr = sx < sl.W && sy < sl.H, p = uvnitr ? (sy * sl.W + sx) * 4 : -1;
      for (let k = 0; k < 4; k++) if (cd[q + k] !== (p >= 0 ? sl.d[p + k] : 0)) { rozdil++; break; }
      if (cd[q + 3] > 0) nakreslene++;
      if (cd[q + 3] > 0 && cd[q + 3] < 255) polopruhledne++;
    }
    return { rozdil, nakreslene, W, H, polopruhledne };
  }
  function najdi(sel, o) {
    const cv = document.querySelector(sel); if (!cv) return { chyba: 'plátno ' + sel + ' nenalezeno' };
    const sl = silueta(o.zdroj, o.g, o.S, o.skin); if (!sl) return { chyba: 'silueta hrdiny se nevykreslila (' + o.zdroj + ' ' + o.g + ')' };
    const W = cv.width, H = cv.height, cd = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
    const op = sl.op, f = op[0], fx = f % sl.W, fy = (f - fx) / sl.W, fr = sl.d[f * 4], fg = sl.d[f * 4 + 1], fb = sl.d[f * 4 + 2];
    const shody = [];
    for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
      const j = (cy * W + cx) * 4;
      if (cd[j] !== fr || cd[j + 1] !== fg || cd[j + 2] !== fb || cd[j + 3] !== 255) continue;
      const dx = cx - fx, dy = cy - fy; let dobre = true;
      for (let k = 0; k < op.length; k++) {
        const i = op[k], px = i % sl.W + dx, py = Math.floor(i / sl.W) + dy;
        if (px < 0 || py < 0 || px >= W || py >= H) { dobre = false; break; }
        const q = (py * W + px) * 4, p = i * 4;
        if (cd[q] !== sl.d[p] || cd[q + 1] !== sl.d[p + 1] || cd[q + 2] !== sl.d[p + 2] || cd[q + 3] !== 255) { dobre = false; break; }
      }
      if (dobre) shody.push([dx, dy]);
    }
    if (shody.length !== 1) return { nalezeno: shody.length, W, H };
    const dx = shody[0][0], dy = shody[0][1], b = sl.bbox;
    return { nalezeno: 1, dx, dy, W, H, pixelu: op.length, okraje: [b[0] + dx, b[2] + dy, W - 1 - (b[1] + dx), H - 1 - (b[3] + dy)] };
  }
  async function prekryv(aUrl, bUrl, o, nf, tol) {
    const nacti = u => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('snímek se nenačetl')); i.src = u; });
    const [A, B] = await Promise.all([nacti(aUrl), nacti(bUrl)]);
    const cv = document.createElement('canvas'); cv.width = A.width; cv.height = A.height; const x = cv.getContext('2d', { willReadFrequently: true });
    x.drawImage(A, 0, 0); const da = x.getImageData(0, 0, cv.width, cv.height).data;
    x.clearRect(0, 0, cv.width, cv.height); x.drawImage(B, 0, 0); const db = x.getImageData(0, 0, cv.width, cv.height).data;
    const sl = silueta(o.zdroj, o.g, o.S, o.skin);
    let zmenene = 0, nejvic = 0, pixelu = 0;
    for (let i = 0; i < sl.W * sl.H; i++) {
      if (sl.d[i * 4 + 3] === 0) continue;
      const px = i % sl.W + nf.dx, py = Math.floor(i / sl.W) + nf.dy;
      if (px < 0 || py < 0 || px >= A.width || py >= A.height) continue;
      pixelu++;
      const q = (py * A.width + px) * 4;
      const dd = Math.max(Math.abs(da[q] - db[q]), Math.abs(da[q + 1] - db[q + 1]), Math.abs(da[q + 2] - db[q + 2]));
      if (dd > tol) zmenene++; if (dd > nejvic) nejvic = dd;
    }
    return { zmenene, nejvic, pixelu, sirka: A.width, vyska: A.height };
  }
  return { silueta, meritSiluetu, vyrez, najdi, prekryv };
})();`;

async function nainstaluj(pg) { await pg.addScriptTag({ content: PRELUDE }); }

const najdi = (pg, sel, o) => pg.evaluate(([s, p]) => window.__hm.najdi(s, p), [sel, o]);
const meritSiluetu = (pg, zdroj, g, skin) => pg.evaluate(([z, g2, s]) => window.__hm.meritSiluetu(z, g2, s), [zdroj, g || 0, skin || null]);
const vyrez = (pg, sel, o) => pg.evaluate(([s, p]) => window.__hm.vyrez(s, p), [sel, o]);

/* Přebarvuje rám hrdinu? Snímek plátna `sel` s rámem a bez něj (rám je sourozenec plátna v obalu `.kos-av`), porovnání jen pixelů siluety.
   Vrací { chyba } (silueta nenalezena celá), nebo { zmenene, nejvic, pixelu, okraje, css1k1, S, w, h }. Kontext musí mít deviceScaleFactor 1. */
async function prekryv(pg, sel, o, tol) {
  const nf = await najdi(pg, sel, o);
  if (nf.chyba) return { chyba: nf.chyba };
  if (nf.nalezeno !== 1) return { chyba: 'silueta se na plátně ' + sel + ' ' + (nf.nalezeno === 0 ? 'nenašla celá (uříznutá, posunutá nebo jiná než hrdina hry)' : 'našla ' + nf.nalezeno + '× (nejednoznačné)') + ' (plátno ' + nf.W + '×' + nf.H + ')' };
  const info = await pg.evaluate(s => {
    const c = document.querySelector(s), b = c.getBoundingClientRect();
    return { clip: { x: Math.round(b.left + scrollX), y: Math.round(b.top + scrollY), width: Math.round(b.width), height: Math.round(b.height) }, css: [b.width, b.height], cw: c.width, ch: c.height, ram: !!c.parentNode.querySelector('canvas.kos-frame') };
  }, sel);
  const prepni = v => pg.evaluate(([s, v]) => { const f = document.querySelector(s).parentNode.querySelector('canvas.kos-frame'); if (f) f.style.visibility = v; }, [sel, v]);
  await prepni('visible');
  const a = await pg.screenshot({ clip: info.clip, fullPage: true });
  await prepni('hidden');
  const b = await pg.screenshot({ clip: info.clip, fullPage: true });
  await prepni('visible');
  const r = await pg.evaluate(([aU, bU, p, n, t]) => window.__hm.prekryv(aU, bU, p, n, t), ['data:image/png;base64,' + a.toString('base64'), 'data:image/png;base64,' + b.toString('base64'), o, nf, tol]);
  return Object.assign(r, { okraje: nf.okraje, S: o.S, w: info.cw, h: info.ch, ram: info.ram, css1k1: Math.abs(info.css[0] - info.cw) < 0.01 && Math.abs(info.css[1] - info.ch) < 0.01 });
}

module.exports = { nainstaluj, najdi, prekryv, meritSiluetu, vyrez, PRELUDE };
