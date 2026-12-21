/* ════════════════════════════════════════════════════════════════════
   RPG Matematika — cloudové přihlášení a ukládání postav (FÁZE 1)
   Backend: Supabase (Auth přes Google) · viz RPG-CLOUD-SETUP.md

   DŮLEŽITÉ: Dokud nevyplníš CONFIG níže (nebo když se nenačte knihovna
   Supabase), všechno běží přesně jako dřív — lokálně přes localStorage.
   Přihlašovací lišta se v takovém případě sama skryje. Nulové riziko.
   ════════════════════════════════════════════════════════════════════ */
window.RPGCloud = (function () {
  const CONFIG = {
    SUPABASE_URL: 'https://ovajoalbyofenjbbyhcy.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_XWQ96Yv5YfvUtJ001hiXsw_HZpxJcAp',
    ALLOWED_DOMAIN: 'husovaliberec.cz'   // povolíme jen školní účty
  };

  let client = null, user = null, role = null;
  const listeners = [];
  const pushTimers = {};
  const pushCeka = {};         // hra → poslední stav, který čeká na odeslání (debounce 800 ms)
  const synchronizuje = {};    // hra → po přihlášení se ještě rozhoduje, čí postup platí (attachGame)
  let odeslanaPoloha = '';     // poslední odeslané `cur` (JSON), ať se kvůli stejné poloze neposílá nic navíc
  let polohaTimer = null;
  const predOdhlasenim = [];   // dopsání jiných modulů před odhlášením (přijímačky)
  let previewActive = false;   // ?preview=1 nebo ?su=… → nic se neukládá

  /* ════════ SDÍLENÉ ZAŘÍZENÍ (školní tablety) ════════
     Data v localStorage patří účtu, který byl na zařízení naposledy přihlášený
     (RPG_CLOUD_OWNER). Odhlášení je dopošle a smaže, přihlášení JINÉHO účtu je
     zahodí dřív, než se cokoli pošle do cloudu. Dřív vyhrál ten, kdo měl víc
     splněných úkolů, takže cizí postava se nahrála do cloudu nového žáka
     (Vojtův lístek 7. 10. 2026: „Nové přihlášení nemaže průběh?“). */
  const VLASTNIK = 'RPG_CLOUD_OWNER';
  // Osobní data: postavy, sdílená peněženka, výsledky přijímaček. Nastavení
  // zařízení (zvolený stupeň v hubu, úvod konzole) zůstávají.
  const jeOsobni = k => /^RPG_MAT_[0-9]$/.test(k) || k === 'RPG_HUB_WALLET' ||
    /^PZ_(CERMAT_ATTEMPTS|PRACTICE_PROGRESS|DIAG_LAST|TEST_TOPICS|TEST_RUN)$/.test(k);
  // Čerstvé přihlášení = stránka se právě vrátila od Googlu s tokenem v adrese.
  // Zachytit hned při načtení — knihovna Supabase adresu po zpracování vyčistí.
  const cerstvePrihlaseni = /(^#|&)access_token=|[?&]code=[\w-]{16,}/.test((location.hash || '') + (location.search || ''));
  /* Návrat od Googlu: na stránce je ještě obrazovka PŘEDCHOZÍHO žáka a data se vymění až po ověření účtu (na pomalé školní síti
     sekundy). Do rozhodnutí stránku schováme (visibility, ne display — rozvržení se počítá dál); init() ji odkryje vždy,
     i při chybě, kromě případu, kdy se stránka právě přenačítá. Pojistky: stránka bez init() se odkryje za 2,5 s, každá za 12 s. */
  let initZacal = false, prenacitam = false, zakrytiEl = null;
  function zakryjStranku() {
    try {
      if (zakrytiEl || !document.documentElement) return;
      zakrytiEl = document.createElement('style');
      zakrytiEl.textContent = 'html{visibility:hidden!important}';
      document.documentElement.appendChild(zakrytiEl);
    } catch (e) {}
  }
  function odkryjStranku() { try { if (zakrytiEl) { zakrytiEl.remove(); zakrytiEl = null; } } catch (e) {} }
  if (cerstvePrihlaseni) {
    zakryjStranku();
    setTimeout(() => { if (!initZacal) odkryjStranku(); }, 2500);
    setTimeout(odkryjStranku, 12000);
  }
  function osobniKlice() {
    const out = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (jeOsobni(k)) out.push(k); } } catch (e) {}
    return out;
  }
  function smazOsobni() { for (const k of osobniKlice()) { try { localStorage.removeItem(k); } catch (e) {} } }
  // Co v zařízení leží — do dotazu „patří ti to?“ (jen text pro confirm, žádné HTML)
  function popisDat(klice) {
    const radky = [];
    for (const k of klice) {
      const m = /^RPG_MAT_([0-9])$/.exec(k);
      if (!m) continue;
      let s = null; try { s = JSON.parse(localStorage.getItem(k)); } catch (e) {}
      const jm = s && typeof s.name === 'string' ? s.name.slice(0, 20) : '?';
      const lv = s && Number.isFinite(+s.level) ? Math.max(1, Math.floor(+s.level)) : 1;
      radky.push('• postava „' + jm + '“ (' + m[1] + '. ročník, úroveň ' + lv + ')');
    }
    if (klice.some(k => /^PZ_/.test(k))) radky.push('• výsledky přijímaček');
    if (!radky.length) radky.push('• kredity a vylepšení');
    return radky.join('\n');
  }
  /* Převezme zařízení pro účet `u`. Vrací true, když se lokální data zahodila.
     - data jiného účtu → pryč bez ptaní (jsou v jeho cloudu),
     - data bez vlastníka + čerstvé přihlášení → zeptat se (mohl hrát bez přihlášení),
     - data bez vlastníka + obnovená relace → převzít (ukládala se do tohoto účtu). */
  function prevezmiZarizeni(u, cerstve) {
    if (previewActive || !u) return false;
    let vl = null;
    try { vl = localStorage.getItem(VLASTNIK); } catch (e) { return false; }
    if (vl === u.id) return false;
    const klice = osobniKlice();
    let zahodit = false;
    if (klice.length && vl) zahodit = true;
    else if (klice.length && cerstve) {
      // BEZPEČNÝ VÝCHOZÍ: OK (a Enter) data SMAŽE. Dřív OK znamenalo „ulož je do mého účtu“, takže dítě, které dialog jen odklepne,
      // dostalo do účtu postavu předchozího žáka (a ta s víc splněnými úkoly přepsala jeho cloud). Ponechat si data musí chtít vědomě.
      const otazka = 'Na tomto zařízení jsou uložená data, která nepatří k žádnému účtu:\n' + popisDat(klice) +
        '\n\nPatří TOBĚ (' + (u.email || '') + ')?\n\nOK = NE, nepatří mi — smazat je z tohoto zařízení\nZrušit = ANO, je moje — uložit do mého účtu';
      zahodit = typeof window.confirm !== 'function' || window.confirm(otazka);
    }
    if (zahodit) smazOsobni();
    try { localStorage.setItem(VLASTNIK, u.id); } catch (e) {}
    return zahodit;
  }
  // Hra už běží (není na úvodu) — po zahození dat ji je třeba načíst znovu, v paměti má cizí postavu.
  function hraBezi() {
    const intro = document.getElementById('s-intro');
    return !!intro && !intro.classList.contains('active') && !!document.querySelector('.screen.active');
  }

  const configured = () =>
    !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY && window.supabase);
  /* `configured()` je false ze DVOU různých důvodů a pro učitele to není
     totéž: buď nejsou vyplněné klíče (to spraví jen editace souboru),
     nebo se nenačetla knihovna z CDN (blokovaná síť, výpadek, offline).
     Konzole dřív hlásila „Vyplň klíče" i v druhém případě, takže by
     šel opravovat něco, co je v pořádku. */
  const hasKeys = () => !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
  const libLoaded = () => !!window.supabase;

  const emailOK = u =>
    !!u && String(u.email || '').toLowerCase().endsWith('@' + CONFIG.ALLOWED_DOMAIN);

  const currentUser = () => user;
  function onChange(fn) { listeners.push(fn); }
  function emit() { listeners.forEach(f => { try { f(user); } catch (e) {} }); }

  // Když je Supabase projekt pozastavený / nedostupný, await se nikdy nevrátí
  // a stránka se točí donekonečna. Tahle obálka po `ms` vyhodí chybu, takže
  // se ukáže smysluplná hláška místo nekonečného „Ověřuji přístup…".
  function withTimeout(promise, ms, label) {
    return Promise.race([
      promise,
      new Promise((_, rej) => setTimeout(
        () => rej(new Error('timeout:' + (label || '') + ' (' + ms + 'ms)')), ms))
    ]);
  }
  let lastError = null;
  const getError = () => lastError;

  async function initVnitrni() {
    if (!configured()) { emit(); return false; }
    let napojZmeny = null;   // napojí se po createClient; catch ji potřebuje i po vypršení getSession
    try {
      client = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
      /* Změny přihlášení (jiný účet v jiné kartě, POZDNÍ přihlášení po vypršení getSession). Funkce se zavolá jednou: po úspěšném
         getSession (úvodní stav už vyřídila init) nebo po vypršení (pak je třeba zpracovat i úvodní událost, jinak by se pozdní
         přihlášení nezpracovalo a obrazovka by zůstala odhlášená s daty předchozího žáka). */
      let zmenyNapojeny = false;
      napojZmeny = (uvodniVyrizeno) => {
        if (zmenyNapojeny) return; zmenyNapojeny = true;
        client.auth.onAuthStateChange(async (_event, s) => {
          // INITIAL_SESSION už pokryl getSession()+emit() níže → přeskočit. Jinak by se
          // celý onChange (včetně continueGame → renderMap) spustil DVAKRÁT hned po načtení
          // stránky a mapa by se viditelně „načetla dvakrát" (animace nájezdu se zopakuje).
          if (_event === 'INITIAL_SESSION' && uvodniVyrizeno) return;
          const nu = s ? s.user : null;
          if (nu && !emailOK(nu)) { client.auth.signOut(); return; }
          const prevId = user ? user.id : null;
          // jiný účet na tomtéž zařízení (přihlášení v jiné kartě) — data předchozího pryč dřív, než se cokoli pošle
          if (nu && nu.id !== prevId && prevezmiZarizeni(nu, true)) { prenacitam = true; location.reload(); return; }
          const wasOut = !user;
          user = nu;
          if (user) { await fetchRole(); if (wasOut) syncWallet(); } else role = null;
          // emit jen při skutečné změně přihlášeného uživatele (ne při TOKEN_REFRESHED),
          // ať se mapa zbytečně nepřekresluje každou hodinu při obnově tokenu.
          if ((user ? user.id : null) !== prevId) emit();
        });
      };
      const { data: { session } } = await withTimeout(
        client.auth.getSession(), 8000, 'getSession');
      user = session ? session.user : null;
      if (user && !emailOK(user)) {
        await client.auth.signOut();
        user = null;
        alert('Přihlas se prosím školním účtem @' + CONFIG.ALLOWED_DOMAIN + '.');
      }
      role = null;
      // Cizí data v zařízení pryč DŘÍV než syncWallet a emit — jinak by je sloučily s cloudem.
      // Po zahození cizích dat se stránka přenačte VŽDY (rozcestník, přijímačky i úvod hry mají cizí data v obrazovce) —
      // dřív jen u běžící hry, takže rozcestník po přihlášení dál ukazoval postavu předchozího žáka. Vlastník je už nastavený, smyčka nehrozí.
      if (user && prevezmiZarizeni(user, cerstvePrihlaseni)) { prenacitam = true; location.reload(); return true; }
      if (user) { await fetchRole(); syncWallet(); }
      vyprazdniFrontuUdalosti();   // role je známá, učitelské účty se nepočítají
      napojZmeny(true);
      emit();
      return true;
    } catch (e) {
      lastError = e; console.warn('[RPGCloud] init selhal:', e);
      try { if (napojZmeny) napojZmeny(false); } catch (e2) {}
      emit(); return false;
    }
  }

  async function init() {
    initZacal = true;
    try { return await initVnitrni(); }
    finally { if (!prenacitam) odkryjStranku(); }
  }

  async function login() {
    if (!configured()) { alert('Cloudové přihlášení zatím není nastaveno.'); return; }
    await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        queryParams: { hd: CONFIG.ALLOWED_DOMAIN, prompt: 'select_account' },
        redirectTo: location.href.split('#')[0]
      }
    });
  }
  /* Odhlášení na sdíleném tabletu: nejdřív dopošli, co čeká v debounce, pak smaž
     osobní data a načti stránku znovu (hra má postavu i v paměti). V náhledu se
     nic nemaže — tam se do úložiště žáka vůbec nesahá. */
  async function logout() {
    if (!client) return;
    const ulozeno = await doposli();
    if (!ulozeno && !(typeof window.confirm === 'function' && window.confirm(
      'Poslední změny se nepodařilo uložit do cloudu (není připojení?).\n\n' +
      'Odhlásit se i tak? Neuložené změny na tomto zařízení se ztratí.'))) return;
    await client.auth.signOut();
    user = null; role = null;
    if (previewActive) { emit(); return; }
    smazOsobni();
    try { localStorage.removeItem(VLASTNIK); } catch (e) {}
    emit();
    location.reload();
  }

  async function pull(game) {
    if (!client || !user) return null;
    try {
      const { data } = await client.from('saves')
        .select('data').eq('user_id', user.id).eq('game', game).maybeSingle();
      return data ? data.data : null;
    } catch (e) { console.warn('[RPGCloud] pull selhal:', e); return null; }
  }

  /* Sdílená peněženka přes Google účet: stáhni vzdálenou (game='_wallet'),
     slij ji s lokální (mergeRemote nikdy neztratí kredity/kosmetiku) a pošli
     sloučený stav zpět. Graceful: bez RPGWallet/přihlášení nic nedělá. */
  async function syncWallet() {
    if (!client || !user || previewActive || !window.RPGWallet) return;
    try {
      const remote = await pull('_wallet');
      if (remote) window.RPGWallet.mergeRemote(remote);
      window.RPGWallet.pushCloud();
    } catch (e) { console.warn('[RPGCloud] syncWallet selhal:', e); }
  }

  /* ── Kde ve hře žák právě je (infocentrum, etapa 2) ──
     Pole `cur` = {s: typ obrazovky, m: mise} se přidává JEN do kopie postavy, která jde do cloudu, a počítá se
     v okamžiku odeslání z viditelné obrazovky; místní uložení (S) se nemění. Čte ho učitelské infocentrum
     (`listSavesLite`), které `m` i `s` stejně znovu ověří — žák si do svého uložení může napsat cokoli.
     Mimo hru (profil, obchod, úvod…) pole není. Počty chyb se sem nikdy nedostanou. */
  const RE_POLOHA_MISE = /^[1-7]-[1-3]$/;
  function poloha() {
    try {
      const mise = v => (typeof v === 'string' && RE_POLOHA_MISE.test(v)) ? v : null;
      const ov = document.getElementById('rpgb-ovl');
      if (ov && ov.style.display === 'flex') return { s: 'souboj' };        // živý souboj leží přes mapu
      const sc = document.querySelector('.screen.active');
      const id = sc && sc.id ? sc.id.replace(/^s-/, '') : '';
      // `BT`, `TR`, `LEARN_MID` jsou `let` stránky — na window nejsou, čtou se přímo
      if (id === 'battle') { const m = mise(typeof BT !== 'undefined' && BT ? BT.mid : null); return m ? { s: 'boj', m } : null; }
      if (id === 'train') {
        const hraje = document.getElementById('train-play');
        const m = hraje && hraje.style.display === 'block' ? mise(typeof TR !== 'undefined' && TR ? TR.mid : null) : null;
        return m ? { s: 'trenink', m } : { s: 'trenink' };
      }
      if (id === 'learn') { const m = mise(typeof LEARN_MID !== 'undefined' ? LEARN_MID : null); return m ? { s: 'teorie', m } : { s: 'teorie' }; }
      if (id === 'tower') return { s: 'vez' };
      if (id === 'map' || id === 'area') return { s: 'mapa' };
    } catch (e) {}
    return null;
  }
  function sPolohou(game, obj) {
    if (!/^RPG_MAT_[3-9]$/.test(game) || !obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
    const kopie = Object.assign({}, obj);
    delete kopie.cur;                                  // starý údaj z cloudu nebo z cizího uložení nikdy neplatí
    const p = poloha();
    odeslanaPoloha = JSON.stringify(p);
    if (p) kopie.cur = p;
    return kopie;
  }
  /* Změna obrazovky nebo jiné polohy → za chvíli pošli postavu znovu (přes `tep`, který nejdřív sloučí odemčení od učitele). */
  function polohaZmena() {
    if (!hraKlic || !client || !user || previewActive) return;
    if (JSON.stringify(poloha()) === odeslanaPoloha) return;
    clearTimeout(polohaTimer);
    polohaTimer = setTimeout(() => { tep(hraKlic); }, 1000);
  }
  function polohaStrazce() {
    if (typeof MutationObserver === 'undefined') return;
    const mo = new MutationObserver(polohaZmena);
    document.querySelectorAll('.screen').forEach(el => mo.observe(el, { attributes: true, attributeFilter: ['class'] }));
    const tr = document.getElementById('train-play');
    if (tr) mo.observe(tr, { attributes: true, attributeFilter: ['style'] });
  }

  function push(game, obj) {
    if (!client || !user || previewActive) return;  // bez přihlášení / náhled = jen localStorage
    pushCeka[game] = obj;
    clearTimeout(pushTimers[game]);
    if (synchronizuje[game]) return;   // po přihlášení se ještě rozhoduje, čí postup platí — odešle attachGame
    pushTimers[game] = setTimeout(() => { posli(game); }, 800);
  }
  async function posli(game) {
    if (!(game in pushCeka) || !client || !user) return true;
    const obj = pushCeka[game]; delete pushCeka[game];
    try {
      const { error } = await client.from('saves').upsert({
        user_id: user.id, game,
        data: sPolohou(game, obj),
        name: (obj && obj.name) || '',
        email: user.email || '',
        full_name: (user.user_metadata && user.user_metadata.full_name) || '',
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id,game' });
      if (error) throw error;
      return true;
    } catch (e) { console.warn('[RPGCloud] push selhal:', e); return false; }
  }
  // Dopošle všechno, co čeká (postavy, peněženka, přijímačky). true = vše došlo.
  async function doposli() {
    const hry = Object.keys(pushCeka);
    hry.forEach(g => clearTimeout(pushTimers[g]));
    const vysl = await Promise.all(hry.map(posli));
    const dalsi = await Promise.all(predOdhlasenim.map(fn =>
      Promise.resolve().then(fn).then(r => r !== false, () => false)));
    return vysl.every(Boolean) && dalsi.every(Boolean);
  }
  function priOdhlaseni(fn) { if (typeof fn === 'function') predOdhlasenim.push(fn); }

  /* ════════ ROLE A UČITELSKÉ FUNKCE (Fáze 2) ════════ */
  async function fetchRole() {
    if (!client || !user) { role = null; return null; }
    try {
      const { data } = await withTimeout(client.from('roles')
        .select('role').eq('email', (user.email || '').toLowerCase()).maybeSingle(),
        8000, 'fetchRole');
      role = data ? data.role : 'student';
    } catch (e) { lastError = e; console.warn('[RPGCloud] fetchRole selhal:', e); role = 'student'; }
    return role;
  }
  const getRole   = () => role;
  const isStaff   = () => role === 'teacher' || role === 'superadmin';
  const isAdmin   = () => role === 'superadmin';

  // všechny postavy všech žáků (jen pro učitele/superadmina — hlídá RLS)
  /* Infocentrum: jen to, co přehled potřebuje (xp, úroveň, splněné úkoly, odznaky, jméno hrdiny), jen pro dané žáky
     a jen řádky změněné po `sinceIso`. Bez inventáře, chyb a dalších polí — a hlavně malé, protože se volá každých ~6 s. */
  async function listSavesLite(game, userIds, sinceIso) {
    if (!client || !isStaff() || !game || !Array.isArray(userIds) || !userIds.length) return [];
    try {
      let q = client.from('saves')
        .select('user_id,game,name,full_name,updated_at,xp:data->xp,level:data->level,done:data->done,ach:data->ach,hero:data->name,cur:data->cur')
        .eq('game', game).in('user_id', userIds.slice(0, 200));
      if (sinceIso) q = q.gt('updated_at', sinceIso);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []).map(r => ({
        user_id: r.user_id, game: r.game, name: r.name, full_name: r.full_name, updated_at: r.updated_at,
        data: { xp: r.xp, level: r.level, done: r.done, ach: r.ach, name: r.hero, cur: r.cur },
      }));
    } catch (e) { console.warn('[RPGCloud] listSavesLite selhal:', e); return null; }
  }

  async function listAllSaves() {
    if (!client || !isStaff()) return [];
    try {
      const { data, error } = await client.from('saves')
        .select('user_id,game,data,name,email,full_name,updated_at')
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] listAllSaves selhal:', e); return []; }
  }

  // jedna postava konkrétního žáka (pro náhled ?su=…)
  async function pullSaveFor(userId, game) {
    if (!client || !isStaff()) return null;
    try {
      const { data } = await client.from('saves')
        .select('data').eq('user_id', userId).eq('game', game).maybeSingle();
      return data ? data.data : null;
    } catch (e) { console.warn('[RPGCloud] pullSaveFor selhal:', e); return null; }
  }

  // úprava postavy (odměny, posun levelu) — jen superadmin
  async function updateSaveFor(userId, game, dataObj) {
    if (!client || !isAdmin()) return { ok: false, error: 'Nemáš oprávnění.' };
    try {
      const { error } = await client.from('saves')
        .update({ data: dataObj, name: (dataObj && dataObj.name) || '', updated_at: new Date().toISOString() })
        .eq('user_id', userId).eq('game', game);
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  }

  // smazání postavy — jen superadmin
  async function deleteSaveFor(userId, game) {
    if (!client || !isAdmin()) return { ok: false, error: 'Nemáš oprávnění.' };
    try {
      const { error } = await client.from('saves')
        .delete().eq('user_id', userId).eq('game', game);
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  }

  // správa učitelů — jen superadmin
  async function listRoles() {
    if (!client || !isAdmin()) return [];
    try {
      const { data, error } = await client.from('roles')
        .select('email,role,added_by,created_at').order('created_at', { ascending: true });
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] listRoles selhal:', e); return []; }
  }
  /* E-maily personálu — pro filtr „Skrýt učitele" v přehledu.
     `listRoles()` na tohle NESTAČÍ: má klientskou pojistku „jen superadmin"
     a i bez ní pouští RLS `roles_select` čtení všech řádků jen superadminovi,
     takže běžná učitelka dostala prázdno a filtr neskryl nikoho (tiše).
     RPC z fáze 26 vrací POUZE e-maily (bez rolí) komukoli ze staff. */
  async function staffEmails() {
    if (!client || !isStaff()) return [];
    try {
      const { data, error } = await client.rpc('staff_emails');
      if (error) throw error;
      return (data || []).map(r => String((r && r.email) || r || '').toLowerCase()).filter(Boolean);
    } catch (e) { console.warn('[RPGCloud] staffEmails selhal:', e); return []; }
  }
  async function upsertRole(email, r) {
    if (!client || !isAdmin()) return { ok: false, error: 'Nemáš oprávnění.' };
    email = String(email || '').trim().toLowerCase();
    if (!email.endsWith('@' + CONFIG.ALLOWED_DOMAIN))
      return { ok: false, error: 'Musí být školní e-mail @' + CONFIG.ALLOWED_DOMAIN };
    if (!['teacher', 'superadmin'].includes(r))
      return { ok: false, error: 'Neplatná role.' };
    try {
      const { error } = await client.from('roles')
        .upsert({ email, role: r, added_by: user.email || '' }, { onConflict: 'email' });
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  }
  async function deleteRole(email) {
    if (!client || !isAdmin()) return { ok: false, error: 'Nemáš oprávnění.' };
    email = String(email || '').trim().toLowerCase();
    if (email === (user.email || '').toLowerCase())
      return { ok: false, error: 'Nemůžeš odebrat roli sám sobě.' };
    try {
      const { error } = await client.from('roles').delete().eq('email', email);
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  }

  // ── Fáze 3: třídy ──────────────────────────────────────────────────────
  async function listClasses() {
    if (!client || !isStaff()) return [];
    try {
      const { data, error } = await client.from('classes')
        .select('id,name,section,cohort_start_year,created_by,created_at,archived').order('name', { ascending: true });
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] listClasses selhal:', e); return []; }
  }
  async function createClass(name, meta) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    name = String(name || '').trim();
    if (!name) return { ok: false, error: 'Zadej název třídy.' };
    meta = meta || {};
    const row = { name, created_by: user.email || '' };
    if (meta.section != null) row.section = String(meta.section || '').trim();
    if (meta.cohort_start_year != null && meta.cohort_start_year !== '')
      row.cohort_start_year = parseInt(meta.cohort_start_year, 10) || null;
    try {
      const { data, error } = await client.from('classes')
        .insert(row).select('id').single();
      if (error) throw error;
      return { ok: true, id: data.id };
    } catch (e) { return { ok: false, error: e.message }; }
  }
  // úprava kohortních metadat třídy (název / section / cohort_start_year)
  async function updateClassMeta(id, meta) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    meta = meta || {};
    const patch = {};
    if (meta.name != null) {
      const n = String(meta.name).trim();
      if (!n) return { ok: false, error: 'Zadej název třídy.' };
      patch.name = n;
    }
    if (meta.section != null) patch.section = String(meta.section || '').trim();
    if (meta.cohort_start_year !== undefined)
      patch.cohort_start_year = (meta.cohort_start_year === '' || meta.cohort_start_year == null)
        ? null : (parseInt(meta.cohort_start_year, 10) || null);
    if (meta.archived !== undefined) patch.archived = !!meta.archived;
    if (!Object.keys(patch).length) return { ok: true };
    try {
      const { error } = await client.from('classes').update(patch).eq('id', id);
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  }
  async function renameClass(id, name) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    name = String(name || '').trim();
    if (!name) return { ok: false, error: 'Zadej název třídy.' };
    try {
      const { error } = await client.from('classes').update({ name }).eq('id', id);
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  }
  async function deleteClass(id) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    try {
      const { error } = await client.from('classes').delete().eq('id', id);
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  }

  // všechna členství (sbor) — konzole si je seskupí podle class_id
  async function listMemberships() {
    if (!client || !isStaff()) return [];
    try {
      const { data, error } = await client.from('class_members')
        .select('class_id,user_id,added_at');
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] listMemberships selhal:', e); return []; }
  }
  async function addToClass(classId, userId) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    try {
      const { error } = await client.from('class_members')
        .upsert({ class_id: classId, user_id: userId, added_by: user.email || '' },
                { onConflict: 'class_id,user_id' });
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  }
  async function removeFromClass(classId, userId) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    try {
      const { error } = await client.from('class_members')
        .delete().eq('class_id', classId).eq('user_id', userId);
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  }

  // ── Fáze 3: poznámky k žákům ───────────────────────────────────────────
  async function listNotesFor(studentId) {
    if (!client || !isStaff()) return [];
    try {
      const { data, error } = await client.from('notes')
        .select('id,student_id,author_email,author_name,body,created_at,read_at,deleted_at,batch_id')
        .eq('student_id', studentId).order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] listNotesFor selhal:', e); return []; }
  }
  async function addNote(studentId, body, batchId) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    body = String(body || '').trim();
    if (!body) return { ok: false, error: 'Napiš text poznámky.' };
    try {
      const row = {
        student_id: studentId, body,
        author_email: user.email || '',
        author_name: (user.user_metadata && user.user_metadata.full_name) || user.email || ''
      };
      if (batchId) row.batch_id = batchId;
      const { error } = await client.from('notes').insert(row);
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  }
  async function deleteNote(noteId) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    try {
      const { error } = await client.from('notes').delete().eq('id', noteId);
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  }
  // „stáhnout zpět" celý hromadný vzkaz — smaže všechny řádky dané dávky.
  // RLS pustí jen řádky, jejichž je přihlášený autorem (nebo superadmin).
  async function deleteBroadcast(batchId) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    if (!batchId) return { ok: false, error: 'Chybí identifikátor vzkazu.' };
    try {
      const { error } = await client.from('notes').delete().eq('batch_id', batchId);
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  }
  // přehled odeslaných vzkazů seskupený do dávek (broadcast = 1 batch → N žáků).
  // Vrací [{batch_id, body, author_name, created_at, total, read, deleted}], nejnovější první.
  async function listMyBroadcasts() {
    if (!client || !isStaff()) return [];
    try {
      const { data, error } = await client.from('notes')
        .select('batch_id,body,author_name,author_email,created_at,read_at,deleted_at')
        .eq('author_email', (user.email || '').toLowerCase())
        .order('created_at', { ascending: false }).limit(600);
      if (error) throw error;
      const map = new Map();
      (data || []).forEach(n => {
        const k = n.batch_id || n.created_at;
        let g = map.get(k);
        if (!g) { g = { batch_id: k, body: n.body, author_name: n.author_name, created_at: n.created_at, total: 0, read: 0, deleted: 0 }; map.set(k, g); }
        g.total++; if (n.read_at) g.read++; if (n.deleted_at) g.deleted++;
        if (n.created_at < g.created_at) g.created_at = n.created_at;
      });
      return [...map.values()].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    } catch (e) { console.warn('[RPGCloud] listMyBroadcasts selhal:', e); return []; }
  }
  // poznámky pro přihlášeného žáka (in-game „vzkazy") — RLS pustí jen vlastní.
  // Vrací jen nesmazané.
  async function pullMyNotes() {
    if (!client || !user) return [];
    try {
      const { data, error } = await client.from('notes')
        .select('id,author_name,body,created_at,read_at')
        .eq('student_id', user.id).is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] pullMyNotes selhal:', e); return []; }
  }
  // žák si otevřel panel → označ všechny nepřečtené jako přečtené
  async function markMyNotesRead() {
    if (!client || !user) return;
    try { await client.rpc('mark_my_notes_read'); }
    catch (e) { console.warn('[RPGCloud] markMyNotesRead selhal:', e); }
  }
  // žák smaže svůj vzkaz (soft-delete; učiteli zůstane viditelný se stavem „smazáno")
  async function deleteMyNote(noteId) {
    if (!client || !user) return { ok: false };
    try { const { error } = await client.rpc('soft_delete_my_note', { p_id: noteId });
      if (error) throw error; return { ok: true }; }
    catch (e) { console.warn('[RPGCloud] deleteMyNote selhal:', e); return { ok: false, error: e.message }; }
  }

  // ── FÁZE 4: žebříček třídy ──
  // vrací pořadí spolužáků v daném ročníku (jen jméno/level/xp; viz SQL leaderboard())
  async function leaderboard(game) {
    if (!client || !user) return [];
    try {
      const { data, error } = await client.rpc('leaderboard', { p_game: game });
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] leaderboard selhal:', e); return []; }
  }

  /* ════════ PŘIJÍMAČKY — Fáze 21: cloud sync pokroku ════════ */
  // Vrátí uložený pokrok hubu (objekt) nebo {} když nic / offline.
  async function pzGetStats() {
    if (!client || !user) return {};
    try {
      const { data, error } = await client.rpc('pz_get_stats');
      if (error) throw error;
      return data || {};
    } catch (e) { console.warn('[RPGCloud] pzGetStats selhal:', e); return {}; }
  }
  // Uloží pokrok hubu (celý objekt). Vrací true/false.
  async function pzSaveStats(dataObj) {
    if (!client || !user || previewActive) return false;
    try {
      const { error } = await client.rpc('pz_save_stats', { p_data: dataObj || {} });
      if (error) throw error;
      return true;
    } catch (e) { console.warn('[RPGCloud] pzSaveStats selhal:', e); return false; }
  }
  /* ════════ PŘIJÍMAČKY — Fáze 27: anonymní počítadlo používání ════════
     Počítá se jen KOLIKRÁT nastala událost (den × druh), nic o tom, KDO. Posílá se i bez přihlášení, protože
     děti přijímačky používají bez účtu — jinak by učitel nevěděl, jestli je někdo vůbec otevřel. Učitelské účty
     se nepočítají. Počítadlo nesmí nikdy nic rozbít: každá chyba se tiše spolkne. Jména musí sedět se seznamem
     ve fázi 27 (SQL ostatní zahazuje). */
  const UDALOSTI_PZ = ['vstup', 'test_start', 'test_done', 'test_vzdan', 'test_obnoven', 'procvic', 'diag_done', 'konstrukce_check'];
  const JEDNOU_ZA_KARTU = { vstup: 1, procvic: 1, test_obnoven: 1 };   // jednou za návštěvu, ne za každou odpověď či obnovení stránky
  const frontaUdalosti = [];
  let udalostiPripraveny = false;
  function odesliUdalost(n) {
    if (!client || previewActive || isStaff()) return;
    try { client.rpc('pz_event', { p_event: n }).then(() => {}, () => {}); } catch (e) { /* počítadlo nic nerozbije */ }
  }
  function pzEvent(n) {
    if (UDALOSTI_PZ.indexOf(n) < 0) return;
    if (JEDNOU_ZA_KARTU[n]) {
      try { const k = 'PZ_EVT_' + n; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { /* bez sessionStorage se počítá pokaždé */ }
    }
    if (udalostiPripraveny) odesliUdalost(n); else if (frontaUdalosti.length < 12) frontaUdalosti.push(n);
  }
  function vyprazdniFrontuUdalosti() { udalostiPripraveny = true; frontaUdalosti.splice(0).forEach(odesliUdalost); }

  // STAFF: připravenost třídy (jméno + %). Prázdné pole když nemáš práva/offline.
  async function pzClassReadiness(classId) {
    if (!client || !user) return [];
    try {
      const { data, error } = await client.rpc('pz_class_readiness', { p_class: classId });
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] pzClassReadiness selhal:', e); return []; }
  }
  // STAFF: připravenost VŠECH žáků bez ohledu na třídu (Fáze 34). `null` = databáze funkci
  // nemá (fáze není spuštěná) nebo dotaz selhal → konzole složí seznam po třídách.
  async function pzAllReadiness() {
    if (!client || !user) return null;
    try {
      const { data, error } = await client.rpc('pz_all_readiness');
      if (error) throw error;
      return Array.isArray(data) ? data : null;
    } catch (e) { console.warn('[RPGCloud] pzAllReadiness selhal:', e); return null; }
  }
  // Diagnostika okruhů celé třídy (Fáze 22). Graceful: bez spuštěného
  // phase22.sql RPC neexistuje → prázdné pole → konzole heatmapu skryje.
  async function pzClassTopics(classId) {
    if (!client || !user) return [];
    try {
      const { data, error } = await client.rpc('pz_class_topics', { p_class: classId });
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] pzClassTopics selhal:', e); return []; }
  }

  /* ════════ VYSVĚTLENÍ POSTUPU — Fáze 6 ════════ */
  async function saveExplanation(game, mid, taskIdx, taskText, answer, explanation) {
    if (!client || !user || previewActive) return false;
    const text = String(explanation || '').trim();
    if (!text) return false;
    try {
      const { error } = await client.from('explanations').insert({
        user_id: user.id,
        display_name: (user.user_metadata && user.user_metadata.full_name) || user.email || '',
        game: String(game),
        mid: String(mid),
        task_idx: Number(taskIdx) || 0,
        task_text: String(taskText || '').slice(0, 500),
        answer: String(answer || '').slice(0, 100),
        explanation: text.slice(0, 1000)
      });
      if (error) throw error;
      return true;
    } catch (e) { console.warn('[RPGCloud] saveExplanation selhal:', e); return false; }
  }

  async function listExplanations({ game, mid, limit = 50, offset = 0, classId } = {}) {
    if (!client || !isStaff()) return [];
    try {
      let q = client.from('explanations')
        .select('id,created_at,display_name,game,mid,task_text,answer,explanation')
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);
      if (game) q = q.eq('game', game);
      if (mid)  q = q.eq('mid', mid);
      if (classId) {
        const { data: members } = await client.from('class_members')
          .select('user_id').eq('class_id', classId);
        if (members && members.length) {
          q = q.in('user_id', members.map(m => m.user_id));
        } else {
          return [];
        }
      }
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] listExplanations selhal:', e); return []; }
  }

  async function deleteExplanation(id) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    try {
      const { error } = await client.from('explanations').delete().eq('id', id);
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: String(e) }; }
  }

  // ── Fáze 6b — týdenní snímky chybovosti (snap_events) ───────────────
  // Vrací true jen když upload reálně proběhl — hra podle toho nastavuje
  // S.snapsMigrated (nepřihlášený žák nesmí o historické snímky přijít).
  async function pushErrsSnap(game, snaps) {
    if (!client || !user) return false;
    if (!Array.isArray(snaps) || snaps.length === 0) return false;
    const rows = snaps
      .filter(s => s && s.t && typeof s.errs === 'object')
      .map(s => ({ user_id: user.id, game, snapped_at: s.t, errs: s.errs || {} }));
    if (!rows.length) return false;
    const { error } = await client.from('snap_events')
      .upsert(rows, { onConflict: 'user_id,game,snapped_at', ignoreDuplicates: true });
    if (error) { console.warn('[RPGCloud] pushErrsSnap:', error.message); return false; }
    return true;
  }

  async function getErrsSnaps(game) {
    if (!client || !isStaff()) return [];
    const { data, error } = await client.from('snap_events')
      .select('user_id,snapped_at,errs')
      .eq('game', game)
      .order('snapped_at', { ascending: true });
    if (error) { console.warn('[RPGCloud] getErrsSnaps:', error.message); return []; }
    return data || [];
  }

  // ── Fáze 10 — zpětná vazba od hráčů ────────────────────────────────
  async function saveFeedback(body) {
    if (!client || !user) return { ok: false, error: 'Nejsi přihlášen.' };
    const text = String(body || '').trim();
    if (!text) return { ok: false, error: 'Zpráva je prázdná.' };
    try {
      const { error } = await client.from('feedback').insert({
        user_id: user.id,
        display_name: (user.user_metadata && user.user_metadata.full_name) || user.email || '',
        body: text.slice(0, 2000)
      });
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: String(e) }; }
  }

  async function listFeedback({ limit = 100 } = {}) {
    if (!client || !isStaff()) return [];
    try {
      const { data, error } = await client.from('feedback')
        .select('id,created_at,user_id,display_name,body')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] listFeedback:', e); return []; }
  }

  async function deleteFeedback(id) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    try {
      const { error } = await client.from('feedback').delete().eq('id', id);
      if (error) throw error;
      return { ok: true };
    } catch (e) { return { ok: false, error: String(e) }; }
  }

  // ════════════ Fáze 7 — živý souboj (Kahoot-style) ════════════
  // Tenké wrappery nad SECURITY DEFINER RPC funkcemi (viz phase7.sql).
  // Vše graceful: bez clienta/přihlášení vrací null/[]/false.
  let ceFaze29Chybi = false;   // fáze 29 (create_battle_g) v databázi není → dál se nezkouší
  async function createBattle(game, qcount, hostName, teamMode, grades) {
    if (!client || !user) return { error: 'Nejsi přihlášen.' };
    try {
      // Fáze 29: ročníky souboje uloží server (create_battle_g), takže je určuje JEN autor.
      // Bez nasazené fáze se spadne na původní funkce; otázky pak určí banka každého hráče.
      const gr = Array.isArray(grades) ? grades.filter(n => Number.isInteger(n) && n >= 3 && n <= 9).slice(0, 7) : [];
      if (gr.length && !ceFaze29Chybi) {
        const r = await client.rpc('create_battle_g', {
          p_game: game, p_qcount: qcount, p_host_name: hostName, p_team_mode: !!teamMode, p_grades: gr });
        if (!r.error) return r.data;
        const chybi = r.error.code === 'PGRST202' || /Could not find the function/i.test(r.error.message || '');
        if (!chybi) return { error: r.error.message || String(r.error) };
        ceFaze29Chybi = true;
        console.warn('[RPGCloud] create_battle_g není nasazená (fáze 29), zakládám původním způsobem.');
      }
      // Fáze 14: týmový režim přes create_battle_tm; jinak původní create_battle.
      const fn = teamMode ? 'create_battle_tm' : 'create_battle';
      const args = teamMode
        ? { p_game: game, p_qcount: qcount, p_host_name: hostName, p_team_mode: true }
        : { p_game: game, p_qcount: qcount, p_host_name: hostName };
      const { data, error } = await client.rpc(fn, args);
      if (error) return { error: error.message || String(error) };
      return data;
    } catch (e) { console.warn('[RPGCloud] createBattle:', e); return { error: String(e) }; }
  }
  /* Fáze 14: rychlá odveta — reset stejné místnosti zpět do lobby. */
  async function rematchBattle(battleId) {
    if (!client || !user) return null;
    try {
      const { data, error } = await client.rpc('rematch_battle', { p_battle: battleId });
      if (error) throw error; return data;
    } catch (e) { console.warn('[RPGCloud] rematchBattle:', e); return null; }
  }
  /* Fáze 32: výměna týmů v čekárně. Hráč pošle přání (swapRequest) a přehodí se teprve, až ho přijme hráč z druhého týmu
     (swapAccept) — oba si vymění tým. Vrací true / false (přání už neplatí, jiný tým, souboj běží); null = server fázi nemá. */
  async function battleSwapRequest(battleId, want) {
    if (!client || !user) return null;
    try {
      const { data, error } = await client.rpc('battle_swap_request', { p_battle: battleId, p_want: !!want });
      if (error) { if (error.code === 'PGRST202' || /Could not find the function/i.test(error.message || '')) return null; throw error; }
      return data === true;
    } catch (e) { console.warn('[RPGCloud] battleSwapRequest:', e); return false; }
  }
  async function battleSwapAccept(battleId, withUid) {
    if (!client || !user) return null;
    try {
      const { data, error } = await client.rpc('battle_swap_accept', { p_battle: battleId, p_with: withUid });
      if (error) { if (error.code === 'PGRST202' || /Could not find the function/i.test(error.message || '')) return null; throw error; }
      return data === true;
    } catch (e) { console.warn('[RPGCloud] battleSwapAccept:', e); return false; }
  }
  async function joinBattle(code, name) {
    if (!client || !user) return { error: 'Nejsi přihlášen.' };
    try {
      const { data, error } = await client.rpc('join_battle', { p_code: code, p_name: name });
      if (error) return { error: error.message || String(error) };
      return data;
    } catch (e) { console.warn('[RPGCloud] joinBattle:', e); return { error: String(e) }; }
  }
  async function battleState(battleId) {
    if (!client || !user) return null;
    try {
      const { data, error } = await client.rpc('battle_state', { p_battle: battleId });
      if (error) throw error; return data;
    } catch (e) { console.warn('[RPGCloud] battleState selhal:', e); return null; }
  }
  async function submitBattleAnswer(battleId, qi, correct, points) {
    if (!client || !user) return false;
    try {
      const { error } = await client.rpc('submit_battle_answer',
        { p_battle: battleId, p_qi: qi, p_correct: !!correct, p_points: Math.round(points) || 0 });
      return !error;
    } catch (e) { console.warn('[RPGCloud] submitBattleAnswer selhal:', e); return false; }
  }
  async function advanceBattle(battleId, qi) {
    if (!client || !user) return null;
    try {
      const { data, error } = await client.rpc('advance_battle', { p_battle: battleId, p_qi: qi });
      if (error) throw error; return data;
    } catch (e) { console.warn('[RPGCloud] advanceBattle:', e); return null; }
  }
  async function setBattleStatus(battleId, status) {
    if (!client || !user) return null;
    try {
      const { data, error } = await client.rpc('set_battle_status', { p_battle: battleId, p_status: status });
      if (error) throw error; return data;
    } catch (e) { console.warn('[RPGCloud] setBattleStatus:', e); return null; }
  }
  async function listActiveBattles() {
    if (!client || !user) return [];
    try {
      const { data, error } = await client.rpc('list_active_battles');
      if (error) throw error; return data || [];
    } catch (e) { console.warn('[RPGCloud] listActiveBattles selhal:', e); return []; }
  }
  async function inviteBattleEmail(battleId, email) {
    if (!client || !user) return false;
    try {
      const { error } = await client.rpc('invite_battle_email', { p_battle: battleId, p_email: email });
      return !error;
    } catch (e) { console.warn('[RPGCloud] inviteBattleEmail selhal:', e); return false; }
  }
  async function myBattleInvites() {
    if (!client || !user) return [];
    try {
      const { data, error } = await client.rpc('my_battle_invites');
      if (error) throw error; return data || [];
    } catch (e) { console.warn('[RPGCloud] myBattleInvites selhal:', e); return []; }
  }
  /* Fáze 13: trvalá historie soubojů. Hráč po skončení zapíše svůj výsledek
     (server si čísla dopočítá z battle_players → nelze podvrhnout). */
  async function recordBattleResult(battleId) {
    if (!client || !user) return false;
    try {
      const { error } = await client.rpc('record_battle_result', { p_battle: battleId });
      return !error;
    } catch (e) { console.warn('[RPGCloud] recordBattleResult selhal:', e); return false; }
  }
  /* Učitel: agregace soubojových statistik per žák (volitelně 1 ročník). */
  async function battleStatsAll(game) {
    if (!client || !user) return [];
    try {
      const { data, error } = await client.rpc('battle_stats_all', { p_game: game || null });
      if (error) throw error; return data || [];
    } catch (e) { console.warn('[RPGCloud] battleStatsAll selhal:', e); return []; }
  }
  /* Fáze 30: odměny za živý souboj počítá server. claim vydá každou odměnu
     JEDNOU (z dohraného souboje, i když se výsledek nezapsal) a vrátí souhrn
     pro hodnost a odznaky: { rewards:[{xp,credits,rank,total,team_won,…}], stats:{…} }.
     null = server odměny nemá (fáze 30 není nasazená) → hra dá odměnu po starém;
     false = chyba (síť…) → NIC se nevyplácí, nevyzvednuté se vydá při dalším vyzvednutí. */
  let ceFaze30Chybi = false;
  function _rpgChybi(e) { return !!e && (e.code === 'PGRST202' || /Could not find the function/i.test(e.message || '')); }
  // Dokud se po přihlášení rozhoduje, čí postup platí (attachGame), se odměna nevydává:
  // připsala by se postavě, kterou vzápětí nahradí cloud, a vyzvednutá by už nešla znovu.
  function _cekejNaSync(ms) {
    return new Promise(function (hotovo) {
      const t0 = Date.now();
      (function kolo() {
        if (!Object.keys(synchronizuje).some(function (k) { return synchronizuje[k]; }) || Date.now() - t0 > ms) return hotovo();
        setTimeout(kolo, 150);
      })();
    });
  }
  async function claimBattleRewards() {
    if (!client || !user || ceFaze30Chybi) return null;
    try {
      await _cekejNaSync(8000);
      const { data, error } = await client.rpc('claim_battle_rewards');
      if (error) { if (_rpgChybi(error)) { ceFaze30Chybi = true; return null; } throw error; }
      return data && typeof data === 'object' ? data : false;
    } catch (e) { console.warn('[RPGCloud] claimBattleRewards selhal:', e); return false; }
  }
  /* Vlastní souhrn pro profil (odehráno, výhry, body → hodnost, série…). */
  async function battleProfile() {
    if (!client || !user || ceFaze30Chybi) return null;
    try {
      const { data, error } = await client.rpc('battle_profile');
      if (error) { if (_rpgChybi(error)) { ceFaze30Chybi = true; return null; } throw error; }
      return data && typeof data === 'object' ? data : null;
    } catch (e) { console.warn('[RPGCloud] battleProfile selhal:', e); return null; }
  }
  /* Žák: vlastní soubojový souhrn. */
  async function battleStatsMe(game) {
    if (!client || !user) return null;
    try {
      const { data, error } = await client.rpc('battle_stats_me', { p_game: game || null });
      if (error) throw error; return (data && data[0]) || null;
    } catch (e) { console.warn('[RPGCloud] battleStatsMe selhal:', e); return null; }
  }
  /* Polling: zavolá cb(state) hned a pak každých intervalMs (default 1200).
     Vrací stop() funkci. Klient tím drží živý stav bez websocketů. */
  function pollBattle(battleId, cb, intervalMs) {
    let stopped = false, timer = null;
    async function tick() {
      if (stopped) return;
      const st = await battleState(battleId);
      if (!stopped && st && typeof cb === 'function') { try { cb(st); } catch (e) {} }
      if (!stopped) timer = setTimeout(tick, intervalMs || 1200);
    }
    tick();
    return () => { stopped = true; if (timer) clearTimeout(timer); };
  }

  // ════════════ Fáze 11 — věž legend ════════════
  // Soutěžní výstup věží. Vstup hlídá SERVER (tower_eligible podle kohorty
  // třídy z Fáze 5). Vše graceful: bez clienta/přihlášení null/[]/false.
  async function towerEligible(game) {
    if (!client || !user) return false;
    try {
      const { data, error } = await client.rpc('tower_eligible', { p_game: game });
      if (error) throw error;
      return data === true;
    } catch (e) { console.warn('[RPGCloud] towerEligible:', e); return false; }
  }
  // odešle výsledek pokusu; vrací {ok, best} (best = nejlepší patro sezóny)
  async function towerSubmit(game, floor) {
    if (!client || !user || previewActive) return { ok: false };
    try {
      const { data, error } = await client.rpc('tower_submit',
        { p_game: game, p_floor: Math.max(0, Math.round(floor) || 0) });
      if (error) return { ok: false, error: error.message };
      return { ok: true, best: data };
    } catch (e) { return { ok: false, error: String(e) }; }
  }
  async function towerBoard(game) {
    if (!client || !user) return [];
    try {
      const { data, error } = await client.rpc('tower_board', { p_game: game });
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] towerBoard:', e); return []; }
  }
  async function towerHall(game) {
    if (!client || !user) return [];
    try {
      const { data, error } = await client.rpc('tower_hall_of_fame', { p_game: game });
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] towerHall:', e); return []; }
  }
  // konec školního roku: zapíše top 10 do síně slávy (jen učitel/superadmin)
  async function towerCloseSeason(game) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    try {
      const { data, error } = await client.rpc('tower_close_season', { p_game: game });
      if (error) return { ok: false, error: error.message };
      return { ok: true, count: data };
    } catch (e) { return { ok: false, error: String(e) }; }
  }
  // Fáze 12 — žebříček sezóny pro učitele (vč. user_id pro mazání). Jen STAFF.
  async function towerBoardAdmin(game) {
    if (!client || !isStaff()) return [];
    try {
      const { data, error } = await client.rpc('tower_board_admin', { p_game: game });
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] towerBoardAdmin:', e); return []; }
  }
  // Fáze 12 — smazání žáka z žebříčku věže (aktuální sezóna). Jen STAFF.
  async function towerDeleteRun(userId, game) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    try {
      const { data, error } = await client.rpc('tower_delete_run', { p_user_id: userId, p_game: game });
      if (error) return { ok: false, error: error.message };
      return { ok: true, count: data };
    } catch (e) { return { ok: false, error: String(e) }; }
  }

  // centrální vykreslení žebříčku do prvku v mapě (žádné per-game edity).
  // Bez cloudu/preview → skryje. Bez přihlášení → teaser. Přihlášen → reálná data.
  /* Barva jména z obchodu (třída `nm-*`) pro JMÉNO PŘIHLÁŠENÉHO hráče; spolužákům ji ukáže až databáze, která
     jejich volbu vrátí (fáze SQL). Bez peněženky nebo bez koupené barvy prázdný řetězec. */
  function jmenoTrida() {
    try { return (typeof RPGWallet !== 'undefined' && RPGWallet.cssFor) ? String(RPGWallet.cssFor('badge') || '').replace(/[^a-z-]/g, '') : ''; }
    catch (e) { return ''; }
  }

  /* ── Vzhled spolužáků z obchodu (fáze 28 `look_of`, od fáze 33 i se skinem hrdiny) ──
     Server vrací jen pět id (rámeček, barva jména, titul, mazlíček, skin), a to už ověřená; klient je přesto
     znovu očistí (tvar `kategorie-slug`) a přeloží přes katalog `RPGWallet` — neznámé id se zahodí, takže
     nová položka v katalogu nepotřebuje změnu SQL. Do stránky jde jen `textContent` a očištěné třídy `[a-z-]`.
     Dokud fáze 28 v databázi není (funkce neexistuje), vrací se prázdný vzhled a žebříček vypadá jako dřív;
     dokud není fáze 33, chybí klíč `skin` a pixelový hrdina je ve výchozích barvách světa. */
  const LOOK_KAT = ['border', 'badge', 'title', 'pet', 'skin'];
  const lookCache = new Map();   // user_id → { t, look }
  let lookChybaDo = 0;           // po chybě (např. chybí fáze 28) se 5 min nezkouší znovu
  function lookCisty(l) {
    const o = {};
    if (!l || typeof l !== 'object' || Array.isArray(l)) return o;
    for (const k of LOOK_KAT) {
      const v = Object.prototype.hasOwnProperty.call(l, k) ? l[k] : null;
      if (typeof v === 'string' && new RegExp('^' + k + '-[a-z0-9-]{1,26}$').test(v)) o[k] = v;
    }
    return o;
  }
  async function lookOf(ids) {
    const ven = {};
    if (!client || !user || previewActive || !Array.isArray(ids)) return ven;
    const ted = Date.now(), chybi = [];
    for (const id of new Set(ids)) {
      if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) continue;
      const c = lookCache.get(id);
      if (c && ted - c.t < 60000) ven[id] = c.look; else chybi.push(id);
    }
    if (chybi.length && ted >= lookChybaDo) {
      const ptam = chybi.slice(0, 60);
      try {
        const { data, error } = await client.rpc('look_of', { p_ids: ptam });
        if (error) throw error;
        const got = {};
        (Array.isArray(data) ? data : []).forEach(r => { if (r && typeof r.user_id === 'string') got[r.user_id] = lookCisty(r.look); });
        ptam.forEach(id => { const l = got[id] || {}; lookCache.set(id, { t: ted, look: l }); ven[id] = l; });
      } catch (e) { lookChybaDo = ted + 300000; console.warn('[RPGCloud] look_of nedostupné:', e && e.message ? e.message : e); }
    }
    return ven;
  }
  function lookCss() {
    if (document.getElementById('lk-css')) return;
    const st = document.createElement('style'); st.id = 'lk-css';
    /* avatar 32 × 32 px (pixelový hrdina v rámu, `RPGKosmetika.rowAvatar`); `.lk-ini` = záloha bez hrdiny, rámeček s iniciálou 28 × 28 px */
    st.textContent = '.lk-av{position:relative;display:inline-grid;place-items:center;width:32px;height:32px;flex:0 0 32px}' +
      '.lk-av canvas{position:absolute;inset:0;width:32px;height:32px;image-rendering:pixelated;pointer-events:none}' +
      '.lk-av.lk-ini{width:28px;height:28px;flex-basis:28px}' +
      '.lk-av.lk-ini canvas{width:28px;height:28px}' +
      '.lk-av span{font-size:12px;font-weight:700;line-height:1;position:relative}' +
      '.lb-nm{min-width:4.5em}' +
      '.lk-col{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}' +
      '.lk-col .lb-nm{flex:none!important}' +
      '.lk-title{font-size:12px;line-height:1.2;color:var(--muted,#8895b5);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}' +
      '.lk-pet{flex:0 0 auto;image-rendering:pixelated;pointer-events:none}';
    document.head.appendChild(st);
  }
  /* Přidá k řádku vzhled hráče: pixelového hrdinu (ve skinu hráče, v jeho rámu) před jméno, barvu jména, titul a mazlíčka za jméno.
     `radek` je flex řádek, `jmenoEl` v něm jeho jméno; `opt.titul === false` titul vynechá. Hrdinu kreslí `RPGKosmetika.rowAvatar` siluetou
     světa stránky; nemá-li stránka čím (starší jádro sprite v mezipaměti, hub bez zdroje hrdiny), zůstane rámeček s iniciálou jako dřív.
     Bez vzhledu nebo bez modulů kosmetiky nedělá nic. */
  function lookDekoruj(radek, jmenoEl, look, opt) {
    try {
      const l = lookCisty(look);
      if (!radek || !jmenoEl || !LOOK_KAT.some(k => l[k])) return;
      const W = typeof RPGWallet !== 'undefined' && RPGWallet.itemById ? RPGWallet : null;
      const polozka = (id, kat) => { const it = W && id ? W.itemById(id) : null; return it && it.cat === kat ? it : null; };
      lookCss();
      const bar = polozka(l.badge, 'badge');
      if (bar && bar.cssKey) { const c = String(bar.cssKey).replace(/[^a-z-]/g, ''); if (c) jmenoEl.classList.add(c); }
      const ram = l.border && typeof RPGKosmetika !== 'undefined' && RPGKosmetika.has && RPGKosmetika.has(l.border) && polozka(l.border, 'border') ? l.border : null;
      const sk = polozka(l.skin, 'skin'), skin = sk && typeof sk.skinKey === 'string' ? sk.skinKey : null;
      if (ram || skin) {
        const hr = typeof RPGKosmetika !== 'undefined' && RPGKosmetika.rowAvatar ? RPGKosmetika.rowAvatar({ frame: ram, skin }) : null;
        if (hr) {
          const av = document.createElement('span'); av.className = 'lk-av lk-hero'; av.setAttribute('aria-hidden', 'true');
          av.appendChild(hr);
          radek.insertBefore(av, jmenoEl);
        } else if (ram) {
          const av = document.createElement('span'); av.className = 'lk-av lk-ini'; av.setAttribute('aria-hidden', 'true');
          const cv = document.createElement('canvas'); cv.width = 14; cv.height = 14;
          const ctx = cv.getContext('2d');
          if (ctx) { const img = ctx.createImageData(14, 14); img.data.set(RPGKosmetika.renderFrame(ram, 14, 14, 0)); ctx.putImageData(img, 0, 0); }
          const ini = document.createElement('span'); ini.textContent = Array.from(String(jmenoEl.textContent || '?'))[0] || '?';
          av.appendChild(cv); av.appendChild(ini);
          radek.insertBefore(av, jmenoEl);
        }
      }
      /* titul stojí pod jménem (v řádku vedle jména by jméno zmizelo), proto jméno + titul tvoří sloupec */
      const tit = opt && opt.titul === false ? null : polozka(l.title, 'title');   // úzké řádky (živý souboj) titul nenesou
      let sloupec = jmenoEl;
      if (tit && tit.name) {
        const col = document.createElement('span'); col.className = 'lk-col';
        radek.insertBefore(col, jmenoEl); col.appendChild(jmenoEl);
        const t = document.createElement('span'); t.className = 'lk-title'; t.textContent = String(tit.name);
        col.appendChild(t); sloupec = col;
      }
      const za = sloupec.nextSibling;
      if (l.pet && polozka(l.pet, 'pet') && typeof RPGMazlicci !== 'undefined' && RPGMazlicci.has && RPGMazlicci.has(l.pet)) {
        const sz = RPGMazlicci.size(l.pet), S = 2, w = sz.cols * S + 4, h = sz.rows * S + 4;
        const cv = document.createElement('canvas'); cv.className = 'lk-pet'; cv.width = w; cv.height = h; cv.setAttribute('aria-hidden', 'true');
        const ctx = cv.getContext('2d');
        if (ctx) RPGMazlicci.frame(ctx, l.pet, { x: 2, feet: h - 2, S, t: 0, tS: 0, state: 'idle', rm: true });
        radek.insertBefore(cv, za);
      }
    } catch (e) { /* vzhled je jen ozdoba — chyba nesmí rozbít žebříček */ }
  }

  /* Ozdobí řádky seznamu (žebříček třídy, Věž): každému řádku `selRadek` dá vzhled, který vrátí
     getLook(řádek), a řádkům bez rámečku přidá prázdné místo stejné šířky, ať jména začínají pod sebou. */
  function lookRadky(koren, selRadek, selJmeno, getLook) {
    try {
      if (!koren || typeof getLook !== 'function') return;
      koren.querySelectorAll(selRadek).forEach(radek => {
        const jm = radek.querySelector(selJmeno);
        if (jm) lookDekoruj(radek, jm, getLook(radek));
      });
      if (!koren.querySelector('.lk-av')) return;
      const ini = koren.querySelector('.lk-av.lk-ini') ? ' lk-ini' : '';   // záloha s iniciálou je užší, prázdné místo musí mít stejnou šířku
      koren.querySelectorAll(selRadek).forEach(radek => {
        if (radek.querySelector('.lk-av')) return;
        const jm = radek.querySelector(selJmeno);
        if (!jm) return;
        const sp = document.createElement('span'); sp.className = 'lk-av lk-prazdny' + ini; sp.setAttribute('aria-hidden', 'true');
        radek.insertBefore(sp, jm.closest('.lk-col') || jm);
      });
    } catch (e) { /* vzhled je jen ozdoba */ }
  }

  async function renderLeaderboardInto(elId, game) {
    const el = document.getElementById(elId);
    if (!el) return;
    if (!client || previewActive) { el.style.display = 'none'; return; }
    const px = 'font-family:var(--px,monospace)';
    const header = '<div style="' + px + ';font-weight:700;font-size:12px;color:var(--gold,#19e6e6);margin-bottom:8px;letter-spacing:1px">— 🏆 ŽEBŘÍČEK TŘÍDY —</div>';
    if (!user) {
      const ghost = ['🥇 ████████  LV ?  ??? XP', '🥈 ██████  LV ?  ??? XP', '🥉 ███████  LV ?  ??? XP'];
      el.style.display = 'block';
      el.innerHTML = header +
        ghost.map(t => '<div style="' + px + ';font-size:13px;padding:5px 8px;border-radius:5px;background:rgba(255,255,255,.03);margin:3px 0;filter:blur(3.5px);user-select:none;color:var(--muted,#8895b5)">' + t + '</div>').join('') +
        '<div style="text-align:center;margin-top:10px;' + px + ';font-size:12px;color:var(--muted,#8895b5)">Přihlas se a zjisti pořadí ve třídě<br>' +
        '<button onclick="var b=document.getElementById(\'cloud-btn\');if(b)b.click();" style="margin-top:6px;cursor:pointer;' + px + ';font-weight:700;font-size:12px;padding:5px 10px;border-radius:4px;border:1px solid var(--blue,#5dc8f0);background:transparent;color:var(--blue,#5dc8f0)">🔑 Přihlásit</button></div>';
      return;
    }
    let rows = [];
    try { rows = await leaderboard(game); } catch (e) { el.style.display = 'none'; return; }
    // sám hráč bez spolužáků = jen 1 řádek (on sám) → nemá smysl ukazovat
    if (!rows || rows.length < 2) { el.style.display = 'none'; return; }
    const medal = i => (i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1) + '.');
    let vzhled = {};
    try { vzhled = await lookOf(rows.map(r => r.user_id)); } catch (e) { vzhled = {}; }
    el.innerHTML = header +
      rows.map((r, i) =>
        '<div data-uid="' + esc(r.user_id) + '" style="display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:5px;' +
        px + ';font-size:13px;margin:3px 0;' +
        (r.is_me ? 'background:rgba(25,230,230,.14);border:1px solid var(--gold,#19e6e6)' : 'background:rgba(255,255,255,.03)') + '">' +
        '<span style="min-width:26px;text-align:center">' + medal(i) + '</span>' +
        '<span class="lb-nm' + (r.is_me && jmenoTrida() ? ' ' + jmenoTrida() : '') + '" style="flex:1;color:' + (r.is_me ? 'var(--gold,#19e6e6)' : 'var(--text,#e8eaf6)') + ';font-weight:700;' +
        'overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(r.display_name) + (r.is_me ? ' (ty)' : '') + '</span>' +
        '<span style="color:var(--muted,#8895b5);font-size:12px;white-space:nowrap">LV ' + ((r.lvl || 1) | 0) + '</span>' +
        '<span style="color:var(--blue,#5dc8f0);min-width:62px;text-align:right">' + ((r.xp || 0) | 0) + ' XP</span>' +
        '</div>'
      ).join('');
    el.style.display = 'block';
    lookRadky(el, '[data-uid]', '.lb-nm', radek => vzhled[radek.getAttribute('data-uid')]);
  }

  // stránku smí vidět jen učitel/superadmin — jinak přesměruj na hub
  async function requireStaff(redirect) {
    await init();
    if (!isStaff()) {
      alert('Tato stránka je jen pro učitele. Přihlas se učitelským účtem.');
      location.href = redirect || 'rpg-matematika.html';
      return false;
    }
    return true;
  }

  /* ── UI: malá přihlašovací lišta ── */
  function makeBar(extra) {
    const b = document.createElement('div');
    b.id = 'cloud-bar';
    b.style.cssText =
      'display:none;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;text-align:center;' +
      'font-family:var(--px,monospace);font-size:13px;margin:0 0 14px;padding:9px 13px;border-radius:6px;' +
      'border:1px solid var(--line,#2a3450);background:rgba(0,0,0,.28);' + (extra || '');
    b.innerHTML =
      '<span id="cloud-status" style="color:var(--muted,#8895b5)"></span>' +
      '<button id="cloud-btn" style="cursor:pointer;font-family:inherit;font-weight:700;font-size:12px;' +
      'padding:7px 13px;border-radius:5px;border:2px solid var(--blue,#5dc8f0);' +
      'background:var(--blue,#5dc8f0);color:#06101e">🔑 Přihlásit přes Google</button>' +
      '<span style="flex-basis:100%;height:0"></span>' +
      '<span style="font-size:12px;color:var(--muted,#8895b5)">Přihlášením souhlasíš se ' +
      '<a href="soukromi.html" target="_blank" style="color:var(--blue,#5dc8f0)">zásadami soukromí</a> a ' +
      '<a href="podminky.html" target="_blank" style="color:var(--blue,#5dc8f0)">podmínkami</a>.</span>';
    return b;
  }
  function paint() {
    const wrap = document.getElementById('cloud-bar');
    const status = document.getElementById('cloud-status');
    const btn = document.getElementById('cloud-btn');
    if (!wrap || !status || !btn) return;
    if (!configured()) { wrap.style.display = 'none'; return; }
    wrap.style.display = 'flex';
    if (user) {
      status.textContent = '☁️ ' + (user.email || '') + ' — postava se ukládá do cloudu. Odhlášení ji z tohoto zařízení smaže (v cloudu zůstane).';
      btn.textContent = 'Odhlásit';
      btn.onclick = logout;
    } else {
      status.textContent = 'Hraješ lokálně. Přihlas se a měj postavu na všech zařízeních.';
      btn.textContent = '🔑 Přihlásit přes Google';
      btn.onclick = login;
    }
  }

  /* sandbox localStorage pro jeden klíč → v náhledu se nic neuloží na disk */
  const memStore = {};
  function sandboxStorage(key) {
    const real = {
      get: localStorage.getItem.bind(localStorage),
      set: localStorage.setItem.bind(localStorage),
      del: localStorage.removeItem.bind(localStorage)
    };
    localStorage.getItem    = (k) => k === key ? (k in memStore ? memStore[k] : null) : real.get(k);
    localStorage.setItem    = (k, v) => { if (k === key) memStore[k] = String(v); else real.set(k, v); };
    localStorage.removeItem = (k) => { if (k === key) delete memStore[k]; else real.del(k); };
    return memStore;
  }
  function previewBanner(text, color) {
    const b = document.createElement('div');
    b.id = 'preview-banner';
    b.style.cssText =
      'position:fixed;top:0;left:0;right:0;z-index:9999;text-align:center;' +
      'font-family:var(--px,monospace);font-weight:700;font-size:13px;letter-spacing:1px;' +
      'padding:8px 12px;color:#06101e;background:' + (color || '#f4d03f') + ';box-shadow:0 2px 10px #0008';
    b.textContent = text;
    document.body.appendChild(b);
    document.body.style.paddingTop = '38px';
    /* přišpendlené celoobrazovkové rozvržení boje (#s-battle, position:fixed) body nepatří padding — řídí se touhle proměnnou (3. 12. 2026:
       banner zakrýval tlačítko ÚTĚK na tabletu na šířku) */
    document.documentElement.style.setProperty('--predn', '38px');
  }

  /* plovoucí widget „Vzkazy" — poznámky učitele pro přihlášeného žáka.
     Funguje ve všech hrách bez per-game úprav (volá se z attachGame). */
  function esc(s){return String(s==null?'':s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));}

  /* Plovoucí tlačítka Úkoly a Vzkazy leží přes spodní okraj obrazovky. V boji, tréninku a věži jsou
     tam odpovědi (na telefonu volby C a D) a uprostřed úlohy je žák nepotřebuje — „Procvičit“ by ho
     z ní navíc vytrhlo — takže se tam schovají. `:has()` umí Chrome 105+ a Safari 15.4+; starší
     prohlížeč pravidlo celé zahodí a tlačítka zůstanou vidět jako dřív. Mezera na konci stránky
     dovolí odrolovat poslední odkaz nad tlačítka. Na dotyku dostanou tlačítka 44 px. */
  try {   // testy načítají modul ve vm s okleštěným `document` — bez try by tam spadl celý modul
    const st = document.createElement('style');
    st.id = 'rpg-plovouci-css';
    st.textContent =
      'body:has(#s-battle.active,#s-train.active,#s-tower.active) :is(#rpg-asg-btn,#rpg-notes-btn,#rpg-asg-panel,#rpg-notes-panel){display:none!important}' +
      '#rpg-widget-mezera{height:64px;flex:none;pointer-events:none}' +
      '@media(pointer:coarse){#rpg-asg-btn,#rpg-notes-btn{min-height:44px}.rpg-note-del,.rpg-asg-go{min-width:44px;min-height:44px}}';
    (document.head || document.documentElement).appendChild(st);
  } catch (e) { /* bez DOM (Node) se nic nevkládá */ }
  function mezeraPodWidgety() {
    const maji = !!(document.getElementById('rpg-notes-btn') || document.getElementById('rpg-asg-btn'));
    let m = document.getElementById('rpg-widget-mezera');
    if (maji && !m) { m = document.createElement('div'); m.id = 'rpg-widget-mezera'; m.setAttribute('aria-hidden', 'true'); document.body.appendChild(m); }
    else if (!maji && m) m.remove();
  }

  async function refreshNotesWidget() {
    if (previewActive || !user) return;
    let notes = [];
    try { notes = await pullMyNotes(); } catch (e) { return; }
    let btn = document.getElementById('rpg-notes-btn');
    if (!notes.length) { if (btn) btn.remove(); const p=document.getElementById('rpg-notes-panel'); if(p)p.remove(); mezeraPodWidgety(); return; }
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'rpg-notes-btn';
      btn.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:9998;background:#19e6e6;color:#06101e;border:none;border-radius:22px;padding:10px 16px;font-family:inherit;font-weight:700;font-size:14px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4)';
      btn.onclick = () => {
        const p = document.getElementById('rpg-notes-panel');
        if (!p) return;
        const opening = (p.style.display === 'none');
        p.style.display = opening ? 'block' : 'none';
        if (opening) {                      // otevření panelu = přečteno
          markMyNotesRead().then(() => {
            const b = document.getElementById('rpg-notes-btn');
            if (b) b.style.background = '#19e6e6';   // shodit „nepřečteno" zvýraznění
            const dot = document.getElementById('rpg-notes-dot');
            if (dot) dot.remove();
          });
        }
      };
      document.body.appendChild(btn);
      mezeraPodWidgety();
    }
    const unread = notes.filter(n => !n.read_at).length;
    btn.textContent = '📨 Vzkazy (' + notes.length + ')';
    btn.style.background = unread ? '#ffb020' : '#19e6e6';   // oranžová = něco nepřečteno
    let panel = document.getElementById('rpg-notes-panel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'rpg-notes-panel';
      panel.style.cssText = 'position:fixed;right:14px;bottom:62px;z-index:9998;width:min(340px,90vw);max-height:60vh;overflow:auto;background:#161b2e;color:#e8eaf6;border:1px solid #2b3350;border-radius:12px;padding:12px 14px;box-shadow:0 8px 28px rgba(0,0,0,.5);display:none;font-family:inherit';
      document.body.appendChild(panel);
    }
    panel.innerHTML = '<div style="font-weight:700;color:#19e6e6;margin-bottom:8px;font-size:14px">📨 Vzkazy od učitele</div>' +
      notes.map(n =>
        '<div data-note="' + esc(n.id) + '" style="background:#1f2740;border-radius:8px;padding:8px 10px;margin:6px 0' +
        (n.read_at ? '' : ';border-left:3px solid #ffb020') + '">' +
        '<div style="font-size:14px;line-height:1.5">' + esc(n.body) + '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:5px">' +
        '<span style="font-size:12px;color:#8896a6">' + esc(n.author_name || 'učitel') + ' · ' +
        esc(new Date(n.created_at).toLocaleDateString('cs-CZ')) + '</span>' +
        '<button class="rpg-note-del" data-del="' + esc(n.id) + '" style="background:none;border:none;color:#ff6b6b;cursor:pointer;font-size:13px;padding:2px 4px" title="smazat vzkaz">🗑</button>' +
        '</div></div>'
      ).join('');
    panel.querySelectorAll('.rpg-note-del').forEach(b => {
      b.onclick = async () => {
        const id = b.getAttribute('data-del');
        b.disabled = true;
        const r = await deleteMyNote(id);
        if (r.ok) refreshNotesWidget(); else b.disabled = false;
      };
    });
  }

  /* plovoucí widget „Úkoly od učitele" (Fáze 20) — úkoly zadané třídě žáka.
     Game-agnostic (volá se z attachGame). Filtruje na hru dané karty (saveKey). */
  async function refreshAssignmentsWidget(saveKey) {
    if (previewActive || !user) return;
    let items = [];
    try { items = await pullMyAssignments(); } catch (e) { return; }
    items = (items || []).filter(a => a.game === saveKey);
    let btn = document.getElementById('rpg-asg-btn');
    if (!items.length) { if (btn) btn.remove(); const p = document.getElementById('rpg-asg-panel'); if (p) p.remove(); mezeraPodWidgety(); return; }
    // AREAS je ve hrách `const` — na window není (dřív `window.AREAS` → panel ukazoval jen „Mise 3-2“)
    const mname = mid => { try { const A = typeof AREAS !== 'undefined' ? AREAS : null; if (Array.isArray(A)) for (const ar of A) for (const m of (ar.missions || [])) if (m.id === mid) return m.name; } catch (e) {} return 'Mise ' + mid; };
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'rpg-asg-btn';
      btn.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:9998;background:#ffb020;color:#06101e;border:none;border-radius:22px;padding:10px 16px;font-family:inherit;font-weight:700;font-size:14px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4)';
      btn.onclick = () => { const p = document.getElementById('rpg-asg-panel'); if (p) p.style.display = (p.style.display === 'none') ? 'block' : 'none'; };
      document.body.appendChild(btn);
      mezeraPodWidgety();
    }
    btn.textContent = '📋 Úkoly (' + items.length + ')';
    let panel = document.getElementById('rpg-asg-panel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'rpg-asg-panel';
      panel.style.cssText = 'position:fixed;left:14px;bottom:62px;z-index:9998;width:min(340px,90vw);max-height:60vh;overflow:auto;background:#161b2e;color:#e8eaf6;border:1px solid #2b3350;border-radius:12px;padding:12px 14px;box-shadow:0 8px 28px rgba(0,0,0,.5);display:none;font-family:inherit';
      document.body.appendChild(panel);
    }
    const today = new Date().toISOString().slice(0, 10);
    panel.innerHTML = '<div style="font-weight:700;color:#ffb020;margin-bottom:8px;font-size:14px">📋 Úkoly od učitele</div>' +
      items.map(a => {
        const due = a.due_date ? ('do ' + new Date(a.due_date).toLocaleDateString('cs-CZ')) : 'bez termínu';
        const overdue = a.due_date && a.due_date < today;
        return '<div style="background:#1f2740;border-radius:8px;padding:8px 10px;margin:6px 0' + (overdue ? ';border-left:3px solid #ff6b6b' : '') + '">' +
          '<div style="font-size:14px;line-height:1.4">' + esc(mname(a.mission_id)) + '</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:5px">' +
          '<span style="font-size:12px;color:' + (overdue ? '#ff9b9b' : '#8896a6') + '">📅 ' + esc(due) + ' · ' + esc(a.class_name || '') + '</span>' +
          '<button class="rpg-asg-go" data-mid="' + esc(a.mission_id) + '" style="background:#3399cc;border:none;color:#fff;border-radius:6px;padding:4px 10px;font-size:12px;cursor:pointer">🎯 Procvičit</button>' +
          '</div></div>';
      }).join('');
    panel.querySelectorAll('.rpg-asg-go').forEach(b => {
      b.onclick = () => { const mid = b.getAttribute('data-mid'); if (typeof window.goPractice === 'function') { window.goPractice(mid); const p = document.getElementById('rpg-asg-panel'); if (p) p.style.display = 'none'; } };
    });
  }

  /* napojení pro jednotlivou hru: lišta + stažení postavy po přihlášení.
     Učitelský náhled přes URL: ?preview=1 (hraní nanečisto) nebo
     ?su=<user_id>&game=<KEY> (read-only pohled na postavu žáka). */
  // Spustí callback hned, když už DOM proběhl, jinak počká na DOMContentLoaded.
  // Nutné, protože hry teď volají attachGame z 'load' listeneru (defer) =>
  // DOMContentLoaded už mezitím proběhl a klasický listener by se nespustil.
  function onDomReady(cb) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cb);
    else cb();
  }

  /* Odhlášení z profilu hry. Doménového žáka přihlášení rovnou pustí na mapu, takže úvodní
     obrazovku s lištou neuvidí — na sdíleném tabletu by se neměl kde odhlásit. Blok se vloží
     do panelu NASTAVENÍ (kolem #pr-rm) a ukáže se jen přihlášenému mimo náhled. */
  /* Odhlášení přímo na MAPĚ hry (Vojta 10. 11. 2026: „chci výraznější tlačítko“). Doménový žák úvod s lištou přeskočí a
     dřív se mohl odhlásit jen z profilu → NASTAVENÍ, takže na sdíleném tabletu zůstával přihlášený předchozí žák.
     Pruh ukazuje, kdo je přihlášený, a tlačítko je vždy na očích (jen když je někdo přihlášený; v náhledu se nic neukazuje).
     Jména a e-mail jen přes textContent. Pod topnav, aby se nepletl do jeho řádku (telefon 360 px). */
  function mapaOdhlaseni() {
    const wrap = document.querySelector('#s-map .wrap');
    const nav = wrap && wrap.querySelector('.topnav');
    if (!nav) return;
    let box = document.getElementById('map-cloud');
    if (!user || previewActive || !configured()) { if (box) box.style.display = 'none'; return; }
    if (!box) {
      box = document.createElement('div');
      box.id = 'map-cloud';
      box.style.cssText = 'margin:0 0 12px;padding:8px 12px;border:1px solid var(--line,#2a3450);border-radius:6px;' +
        'background:rgba(0,0,0,.22);display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;' +
        'font-family:var(--read,inherit);font-size:14px;color:var(--text,#e6ecf7)';
      const t = document.createElement('div');
      t.id = 'map-cloud-txt';
      t.style.cssText = 'flex:1 1 200px;min-width:0;overflow-wrap:anywhere;line-height:1.4';
      const b = document.createElement('button');
      b.id = 'map-logout'; b.type = 'button'; b.className = 'btn sm r';
      b.style.cssText = 'min-height:44px;flex:0 0 auto';
      b.textContent = 'Odhlásit se';
      b.onclick = () => logout();
      box.appendChild(t); box.appendChild(b);
      nav.insertAdjacentElement('afterend', box);
    }
    box.style.display = 'flex';
    const t = document.getElementById('map-cloud-txt');
    const kdo = document.createElement('div');
    const jmeno = (user.user_metadata && user.user_metadata.full_name) || '';
    kdo.appendChild(document.createTextNode('☁️ Přihlášen: '));
    const nm = document.createElement('b');
    nm.textContent = jmeno || user.email || 'žák';
    kdo.appendChild(nm);
    const rada = document.createElement('div');
    rada.style.cssText = 'font-size:12px;color:var(--muted,#8895b5)';
    rada.textContent = 'Končíš? Odhlas se — další žák na tomto tabletu pak začne čistě. Tvá postava zůstane v cloudu.';
    t.replaceChildren(kdo, rada);
  }

  function profilOdhlaseni() {
    const rm = document.getElementById('pr-rm');
    const panel = rm && rm.closest('.panel');
    if (!panel) return;
    let box = document.getElementById('pr-cloud');
    if (!user || previewActive || !configured()) { if (box) box.style.display = 'none'; return; }
    if (!box) {
      box = document.createElement('div');
      box.id = 'pr-cloud';
      box.style.cssText = 'margin-top:14px;padding-top:12px;border-top:1px solid var(--line,#2a3450);display:flex;' +
        'align-items:center;gap:12px;flex-wrap:wrap;font-family:var(--read);font-size:14px;color:var(--text)';
      const t = document.createElement('span');
      t.id = 'pr-cloud-txt';
      t.style.cssText = 'flex:1 1 220px;min-width:0;overflow-wrap:anywhere';
      const b = document.createElement('button');
      b.id = 'pr-logout'; b.type = 'button'; b.className = 'btn sm r';
      b.style.minHeight = '44px';
      b.textContent = 'Odhlásit';
      b.onclick = () => logout();
      box.appendChild(t); box.appendChild(b); panel.appendChild(box);
    }
    box.style.display = 'flex';
    const t = document.getElementById('pr-cloud-txt');
    const kdo = document.createElement('span');
    const jmeno = (user.user_metadata && user.user_metadata.full_name) || '';
    kdo.appendChild(document.createTextNode('☁️ '));
    if (jmeno) {
      const nm = document.createElement('span'); nm.textContent = jmeno; nm.className = jmenoTrida(); nm.style.fontWeight = '700';
      kdo.appendChild(nm); kdo.appendChild(document.createTextNode(' · ' + (user.email || '')));
    } else {
      const nm = document.createElement('span'); nm.textContent = user.email || 'přihlášen'; nm.className = jmenoTrida();
      kdo.appendChild(nm);
    }
    const rada = document.createElement('span');
    rada.style.cssText = 'font-size:12px;color:var(--muted)';
    rada.textContent = 'Na sdíleném tabletu se po hraní odhlas — postava z tabletu zmizí, v cloudu zůstane.';
    t.replaceChildren(kdo, document.createElement('br'), rada);
  }

  let hraKlic = null;          // klíč hry na této stránce (pro tep)
  // Cloud platí, ale hra už jede se starým stavem v paměti → načíst ho i do hry (z boje na mapu).
  function nactiDoHry() {
    try { if (document.querySelector('#s-battle.active') && typeof exitBattle === 'function') exitBattle(); } catch (e) {}
    if (typeof window.continueGame === 'function') { try { window.continueGame(); } catch (e) {} }
  }
  /* Tep hry (co 120 s): drží updated_at čerstvé (tečka „online“ v konzoli) a přenese do hry
     nové odemčení od učitele. Nejdřív sloučit, pak odeslat — dřív se odesílalo PŘED
     stažením, takže do cloudu šel stav bez odemčení a učitelův zásah zmizel. */
  async function tep(saveKey) {
    try {
      if (!client || !currentUser() || synchronizuje[saveKey]) return;
      let localNow = null;
      try { localNow = JSON.parse(localStorage.getItem(saveKey)); } catch (e) {}
      if (!localNow || typeof localNow !== 'object') return;
      const cloud = await pull(saveKey);
      const mam = Array.isArray(localNow.teacherUnlocked) ? localNow.teacherUnlocked : [];
      const merged = [...new Set([...(cloud && Array.isArray(cloud.teacherUnlocked) ? cloud.teacherUnlocked : []), ...mam])];
      if (merged.length !== mam.length) {
        localNow.teacherUnlocked = merged;
        localStorage.setItem(saveKey, JSON.stringify(localNow));
        // Ve hrách je stav `let S` — na window není (dřív `window.S` → do hry se odemčení nedostalo nikdy)
        if (hraBezi() && typeof S !== 'undefined' && S && typeof S === 'object') S.teacherUnlocked = merged.slice();
        if (typeof window.renderMap === 'function') { try { window.renderMap(); } catch (e) {} }
      }
      push(saveKey, localNow);
    } catch (e) {}
  }

  function attachGame(saveKey, onLoaded) {
    const params  = new URLSearchParams(location.search);
    // ?teorie=<mise> je režim jen-teorie (rpg-teorie.js): vždy izolované úložiště, žákův postup se nedotkne
    const teorieMod = params.has('teorie');
    const preview = params.get('preview') === '1' || teorieMod;
    const suId    = params.get('su');

    if (preview || suId) { previewActive = true; sandboxStorage(saveKey); }

    onDomReady(async () => {
      // ── Učitelský pohled na postavu žáka (read-only) ──
      if (suId) {
        const okStaff = await requireStaff();
        if (!okStaff) return;
        const data = await pullSaveFor(suId, saveKey);
        if (data) memStore[saveKey] = JSON.stringify(data);
        previewBanner('👁 NÁHLED POSTAVY ŽÁKA — jen ke čtení, nic se neukládá. ✕ zavřít kartou.', '#19e6e6');
        const jump = () => {
          if (typeof window.loadS === 'function' && typeof window.go === 'function') {
            if (data) { window.loadS(); window.go('map'); }
          }
        };
        if (document.readyState === 'complete') jump();
        else window.addEventListener('load', jump);
        return;
      }
      // ── Režim jen-teorie: ?teorie=<mise> (hub, trénink, konzole, přijímačky) ──
      // Neplatná hodnota nespadne: rpg-teorie.js otevře první téma ročníku.
      if (teorieMod) {
        const mid = params.get('teorie') || '';
        const otevriT = () => {
          if (typeof window.startGame !== 'function' || typeof window.startLearn !== 'function') return;
          const ni = document.getElementById('ni');
          if (ni && !ni.value) ni.value = 'VÝKLAD';
          try {
            window.startGame();
            if (window.RPGTeorie) window.RPGTeorie.otevri(/^[0-9]-[0-9]$/.test(mid) ? mid : '', { projektor: params.get('projektor') === '1' });
            else if (/^[0-9]-[0-9]$/.test(mid)) window.startLearn(mid);
          } catch (e) { console.warn('teorie se nepodařilo otevřít', e); }
        };
        if (document.readyState === 'complete') otevriT();
        else window.addEventListener('load', otevriT);
        return;
      }
      // ── Přímý vstup do VÝKLADU (odkaz z přijímaček) ──
      // Jede přes preview, takže localStorage je izolovaný a žákův postup zůstane netknutý.
      // Tvar mise se ověřuje: hodnota jde z adresního řádku, tedy zvenčí.
      const learnMid = params.get('learn');
      if (preview && learnMid && /^[0-9]-[0-9]$/.test(learnMid)) {
        if (!window.RPGTeorie) previewBanner('📖 VÝKLAD K TÉMATU — otevřeno z přijímaček, do hry se nic neukládá.', '#39ff9e');
        const otevri = () => {
          if (typeof window.startGame !== 'function' || typeof window.startLearn !== 'function') return;
          const ni = document.getElementById('ni');
          if (ni && !ni.value) ni.value = 'VÝKLAD';
          try { window.startGame(); if (window.RPGTeorie) window.RPGTeorie.otevri(learnMid, {}); else window.startLearn(learnMid); } catch (e) { console.warn('výklad se nepodařilo otevřít', e); }
        };
        if (document.readyState === 'complete') otevri();
        else window.addEventListener('load', otevri);
        return;
      }
      // ── Náhled hry (učitel si hraje nanečisto) ──
      if (preview) {
        previewBanner('🎬 NÁHLED HRY — hraješ nanečisto, nic se neukládá.', '#f4d03f');
        return;
      }
      // ── Normální režim ──
      const wrap = document.querySelector('#s-intro .wrap');
      if (wrap) wrap.insertBefore(makeBar(), wrap.firstChild);
      onChange(async (u) => {
        paint();
        profilOdhlaseni();
        mapaOdhlaseni();
        if (u) {
          refreshNotesWidget();
          refreshAssignmentsWidget(saveKey);
          // žebříček na mapě (pokud hra má prvek #map-leaderboard a renderMap)
          if (typeof window.renderMap === 'function') { try { window.renderMap(); } catch (e) {} }
          // Dokud se nerozhodne, čí postup platí, hra do cloudu nic neposílá (push jen poznamená).
          synchronizuje[saveKey] = true;
          let cloud = null, local = null, cloudDone = 0, mergedTU = [], chosen = null;
          try {
            cloud = await pull(saveKey);
            try { local = JSON.parse(localStorage.getItem(saveKey)); } catch {}
            const localDone = local && local.done ? Object.keys(local.done).length : 0;
            cloudDone = cloud && cloud.done ? Object.keys(cloud.done).length : 0;

            // Vždy sluč teacherUnlocked z cloudu i lokálu — unlock nesmí být nikdy ztracen
            mergedTU = [...new Set([
              ...(Array.isArray(cloud && cloud.teacherUnlocked) ? cloud.teacherUnlocked : []),
              ...(Array.isArray(local && local.teacherUnlocked) ? local.teacherUnlocked : [])
            ])];

            if (cloud && cloudDone >= localDone) {
              // cloud je stejně pokročilý nebo lepší → přepiš lokál
              if (mergedTU.length) cloud.teacherUnlocked = mergedTU;
              localStorage.setItem(saveKey, JSON.stringify(cloud));
              chosen = cloud;
              if (typeof onLoaded === 'function') onLoaded(cloud);
            } else if (local && localDone > 0) {
              // lokál je pokročilejší (a patří tomuto účtu — cizí zahodilo prevezmiZarizeni) → do cloudu
              if (mergedTU.length) local.teacherUnlocked = mergedTU;
              localStorage.setItem(saveKey, JSON.stringify(local));
              chosen = local;
            }
          } finally { synchronizuje[saveKey] = false; }

          const introVisible = (()=>{ const s=document.getElementById('s-intro'); return s&&s.classList.contains('active'); })();
          // Ve hrách je stav `let S` — na window není, proto přímo (dřív `window.S` → sem se nedošlo nikdy)
          const vPameti = (!introVisible && typeof S !== 'undefined' && S && typeof S === 'object') ? S : null;
          if (chosen === cloud && cloud) {
            // Co hra uložila během rozhodování, je starý stav — do cloudu nesmí.
            delete pushCeka[saveKey];
            // Žák klikl „Pokračovat“ dřív, než dorazil cloud: hra jede se starým stavem v paměti
            // a první uložení by cloud přepsalo („zůstává na začátku“). Načíst cloud i do hry.
            if (vPameti && (Object.keys(vPameti.done || {}).length !== cloudDone ||
                (vPameti.xp | 0) !== (cloud.xp | 0) || vPameti.name !== cloud.name)) nactiDoHry();
            else if (vPameti && mergedTU.length) vPameti.teacherUnlocked = mergedTU.slice();
          } else if (chosen === local && local) {
            if (vPameti && mergedTU.length) vPameti.teacherUnlocked = mergedTU.slice();
            push(saveKey, vPameti && (saveKey in pushCeka) ? pushCeka[saveKey] : local);
          } else if (saveKey in pushCeka) {
            push(saveKey, pushCeka[saveKey]);   // nová postava založená během rozhodování
          }

          // Předvyplnit #ni jménem z libovolného existujícího save (cross-game)
          const ni = document.getElementById('ni');
          if (ni && !ni.value) {
            const existingName = chosen && chosen.name ? chosen.name
              : ['RPG_MAT_6','RPG_MAT_7','RPG_MAT_8','RPG_MAT_9']
                  .map(k=>{ try{ const s=JSON.parse(localStorage.getItem(k)); return s&&s.name?s.name:null; }catch{return null;} })
                  .find(n=>n && n!=='HRDINA');
            if (existingName) ni.value = existingName;
          }

          // Doménový žák (@husovaliberec.cz): přeskočit intro obrazovku → rovnou do hry
          const isDomain = (u.email || '').toLowerCase().endsWith('@husovaliberec.cz');
          if (isDomain) {
            // Předvyplnit z Google jména, pokud ještě nic není
            if (ni && !ni.value) {
              const gFirst = ((u.user_metadata && u.user_metadata.full_name) || '').split(' ')[0];
              if (gFirst) ni.value = gFirst.toUpperCase().slice(0, 14);
            }
            if (!introVisible) {
              // Hráč je ve hře — stav v paměti srovnalo rozhodování výše; jen překreslit mapu
              if (typeof window.renderMap === 'function') { try { window.renderMap(); } catch (e) {} }
            } else if (chosen && typeof window.continueGame === 'function') {
              window.continueGame();
            } else if (!chosen && typeof window.startGame === 'function') {
              // První přihlášení bez jakéhokoliv save — automaticky spustit
              window.startGame();
            }
          } else {
            // Nespravovaný účet: ukázat tlačítko Pokračovat
            if (chosen) {
              const cp = document.getElementById('continue-panel');
              if (cp) {
                cp.style.display = 'block';
                // Přihlášení přes Google = save v cloudu → nelze začít znovu bez ztráty dat
                const rb = document.getElementById('go-fresh-btn');
                if (rb) rb.style.display = 'none';
              }
            }
          }
        }
      });
      hraKlic = saveKey;
      polohaStrazce();
      setInterval(() => { tep(saveKey); }, 120000);
      init().then(paint);
    });
  }

  /* napojení pro hub: lišta + stažení všech postav a překreslení */
  function attachHub(games, rerender, mountSel) {
    onDomReady(() => {
      const host = (mountSel && document.querySelector(mountSel)) || document.body;
      const after = document.getElementById('cloud-mount');
      const bar = makeBar('max-width:100%');
      if (after) after.appendChild(bar); else host.insertBefore(bar, host.firstChild);
      onChange(async (u) => {
        paint();
        if (u) {
          // Najednou, ne po jedné (7 her za sebou na pomalé školní síti trvalo desítky sekund)
          const clouds = await Promise.all(games.map(g => pull(g)));
          games.forEach((g, i) => { if (clouds[i]) localStorage.setItem(g, JSON.stringify(clouds[i])); });
          if (typeof rerender === 'function') rerender();
        }
      });
      init().then(paint);
    });
  }

  // ── Fáze 15 — audit log akcí učitelů/superadminů ──
  // logAction: zapíše akci (server hlídá actor=auth.uid() a staff roli).
  // Graceful: bez clienta/staff/RPC tiše nic — logování nikdy neshodí akci.
  async function logAction(action, opts) {
    if (!client || !isStaff()) return;
    opts = opts || {};
    try {
      await client.rpc('log_action', {
        p_action: String(action || '?'),
        p_target: opts.target || null,
        p_target_email: opts.targetEmail || null,
        p_game: opts.game || null,
        p_detail: opts.detail || {}
      });
    } catch (e) { console.warn('[RPGCloud] logAction selhal:', e); /* logování nesmí shodit akci */ }
  }
  // listAuditLog: čte jen superadmin (server i klient hlídají).
  async function listAuditLog(opts) {
    if (!client || !isAdmin()) return [];
    opts = opts || {};
    try {
      const { data, error } = await client.rpc('audit_log_list', {
        p_limit: opts.limit || 200,
        p_before: opts.before || null,
        p_actor: opts.actor || null,
        p_target: opts.target || null
      });
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] listAuditLog selhal:', e); return []; }
  }

  // ── Fáze 20 — úkoly s termínem (učitel zadá třídě misi do termínu) ──
  async function listAssignments() {
    if (!client || !isStaff()) return [];
    try {
      const { data, error } = await client.rpc('list_assignments');
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] listAssignments selhal:', e); return []; }
  }
  async function createAssignment(classId, game, missionId, dueDate) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    if (!classId || !game || !missionId) return { ok: false, error: 'Vyber třídu, hru i misi.' };
    try {
      const { data, error } = await client.rpc('create_assignment', {
        p_class_id: classId, p_game: game, p_mission_id: missionId, p_due_date: dueDate || null });
      if (error) throw error;
      logAction('assignment_create', { game, detail: { class_id: classId, mission_id: missionId, due_date: dueDate || null } });
      return { ok: true, id: data };
    } catch (e) { return { ok: false, error: e.message }; }
  }
  async function deleteAssignment(id) {
    if (!client || !isStaff()) return { ok: false, error: 'Nemáš oprávnění.' };
    try {
      const { error } = await client.rpc('delete_assignment', { p_id: id });
      if (error) throw error;
      logAction('assignment_delete', { target: id });
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  }
  async function assignmentProgress(id) {
    if (!client || !isStaff()) return [];
    try {
      const { data, error } = await client.rpc('assignment_progress', { p_id: id });
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] assignmentProgress selhal:', e); return []; }
  }
  async function pullMyAssignments() {
    if (!client || !user) return [];
    try {
      const { data, error } = await client.rpc('my_assignments');
      if (error) throw error;
      return data || [];
    } catch (e) { console.warn('[RPGCloud] pullMyAssignments selhal:', e); return []; }
  }

  return { CONFIG, configured, hasKeys, libLoaded, init, login, logout, currentUser, getError,
           pull, push, syncWallet, onChange, attachGame, attachHub,
           // sdílené zařízení: dopsání před odhlášením (přijímačky); _tep = jeden tep hry (testy)
           priOdhlaseni, polohaZmena, _poloha: poloha, _tep: () => (hraKlic ? tep(hraKlic) : Promise.resolve()),
           // Fáze 2 — role a učitelská konzole
           getRole, isStaff, isAdmin, fetchRole, requireStaff,
           listAllSaves, listSavesLite, pullSaveFor, updateSaveFor, deleteSaveFor,
           listRoles, staffEmails, upsertRole, deleteRole,
           // Fáze 3 — třídy a poznámky
           listClasses, createClass, renameClass, deleteClass, updateClassMeta,
           listMemberships, addToClass, removeFromClass,
           listNotesFor, addNote, deleteNote, deleteBroadcast, pullMyNotes,
           listMyBroadcasts, markMyNotesRead, deleteMyNote,
           // Fáze 4 — žebříček třídy
           leaderboard, renderLeaderboardInto, lookOf, lookDekoruj, lookRadky,
           // Fáze 6 — vysvětlení postupu
           saveExplanation, listExplanations, deleteExplanation,
           // Fáze 6b — snímky chybovosti
           pushErrsSnap, getErrsSnaps,
           // Fáze 10 — zpětná vazba
           saveFeedback, listFeedback, deleteFeedback,
           // Fáze 7 — živý souboj
           createBattle, joinBattle, battleState, submitBattleAnswer,
           advanceBattle, setBattleStatus, listActiveBattles,
           inviteBattleEmail, myBattleInvites, pollBattle,
           // Fáze 14 — týmový režim + odveta
           rematchBattle,
           // Fáze 32 — výměna týmů v čekárně
           battleSwapRequest, battleSwapAccept,
           // Fáze 13 — trvalá historie soubojů
           recordBattleResult, battleStatsAll, battleStatsMe,
           // Fáze 30 — odměny za živý souboj počítá server
           claimBattleRewards, battleProfile,
           // Fáze 11 — věž legend
           towerEligible, towerSubmit, towerBoard, towerHall, towerCloseSeason,
           // Fáze 12 — věž legend: nástroje pro učitele
           towerBoardAdmin, towerDeleteRun,
           // Fáze 15 — audit log
           logAction, listAuditLog,
           // Fáze 20 — úkoly s termínem
           listAssignments, createAssignment, deleteAssignment, assignmentProgress, pullMyAssignments,
           // Fáze 21 — přijímačky: cloud sync pokroku
           pzGetStats, pzSaveStats, pzClassReadiness, pzAllReadiness, pzClassTopics, pzEvent };
})();
