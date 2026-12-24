/* Měřidlo sady barevných obrázků RPG (`RPGIkony` = oblasti, `RPGArtefakty` = odměny za oblast). Jedno místo pro `rpg-ikony` a `rpg-artefakty`.
   Vrací { chyby, pocet, barvy, nejbliz, stinu, okraj, cizi }: platné SVG, žádné NaN ani písmo, každý odkaz na přechod má cíl ve stejném obrázku,
   dvě vykreslení nemají společné id, nic mimo plátno (z pixelů i s obrysem), každý poloprůhledný stín a odlesk je uvnitř ořezu tvarem.
   ⚠️ Jestli kresba dává SMYSL, měřidlo nepozná: `tools/ikony-velke.cjs`, každou zvlášť na ≥ 400 px. */
'use strict';
async function merSadu(p, sada, klice) {
  return p.evaluate(async ({ sada, klice }) => {
    const o = { chyby: [], pocet: 0, barvy: 99, nejbliz: [9, ''], stinu: 0, okraj: 99 }, K = window[sada], px = {}, c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d', { willReadFrequently: true });
    for (const k of klice) { const [g, a] = k.split('-').map(Number), s = K.svg(g, a, 64), s2 = K.svg(g, a, 64); if (!s) { o.chyby.push(k + ': chybí'); continue; } o.pocet++;
      if (/NaN|undefined|<text/.test(s)) o.chyby.push(k + ': NaN, undefined nebo písmo');
      const d = new DOMParser().parseFromString(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml'); if (d.querySelector('parsererror')) { o.chyby.push(k + ': neplatné SVG'); continue; }
      const ids = t => [...t.matchAll(/ id="([^"]+)"/g)].map(m => m[1]), i1 = ids(s), i2 = ids(s2);
      if (new Set(i1).size !== i1.length || i1.some(i => i2.includes(i))) o.chyby.push(k + ': id se opakují');
      for (const m of s.matchAll(/url\(#([^)]+)\)/g)) if (!i1.includes(m[1])) o.chyby.push(k + ': odkaz ' + m[1] + ' nemá cíl');
      o.barvy = Math.min(o.barvy, new Set(s.match(/#[0-9a-f]{3,6}\b/gi)).size);
      const st = [...d.querySelectorAll('[opacity]')], vol = st.filter(e => !e.closest('g[clip-path]')).length; o.stinu += st.length; if (vol) o.chyby.push(k + ': ' + vol + '× stín nebo odlesk bez ořezu tvarem');
      const bod = async (sv, r) => { const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(sv.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); await im.decode(); c.width = c.height = r; x.drawImage(im, 0, 0, r, r); return x.getImageData(0, 0, r, r).data; };
      const D = await bod(s.replace('viewBox="0 0 64 64"', 'viewBox="-8 -8 80 80"'), 320); let ven = 0;   // 4 body na jednotku, plátno je 32…287
      for (let i = 3; i < D.length; i += 4) if (D[i] > 40) { const q = (i - 3) / 4, m = Math.min(q % 320, 319 - q % 320, q / 320 | 0, 319 - (q / 320 | 0)) - 32; o.okraj = Math.min(o.okraj, m); if (m < 0) ven++; }
      if (ven) o.chyby.push(k + ': ' + ven + ' bodů mimo plátno');
      px[k] = await bod(s, 32); }
    const ks = Object.keys(px);
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const A = px[ks[i]], B = px[ks[j]]; let z = 0; for (let q = 0; q < A.length; q += 4) if (Math.abs(A[q] - B[q]) + Math.abs(A[q + 1] - B[q + 1]) + Math.abs(A[q + 2] - B[q + 2]) + Math.abs(A[q + 3] - B[q + 3]) > 90) z++; const p = z / 1024; if (p < o.nejbliz[0]) o.nejbliz = [p, ks[i] + ' × ' + ks[j]]; }
    const [g1, a1] = klice[0].split('-');
    o.cizi = [K.svg(2, 1, 64), K.svg(6, 8, 64), K.svg('constructor', '', 64), K.svg(null, null, 9)].every(v => v === '') && K.svg(g1, a1, '"><b>').includes('width="64"');
    return o; }, { sada, klice });
}
module.exports = { merSadu };
