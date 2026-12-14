/* ═════════════════════════════════════════════════════════════════════
   Pixelový hrdina u žáků v učitelské konzoli (Infocentrum na tabuli, přehled žáků), autor Vojtěch Konopa.

   Žáci i spolužáci v žebříčcích her už mají místo iniciály hrdinu v rámu a skinu z obchodu (`RPGKosmetika.rowAvatar`, fáze 28 + 33).
   Konzole měla dál barevný čtverec s písmenem, takže děti na tabuli svého hrdinu nepoznaly. Tenhle modul ho dodá bez zásahu do
   `rpg-cloud.js` a bez změny SQL: vzhled čte `RPGCloud.lookOf` (učitel smí číst všechny), siluetu kreslí portrét světa vybrané hry
   (`RPGHeroPortrait.source('g7')`), v přehledu zlatý avatar jako v hubu.

   ZÁMĚRNĚ se nenačítá `rpg-wallet.js`: `rpg-cloud.js` by pak začal synchronizovat peněženku učitele do cloudu. Vzhled se proto překládá
   přímo: rámeček musí znát `RPGKosmetika.has(id)`, skin `RPGHeroPortrait.SKINS` (id skinu je zároveň jeho `skinKey`).
   Barva jména, titul a mazlíček se v konzoli nezobrazují (jméno na tabuli musí zůstat čitelné).
   Hrdina je portrét světa (stejný styl jako v hubu): od sprite z arény se liší jen neonovým světlem na obrysu — konzole nenačítá
   sprite moduly her (~37 kB jádra + ~21 kB na svět) a `RPGKosmetika` by z nich vybíral první nalezený svět, ne vybranou hru.

   Chybí-li modul kosmetiky, portrétů, nebo `look_of` selže (fáze 28 v databázi není), nedělá se nic a konzole vypadá jako dřív.
   Žák bez rámečku i skinu hrdinu nedostane (stejně jako v žebříčcích her): karta má dál barevný čtverec s iniciálou.
   ═════════════════════════════════════════════════════════════════════ */
window.RPGKonzoleHrdina = (function () {
  'use strict';
  const DAVKA = 60;                 // `look_of` bere nejvýš 60 id na volání
  const pamet = new Map();          // uid → { t, look }: poslední známý vzhled, ať se dá kreslit hned a synchronně
  const zdroje = {};                // klíč světa → zdroj hrdiny; vždy tentýž objekt, aby se bitmapy v RPGKosmetika.rowCache znovu využily

  /* Umí stránka hrdinu vůbec nakreslit? Chybí-li kosmetika nebo portréty, nedekoruje se nic — karty i tabulka vypadají jako dřív
     (ani prázdná místa před jmény v tabulce). */
  const umi = () => typeof RPGKosmetika !== 'undefined' && !!RPGKosmetika.rowAvatar && !!RPGKosmetika.setHeroSource && !!RPGKosmetika.has &&
    typeof RPGHeroPortrait !== 'undefined' && !!RPGHeroPortrait.source && !!RPGHeroPortrait.SKINS;
  const maSkin = id => Object.prototype.hasOwnProperty.call(RPGHeroPortrait.SKINS, id);
  const ram = l => { const id = l && l.border; return typeof id === 'string' && /^border-[a-z0-9-]{1,26}$/.test(id) && umi() && RPGKosmetika.has(id) ? id : null; };
  const skin = l => { const id = l && l.skin; return typeof id === 'string' && /^skin-[a-z0-9-]{1,26}$/.test(id) && umi() && maSkin(id) ? id : null; };

  /* `RPG_MAT_7` → `g7` (silueta světa hry), cokoli jiného (přehled všech her) → zlatý avatar jako v hubu */
  function svet(hra) { const m = /^RPG_MAT_([3-9])$/.exec(String(hra || '')); return m ? 'g' + m[1] : 'avatar'; }
  function zdroj(klic) {
    if (!Object.prototype.hasOwnProperty.call(zdroje, klic)) {
      let s = null;
      try { s = typeof RPGHeroPortrait !== 'undefined' && RPGHeroPortrait.source ? RPGHeroPortrait.source(klic, null) : null; } catch (e) { s = null; }
      zdroje[klic] = s;
    }
    return zdroje[klic];
  }
  /* podpis vzhledu: změní se, jen když se má hrdina nakreslit jinak (nebo vůbec) — karta se pak nepřekresluje při každém tiknutí */
  function podpis(look, hra) {
    const r = ram(look), s = skin(look);
    return r || s ? svet(hra) + '|' + (r || '') + '|' + (s || '') : '';
  }

  /* `<canvas>` 32 × 32 (poprsí hrdiny ve skinu a rámu žáka), nebo `null`: žák nemá rám ani skin, stránka nemá čím kreslit */
  function avatar(look, hra) {
    try {
      const r = ram(look), s = skin(look);
      if (!r && !s) return null;
      const z = zdroj(svet(hra));
      if (!z) return null;
      RPGKosmetika.setHeroSource(z);
      const cv = RPGKosmetika.rowAvatar({ frame: r, skin: s });
      if (cv) cv.setAttribute('aria-hidden', 'true');
      return cv;
    } catch (e) { return null; }
  }

  /* Vzhled žáků: po dávkách po 60 (víc `look_of` neumí a `RPGCloud.lookOf` by vzalo jen prvních 60 chybějících). `opt.ttl` = jak dlouho
     (ms) se vzhled z paměti modulu bere bez dotazu; 0 = vždy se zeptat `lookOf`, které si pamatuje 60 s. Chyba = prázdný výsledek.
     Paměť drží NEJNOVĚJŠÍ odpověď (podle času, kdy se na ni zeptalo): pomalá starší odpověď, která dorazí po novější, vzhled nepřepíše. */
  async function nacti(uids, opt) {
    const ttl = opt && opt.ttl > 0 ? opt.ttl : 0, ted = Date.now(), ven = {};
    if (typeof RPGCloud === 'undefined' || typeof RPGCloud.lookOf !== 'function' || !Array.isArray(uids)) return ven;
    const ids = [...new Set(uids.filter(x => typeof x === 'string' && /^[0-9a-f-]{36}$/i.test(x)))], sada = new Set(ids), chybi = [];
    ids.forEach(id => { const p = pamet.get(id); if (p && ttl && ted - p.t < ttl) ven[id] = p.look; else chybi.push(id); });
    for (let i = 0; i < chybi.length; i += DAVKA) {
      try {
        const got = await RPGCloud.lookOf(chybi.slice(i, i + DAVKA));
        if (got && typeof got === 'object') for (const id of Object.keys(got)) {
          if (!sada.has(id)) continue;
          const p = pamet.get(id);
          if (!p || p.t <= ted) pamet.set(id, { t: ted, look: got[id] });
          ven[id] = pamet.get(id).look;
        }
      } catch (e) { /* vzhled je jen ozdoba */ }
    }
    return ven;
  }
  const vzhled = uid => { const p = pamet.get(uid); return p ? p.look : null; };

  /* Karta Infocentra: `av` = `.ic-av` (barevný čtverec s iniciálou a tečkou „hraje“). Žák s rámem nebo skinem dostane hrdinu místo čtverce,
     iniciála zůstane v prvku jen skrytá (čtečka i testy ji dál najdou); tečka stavu zůstává nad hrdinou. */
  function karta(av, look, hra) {
    if (!av) return;
    const sig = podpis(look, hra);
    if (av.dataset.hrdina === sig) return;
    av.dataset.hrdina = sig;
    const stary = av.querySelector('canvas'); if (stary) stary.remove();
    const cv = sig ? avatar(look, hra) : null;
    const ini = av.querySelector('span');
    av.classList.toggle('hrdina', !!cv);
    if (ini) ini.hidden = !!cv;
    if (cv) av.insertBefore(cv, av.firstChild);
  }

  /* Přehled žáků: buňka se jménem se zabalí do řádku `hrdina + původní obsah`. Dokud nemá hrdinu nikdo z viditelných žáků, tabulka zůstává
     BEZ změny; jakmile ho má aspoň jeden, dostanou prázdné místo stejné šířky i ostatní, ať jména začínají pod sebou. */
  function dekorujTabulku(koren) {
    if (!koren) return;
    const radky = [...koren.querySelectorAll('tr.user-hdr[data-uid]')];
    const looky = radky.map(r => vzhled(r.dataset.uid));
    if (!looky.some(l => ram(l) || skin(l))) return;
    radky.forEach((r, i) => {
      const td = r.querySelector('td.c-name'); if (!td) return;
      let wrap = null; for (const c of td.children) if (c.classList.contains('kh-row')) wrap = c;
      if (!wrap) {
        wrap = document.createElement('div'); wrap.className = 'kh-row';
        const a = document.createElement('span'); a.className = 'kh-av'; a.setAttribute('aria-hidden', 'true');
        const txt = document.createElement('div'); txt.className = 'kh-txt';
        while (td.firstChild) txt.appendChild(td.firstChild);
        wrap.append(a, txt); td.appendChild(wrap);
      }
      const a = wrap.querySelector('.kh-av'), sig = podpis(looky[i], 'avatar');
      if (a.dataset.hrdina === sig) return;
      a.dataset.hrdina = sig;
      a.replaceChildren();
      const cv = sig ? avatar(looky[i], 'avatar') : null;
      if (cv) a.appendChild(cv);
    });
  }
  /* Okamžitě z paměti, potom dotáhne chybějící vzhled a dekoruje znovu. Skrytá záložka se nedotazuje (tabulka se překresluje i na pozadí). */
  function tabulka(koren) {
    if (!koren) return;
    try { dekorujTabulku(koren); } catch (e) { /* ozdoba */ }
    if (koren.offsetParent === null) return;
    const uids = [...koren.querySelectorAll('tr.user-hdr[data-uid]')].map(r => r.dataset.uid);
    if (!uids.length) return;
    nacti(uids, { ttl: 300000 }).then(() => { if (koren.isConnected) { try { dekorujTabulku(koren); } catch (e) { /* ozdoba */ } } });
  }

  /* Panel Týmy (živý souboj na tabuli): řádky `.ic-tr[data-uid]` modrého i červeného týmu. Stejné pravidlo jako v přehledu žáků: dokud nemá
     hrdinu nikdo z řádků panelu, panel zůstává BEZ změny; jakmile ho má aspoň jeden, dostanou prázdné místo (`.ic-th`) i ostatní řádky, ať jména
     začínají pod sebou. Řádky se každé tiknutí staví znovu (nové prvky), proto se dekoruje znovu z paměti; bitmapa hrdiny je z mezipaměti plátna. */
  function dekorujTymy(koren, hra) {
    if (!koren) return;
    const radky = [...koren.querySelectorAll('.ic-tr[data-uid]')];
    const looky = radky.map(r => vzhled(r.dataset.uid));
    if (!looky.some(l => ram(l) || skin(l))) return;
    radky.forEach((r, i) => {
      let a = null; for (const c of r.children) if (c.classList.contains('ic-th')) a = c;
      if (!a) {
        a = document.createElement('span'); a.className = 'ic-th'; a.setAttribute('aria-hidden', 'true');
        r.insertBefore(a, r.children[1] || null);              // za tečkou stavu, před jménem
        r.classList.add('s-hrdina');
      }
      const sig = podpis(looky[i], hra);
      if (a.dataset.hrdina === sig) return;
      a.dataset.hrdina = sig;
      a.replaceChildren();
      const cv = sig ? avatar(looky[i], hra) : null;
      if (cv) a.appendChild(cv);
    });
  }
  /* Okamžitě z paměti, potom dotáhne chybějící vzhled (`lookOf` si pamatuje 60 s, takže tiknutí po 2,5 s na server nechodí) a dekoruje znovu. */
  function tymy(koren, hra) {
    if (!koren) return;
    try { dekorujTymy(koren, hra); } catch (e) { /* ozdoba */ }
    const uids = [...koren.querySelectorAll('.ic-tr[data-uid]')].map(r => r.dataset.uid);
    if (!uids.length) return;
    nacti(uids).then(() => { if (koren.isConnected) { try { dekorujTymy(koren, hra); } catch (e) { /* ozdoba */ } } });
  }

  return { nacti, vzhled, avatar, karta, tabulka, tymy, podpis, svet, DAVKA };
})();
