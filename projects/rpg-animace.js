/* rpg-animace.js — vlastní interaktivní animace do teorie (Pythagorova věta, Thaletova kružnice).
   Žádná knihovna, žádný externí odkaz; SVG se staví přes DOM (žádný řetězec do innerHTML).
   Čistá geometrie (pyth, dukaz, uhel, plocha) je bez DOM, takže ji testuje Node.
   Použití: RPGAnimace.mount('pythagoras' | 'thales', prvek).
   © Vojtěch Konopa */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const KRESLI = { pythagoras: mountPyth, thales: mountThales };

  // ───────── čistá geometrie ─────────
  const cz = (x, d) => String(+x.toFixed(d)).replace('.', ',');
  const fx = (x, d) => x.toFixed(d).replace('.', ',');
  function plocha(P) {
    let s = 0;
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; }
    return Math.abs(s) / 2;
  }
  /* Pravoúhlý trojúhelník: C = (0,0) pravý úhel, B = (a,0), A = (0,b), y nahoru.
     a = |BC| (naproti A), b = |AC| (naproti B), c = |AB| přepona. */
  function pyth(a, b) {
    const c2 = a * a + b * b;
    return { a, b, c: Math.sqrt(c2), c2, C: [0, 0], B: [a, 0], A: [0, b],
      sqA: [[0, 0], [a, 0], [a, -a], [0, -a]],
      sqB: [[0, 0], [0, b], [-b, b], [-b, 0]],
      sqC: [[0, b], [a, 0], [a + b, a], [b, a + b]] };
  }
  /* Důkaz přeskládáním: čtverec o straně a + b (y dolů), čtyři shodné trojúhelníky.
     t = 0: zbývá tečkovaný čtverec c²; t = 1: zbývají čtverce a² a b². Posouvají se jen (bez otáčení). */
  function dukaz(a, b, t) {
    const s = a + b;
    const P = [[[0, s], [a, s], [0, a]], [[s, s], [a, s], [s, b]], [[s, 0], [s, b], [b, 0]], [[0, 0], [b, 0], [0, a]]];
    const d = [[0, 0], [0, -b], [-b, a], [a, 0]];
    return { s,
      tri: P.map((T, i) => T.map(p => [p[0] + d[i][0] * t, p[1] + d[i][1] * t])),
      c2: [[a, s], [s, b], [b, 0], [0, a]],
      sqa: [[0, 0], [a, 0], [a, a], [0, a]],
      sqb: [[a, a], [s, a], [s, s], [a, s]] };
  }
  /* Úhel ACB ve stupních (NaN, když C splývá s A nebo B). */
  function uhel(A, B, C) {
    const ux = A[0] - C[0], uy = A[1] - C[1], vx = B[0] - C[0], vy = B[1] - C[1];
    const d = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    if (!d) return NaN;
    return Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / d))) * 180 / Math.PI;
  }

  /* Rozložení kresby „čtverce nad stranami“ vzhledem k bodu C (px, y dolů): popisky a obálka.
     Stejná funkce slouží k výběru měřítka (musí se vejít i popisky) i ke kreslení, takže se rozejít nemohou. */
  function rozloz(a, b, U) {
    const g = pyth(a, b), c = g.c, X = x => x * U, Y = y => -y * U;
    const popC = 'c² = ' + g.c2, dx = b / c, dy = a / c, odstup = (popC.length * 11.5 / 2) * dx + 10 * dy + 8; // rámeček textu musí od hrany odstoupit
    const L = [
      { s: 'A', x: X(0), y: Y(b) - 24, k: 'middle' }, // úchyt (poloměr 11) nesmí zakrývat písmeno
      { s: 'B', x: X(a) + 18, y: Y(0) + 26, k: 'start' },
      { s: 'C', x: X(0) - 8, y: Y(0) + 22, k: 'end' },
      { s: 'a² = ' + a * a, x: X(a / 2), y: Math.max(Y(-a) + 24, Y(0) + 48), k: 'middle', f: '#5dade2' },
      { s: 'b² = ' + b * b, x: X(0) - 20, y: Y(b) - 12, k: 'end', f: '#2ecc71' },
      { s: popC, x: X((a + b) / 2) + dx * (c * U / 2 + odstup), y: Y((a + b) / 2) - dy * (c * U / 2 + odstup) + 7, k: 'middle', f: '#f4d03f' }];
    let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    const add = (x, y) => { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y); };
    [g.sqA, g.sqB, g.sqC].forEach(P => P.forEach(p => add(X(p[0]), Y(p[1]))));
    L.forEach(l => { const w = l.s.length * 11.5, od = l.k === 'middle' ? l.x - w / 2 : l.k === 'end' ? l.x - w : l.x; add(od, l.y - 17); add(od + w, l.y + 5); });
    return { L, x1, y1, x2, y2 };
  }

  // ───────── pomocníci DOM ─────────
  function sv(tag, attr, parent, text) {
    const e = document.createElementNS(NS, tag);
    for (const k of Object.keys(attr || {})) e.setAttribute(k, attr[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function ht(tag, attr, parent, text) {
    const e = document.createElement(tag);
    for (const k of Object.keys(attr || {})) e.setAttribute(k, attr[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const snizeny = () => (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
    document.documentElement.classList.contains('reduced-motion');
  function css() {
    if (document.getElementById('ra-css')) return;
    const s = ht('style', { id: 'ra-css' }, document.head);
    s.textContent = [
      '.ra{margin-top:18px;background:var(--panel,#161b27);border:2px solid var(--blue,#5dade2);border-radius:6px;padding:14px;font-family:var(--read,"Lexend","Inter","Segoe UI",system-ui,Arial,sans-serif);color:var(--text,#e8eaf6)}',
      '.ra h3{font-family:var(--px,monospace);font-weight:700;font-size:13px;color:var(--gold,#f4d03f);letter-spacing:1px;text-transform:uppercase;margin:0 0 10px}',
      '.ra-tabs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}',
      '.ra button{font-family:inherit;font-weight:600;font-size:14px;min-height:44px;padding:8px 14px;border:2px solid var(--blue,#5dade2);background:transparent;color:var(--blue,#5dade2);border-radius:4px;cursor:pointer}',
      '.ra button[aria-pressed="true"],.ra button:hover{background:var(--blue,#5dade2);color:#0d1117}',
      '.ra svg{display:block;width:100%;max-width:560px;height:auto;margin:0 auto;background:#0f1a2f;border-radius:4px}',
      '.ra .ra-h{touch-action:none;cursor:grab}.ra .ra-h:focus{outline:none;stroke:#fff;stroke-width:4}',
      '.ra-ctl{display:flex;flex-wrap:wrap;gap:10px 18px;margin-top:10px;align-items:center}',
      '.ra-ctl label{display:flex;align-items:center;gap:8px;font-size:14px;flex:1 1 200px;min-width:0}',
      '.ra-ctl input[type=range]{flex:1;min-width:0;min-height:44px;accent-color:var(--blue,#5dade2)}',
      '.ra-hint{margin:8px 0 0;font-size:13px;color:var(--muted,#8896a6);line-height:1.45}',
      '.ra-out{margin:10px 0 0;font-size:15px;line-height:1.55;min-height:3.2em}'
    ].join('\n');
  }
  function shell(host, typ, nadpis) {
    css();
    const box = ht('div', { class: 'ra', 'data-animace': typ, role: 'group', 'aria-label': 'Interaktivní animace: ' + nadpis }, host);
    ht('h3', {}, box, '🧪 Vyzkoušej si to sám');
    return box;
  }
  function posuvnik(rodic, popis, min, max, val, barva, naZmenu) {
    const lab = ht('label', {}, rodic);
    const sp = ht('span', { style: 'color:' + barva + ';font-weight:700;min-width:5.5em' }, lab, popis);
    const inp = ht('input', { type: 'range', min: String(min), max: String(max), step: '1', value: String(val), 'aria-label': popis }, lab);
    inp.addEventListener('input', () => naZmenu(+inp.value));
    return { inp, sp };
  }

  // ───────── Pythagorova věta ─────────
  function mountPyth(host) {
    const MAX = 8;
    /* Měřítko a počátek podle (a, b), aby byl obrázek (i s popisky) vždy co největší a vystředěný. Při tažení kolečka
       se zamkne (jinak by se obrázek pod prstem hýbal a tažení by oscilovalo) a přepočte až po puštění. */
    const geom = (a, b) => {
      for (let U = 36; U >= 6; U -= 0.5) {
        const r = rozloz(a, b, U);
        if (r.x2 - r.x1 <= 436 && r.y2 - r.y1 <= 392) return { U, XC: 230 - (r.x1 + r.x2) / 2, YC: 215 - (r.y1 + r.y2) / 2 };
      }
      return { U: 6, XC: 230, YC: 215 };
    };
    const st = { a: 3, b: 4, rezim: 'ctverce', t: 0, raf: 0, drag: null };
    let GM = geom(st.a, st.b);
    const box = shell(host, 'pythagoras', 'Pythagorova věta');
    const tabs = ht('div', { class: 'ra-tabs' }, box);
    const bC = ht('button', { type: 'button', 'data-rezim': 'ctverce' }, tabs, 'Čtverce nad stranami');
    const bD = ht('button', { type: 'button', 'data-rezim': 'dukaz' }, tabs, 'Důkaz přeskládáním');
    const svg = sv('svg', { viewBox: '0 0 460 430', role: 'img', 'aria-label': 'Pravoúhlý trojúhelník ABC s čtverci nad stranami' }, box);
    const dyn = sv('g', {}, svg);
    const ctl = ht('div', { class: 'ra-ctl' }, box);
    const pa = posuvnik(ctl, 'a = 3', 1, MAX, st.a, '#5dade2', v => { st.a = v; prekresli(); });
    const pb = posuvnik(ctl, 'b = 4', 1, MAX, st.b, '#2ecc71', v => { st.b = v; prekresli(); });
    const play = ht('button', { type: 'button', 'data-akce': 'prehraj' }, ctl, '▶ Přeskládej');
    const prog = ht('input', { type: 'range', min: '0', max: '100', step: '1', value: '0', 'aria-label': 'Postup přeskládání', style: 'flex:1 1 160px;min-width:0;min-height:44px;accent-color:#f4d03f' }, ctl);
    const hint = ht('p', { class: 'ra-hint' }, box);
    const out = ht('p', { class: 'ra-out', 'aria-live': 'polite' }, box);

    const X = x => GM.XC + x * GM.U, Y = y => GM.YC - y * GM.U;
    const body = P => P.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ');
    const txt = (x, y, s, f, k, opt) => sv('text', Object.assign({ x: x.toFixed(1), y: y.toFixed(1), fill: f, 'font-size': '20', 'font-family': 'Lexend, Inter, Arial, sans-serif', 'text-anchor': k || 'middle', 'font-weight': '600' }, opt || {}), dyn, s);

    function ctverce() {
      const { a, b } = st, g = pyth(a, b), c = g.c;
      const mr = (P, f, s, k) => sv('polygon', { points: body(P), fill: f, stroke: s, 'stroke-width': '2', 'data-tvar': k }, dyn);
      mr(g.sqA, 'rgba(93,173,226,.28)', '#5dade2', 'sqA');
      mr(g.sqB, 'rgba(46,204,113,.28)', '#2ecc71', 'sqB');
      mr(g.sqC, 'rgba(244,208,63,.28)', '#f4d03f', 'sqC');
      const ca = (x1, y1, x2, y2, s) => sv('line', { x1: X(x1), y1: Y(y1), x2: X(x2), y2: Y(y2), stroke: s, 'stroke-opacity': '.45', 'stroke-width': '1' }, dyn);
      for (let i = 1; i < a; i++) { ca(i, 0, i, -a, '#5dade2'); ca(0, -i, a, -i, '#5dade2'); }
      for (let i = 1; i < b; i++) { ca(-i, 0, -i, b, '#2ecc71'); ca(-b, i, 0, i, '#2ecc71'); }
      if (Number.isInteger(c)) {
        for (let i = 1; i < c; i++) {
          const p1 = [i * a / c, b - i * b / c], p2 = [i * b / c, b + i * a / c];
          ca(p1[0], p1[1], p1[0] + b, p1[1] + a, '#f4d03f');
          ca(p2[0], p2[1], p2[0] + a, p2[1] - b, '#f4d03f');
        }
      }
      sv('polygon', { points: body([g.C, g.B, g.A]), fill: '#1e2535', stroke: '#e8eaf6', 'stroke-width': '2.5', 'data-tvar': 'tri' }, dyn);
      const zn = Math.min(11, GM.U * 0.7);
      sv('polyline', { points: [[X(0) + zn, Y(0)], [X(0) + zn, Y(0) - zn], [X(0), Y(0) - zn]].map(p => p.join(',')).join(' '), fill: 'none', stroke: '#e8eaf6', 'stroke-width': '1.5' }, dyn);
      rozloz(a, b, GM.U).L.forEach(l => txt(GM.XC + l.x, GM.YC + l.y, l.s, l.f || '#e8eaf6', l.k));
      // úchyty: B posouvá a, A posouvá b (kolečka jsou nad vším)
      sv('circle', { cx: X(a), cy: Y(0), r: '11', fill: '#5dade2', stroke: '#fff', 'stroke-width': '2', class: 'ra-h', 'data-h': 'B' }, dyn);
      sv('circle', { cx: X(0), cy: Y(b), r: '11', fill: '#2ecc71', stroke: '#fff', 'stroke-width': '2', class: 'ra-h', 'data-h': 'A' }, dyn);
      svg.setAttribute('data-u', GM.U.toFixed(3));
      out.textContent = 'a² + b² = c²  →  ' + a * a + ' + ' + b * b + ' = ' + g.c2 + '.  ' +
        (Number.isInteger(c) ? 'c = √' + g.c2 + ' = ' + c + '. Pythagorejská trojice ' + a + '–' + b + '–' + c + '!' : 'c = √' + g.c2 + ' ≈ ' + cz(c, 2) + '.');
    }
    function dukazKresli() {
      const { a, b, t } = st, u = 300 / (a + b), d = dukaz(a, b, t);
      const oc = clamp(1 - 2 * t, 0, 1), oab = clamp(2 * t - 1, 0, 1); // zbytek se uprostřed pohybu schová, ať se nemíchají průhledné kusy
      const X2 = x => 80 + x * u, Y2 = y => 45 + y * u;
      const bd = P => P.map(p => X2(p[0]).toFixed(1) + ',' + Y2(p[1]).toFixed(1)).join(' ');
      sv('polygon', { points: bd([[0, 0], [d.s, 0], [d.s, d.s], [0, d.s]]), fill: '#0b1322', stroke: '#8896a6', 'stroke-width': '2' }, dyn);
      sv('polygon', { points: bd(d.c2), fill: 'rgba(244,208,63,.38)', stroke: '#f4d03f', 'stroke-width': '2', 'fill-opacity': oc.toFixed(3), 'stroke-opacity': oc.toFixed(3), 'data-tvar': 'zbytek-c' }, dyn);
      sv('polygon', { points: bd(d.sqa), fill: 'rgba(93,173,226,.38)', stroke: '#5dade2', 'stroke-width': '2', 'fill-opacity': oab.toFixed(3), 'stroke-opacity': oab.toFixed(3), 'data-tvar': 'zbytek-a' }, dyn);
      sv('polygon', { points: bd(d.sqb), fill: 'rgba(46,204,113,.38)', stroke: '#2ecc71', 'stroke-width': '2', 'fill-opacity': oab.toFixed(3), 'stroke-opacity': oab.toFixed(3), 'data-tvar': 'zbytek-b' }, dyn);
      const barvy = ['#7d3c98', '#148f77', '#ca6f1e', '#2471a3'];
      d.tri.forEach((T, i) => sv('polygon', { points: bd(T), fill: barvy[i], stroke: '#e8eaf6', 'stroke-width': '2', 'data-tvar': 'tri', 'data-i': String(i) }, dyn));
      const tx = (x, y, s, f, o) => sv('text', { x: X2(x).toFixed(1), y: (Y2(y) + 7).toFixed(1), fill: f, 'font-size': '22', 'font-family': 'Lexend, Inter, Arial, sans-serif', 'text-anchor': 'middle', 'font-weight': '700', 'fill-opacity': o.toFixed(3) }, dyn, s);
      tx(d.s / 2, d.s / 2, 'c²', '#f4d03f', oc);
      tx(a / 2, a / 2, 'a²', '#5dade2', oab);
      tx((a + d.s) / 2, (a + d.s) / 2, 'b²', '#2ecc71', oab);
      sv('text', { x: '230', y: '378', fill: '#e8eaf6', 'font-size': '20', 'font-family': 'Lexend, Inter, Arial, sans-serif', 'text-anchor': 'middle' }, dyn, 'Velký čtverec: strana a + b = ' + (a + b));
      out.textContent = t < 0.04 ? 'Čtyři shodné trojúhelníky a uprostřed čtverec o straně c: zbývá obsah c².'
        : t > 0.96 ? 'Stejné čtyři trojúhelníky, jen jinde. Velký čtverec se nezměnil, tak zbylé místo má stejný obsah: a² + b² = c²  (' + a * a + ' + ' + b * b + ' = ' + (a * a + b * b) + ').'
          : 'Trojúhelníky se jen posouvají, jejich obsah se nemění.';
    }
    function prekresli() {
      while (dyn.firstChild) dyn.removeChild(dyn.firstChild);
      if (!st.drag) GM = geom(st.a, st.b);
      const dk = st.rezim === 'dukaz';
      svg.setAttribute('data-a', st.a); svg.setAttribute('data-b', st.b); svg.setAttribute('data-rezim', st.rezim); svg.setAttribute('data-t', st.t.toFixed(3));
      svg.setAttribute('aria-label', dk ? 'Důkaz přeskládáním: čtyři shodné trojúhelníky ve čtverci o straně a + b' : 'Pravoúhlý trojúhelník ABC s čtverci nad stranami a, b a c');
      pa.inp.value = st.a; pb.inp.value = st.b; pa.sp.textContent = 'a = ' + st.a; pb.sp.textContent = 'b = ' + st.b;
      bC.setAttribute('aria-pressed', String(!dk)); bD.setAttribute('aria-pressed', String(dk));
      play.style.display = dk ? '' : 'none'; prog.style.display = dk ? '' : 'none';
      play.textContent = st.t < 0.5 ? '▶ Přeskládej' : '↺ Zpátky';
      prog.value = String(Math.round(st.t * 100));
      hint.textContent = dk ? 'Táhni posuvník „Postup“ nebo stiskni tlačítko. Délky a, b měň posuvníky.' : 'Táhni modré nebo zelené kolečko, nebo použij posuvníky. Čtverce nad odvěsnami a nad přeponou se přepočítají.';
      if (dk) dukazKresli(); else ctverce();
    }
    function jdi(cil) {
      cancelAnimationFrame(st.raf);
      const od = st.t;
      if (snizeny() || od === cil) { st.t = cil; prekresli(); return; }
      const t0 = performance.now(), D = 2600 * Math.abs(cil - od);
      const krok = ted => {
        const p = Math.min(1, (ted - t0) / D), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        st.t = od + (cil - od) * e; prekresli();
        if (p < 1) st.raf = requestAnimationFrame(krok);
      };
      st.raf = requestAnimationFrame(krok);
    }
    function nastav(r) { st.rezim = r; prekresli(); }
    bC.addEventListener('click', () => nastav('ctverce'));
    bD.addEventListener('click', () => { cancelAnimationFrame(st.raf); nastav('dukaz'); });
    play.addEventListener('click', () => jdi(st.t < 0.5 ? 1 : 0));
    prog.addEventListener('input', () => { cancelAnimationFrame(st.raf); st.t = +prog.value / 100; prekresli(); });
    const bod = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
    svg.addEventListener('pointerdown', e => {
      const h = e.target.getAttribute && e.target.getAttribute('data-h');
      if (!h || st.rezim !== 'ctverce') return;
      st.drag = h; svg.setPointerCapture(e.pointerId); e.preventDefault();
    });
    svg.addEventListener('pointermove', e => {
      if (!st.drag) return;
      const p = bod(e);
      if (st.drag === 'B') st.a = clamp(Math.round((p.x - GM.XC) / GM.U), 1, MAX); else st.b = clamp(Math.round((GM.YC - p.y) / GM.U), 1, MAX);
      prekresli();
    });
    const konec = () => { if (st.drag) { st.drag = null; prekresli(); } };
    svg.addEventListener('pointerup', konec); svg.addEventListener('pointercancel', konec);
    prekresli();
    return { box, svg, stav: st };
  }

  // ───────── Thaletova kružnice ─────────
  function mountThales(host) {
    const S = [230, 190], R = 150, A = [S[0] - R, S[1]], B = [S[0] + R, S[1]];
    const st = { C: [S[0] + R * Math.cos(1.08), S[1] - R * Math.sin(1.08)], drag: false, raf: 0, fi: 1.08 };
    const box = shell(host, 'thales', 'Thaletova věta');
    const svg = sv('svg', { viewBox: '0 0 460 360', role: 'img', 'aria-label': 'Kružnice s průměrem AB a bod C' }, box);
    const T = (x, y, s, k, f) => sv('text', { x: String(x), y: String(y), fill: f || '#e8eaf6', 'font-size': '20', 'font-family': 'Lexend, Inter, Arial, sans-serif', 'text-anchor': k || 'middle', 'font-weight': '600' }, svg, s);
    sv('circle', { cx: S[0], cy: S[1], r: R, fill: 'none', stroke: '#2ecc71', 'stroke-width': '2.5', 'stroke-opacity': '.8' }, svg);
    sv('line', { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: '#e8eaf6', 'stroke-width': '2.5' }, svg);
    const lCA = sv('line', { stroke: '#e8eaf6', 'stroke-width': '2.5' }, svg), lCB = sv('line', { stroke: '#e8eaf6', 'stroke-width': '2.5' }, svg);
    const znak = sv('path', { fill: 'none', 'stroke-width': '2', 'data-tvar': 'oblouk' }, svg), kolmo = sv('polyline', { fill: 'none', stroke: '#f4d03f', 'stroke-width': '2' }, svg);
    [A, B, S].forEach(p => sv('circle', { cx: p[0], cy: p[1], r: '4.5', fill: '#e8eaf6' }, svg));
    T(A[0] - 10, A[1] + 7, 'A', 'end'); T(B[0] + 10, B[1] + 7, 'B', 'start'); T(S[0], S[1] + 26, 'S');
    const tC = T(0, 0, 'C', 'middle', '#f4d03f'), tU = T(0, 0, '', 'middle', '#f4d03f');
    const h = sv('circle', { r: '8', fill: '#f4d03f', stroke: '#fff', 'stroke-width': '2', class: 'ra-h', tabindex: '0', role: 'slider', 'aria-label': 'Bod C: šipkami ho posouvej (Shift = jemně)', 'aria-valuemin': '0', 'aria-valuemax': '180', 'data-h': 'C' }, svg);
    const ctl = ht('div', { class: 'ra-ctl' }, box);
    const bPri = ht('button', { type: 'button', 'data-akce': 'pricht' }, ctl, '⌖ Přichytit C na kružnici');
    const bOb = ht('button', { type: 'button', 'data-akce': 'obiha', 'aria-pressed': 'false' }, ctl, '▶ Nech C obíhat');
    if (snizeny()) bOb.style.display = 'none';
    ht('p', { class: 'ra-hint' }, box, 'Táhni žluté kolečko C. Na kružnici je úhel ACB vždy pravý. Uvnitř je tupý, vně ostrý.');
    const out = ht('p', { class: 'ra-out', 'aria-live': 'polite' }, box);

    function kresli() {
      const C = st.C, g = uhel(A, B, C), uA = [A[0] - C[0], A[1] - C[1]], uB = [B[0] - C[0], B[1] - C[1]];
      const lA = Math.hypot(uA[0], uA[1]) || 1, lB = Math.hypot(uB[0], uB[1]) || 1;
      const nA = [uA[0] / lA, uA[1] / lA], nB = [uB[0] / lB, uB[1] / lB];
      const dist = Math.hypot(C[0] - S[0], C[1] - S[1]), na = Math.abs(dist - R) < 0.001;
      lCA.setAttribute('x1', C[0]); lCA.setAttribute('y1', C[1]); lCA.setAttribute('x2', A[0]); lCA.setAttribute('y2', A[1]);
      lCB.setAttribute('x1', C[0]); lCB.setAttribute('y1', C[1]); lCB.setAttribute('x2', B[0]); lCB.setAttribute('y2', B[1]);
      const r = 34, p1 = [C[0] + nA[0] * r, C[1] + nA[1] * r], p2 = [C[0] + nB[0] * r, C[1] + nB[1] * r];
      const sweep = (nA[0] * nB[1] - nA[1] * nB[0]) > 0 ? 1 : 0;
      const barva = na ? '#f4d03f' : (g > 90 ? '#ff9f43' : '#f95241');
      znak.setAttribute('d', 'M' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + ' A' + r + ',' + r + ' 0 0 ' + sweep + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1));
      znak.setAttribute('stroke', barva);
      znak.style.display = na ? 'none' : '';
      const q = 22, k1 = [C[0] + nA[0] * q, C[1] + nA[1] * q], k2 = [k1[0] + nB[0] * q, k1[1] + nB[1] * q], k3 = [C[0] + nB[0] * q, C[1] + nB[1] * q];
      kolmo.setAttribute('points', [k1, k2, k3].map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '));
      kolmo.style.display = na ? '' : 'none';
      let bx = nA[0] + nB[0], by = nA[1] + nB[1]; const bl = Math.hypot(bx, by);
      if (bl < 1e-6) { bx = -nA[1]; by = nA[0]; } else { bx /= bl; by /= bl; }
      tU.setAttribute('x', (C[0] + bx * 62).toFixed(1)); tU.setAttribute('y', (C[1] + by * 62 + 7).toFixed(1));
      tU.setAttribute('fill', barva); tU.textContent = isNaN(g) ? '' : fx(g, 1) + '°';
      const out0 = [C[0] - bx * 24, C[1] - by * 24];
      tC.setAttribute('x', out0[0].toFixed(1)); tC.setAttribute('y', (out0[1] + 7).toFixed(1));
      h.setAttribute('cx', C[0].toFixed(1)); h.setAttribute('cy', C[1].toFixed(1)); h.setAttribute('aria-valuenow', isNaN(g) ? '0' : String(Math.round(g)));
      h.setAttribute('aria-valuetext', 'úhel ACB ' + (isNaN(g) ? '' : fx(g, 1) + ' stupňů'));
      svg.setAttribute('data-uhel', isNaN(g) ? '' : g.toFixed(3)); svg.setAttribute('data-na', na ? '1' : '0');
      svg.setAttribute('data-cx', C[0].toFixed(2)); svg.setAttribute('data-cy', C[1].toFixed(2));
      const cm = 10 / (2 * R), ac = lA * cm, bc = lB * cm, soucet = ac * ac + bc * bc;
      const poloha = na ? 'C leží na kružnici: úhel je pravý.' : (g > 90 ? 'C leží uvnitř kružnice: úhel je tupý.' : 'C leží vně kružnice: úhel je ostrý.');
      const vz = na ? ' = |AB|² = 100  (platí Pythagorova věta)' : (g > 90 ? ' < |AB|² = 100' : ' > |AB|² = 100');
      out.textContent = isNaN(g) ? 'Bod C splývá s A nebo B, úhel není definovaný.' :
        '|∠ACB| = ' + fx(g, 1) + '°. ' + poloha + '  Při |AB| = 10 cm: |AC|² + |BC|² = ' + fx(soucet, 1) + vz + '.';
    }
    function dej(x, y, prichyt) {
      x = clamp(x, 24, 436); y = clamp(y, 24, 336);
      if (Math.hypot(x - A[0], y - A[1]) < 8 || Math.hypot(x - B[0], y - B[1]) < 8) return;
      const d = Math.hypot(x - S[0], y - S[1]);
      if (prichyt && d > 0 && Math.abs(d - R) < 5) { x = S[0] + (x - S[0]) * R / d; y = S[1] + (y - S[1]) * R / d; }
      st.C = [x, y]; kresli();
    }
    const bod = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
    function stopOb() { cancelAnimationFrame(st.raf); bOb.setAttribute('aria-pressed', 'false'); bOb.textContent = '▶ Nech C obíhat'; }
    svg.addEventListener('pointerdown', e => { if (e.target !== h) return; stopOb(); st.drag = true; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
    svg.addEventListener('pointermove', e => { if (!st.drag) return; const p = bod(e); dej(p.x, p.y, true); });
    const konec = () => { st.drag = false; };
    svg.addEventListener('pointerup', konec); svg.addEventListener('pointercancel', konec);
    h.addEventListener('keydown', e => {
      const kroky = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, v = Object.prototype.hasOwnProperty.call(kroky, e.key) ? kroky[e.key] : null;
      if (!v) return; e.preventDefault(); stopOb();
      const s = e.shiftKey ? 1 : 6; dej(st.C[0] + v[0] * s, st.C[1] + v[1] * s, false);
    });
    bPri.addEventListener('click', () => {
      stopOb(); const d = Math.hypot(st.C[0] - S[0], st.C[1] - S[1]) || 1;
      st.C = [S[0] + (st.C[0] - S[0]) * R / d, S[1] + (st.C[1] - S[1]) * R / d]; kresli();
    });
    bOb.addEventListener('click', () => {
      if (bOb.getAttribute('aria-pressed') === 'true') { stopOb(); return; }
      bOb.setAttribute('aria-pressed', 'true'); bOb.textContent = '❚❚ Zastavit';
      st.fi = Math.atan2(S[1] - st.C[1], st.C[0] - S[0]);
      let pred = performance.now();
      const krok = ted => { st.fi += (ted - pred) * 0.0007; pred = ted; st.C = [S[0] + R * Math.cos(st.fi), S[1] - R * Math.sin(st.fi)]; kresli(); st.raf = requestAnimationFrame(krok); };
      st.raf = requestAnimationFrame(krok);
    });
    kresli();
    return { box, svg, stav: st };
  }

  function mount(typ, host) {
    if (!host || !Object.prototype.hasOwnProperty.call(KRESLI, typ)) return null;
    return KRESLI[typ](host);
  }

  const API = { mount, _geo: { pyth, dukaz, uhel, plocha, cz, fx } };
  root.RPGAnimace = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
