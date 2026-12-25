/* Převod jednoho hladkého obrázku (SVG 64 × 64) do pixelové mřížky 32 × 32, jakou kreslí `projects/rpg-ikony.js`. Vojta 25. 12. 2026: „Převést vše do pixelů“.
   Takhle vznikl první tvar 49 oblastí, 49 artefaktů a 32 medailonů; vektorové předlohy jsou v historii gitu (commit 9c353bb). Od té doby je originál MŘÍŽKA
   v modulu a opravuje se rovnou tam. Převodník je tu pro další kresbu: dá první tvar, který se pak musí dokreslit rukou — sám rozbije písmo,
   číslice, tenké čáry a malé hvězdičky (z první várky se rukou opravovalo 33 ze 130 kreseb).

   1. obrázek se vykreslí 16× jemněji a každé políčko mřížky dostane NEJČASTĚJŠÍ barvu (ne průměr — ten dělá mlhu);
      tmavý obrys má přednost, když zabírá aspoň 42 % políčka, jinak by se tenká čára rozpadla,
   2. políčko na okraji tvaru je vždycky obrys, takže silueta je celá (volně letící jiskry bez obrysu zůstanou, jak jsou),
   3. barvy se slijí na nejvýš 15: nejdřív ty nejpodobnější, vážené počtem políček (z přechodů zbydou 2–3 rovné stupně).

   node tools/pixeluj.cjs obrazek.svg [klíč]     … vypíše zápis pro modul; prohlídka pak `node tools/ikony-velke.cjs`, každý zvlášť na ≥ 400 px   */
'use strict';
const fs = require('fs'), { chromium } = require('playwright');
const N = 32, K = 16, BAREV = 15, ZNAKY = 'abcdefghijklmnopqrstuvwxyz';

/* běží v prohlížeči: SVG text → { barvy: ['rrggbb'…], radky: ['..ab..'…] } */
async function naMrizku({ svg, N, K, BAREV, ZNAKY }) {
  // barva obrysu = nejčastější ze stroke="#…" v kresbě; „tmavé“ je jen to, co je jí opravdu blízko (tmavá výplň obrys není)
  const st = {}; for (const m of svg.matchAll(/stroke="#([0-9a-f]{6})"/g)) st[m[1]] = (st[m[1]] || 0) + 1; const oh = Object.keys(st).filter(h => parseInt(h.slice(0, 2), 16) + parseInt(h.slice(2, 4), 16) + parseInt(h.slice(4), 16) < 110).sort((a, b) => st[b] - st[a])[0] || '120d1c', OB = [0, 2, 4].map(i => parseInt(oh.slice(i, i + 2), 16));
  const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/width="64" height="64"/, `width="${N * K}" height="${N * K}"`)); await im.decode();
  const c = document.createElement('canvas'); c.width = c.height = N * K; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, N * K, N * K); const D = x.getImageData(0, 0, N * K, N * K).data;
  const P = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const m = new Map(); let pl = 0, tm = [0, 0, 0, 0];
    for (let b = 0; b < K; b++) for (let a = 0; a < K; a++) { const q = ((j * K + b) * N * K + i * K + a) * 4; if (D[q + 3] < 128) continue; pl++; const r = D[q], g = D[q + 1], B = D[q + 2];
      if (Math.abs(r - OB[0]) + Math.abs(g - OB[1]) + Math.abs(B - OB[2]) < 26) { tm[0]++; tm[1] += r; tm[2] += g; tm[3] += B; continue; }
      const k = (r / 24 | 0) << 16 | (g / 24 | 0) << 8 | (B / 24 | 0), e = m.get(k) || [0, 0, 0, 0]; e[0]++; e[1] += r; e[2] += g; e[3] += B; m.set(k, e); }
    if (pl < K * K / 2) { P.push(null); continue; }
    let v; if (tm[0] >= pl * .42 || !m.size) v = [tm[1] / tm[0], tm[2] / tm[0], tm[3] / tm[0], 1]; else { let n = null; for (const e of m.values()) if (!n || e[0] > n[0]) n = e; v = [n[1] / n[0], n[2] / n[0], n[3] / n[0], 0]; }
    P.push(v); }
  const O = [...OB, 1];
  // souvislé části: část, ve které není žádný obrys, je jiskra nebo hvězdička a obrys nedostane
  const cast = new Int16Array(N * N).fill(-1), maObrys = []; let pocet = 0;
  for (let s = 0; s < N * N; s++) if (P[s] && cast[s] < 0) { const f = [s]; cast[s] = pocet; let t = false; while (f.length) { const q = f.pop(); if (P[q][3]) t = true; const X = q % N, Y = q / N | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = X + dx, b = Y + dy; if (a < 0 || b < 0 || a >= N || b >= N) continue; const w = b * N + a; if (P[w] && cast[w] < 0) { cast[w] = pocet; f.push(w); } } } maObrys.push(t); pocet++; }
  // jiskra bez obrysu o 2–3 políčkách je v mřížce čárka, ne hvězdička → zbude jeden bod
  maObrys.forEach((t, i) => { if (t) return; const c = []; cast.forEach((v, q) => { if (v === i) c.push(q); }); if (c.length > 1 && c.length < 4) c.slice(1).forEach(q => { P[q] = null; cast[q] = -1; }); });
  // jiskra s obrysem: z cípů zbyl jen černý křížek → pryč s obrysem a z barvy je pravidelné plus
  { const vel = maObrys.map(() => []); cast.forEach((v, q) => { if (v >= 0) vel[v].push(q); }); const hl = vel.reduce((a, b) => Math.max(a, b.length), 0);
    vel.forEach((c, i) => { const ba = c.filter(q => P[q] && !P[q][3]); if (!maObrys[i] || !ba.length || c.length === hl || c.length > 22 || ba.length > 6) return; const v = P[ba[0]].slice(), sx = Math.round(c.reduce((a, q) => a + q % N, 0) / c.length), sy = Math.round(c.reduce((a, q) => a + (q / N | 0), 0) / c.length);
      c.forEach(q => { P[q] = null; cast[q] = -1; }); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = sx + dx, b = sy + dy; if (a >= 0 && b >= 0 && a < N && b < N) { P[b * N + a] = v.slice(); cast[b * N + a] = i; } } maObrys[i] = false; }); }
  const kraj = q => { const X = q % N, Y = q / N | 0; return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const a = X + dx, b = Y + dy; return a >= 0 && b >= 0 && a < N && b < N && !P[b * N + a]; }); };
  const okraj = []; for (let q = 0; q < N * N; q++) if (P[q] && !P[q][3] && maObrys[cast[q]] && kraj(q)) okraj.push(q); okraj.forEach(q => { P[q] = O.slice(); });
  // slití barev: vždy nejbližší dvojice (vzdálenost podle vnímání × menší z počtů)
  let B = []; const kde = new Array(N * N).fill(-1);
  P.forEach((v, q) => { if (!v) return; if (v[3]) v = O; let i = B.findIndex(b => Math.abs(b.c[0] - v[0]) + Math.abs(b.c[1] - v[1]) + Math.abs(b.c[2] - v[2]) < 6); if (i < 0) { i = B.length; B.push({ c: v.slice(0, 3), n: 0, t: v[3] }); } B[i].n++; kde[q] = i; });
  const vzd = (a, b) => { const r = (a[0] + b[0]) / 2, d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; return Math.sqrt((2 + r / 256) * d[0] * d[0] + 4 * d[1] * d[1] + (2 + (255 - r) / 256) * d[2] * d[2]); };
  const kam = B.map((_, i) => i);
  for (;;) { const zive = B.map((b, i) => i).filter(i => B[i].n > 0); let nej = null; for (let a = 0; a < zive.length; a++) for (let b = a + 1; b < zive.length; b++) { const x1 = B[zive[a]], x2 = B[zive[b]]; if (x1.t !== x2.t) continue; const v = vzd(x1.c, x2.c), w = v * Math.sqrt(Math.min(x1.n, x2.n)); if (!nej || w < nej[0]) nej = [w, zive[a], zive[b], v]; }
    if (!nej || (zive.length <= BAREV && nej[3] > 34)) break; let [, a, b] = nej; if (B[b].n > B[a].n) [a, b] = [b, a]; const s = B[a].n + B[b].n; B[a].c = B[a].c.map((h, i) => (h * B[a].n + B[b].c[i] * B[b].n) / s); B[a].n = s; B[b].n = 0; for (let i = 0; i < kam.length; i++) if (kam[i] === b) kam[i] = a; }
  const zive = [...new Set(kde.filter(i => i >= 0).map(i => kam[i]))].sort((a, b) => B[b].t - B[a].t || B[b].n - B[a].n), h = v => Math.round(v).toString(16).padStart(2, '0');
  const radky = []; for (let j = 0; j < N; j++) { let r = ''; for (let i = 0; i < N; i++) { const k = kde[j * N + i]; r += k < 0 ? '.' : ZNAKY[zive.indexOf(kam[k])]; } radky.push(r); }
  return { barvy: zive.map(i => B[i].c.map(h).join('')), radky };
}
module.exports = { naMrizku, N, K, BAREV, ZNAKY };
if (require.main === module) (async () => {
  const [soubor, klic = 'klic'] = process.argv.slice(2); if (!soubor) { console.error('Použití: node tools/pixeluj.cjs obrazek.svg [klíč]'); process.exit(2); }
  let svg = fs.readFileSync(soubor, 'utf8').replace(/ xmlns="[^"]*"/, ''); if (!/width="64" height="64"/.test(svg)) svg = svg.replace('<svg', '<svg width="64" height="64"');
  const b = await chromium.launch(), p = await b.newPage(), o = await p.evaluate(naMrizku, { svg, N, K, BAREV, ZNAKY }); await b.close();
  console.log(`    '${klic}': ['${o.barvy.join(' ')}', [\n${o.radky.map(r => `      '${r}'`).join(',\n')}]]`);
})();
