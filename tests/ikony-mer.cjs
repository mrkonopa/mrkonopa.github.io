/* Měřidlo sad pixelových obrázků RPG (`RPGIkony` = oblasti, `RPGArtefakty` = odměny za oblast, `RPGOdznaky` = medailony). Jedno místo pro tři testy.
   Od 25. 12. 2026 jsou kresby mřížky 32 × 32 (Vojta: „Převést vše do pixelů“); dřív to byly hladké vektory a měřidlo hlídalo ořez stínů.

   zdroj(text)              … mřížky přímo ze souboru: 32 řádků po 32 znacích, každé písmeno má barvu, každá barva je použitá a jen jednou
                              (písmeno bez barvy by malíř tiše vynechal a v kresbě by byla díra)
   merSadu(p, sada, klice)  … to, co opravdu vyjde na obrazovku: jen plné čtverečky bez přechodů, písma a průhlednosti, celé souřadnice uvnitř plátna,
                              po vykreslení 1 : 1 přesně tolik různých barev, kolik jich kresba má (rozmazaný okraj by jich přidal), nejpodobnější dvojice
   bodyCele(p)              … velikost obrázku je celý počet bodů displeje na bod kresby, i na 125 % a 300 % (jinak jsou body nestejně velké)
   ⚠️ Jestli kresba dává SMYSL, měřidlo nepozná: `tools/ikony-velke.cjs`, každou zvlášť na ≥ 400 px. */
'use strict';
function zdroj(text) {
  const chyby = [], klice = [], mrizky = {};
  for (const [, k, barvy, telo] of text.matchAll(/^ {4}'?([a-z0-9-]+)'?: \['([^']*)', \[\n([^\]]*)\]\]/gm)) { klice.push(k); const b = barvy.split(' '), r = [...telo.matchAll(/'([^']*)'/g)].map(m => m[1]); mrizky[k] = [b, r];
    if (r.length !== 32 || r.some(x => x.length !== 32)) chyby.push(`${k}: ${r.length} řádků, délky ${[...new Set(r.map(x => x.length))].join('/')}`);
    if (b.some(x => !/^[0-9a-f]{6}$/.test(x)) || new Set(b).size !== b.length) chyby.push(k + ': barva dvakrát nebo ne šest číslic');
    const pouzite = new Set(r.join('').replace(/\./g, '')); for (const z of pouzite) if (!(z >= 'a' && z <= 'z') || z.charCodeAt(0) - 97 >= b.length) chyby.push(k + ': znak „' + z + '“ nemá barvu');
    if (pouzite.size < b.length) chyby.push(k + ': ' + (b.length - pouzite.size) + ' barev bez použití'); }
  return { chyby, klice, mrizky };
}
async function merSadu(p, sada, klice) {
  return p.evaluate(async ({ sada, klice }) => {
    const o = { chyby: [], pocet: 0, barvy: 99, nejvic: 0, nejbliz: [9, ''], bodu: 0, nejmin: 1e9, cizi: false }, K = window[sada], px = {}, c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d', { willReadFrequently: true });
    for (const k of klice) { const [g, a] = k.split('-').map(Number), s = K.svg(g, a, 64); if (!s) { o.chyby.push(k + ': chybí'); continue; } o.pocet++;
      if (/NaN|undefined/.test(s)) o.chyby.push(k + ': NaN nebo undefined');
      const d = new DOMParser().parseFromString(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml'); if (d.querySelector('parsererror')) { o.chyby.push(k + ': neplatné SVG'); continue; }
      const cesty = [...d.documentElement.children], bar = new Set();
      if (d.documentElement.getAttribute('shape-rendering') !== 'crispEdges' || d.documentElement.getAttribute('viewBox') !== '0 0 32 32') o.chyby.push(k + ': chybí crispEdges nebo plátno 32 × 32');
      const poli = new Uint8Array(1024); let ven = 0, dvakrat = 0;
      for (const e of cesty) { if (e.tagName !== 'path' || e.getAttributeNames().sort().join() !== 'd,fill' || !/^#[0-9a-f]{6}$/.test(e.getAttribute('fill'))) { o.chyby.push(k + ': jiný prvek než plné čtverečky (' + e.tagName + ' ' + e.getAttributeNames().join(' ') + ')'); break; }
        bar.add(e.getAttribute('fill')); const D = e.getAttribute('d'); if (D.replace(/M\d+ \d+h(\d+)v1h-\1z/g, '') !== '') { o.chyby.push(k + ': cesta není z celých čtverečků'); break; }
        for (const m of D.matchAll(/M(\d+) (\d+)h(\d+)/g)) for (let i = 0; i < +m[3]; i++) { const X = +m[1] + i, Y = +m[2]; if (X > 31 || Y > 31) { ven++; continue; } if (poli[Y * 32 + X]++) dvakrat++; } }
      if (ven) o.chyby.push(k + ': ' + ven + ' bodů mimo plátno'); if (dvakrat) o.chyby.push(k + ': ' + dvakrat + ' bodů přes sebe');
      const plnych = poli.reduce((n, v) => n + (v ? 1 : 0), 0); o.bodu += plnych; o.nejmin = Math.min(o.nejmin, plnych); o.barvy = Math.min(o.barvy, bar.size); o.nejvic = Math.max(o.nejvic, bar.size);
      const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/width="[^"]*" height="[^"]*"/, 'width="32" height="32"')); await im.decode(); x.clearRect(0, 0, 32, 32); x.drawImage(im, 0, 0, 32, 32); const D = x.getImageData(0, 0, 32, 32).data;
      const vid = new Set(); let mlha = 0, jinak = 0; for (let q = 0; q < 1024; q++) { const al = D[q * 4 + 3]; if (al && al < 255) mlha++; if (!!al !== !!poli[q]) jinak++; if (al === 255) vid.add('#' + [0, 1, 2].map(i => D[q * 4 + i].toString(16).padStart(2, '0')).join('')); }
      if (mlha || jinak || vid.size !== bar.size) o.chyby.push(`${k}: vykresleno rozmazaně (${mlha} poloprůhledných, ${jinak} jinde, ${vid.size}/${bar.size} barev)`);
      px[k] = D; }
    const ks = Object.keys(px);
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const A = px[ks[i]], B = px[ks[j]]; let z = 0, sj = 0; for (let q = 0; q < A.length; q += 4) { if (A[q + 3] || B[q + 3]) sj++; if (Math.abs(A[q] - B[q]) + Math.abs(A[q + 1] - B[q + 1]) + Math.abs(A[q + 2] - B[q + 2]) + Math.abs(A[q + 3] - B[q + 3]) > 90) z++; } const p = z / sj;   // podíl ze sjednocení obou kreseb; z celého plátna by dvě malé kresby vyšly podobné kvůli prázdnu okolo
       if (p < o.nejbliz[0]) o.nejbliz = [p, ks[i] + ' × ' + ks[j]]; }
    const [g1, a1] = klice[0].split('-').map(Number);
    o.cizi = [K.svg(2, 1, 64), K.svg(6, 99, 64), K.svg('constructor', '', 64), K.svg(null, null, 9)].every(v => v === '') && K.svg(g1, a1, '"><b>') === K.svg(g1, a1, 64);
    return o; }, { sada, klice });
}
/* Velikosti: pro každou hustotu displeje a každou žádanou velikost musí vyjít celý počet bodů displeje na bod kresby a výsledek smí být nejvýš o půl kroku jinde. */
async function bodyCele(b, url, skript) {
  const vady = []; let n = 0;
  for (const dpr of [1, 1.25, 1.5, 1.75, 2, 2.625, 3]) { const c = await b.newContext({ deviceScaleFactor: dpr }), p = await c.newPage(); await p.goto(url); await p.addScriptTag({ url: skript });
    const r = await p.evaluate(() => ({ d: devicePixelRatio, bod: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bod')), v: [32, 48, 64, 96, 480].map(x => [x, RPGIkony.velikost(x), +/width="([\d.]+)"/.exec(RPGIkony.svg(6, 2, x))[1]]) })); await c.close();
    if (Math.abs(r.bod * r.d - 32) > .01) vady.push(`${dpr}×: --bod ${r.bod}`);
    for (const [chci, v, w] of r.v) { n++; const na = w * r.d / 32; if (Math.abs(na - Math.round(na)) > .01 || Math.round(na) < 1 || Math.abs(v - w) > .01 || (Math.abs(w - chci) > 16 / r.d + .01 && na > 1.01)) vady.push(`${dpr}×: ${chci} px → ${w} px = ${na.toFixed(2)} bodu displeje`); } }
  return { n, vady };
}
/* v prohlížeči: { dpr, w } změřené kresby → je bod kresby celý počet bodů displeje a velikost do půl kroku od cíle? */
const cele = (w, dpr, cil) => { const n = w * dpr / 32; return Math.round(n) >= 1 && Math.abs(n - Math.round(n)) < .02 && Math.abs(w - cil) <= 16 / dpr + .1; };
module.exports = { merSadu, zdroj, bodyCele, cele };
