/* ════════════════════════════════════════════════════════════════════
   rpg-sprite-core.js — sdílené jádro pixel-art bojové scény (fáze 02)
   ────────────────────────────────────────────────────────────────────
   Obsahuje VŠECHNO, co je napříč ročníky stejné: plátno, smyčka snímků,
   kreslení spritu, celočíselné škálování, rim light, kontaktní stín,
   časování úderu, systém efektů, rm() guard, strop částic.

   NEOBSAHUJE nic tématického. Mřížky, palety a pozadí dodává „popis
   světa" (world descriptor) — viz rpg-sprites-9.js.

   Použití v ročníkovém souboru (poslední řádek souboru):
     window.RPGSprites9 = RPGSpriteCore.create(WORLD9);

   Graceful: když se jádro nenačte, ročníkový soubor NIC nedefinuje
   (window.RPGSprites9 zůstane undefined) a hra spadne na emoji animace,
   jak to dělá dnes při nenačteném modulu. Žádná záložní kopie enginu.
   ════════════════════════════════════════════════════════════════════ */
window.RPGSpriteCore = (function () {
  'use strict';

  const VERSION = '1.0.0';
  const FRAME_MS = 130;      // přepínání snímků spritu
  const FX_CAP   = 48;       // Chromebook: strop všech částic naráz
  const SMOKE_CAP = 10;      // kouř je nejdražší (velké průhledné čtverce)

  /* ── časování úderu (ms od začátku akce) ──
     Držet tyhle hodnoty — jsou naladěné tak, aby úder „sedl". */
  const T = {
    WINDUP:    110,   // nápřah (hrdina se zakloní o 4 % vzdálenosti dozadu)
    IMPACT:    260,   // zásah — flash bosse, oblouk, boom
    HOLD:        2,   // zámraz: 2 snímky (~32 ms) se scéna vůbec neposune
    KB:          7,   // odhození bosse v px (pak exponenciální návrat 0.88/snímek ≈ 200 ms)
    FLASH:     130,   // jak dlouho boss svítí bíle
    SLASH:     540,   // celá délka výpadu (nápřah + zásah + dojezd)
    SHOOT:     320,
    CAST:      500,
    TELEGRAPH: 520,   // boss: blikající „!" před útokem
    PROJ:      480,   // let projektilu bosse
    HIT:       420    // jak dlouho drží hrdina pózu zásahu
  };

  const rm = () => document.documentElement.classList.contains('reduced-motion');

  /* ── barvy ── */
  function rgbOf(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function lum(hex) {
    const c = rgbOf(hex).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
  function mixWhite(hex, t) {
    const [r, g, b] = rgbOf(hex), f = v => Math.round(v + (255 - v) * t);
    return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  /* Rim light musí být vidět i tam, kde má oblast tmavý neon.
     Práh 0.28 relativní luminance ⇒ proti pozadí arény (L ≤ 0.03) vždy ≥ 3.0 kontrast. */
  const RIM_MIN_L = 0.28;
  function rimColor(hex) {
    let t = 0, c = hex;
    while (lum(c) < RIM_MIN_L && t < 0.9) { t += 0.08; c = mixWhite(hex, t); }
    return c;
  }
  function rgbTriple(hex) { return rgbOf(hex).join(','); }

  /* deterministický seedovaný RNG → stejná oblast = stejné rozložení pozadí */
  function srnd(seed) {
    let s = (seed * 2654435761) >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  /* ════════════════════════════════════════════════════════════════
     create(world) → veřejné API jednoho ročníku
     ════════════════════════════════════════════════════════════════ */
  function create(world) {
    const AR = Object.assign({ h: 200, groundPad: 14, heroX: 0.12, bossX: 0.58 }, world.arena || {});
    const HS = world.hero, BS = world.bosses, AL = world.ally || null;
    const COMMON = BS.common || {};
    const AREAS = world.areas || {};
    /* Přepínač vzhledu. V README stojí, že rim light a kontaktní stín
       „svět nedostane, dokud se nevymění mřížky" — v dodaném jádru na to
       ale nebyl žádný prostředek: contactShadow() se volal bezpodmínečně
       a rim se aplikoval na každé K na osvětlené hraně. Bez toho nejde
       splnit slíbená NULOVÁ vizuální změna ve fázi 02.
       Výchozí je zapnuto, takže svět fáze 03 se chová přesně podle návrhu;
       svět fáze 02 si obojí vypne a vykreslí se jako starý engine. */
    const LOOK = Object.assign({ rim: true, shadow: true }, world.look || {});
    const AREA_MAX = Object.keys(AREAS).length || 7;

    let cv = null, ctx = null, raf = 0, lastT = 0, lastNow = 0, tick = 0, hold = 0;
    let bgc = null, bgf = null, bgx = null, bgKey = '';
    let curArea = 1, curBoss = null, hiddenEmoji = null, activeSkin = null;   // curBoss = klíč kresby bosse (viz bossKey)

    /* ── HD režim (pilot, 16. 12. 2026) ──
       Plátno arény má 359×200 bodů a prohlížeč ho na Retině jen zdvojí; sprity mají buňku 5 px (10 bodů displeje), takže je
       aréna hrubá. V HD režimu má bitmapa tolik bodů, kolik má displej (KX bodů na logický px) a sprity se kreslí ostře,
       a kde je svět má, z ručně dokreslených mřížek ve 2× jemnějším rozlišení (`drawSpriteHD`). Logické souřadnice (šířka LW × výška AR.h v CSS px, rozmístění, kolize) se NEMĚNÍ,
       takže všechno, co kreslí v logických px (pozadí, aura, mazlíček, efekty), funguje beze změny — jen ostřeji.
       Od 22. 12. 2026 je výchozí ZAPNUTO (Vojtův pokyn „až budou všechny hotové, zapnout automaticky“); `?hd=0` v adrese ho vypne,
       `?hd=1` zase zapne, svět ho může odmítnout přes `world.arena.hd = false`. Mimo HD je chování původní (KX = 1, lw() = cv.width);
       v Node (bez `location`, testy původních kreseb) je vypnuto. */
    /* `?hd=1` / `?hd=0` se v zařízení PAMATUJE (localStorage `RPG_HD`), aby HD platilo i na dalších stránkách — hub, jiný ročník,
       návrat z mapy (19. 12. 2026, Vojta: „rozšířit všude“). Bez parametru se čte uložená volba; bez ní (i když úložiště nejde číst) platí výchozí.
       Stejné pravidlo má `rpg-hero-portraits.js` pro hub a konzoli — měň obě místa. */
    const HD0 = (function () {
      if (typeof location === 'undefined') return false;
      try {
        const m = /[?&]hd=([01])(?:&|$)/.exec(location.search);
        if (m) { try { localStorage.setItem('RPG_HD', m[1]); } catch (e) {} return m[1] === '1'; }
        const s = localStorage.getItem('RPG_HD'); return s === '1' ? true : s === '0' ? false : null;
      } catch (e) { return null; }
    })();
    let HD = HD0 !== null ? HD0 : AR.hd !== false;
    let KX = 1, LW = 0, VH = AR.h, ZM = 1;      // ZM = zvětšení plátna, VH = výška scény v logických px (AR.h, na tabletu na šířku a na počítači víc: --bt-vyska)
    const lw = () => (HD ? LW : cv.width);
    function hdK(z) {
      const d = (typeof window !== 'undefined' && window.devicePixelRatio) || 1, k = d * z;
      if (k > 3 && k % 2 === 0) return k / 2 <= 3 ? k / 2 : 3;      // 4 body displeje: bitmapa 2×, prohlížeč ji zvětší přesně dvakrát (strop 3 by dal nerovné body)
      /* iPad (2 × 1,5 = 3 body): bod kresby má 8 bodů displeje, takže stačí poloviční bitmapa s bodem 4 a přesně dvojnásobné zvětšení prohlížečem.
         Vypadá stejně a kreslí čtvrtinu plochy (velká aréna jinak na zpomaleném procesoru spadla z 53–61 na 35–40 snímků za sekundu). */
      if (z === 1.5 && k === 3 && Math.round(HS.scale * 1.5) === 2 * Math.round(HS.scale * 0.75)) return 1.5;
      return Math.min(3, Math.max(1, k));
    }

    const ST = {
      hero: { mode: 'idle', t: 0, hpFrac: 1 },
      boss: { mode: 'gone', t: 0, flash: 0, progress: 0, kb: 0 },
      fx: []
    };

    const rimCache = {};
    function areaRim(a) {
      if (!rimCache[a]) rimCache[a] = rimColor((AREAS[a] || {}).neon || '#ffffff');
      return rimCache[a];
    }
    function areaNeon(a) { return (AREAS[a] || AREAS[1] || {}).neon || '#ffffff'; }

    /* ── palety hrdiny (+ skiny z obchodu) ── */
    function heroPal() {
      const sk = HS.skins && HS.skins[activeSkin];
      return sk ? Object.assign({}, HS.pal, sk) : HS.pal;
    }
    function setSkin(key) { activeSkin = (HS.skins && HS.skins[key]) ? key : null; }
    /* Paleta hrdiny v ZADANÉM skinu, bez zásahu do skinu hráče (`activeSkin`): spolužák v žebříčku nebo v čekárně souboje. Neznámý klíč
       (i `__proto__`) a `null` dají výchozí paletu světa. */
    function heroPalFor(key) {
      const sk = (typeof key === 'string' && HS.skins && Object.prototype.hasOwnProperty.call(HS.skins, key)) ? HS.skins[key] : null;
      return sk ? Object.assign({}, HS.pal, sk) : HS.pal;
    }
    /* Aura a štítek jména z obchodu (rpg-kosmetika.js). Kreslí se PŘED hrdinou — nikdy ho nezakryje; při chybě se vypne. */
    let AURA = null;
    function setAura(fn) { AURA = (typeof fn === 'function') ? fn : null; }
    /* Nános tématu z obchodu (rpg-temata.js). Kreslí se po pozadí světa, před postavami; při chybě se vypne. */
    let THEMEFX = null;
    function setThemeFx(fn) { THEMEFX = (typeof fn === 'function') ? fn : null; }
    /* Mazlíček z obchodu (`RPGMazlicci`) nahradí světového parťáka. Funkce dostane plátno a okolnosti (poloha, čas, stav hrdiny
       a bosse) a vrátí střed mazlíčka; kreslí jen na plátno, takže nemůže zasáhnout do ovládání. Při jakékoli chybě se
       vypne a vrátí se parťák. */
    let PET = null;
    function setPet(fn) { PET = (typeof fn === 'function') ? fn : null; }

    /* ── plátno ── */
    function attach(topEl) {
      if (cv && cv.isConnected && cv.parentNode === topEl && ctx) return;
      // Osiřelé plátno (hra se překreslila / modul se načetl znovu) zahoď a začni znovu,
      // ať v aréně nezůstane černý čtverec, do kterého nikdo nekreslí.
      if (cv && cv.parentNode) cv.parentNode.removeChild(cv);
      const old = topEl.querySelectorAll('#bt-arena');
      for (let i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      cv = document.createElement('canvas');
      cv.id = 'bt-arena';
      cv.style.cssText = 'display:block;width:100%;height:' + AR.h + 'px;image-rendering:pixelated;position:relative;z-index:2';
      const mon = document.getElementById('bt-mon');
      if (mon) { mon.style.display = 'none'; hiddenEmoji = mon; }
      const anchor = topEl.querySelector('.bt-mname');
      if (anchor) topEl.insertBefore(cv, anchor); else topEl.appendChild(cv);
      resize();
      ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      if (!raf) loop(performance.now());
    }
    function detach() {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (cv && cv.parentNode) cv.parentNode.removeChild(cv);
      if (hiddenEmoji) { hiddenEmoji.style.display = ''; hiddenEmoji = null; }
      cv = null; ctx = null; bgc = null; bgx = null; bgf = null; bgKey = '';
      ST.fx.length = 0;
    }
    const active = () => !!(cv && cv.isConnected);

    /* Celočíselné zvětšení plátna na velké obrazovce (monitor, dataprojektor): stránka
       nastaví --bt-zoom: 2, bitmapa zůstane stejně velká jako dřív (CSS šířka / 2) a
       prohlížeč ji zvětší přesně dvakrát (image-rendering: pixelated), takže se rozložení
       aréna → hrdina / boss nezmění a pixely jsou stále celé. Bez vlastnosti = 1. */
    /* Zvětšení 1,5 smí jen tam, kde z něj vyjde celý počet bodů displeje (iPad: poměr 2 × 1,5 = 3), jinak se zaokrouhlí na 1.
       Výšku scény (--bt-vyska, logické px) čtou stejná místa: vyšší scéna = víc oblohy, postavy stojí dál na zemi. */
    function miry() {
      if (!cv || typeof getComputedStyle !== 'function') return { z: 1, h: AR.h };      // napodobené DOM v Node testech funkci nemá
      const s = getComputedStyle(cv), z = parseFloat(s.getPropertyValue('--bt-zoom')), h = parseFloat(s.getPropertyValue('--bt-vyska'));
      const d = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
      return { z: z >= 2 ? 2 : (z === 1.5 && HD && (d * 1.5) % 1 === 0) ? 1.5 : 1, h: h > AR.h ? Math.min(400, Math.round(h)) : AR.h };
    }
    function resize() {
      if (!cv) return;
      const m = miry(), z = m.z; VH = m.h; ZM = z;
      cv.style.height = (VH * z) + 'px';
      const w = Math.round((cv.clientWidth || 600 * z) / z);
      if (HD) {
        LW = w; KX = hdK(z);
        cv.width = Math.round((cv.clientWidth || w * z) * KX / z); cv.height = Math.round(VH * KX);   // bod na bod displeje i u šířky nedělitelné zvětšením
        cv.style.imageRendering = 'pixelated';   // vždy ostře: při měřítku Windows 125/150 % (KX 1,25/1,5) 'auto' plátno rozmazalo (17. 12. 2026)
      } else {
        cv.width = w; cv.height = VH;
      }
      bgKey = '';                       // vynutí překreslení statického pozadí
    }

    /* ── kreslení spritu ──
       Znak '.' = průhledný. Znak 'O' = rim light (barvu NEURČUJE paleta,
       dodává ji jádro z neonu oblasti). Obrys 'K' se na horní a přivrácené
       hraně přebarví na rim — proto je silueta na tmavém pozadí vidět.
       Neznámý znak = magenta #f0f (záměrný signál chyby, hlídá test). */
    function isOpaque(g, r, c) { return !!(g[r] && g[r][c] && g[r][c] !== '.'); }
    /* Kolik řádků mřížky je SKUTEČNĚ pokreslených. Spodní prázdné řádky se
       nepočítají — jinak sprite „stojí" o ty řádky výš a stejně tak vysoko visel
       kontaktní stín i hrdina ve Věži legend. */
    const prMemo = new Map();
    function paintedRows(grid) {
      if (prMemo.has(grid)) return prMemo.get(grid);
      let e = 0;
      for (let r = grid.length - 1; r >= 0 && /^\.+$/.test(grid[r]); r--) e++;
      const n = grid.length - e;
      prMemo.set(grid, n);
      return n;
    }
    const HERO_PAINT = paintedRows(HS.grids.idle[0]);
    /* Kotva hrdiny k zemi. Normálně = počet pokreslených řádků, takže
       chodidla stojí na podlaze. Starý engine 1. stupně ale kotvil podle
       PEVNÉ výšky mřížky (24), a protože 4. ročník má 23 pokreslených
       řádků a 5. ročník 22, vyšla by mu postava o 5 resp. 10 px níž.
       U 6.–9. se obojí shodovalo (24 z 24), takže se to při jejich portu
       neprojevilo. `anchorRows` slouží jen kroku A; nové mřížky ho nemají
       a kotví se podle kresby. */
    const HERO_ANCHOR = (HS.anchorRows != null) ? HS.anchorRows : HERO_PAINT;
    function onLitEdge(g, r, c, flip) {
      return !isOpaque(g, r - 1, c) || !isOpaque(g, r, flip ? c + 1 : c - 1);
    }
    function spriteCells(g, grid, pal, x, y, sc, flip, flash, rim) {
      for (let r = 0; r < grid.length; r++) {
        const row = grid[r];
        for (let c = 0; c < row.length; c++) {
          const ch = row[c];
          if (ch === '.') continue;
          let col;
          if (flash) col = '#ffffff';
          else if (ch === 'O') col = rim;
          else if (ch === 'K' && rim && onLitEdge(grid, r, c, flip)) col = rim;
          else col = pal[ch] || COMMON[ch] || '#f0f';
          g.fillStyle = col;
          const px = flip ? x + (row.length - 1 - c) * sc : x + c * sc;
          g.fillRect(px, y + r * sc, sc, sc);
        }
      }
    }

    function drawSprite(g, grid, pal, x, y, sc, flip, flash, rim) {
      if (HD && g === ctx && sc * KX >= 2) { drawSpriteHD(g, grid, pal, x, y, sc, flip, flash, rim); return; }
      spriteCells(g, grid, pal, x, y, sc, flip, flash, rim);
    }

    /* ── HD sprity (od 17. 12. 2026 bez strojového vyhlazení) ──
       Svět může ke každé mřížce dodat RUČNĚ dokreslenou mřížku ve 2× jemnějším rozlišení (`hero.hd`, `ally.hd`,
       `bosses.hd` se stejnou stavbou jako `grids`); HDART je převodník mřížka → HD mřížka. Mřížka se původním kreslením
       (`spriteCells`: rim, obrys i záblesk zůstanou stejné) upeče 1 bod na buňku a kreslí se OSTŘE (bez filtru) na stejné
       pole jako původní mřížka. HD mřížka se použije jen tam, kde na její bod vyjdou aspoň 2 body displeje (sc × KX ≥ 4),
       jinak a u mřížek bez HD kresby se kreslí ostře původní mřížka. Dřívější Scale2x + filtr si tvary domýšlel a vypadal
       uměle (Vojta 16. 12. 2026), proto je pryč. Bitmapa se pamatuje podle mřížky, palety (skin), převrácení, záblesku a rim.
       Neznámý znak v mřížce zůstane magenta (stejně jako v `spriteCells`), takže test `sprite-magenta` platí dál. */
    const HDART = new Map();
    (function pair(base, hd) {
      if (!base || !hd) return;
      if (typeof base[0] === 'string') { if (typeof hd[0] === 'string') HDART.set(base, hd); return; }
      if (Array.isArray(base)) base.forEach((b, i) => pair(b, hd[i]));
      else Object.keys(base).forEach(k => pair(base[k], hd[k]));
    })(HS.grids, HS.hd);
    if (AL) (function pairAl() { (AL.grids || []).forEach((b, i) => { if (AL.hd && AL.hd[i]) HDART.set(b, AL.hd[i]); }); })();
    const hdBake = new WeakMap();                 // mřížka → Map(klíč → plátno)
    function palSig(pal) { let s = ''; for (const k in pal) s += k + pal[k]; return s; }
    function bakeHD(grid, pal, flip, flash, rim) {
      const rows = grid.length; let cols = 0;
      for (let r = 0; r < rows; r++) if (grid[r].length > cols) cols = grid[r].length;
      const c0 = document.createElement('canvas'); c0.width = cols; c0.height = rows;
      spriteCells(c0.getContext('2d'), grid, pal, 0, 0, 1, flip, flash, rim);
      return c0;
    }
    /* Bod kresby musí na displeji vyjít na CELÝ počet bodů, jinak má každý bod jinou šířku (2,5 / 3,125 / 3,75 bodu při měřítku
       Windows 100 / 125 / 150 %) a při pohybu se kresba vlní (Vojta 17. 12. 2026: „pořád divné“, díval se na počítači).
       Proto se velikost bodu zaokrouhlí a sprite se kreslí v bodech displeje, ukotvený středem a spodkem svého pole.
       HD kresba se vezme jen tam, kde její bod vyjde aspoň na 3 body (hrdina: 5 × KX / 2 ≥ 2,75), jinak ostře původní. */
    function hdArtOn() { return HD && HS.scale * KX / 2 >= 2.75; }
    function drawSpriteHD(g, grid, pal, x, y, sc, flip, flash, rim) {
      const hd = hdArtOn() ? HDART.get(grid) : null, src = hd || grid, f = hd ? 2 : 1;
      let m = hdBake.get(src);
      if (!m) { m = new Map(); hdBake.set(src, m); }
      const key = (flip ? 'f' : 'n') + (flash ? 'w' : 'c') + '|' + (rim || '') + '|' + palSig(pal);
      let bm = m.get(key);
      if (!bm) { bm = bakeHD(src, pal, flip, flash, rim); if (m.size > 24) m.clear(); m.set(key, bm); }
      // bod v celých bodech displeje, zaokrouhlený VZHLEDEM K HRDINOVI: při 125 % má hrdina 3,125 → 3 a parťák (měřítko 4) 2,5;
      // samostatné zaokrouhlení dalo parťákovi 3 = o 20 % větší a lezl hrdinovi do ruky, round(4/5 × 3) = 2 drží poměr blíž (17. 12. 2026)
      const ph = Math.max(1, Math.round(HS.scale * KX / f));
      blitPx(g, bm, Math.max(1, Math.round(sc / HS.scale * ph)), (x + bm.width * sc / f / 2) * KX, (y + bm.height * sc / f) * KX);
    }
    /* bitmapa `bm` s bodem P bodů displeje, střed vodorovně v cx, spodek v by (obojí v bodech displeje) */
    function blitPx(g, bm, P, cx, by) {
      const wD = bm.width * P, hD = bm.height * P;
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
      g.drawImage(bm, Math.round(cx - wD / 2), Math.round(by) - hD, wD, hD);
      g.restore();
    }
    /* ── efekty v HD: stejná mřížka jako bod HD kresby (P bodů displeje), střely jako kulaté pixelové tvary ──
       Mimo HD se kreslí přesně jako dřív (`fq` volá rovnou `ctx.fillRect`). */
    function fxP() { return Math.max(1, Math.round(HS.scale * KX / 2)); }
    function fq(x, y, w, h) {
      if (!HD) { ctx.fillRect(x, y, w, h); return; }
      const P = fxP(), gx = Math.round(x * KX / P) * P, gy = Math.round(y * KX / P) * P;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillRect(gx, gy, Math.max(P, Math.round(w * KX / P) * P), Math.max(P, Math.round(h * KX / P) * P));
      ctx.restore();
    }
    /* tvar vyplněný čtverečky téže mřížky: `je(x, y)` říká, jestli střed bodu (logické px) do tvaru patří (stín, švih meče, rázová vlna) */
    function body(x0, y0, x1, y1, je) {
      const P = fxP(), q = P / KX;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (let j = Math.floor(y0 / q); j * q < y1; j++) for (let i = Math.floor(x0 / q), z = null; i * q < x1 + 2 * q; i++) {
        const t = i * q < x1 + q && je((i + 0.5) * q, (j + 0.5) * q);
        if (t && z === null) z = i; else if (!t && z !== null) { ctx.fillRect(z * P, j * P, (i - z) * P, P); z = null; }
      }
      ctx.restore();
    }
    /* oblouk o tloušťce tl; v HD z bodů mřížky, jinak čarou jako dřív (barva v obou případech ve strokeStyle) */
    function oblouk(x, y, r, tl, od, po) {
      if (!HD) { ctx.beginPath(); ctx.arc(x, y, r, od, po); ctx.stroke(); return; }
      const t = Math.max(tl, fxP() / KX) / 2, m = r + t, cely = po - od >= Math.PI * 2 - 0.01; ctx.fillStyle = ctx.strokeStyle;
      body(x - m, y - m, x + m, y + m, (X, Y) => { const d = Math.hypot(X - x, Y - y); if (Math.abs(d - r) > t) return false; if (cely) return true; let a = Math.atan2(Y - y, X - x); while (a < od) a += Math.PI * 2; return a <= po; });
    }
    function kruh(n, ch, hl) {                    // plný kruh n × n bodů ze znaku ch, volitelně lesk hl vlevo nahoře
      const r = n / 2, out = [];
      for (let y = 0; y < n; y++) { let row = ''; for (let x = 0; x < n; x++) { const dx = x + 0.5 - r, dy = y + 0.5 - r, d = dx * dx + dy * dy;
        row += d > r * r ? '.' : (hl && dx < -r * 0.15 && dy < -r * 0.15 && d < r * r * 0.45) ? hl : (d > (r - 1) * (r - 1) ? ch.toLowerCase() : ch); }
        out.push(row); }
      return out;
    }
    const FXG = { k6: kruh(6, 'C', 'W'), k8: kruh(8, 'C', 'W'), k10: kruh(10, 'C', 'W'), h12: kruh(12, 'C'), h16: kruh(16, 'C') };
    const fxBake = new Map();
    function fxSprite(name, col, dark, cx, cy, alpha) {
      const key = name + col + dark;
      let bm = fxBake.get(key);
      if (!bm) { bm = bakeHD(FXG[name], { C: col, c: dark, W: '#ffffff' }, false, false, null); if (fxBake.size > 40) fxBake.clear(); fxBake.set(key, bm); }
      const P = fxP(), a = ctx.globalAlpha;
      if (alpha != null) ctx.globalAlpha = a * alpha;
      blitPx(ctx, bm, P, cx * KX, cy * KX + bm.height * P / 2);
      ctx.globalAlpha = a;
    }

    /* ── kontaktní stín ──
       elipsa pod nohama; `lift` 0–1 = jak vysoko je sprite nad zemí
       (stín se zmenší a zesvětlí, aby bylo poznat odlepení). */
    function contactShadow(cx, feetY, wpx, sc, lift) {
      if (!LOOK.shadow) return;
      const l = Math.max(0, Math.min(1, lift || 0));
      ctx.save();
      ctx.globalAlpha = 0.40 - 0.18 * l;
      ctx.fillStyle = '#000';
      const sy = feetY + Math.max(1, sc * 0.4), rx = wpx * 0.27 * (1 - 0.4 * l), ry = Math.max(2, sc * 0.9) * (1 - 0.3 * l);
      if (HD) body(cx - rx, sy - ry, cx + rx, sy + ry, (x, y) => (x - cx) * (x - cx) / (rx * rx) + (y - sy) * (y - sy) / (ry * ry) <= 1);
      else { ctx.beginPath(); ctx.ellipse(cx, sy, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }

    /* ── pozadí: statické vrstvy jednou do off-screen plátna ──
       Chromebook: v každém snímku se jen překlopí bitmapa a dokreslí
       ta hrstka pohyblivých vrstev. Žádné filtry, žádný blur. */
    function bgEnv(now) {
      const neon = areaNeon(curArea), t = rgbTriple(neon);
      return {
        w: lw(), h: VH, area: curArea, neon: neon, hd: HD, k: KX,
        horizon: Math.round(VH * (world.backdrop && world.backdrop.horizon || 0.46)),
        ground: VH - AR.groundPad,
        rgba: a => 'rgba(' + t + ',' + a + ')',
        /* Seed si určuje SVĚT. Dřív tu bylo natvrdo `curArea * 173 + 11`,
           což je seed devítky — pro kterou se jádro psalo. Ostatní ročníky
           mají vlastní (g6 `*97+13`, g7 `*131+7`, g8 `*149+5`) a s cizím
           seedem by se jim rozložení hvězd a věží po refaktoru posunulo,
           takže by nešlo ověřit „nulovou vizuální změnu". */
        rnd: srnd((world.backdrop && world.backdrop.seed)
                    ? world.backdrop.seed(curArea) : curArea * 173 + 11),
        now: now || 0, animOK: !rm()
      };
    }
    /* Barvy statického pozadí na stupně po STUPEN s pravidelným rozptylem 4 × 4 (Bayer): plynulý přechod by v hrubé mřížce vypadal rozmazaně. */
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16), STUPEN = 6;
    function odstupnuj(g, w, h) {
      let im; try { im = g.getImageData(0, 0, w, h); } catch (e) { return; }
      const d = im.data;
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { if (!d[i + 3]) continue; const b = BAYER[(y & 3) * 4 + (x & 3)];
        for (let k = 0; k < 4; k++) d[i + k] = Math.min(255, Math.floor(d[i + k] / STUPEN + b) * STUPEN); if (d[i + 3] > 245) d[i + 3] = 255; }
      g.putImageData(im, 0, 0);
    }
    function drawBackdrop(now) {
      /* `fullAnim` = svět si pohyblivé pozadí kreslí CELÉ v paintAnim.
         Pak se podkladová keš nepřekládá, jinak by se poloprůhledné
         vrstvy (opar, planeta) složily dvakrát a pozadí by zesvětlalo.
         Pod reduced-motion se stejně kreslí jen keš, takže úspora
         pro slabé stroje zůstává. */
      /* HD pozadí (volitelné): svět může dodat `paintStaticHD` (jednou do keše) a `paintAnimHD` (každý snímek); pak se
         nepoužije `fullAnim`, protože HD pozadí je rozdělené na statickou a pohyblivou vrstvu. Bez nich platí původní malíř. */
      const BD = world.backdrop, hdB = HD && BD && typeof BD.paintStaticHD === 'function';
      /* HD pozadí v mřížce hrdiny (25. 12. 2026, Vojta: „převést vše do pixelů“): malíři světů kreslí hladké tvary, ale do MALÉHO plátna, kde
         jeden bod = bod kresby hrdiny (`fxP()` bodů displeje), a to se bez vyhlazení zvětší. Statická vrstva se navíc zaokrouhlí na stupně
         s rozptylem (viz `odstupnuj`), takže z přechodů jsou vzorky bodů. Měřítko se dorovná, aby malé plátno bylo plné až do kraje (jinak zbyde
         vpravo poloprůhledný sloupec). Snímek je levnější než dřív: vyplňuje se P²krát míň bodů. */
      if (hdB) {
        const P = fxP(), w = Math.ceil(cv.width / P), h = Math.ceil(cv.height / P), key = 'p' + lw() + 'x' + VH + '@' + curArea + 'k' + KX + '/' + P;
        if (key !== bgKey) {
          if (!bgc) bgc = document.createElement('canvas'); if (!bgf) bgf = document.createElement('canvas');
          bgc.width = bgf.width = w; bgc.height = bgf.height = h; bgx = bgc.getContext('2d', { willReadFrequently: true });
          bgx.setTransform(w / lw(), 0, 0, h / VH, 0, 0); BD.paintStaticHD(bgx, bgEnv(0)); odstupnuj(bgx, w, h); bgKey = key;
        }
        const f = bgf.getContext('2d'); f.setTransform(1, 0, 0, 1, 0, 0); f.globalAlpha = 1; f.clearRect(0, 0, w, h); f.drawImage(bgc, 0, 0);
        if (!rm() && BD.paintAnimHD) { f.save(); f.setTransform(w / lw(), 0, 0, h / VH, 0, 0); BD.paintAnimHD(f, bgEnv(now)); f.restore(); }
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(bgf, 0, 0, w * P, h * P); ctx.restore();
      } else {
      const full = !rm() && BD && BD.fullAnim;
      const key = lw() + 'x' + VH + '@' + curArea + (HD ? 'k' + KX : '');
      if (!full && key !== bgKey) {
        if (!bgc) bgc = document.createElement('canvas');
        bgc.width = cv.width; bgc.height = cv.height;
        bgx = bgc.getContext('2d');
        if (HD) bgx.setTransform(KX, 0, 0, KX, 0, 0);
        bgx.imageSmoothingEnabled = false;
        bgx.clearRect(0, 0, bgc.width, bgc.height);
        if (BD && BD.paintStatic) BD.paintStatic(bgx, bgEnv(0));
        bgKey = key;
      }
      if (!full) {
        if (HD) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bgc, 0, 0); ctx.restore(); }   // bitmapa pozadí 1:1 do bitmapy plátna
        else ctx.drawImage(bgc, 0, 0);
      }
      if (!rm() && BD && BD.paintAnim) BD.paintAnim(ctx, bgEnv(now));
      }
      if (THEMEFX) {
        try { ctx.save(); THEMEFX(ctx, bgEnv(now)); ctx.restore(); }
        catch (e) { THEMEFX = null; ctx.restore(); }
      }
    }

    /* ── pozice ── */
    /* Vodorovné rozložení podle šířky plátna. Nad NARROW_W platí poměry světa
       (heroX, bossX). Na užším plátně (iPad na šířku 359–397 px, telefon) by
       poměry nechaly mezi parťákem a bossem 13–38 px, takže se při třesení
       bosse dotýkali — a pod 264 px byl parťák uvnitř bosse. Tam se hrdina
       posune doleva a boss se přisadí k pravému okraji (5 % rezerva pro odhození a třes); mezera mezi parťákem
       a bossem pak u všech sedmi světů vychází nejméně 60 px od šířky 340.
       Jediné místo pro obojí: kreslí podle něj engine i test rozestupu. */
    const NARROW_W = 540;
    function layoutX(W, bossCols) {
      if (W < NARROW_W) return { heroX: Math.round(W * 0.07), bossX: Math.round(W - bossCols * BS.scale - W * 0.05) };
      return { heroX: Math.round(W * AR.heroX), bossX: Math.round(W * AR.bossX) };
    }
    function heroPos() {
      return { x: layoutX(lw(), bossGrids()[0][0].length).heroX, y: (VH - AR.groundPad) - HERO_ANCHOR * HS.scale };
    }
    /* Čí kresba bosse se použije: vlastní kresba mise ('4-1', světy s `rpg-bossove-<ročník>.js`), jinak kresba oblasti ('4'),
       jinak první mise oblasti. Kresby misí se skládají až při čtení, proto se klíč hledá přes `in` a HD dvojice se zapíše
       teprve teď (`spawn`), ne pro všechny naráz při startu. */
    function bossKey(mid) {
      const k = [mid, curArea, curArea + '-1', 1].find(x => x != null && x in (BS.grids || {}));
      return k === undefined ? null : k;
    }
    const BEZ_BOSSE = [['.']];
    function bossGrids() {
      if (curBoss === null) curBoss = bossKey();
      if (curBoss === null) return BEZ_BOSSE;
      const g = BS.grids[curBoss], h = BS.hd && BS.hd[curBoss];
      if (h && !HDART.has(g[0])) g.forEach((b, i) => { if (h[i]) HDART.set(b, h[i]); });
      return g;
    }
    function bossPal() { bossGrids(); return (BS.pals || {})[curBoss] || {}; }
    function bossPos() {
      const fr = bossGrids(), rows = fr[0].length, sc = BS.scale;
      /* Základna bosse je vlastní hodnota, ne odvozená od hrdinovy.
         Starý engine devítky měl hrdinu na `h - groundPad` a bosse na
         pevných 186 px — bez tohohle by se boss posunul o 2 px. */
      const pad = (typeof AR.bossPad === 'number') ? AR.bossPad : AR.groundPad + 2;
      return { x: layoutX(lw(), fr[0][0].length).bossX, y: (VH - pad) - rows * sc, sc: sc, rows: rows, cols: fr[0][0].length };
    }
    function heroGrid() {
      const m = ST.hero.mode, G = HS.grids;
      if (m === 'windup') return G.windup || G.slash;
      if (m === 'slash') return G.slash;
      if (m === 'cast') return G.cast;
      if (m === 'shoot') return G.shoot;
      if (m === 'hit') return G.hit;
      return G.idle[rm() ? 0 : tick % G.idle.length];
    }

    /* ── efekty: strop, ať to na Chromebooku nezadrhne ── */
    function push(o) {
      if (ST.fx.length >= FX_CAP) return;
      if (o.kind === 'smoke') {
        let n = 0; for (let i = 0; i < ST.fx.length; i++) if (ST.fx[i].kind === 'smoke') n++;
        if (n >= SMOKE_CAP) return;
      }
      ST.fx.push(o);
    }
    function impact(f, rgb) {
      ST.boss.flash = T.FLASH; ST.boss.t = 0; ST.boss.kb = T.KB;
      hold = T.HOLD;
      push({ kind: 'boom', x: f.x1, y: f.y1, t: 0, rgb: rgb || (f.kind === 'orb' ? '25,230,230' : '244,208,63') });
    }

    /* ════════ render ════════ */
    function render(now) {
      if (!ctx) return;
      if (HD) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.setTransform(KX, 0, 0, KX, 0, 0);     // logické px → body bitmapy; po změně velikosti plátna se stav vrací na výchozí
        ctx.imageSmoothingEnabled = false;
      } else {
        ctx.clearRect(0, 0, cv.width, cv.height);   // mimo HD přesně jako dřív (napodobené 2D kontexty v Node testech `setTransform` nemají)
      }
      drawBackdrop(now);
      const hp = heroPos(), bp = bossPos();
      const bpal = Object.assign({}, COMMON, bossPal());
      const rim = LOOK.rim ? areaRim(curArea) : null;
      const b = ST.boss, h = ST.hero;

      /* ── boss ── */
      if (b.mode !== 'gone') {
        let by = bp.y, bx = bp.x, alpha = 1, bsc = bp.sc, lift = 0;
        if (b.mode === 'enter' && !rm()) {
          const p = Math.min(1, b.t / 900);
          if (p < 0.55) {
            by = bp.y - (1 - p / 0.55) * 130;
            alpha = (Math.floor(b.t / 70) % 3 === 0) ? 0.25 : 0.9;
            bsc = bp.sc * (0.4 + 0.6 * (p / 0.55));
            lift = 1 - p / 0.55;
          } else if (p < 0.75) { bsc = bp.sc; by = bp.y + 4; }
          if (p >= 1) { b.mode = 'idle'; b.t = 0; }
        } else if (b.mode === 'enter') { b.mode = 'idle'; }
        if (b.mode === 'charge') {
          if (!rm()) bx += Math.sin(b.t / 30) * 3;
          if (b.t > 650) { b.mode = 'idle'; b.t = 0; }
        }
        if (b.mode === 'defeat') {
          const p = Math.min(1, b.t / 900);
          alpha = 1 - p; by = bp.y + p * 30;
          if (p >= 1) b.mode = 'gone';
        }
        const frames = bossGrids();
        const grid = frames[rm() ? 0 : tick % frames.length];
        let empty = 0;
        for (let r = grid.length - 1; r >= 0 && /^\.+$/.test(grid[r]); r--) empty++;
        const floats = empty >= 3;
        if (b.mode === 'idle' && !rm()) {
          if (floats) { by += Math.sin(now / 480) * 4; lift = 0.5; }
          else bx += Math.sin(now / 620) * 1.5;
        }
        if (b.kb > 0.4) { bx += b.kb; b.kb *= 0.88; } else b.kb = 0;
        if (b.progress >= 0.52 && b.mode === 'idle' && !rm()) bx += Math.sin(now / 85) * (b.progress - 0.52) * 11;

        const feet = by + (grid.length - empty) * bsc;
        if (b.mode !== 'defeat') contactShadow(bx + bp.cols * bsc / 2, feet, bp.cols * bsc * 0.8, bsc, lift);

        ctx.globalAlpha = alpha;
        const off = (b.flash > 0 && !rm()) ? (b.t % 2 ? 2 : -2) : 0;
        drawSprite(ctx, grid, bpal, bx + off, by, bsc, false, b.flash > 0, rim);
        ctx.globalAlpha = 1;
        if (b.flash > 0) b.flash -= 16;

        /* poškození bosse ve třech stupních: jiskry → trhliny → kouř */
        if (b.progress > 0.22 && b.mode !== 'defeat' && b.mode !== 'gone' && !rm()) {
          if (Math.random() < Math.min(0.4, (b.progress - 0.22) * 0.55)) {
            push({ kind: 'spark', x: bx + (3 + Math.random() * 12) * bsc, y: by + (1 + Math.random() * 9) * bsc,
              vx: (Math.random() - 0.5) * 2.5, vy: -1.5 - Math.random() * 2, t: 0 });
          }
          if (b.progress >= 0.52) {
            const n = b.progress >= 0.72 ? 5 : 3;
            ctx.globalAlpha = Math.min(1, (b.progress - 0.52) * 2.4) * alpha * 0.65;
            ctx.fillStyle = '#ff5522';
            for (let k = 0; k < n; k++) {
              const cw = (2 + k % 3 + (b.t % 220 < 70 ? 1 : 0)) * bsc;
              ctx.fillRect(bx + (2 + k * 2) * bsc, by + (2 + k * 3) * bsc, cw, 2);
            }
            ctx.globalAlpha = 1;
            if (b.progress >= 0.72 && Math.random() < 0.18)
              push({ kind: 'smoke', x: bx + (3 + Math.random() * 12) * bsc, y: by + Math.random() * 4 * bsc,
                vx: (Math.random() - 0.5) * 1.2, vy: -0.9 - Math.random() * 0.8, t: 0 });
          }
        }
        /* telegraf útoku */
        if (b.mode === 'charge' && !rm() && Math.floor(b.t / 110) % 2 === 0) {
          ctx.fillStyle = COMMON.R || '#ff3355';
          const ex = bx + 9 * bsc - 4, ey = by - 34;
          ctx.fillRect(ex, ey, 8, 18); ctx.fillRect(ex, ey + 22, 8, 8);
        }
      }

      /* ── hrdina ── */
      let hx = hp.x, hy = hp.y;
      if ((h.mode === 'slash' || h.mode === 'windup') && !rm()) {
        const t = h.t, reach = bp.x - hp.x - (HS.cols - 4) * HS.scale;
        let d = 0;
        if (t < T.WINDUP) d = -0.04 * (t / T.WINDUP);
        else if (t < T.IMPACT) { const p = (t - T.WINDUP) / (T.IMPACT - T.WINDUP); d = p * p; }
        else { const p = Math.min(1, (t - T.IMPACT) / (T.SLASH - T.IMPACT)); d = 1 - p * (2 - p); }
        hx = hp.x + d * reach;
      }
      const hpf = h.hpFrac === undefined ? 1 : h.hpFrac;
      if (hpf <= 0.34) { hy += 3; if (!rm() && h.mode === 'idle') hx += Math.sin(now / 70) * 2; }
      if (AURA) {
        try {
          ctx.save();
          AURA(ctx, { x: hx, y: hy, w: HS.cols * HS.scale, h: HERO_PAINT * HS.scale, feet: hy + HERO_PAINT * HS.scale, S: HS.scale, now: now, rm: rm() });
          ctx.restore();
        } catch (e) { AURA = null; ctx.restore(); }
        ctx.globalAlpha = 1;
      }
      contactShadow(hx + HS.cols * HS.scale / 2, hy + HERO_PAINT * HS.scale, HS.cols * HS.scale, HS.scale, 0);
      drawSprite(ctx, heroGrid(), heroPal(), hx, hy, HS.scale, false, h.mode === 'hit', rim);

      /* šrámy a únava podle HP */
      if (hpf <= 0.67 && h.mode !== 'hit') {
        const bad = hpf <= 0.34, S = HS.scale;
        ctx.globalAlpha = 0.75; ctx.fillStyle = COMMON.R || '#ff3355';
        ctx.fillRect(hx + 4 * S, hy + 16 * S, 2 * S, 2);
        ctx.fillRect(hx + 7 * S, hy + 18 * S, 2 * S, 2);
        if (bad) { ctx.fillRect(hx + 5 * S, hy + 10 * S, 2 * S, 2); ctx.fillRect(hx + 8 * S, hy + 20 * S, 2 * S, 2); }
        ctx.globalAlpha = 1;
        if (!rm() && Math.random() < (bad ? 0.09 : 0.035))
          push({ kind: 'sweat', x: hx + (4 + Math.random() * 5) * S, y: hy + 7 * S,
            vx: (Math.random() - 0.5) * 0.8, vy: 1.1 + Math.random(), t: 0 });
        if (bad && !rm() && Math.random() < 0.06)
          push({ kind: 'smoke', x: hx + 11 * S, y: hy + 13 * S, vx: 0.5 + Math.random() * 0.5, vy: -0.4 - Math.random() * 0.4, t: 0 });
      }

      /* ── parťák (levituje vedle hrdiny) ── */
      if (AL) {
        /* Amplitudu houpání si určuje SVĚT: 2. stupeň má 6 px, 1. stupeň 5.
           Natvrdo zadaná šestka by 1. stupni změnila pohyb parťáka — pod
           reduced-motion by se to nepoznalo, protože tam je bob nulový. */
        const bob = rm() ? 0 : Math.sin(now / 380) * (AL.bob != null ? AL.bob : 6);
        /* Výchozí odsazení `(cols-2)*scale` drží parťáka na místě i po
           zvětšení hrdiny na 20 sloupců (fáze 03). Svět si ho ale může
           přepsat — fáze 02 má hrdinu ještě 18 sloupců široko a bez
           přepisu by parťák uskočil o 10 px doleva. */
        const adx = ((AL.dx != null) ? AL.dx : (HS.cols - 2) * HS.scale + 6) + (ZM > 1 ? 10 : 0);   // ve velké aréně o kousek dál: křídlo se dotýkalo hrdinovy ruky
        /* Svisle se parťák měří od ZEMĚ (`dy`), ne od temene hrdiny.
           Kotva k temeni znamená, že každá změna výšky hrdiny parťáka
           tiše přesune — a to se už jednou stalo: devítka po fázi 03
           vyrostla z 24 na 28 pokreslených řádků a parťák jí vyskočil
           o 20 px, z výšky trupu do výšky hlavy. Nikdo si to nevybral.
           Země je stabilní vztažný bod celé scény (stín, boss i podlaha
           se měří od ní), stejným vzorem už funguje `bossPad`.

           `dy` je vzdálenost od země ke SPODKU KRESBY, ne k horní hraně
           mřížky. Rozdíl se projeví, až parťák někdy povyroste: při
           14 pokreslených řádcích dávají obě kotvy shodně 34 px nad
           zemí, ale při 16 řádcích kotva k horní hraně spadne na 26 px
           (sprite se propadne k zemi), kdežto kotva ke spodku drží 34
           a sprite roste nahoru. Je to táž vada, jakou tenhle kód
           opravuje u hrdiny, jen o patro níž. */
        const alBottom = (VH - AR.groundPad) - AL.dy;
        const ay = (AL.dy != null)
          ? alBottom - paintedRows(AL.grids[0]) * AL.scale + bob
          : hp.y + 6 * HS.scale + bob;
        const ax = hp.x + adx;
        let petKresleny = false;
        if (PET) {
          try {
            ctx.save();
            const c = PET(ctx, { x: ax, feet: hp.y + HERO_PAINT * HS.scale + 1, S: AL.scale, now: now, rm: rm(), hero: ST.hero.mode, boss: ST.boss.mode, hpFrac: ST.hero.hpFrac });
            ctx.restore();
            if (c) { ST._ally = c; petKresleny = true; }
          } catch (e) { PET = null; ctx.restore(); }
          ctx.globalAlpha = 1;
        }
        if (!petKresleny) {
          drawSprite(ctx, AL.grids[rm() ? 0 : tick % AL.grids.length], AL.pal, ax, ay, AL.scale, false, false, rim);
          if (!rm() && AL.jet) {
            ctx.fillStyle = (tick % 2) ? AL.jet.hot : AL.jet.cold;
            AL.jet.at.forEach(p => ctx.fillRect(ax + p[0] * AL.scale, ay + p[1] * AL.scale, AL.scale, AL.scale));
          }
          ST._ally = { x: ax + 7 * AL.scale, y: ay + 7 * AL.scale };
        }
      }

      /* ── efekty ── */
      const gy = VH - 12;
      for (let i = ST.fx.length - 1; i >= 0; i--) {
        const f = ST.fx[i];
        f.t += 16;
        const k = f.kind;
        if (k === 'orb' || k === 'bolt') {
          const dur = k === 'orb' ? 420 : 260, p = Math.min(1, f.t / dur);
          const x = f.x0 + (f.x1 - f.x0) * p;
          const y = f.y0 + (f.y1 - f.y0) * p - (k === 'orb' ? Math.sin(p * Math.PI) * 36 : 0);
          const s = k === 'orb' ? 10 : 6;
          if (HD) {
            if (k === 'orb') { fxSprite('h16', '#19e6e6', '#19e6e6', x, y, 0.35); fxSprite('k8', '#19e6e6', '#0f9fb0', x, y); }
            else { fxSprite('h12', '#f4d03f', '#f4d03f', x, y, 0.35); fxSprite('k6', '#f4d03f', '#b8921a', x, y); }
          } else {
            ctx.fillStyle = k === 'orb' ? '#19e6e6' : '#f4d03f';
            ctx.fillRect(x - s / 2, y - s / 2, s, s);
            ctx.fillStyle = k === 'orb' ? 'rgba(25,230,230,.4)' : 'rgba(244,208,63,.4)';
            ctx.fillRect(x - s, y - s, s * 2, s * 2);
          }
          if (p >= 1) { ST.fx.splice(i, 1); impact(f); }
        } else if (k === 'bossproj') {
          const p = Math.min(1, f.t / T.PROJ);
          const x = f.x0 + (f.x1 - f.x0) * p, y = f.y0 + (f.y1 - f.y0) * p;
          if (HD) { fxSprite('h16', '#ff3355', '#ff3355', x, y, 0.35); fxSprite('k8', '#ff3355', '#a3122d', x, y); }
          else {
            ctx.fillStyle = '#ff3355'; ctx.fillRect(x - 5, y - 5, 10, 10);
            ctx.fillStyle = 'rgba(255,51,85,.4)'; ctx.fillRect(x - 9, y - 9, 18, 18);
          }
          if (p >= 1) {
            ST.fx.splice(i, 1);
            ST.hero.mode = 'hit'; ST.hero.t = 0; hold = T.HOLD;
            setTimeout(() => { if (ST.hero.mode === 'hit') { ST.hero.mode = 'idle'; ST.hero.t = 0; } }, T.HIT);
          }
        } else if (k === 'fireball') {
          const p = Math.min(1, f.t / 480);
          const x = f.x0 + (f.x1 - f.x0) * p, y = f.y0 + (f.y1 - f.y0) * p - Math.sin(p * Math.PI) * 30;
          if (HD) {
            ctx.fillStyle = 'rgba(255,119,51,.45)'; fq(x - 18 - 6 * Math.random(), y - 4, 12, 8);
            fxSprite('k10', '#ff7733', '#c4421a', x, y); fxSprite('k6', '#ffd24a', '#ffb02e', x + 1, y - 1);
          } else {
            ctx.fillStyle = '#ff7733'; ctx.fillRect(x - 8, y - 8, 16, 16);
            ctx.fillStyle = '#ffd24a'; ctx.fillRect(x - 4, y - 4, 8, 8);
            ctx.fillStyle = 'rgba(255,119,51,.45)'; ctx.fillRect(x - 18 - 6 * Math.random(), y - 5, 12, 10);
          }
          if (p >= 1) { ST.fx.splice(i, 1); impact(f, '255,119,51'); }
        } else if (k === 'lightning') {
          const p = Math.min(1, f.t / 320);
          if (f.t < 60 && !f.hitDone) { f.hitDone = 1; impact(f, '244,208,63'); }
          if (Math.floor(f.t / 60) % 2 === 0) {
            ctx.strokeStyle = '#fff7c0'; ctx.lineWidth = 4;
            ctx.beginPath();
            let yy = 0, xx = f.x1; ctx.moveTo(xx, yy);
            while (yy < f.y1) { yy += 22; xx = f.x1 + (Math.random() * 24 - 12); ctx.lineTo(xx, Math.min(yy, f.y1)); }
            ctx.stroke();
            ctx.strokeStyle = 'rgba(244,208,63,.5)'; ctx.lineWidth = 9; ctx.stroke();
          }
          if (p >= 1) ST.fx.splice(i, 1);
        } else if (k === 'ice') {
          const p = Math.min(1, f.t / 620);
          if (!f.hitDone && f.t > 80) { f.hitDone = 1; impact(f, '140,220,255'); }
          for (let q = 0; q < 6; q++) {
            const ang = q / 6 * Math.PI * 2 + 0.5, d = 18 + p * 26;
            const sx = f.x1 + Math.cos(ang) * d, sy = f.y1 + Math.sin(ang) * d;
            ctx.fillStyle = 'rgba(170,230,255,' + (1 - p) + ')'; fq(sx - 3, sy - 8, 6, 16);
            ctx.fillStyle = 'rgba(255,255,255,' + (0.8 - p * 0.8) + ')'; fq(sx - 1, sy - 5, 3, 9);
          }
          if (p >= 1) ST.fx.splice(i, 1);
        } else if (k === 'swamp') {
          const p = Math.min(1, f.t / 680);
          if (!f.hitDone && f.t > 250) { f.hitDone = 1; impact(f, '90,180,70'); }
          ctx.fillStyle = 'rgba(70,140,50,' + (0.55 - p * 0.5) + ')';
          fq(f.x1 - 56, f.gy - 8, 112, 12);
          for (let q = 0; q < 5; q++) {
            const ph = (p * 1.4 + q * 0.21) % 1, r2 = 4 + q % 3 * 2;
            ctx.fillStyle = 'rgba(120,210,90,' + (0.9 - ph) + ')';
            fq(f.x1 - 40 + q * 19 - r2 / 2, f.gy - 6 - ph * 52, r2, r2);
          }
          if (p >= 1) ST.fx.splice(i, 1);
        } else if (k === 'poison') {
          const p = Math.min(1, f.t / 680);
          if (!f.hitDone && f.t > 200) { f.hitDone = 1; impact(f, '150,255,90'); }
          for (let q = 0; q < 4; q++) {
            const ang = q * 1.7 + p * 2;
            const cx2 = f.x1 + Math.cos(ang) * 22, cy2 = f.y1 - 10 + Math.sin(ang) * 14 - p * 18;
            ctx.fillStyle = 'rgba(120,220,60,' + (0.5 - p * 0.45) + ')'; fq(cx2 - 11, cy2 - 8, 22, 16);
            ctx.fillStyle = 'rgba(190,255,120,' + (0.35 - p * 0.3) + ')'; fq(cx2 - 5, cy2 - 4, 10, 8);
          }
          if (p >= 1) ST.fx.splice(i, 1);
        } else if (k === 'spit') {
          const p = Math.min(1, f.t / 420);
          const x = f.x0 + (f.x1 - f.x0) * p, y = f.y0 + (f.y1 - f.y0) * p - Math.sin(p * Math.PI) * 48;
          const sc = f.col || '#8de84a';
          if (HD) { fxSprite('h12', sc, sc, x, y, 0.45); fxSprite('k6', sc, sc, x, y); }
          else { ctx.fillStyle = sc; fq(x - 4, y - 4, 8, 8); ctx.globalAlpha = 0.45; fq(x - 7, y - 7, 14, 14); ctx.globalAlpha = 1; }
          if (p >= 1) { ST.fx.splice(i, 1); impact(f, f.col ? rgbTriple(f.col) : '141,232,74'); }
        } else if (k === 'slasharc') {
          const p = Math.min(1, f.t / 240);
          ctx.strokeStyle = 'rgba(232,236,245,' + (1 - p) + ')'; ctx.lineWidth = 5;
          oblouk(f.x, f.y, 26 + p * 22, 5, -1.1 + p, 0.9 + p);
          if (p >= 1) ST.fx.splice(i, 1);
        } else if (k === 'boom') {
          const p = Math.min(1, f.t / 380);
          for (let q = 0; q < 8; q++) {
            const ang = q / 8 * Math.PI * 2, d = p * 38;
            ctx.fillStyle = 'rgba(' + f.rgb + ',' + (1 - p) + ')';
            fq(f.x + Math.cos(ang) * d - 3, f.y + Math.sin(ang) * d - 3, 6, 6);
          }
          if (p >= 1) ST.fx.splice(i, 1);
        } else if (k === 'spark') {
          f.x += f.vx; f.y += f.vy; f.vy += 0.1;
          const p = Math.min(1, f.t / 480);
          ctx.fillStyle = 'rgba(255,190,60,' + (1 - p) + ')'; fq(f.x - 2, f.y - 2, 4, 4);
          ctx.fillStyle = 'rgba(255,255,180,' + (0.6 - p * 0.6) + ')'; fq(f.x - 1, f.y - 1, 2, 2);
          if (p >= 1 || f.y > VH + 10) ST.fx.splice(i, 1);
        } else if (k === 'sweat') {
          f.x += f.vx; f.y += f.vy; f.vy += 0.15;
          const p = Math.min(1, f.t / 420);
          ctx.fillStyle = 'rgba(120,200,255,' + (1 - p) + ')'; fq(f.x - 2, f.y - 2, 4, 4);
          if (p >= 1 || f.y > VH + 10) ST.fx.splice(i, 1);
        } else if (k === 'smoke') {
          f.x += f.vx; f.y += f.vy;
          const p = Math.min(1, f.t / 700), s = 3 + p * 5;
          ctx.fillStyle = 'rgba(80,65,55,' + (0.45 - p * 0.44) + ')';
          fq(f.x - s / 2, f.y - s / 2, s, s);
          if (p >= 1 || f.y < -10) ST.fx.splice(i, 1);
        } else if (k === 'shock') {
          const p = Math.min(1, f.t / 260);
          ctx.strokeStyle = 'rgba(' + f.rgb + ',' + (0.9 - p * 0.9) + ')'; ctx.lineWidth = 4 - p * 3;
          oblouk(f.x, f.y, 8 + p * 58, 4 - p * 3, 0, Math.PI * 2);
          if (p >= 1) ST.fx.splice(i, 1);
        } else if (k === 'debris') {
          f.x += f.vx; f.y += f.vy; f.vy += 0.18; f.vx *= 0.99;
          const p = Math.min(1, f.t / 380), s = f.s || 4;
          ctx.fillStyle = 'rgba(' + f.rgb + ',' + (1 - p) + ')';
          fq(f.x - s / 2, f.y - s / 2, s, s);
          if (p >= 1 || f.y > VH + 12) ST.fx.splice(i, 1);
        } else { ST.fx.splice(i, 1); }
      }
      void gy;
    }

    /* ════════ smyčka ════════ */
    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (!ctx) return;
      // Bitmapa plátna musí mít stejnou šířku jako jeho CSS box, jinak
      // prohlížeč obraz roztáhne a sprity vypadají protáhle. Při attach()
      // ještě není hotový layout (clientWidth = 0), dorovná se to tady.
      if (cv.clientWidth) {
        const m = miry(), w = Math.round(cv.clientWidth / m.z);
        if (VH !== m.h || (HD ? LW !== w || KX !== hdK(m.z) : cv.width !== w)) resize();
      }
      // zámraz úderu: 2 snímky se scéna vůbec neposune
      if (hold > 0 && !rm()) { hold--; render(lastNow); return; }
      const dt = Math.min(64, now - lastT); lastT = now; lastNow = now;
      if (now - (loop._ft || 0) > FRAME_MS) { tick++; loop._ft = now; }
      ST.hero.t += dt; ST.boss.t += dt;
      render(now);
    }

    /* ════════ veřejné akce (API se NEMĚNÍ) ════════ */
    function setHeroHp(frac) {
      const f = +frac;
      ST.hero.hpFrac = isFinite(f) ? Math.max(0, Math.min(1, f)) : 1;
    }
    function spawn(areaId, startDmg, mid) {                    // mid = mise ('4-1'); bez ní kresba oblasti
      curArea = Math.max(1, Math.min(AREA_MAX, areaId | 0));
      curBoss = bossKey(mid);
      resize();
      ST.boss.mode = rm() ? 'idle' : 'enter';
      ST.boss.t = 0; ST.boss.flash = 0; ST.boss.kb = 0;
      ST.boss.progress = Math.max(0, Math.min(1, startDmg || 0));
      ST.hero.mode = 'idle'; ST.hero.t = 0; ST.hero.hpFrac = 1;
      ST.fx.length = 0;
    }
    /* Pozor: skutečná signatura v repu je setProgress(ratio).
       Hlavičkový komentář her uvádí (area, done) — bereme obojí. */
    function setProgress(a, b) {
      const r = (typeof b === 'number') ? b : a;
      ST.boss.progress = Math.max(0, Math.min(1, r || 0));
    }

    const ATTACKS = world.attacks || ['slash', 'orb', 'shoot', 'fireball', 'lightning', 'ice', 'swamp', 'poison'];
    let lastAtk = '';
    function heroAttack(isCrit, force) {
      if (!active()) return;
      let kind = force || ATTACKS[Math.floor(Math.random() * ATTACKS.length)];
      if (!force && kind === lastAtk) kind = ATTACKS[(ATTACKS.indexOf(kind) + 1) % ATTACKS.length];
      lastAtk = kind;
      const hp = heroPos(), bp = bossPos();
      const bcx = bp.x + bp.cols * bp.sc / 2, bcy = bp.y + 9 * bp.sc;
      if (rm()) { ST.boss.flash = T.FLASH; ST.boss.t = 0; return; }
      ST.hero.mode = kind === 'slash' ? 'windup' : kind === 'shoot' ? 'shoot' : 'cast';
      ST.hero.t = 0;
      const S = HS.scale;
      const hx0 = hp.x + (HS.cols - 6) * S, hyOrb = hp.y + 6 * S, hyArm = hp.y + 14 * S;
      if (kind === 'slash') {
        setTimeout(() => { if (ST.hero.mode === 'windup') { ST.hero.mode = 'slash'; } }, T.WINDUP);
        setTimeout(() => {
          push({ kind: 'slasharc', x: bcx - 20, y: bcy, t: 0 });
          ST.boss.flash = T.FLASH; ST.boss.t = 0; ST.boss.kb = T.KB; hold = T.HOLD;
          push({ kind: 'boom', x: bcx, y: bcy, t: 0, rgb: '232,236,245' });
        }, T.IMPACT);
      } else if (kind === 'orb') {
        push({ kind: 'orb', x0: hx0, y0: hyOrb, x1: bcx, y1: bcy, t: 0 });
      } else if (kind === 'shoot') {
        push({ kind: 'bolt', x0: hx0, y0: hyArm, x1: bcx, y1: bcy, t: 0 });
      } else if (kind === 'fireball') {
        push({ kind: 'fireball', x0: hx0, y0: hyOrb, x1: bcx, y1: bcy, t: 0 });
      } else if (kind === 'lightning' || kind === 'ice' || kind === 'poison') {
        setTimeout(() => push({ kind: kind, x1: bcx, y1: bcy, t: 0 }), 200);
      } else if (kind === 'swamp') {
        setTimeout(() => push({ kind: 'swamp', x1: bcx, y1: bcy, gy: VH - 12, t: 0 }), 200);
      }
      const dur = kind === 'slash' ? T.SLASH : kind === 'shoot' ? T.SHOOT : T.CAST;
      setTimeout(() => { if (ST.hero.mode !== 'hit') { ST.hero.mode = 'idle'; ST.hero.t = 0; } }, dur);
      if (AL && Math.random() < 0.35) {
        setTimeout(() => {
          const a = ST._ally; if (!a || !active()) return;
          push({ kind: 'spit', x0: a.x, y0: a.y, x1: bcx, y1: bcy - 10, t: 0, col: PET && PET.shot ? PET.shot : null });
        }, 650);
      }
      void isCrit;
    }
    function bossAttack() {
      if (!active()) return;
      const hp = heroPos(), bp = bossPos();
      if (rm()) { ST.hero.mode = 'hit'; setTimeout(() => { ST.hero.mode = 'idle'; }, 300); return; }
      ST.boss.mode = 'charge'; ST.boss.t = 0;
      setTimeout(() => {
        push({ kind: 'bossproj', x0: bp.x + 5 * bp.sc, y0: bp.y + 9 * bp.sc,
          x1: hp.x + 6 * HS.scale, y1: hp.y + 15 * HS.scale, t: 0 });
      }, T.TELEGRAPH);
    }
    function defeat() {
      if (!active()) return;
      const bp = bossPos();
      ST.boss.mode = 'defeat'; ST.boss.t = 0;
      const pal = bossPal();
      const rgb = rgbTriple(pal.A || areaNeon(curArea));
      const cx = bp.x + bp.cols * bp.sc / 2, cy = bp.y + 9 * bp.sc;
      push({ kind: 'boom', x: cx, y: cy, t: 0, rgb });
      if (rm()) return;
      push({ kind: 'shock', x: cx, y: cy, t: 0, rgb });
      for (let k = 0; k < 18; k++) {
        const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 3.4;
        push({ kind: 'debris', x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.4,
          s: 3 + Math.floor(Math.random() * 3), rgb, t: 0 });
      }
      for (let k = 0; k < 7; k++)
        push({ kind: 'smoke', x: cx + (Math.random() - 0.5) * 34, y: cy + (Math.random() - 0.5) * 22,
          vx: (Math.random() - 0.5) * 1.3, vy: -0.6 - Math.random() * 0.9, t: 0 });
    }

    /* Hrdina na cizí plátno (Věž legend). Signatura se NEMĚNÍ.
       Sprite je vyšší než dřív (29 řádků proti 24), proto se kreslí
       ukotvený k CHODIDLŮM: volající předává stejné y jako dřív a hrdina
       stojí na stejné římse. Viz README, sekce „drawHeroOn". */
    function drawHeroOn(c2, x, y, scale, frame, flipX) { paintHero(c2, x, y, scale, frame, flipX, heroPal()); }
    /* Totéž v cizím skinu (`skinKey`; `null` = výchozí barvy světa). Skin hráče se nemění. */
    function drawHeroSkin(c2, x, y, scale, frame, flipX, skinKey) { paintHero(c2, x, y, scale, frame, flipX, heroPalFor(skinKey)); }
    /* HD MIMO ARÉNU (19. 12. 2026): hrdina na cizí plátno v BODECH DISPLEJE. `x, y, scale` jako u drawHeroOn (logické px plátna, kotva
       k chodidlům), `kx` = bodů bitmapy na logický px (volající si bitmapu zvětší `hdKX()`krát a CSS rozměr nechá). Kreslí se upečenou
       bitmapou v identické transformaci v celých bodech. Plátna mimo arénu mají pevnou velikost, proto postava nesmí přerůst cíl
       (scale · kx bodů na bod původní mřížky) o víc než 3 % — jinak se u hlavy ořízne (úvod při 300 %, mini hrdina při 125 %):
       q = největší celý bod původní mřížky v té mezi; HD kresba (f = 2) v bodě ⌊q/2⌋, když ji svět má a je nejvýš o 12 % menší
       (při stejné velikosti má přednost), jinak ostře původní mřížka v bodě q (f = 1). `skinKey` undefined = skin hráče, jinak
       cizí skin jako drawHeroSkin. `nahore` = kotva u HLAVY místo u chodidel (poprsí v mini okně: menší bod by jinak hlavu
       posunul dolů a nahoře zůstal prázdný pruh). */
    function bodPx(scale, kx, maHD) {
      const q = Math.max(1, Math.floor(scale * kx * 1.03 + 1e-9)), p = Math.floor(q / 2);
      return maHD && p >= 1 && 2 * p >= q * 0.88 ? { f: 2, p } : { f: 1, p: q };
    }
    function drawHeroPx(c2, x, y, scale, frame, flipX, kx, skinKey, nahore) {
      const grid = HS.grids.idle[frame ? 1 : 0];
      const pal = skinKey === undefined ? heroPal() : heroPalFor(skinKey);
      const art = HD ? HDART.get(grid) : null, b = bodPx(scale, kx, !!art);
      const hd = b.f === 2 ? art : null;
      const src = hd || grid, f = b.f, rim = LOOK.rim ? areaRim(curArea) : null;
      let m = hdBake.get(src);
      if (!m) { m = new Map(); hdBake.set(src, m); }
      const key = (flipX ? 'f' : 'n') + 'c|' + (rim || '') + '|' + palSig(pal);
      let bm = m.get(key);
      if (!bm) { bm = bakeHD(src, pal, flipX, false, rim); if (m.size > 24) m.clear(); m.set(key, bm); }
      const dy = (paintedRows(grid) - (HS.legacyRows || HS.rows)) * scale;
      blitPx(c2, bm, b.p, (x + bm.width * scale / f / 2) * kx, nahore ? (y - dy) * kx + bm.height * b.p : (y - dy + bm.height * scale / f) * kx);
    }
    function paintHero(c2, x, y, scale, frame, flipX, pal) {
      const grid = HS.grids.idle[frame ? 1 : 0];
      const dy = (paintedRows(grid) - (HS.legacyRows || HS.rows)) * scale;
      const rim = LOOK.rim ? areaRim(curArea) : null;
      for (let r = 0; r < grid.length; r++) {
        const row = grid[r];
        for (let c = 0; c < row.length; c++) {
          const ch = row[c];
          if (ch === '.') continue;
          let col;
          if (ch === 'O') col = rim;
          else if (ch === 'K' && onLitEdge(grid, r, c, flipX)) col = rim;
          else col = pal[ch] || COMMON[ch] || '#f0f';
          c2.fillStyle = col;
          const px = flipX ? x + (row.length - 1 - c) * scale : x + c * scale;
          c2.fillRect(px, y - dy + r * scale, scale, scale);
        }
      }
    }

    /* Kresba protivníka mise mimo arénu (úvod teorie): vlastní plátno v celých bodech displeje, šířka ≈ `cil` px, bez prázdných okrajů.
       Na boj nesahá (nepoužívá curBoss). Nezná-li misi ani oblast, vrátí null a volající nechá emoji. */
    function bossObraz(mid, cil) {
      const k = [mid, String(mid).split('-')[0]].find(x => x in (BS.grids || {})); if (k === undefined) return null;
      const g0 = (HD && BS.hd && BS.hd[k] || BS.grids[k])[0], sir = g0[0].length, ob = [...g0].map(r => [r.search(/[^.]/), r.length - 1 - [...r].reverse().join('').search(/[^.]/)]).filter(o => o[0] >= 0);
      const l = Math.min(...ob.map(o => o[0])), p = Math.max(...ob.map(o => o[1])), g = g0.filter(r => /[^.]/.test(r)).map(r => r.slice(l, p + 1));
      const d = window.devicePixelRatio || 1, n = Math.max(1, Math.round(cil * d / sir)), c = document.createElement('canvas');
      c.width = g[0].length * n; c.height = g.length * n; c.style.cssText = 'width:' + c.width / d + 'px;height:' + c.height / d + 'px;image-rendering:pixelated';
      drawSprite(c.getContext('2d'), g, (BS.pals || {})[k] || {}, 0, 0, n, false, false, LOOK.rim ? areaRim(parseInt(mid, 10) || 1) : null); return c;
    }

    /* Jeden snímek arény na CIZÍ plátno (úvod hry na telefonu a tabletu na výšku): svět, hrdina, parťák a protivník mise `mid`, `w` = šířka v px.
       Stav boje se půjčí a zase vrátí, takže `active()` zůstává false a boj o ničem neví; za běžícího boje nekreslí. Pozadí se peče jednou
       (vlastní keš SC). Vrací výšku v px, nebo 0. */
    let SC = null;
    function scena(kam, w, mid, now) {
      if (cv || !kam || !(w > 0)) return 0;
      const z = [bgc, bgf, bgx, bgKey, curArea, curBoss, LW, KX, tick, ST.boss, ST.hero, ST.fx, VH, ZM];
      try {
        cv = kam; ctx = kam.getContext('2d'); LW = Math.round(w); VH = AR.h; ZM = 1; KX = HD ? hdK(1) : 1; const W = Math.round(LW * KX), H = Math.round(VH * KX);
        if (kam.width !== W) kam.width = W; if (kam.height !== H) kam.height = H;
        [bgc, bgf, bgx, bgKey] = SC || [null, null, null, ''];
        curArea = parseInt(mid, 10) || 1; curBoss = bossKey(mid); tick = Math.floor((now || 0) / FRAME_MS);
        ST.boss = Object.assign({}, z[9], { mode: 'idle', t: 0, flash: 0, kb: 0, progress: 0 }); ST.hero = Object.assign({}, z[10], { mode: 'idle', t: 0, hpFrac: 1 }); ST.fx = [];
        render(now || 0); SC = [bgc, bgf, bgx, bgKey]; return VH;
      } catch (e) { return 0; }
      finally { [bgc, bgf, bgx, bgKey, curArea, curBoss, LW, KX, tick, ST.boss, ST.hero, ST.fx, VH, ZM] = z; cv = null; ctx = null; }
    }

    /* Krajina světa na CIZÍ plátno (pozadí stránky na úvodu, mapě a v oblasti; `pozadiSveta()` v rpg-shared.js): jen HD malíř, bez postav a bez
       pohybu, `w × h` = velikost v CSS px, `bod` = strana jednoho bodu kresby v CSS px, `mer` = kolik CSS px má logický px malíře (aréna je
       navržená na výšku ~200, stránka je čtyřikrát vyšší). Stav boje se půjčí a vrátí. Bez HD malíře vrátí false a stránka zůstane jednobarevná. */
    function krajina(kam, w, h, area, bod, mer) {
      const BD = world.backdrop;
      if (cv || !kam || !HD || !BD || typeof BD.paintStaticHD !== 'function' || !(w > 0 && h > 0)) return false;
      const z = [curArea, LW, VH, KX], bw = Math.ceil(w / bod), bh = Math.ceil(h / bod);
      try {
        curArea = AREAS[area] ? area : 1; LW = Math.round(w / mer); VH = Math.round(h / mer); KX = 1;
        kam.width = bw; kam.height = bh; const g = kam.getContext('2d', { willReadFrequently: true });
        g.setTransform(bw / LW, 0, 0, bh / VH, 0, 0); BD.paintStaticHD(g, bgEnv(0)); odstupnuj(g, bw, bh); g.setTransform(1, 0, 0, 1, 0, 0);
        return true;
      } catch (e) { return false; }
      finally { [curArea, LW, VH, KX] = z; }
    }

    window.addEventListener('resize', resize);

    return {
      attach, detach, active, spawn, heroAttack, bossAttack, defeat,
      setProgress, setHeroHp, drawHeroOn, drawHeroSkin, drawHeroPx, setSkin, setAura, setThemeFx, setPet, bossObraz, scena, krajina,
      /* bodů bitmapy na logický px pro plátna MIMO arénu (úvod, mapa, podium, Věž): v HD poměr pixelů displeje × zvětšení `z`
         (strop 3), mimo HD 1 = plátno se nemění */
      hdKX: z => (HD ? hdK(z || 1) : 1),
      skins: () => Object.keys(HS.skins || {}),
      /* HD režim (pilot): přepnutí za běhu pro testy a ruční srovnání; `hdInfo` jen ke čtení */
      setHd: on => { HD = !!on; if (cv) { if (!HD) cv.style.imageRendering = 'pixelated'; resize(); } },
      isHd: () => HD,
      pos: () => ({ hero: heroPos(), boss: bossPos() }),    // logické souřadnice; v HD i mimo HD stejné (test)
      hdInfo: () => ({ hd: HD, k: KX, lw: HD ? LW : (cv ? cv.width : 0), bitmap: cv ? [cv.width, cv.height] : null, art: HDART.size, zm: ZM, vh: VH }),
      /* nové, jen ke čtení — testy a Věž legend */
      heroSize: () => ({ cols: HS.cols, rows: HS.rows, painted: HERO_PAINT, scale: HS.scale, legacyRows: HS.legacyRows || HS.rows }),
      fxCount: () => ST.fx.length,
      world: () => world,
      hasBoss: mid => [mid, String(mid).split('-')[0]].some(k => k in (BS.grids || {})),   // false = hra nechá emoji
      bossKey: () => curBoss,
      layoutX, narrowW: NARROW_W,
      version: VERSION
    };
  }

  /* Pomocníci HD pozadí světů (HD režim; 21. 12. 2026): míchání barev, průhledná barva, hladký hřeben, záře.
     Jedna implementace pro 3., 4. a 6.–9. ročník (5. ročník má od pilotu vlastní kopie). Barvy jsou #rrggbb. */
  function hexRgb(h) { const n = parseInt(String(h).slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const hdPaint = {
    mix(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return '#' + [0, 1, 2].map(i => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, '0')).join(''); },
    rgba(h, a) { return 'rgba(' + hexRgb(h).join(',') + ',' + a + ')'; },
    /* hladký hřeben (kopce, koruny stromů v dálce, duny): body po `krok` px, výška 20–100 % hMax */
    hreben(g, W, baseY, hMax, color, rnd, krok) {
      const n = Math.ceil(W / (krok || 34)) + 1, pts = [];
      for (let i = 0; i <= n; i++) pts.push([i * W / n, baseY - hMax * (0.2 + 0.8 * rnd())]);
      g.fillStyle = color; g.beginPath(); g.moveTo(0, baseY); g.lineTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], (pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2);
      g.lineTo(W, pts[pts.length - 1][1]); g.lineTo(W, baseY); g.closePath(); g.fill();
    },
    /* kulatá záře: od r0 plná `a`, do r1 průhledná */
    zare(g, x, y, r0, r1, color, a) {
      const rg = g.createRadialGradient(x, y, r0, x, y, r1);
      rg.addColorStop(0, hdPaint.rgba(color, a)); rg.addColorStop(1, hdPaint.rgba(color, 0));
      g.fillStyle = rg; g.fillRect(x - r1, y - r1, r1 * 2, r1 * 2);
    },
    /* koule nasvícená zleva shora (slunce, měsíc, planeta, koruna stromu) */
    koule(g, x, y, r, svetla, barva, stin) {
      const rg = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
      rg.addColorStop(0, svetla); rg.addColorStop(0.55, barva); rg.addColorStop(1, stin);
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  };

  return { create, version: VERSION, rm, lum, contrast, rimColor, mixWhite, srnd, timing: T, FX_CAP, RIM_MIN_L, hdPaint };
})();
