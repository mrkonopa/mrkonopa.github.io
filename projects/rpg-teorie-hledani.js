/* rpg-teorie-hledani.js — hledání v teorii: jedno jádro pro stránku Teorie (teorie.html) i učitelskou konzoli.
   Vstup: rejstřík témat (RPG_TEORIE_REJSTRIK) a volitelně fulltextový index (RPG_TEORIE_INDEX, generují je oba nástrojem
   tools/teorie-rejstrik.cjs). Bez indexu se hledá jen v názvech, oblastech a podtitulech (index se načítá až při hledání).
   Výstup je ČISTÁ DATA (text + rozsahy zvýraznění); vykreslení (zvyrazni, vysledekEl) jde jen přes textNode a textContent, nikdy innerHTML.
   Jak se hledá: dotaz se zbaví diakritiky a velikosti písmen, rozdělí na slova a téma musí obsahovat KAŽDÉ slovo (v jakémkoli
   poli). Slovo se hledá od začátku slova v textu; ohýbání zachytí kmen (zlomky → zlomku), střídání „e“ (úhel ↔ úhlu, válec ↔ válce)
   a vnitřek slova (úhelník → trojúhelník). Pole mají váhy (název 100 … časté chyby 3). Žádný regulární výraz se neskládá
   z dotazu — dotaz se jen porovnává přes indexOf, takže „(“, „[“ nebo „\“ nic nerozbijí.
   © Vojtěch Konopa */
(function (root) {
  'use strict';
  const VAHA = { n: 100, o: 40, p: 40, v: 30, a: 30, h: 30, f: 25, q: 20, i: 10, t: 5, c: 3 };
  const POPIS = { v: 'Video', a: 'Animace', h: 'Nadpis', f: 'Vzorec', q: 'Příklad', i: 'Úvod', t: 'Výklad', c: 'Častá chyba' };
  const MAX_DOTAZ = 200, MAX_TOKENU = 8, OKNO = 150;
  /* spojovací slova se z dotazu vypouštějí, když zbude aspoň jedno slovo s významem („co je pythagorova věta“) */
  const STOP = new Set(['a', 'i', 'o', 'u', 'v', 'k', 's', 'z', 'na', 'do', 'po', 'za', 'od', 've', 'se', 'si', 'je', 'jsou', 'co', 'to', 'jak', 'kdy',
    'pro', 'ze', 'ke', 'pri', 'nebo', 'ale', 'ani', 'jako', 'kde', 'ktery', 'ktera', 'ktere', 'by', 'bylo', 'byt', 'mi', 'me', 'ma', 'mam']);
  /* znaky, které se při hledání sloučí s obyčejnými (pevné a tenké mezery, typografické minus a pomlčky, horní indexy) — vždy 1 znak za 1 znak */
  const MAPA = new Map([[0xa0, ' '], [0x2002, ' '], [0x2003, ' '], [0x2009, ' '], [0x202f, ' '], [0x2212, '-'], [0x2013, '-'], [0x2014, '-'],
    [0xb2, '2'], [0xb3, '3'], [0xb9, '1']].map(([k, v]) => [String.fromCharCode(k), v]));
  const RE_SLOVO = /[\p{L}\p{N}\p{M}]/u;
  const jeSlovo = c => {
    const k = c.charCodeAt(0);
    if (k < 128) return (k >= 97 && k <= 122) || (k >= 48 && k <= 57) || (k >= 65 && k <= 90);
    return RE_SLOVO.test(c);
  };
  const samohlaska = c => c !== '' && 'aeiouy'.indexOf(c) >= 0;

  /* Normalizace zachovává DÉLKU (jeden znak za jeden), takže rozsahy nalezené v normalizovaném textu platí i v původním. */
  function normuj(s) {
    s = String(s);
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i], k = s.charCodeAt(i);
      if (k >= 0xd800 && k <= 0xdbff && i + 1 < s.length) { out += c + s[i + 1]; i++; continue; }   // pár náhradních znaků (emoji) beze změny
      if (k < 128) { out += (k >= 65 && k <= 90) ? String.fromCharCode(k + 32) : c; continue; }
      if (MAPA.has(c)) { out += MAPA.get(c); continue; }
      const b = c.normalize('NFD').charAt(0).toLowerCase();                                         // základní znak bez čárky a háčku
      out += b.length === 1 ? b : c;
    }
    return out;
  }
  function tokeny(n) {
    const t = []; let z = -1, i = 0;
    while (i < n.length) {
      const ch = String.fromCodePoint(n.codePointAt(i)), sl = jeSlovo(ch);
      if (sl && z < 0) z = i; else if (!sl && z >= 0) { t.push(n.slice(z, i)); z = -1; }
      i += ch.length;
    }
    if (z >= 0) t.push(n.slice(z));
    return t;
  }
  /* Tvary slova, kterými se hledá od začátku slova: celé (kvalita 1), kmen a střídání „e“ (0,6). */
  function varianty(t) {
    const L = t.length, v = [{ s: t, q: 1 }];
    const pridej = (s, q) => { if (s.length >= 2 && !v.some(x => x.s === s)) v.push({ s, q }); };
    if (L >= 6) pridej(t.slice(0, L - 2), 0.6); else if (L === 5) pridej(t.slice(0, 4), 0.6);
    else if (L === 4 && samohlaska(t[3])) pridej(t.slice(0, 3), 0.6);                                // úhly → úhl (úhlu, úhlů, úhlem), věta → vět
    // pohyblivé „e“: úhel → úhlu, zlomek → zlomku, válec → válce
    if (L >= 4 && t[L - 2] === 'e' && !samohlaska(t[L - 1]) && !samohlaska(t[L - 3])) pridej(t.slice(0, L - 2) + t[L - 1], 0.6);
    // opačně: úhlu → úhel, zlomku → zlomek, válce → válec
    if (L >= 4 && samohlaska(t[L - 1]) && !samohlaska(t[L - 2]) && !samohlaska(t[L - 3])) pridej(t.slice(0, L - 2) + 'e' + t[L - 2], 0.6);
    return v;
  }
  const pripravToken = t => ({ t, vars: varianty(t), vnitr: t.length >= 7 ? t.slice(0, t.length - 2) : t.length >= 5 ? t : '' });

  /* První výskyt na začátku slova (před ním není písmeno ani číslice); -1, když není. */
  function zacatekSlova(n, s) {
    let p = n.indexOf(s);
    while (p > 0 && jeSlovo(n[p - 1])) p = n.indexOf(s, p + 1);
    return p;
  }
  /* Shoda tokenu s textem: nejlepší kvalita (1 = celé slovo od začátku, 0,6 = kmen či střídání, 0,4 = uvnitř slova) a poloha. */
  function shoda(n, k, raw) {
    if (raw) { const p = n.indexOf(raw); return p >= 0 ? { q: 1, pos: p } : null; }
    let q = 0, pos = -1;
    for (const v of k.vars) {
      if (v.q <= q) continue;
      const p = zacatekSlova(n, v.s);
      if (p >= 0) { q = v.q; pos = p; }
    }
    if (!q && k.vnitr) { const p = n.indexOf(k.vnitr); if (p >= 0) { q = 0.4; pos = p; } }
    return q ? { q, pos } : null;
  }
  const slij = r => {
    r.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const o = [];
    r.forEach(x => { const p = o[o.length - 1]; if (p && x[0] <= p[1]) p[1] = Math.max(p[1], x[1]); else o.push([x[0], x[1]]); });
    return o;
  };
  /* Rozsahy [od, do) všech shod v normalizovaném textu n mezi znaky od a ke (slova se zvýrazní celá). */
  function rozsahy(n, tk, raw, od, ke) {
    const r = [];
    if (raw) { let p = n.indexOf(raw, od); while (p >= 0 && p < ke) { r.push([p, p + raw.length]); p = n.indexOf(raw, p + raw.length); } return slij(r); }
    tk.forEach(k => {
      k.vars.forEach(v => {
        let p = n.indexOf(v.s, od);
        while (p >= 0 && p < ke) {
          if (p === 0 || !jeSlovo(n[p - 1])) { let e = p + v.s.length; while (e < n.length && jeSlovo(n[e])) e++; r.push([p, e]); }
          p = n.indexOf(v.s, p + 1);
        }
      });
      if (k.vnitr) { let p = n.indexOf(k.vnitr, od); while (p >= 0 && p < ke) { r.push([p, p + k.vnitr.length]); p = n.indexOf(k.vnitr, p + 1); } }
    });
    return slij(r);
  }
  /* Úryvek: okno kolem první shody (nejvýš OKNO znaků, začíná i končí na hranici slova), s rozsahy zvýraznění. */
  function okno(ps, pos, tk, raw) {
    const s = ps.s, n = ps.n;
    let od = 0, ke = s.length;
    if (s.length > OKNO) {
      od = Math.max(0, pos - 45);
      if (od > 0) { const m = n.indexOf(' ', od); if (m >= 0 && m - od <= 15 && m + 1 <= pos) od = m + 1; }
      ke = Math.min(s.length, od + OKNO);
      if (ke < s.length) { const m = n.lastIndexOf(' ', ke); if (m > pos && ke - m <= 15) ke = m; }
    }
    const pred = od > 0, za = ke < s.length;
    const posun = (pred ? 2 : 0) - od;
    const z = rozsahy(n, tk, raw, od, ke).map(r => [r[0] + posun, Math.min(r[1], ke) + posun]).filter(r => r[1] > r[0]);
    return { t: (pred ? '… ' : '') + s.slice(od, ke) + (za ? ' …' : ''), z };
  }

  function vytvor(R) {
    const T = [];
    let I = null, dopln = false;
    Object.keys(R).forEach(g => R[g].oblasti.forEach(o => o.mise.forEach(m => {
      if (m.teorie === false) return;
      const pas = [], dej = (p, s) => { if (typeof s === 'string' && s) pas.push({ p, s, n: normuj(s) }); };
      dej('n', m.nazev); dej('o', o.nazev); dej('p', m.pod);
      T.push({ g: String(g), id: m.id, klic: g + ':' + m.id, nazev: m.nazev, oblast: o.nazev, pod: m.pod || '', svet: R[g].svet, hra: R[g].hra,
        video: !!m.video, anim: !!m.anim, inter: !!m.inter, pas, zakl: pas.length, poradi: T.length });
    })));
    function nastavIndex(idx) { I = idx && typeof idx === 'object' ? idx : null; dopln = true; }
    function doplnIndex() {
      if (!dopln) return;
      dopln = false;
      T.forEach(t => {
        t.pas.length = t.zakl;
        const e = I && Object.prototype.hasOwnProperty.call(I, t.klic) ? I[t.klic] : null;
        if (!e) return;
        const dej = (p, s) => { if (typeof s === 'string' && s) t.pas.push({ p, s, n: normuj(s) }); };
        ['h', 'f', 'q', 't', 'c'].forEach(k => { if (Array.isArray(e[k])) e[k].forEach(s => dej(k, s)); });
        dej('i', e.i); dej('v', e.v); dej('a', e.a);
      });
    }
    /* Součet přes tokeny: nejlepší (váha pole × kvalita) + malý přídavek za další místa, kde se token objevil.
       Téma, kterému chybí víc než dovol tokenů, vypadne (null). */
    function ohodnot(t, tk, raw, dovol) {
      let skore = 0, chybi = 0;
      for (const k of tk) {
        let nej = 0, poc = 0;
        for (const ps of t.pas) {
          const m = shoda(ps.n, k, raw);
          if (m) { const w = VAHA[ps.p] * m.q; if (w > nej) nej = w; poc++; }
        }
        if (!poc) { if (++chybi > dovol) return null; continue; }
        skore += nej + 0.25 * Math.min(poc - 1, 8);
      }
      return skore;
    }
    /* Celá fráze (všechna slova těsně za sebou) v názvu je silný signál, v nadpisu a podtitulu slabší. */
    function fraze(t, tk) {
      if (tk.length < 2) return 0;
      const fz = tk.map(k => k.t).join(' ');
      let bonus = 0;
      for (const ps of t.pas) {
        if ('nopih'.indexOf(ps.p) < 0 || ps.s.length > 160) continue;
        const sl = tokeny(ps.n).join(' '), p = sl.indexOf(fz);
        if (p >= 0 && (p === 0 || sl[p - 1] === ' ')) bonus = Math.max(bonus, ps.p === 'n' ? 60 : 25);
      }
      return bonus;
    }
    function sestav(t, tk, raw, skore) {
      const vezmi = p => t.pas.find(x => x.p === p) || null;
      const zv = ps => (ps ? rozsahy(ps.n, tk, raw, 0, ps.n.length) : []);
      let nejP = null, nejKlic = -1;
      for (const ps of t.pas) {
        if ('nop'.indexOf(ps.p) >= 0) continue;
        let kolik = 0, suma = 0, prvni = -1;
        for (const k of tk) { const m = shoda(ps.n, k, raw); if (m) { kolik++; suma += m.q; if (prvni < 0 || m.pos < prvni) prvni = m.pos; } }
        if (!kolik) continue;
        const klic = kolik * 1000 + VAHA[ps.p] * 10 + suma;       // nejdřív kolik slov dotazu úryvek obsahuje, pak váha pole
        if (klic > nejKlic) { nejKlic = klic; nejP = { ps, prvni }; }
      }
      const u = nejP ? okno(nejP.ps, nejP.prvni, tk, raw) : null;
      return { g: t.g, id: t.id, klic: t.klic, nazev: t.nazev, oblast: t.oblast, pod: t.pod, svet: t.svet, hra: t.hra, video: t.video, anim: t.anim, inter: t.inter,
        skore: Math.round(skore * 100) / 100, nazevZ: zv(vezmi('n')), oblastZ: zv(vezmi('o')), podZ: zv(vezmi('p')),
        uryvek: u ? { pole: nejP.ps.p, popis: POPIS[nejP.ps.p], t: u.t, z: u.z } : null };
    }
    function hledej(dotaz, opt) {
      opt = opt && typeof opt === 'object' ? opt : {};
      doplnIndex();
      const nq = normuj(String(dotaz == null ? '' : dotaz).slice(0, MAX_DOTAZ).normalize('NFC')).trim();
      let sl = tokeny(nq);
      const vyznam = sl.filter(x => !STOP.has(x));
      if (vyznam.length) sl = vyznam;
      const dlouhe = sl.filter(x => x.length >= 2);
      if (dlouhe.length) sl = dlouhe;
      sl = sl.slice(0, MAX_TOKENU);
      const raw = sl.length ? '' : nq;                              // dotaz bez písmen a číslic („√“, „%“): hledá se doslova
      const tk = raw ? [{ t: raw, vars: [], vnitr: '' }] : sl.map(pripravToken);
      const limit = Math.max(1, Math.min(200, Number(opt.limit) || 40));
      const hotovo = (celkem, vys, castecne) => ({ dotaz: String(dotaz == null ? '' : dotaz).slice(0, MAX_DOTAZ), tokeny: raw ? [raw] : sl, celkem, castecne,
        jenNazvy: !I, vysledky: vys });
      if (!tk.length) return hotovo(0, [], false);
      const roc = opt.rocnik == null || opt.rocnik === '' ? null : String(opt.rocnik);
      const blizko = opt.blizko == null ? null : Number(opt.blizko);
      const seber = dovol => {
        const r = [];
        T.forEach(t => {
          if (roc !== null && t.g !== roc) return;
          const s = ohodnot(t, tk, raw, dovol);
          if (s !== null) r.push({ t, skore: s + (raw ? 0 : fraze(t, tk)), vzd: blizko === null || isNaN(blizko) ? 0 : Math.abs(Number(t.g) - blizko) });
        });
        r.sort((a, b) => b.skore - a.skore || a.vzd - b.vzd || a.t.poradi - b.t.poradi);
        return r;
      };
      let nalez = seber(0), castecne = false;
      if (!nalez.length && tk.length >= 2 && !raw) { nalez = seber(1); castecne = nalez.length > 0; }
      return hotovo(nalez.length, nalez.slice(0, limit).map(x => sestav(x.t, tk, raw, x.skore)), castecne);
    }
    return { hledej, nastavIndex, maIndex: () => !!I, pocet: () => T.length };
  }

  /* Vykreslení: text s <mark> kolem rozsahů, jen přes textNode a textContent (nic z dat se nikdy nevkládá jako HTML). */
  function zvyrazni(el, text, rozs) {
    while (el.firstChild) el.removeChild(el.firstChild);
    let p = 0;
    (rozs || []).forEach(r => {
      if (r[0] < p || r[1] > text.length || r[1] <= r[0]) return;
      if (r[0] > p) el.appendChild(document.createTextNode(text.slice(p, r[0])));
      const m = document.createElement('mark'); m.textContent = text.slice(r[0], r[1]); el.appendChild(m); p = r[1];
    });
    if (p < text.length) el.appendChild(document.createTextNode(text.slice(p)));
  }
  /* Jeden výsledek jako odkaz — společné pro stránku Teorie i konzoli. Styl (třídy th-*) dodává stránka, nic z dat se nevkládá jako HTML.
     Odkaz smí být jen relativní adresa, která nezačíná lomítkem (rpg-mat-8.html?teorie=2-2); cokoli jiného (javascript:, //cizí.web) se změní na „#“. */
  const RE_ODKAZ = /^[A-Za-z0-9_.-][A-Za-z0-9_.\-/]*(\?[A-Za-z0-9_=&%.\-]*)?$/;
  function vysledekEl(v, href) {
    const mk = (tag, cls, rodic, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (rodic) rodic.appendChild(e); return e; };
    const a = mk('a', 'th-v');
    a.setAttribute('href', RE_ODKAZ.test(String(href)) ? String(href) : '#');
    a.setAttribute('data-klic', v.klic); a.setAttribute('data-g', v.g);
    const hlava = mk('span', 'th-hlava', a);
    mk('span', 'th-rok', hlava, v.g + '. ročník');
    zvyrazni(mk('span', 'th-nm', hlava), v.nazev, v.nazevZ);
    zvyrazni(mk('span', 'th-ob', a), v.oblast, v.oblastZ);
    if (v.pod) zvyrazni(mk('span', 'th-pod', a), v.pod, v.podZ);
    if (v.uryvek) { const u = mk('span', 'th-u', a); mk('span', 'th-pole', u, v.uryvek.popis); zvyrazni(mk('span', 'th-txt', u), v.uryvek.t, v.uryvek.z); }
    const zn = [v.inter && 'interaktivní', v.anim && 'animace', v.video && 'video'].filter(Boolean);
    if (zn.length) { const z = mk('span', 'th-zn', a); zn.forEach(x => mk('span', 'th-zna', z, x)); }
    return a;
  }
  /* Index se načítá až při hledání (≈ 250 kB, ≈ 85 kB po zabalení); stejný skript se nikdy nenačte dvakrát. */
  let slib = null;
  function nactiIndex(src) {
    if (root.RPG_TEORIE_INDEX) return Promise.resolve(root.RPG_TEORIE_INDEX);
    if (slib) return slib;
    slib = new Promise((ok, ne) => {
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = () => (root.RPG_TEORIE_INDEX ? ok(root.RPG_TEORIE_INDEX) : (slib = null, ne(new Error('Index teorie je prázdný.'))));
      s.onerror = () => { slib = null; ne(new Error('Index teorie se nenačetl.')); };
      document.head.appendChild(s);
    });
    return slib;
  }
  root.RPGTeorieHledani = { vytvor, normuj, tokeny, varianty, pripravToken, zvyrazni, vysledekEl, nactiIndex };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.RPGTeorieHledani;
})(typeof window !== 'undefined' ? window : globalThis);
