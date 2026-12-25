/* ══════════════════════════════════════════════════════════════════════
   RPG MATEMATIKA — obrázky odznaků (window.RPGOdznaky)

   Odznak je MEDAILON: zlatý rám, barevné pole a jeden znak uprostřed. Tvar a barva pole říkají, za co odznak je:
     boj = červený šestiúhelník · postup = modrý kruh · trénink = zelená růžice · živý souboj = fialový štít.
   Zamčený odznak je tentýž medailon v šedé se zámkem, takže dítě vidí, z kterého druhu mu co chybí.
   Do 25. 12. 2026 to byly jednobarevné mřížky 12 × 12 bodů z `rpg-icons.js` (medaile vypadala jako králík).

   Klíč je `id` odznaku z pole ACH; první odznak (`boot`) má kresbu podle světa hry (`boot-5`).
   Štětce i obal bere z `rpg-ikony.js`, který musí běžet PŘED tímhle.
   Použití:  RPGOdznaky.svg('crit', 5, 48)  → odznak (id, ročník, velikost)
             RPGOdznaky.zamek('crit', 48)   → zamčený medailon stejného druhu
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (!window.RPGIkony || !RPGIkony.stetce) return;
  const { lg, rg, ca, te, pl, kr, hv, TV } = RPGIkony.stetce, obal = RPGIkony.obal, OBRYS = '#120d1c';
  const ruzice = (r, v) => 'M' + [...Array(18)].map((_, i) => { const a = i * Math.PI / 9; return `${(32 + r * Math.sin(a)).toFixed(2)} ${(32 - r * Math.cos(a)).toFixed(2)}`; }).join(`A${v} ${v} 0 0 1 `) + `A${v} ${v} 0 0 1 32 ${32 - r}z`;
  /* druh: [vnější tvar, vnitřní tvar, pole světlé, pole tmavé, zmenšení znaku, posun znaku dolů] — znak se nesmí dotknout rámu */
  const DRUH = {
    boj: ['M32 1.5L58.5 16.7V47.3L32 62.5 5.5 47.3V16.7z', 'M32 8.2L52.7 20.1V43.9L32 55.8 11.3 43.9V20.1z', '#e2505a', '#5a1230', .86, 0],
    postup: [kr(32, 32, 30), kr(32, 32, 23.7), '#5aa4ff', '#1b3a94', .9, 0],
    trenink: [ruzice(28.4, 5.6), kr(32, 32, 22.6), '#4fd092', '#0f6248', .88, .5],
    souboj: ['M5.5 8.5q13.5 1.5 26.5-6.5 13 8 26.5 6.5V31c0 15.5-10.5 25.5-26.5 31.5C16 56.5 5.5 46.5 5.5 31z', 'M11.5 14.3q10.8.5 20.5-5 9.7 5.5 20.5 5V31c0 12-7.7 19.7-20.5 24.9C19.2 50.7 11.5 43 11.5 31z', '#a57cff', '#43208c', .84, 1.2]
  };
  const medailon = (druh, znak, zamceny) => (p, o) => { const t = TV(p, o), [vne, uvnitr, sv, tm, m, dolu] = DRUH[druh], z = zamceny;
    return `<defs>${lg(p + 'r', z ? '#a9b0c2' : '#ffe98a', z ? '#4c5368' : '#c07018', 1, 1)}${rg(p + 'p', z ? '#6d7488' : sv, z ? '#4a5064' : sv, z ? '#262a38' : tm, .4, .25)}${lg(p + 'z', '#fff3a8', '#f0a02e')}</defs>
${t(vne, `url(#${p}r)`, `<path d="${vne}" fill="none" stroke="#fff" stroke-width="4.6" opacity="${z ? .22 : .42}"/>`, 1.8)}${t(uvnitr, `url(#${p}p)`, '', 1.5)}
${z ? znak(t, p, o) : `<g transform="translate(32 ${32 + dolu}) scale(${m}) translate(-32 -32)">${znak(t, p, o)}</g>`}`; };
  const ZAMEK = (t, p, o) => ca(o, 7.6, 'M24.5 31v-5.5a7.5 7.5 0 0 1 15 0V31') + ca('#c9cfdd', 4.2, 'M24.5 31v-5.5a7.5 7.5 0 0 1 15 0V31') + t('M21.5 30h21q2.5 0 2.5 2.5v12q0 2.5-2.5 2.5h-21q-2.5 0-2.5-2.5v-12q0-2.5 2.5-2.5z', '#aab2c6', pl('#fff', 'M18 30h28v2H18z', .5) + pl('#1c2030', 'M38 30h8v18h-8z', .22), 1.6) + pl(o, kr(32, 37, 2.5)) + pl(o, 'M30.9 38h2.2l.9 5h-4z');

  /* id: [druh, znak(t, předpona, obrys)] — znak se vejde do kruhu o poloměru 20 kolem středu (32, 32) */
  const Z = {
    'boot-5': ['postup', (t, p, o) => t('M32 9.5l3.6 9.6 7.6-6.8-1.3 10.1 10-1.7-6.3 8 9.4 3.8-9.6 3.3 6 8.2-10-2 .9 10.2-7.4-7L32 54.5l-3.3-9.8-7.4 7 .9-10.2-10 2 6-8.2-9.6-3.3 9.4-3.8-6.3-8 10 1.7-1.3-10.1 7.6 6.8z', '#ff7a2a', pl('#fff', 'M32 9l-5 12-14-2-5 14 24-1z', .22) + pl('#8a1e10', 'M55 32L45 54 32 55V44l12-12z', .2), 1.6) + t(hv(32, 32, 14.5), '#fff3a8', '', 1.5) + pl('#fff', kr(32, 32, 3))],
    crit: ['boj', (t, p, o) => t('M37.5 11.5L18.5 35.5h11L25.5 53 46.5 28H34.5z', `url(#${p}z)`, pl('#fff', 'M37.5 11L18 35.5h5L38 16z', .55) + pl('#a8480c', 'M46.5 28L25.5 53l3-12L41 28z', .25), 1.8)],
    survivor: ['boj', (t, p, o) => t('M32 50.5C19 41 14 34 14 26.5 14 20.5 18.5 16.5 23.5 16.5c3.7 0 6.9 2 8.5 5.2 1.6-3.2 4.8-5.2 8.5-5.2 5 0 9.5 4 9.5 10 0 7.5-5 14.5-18 24z', '#ff6f8f', pl('#fff', 'M17 26c0-4 2.5-6.5 6-7-2 2-3 4.5-3 8z', .75) + pl('#7a0f34', 'M50 20c2 12-6 22-18 31 9-10 14-18 12-32z', .28), 1.8) + `<g transform="rotate(-38 32 33)">${t('M20 28.8h24q4.2 0 4.2 4.2T44 37.2H20q-4.2 0-4.2-4.2t4.2-4.2z', '#ffe6c2', pl('#fff8ea', 'M27.5 28h9v10h-9z') + ca('#d9a870', 1, 'M27.5 28v10M36.5 28v10'), 1.5)}${te([[30.3, 31.5, .8, '#c98a50'], [33.7, 31.5, .8, '#c98a50'], [30.3, 34.6, .8, '#c98a50'], [33.7, 34.6, .8, '#c98a50']])}</g>`],
    area1: ['postup', (t, p, o) => `<g transform="translate(-1.5 1) rotate(42 32 32)">${t('M29.3 27h5.4v24.5q0 1.2-1.2 1.2h-3q-1.2 0-1.2-1.2z', `url(#${p}z)`, '', 1.6)}${t('M34.7 38.5h6v4.3h-6zM34.7 46h7.5v4.3h-7.5z', `url(#${p}z)`, '', 1.5)}${t(kr(32, 20.5, 10) + kr(32, 20.5, 4), `url(#${p}z)`, '<circle cx="32" cy="20.5" r="8.5" fill="none" stroke="#fff" stroke-width="1.4" opacity=".6"/>', 1.7)}</g>`],
    master1: ['trenink', (t, p, o) => t('M20.5 31v9.5c0 5 23 5 23 0V31z', '#24306e', pl('#fff', 'M20 30h4v14h-4z', .22), 1.6) + t('M32 17.5L54 27.5 32 37.5 10 27.5z', '#3f52b8', pl('#fff', 'M32 17L10 27.5l3 1.4L32 20z', .45) + pl('#0a1240', 'M54 27.5L32 37.5v-3l19-8.5z', .3), 1.7) + ca(o, 4.2, 'M32 27.5l12 4.5v8') + ca('#ffd34a', 2, 'M32 27.5l12 4.5v8') + t('M41.7 39.5h4.6l1.2 7.5h-7z', '#ffd34a', ca('#a86a10', .9, 'M43.2 41.5v6M45.2 41.5v6'), 1.4)],
    battlewin: ['souboj', (t, p, o) => ca(o, 6.4, 'M22 18.5h-5.5c-.5 7.5 2.5 11.5 8 12.5M42 18.5h5.5c.5 7.5-2.5 11.5-8 12.5') + ca('#ffc93f', 3, 'M22 18.5h-5.5c-.5 7.5 2.5 11.5 8 12.5M42 18.5h5.5c.5 7.5-2.5 11.5-8 12.5') + t('M29 33h6v9h-6z', `url(#${p}z)`, '', 1.5) + t('M24 41.5h16q1.5 0 1.5 1.5v4.5h-19V43q0-1.5 1.5-1.5z', `url(#${p}z)`, pl('#7a3a08', 'M35 41h7v7h-7z', .22), 1.6) + t('M20.5 14h23v9.5c0 8.5-5 13-11.5 13s-11.5-4.5-11.5-13z', `url(#${p}z)`, pl('#fff', 'M22.5 14h4c0 9 1 16 5 21-7-1-10-8-9-21z', .55) + pl('#7a3a08', 'M38.5 14h6c0 14-4 22-11 23 4-5 5-13 5-23z', .22), 1.7) + ca('#8a4a10', 2.6, 'M29.7 20.7l2.8-1.9v10.4')]
  };
  const klic = (id, g) => Object.prototype.hasOwnProperty.call(Z, id) ? id : Object.prototype.hasOwnProperty.call(Z, id + '-' + Number(g)) ? id + '-' + Number(g) : '';
  const druhPodle = id => (Object.keys(Z).filter(k => k === id || k.indexOf(id + '-') === 0).map(k => Z[k][0])[0] || '');
  window.RPGOdznaky = {
    has: (id, g) => !!klic(String(id), g), klice: () => Object.keys(Z), druh: id => druhPodle(String(id)),
    svg(id, g, px) { const k = klic(String(id), g); return k ? obal(medailon(Z[k][0], Z[k][1]), OBRYS, px) : ''; },
    zamek(id, px) { const d = druhPodle(String(id)); return d ? obal(medailon(d, ZAMEK, true), OBRYS, px) : ''; }
  };
})();
