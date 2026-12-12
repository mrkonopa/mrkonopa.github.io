/* Sdílené měřidlo kontrastu textu nad pozadím tématu z obchodu (RPGTemata.frame) — jedno místo pro hry (`rpg-temata-hry`) i hub
   (`rpg-temata-hub`). `MER` se serializuje do stránky (`page.evaluate(MER, { key, casy })`), proto nesmí sahat na nic mimo stránku.
   Pro každý viditelný text složí barvu pozadí (průhledné vrstvy rodičů přes pixely pozadí tématu v `casy` ms pohybu; z pozadí
   se bere 75. a 25. percentil jasu v obdélníku textu, takže jedna vločka text neshodí, ale trvale světlá plocha ano) a vrátí
   kontrast; text na plném pozadí panelu se hlásí zvlášť (`plny`). */
'use strict';
const CASY = [0, 700, 1900, 3100, 4200, 5600, 7000, 8300, 9700, 12000, 15000, 21000];

/* ── měření ve stránce: kontrast každého textu proti pozadí tématu ── */
const MER = ({ key, casy }) => {
  const parse = c => { const m = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/.exec(c || ''); return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] } : null; };
  const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const pomer = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
  const over = (v, s) => ({ r: v.r * v.a + s.r * (1 - v.a), g: v.g * v.a + s.g * (1 - v.a), b: v.b * v.a + s.b * (1 - v.a), a: 1 });
  const PX = innerWidth < 600 ? 4 : 6, Wl = Math.ceil(innerWidth / PX), Hl = Math.ceil(innerHeight / PX);
  let fr = null;
  if (key) {
    window.__ENV = window.__ENV || {};
    const ck = key + '@' + Wl + 'x' + Hl;
    fr = window.__ENV[ck];
    if (!fr) {
      fr = [];
      const cv = document.createElement('canvas'); cv.width = Wl; cv.height = Hl;
      const c = cv.getContext('2d', { willReadFrequently: true });
      for (const t of casy) { c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, Wl, Hl); RPGTemata.frame(c, key, t, Wl, Hl); fr.push(c.getImageData(0, 0, Wl, Hl).data); }
      window.__ENV[ck] = fr;
    }
  }
  const bodyBg = parse(getComputedStyle(document.body).backgroundColor) || { r: 0, g: 0, b: 0, a: 1 };
  const sig = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '');
  const out = { mereno: 0, plny: 0, nejiste: 0, mimo: 0, prvky: {} };
  for (const el of document.querySelectorAll('body *')) {
    const txt = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
    if (!txt) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    let pruh = 1, p = el;
    while (p && p !== document.documentElement) { pruh *= parseFloat(getComputedStyle(p).opacity || '1'); p = p.parentElement; }
    if (pruh < 0.15) continue;
    if (el.closest('canvas,svg,script,style')) continue;
    const fg0 = parse(cs.color); if (!fg0) continue;
    const layers = []; let plny = false, obr = false; p = el;
    while (p && p !== document.body) {
      const c2 = getComputedStyle(p);
      if (c2.backgroundImage !== 'none') { obr = true; break; }
      const b = parse(c2.backgroundColor);
      if (b && b.a > 0) { layers.push(b); if (b.a >= 0.99) { plny = true; break; } }
      p = p.parentElement;
    }
    if (obr) { out.nejiste++; continue; }
    const fs = parseFloat(cs.fontSize), velky = fs >= 24 || (fs >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
    const slozit = pix => { let res = pix; for (let i = layers.length - 1; i >= 0; i--) res = over(layers[i], res); return fg0.a < 1 ? { fg: over(fg0, res), bg: res } : { fg: fg0, bg: res }; };
    const kand = [];
    if (plny || !key) kand.push({ r: bodyBg.r, g: bodyBg.g, b: bodyBg.b, a: 1 });
    else {
      let top = r.top, mimo = false;
      if (r.bottom <= 0 || r.top >= innerHeight) { top = ((r.top % innerHeight) + innerHeight) % innerHeight; mimo = true; }
      const x0 = Math.max(0, Math.floor(r.left / PX)), x1 = Math.min(Wl - 1, Math.ceil((r.left + r.width) / PX));
      const y0 = Math.max(0, Math.floor(top / PX)), y1 = Math.min(Hl - 1, Math.ceil((top + r.height) / PX));
      if (x1 < x0 || y1 < y0) { out.mimo++; continue; }
      if (mimo) out.mimo++;
      const sn = [];
      for (const d of fr) {
        let R = 0, G = 0, B = 0, n = 0;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (y * Wl + x) * 4; R += d[i]; G += d[i + 1]; B += d[i + 2]; n++; }
        const cc = { r: R / n, g: G / n, b: B / n, a: 1 };
        sn.push([lum(cc), cc]);
      }
      sn.sort((u, v) => u[0] - v[0]);
      const hi = sn[Math.floor(0.75 * (sn.length - 1))], lo = sn[Math.floor(0.25 * (sn.length - 1))];
      kand.push(hi[1], lo[1]);
    }
    let c = Infinity;
    for (const k of kand) { const s = slozit(k); c = Math.min(c, pomer(s.fg, s.bg)); }
    if (plny) out.plny++; else out.mereno++;
    out.prvky[sig(el) + '|' + txt.slice(0, 24)] = { c: +c.toFixed(2), velky, plny };
  }
  return out;
};

module.exports = { MER, CASY };
