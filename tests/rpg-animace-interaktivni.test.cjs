/* rpg-animace-interaktivni.test.cjs — vlastní interaktivní animace v teorii 8. ročníku
   (projects/rpg-animace.js: Pythagorova věta, Thaletova kružnice). Node + Playwright.

   CO SE HLÍDÁ A PROČ ZVLÁŠŤ:
   1) GEOMETRIE (Node, bez prohlížeče): plochy čtverců = a², b², c²; při přeskládání čtyři trojúhelníky
      a zbytek pokrývají velký čtverec BEZ děr a překryvů (vzorkováním) při t = 0 a 1 (uprostřed pohybu se kusy smějí míjet, ale zůstávají uvnitř a stejně velké); úhel nad
      průměrem je 90° a uvnitř/vně kružnice na správnou stranu. Kdyby se kresba rozešla s větou,
      kterou učí, žák by se naučil nesmysl — a žádný jiný test to neuvidí.
   2) SKUTEČNÁ HRA: tlačítka, posuvníky, tažení myší, klávesy, přehrání; čte se, co je v DOM (plochy
      z bodů vykreslených polygonů, ne z objektu v modulu).
   3) ROZVRŽENÍ: žádné vodorovné přetečení, text v SVG po zmenšení ≥ 12 px, žádný text mimo plátno ani
      přes jiný text, a to pro VŠECH 64 dvojic (a, b) a obě kreslení.
   Mise bez interaktivity (1-1) nic nedostane. */
const fs = require('fs'), path = require('path'), http = require('http');
const R = path.join(__dirname, '..');
const { chromium } = require('playwright');
const G = require('../projects/rpg-animace.js')._geo;
let ok = 0, bad = 0;
const t = (c, m) => { if (c) ok++; else { bad++; console.log('  ❌ ' + m); } };
const blizko = (x, y, e) => Math.abs(x - y) <= (e || 1e-9);
const rel = (x, y) => Math.abs(x / y - 1) < 2e-3; // měřítko se do atributu zapisuje na 3 místa, plocha z bodů na 0,1 px

// ── 1) geometrie ──
const vnitr = (P, x, y) => { // bod uvnitř konvexního mnohoúhelníku (libovolné orientace)
  let z = 0, n = 0;
  for (let i = 0; i < P.length; i++) {
    const p = P[i], q = P[(i + 1) % P.length], c = (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    if (Math.abs(c) < 1e-9) return 0.5; // na hraně: nepočítá se
    if (c > 0) z++; else n++;
  }
  return (z === 0 || n === 0) ? 1 : 0;
};
for (let a = 1; a <= 8; a++) for (let b = 1; b <= 8; b++) {
  const g = G.pyth(a, b);
  t(blizko(G.plocha(g.sqA), a * a) && blizko(G.plocha(g.sqB), b * b) && blizko(G.plocha(g.sqC), a * a + b * b, 1e-9), `plochy čtverců ${a},${b}`);
  t(blizko(G.plocha([g.C, g.B, g.A]), a * b / 2), `plocha trojúhelníku ${a},${b}`);
  for (const tt of [0, 0.5, 1]) {
    const d = G.dukaz(a, b, tt), s = d.s;
    // zbytek: v t=0 čtverec c², v t=1 dva čtverce; uprostřed se nekreslí
    const tvary = d.tri.slice();
    if (tt === 0) tvary.push(d.c2); else if (tt === 1) { tvary.push(d.sqa); tvary.push(d.sqb); }
    let chyb = 0;
    const N = 30;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x = (i + 0.5) * s / N + 1e-4, y = (j + 0.5) * s / N + 2e-4; // mírný posun mimo hrany
      let kryje = 0; tvary.forEach(P => { kryje += vnitr(P, x, y) === 1 ? 1 : 0; });
      if (tt !== 0.5 && kryje !== 1) chyb++; // uprostřed pohybu se kusy smějí míjet přes sebe (jen se posouvají)
    }
    t(chyb === 0, `přeskládání ${a},${b} t=${tt}: ${chyb} bodů s dírou nebo překryvem`);
    d.tri.forEach((T, k) => t(blizko(G.plocha(T), a * b / 2) && T.every(p => p[0] >= -1e-9 && p[0] <= s + 1e-9 && p[1] >= -1e-9 && p[1] <= s + 1e-9), `trojúhelník ${k} ${a},${b} t=${tt} má jiný obsah nebo vyčnívá`));
  }
}
{ // úhel nad průměrem
  const A = [-1, 0], B = [1, 0];
  for (let k = 1; k < 360; k++) if (k !== 180) {
    const f = k * Math.PI / 180;
    t(blizko(G.uhel(A, B, [Math.cos(f), Math.sin(f)]), 90, 1e-7), `úhel na kružnici ${k}°`);
    t(G.uhel(A, B, [0.8 * Math.cos(f), 0.8 * Math.sin(f)]) > 90, `úhel uvnitř ${k}° má být > 90`);
    t(G.uhel(A, B, [1.2 * Math.cos(f), 1.2 * Math.sin(f)]) < 90, `úhel vně ${k}° má být < 90`);
  }
  t(Number.isNaN(G.uhel(A, B, A)), 'C = A: úhel není definovaný');
  t(blizko(G.uhel([1, 0], [0, 1], [0, 0]), 90, 1e-9) && blizko(G.uhel([1, 0], [1, 1], [0, 0]), 45, 1e-7) && blizko(G.uhel([1, 0], [0.5, Math.sqrt(3) / 2], [0, 0]), 60, 1e-7) && blizko(G.uhel([-1, 0], [1, 0], [0, 5]), 2 * Math.atan(0.2) * 180 / Math.PI, 1e-7), 'uhel: známé úhly 90°, 45°, 60° a ostrý nad úsečkou');
}
t(G.cz(6.4031, 2) === '6,4' && G.fx(90, 1) === '90,0' && !/\./.test(G.cz(2.5, 1)), 'desetinná čárka');

// ── 2) a 3) hra ──
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.mp4': 'video/mp4' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const fp = path.normalize(path.join(R, u));
  if (!fp.startsWith(R) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end('nf'); }
  r.writeHead(200, { 'content-type': mime[path.extname(fp)] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(r);
});

// měřidlo v prohlížeči: plochy polygonů (v jednotkách plátna) a rámečky textů
const MERIDLO = () => {
  const svg = document.querySelector('.ra svg');
  const U = parseFloat(svg.dataset.u || '1');
  const plocha = pts => { const P = pts.trim().split(/\s+/).map(s => s.split(',').map(Number)); let s = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; } return Math.abs(s) / 2; };
  const poly = {}; svg.querySelectorAll('polygon[data-tvar]').forEach(p => { (poly[p.dataset.tvar] = poly[p.dataset.tvar] || []).push({ S: plocha(p.getAttribute('points')), op: p.getAttribute('fill-opacity') }); });
  const sr = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, k = sr.width / vb.width;
  const texty = [...svg.querySelectorAll('text')].filter(e => e.textContent.trim()).map(e => { const r = e.getBoundingClientRect(); return { s: e.textContent, x1: r.left, y1: r.top, x2: r.right, y2: r.bottom, f: parseFloat(e.getAttribute('font-size')) * k, op: parseFloat(e.getAttribute('fill-opacity') || '1') }; });
  return { U, poly, sr: { x1: sr.left, y1: sr.top, x2: sr.right, y2: sr.bottom }, k, texty, sw: document.documentElement.scrollWidth, iw: window.innerWidth, out: (document.querySelector('.ra-out') || {}).textContent };
};
const textyVporadku = (m, popis) => {
  m.texty.forEach(e => {
    t(e.x1 >= m.sr.x1 - 0.5 && e.x2 <= m.sr.x2 + 0.5 && e.y1 >= m.sr.y1 - 0.5 && e.y2 <= m.sr.y2 + 0.5, `${popis}: text „${e.s}“ vyčnívá z plátna`);
    t(e.f >= 12, `${popis}: text „${e.s}“ má po zmenšení ${e.f.toFixed(1)} px (< 12)`);
  });
  const v = m.texty.filter(e => e.op >= 0.5);
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
    const p = v[i], q = v[j], px = Math.min(p.x2, q.x2) - Math.max(p.x1, q.x1), py = Math.min(p.y2, q.y2) - Math.max(p.y1, q.y1);
    t(!(px > 2 && py > 2), `${popis}: texty „${p.s}“ a „${q.s}“ se překrývají (${px.toFixed(0)}×${py.toFixed(0)} px)`);
  }
};

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  for (const [dev, w, h, mob] of [['telefon 360', 360, 740, 1], ['tablet 820', 820, 1180, 1], ['počítač 1440', 1440, 900, 0]]) {
    const ctx = await br.newContext({ viewport: { width: w, height: h }, isMobile: !!mob, hasTouch: !!mob, reducedMotion: 'no-preference' });
    await ctx.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    const pg = await ctx.newPage();
    const chyby = []; pg.on('pageerror', e => chyby.push(String(e.message).slice(0, 140)));
    await pg.goto(base + '/projects/rpg-mat-8.html'); await pg.waitForTimeout(500);
    const otevri = async mid => { await pg.evaluate(m => { startLearn(m); }, mid); await pg.waitForTimeout(250); };
    const klik = async sel => { const e = await pg.$(sel); await e.scrollIntoViewIfNeeded(); const b = await e.boundingBox(); if (mob) await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await pg.waitForTimeout(60); };
    const posuv = async (sel, v) => { await pg.evaluate(([s, val]) => { const i = document.querySelector(s); i.value = val; i.dispatchEvent(new Event('input', { bubbles: true })); }, [sel, String(v)]); await pg.waitForTimeout(20); };

    // — Pythagoras —
    await otevri('2-2');
    t(await pg.$('.ra[data-animace="pythagoras"]') !== null, `[${dev}] 2-2: interaktivní Pythagoras chybí`);
    { // široké rozvržení dělí teorii do dvou sloupců: kresba musí přes oba, ne být rozříznutá
      const sir = await pg.evaluate(() => ({ ra: document.querySelector('.ra').getBoundingClientRect().width, lc: document.querySelector('#learn-content').getBoundingClientRect().width, dva: getComputedStyle(document.querySelector('#learn-content')).columnCount }));
      if (sir.dva === '2') t(sir.ra >= 0.95 * sir.lc, `[${dev}] kresba v dvousloupcové teorii: ${Math.round(sir.ra)} z ${Math.round(sir.lc)} px (rozříznutá?)`);
      else t(sir.ra <= sir.lc + 1, `[${dev}] kresba přesahuje sloupec`);
    }
    let m = await pg.evaluate(MERIDLO);
    t(rel(m.poly.sqA[0].S / (m.U * m.U), 9) && rel(m.poly.sqB[0].S / (m.U * m.U), 16) && rel(m.poly.sqC[0].S / (m.U * m.U), 25), `[${dev}] výchozí 3–4–5: plochy z vykreslených polygonů ${JSON.stringify(Object.keys(m.poly).map(k => m.poly[k][0].S / (m.U * m.U)))}`);
    t(/9 \+ 16 = 25/.test(m.out) && /Pythagorejská trojice 3–4–5/.test(m.out), `[${dev}] readout 3–4–5: ${m.out}`);
    t(m.sw <= m.iw, `[${dev}] vodorovné přetečení ${m.sw} > ${m.iw}`);
    await posuv('.ra-ctl label:nth-child(1) input', 5);
    m = await pg.evaluate(MERIDLO);
    t(rel(m.poly.sqA[0].S / (m.U * m.U), 25) && rel(m.poly.sqC[0].S / (m.U * m.U), 41), `[${dev}] a = 5: plochy ${m.poly.sqA[0].S / (m.U * m.U)}, ${m.poly.sqC[0].S / (m.U * m.U)}`);
    t(/25 \+ 16 = 41/.test(m.out) && /≈ 6,4\b/.test(m.out) && !/\d\.\d/.test(m.out), `[${dev}] a = 5: readout „${m.out}“`);
    await posuv('.ra-ctl label:nth-child(1) input', 6); await posuv('.ra-ctl label:nth-child(2) input', 8);
    m = await pg.evaluate(MERIDLO);
    t(/Pythagorejská trojice 6–8–10/.test(m.out), `[${dev}] 6–8–10: ${m.out}`);
    // všech 64 dvojic: texty v plátně a bez překryvu
    for (let a = 1; a <= 8; a++) for (let b = 1; b <= 8; b++) {
      await pg.evaluate(([x, y]) => { const s = document.querySelectorAll('.ra-ctl input[type=range]'); [[s[0], x], [s[1], y]].forEach(([i, v]) => { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }); }, [a, b]);
      m = await pg.evaluate(MERIDLO);
      textyVporadku(m, `[${dev}] čtverce a=${a} b=${b}`);
      if (!rel(m.poly.sqC[0].S / (m.U * m.U), a * a + b * b)) t(false, `[${dev}] a=${a} b=${b}: c² má jinou plochu`);
    }
    // tažení myší (jen na počítači; na dotykovém zařízení by to byl jiný typ události)
    if (!mob) {
      await posuv('.ra-ctl label:nth-child(1) input', 3); await posuv('.ra-ctl label:nth-child(2) input', 4);
      const hB = await pg.$('.ra circle[data-h="B"]'); await hB.scrollIntoViewIfNeeded(); const bb = await hB.boundingBox();
      await pg.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await pg.mouse.down();
      const sk = await pg.evaluate(() => { const s = document.querySelector('.ra svg'); return s.getBoundingClientRect().width / 460; });
      const Ux = await pg.evaluate(() => parseFloat(document.querySelector('.ra svg').dataset.u));
      await pg.mouse.move(bb.x + bb.width / 2 + 3 * Ux * sk, bb.y + bb.height / 2, { steps: 6 }); await pg.mouse.up();
      t(await pg.evaluate(() => document.querySelector('.ra svg').dataset.a) === '6', `[${dev}] tažení B o 3 jednotky: a = ${await pg.evaluate(() => document.querySelector('.ra svg').dataset.a)}`);
    }
    // — důkaz přeskládáním —
    await posuv('.ra-ctl label:nth-child(1) input', 3); await posuv('.ra-ctl label:nth-child(2) input', 4);
    await klik('.ra button[data-rezim="dukaz"]');
    m = await pg.evaluate(MERIDLO);
    t(await pg.evaluate(() => document.querySelector('.ra svg').dataset.rezim) === 'dukaz', `[${dev}] přepnutí na důkaz`);
    t(Math.abs(m.poly['zbytek-c'][0].S / (25 * (300 / 7) ** 2) - 1) < 2e-3 && m.poly.tri.length === 4, `[${dev}] důkaz t=0: zbytek c² a čtyři trojúhelníky`);
    textyVporadku(m, `[${dev}] důkaz 3,4 t=0`);
    await pg.emulateMedia({ reducedMotion: 'reduce' });
    await klik('.ra button[data-akce="prehraj"]');
    m = await pg.evaluate(MERIDLO);
    t(await pg.evaluate(() => document.querySelector('.ra svg').dataset.t) === '1.000' && m.poly['zbytek-a'][0].op === '1.000' && m.poly['zbytek-c'][0].op === '0.000', `[${dev}] důkaz t=1 (omezený pohyb): skok na konec`);
    t(/a² \+ b² = c²/.test(m.out), `[${dev}] důkaz t=1: ${m.out}`);
    await posuv('.ra-ctl input[aria-label="Postup přeskládání"]', 50);
    m = await pg.evaluate(MERIDLO); t(/jen posouvají/.test(m.out), `[${dev}] důkaz t=0,5: ${m.out}`);
    await pg.emulateMedia({ reducedMotion: 'no-preference' });
    await posuv('.ra-ctl input[aria-label="Postup přeskládání"]', 0);
    await klik('.ra button[data-akce="prehraj"]'); await pg.waitForTimeout(500);
    const t05 = parseFloat(await pg.evaluate(() => document.querySelector('.ra svg').dataset.t));
    t(t05 > 0.02 && t05 < 0.98, `[${dev}] přehrání běží, po 0,5 s t = ${t05}`);
    await pg.waitForFunction(() => document.querySelector('.ra svg').dataset.t === '1.000', null, { timeout: 6000 }).catch(() => {});
    t(await pg.evaluate(() => document.querySelector('.ra svg').dataset.t) === '1.000', `[${dev}] přehrání dojde na konec`);
    for (const [a, b] of [[1, 1], [8, 8], [2, 7], [5, 3]]) {
      await pg.evaluate(([x, y]) => { const s = document.querySelectorAll('.ra-ctl input[type=range]'); [[s[0], x], [s[1], y]].forEach(([i, v]) => { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }); }, [a, b]);
      m = await pg.evaluate(MERIDLO); textyVporadku(m, `[${dev}] důkaz a=${a} b=${b}`);
    }
    t(m.sw <= m.iw, `[${dev}] důkaz: vodorovné přetečení`);

    // — Thales —
    await otevri('6-2');
    t(await pg.$('.ra[data-animace="thales"]') !== null, `[${dev}] 6-2: interaktivní Thales chybí`);
    const stav = () => pg.evaluate(() => { const s = document.querySelector('.ra svg'); return { u: parseFloat(s.dataset.uhel), na: s.dataset.na, x: +s.dataset.cx, y: +s.dataset.cy, out: document.querySelector('.ra-out').textContent }; });
    let s0 = await stav();
    t(blizko(s0.u, 90, 1e-3) && s0.na === '1' && /pravý/.test(s0.out) && /90,0°/.test(s0.out), `[${dev}] Thales výchozí: ${JSON.stringify(s0)}`);
    const znaky = () => pg.evaluate(() => { const v = e => e && getComputedStyle(e).display !== 'none'; return { kolmo: v(document.querySelector('.ra svg polyline')), oblouk: v(document.querySelector('.ra svg path[data-tvar="oblouk"]')) }; });
    let zn = await znaky(); t(zn.kolmo && !zn.oblouk, `[${dev}] Thales na kružnici: čtvereček ano, oblouk ne (${JSON.stringify(zn)})`);
    await pg.focus('.ra circle[data-h="C"]');
    await pg.keyboard.press('ArrowDown');
    const nez = x => { const A = [80, 190], B = [380, 190], ux = A[0] - x.x, uy = A[1] - x.y, vx = B[0] - x.x, vy = B[1] - x.y; return Math.acos((ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy))) * 180 / Math.PI; };
    let s1 = await stav(); t(Math.abs(nez(s1) - s1.u) < 0.01, `[${dev}] Thales: úhel z polohy C (${nez(s1).toFixed(3)}) ≠ vypsaný (${s1.u})`); t(s1.na === '0' && s1.u > 90 && /uvnitř/.test(s1.out) && /tupý/.test(s1.out) && /< \|AB\|² = 100/.test(s1.out), `[${dev}] Thales o krok dolů (dovnitř): ${JSON.stringify(s1)}`);
    zn = await znaky(); t(!zn.kolmo && zn.oblouk, `[${dev}] Thales uvnitř: oblouk ano, čtvereček ne (${JSON.stringify(zn)})`);
    await pg.keyboard.press('ArrowUp'); await pg.keyboard.press('ArrowUp');
    let s2 = await stav(); t(s2.na === '0' && s2.u < 90 && /vně/.test(s2.out) && /ostrý/.test(s2.out) && /> \|AB\|² = 100/.test(s2.out), `[${dev}] Thales o krok ven: ${JSON.stringify(s2)}`);
    await klik('.ra button[data-akce="pricht"]');
    let s3 = await stav(); t(blizko(s3.u, 90, 1e-3) && s3.na === '1', `[${dev}] Thales přichycení: ${JSON.stringify(s3)}`);
    textyVporadku(await pg.evaluate(MERIDLO), `[${dev}] Thales`);
    if (!mob) { // tažení myší dovnitř a zpět těsně k čáře (přichytí se)
      const hC = await pg.$('.ra circle[data-h="C"]'); await hC.scrollIntoViewIfNeeded(); const b0 = await hC.boundingBox();
      const k = await pg.evaluate(() => document.querySelector('.ra svg').getBoundingClientRect().width / 460);
      await pg.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2); await pg.mouse.down();
      await pg.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2 + 60 * k, { steps: 8 });
      let s4 = await stav(); t(s4.u > 90 && s4.na === '0', `[${dev}] Thales tažení dovnitř: ${JSON.stringify(s4)}`);
      await pg.mouse.up();
    }
    if (!mob) { // tažení těsně k čáře se přichytí, dál od ní ne
      for (const [vz, ocek] of [[3, '1'], [14, '0']]) {
        const hC = await pg.$('.ra circle[data-h="C"]'); await hC.scrollIntoViewIfNeeded(); const b0 = await hC.boundingBox();
        const r = await pg.evaluate(() => { const q = document.querySelector('.ra svg').getBoundingClientRect(); return { x: q.left, y: q.top, k: q.width / 460 }; });
        const f = 2.1, tx = 230 + (150 + vz) * Math.cos(f), ty = 190 - (150 + vz) * Math.sin(f);
        await pg.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2); await pg.mouse.down();
        await pg.mouse.move(r.x + tx * r.k, r.y + ty * r.k, { steps: 6 }); await pg.mouse.up();
        const q = await stav(); t(q.na === ocek, `[${dev}] Thales: tažení ${vz} jednotek od kružnice má na=${ocek}, je ${q.na}`);
      }
    }
    await klik('.ra button[data-akce="pricht"]');
    await klik('.ra button[data-akce="obiha"]'); await pg.waitForTimeout(450);
    const o1 = await stav(); await pg.waitForTimeout(300); const o2 = await stav();
    t((o1.x !== o2.x || o1.y !== o2.y) && blizko(o1.u, 90, 1e-3) && blizko(o2.u, 90, 1e-3), `[${dev}] Thales: C obíhá a úhel zůstává 90° (${o1.u.toFixed(3)}, ${o2.u.toFixed(3)})`);
    await klik('.ra button[data-akce="obiha"]'); await pg.waitForTimeout(100);
    const z1 = await stav(); await pg.waitForTimeout(250); const z2 = await stav();
    t(z1.x === z2.x && z1.y === z2.y, `[${dev}] Thales: po zastavení C stojí`);
    t((await pg.evaluate(MERIDLO)).sw <= w, `[${dev}] Thales: vodorovné přetečení`);
    // dotykové plochy
    if (mob) {
      const mal = await pg.evaluate(() => [...document.querySelectorAll('.ra button, .ra input[type=range]')].filter(e => e.getBoundingClientRect().width > 0).filter(e => e.getBoundingClientRect().height < 40).map(e => e.textContent || e.getAttribute('aria-label')));
      t(mal.length === 0, `[${dev}] malé dotykové plochy: ${mal.join(' | ')}`);
    }
    // mise bez interaktivity
    await otevri('1-1');
    t(await pg.$('.ra') === null, `[${dev}] 1-1: interaktivní blok tu být neměl`);
    t(chyby.length === 0, `[${dev}] JS chyby: ${chyby.join(' | ')}`);
    await ctx.close();
  }
  console.log(`\n  VÝSLEDEK: ${ok} ✅  /  ${bad} ❌`);
  await br.close(); srv.close();
  process.exit(bad ? 1 : 0);
})();
