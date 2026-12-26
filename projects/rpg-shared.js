/* ══════════════════════════════════════════════════════════════════
   RPG Matematika — SDÍLENÉ FUNKCE (jediný zdroj pravdy pro všechny 4 hry)

   Sem patří funkce, které byly dřív zkopírované v rpg-mat-6/7/8/9.html
   a hrozil jejich drift (oprava v jedné hře, zapomenutá ve třech).
   Načítá se na konci <body> — všechna volání jsou event-driven (boj,
   trénink), takže v době volání už funkce existují.
   ══════════════════════════════════════════════════════════════════ */

/* Kontrola odpovědi žáka proti správnému výsledku.
   Normalizace: bez diakritiky/mezer, "," → ".", Unicode minus (−)
   i en-dash (–) → "-". Zlomky "a/b" se vyhodnotí číselně.
   Tolerance 0.016 ≈ 1/60: pokryje zaokrouhlení na 2 desetinná místa
   i periodické zlomky (1/3, 1/6…). */
function checkAns(raw, correct){
 const norm = s => String(s).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,'').replace(/,/g,'.').replace(/[−–]/g,'-');
 const u = norm(raw), c = norm(correct);
 /* Smíšené číslo „1 4/5" (celá část, mezera, zlomek). `norm` výše z něj odstraněním mezer udělá „14/5", tedy 2,8: dítě, které
    na „1 + 4/5" správně napíše „1 4/5", dostalo „špatně" (a naopak „1 2/3" prošlo za správné „12/3"). Čte se ze SUROVÉHO vstupu.
    Tisícová mezera „12 000" lomítko nemá, takže se jí nedotkne. */
 const smis = s => { const m = /^(-?)\s*(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(String(s).trim().replace(/[−–]/g,'-')); return m && +m[4] ? (m[1]?-1:1)*(+m[2]+(+m[3])/(+m[4])) : NaN; };
 if(u===c && isNaN(smis(raw))) return true;   // u smíšeného čísla se řetězce po odstranění mezer neporovnávají („1 2/3" by bylo „12/3")
 const evalS = s => {
 if(/^-?\d+\/-?\d+$/.test(s)){const[a,b]=s.split('/');return parseFloat(a)/parseFloat(b);}
 /* parseFloat bere i to, co číslem není celé: z „1.2.3" udělá 1.2 a z „12kg" 12.
    Ta druhá tolerance je ZÁMĚR — dítě, které napíše „12 kg" nebo „12 jablek",
    výsledek zná a trestat ho za jednotku by bylo pedagogicky špatně (viz CLAUDE.md,
    přísná záloha by z pěti reálných dětských zápisů neuznala ani jeden).
    Ta první je ale vada: „1.2.3" je NEJEDNOZNAČNÝ zápis a tiše se z něj vezme
    jen předpona, takže žák dostane bod za odpověď, kterou nedal. Proto se druhá
    desetinná tečka odmítá. */
 const m = /^-?\d+(?:\.\d+)?/.exec(s);
 if(!m) return NaN;
 if(/^\.\d/.test(s.slice(m[0].length))) return NaN;   // druhá desetinná tečka
 return parseFloat(m[0]);
 };
 const su=smis(raw), sc=smis(correct);
 const un=isNaN(su)?evalS(u):su, cn=isNaN(sc)?evalS(c):sc;
 if(!isNaN(un)&&!isNaN(cn)) return Math.abs(un-cn)<0.016;
 return false;
}

/* ANO/NE úlohy: místo psaní rovnou dvě tlačítka (boj i trénink).
   submitAnswer/trSubmit jsou definované ve hře — volají se až po kliku. */
function isYN(t){return !!t&&/^(ano|ne)$/i.test(String(t.ans||'').trim());}
function answerYN(v){const i=document.getElementById('bt-ans');if(i.disabled)return;i.value=v;submitAnswer();}
function trAnswerYN(v){const i=document.getElementById('tr-ans');if(i.disabled)return;i.value=v;trSubmit();}

/* ══════════════════════════════════════════════════════════════════
   RPGSound — syntetizované zvuky (WebAudio, žádné soubory).
   • Default VYPNUTO (stav v RPGWallet.settings.soundOn — globální napříč
     hrami, jako reducedMotion). Bez walletu = ticho (graceful).
   • AudioContext se vytvoří AŽ při prvním play() — respektuje autoplay
     policy (kontext smí vzniknout jen po gestu uživatele; play() se volá
     z kliků/odpovědí, takže gesto vždy proběhlo). Na load nic nevzniká.
   • Nezávislé na reduced-motion (zvuk ≠ pohyb).
   ══════════════════════════════════════════════════════════════════ */
const RPGSound = (function () {
  let ctx = null, master = null;
  function enabled() {
    try { return typeof RPGWallet !== 'undefined' && RPGWallet.getSoundOn(); }
    catch (e) { return false; }
  }
  function ac() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.25;              // decentní hlasitost (třída)
    master.connect(ctx.destination);
    return ctx;
  }
  /* Jeden tón: typ, frekvence (Hz nebo [od,do] sweep), délka (s),
     posun začátku (s), špičková hlasitost. Lineární AD envelope. */
  function tone(type, freq, dur, at, vol) {
    const c = ac(); if (!c) return;
    const t0 = c.currentTime + (at || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    if (Array.isArray(freq)) {
      o.frequency.setValueAtTime(freq[0], t0);
      o.frequency.exponentialRampToValueAtTime(Math.max(1, freq[1]), t0 + dur);
    } else o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol == null ? 0.6 : vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  const RECIPES = {
    ok:    () => { tone('sine', 660, 0.12, 0, 0.5); tone('sine', 880, 0.10, 0.06, 0.35); },
    bad:   () => { tone('sawtooth', 150, 0.20, 0, 0.4); tone('sawtooth', 110, 0.22, 0.02, 0.4); },
    crit:  () => { tone('square', 700, 0.09, 0, 0.4); tone('square', 1046, 0.12, 0.07, 0.45); tone('square', 1568, 0.12, 0.15, 0.4); },
    coin:  () => { tone('square', 1318, 0.06, 0, 0.35); tone('square', 1760, 0.10, 0.05, 0.4); },
    level: () => { [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, 0.16, i * 0.11, 0.5)); },
    click: () => { tone('square', 420, 0.03, 0, 0.25); },
    boss:  () => { tone('sawtooth', [660, 70], 0.7, 0, 0.5); tone('square', [440, 55], 0.7, 0.05, 0.3); }
  };
  function play(name) {
    if (!enabled()) return;
    const r = RECIPES[name]; if (!r) return;
    try { const c = ac(); if (c && c.state === 'suspended') c.resume(); r(); } catch (e) {}
  }
  return { play, _enabled: enabled };
})();

/* Screen-shake bojové obrazovky (juice). DOM-only — CSS třídu `.shaking`
   univerzálně vypíná `.reduced-motion *{animation:none}` v každé hře, takže
   se o reduced-motion nemusíme starat tady. */
function shakeBattle() {
  const el = document.getElementById('s-battle');
  if (!el) return;
  el.classList.remove('shaking'); void el.offsetWidth; el.classList.add('shaking');
  setTimeout(() => el.classList.remove('shaking'), 200);
}

/* ══════════════════════════════════════════════════════════════════
   RPGFindError — „Najdi chybu" (erroneous examples).
   Výzkumně silný efekt: žák POROVNÁ správný a chybný postup a určí, který
   je správně, pak si přečte PROČ je ten druhý špatně. Data bereme z už
   načtené teorie (RPG_LEARN_X[mid].mistakes = [{wrong,right,why}]) — nic
   se nevymýšlí, žádná změna save formátu. Centrálně pro všech 7 her; hry
   volají jen RPGFindError.open(window.RPG_LEARN_X) z tlačítka na mapě.
   Overlay používá existující .btn třídy a CSS proměnné každé hry.
   ══════════════════════════════════════════════════════════════════ */
const RPGFindError = (function () {
  let pool = [], idx = 0, okCnt = 0, total = 0, earned = 0, root = null, answered = false, curCorrect = 'a';
  const EARN_CAP = 10;                       // strop kreditů za sezení (anti-farming)
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function build(L) {
    const p = [];
    if (L && typeof L === 'object') for (const mid in L) {
      const ms = L[mid] && L[mid].mistakes;
      if (Array.isArray(ms)) ms.forEach(m => { if (m && m.wrong && m.right) p.push({ wrong: String(m.wrong), right: String(m.right), why: String(m.why || '') }); });
    }
    return shuffle(p);
  }
  function ensureRoot() {
    if (root) return;
    root = document.createElement('div');
    root.id = 'find-error-overlay';
    root.style.cssText = 'position:fixed;inset:0;z-index:9000;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.82);padding:16px;overflow-auto';
    root.innerHTML =
      '<div style="max-width:560px;width:100%;background:var(--panel,#0f1626);border:2px solid var(--muted,#5d6e94);border-radius:10px;padding:20px 18px;box-shadow:0 10px 40px #000a">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
      '<span style="font-family:var(--px);font-weight:700;font-size:15px;color:var(--gold,#ffcc55)">🔍 NAJDI CHYBU</span>' +
      '<span id="fe-score" style="font-family:var(--px);font-weight:700;font-size:12px;color:var(--muted,#889)"></span></div>' +
      '<div style="font-family:var(--read),sans-serif;font-size:13px;color:var(--muted,#889);margin-bottom:14px">V jednom zápisu je chyba. Klepni na ten, který je <b>správně</b>.</div>' +
      '<div id="fe-opts" style="display:flex;flex-direction:column;gap:10px"></div>' +
      '<div id="fe-reveal" style="display:none;margin-top:14px"></div>' +
      '<div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">' +
      '<button class="btn b" id="fe-next" style="flex:1;display:none">DALŠÍ →</button>' +
      '<button class="btn sm" id="fe-close">KONEC</button></div></div>';
    document.body.appendChild(root);
    root.addEventListener('click', e => { if (e.target === root) close(); });
    root.querySelector('#fe-close').addEventListener('click', close);
    root.querySelector('#fe-next').addEventListener('click', next);
    document.addEventListener('keydown', onKey);
  }
  function onKey(e) {
    if (!root || root.style.display === 'none') return;
    if (e.key === 'Escape') { close(); return; }
    if (!answered && (e.key === '1' || e.key === '2')) { pick(e.key === '1' ? 'a' : 'b'); }
    else if (answered && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); }
  }
  function card() {
    answered = false;
    const it = pool[idx % pool.length];
    // náhodně přiřaď správný/chybný zápis do A/B (bez formátového tellu)
    const rightIsA = Math.random() < 0.5;
    curCorrect = rightIsA ? 'a' : 'b';
    const a = rightIsA ? it.right : it.wrong, b = rightIsA ? it.wrong : it.right;
    const opts = root.querySelector('#fe-opts');
    opts.innerHTML =
      btn('a', '1', a) + btn('b', '2', b);
    opts.querySelectorAll('button').forEach(x => x.addEventListener('click', () => pick(x.dataset.k)));
    root.querySelector('#fe-reveal').style.display = 'none';
    root.querySelector('#fe-next').style.display = 'none';
    root.querySelector('#fe-score').textContent = 'Správně ' + okCnt + ' / ' + total;
    root._cur = it;
  }
  function btn(k, n, txt) {
    /* Zápis se čte jako matematika: žádný převod na velká písmena (.btn v 6.–9. ročníku
       z „a² + 2ab“ dělal „A² + 2AB“ a z „15 cm“ „15 CM“) a po odpovědi se nesmí zešeřit,
       protože se v něm má dítě podívat, čím se obě varianty liší. */
    return '<button class="btn" data-k="' + k + '" style="text-align:left;justify-content:flex-start;white-space:normal;line-height:1.4;padding:12px 14px;text-transform:none;letter-spacing:0;font-family:var(--read),sans-serif;font-size:15px">' +
      '<span style="opacity:.6;font-family:var(--px);margin-right:8px">' + n + '</span>' + esc(txt) + '</button>';
  }
  function pick(k) {
    if (answered) return;
    answered = true; total++;
    const it = root._cur, good = k === curCorrect;
    const opts = root.querySelectorAll('#fe-opts button');
    opts.forEach(x => {
      x.disabled = true;
      x.style.opacity = 1;
      if (x.dataset.k === curCorrect) x.style.cssText += ';border-color:var(--green,#39ff9e)!important;color:var(--green,#39ff9e)!important';
      else if (x.dataset.k === k) x.style.cssText += ';border-color:var(--red,#ff3d7f)!important;color:var(--red,#ff3d7f)!important';
    });
    if (good) {
      okCnt++;
      if (typeof RPGSound !== 'undefined') RPGSound.play('ok');
      if (earned < EARN_CAP && typeof RPGWallet !== 'undefined') { RPGWallet.earn(1); earned++; }
    } else if (typeof RPGSound !== 'undefined') RPGSound.play('bad');
    const rev = root.querySelector('#fe-reveal');
    rev.innerHTML =
      '<div class="feedback ' + (good ? 'ok' : 'err') + '" style="margin-bottom:10px">' + (good ? '✓ Správně!' : '✗ Chyba — správně je zvýrazněný zápis.') + '</div>' +
      '<div style="font-family:var(--read),sans-serif;font-size:13.5px;line-height:1.5;color:var(--text,#dde);background:var(--bg,#0b0f18);border:1px solid var(--muted,#5d6e94);border-radius:8px;padding:12px 14px">' +
      '<div style="color:var(--red,#ff3d7f)">❌ ' + esc(it.wrong) + '</div>' +
      '<div style="color:var(--green,#39ff9e);margin:4px 0">✅ ' + esc(it.right) + '</div>' +
      (it.why ? '<div style="color:var(--muted,#889);margin-top:8px">💡 ' + esc(it.why) + '</div>' : '') + '</div>';
    rev.style.display = 'block';
    root.querySelector('#fe-score').textContent = 'Správně ' + okCnt + ' / ' + total;
    root.querySelector('#fe-next').style.display = 'inline-block';
  }
  function next() { idx++; card(); }
  function close() {
    if (root) root.style.display = 'none';
    if (typeof window.renderMap === 'function') { try { window.renderMap(); } catch (e) {} }
  }
  function open(L) {
    pool = build(L);
    if (!pool.length) return;
    idx = 0; okCnt = 0; total = 0;   // POZOR: `earned` se NEresetuje — strop platí
    // per načtení stránky, jinak by šel obejít zavřením+znovuotevřením (anti-farming)
    ensureRoot();
    root.style.display = 'flex';
    card();
  }
  return { open, _build: build };
})();

/* ══════════════════════════════════════════════════════════════════
   RPGKeys — ovládání klávesnicí pro výběrové úlohy (centrálně, 0 per-game).
   • MC: klávesy 1–4 nebo A–D vyberou volbu (popisky A–D už jsou vidět).
   • ANO/NE: A/Y = ANO, N = NE (i 1/2).
   Bezpečné: když je fokus v <input>/<textarea> (žák píše číselnou odpověď),
   handler nic nedělá — psaní číslic zůstává psaním. Reaguje jen na VIDITELNOU
   mc-mřížku / ANO-NE řádek v AKTIVNÍ obrazovce (boj/trénink/věž mají stejné
   id konvence). Enter (odeslat/další) řeší dál per-game handler.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  function firstVisible(list) { for (const el of list) if (el && el.offsetParent !== null) return el; return null; }
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return;
    const active = document.querySelector('.screen.active');
    if (!active) return;
    const k = e.key, lk = k.toLowerCase();
    // ── výběr z možností (MC) ──
    const grid = firstVisible(active.querySelectorAll('.mc-grid'));
    if (grid) {
      const btns = [...grid.querySelectorAll('.mc-btn')].filter(b => !b.disabled);
      let i = -1;
      if (/^[1-4]$/.test(k)) i = (+k) - 1;
      else if (/^[a-d]$/.test(lk)) i = 'abcd'.indexOf(lk);
      if (i >= 0 && i < btns.length) { e.preventDefault(); btns[i].click(); return; }
    }
    // ── ANO / NE ──
    const yn = firstVisible(active.querySelectorAll('[id$="yn-row"]'));
    if (yn) {
      const btns = [...yn.querySelectorAll('button')].filter(b => !b.disabled);
      let i = -1;
      if (lk === 'a' || lk === 'y' || k === '1') i = 0;       // ANO = první
      else if (lk === 'n' || k === '2') i = 1;                // NE = druhé
      if (i >= 0 && i < btns.length) { e.preventDefault(); btns[i].click(); return; }
    }
  });
})();

/* ══════════════════════════════════════════════════════════════════
   RPGTutorial — jednorázový mini-tutoriál při PRVNÍM boji (onboarding).
   Centrálně; hra volá RPGTutorial.maybe(S, saveFn, pauseFn, resumeFn) na
   konci launchBattle. Zobrazí se jen novému žákovi (žádný splněný úkol) a
   jen jednou (S.tutorialDone). Vysvětlí ❤️ životy / časomíru+nápovědu /
   combo-crit / kredity. Přeskočitelný, ovládá se i klávesnicí.
   ══════════════════════════════════════════════════════════════════ */
const RPGTutorial = (function () {
  /* Děti hrají na tabletu, proto je první dotyk a klávesnice až po něm. Kritický zásah je TŘETÍ správná
     odpověď po sobě (ne až ta další); v 6.–9. ročníku dává dvojnásobek XP a ruší ho nápověda, ve 3.–5. dává
     jen víc kreditů — hlídá rpg-tutorial. */
  const PRVNI = typeof SAVE_KEY !== 'undefined' && /_[345]$/.test(SAVE_KEY);
  const STEPS = [
    { ic: '❤️', t: 'Tvoje životy', b: 'Tohle jsou tvoje životy. Za špatnou odpověď o jeden přijdeš — když dojdou, mise se prostě zopakuje. Žádný stres.' },
    { ic: '✏️', t: 'Jak odpovídat', b: 'Spočítej, napiš výsledek a klepni na ÚTOK. U výběru klepni na správnou možnost, u otázek na ANO nebo NE. Máš klávesnici? Enter odešle výsledek a klávesy 1 až 4 vyberou možnost.' },
    { ic: '⏱️', t: 'Časomíra a nápověda', b: 'Nahoře běží čas. Nespěchej zbytečně — v klidu spočítej. Když si nevíš rady, klepni na 💡 NÁPOVĚDA.' },
    { ic: '🔥', t: 'Kritický zásah', b: 'Třetí správná odpověď po sobě je KRITICKÝ ZÁSAH a každá další taky, dokud neuděláš chybu. ' +
      (PRVNI ? 'Dostaneš za něj víc kreditů!' : 'Zvládneš-li úlohu bez nápovědy, máš za něj dvojnásobek XP!') },
    { ic: '🛍️', t: 'Kredity a obchod', b: 'Za správné odpovědi sbíráš kredity. V obchodě si za ně koupíš vychytávky a vzhledy postavy. Hodně štěstí!' }
  ];
  let root = null, idx = 0, done = null;
  function ensure() {
    if (root) return;
    root = document.createElement('div');
    root.id = 'tutorial-overlay';
    root.style.cssText = 'position:fixed;inset:0;z-index:9500;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);padding:16px';
    root.innerHTML =
      '<div style="max-width:440px;width:100%;background:var(--panel,#0f1626);border:2px solid var(--gold,#ffcc55);border-radius:12px;padding:22px 20px;box-shadow:0 12px 48px #000b;text-align:center">' +
      '<div id="tut-ic" style="font-size:44px;line-height:1;margin-bottom:10px"></div>' +
      '<div id="tut-t" style="font-family:var(--px);font-weight:700;font-size:16px;color:var(--gold,#ffcc55);margin-bottom:10px"></div>' +
      '<div id="tut-b" style="font-family:var(--read),sans-serif;font-size:14.5px;line-height:1.55;color:var(--text,#dde);margin-bottom:8px"></div>' +
      '<div id="tut-dots" style="margin:12px 0;letter-spacing:4px;color:var(--muted,#889)"></div>' +
      '<div style="display:flex;gap:10px;justify-content:center">' +
      '<button class="btn sm" id="tut-skip">Přeskočit</button>' +
      '<button class="btn b" id="tut-next" style="flex:1">DÁL →</button></div></div>';
    document.body.appendChild(root);
    root.querySelector('#tut-skip').addEventListener('click', finish);
    root.querySelector('#tut-next').addEventListener('click', next);
    document.addEventListener('keydown', onKey);
  }
  function onKey(e) {
    if (!root || root.style.display === 'none') return;
    if (e.key === 'Escape') { e.preventDefault(); finish(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); }
  }
  function draw() {
    const s = STEPS[idx];
    root.querySelector('#tut-ic').textContent = s.ic;
    root.querySelector('#tut-t').textContent = s.t;
    root.querySelector('#tut-b').textContent = s.b;
    root.querySelector('#tut-dots').textContent = STEPS.map((_, i) => i === idx ? '●' : '○').join(' ');
    root.querySelector('#tut-next').textContent = idx === STEPS.length - 1 ? 'ZAČÍT! ⚔️' : 'DÁL →';
  }
  function next() { if (idx < STEPS.length - 1) { idx++; draw(); } else finish(); }
  function finish() {
    if (root) root.style.display = 'none';
    const cb = done; done = null;
    if (typeof cb === 'function') cb();
  }
  function show(onDone) { ensure(); idx = 0; done = onDone; root.style.display = 'flex'; draw(); }
  function maybe(S, saveFn, pauseFn, resumeFn) {
    if (!S || S.tutorialDone) return;
    // veterán (už má splněný nějaký úkol) → tutoriál nezobrazovat, jen označit
    if (S.done && Object.keys(S.done).length > 0) { S.tutorialDone = true; if (typeof saveFn === 'function') saveFn(); return; }
    if (typeof pauseFn === 'function') pauseFn();
    show(function () { S.tutorialDone = true; if (typeof saveFn === 'function') saveFn(); if (typeof resumeFn === 'function') resumeFn(); });
  }
  return { maybe, show, _steps: STEPS };
})();

/* Dotykové cíle ≥44 px (WCAG) pro bojové ovládání — jen na dotykových
   zařízeních (pointer:coarse), takže desktop layout zůstává beze změny.
   Injektováno centrálně, žádné per-game CSS edity. */
(function () {
  const st = document.createElement('style');
  st.textContent = '@media(pointer:coarse){.mc-btn,.bt-row .btn,.bt-row .bt-input,[id$="yn-row"] .btn,[id$="yn-row"] button{min-height:44px}}' +
    // Pole pro odpověď je flex:1 a bez min-width:0 si drží vnitřní šířku (~270 px), takže se řádek
    // na telefonu nesmrští a tlačítko vedle něj (OVĚŘIT / DALŠÍ ÚKOL) vyjede z obrazovky.
    '.bt-row .bt-input{min-width:0}' +
    // Toasty (odznak, nabídka věže) jezdí SHORA. Dole leží ovládání: po splnění mise nabídka věže (6,5 s, s tlačítkem)
    // přistála přesně na DÁLE (naměřeno náhodným průchodem 8. 10. 2026 i na telefonu 360×740) a toast odznaku
    // ho vizuálně zakrýval, i když dotyk propouštěl. Nahoře je jen aréna.
    // `left:50%` bez šířky pustí hlášku jen na polovinu okna, takže se na telefonu „ODZNAK ODEMČEN“ lámal; max-width 90vw mají hry.
    '.ach-toast{top:calc(env(safe-area-inset-top,0px) + 10px);bottom:auto;transform:translate(-50%,-170%);width:max-content}' +
    '.ach-toast.show{transform:translate(-50%,0)}' +
    // Obrazovka PORAŽEN po druhé prohře nese víc tlačítek (Procvičit, Teorie, Znovu, Mapa): na nízké obrazovce na šířku
    // by se vycentrovaný sloupec uřízl nahoře i dole, proto roluje a svisle se centruje jen, když je místo (auto okraje).
    // Překryv má přes CELÉ okno (v 6.–9. ročníku byl `absolute` ve sloupci hry: rudá záře končila svislou hranou a kolem
    // vykukovaly rámečky boje) a pozadí skoro neprůhledné, jinak přes „Zkus to znovu“ prosvítá zadání.
    '.fail-overlay{overflow-y:auto;justify-content:flex-start;position:fixed;background:radial-gradient(ellipse at center,#2c0707f7 0%,#080203f0 80%)}' +
    '.fail-overlay>:first-child{margin-top:auto}.fail-overlay>:last-child{margin-bottom:auto}';
  (document.head || document.documentElement).appendChild(st);
})();


/* ══════════════════════════════════════════════════════════════════
   ODZNAKY, SÉRIE A HVĚZDNÉ OPAKOVÁNÍ — sdíleno všemi ročníky 3.–9.

   Tyhle funkce byly ve všech SEDMI hrách byte po bytu totožné, takže
   každá oprava znamenala sedm úprav — a přesně tak vznikají vady, kdy
   se dvě kopie téhož rozejdou a nikde to nespadne.

   Sahají výhradně na globály, které si drží každá hra sama (`S`, `AREAS`,
   `unlockAch`, `saveS`, `earnCredits`, `REVIVE_GAPS` …). Ty se řeší až
   při VOLÁNÍ, takže na pořadí načtení nezáleží — stejně to má dávno
   `answerYN`, která volá per-game `submitAnswer`.
   ══════════════════════════════════════════════════════════════════ */
function evalAch(ev){
 ev=ev||{};
 const doneAreas=AREAS.filter(isAreaDone).length;
 const masteredCount=Object.values(S.mastery||{}).filter(m=>m&&m.mastered).length;
 const st=S.stats||{};
 if(Object.keys(S.done||{}).length>=1)unlockAch('boot');
 if((st.crits||0)>=10)unlockAch('crit');
 if(ev.combo>=5)unlockAch('combo5');
 if(ev.flawlessMission)unlockAch('flawless');
 /* Rychlost = kolik času UPLYNULO. Dřív „zbývá aspoň 30 s“: při 40 s na úlohu (6.–9.) to bylo do 10 s,
    ale ve 3.–5. ročníku (70–90 s) stačila odpověď za minutu. */
 if(ev.correct&&ev.timeLeft>0&&typeof BT!=='undefined'&&BT.timeMax-ev.timeLeft<=10)unlockAch('flash');
 if(ev.wonAtOneHp)unlockAch('survivor');
 if(doneAreas>=1)unlockAch('area1');
 if(doneAreas>=4)unlockAch('half');
 if(doneAreas>=7)unlockAch('root');
 if(S.level>=5)unlockAch('lv5');
 if(S.level>=10)unlockAch('lv10');
 if(masteredCount>=1)unlockAch('master1');
 if((st.trainCorrect||0)>=50)unlockAch('train50');
 if((S.streak&&S.streak.count||0)>=3)unlockAch('streak3');
 if((S.streak&&S.streak.count||0)>=7)unlockAch('streak7');
 if(Object.values(S.mastery||{}).some(m=>m&&(m.stars|0)>=1))unlockAch('star1');
 const br=ev.battleResult;
 if(br){unlockAch('battle1');if(br.rank===1)unlockAch('battlewin');if(br.correct>=br.q_count&&br.q_count>0)unlockAch('battleflawless');}
 const bs=ev.battleStats;   // souhrn ze serveru (fáze 30): počítají se jen souboje s víc hráči a aspoň polovinou odpovědí
 if(bs){
  if((bs.team_wins|0)>=1)unlockAch('battleteam');
  if((bs.streak|0)>=3)unlockAch('battlestreak3');
  if((bs.played|0)>=10)unlockAch('battle10');
 }
}
function touchStreak(){
 if(!S.streak)S.streak={count:0,last:''};
 const today=new Date().toISOString().slice(0,10);
 if(S.streak.last===today){evalAch({});return;}
 S.streak.count=_vynechanySkolniDen(S.streak.last,today)?1:(S.streak.count||0)+1;
 S.streak.last=today;saveS();evalAch({});
 wMax('streakMax',S.streak.count);
 const sc=S.streak.count;earnCredits(sc>=7?20:sc>=3?10:5);
}
function awardStar(mid){
 const m=S.mastery&&S.mastery[mid];if(!m||!m.mastered)return 0;
 const st=Math.max(0,Math.min(3,m.stars|0));if(st>=3)return 0;
 m.stars=st+1;m.lastOk=todayStr();
 if(!Array.isArray(m.starHist))m.starHist=[];
 m.starHist.push(m.lastOk);
 saveS();
 earnCredits(REVIVE_CREDITS[m.stars-1]);
 evalAch({});
 return m.stars;
}
function reviveState(mid){
 const m=S.mastery&&S.mastery[mid];
 if(!m||!m.mastered)return{stars:0,due:false,daysSince:0,nextGap:REVIVE_GAPS[0]};
 const st=Math.max(0,Math.min(3,m.stars|0));
 const ds=m.lastOk?daysSinceStr(m.lastOk):0;
 const gap=st<3?REVIVE_GAPS[st]:Infinity;
 return{stars:st,due:st<3&&ds>=gap,daysSince:ds,nextGap:gap};
}
function _vynechanySkolniDen(odISO,doISO){
 if(!odISO)return true;
 const d=new Date(odISO+'T12:00:00'), cil=new Date(doISO+'T12:00:00');
 if(!isFinite(d)||!isFinite(cil))return true;
 for(let i=0;i<400;i++){
  d.setDate(d.getDate()+1);
  if(d>=cil)return false;
  const w=d.getDay();
  if(w!==0&&w!==6)return true;
 }
 return true;
}

/* ══════════════════════════════════════════════════════════════════
   DOPORUČENÝ TRÉNINK, ADAPTIVNÍ VÝBĚR A SPOJOVAČKA — sdíleno 3.–9.

   Druhá dávka konsolidace: i tyhle byly ve všech sedmi hrách totožné.
   Sahají jen na per-game globály a DOM prvky (`BT`, `TR`, `S`, `#tr-mc`,
   `recommendedMission`, `adaptScore`, `trPool` …), které se řeší až při
   volání — hra si je drží sama, sdílený modul jen nese tělo funkce.
   ══════════════════════════════════════════════════════════════════ */
function renderRecommend(){
 const rp=document.getElementById('map-recommend');if(!rp)return;
 const rec=recommendedMission();
 if(!rec){rp.style.display='none';return;}
 rp.style.display='block';
 rp.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">'+
  '<div style="font-family:var(--px);font-size:13px;color:var(--text);line-height:1.45">'+
  '<span style="color:var(--gold);font-weight:700">📚 Doporučený trénink</span><br>'+
  '<span style="color:var(--muted)">Tohle ti zatím dělá potíže:</span> <b>'+rec.name+'</b></div>'+
  '<button class="btn b sm" style="flex:none" onclick="goPractice(\''+rec.mid+'\')"><span class="bic" data-ic="target"></span>Procvičit</button></div>';
}
function adaptPick(easier){
 if(!BT.pool||BT.pool.length<=BT.tasks.length+2)return null;
 const usedPending=new Set(BT.srcIdx.filter((_,i)=>!S.done[`${BT.mid}-${i}`]));
 const _aT=new Set(BT.tasks.map(t=>String(t&&t.text))),_aA=new Set(BT.tasks.map(t=>String(t&&t.ans)));
 const cand=BT.pool.map((_,i)=>i).filter(i=>!usedPending.has(i)&&!_aT.has(String(BT.pool[i]&&BT.pool[i].text))&&!_aA.has(String(BT.pool[i]&&BT.pool[i].ans)));
 if(!cand.length)return null;
 cand.sort((x,y)=>adaptScore(x)-adaptScore(y));
 const third=Math.max(1,Math.floor(cand.length/3));
 const seg=easier?cand.slice(0,third):cand.slice(-third);
 return seg[ri(0,seg.length-1)];
}
function trSpecialBegin(){
 TR.task={ans:'',skill:null,hints:[]};TR.curIdx=null;
 document.getElementById('tr-input-row').style.display='none';
 document.getElementById('tr-yn-row').style.display='none';
 document.getElementById('tr-mc').style.display='none';
 document.getElementById('tr-hint-btn').style.display='none';
 document.getElementById('tr-next-btn').style.display='none';
 const fb=document.getElementById('tr-fb');fb.className='feedback';fb.textContent='';
 const hb=document.getElementById('tr-hint-box');hb.textContent='';hb.classList.remove('show');
}
function trStartMatch(){
 if(!window.RPGTaskTypes||!TR.m)return;
 const pairs=RPGTaskTypes.pickPairs(trPool(),4);
 const fb=document.getElementById('tr-fb');
 if(!pairs){fb.className='feedback err';fb.textContent='Pro toto téma se spojovačka nedá sestavit.';return;}
 trSpecialBegin();
 RPGTaskTypes.renderMatch(document.getElementById('tr-prob'),pairs,trSpecialDone);
}

/* ══════════════════════════════════════════════════════════════════
   MASTERY, ODZNAKY, SNÍMKY CHYB, ADAPTIVNÍ OBTÍŽNOST — sdíleno 3.–9.

   Třetí dávka konsolidace. Opět funkce, které byly ve všech sedmi hrách
   byte po bytu totožné. `sanitizeMastery` je z nich nejcitlivější —
   čistí žákovský save, takže sedm kopií znamenalo sedm míst, kde se dá
   zapomenout na opravu.
   ══════════════════════════════════════════════════════════════════ */
function sanitizeMastery(){
 if(!S.mastery||typeof S.mastery!=='object'){S.mastery={};return;}
 for(const mid of Object.keys(S.mastery)){
  let m=S.mastery[mid];
  if(!m||typeof m!=='object'){m=S.mastery[mid]={score:0,mastered:false};}
  m.score=(typeof m.score==='number'&&isFinite(m.score)&&m.score>0)?Math.floor(m.score):0;
  m.mastered=!!m.mastered;
  m.stars=(typeof m.stars==='number'&&isFinite(m.stars))?Math.max(0,Math.min(3,Math.floor(m.stars))):0;
  if(!m.mastered){m.stars=0;m.lastOk='';m.starHist=[];continue;}
  if(typeof m.lastOk!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(m.lastOk)||!isFinite(Date.parse(m.lastOk)))m.lastOk=todayStr();
  if(m.lastOk>todayStr())m.lastOk=todayStr();
  m.starHist=Array.isArray(m.starHist)?m.starHist.filter(d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)).slice(0,3):[];
 }
}
function _achNext(){
 if(!_achQ.length){_achBusy=false;return;}
 _achBusy=true;const a=_achQ.shift();
 const t=document.createElement('div');t.className='ach-toast';
 t.innerHTML=`<div class="ach-toast-ic">${obrazOdznaku(a,true,48)}</div><div><div class="ach-toast-h">ODZNAK ODEMČEN</div><div class="ach-toast-n">${a.nm}</div></div>`;
 document.body.appendChild(t);void t.offsetWidth;t.classList.add('show');
 setTimeout(()=>{t.classList.remove('show');setTimeout(()=>{t.remove();_achNext();},360);},2200);
}
function snapErrs(){if(!Array.isArray(S.errsSnap))S.errsSnap=[];const t=new Date().toISOString().slice(0,10);const last=S.errsSnap[S.errsSnap.length-1];if(last&&(new Date(t)-new Date(last.t))/864e5<7)return;const c={};for(const k in(S.errs||{}))if(S.errs[k]>0)c[k]=S.errs[k];S.errsSnap.push({t,errs:c,xp:S.xp||0});if(S.errsSnap.length>12)S.errsSnap=S.errsSnap.slice(-12);saveS();if(typeof RPGCloud!=='undefined'&&RPGCloud.pushErrsSnap)RPGCloud.pushErrsSnap(SAVE_KEY,S.errsSnap);}
/* Poslední CHYBNÉ odpovědi po misích (14. 11. 2026). V `saves` byl jen POČET chyb, takže u žáků, kteří se v misi zasekli (v 6. ročníku
   1-2 a 2-3 spolu 240 chyb), nešlo zjistit, CO píšou — a další nápověda by byla odhad. Ukládá se zadání (≤ 70 znaků), správná odpověď
   a žákova odpověď (každá ≤ 14), nejvýš 3 poslední na misi a 8 misí; ⏱ = vypršel čas. Zdroj dat: měřeno 14. 11. 2026, 530 savů,
   průměr 1,2 kB, největší 8 kB — strop je tedy ~2,7 kB nejhůř. `mid` musí mít tvar „oblast-mise“ (klíč z objektu `S.wrong`). */
function zapisChybnou(mid,t,dano){
 try{
  if(typeof mid!=='string'||!/^\d+-\d+$/.test(mid)||!t||typeof S==='undefined'||!S||typeof S!=='object')return;
  const o=(x,n)=>String(x==null?'':x).replace(/[\u0000-\u001f\u007f]+/g,' ').trim().slice(0,n);
  const z=o(t.text,70);if(!z)return;
  if(!S.wrong||typeof S.wrong!=='object'||Array.isArray(S.wrong))S.wrong={};
  const pole=Array.isArray(S.wrong[mid])?S.wrong[mid]:[];
  delete S.wrong[mid];
  pole.push([z,o(t.ans,14),o(dano,14)]);
  S.wrong[mid]=pole.slice(-3);
  const kl=Object.keys(S.wrong);
  while(kl.length>8)delete S.wrong[kl.shift()];
 }catch(e){}
}
/* Doba hraní po misích (17. 11. 2026). V `saves` byl jen počet splněných úkolů a chyb, takže se nedalo poznat, jestli žák v misi skončil,
   protože skončila hodina, nebo protože se zasekl (u 9. ročníku mise 1-2 jen 13 z 32 hráčů po 1-1, a z dat nešlo říct proč).
   `S.cas[<oblast>-<mise>] = {s, n, o, d}`: s = součet dob odpovědí v sekundách (od zobrazení úlohy / předchozí odpovědi po odpověď nebo
   vypršení, jedna nejvýš 90 s kvůli odloženému tabletu), n = počet započítaných odpovědí, o = kolikrát se boj v misi spustil,
   d = poslední den hraní jako číslo RRMMDD. ŽÁDNÝ časovač: start nastaví `daleZpet` (volá ho každé zobrazení úlohy v boji i v tréninku),
   odpověď se zachytí v `adaptOnAnswer` (boj, všech 7 her) a `trCorrect`/`trWrong` (trénink), takže se to nemůže dostat do ovládání.
   Minihry a Věž se neměří. Velikost: ~38 B na misi, nejvýš 30 misí. */
let _casT0=0;
function casDen(){const d=new Date();return(d.getFullYear()%100)*10000+(d.getMonth()+1)*100+d.getDate();}
function casZaznam(mid){
 if(typeof mid!=='string'||!/^[1-9]-[1-9]$/.test(mid)||typeof S==='undefined'||!S||typeof S!=='object')return null;
 if(!S.cas||typeof S.cas!=='object'||Array.isArray(S.cas))S.cas={};
 let c=S.cas[mid];
 if(!c||typeof c!=='object'||Array.isArray(c)){if(Object.keys(S.cas).length>=30)return null;c=S.cas[mid]={s:0,n:0,o:0,d:0};}
 for(const k of['s','n','o','d'])if(typeof c[k]!=='number'||!isFinite(c[k])||c[k]<0)c[k]=0;
 c.s=Math.min(c.s,1e6);c.n=Math.min(c.n,1e5);c.o=Math.min(c.o,1e5);
 return c;
}
function casStart(){_casT0=Date.now();}
function casOdpoved(mid){
 try{
  const t0=_casT0,ted=Date.now();
  _casT0=ted;   /* další pokus o tutéž úlohu se měří od této odpovědi */
  if(!t0)return;
  const c=casZaznam(mid);if(!c)return;
  c.s=Math.round((c.s+Math.min(Math.max(ted-t0,0),90000)/1000)*10)/10;
  c.n++;c.d=casDen();
  if(typeof saveS==='function')saveS();
 }catch(e){}
}
function casSpusteni(mid){
 try{
  const c=casZaznam(mid);if(!c)return;
  c.o++;c.d=casDen();
 }catch(e){}
}
function trReviveChip(){
 const el=document.getElementById('tr-revive-chip');if(!el)return;
 if(TR.revive&&!TR.revive.earned){el.style.display='inline-block';el.textContent='🔁 Oživení: '+TR.revive.count+'/'+REVIVE_GOAL;}
 else el.style.display='none';
}
function fillIcons(root){
 if(typeof RPGIcons==='undefined')return;
 (root||document).querySelectorAll('.bic[data-ic]').forEach(function(el){
  if(!el.firstChild) el.innerHTML=RPGIcons.svg(el.dataset.ic,el.dataset.big?48:12);
 });
}
function trGuard(){TR.guardJust=false;if(TR.streak>0&&!TR.guardUsed&&typeof RPGWallet!=='undefined'&&RPGWallet.hasPowerup&&RPGWallet.hasPowerup('pu-study-guide')){TR.guardUsed=true;TR.guardJust=true;return true;}return false;}
function adaptMaybeSwap(idx){
 const a=BT.adapt;
 if(!a||a.mode===0||BT._rendered===idx||S.done[`${BT.mid}-${idx}`])return;
 const pi=adaptPick(a.mode<0);
 if(pi!=null){BT.srcIdx[idx]=pi;BT.tasks[idx]=BT.pool[pi];}
}
function adaptOnAnswer(ok){
 casOdpoved(typeof BT!=='undefined'&&BT?BT.mid:null);   // doba odpovědi v misi (boj, všech 7 her)
 const a=BT.adapt;if(!a)return;
 if(ok){a.okRow++;a.errRow=0;}else{a.errRow++;a.okRow=0;}
 a.mode=a.errRow>=2?-1:(a.okRow>=3?1:0);
}
function adaptScore(pi){
 const errs=((S.trainErrs&&S.trainErrs[BT.mid])||{})[pi]||0;
 return pi/Math.max(1,BT.pool.length)+Math.min(errs,4)/4;
}

/* ══════════════════════════════════════════════════════════════════
   JÁDRO SPOLEČNÉ VŠEM ROČNÍKŮM — save, odznaky, peněženka, formát čísel

   Čtvrtá dávka konsolidace: posledních 28 funkcí, které byly ve všech
   sedmi hrách byte po bytu totožné. Jsou mezi nimi hodně centrální věci
   (`saveS`, `unlockAch`, `exitBattle`, `stopTimer`, `calcLevel`), takže
   sedm kopií znamenalo sedm míst k rozejití.

   POŘADÍ NAČÍTÁNÍ je tu ta ošemetná část: modul se načítá s `defer`,
   tedy AŽ PO inline skriptu hry. Ověřeno, že žádná z těchto funkcí se
   ve hrách nevolá na nejvyšší úrovni při načtení — volají se výhradně
   z obsluh událostí a z `boot()`, který běží na `load`. Kdyby sem někdo
   přidal funkci volanou při parsování, hra spadne na ReferenceError.
   ══════════════════════════════════════════════════════════════════ */
function useMiniHint(){
 const mt=BT.mini&&BT.mini[BT.idx];
 if(!mt||BT.miniHintUsed||BT.hp<=1)return;
 BT.miniHintUsed=true;
 const mhBtn=document.getElementById('bt-mini-hint');if(mhBtn)mhBtn.disabled=true;
 damagePlayer();
 if(mt.type==='order'){
  const doneCount=document.querySelectorAll('#bt-prob .tto-chip.done').length;
  const sorted=[...mt.data].sort((a,b)=>mt.desc?(b.v-a.v):(a.v-b.v));
  const nextLabel=sorted[doneCount]&&sorted[doneCount].label;
  if(nextLabel){const chip=[...document.querySelectorAll('#bt-prob .tto-chip')].find(c=>!c.classList.contains('done')&&c.textContent===nextLabel);if(chip)setTimeout(()=>chip.click(),250);}
 } else {
  const qBtn=[...document.querySelectorAll('#bt-prob .ttm-q:not(.done)')][0];
  if(qBtn){qBtn.click();const ans=qBtn.dataset.a;const aBtn=[...document.querySelectorAll('#bt-prob .ttm-a:not(.done)')].find(b=>b.textContent===ans);if(aBtn)setTimeout(()=>aBtn.click(),250);}
 }
}
function unlockAch(id){
 if(S.ach&&S.ach[id])return;
 const a=ACH.find(x=>x.id===id);if(!a)return;
 if(!S.ach)S.ach={};
 S.ach[id]=new Date().toISOString().slice(0,10);
 saveS();achToast(a);
}
function exitBattle(){stopTimer();if(BT.freezeTimeout){clearTimeout(BT.freezeTimeout);BT.freezeTimeout=null;}const m=document.getElementById('bt-mon');if(m)m.style.filter='';openArea(BT.aid);}
function casNaUlohu(t){
 const txt=String((t&&t.text)||'');
 const navic=Math.min(25,Math.max(0,Math.ceil((txt.length-50)/6)));
 return TIME_PER_TASK+navic;
}
function toggleSound(on){if(typeof RPGWallet!=='undefined')RPGWallet.setSoundOn(on);if(on&&typeof RPGSound!=='undefined')RPGSound.play('ok');}
function rmActive(){return((typeof RPGWallet!=='undefined')&&RPGWallet.getReducedMotion())||(S.settings&&S.settings.reducedMotion)||false;}
function saveS(){localStorage.setItem(SAVE_KEY,JSON.stringify(S));if(window.RPGCloud&&RPGCloud.push)RPGCloud.push(SAVE_KEY,S);}
function wMax(k,v){if(typeof RPGWallet!=='undefined'&&RPGWallet.setLifeMax)RPGWallet.setLifeMax(k,v).forEach(achToast);}
function wBump(k,n){if(typeof RPGWallet!=='undefined'&&RPGWallet.bumpLife)RPGWallet.bumpLife(k,n).forEach(achToast);}
function daysSinceStr(d){const t=Date.parse(d);if(!isFinite(t))return 0;return Math.floor((Date.now()-t)/864e5);}
function wCatalog(){return(typeof RPGWallet!=='undefined'&&RPGWallet.itemsAll)?RPGWallet.itemsAll():SHOP_ITEMS;}
function _activeCosmetics(){return(typeof RPGWallet!=='undefined')?RPGWallet.get().cosmetics:S.cosmetics;}
function esc2(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function _walletBal(){return(typeof RPGWallet!=='undefined')?RPGWallet.getCredits():(S.credits||0);}
function applyMotionPref(){document.documentElement.classList.toggle('reduced-motion',rmActive());}
function wPerk(p){return typeof RPGWallet!=='undefined'&&RPGWallet.hasPerk&&RPGWallet.hasPerk(p);}
function toggleSponka(on){if(typeof RPGWallet!=='undefined')RPGWallet.setSponkaEnabled(on);}
function closeModal(){document.getElementById('modal').classList.remove('show');}
function stopTimer(){if(BT.timer){clearInterval(BT.timer);BT.timer=null;}}
/* Zápis jako ve škole, JEN při zobrazení (banky i odpovědi zůstávají, jak jsou —
   checkAns spojovník i minus bere stejně): minus „−“ místo spojovníku „-“ a mocnina
   horním indexem („2⁵“, „10ⁿ“, „3⁻¹“) místo stříšky. Naměřeno 4. 10. 2026: spojovník
   v zadáních 6.–9. roč. 60 / 627 / 615 / 531×, v nápovědách 400 / 731 / 631 / 158×,
   v odpovědích stovky; stříška v 8. a 9. roč. 30 a 405×.
   Od 26. 12. 2026 i minus MEZI čísly a písmeny („14 - 59“, „x - 9“, „(a-b)²“, „→ -x“) a koeficient 1
   („1x + 44“ → „x + 44“): naměřeno 5 800 spojovníků na 94 400 textů a VŠECHNY s mezerami po obou
   stranách byly odčítání (rozsah „5 - 10 minut“ v bankách není, píše se „5–10“). Spojovník ve slově
   („n-úhelník“, „6-tin“, „Je-li“) a mezi samotnými číslicemi („1-10“) zůstává.
   Číslo + jednotka drží PEVNOU mezeru („12 cm“, „25 %“): na úzké obrazovce se jinak „12“ a „cm“ zlomí
   na dva řádky. Naměřeno 23. 10. 2026: 18–42 % zadání 3.–9. roč. (26 800 z 88 320 vzorků), 44 480 výskytů.
   Seznam jednotek je stejný jako v přijímačkách (PZ.typo); „s“ v něm schválně není (předložka). */
// mapa uvnitř funkce: deklarace funkce se vytáhne nahoru, const ne — volání před
// řádkem s mapou (načítání modulu, izolovaný test) by jinak spadlo na „before initialization"
function zapis(s){const H={0:'⁰',1:'¹',2:'²',3:'³',4:'⁴',5:'⁵',6:'⁶',7:'⁷',8:'⁸',9:'⁹','-':'⁻','−':'⁻',n:'ⁿ'},h=e=>[...e].map(c=>H[c]).join('');return String(s).replace(/\^\(([−-]?\d+)\)/g,(_,e)=>h(e)).replace(/\^([−-]?\d+|n)(?![\w])/g,(_,e)=>h(e)).replace(/(^|[\s(\[=:;,+×·*\/−|→])-(?=[\d(√|]|[a-z](?!\p{L}))/gu,'$1−').replace(/(\S) - (?=\S)/g,'$1 − ').replace(/([²³⁴)])-(?=[\da-z(])/g,'$1−').replace(/\(([\da-z]+)-([\da-z]+)\)/g,'($1−$2)').replace(/(= ?[\d,]+)-(?=\d)/g,'$1−').replace(/(\d)-(?=\d+ ?=)/g,'$1−').replace(/(^|[^\d,.\p{L}])1(?=[xyz](?![\p{L}\d]))/gu,'$1').replace(/(\d) (cm|dm|mm|km|kg|dkg|mg|ml|dl|hl|Kč|min|hod|[mglht]|%)(?![\p{L}\d])/gu,'$1\u00A0$2').replace(/(^|[^\d,.])(\d{1,3}(?: \d{3})+)(?!\d)/g,(_,p,k)=>p+k.replace(/ /g,'\u00A0'));}
function czTxt(t){return zapis(String(t).replace(/(\d)\.(\d)/g,'$1,$2'));}
function czMC(x){return zapis(String(x).replace(/(\d)\.(\d)/g,'$1,$2'));}
/* Teorie (#learn-content) je HTML psané rukou, ne text úlohy: pevná mezera u jednotek se tam dělá nad
   TEXTOVÝMI UZLY po vykreslení (regulární výraz nad HTML by sáhl do atributů a dat křivek SVG; a „<“ je
   v matematice „menší než“). Naměřeno 23. 10. 2026: 929 míst „12 cm“ / „25 %“ v 7 modulech teorie; minus
   a mocniny tam zapsané jsou už správně (0 výskytů), proto je to tatáž `zapis()`, ne druhá kopie pravidla. */
function pevneMezeryDom(root){
  if(!root||typeof document==='undefined')return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;const uzly=[];
  while((n=w.nextNode()))uzly.push(n);
  uzly.forEach(u=>{
    if(u.parentElement&&u.parentElement.closest('svg,script,style,textarea,[data-bez-typo]'))return;
    const t=zapis(u.data);if(t!==u.data)u.data=t;
  });
}
(function(){
  if(typeof document==='undefined'||typeof MutationObserver==='undefined')return;
  const start=()=>{const el=document.getElementById('learn-content');if(!el)return;
    // jen childList: změna `data` uzlu pozorovatele znovu nespouští
    new MutationObserver(()=>pevneMezeryDom(el)).observe(el,{childList:true,subtree:true});pevneMezeryDom(el);};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
/* Posun po „DALŠÍ ÚKOL" v tréninku: žák klikne na tlačítko dole, nová úloha se
   vykreslí na totéž místo a `scrollIntoView({block:'nearest'})` na vstupu nic
   neposune, protože vstup JE vidět — jenže začátek úlohy (zadání, obrázek) zůstal
   nad okrajem. Naměřeno 5. 10. 2026 na iPadu 10,2" s klávesnicí: 5–15 px ve 3.,
   6. a 8. roč. Vejde-li se úloha i s odpovědí do okna, posune se nejmenší možný
   kus tak, aby byl vidět začátek i odpověď. Nevejde-li se (telefon na šířku),
   má přednost ovládání — odpověď se zarovná k dolnímu okraji a nad ní zůstane
   co nejvíc zadání (stejné pravidlo jako v boji: zadání se smí posunout, ovládání ne). */
function ukazUlohu(zacatek,cil){const M=10,vh=window.innerHeight;if(!zacatek)return;const z=zacatek.getBoundingClientRect().top,k=(cil||zacatek).getBoundingClientRect().bottom;let d=0;if(k-z+2*M<=vh){if(z<M)d=z-M;else if(k>vh-M)d=k-(vh-M);}else d=k-(vh-M);if(d)window.scrollBy(0,d);}
/* Boj: focus() na vstup, který fokus UŽ MÁ, sloupcem nepohne — prohlížeč roluje jen
   při ZMĚNĚ fokusu. Vstup nové úlohy tak občas zůstal za přišpendlenou lištou
   (naměřeno 5. 10. 2026 v tablet-landscape: 7. roč., 6-3, iPad s klávesnicí, 29 px,
   zhruba 1 běh z 5). Proto fokus bez rolování a pak nejmenší posun řádku se vstupem;
   lištu započítá `scroll-padding-bottom` sloupce úlohy.
   Na `scroll-padding` se ale spolehnout nedá: Chrome 148 (CI, 6. 10. 2026) sloupcem
   nepohnul vůbec (0 z 35 px) a vstup zůstal 29 px pod lištou, Chrome 141 ho posunul.
   `nadListu` proto řádek proti liště dorovná ručně — hned a ještě jednou po
   vykreslení snímku, kdyby se rozvržení mezitím pohnulo. */
/* ÚTOK a DÁLE na jednom místě (Vojtův lístek 7. 10. 2026: „Spojit tlačítko útok“).
   Po správné TEXTOVÉ odpovědi se DÁLE ukáže tam, kde byl ÚTOK — prst nemusí jinam a na
   tabletu ho nic nezakryje (v liště dole přes něj vyjížděl toast odznaku). Je to pořád
   tentýž prvek (#next-btn): klávesa Enter i testy ho hledají podle id. Když řádek se
   vstupem vidět není (ANO/NE, volby, minihra), zůstane DÁLE na svém místě. Pojistka:
   dvojité ťuknutí nesmí rovnou přeskočit na další úlohu, proto je DÁLE prvních 400 ms
   neaktivní. Stejně trénink (OVĚŘIT → DALŠÍ ÚKOL) a věž (VÝŠ → DÁLE po chybě). */
function ukazDale(daleId,radekId){
 const n=document.getElementById(daleId||'next-btn');if(!n)return;
 const row=document.getElementById(radekId||'bt-input-row');
 const a=row&&[...row.querySelectorAll('button')].find(b=>b!==n);
 const vRadku=!!(a&&getComputedStyle(row).display!=='none'&&getComputedStyle(a).display!=='none');
 if(vRadku){
  if(!n._domov)n._domov={rodic:n.parentNode,za:n.nextSibling};
  row.insertBefore(n,a.nextSibling);a.style.display='none';n._puvodni=a;
  n.classList.remove('sm');n.style.whiteSpace='nowrap';
  n.disabled=true;clearTimeout(n._t);n._t=setTimeout(()=>{n.disabled=false;},400);
  /* Klávesnice iPadu: ťuknutí na ÚTOK poli fokus neodebere (Safari tlačítkům fokus nedává) a vypnuté pole ho nemusí pustit,
     takže klávesnice zůstane přes spodek obrazovky — a DÁLE, které se právě ukázalo v tomhle řádku, leží pod ní („po správné
     odpovědi tlačítko dál zmizelo“). Pole proto fokus pustí výslovně; další úloha ho vezme zpátky (renderTask volá fokus
     synchronně z ťuknutí na DÁLE, takže se klávesnice znovu otevře). Hlídá tests/rpg-klavesnice-ios.test.cjs. */
  /*KLAV-BLUR*/{const _i=row.querySelector('input,textarea');if(_i&&typeof _i.blur==='function')_i.blur();}
 }
 n.style.display='inline-block';
 if(vRadku){row.scrollIntoView({block:'nearest'});nadListu(row);if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>nadListu(row));}
}
// Nová úloha: DÁLE zpátky na své místo (skryté), odesílací tlačítko zpátky do řádku.
function daleZpet(daleId){
 casStart();   // nová úloha na obrazovce = začátek měření doby odpovědi
 const n=document.getElementById(daleId||'next-btn');if(!n)return;
 clearTimeout(n._t);n.disabled=false;n.style.display='none';
 if(n._domov){const d=n._domov;d.rodic.insertBefore(n,d.za&&d.za.parentNode===d.rodic?d.za:null);n._domov=null;n.classList.add('sm');n.style.whiteSpace='';}
 if(n._puvodni){n._puvodni.style.display='';n._puvodni=null;}
 /* Boj: správná odpověď ÚTOK vypne (i u ANO/NE, kde je řádek skrytý a `_puvodni` se nenastaví), takže ho
    musí zapnout KAŽDÁ nová úloha. Odemykání bylo jen v 9. ročníku — ve 3.–8. zůstal ÚTOK od druhé úlohy
    šedý a mrtvý (ťuknutí nic neudělalo; šel jen Enter) — naměřeno 8. 10. 2026 po hodině s dětmi. */
 if(!daleId||daleId==='next-btn'){const u=document.getElementById('attack-btn');if(u)u.disabled=false;}
}
/* Uplynul čas: za 1,3 s stejná úloha znovu s novým časem. Zpožděná obsluha smí zasáhnout jen do TÉŽE úlohy,
   ve které čas vypršel — dítě mezitím mohlo správně odpovědět (DÁLE je vidět: časomíra se nesmí rozjet znovu
   a ubírat srdíčka u hotové úlohy), odejít z boje nebo začít jiný. Dřív se blok provedl vždy a zapnul pole,
   ÚTOK i čas na úloze, která už byla vyřešená, nebo na mapě. */
function poCase(fb){
 const bid=BT._bid,idx=BT.idx;
 setTimeout(()=>{
  if(BT._bid!==bid||BT.idx!==idx||BT.hp<=0||BT.bossDefeated)return;
  if(!document.querySelector('#s-battle.active'))return;
  const dale=document.getElementById('next-btn');if(dale&&dale.style.display!=='none')return;
  const inp=document.getElementById('bt-ans'),radek=document.getElementById('bt-input-row');
  if(inp){inp.disabled=false;inp.value='';if(radek&&radek.offsetParent)fokusVstup(inp,radek);}
  const u=document.getElementById('attack-btn');if(u)u.disabled=false;
  document.querySelectorAll('#mc-grid .mc-btn').forEach(b=>{b.disabled=false;b.classList.remove('right','wrong');});
  if(fb)fb.className='feedback';
  startTimer();
 },1300);
}
function fokusVstup(inp,radek){if(!inp)return;inp.focus({preventScroll:true});const r=radek||inp;r.scrollIntoView({block:'nearest'});nadListu(r);if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>nadListu(r));}
/* Řádek, který leží pod přišpendlenou lištou boje (.bt-akce, sticky jen na šířku),
   posune sloupec úlohy tak, aby končil 6 px nad lištou. Na výšku lišta přišpendlená
   není a leží v toku POD řádkem, takže se nic neděje. */
function nadListu(r){const col=r&&r.closest&&r.closest('.bt-col-task'),li=col&&col.querySelector('.bt-akce');if(!li||!r.offsetParent||getComputedStyle(li).position!=='sticky')return;const d=r.getBoundingClientRect().bottom+6-li.getBoundingClientRect().top;if(d>0)col.scrollTop+=Math.ceil(d);}
/* Okno se změnilo (otočení tabletu, klávesnice nahoru či dolů): přišpendlená lišta se posune a může zakrýt
   řádek s ÚTOKEM nebo s DÁLE, který byl před chvílí vidět (náhodný průchod, 8. 10. 2026: DÁLE zakryté lištou
   po zmenšení okna). Dorovná se stejně jako při fokusu na vstup. */
function listaZnovu(){
 const n=document.getElementById('next-btn'),r0=document.getElementById('bt-input-row');
 const r=(n&&n.style.display!=='none'&&n.parentNode&&n.parentNode.id==='bt-input-row')?n.parentNode:r0;
 if(r&&r.offsetParent)nadListu(r);
}
(function(){
 // Node testy načítají tenhle soubor bez prohlížeče (okleštěný `document`, žádné `addEventListener`) — viz KONTROLY.md #47
 if(typeof addEventListener!=='function')return;
 const f=()=>{listaZnovu();if(typeof requestAnimationFrame==='function')requestAnimationFrame(listaZnovu);};
 addEventListener('resize',f);
 if(typeof visualViewport!=='undefined'&&visualViewport)visualViewport.addEventListener('resize',f);
})();
/* ══ Volby u úloh s výběrem — boj i trénink, všech 7 ročníků ═══════════
   Dvě vady, obě naměřené 30. 9. 2026 (po stejném poučení z přijímaček:
   „správně ± k" prozradí odpověď i bez počítání):
   1) Správná odpověď šla poznat podle VELIKOSTI. Sousední hodnoty se
      přidávaly v pevném pořadí (−1, +1, −2 …), takže ve 3. ročníku byla
      správná v 88 % případů druhá největší a NIKDY největší; ve 2. stupni
      stačilo tipnout „druhou největší" a vyšlo to zhruba v polovině
      (náhodný tip = 25 %). Počet voleb POD správnou se teď losuje
      rovnoměrně ze všech, které jsou možné.
   2) Opačné znaménko se ve 2. stupni přidávalo VŽDY („ať jde testovat
      chyba ve znaménku"), takže u „Kolik litrů…" stálo mezi volbami −24:
      v 6. ročníku, kde se záporná čísla ještě neučí, u 99,9 % úloh.
      Chyba ve znaménku je typická jen tam, kde úloha se zápornými čísly
      pracuje — jinde je to volba, kterou dítě škrtne bez počítání. */
function mcZaporne(t){
 const n=parseFloat(String(t&&t.ans).replace(',','.').replace('−','-'));
 if(n<0)return true;
 // záporné číslo = mínus PŘILEPENÝ k číslici („−3", „(−3", „= −3"); „5 − 3" je odčítání
 return /(^|[\s(\[=,;:+×·*\/|])[−-]\d/.test(String(t&&t.text||''));   // i |−5|
}
/* Tři špatné volby: nejdřív ty, které MUSÍ zůstat (kurátorské distraktory),
   pak z kandidátů pod (`dolu`) a nad (`nahoru`) správnou, oba seznamy od
   nejvhodnějšího. Kolik jich půjde pod správnou, se losuje rovnoměrně. */
function mcRozloz(spravna,povinne,dolu,nahoru){
 const out=[];
 const pridej=v=>{if(out.length<3&&Number.isFinite(v)&&v!==spravna&&!out.includes(v))out.push(v);};
 (povinne||[]).forEach(pridej);
 const d=[...new Set(dolu)].filter(v=>v<spravna&&!out.includes(v));
 const n=[...new Set(nahoru)].filter(v=>v>spravna&&!out.includes(v));
 const chybi=3-out.length,moz=[];
 for(let k=0;k<=chybi;k++)if(k<=d.length&&chybi-k<=n.length)moz.push(k);
 const k=moz.length?moz[Math.floor(Math.random()*moz.length)]:Math.min(chybi,d.length);
 d.slice(0,k).forEach(pridej);n.slice(0,chybi-k).forEach(pridej);
 d.forEach(pridej);n.forEach(pridej);   // pojistka, kdyby na jedné straně nebylo dost
 return out;
}
/* Volby 2. stupně (6.–9.): dřív osm totožných kopií v renderMC a trRenderMC. */
function mcCislo(s){const x=String(s).replace(/\s+/g,'').replace(',','.').replace('−','-');return /^-?\d+(\.\d+)?$/.test(x)?Number(x):NaN;}
function mcVolby2(t){
 const correct=czMC(t.ans),cn=mcCislo(correct);
 // kurátorské distraktory zůstanou VŽDY a tak, jak je generátor napsal
 const kur=[];
 if(Array.isArray(t.distractors))t.distractors.forEach(d=>{const s=czMC(d);if(s!==correct&&!kur.includes(s)&&kur.length<3)kur.push(s);});
 if(isNaN(cn)){
  const opts=[correct,...kur];
  if(opts.length<2)opts.push(correct==='ANO'?'NE':'ANO');
  return shuffleArr(opts);
 }
 const zap=mcZaporne(t),cele=Number.isInteger(cn)&&Math.abs(cn)<200;
 const hodnota=k=>cele?cn+k:Math.round((cn+k)*100)/100;
 const dolu=[],nahoru=[];
 shuffleArr([1,2,3,4,5]).forEach(k=>{const v=hodnota(-k);if(zap||v>=0)dolu.push(v);nahoru.push(hodnota(k));});
 for(let k=6;k<40;k++)nahoru.push(hodnota(k));
 const povinne=kur.map(mcCislo).filter(v=>!isNaN(v));
 // Chyba ve znaménku je u úloh se zápornými čísly TA typická, proto je mezi
 // volbami vždy (jako kurátorský distraktor); vyrovnání pořadí počítá s ní.
 const znamenko=zap&&cn!==0&&kur.length<3&&!povinne.includes(-cn)?[-cn]:[];
 const doplnek=mcRozloz(cn,[...povinne,...znamenko],dolu,nahoru).filter(v=>!povinne.includes(v)).map(czMC);
 return shuffleArr([...new Set([correct,...kur,...doplnek])].slice(0,4));
}
function todayStr(){return new Date().toISOString().slice(0,10);}
function achToast(a){_achQ.push(a);if(!_achBusy)_achNext();}
function goPractice(mid){go('train');startTrain(mid);}
/* Obrazovka PORAŽEN v 1. stupni (Vojtův pokyn 9. 11. 2026 po hodině v 5. třídě: „když někdo dvakrát prohraje,
   kde může jít procvičit“). Do té doby nabízela jen „Zkusit znovu“ a „Mapa oblasti“; rada „co dál“ byla jen na mapě
   a až po dvou chybách. Po PRVNÍ prohře zůstává vše beze změny. Po DRUHÉ prohře téže mise za sebou (výhra počítadlo
   vynuluje, stejně jako začátek tréninku téhle mise) se nad „Zkusit znovu“ objeví věta a dvě hlavní tlačítka
   „Procvičit v tréninku“ a „Zopakovat teorii“, a „Zkusit znovu“ se zmenší. Prvky se vyrábějí tady, aby tři hry neměly tři
   kopie téhož (po portu se kopie rozcházejí). Počítadlo žije jen v paměti stránky. `maUcivo` = hra má teorii k téhle misi. */
const _porazky={};
function porazkaNavigace(mid,maUcivo){
 _porazky[mid]=(_porazky[mid]||0)+1;
 const ov=document.getElementById('fail-overlay');if(!ov)return;
 const dvakrat=_porazky[mid]>=2;
 ov.dataset.mid=mid;
 const retry=[...ov.querySelectorAll('button')].find(b=>/retryMission/.test(b.getAttribute('onclick')||''));if(!retry)return;
 let rada=document.getElementById('fail-rada');
 if(!rada){
  rada=document.createElement('div');rada.id='fail-rada';rada.className='sb';rada.style.color='var(--gold)';
  rada.textContent='Podruhé to nevyšlo. Zkus si téma nejdřív procvičit — bez času a bez srdíček, s nápovědami.';
  const pr=document.createElement('button');pr.id='fail-practice';pr.className='btn g';pr.type='button';pr.textContent='🎯 PROCVIČIT V TRÉNINKU';
  pr.onclick=()=>{const m=ov.dataset.mid;_porazky[m]=0;goPractice(m);};
  const te=document.createElement('button');te.id='fail-learn';te.className='btn b';te.type='button';te.textContent='📖 ZOPAKOVAT TEORII';
  te.onclick=()=>startLearn(ov.dataset.mid);
  retry.parentNode.insertBefore(rada,retry);retry.parentNode.insertBefore(pr,retry);retry.parentNode.insertBefore(te,retry);
 }
 const pr=document.getElementById('fail-practice'),te=document.getElementById('fail-learn');
 rada.style.display=dvakrat?'':'none';pr.style.display=dvakrat?'':'none';te.style.display=(dvakrat&&maUcivo)?'':'none';
 retry.classList.toggle('sm',dvakrat);
}
function porazkyVynuluj(mid){delete _porazky[mid];}
function wCritBonus(){return wPerk('critcredit')?2:0;}
function calcLevel(){S.level=Math.floor(S.xp/100)+1;}
function trEnd(){renderTrainPicker();}
function trNext(){trDraw();}

/* ══════════════════════════════════════════════════════════════════
   PROFIL ČERSTVÉ HRY a HRDINA V ÚVODU — sdíleno všemi hrami 3.–9. (1. 11. 2026)

   Změřeno na čerstvé hře: profil měl na telefonu 3 373–3 714 px (4 obrazovky), z toho zamčené odznaky 1 087–1 099 px
   (19 dlaždic „???“), prázdný inventář artefaktů 314–318 px a životní úspěchy 716–991 px.
   `profilZhust()` volá na konci `renderProfile` každá hra. Zamčené dlaždice se NEMAŽOU (testy počítají `.ach-slot`),
   jen se schovají třídou `pz-skryto` a místo nich je řada malých zámků s jednou větou:
     - 6.–9. ročník: odznaky i artefakty jsou tajné („???“) → všechny zamčené se zhustí,
     - 3.–5. ročník: zamčený odznak ukazuje jméno a popis, tedy cíl → první 4 zůstanou celé, zbytek se zhustí;
       artefakty mají jména (cíle) a nechávají se,
     - životní úspěchy: všechny splněné + 3 nejrozpracovanější zamčené, zbytek za tlačítkem „Zobrazit všech N“.
   Získané odznaky a artefakty zůstávají beze změny.
   `introHrdina()` přidá do úvodu hrdinu (dva snímky „dýchání“); plátno je skryté (`.intro-hrdina{display:none}`),
   ukáže ho až `rpg-siroke.css` na široké obrazovce, kde má úvod dva sloupce.
   ══════════════════════════════════════════════════════════════════ */
let _pzGachOtevreno=false;
function pzSklon(n,jedn,dva,pet){return n===1?jedn:(n>=2&&n<=4?dva:pet);}
function pzRada(n,ikona,popisHtml,obrazky){
 const r=document.createElement('div');r.className='pz-rada';
 for(let i=0;i<Math.min(n,30);i++){
  const c=document.createElement('span');c.className='pz-cip'+(obrazky?' pz-med':'');c.setAttribute('aria-hidden','true');
  c.innerHTML=obrazky?obrazky[i]:(typeof RPGIcons!=='undefined'&&RPGIcons.svg)?RPGIcons.svg(ikona,24):'';
  r.appendChild(c);
 }
 const p=document.createElement('div');p.className='pz-popis';p.innerHTML=popisHtml;r.appendChild(p);
 return r;
}
/* Úvod teorie vypráví protivník mise („Hlemýžď Počtář si na krunýř zapisuje čísla…“), takže vedle textu stojí on sám, ne emoji, které
   ho do 25. 12. 2026 zastupovalo. Kresba se vloží, až je HTML na stránce; bez ní (starší jádro, výpadek souboru) zůstane emoji. */
/* Protivník u každé mise v oblasti (26. 12. 2026): nakreslených bossů je 147, ale dítě je do té doby vidělo až v boji. Zamčená mise = jen
   obrys, dostupná = barevně, splněná = zešedlý a na něm zelené ✓. Číslo mise jde na kresbu jako štítek. Bez kresby (výpadek souboru)
   zůstane řádek, jak ho hra vypsala. Volá se z openArea() všech 7 her po naplnění #mission-list; vzhled je v rpg-siroke.css. */
function misePortrety(ar){
 const ml=document.getElementById('mission-list');if(!ml||!ar)return;
 let sp=null;for(let n=3;n<=9&&!sp;n++)sp=window['RPGSprites'+n];
 if(!sp||!sp.bossObraz)return;
 const cil=innerWidth>=600?108:45;
 [...ml.children].forEach((it,i)=>{
  const m=ar.missions[i],cislo=it.querySelector('.ms-num');if(!m||!cislo)return;
  let cv=null;try{cv=sp.bossObraz(m.id,cil);}catch(e){}
  if(!cv)return;
  cv.setAttribute('aria-hidden','true');
  const b=document.createElement('div');b.className='ms-boss';it.insertBefore(b,cislo);b.append(cv,cislo);
  const jmeno=it.querySelector('.ms-name');
  if(jmeno&&m.mname){
   const p=document.createElement('div');p.className='ms-proti';
   p.textContent=it.classList.contains('locked')?'Protivník: ???':(it.classList.contains('done')?'Poražený protivník: ':'Protivník: ')+m.mname;
   jmeno.parentNode.appendChild(p);
  }
 });
}
/* Kresba bosse se skládá z částí až při prvním použití a na slabším tabletu trvá desítky ms; tři najednou zdržely vstup do oblasti (změřeno
   312–587 ms při čtyřnásobně zpomaleném procesoru). Na mapě se proto předem složí protivníci odemčených oblastí, jeden po druhém. */
const PREDKRESLENO=new Set();
function predkresliBosse(){
 let sp=null;for(let n=3;n<=9&&!sp;n++)sp=window['RPGSprites'+n];
 if(!sp||!sp.bossObraz||typeof AREAS==='undefined'||predkresliBosse.bezi)return;
 const uzly=[...document.querySelectorAll('#map-grid .map-node')],f=[];
 AREAS.forEach((ar,i)=>{const u=uzly[i];if(!u||u.classList.contains('locked'))return;const id=ar.missions.map(m=>m.id).filter(x=>!PREDKRESLENO.has(x));if(u.classList.contains('active'))f.unshift(...id);else f.push(...id);});
 if(!f.length)return;
 predkresliBosse.bezi=true;
 const krok=()=>{
  const m=document.getElementById('s-map');
  if(!f.length||!m||!m.classList.contains('active')){predkresliBosse.bezi=false;return;}      // jinde než na mapě nezdržuje; při návratu pokračuje
  const id=f.shift();PREDKRESLENO.add(id);try{sp.bossObraz(id,45);}catch(e){}
  setTimeout(krok,120);
 };
 setTimeout(krok,400);
}
/* Záhlaví tréninku: obrázek oblasti a název tématu — stejné ve všech 7 hrách. */
function trNadpis(ar,nazev){
 const t=document.getElementById('tr-title');if(!t)return;
 t.textContent='';
 const s=document.createElement('span');s.style.cssText='display:inline-flex;vertical-align:middle;margin-right:6px;line-height:0';
 s.innerHTML=typeof ikonaOblasti==='function'&&ar?ikonaOblasti(ar,32):'';
 if(s.firstChild)t.appendChild(s);
 t.appendChild(document.createTextNode(nazev));
}
function learnUvod(text,mid){
 const m=/^\s*(?:\p{Extended_Pictographic}[\uFE0F\u200D]*)+\s*/u.exec(text),bez=m?text.slice(m[0].length):text;
 const pt=()=>{let sp=null;for(let n=3;n<=9&&!sp;n++)sp=window['RPGSprites'+n];return sp&&sp.bossObraz?sp.bossObraz(mid,innerWidth<480?54:72):null;};
 let cv=null;try{cv=pt();}catch(e){}
 if(!cv)return '<div class="learn-intro">'+esc2(text)+'</div>';
 queueMicrotask(()=>{const e=document.querySelector('.learn-intro[data-boss]');if(e&&!e.querySelector('canvas')){cv.className='li-boss';cv.setAttribute('aria-hidden','true');e.prepend(cv);}});
 return '<div class="learn-intro" data-boss>'+esc2(bez)+'</div>';
}
function profilZhust(){
 const sc=document.getElementById('s-profile');if(!sc)return;
 sc.querySelectorAll('.pz-rada,.pz-vice').forEach(e=>e.remove());
 sc.querySelectorAll('.pz-skryto').forEach(e=>e.classList.remove('pz-skryto'));
 const nazev=(e,sel)=>((e.querySelector(sel)||{}).textContent||'').trim();
 /* odznaky */
 const ag=document.getElementById('pr-ach');
 if(ag){
  const zam=[...ag.querySelectorAll('.ach-slot:not(.have)')];
  const tajne=zam.length>0&&zam.every(e=>nazev(e,'.ach-nm')==='???');
  const sbal=tajne?zam:zam.slice(4);
  if(sbal.length>=(tajne?1:3)){
   sbal.forEach(e=>e.classList.add('pz-skryto'));
   const n=sbal.length;
   ag.after(pzRada(n,'lock',tajne
    ?'<b>'+n+'</b> '+pzSklon(n,'skrytý odznak','skryté odznaky','skrytých odznaků')+' – splňuj mise a objevíš '+pzSklon(n,'ho','je','je')+'.'
    :'<b>+'+n+'</b> '+pzSklon(n,'další odznak','další odznaky','dalších odznaků')+' čeká – splňuj mise a odemkneš '+pzSklon(n,'ho','je','je')+'.',
    window.RPGOdznaky&&sbal.every(e=>e.dataset.ach&&RPGOdznaky.druh(e.dataset.ach))?sbal.map(e=>RPGOdznaky.zamek(e.dataset.ach,32)):null));
  }
 }
 /* artefakty: jen tam, kde jsou tajné (6.–9. ročník) */
 const iv=document.getElementById('pr-inv');
 if(iv){
  const zam=[...iv.querySelectorAll('.inv-slot:not(.have)')];
  const mam=iv.querySelectorAll('.inv-slot.have').length;
  if(zam.length>0&&zam.every(e=>nazev(e,'.nm')==='???')){
   zam.forEach(e=>e.classList.add('pz-skryto'));
   if(!mam)iv.classList.add('pz-skryto');
   iv.after(pzRada(zam.length,'question','Artefakt získáš za každou dokončenou oblast (<b>'+mam+' / '+(mam+zam.length)+'</b>).'));
  }
 }
 /* životní úspěchy */
 const gr=document.querySelector('#pr-gach .rw-gach');
 if(gr){
  const pct=r=>parseFloat((r.querySelector('.rw-gach-fill')||{style:{}}).style.width)||0;
  const zam=[...gr.querySelectorAll('.rw-gach-row.locked')];
  const nejblize=zam.slice().sort((a,b)=>pct(b)-pct(a)).slice(0,3);
  const sbal=zam.filter(r=>!nejblize.includes(r));
  if(sbal.length>=2){
   const tl=document.createElement('button');tl.type='button';tl.className='btn sm pz-vice';
   const text=()=>{tl.textContent=_pzGachOtevreno?'▴ Zobrazit méně':'▾ Zobrazit všech '+gr.querySelectorAll('.rw-gach-row').length;tl.setAttribute('aria-expanded',_pzGachOtevreno?'true':'false');};
   const kresli=()=>{sbal.forEach(r=>r.classList.toggle('pz-skryto',!_pzGachOtevreno));text();};
   tl.onclick=()=>{_pzGachOtevreno=!_pzGachOtevreno;kresli();};
   kresli();
   gr.after(tl);
  }
 }
}
(function(){
 const st=document.createElement('style');
 st.textContent='.pz-skryto{display:none!important}'+
  '.pz-rada{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px}'+
  '.pz-cip{width:40px;height:40px;display:flex;align-items:center;justify-content:center;background:var(--panel2);border:2px solid #2a2a2a;color:var(--muted);opacity:.7;line-height:0}'+
  '.pz-cip.pz-med{width:auto;height:auto;background:none;border:0;opacity:.85}'+
  '.ach-slot:not(.have){opacity:.8}.ach-slot,#pr-inv .inv-slot{padding-top:5px;padding-bottom:5px}'+
  '.pz-popis{flex-basis:100%;font-family:var(--px);font-weight:400;font-size:12px;color:var(--muted);line-height:1.3;margin-top:2px}'+
  '.pz-popis b{color:var(--gold);font-weight:700}'+
  '.pz-vice{margin-top:10px}'+
  '.intro-hrdina{display:none;image-rendering:pixelated}'+
  '.intro-scena{display:block;width:100%;image-rendering:pixelated;margin:20px 0 0;border:2px solid var(--panel2)}'+
  '.intro-sword.intro-znak{animation:intro-vznos 2.4s steps(4) infinite alternate;margin-right:0}@keyframes intro-vznos{from{transform:translateY(0)}to{transform:translateY(-8px)}}';
 (document.head||document.documentElement).appendChild(st);
 function introHrdina(){
  const n=(location.pathname.match(/rpg-mat-(\d)/)||[])[1];
  const sp=n&&window['RPGSprites'+n];
  const t=document.querySelector('#s-intro .intro-title');
  const blok=t&&t.parentNode;
  if(!sp||typeof sp.drawHeroOn!=='function'||!blok||blok.querySelector('.intro-hrdina'))return;
  const SC=7,cv=document.createElement('canvas');
  /* HD (19. 12. 2026): bitmapa kx× větší (body displeje), CSS rozměr stejný; hrdina z HD kresby v celých bodech (`drawHeroPx`). Mimo HD kx = 1. */
  const kx=typeof sp.hdKX==='function'&&typeof sp.drawHeroPx==='function'?Math.max(1,Number(sp.hdKX())||1):1;
  const W0=20*SC+8,H0=29*SC+8;
  cv.className='intro-hrdina';cv.width=Math.round(W0*kx);cv.height=Math.round(H0*kx);cv.setAttribute('aria-hidden','true');
  if(kx>1){cv.style.width=W0+'px';cv.style.height=H0+'px';}
  const x=cv.getContext('2d');if(!x)return;
  x.imageSmoothingEnabled=false;
  /* Zapnutý skin z obchodu: úvod se kreslí dřív, než hra poprvé zavolá applyCosmetics() (to je až při vstupu na mapu), takže hrdina
     na úvodu měl vždy výchozí barvy. Skin si proto bere z peněženky sám a před každým snímkem (přihlášení může peněženku změnit
     i na úvodu). Bez peněženky nebo bez setSkin se nic nemění. tests/KONTROLY.md D53. */
  const skin=()=>{try{if(typeof sp.setSkin==='function'&&window.RPGWallet&&typeof RPGWallet.activeId==='function')sp.setSkin(RPGWallet.activeId('skin')||null);}catch(e){}};
  const kresli=f=>{skin();x.clearRect(0,0,cv.width,cv.height);if(kx>1)sp.drawHeroPx(x,4,H0-4-24*SC,SC,f,false,kx);else sp.drawHeroOn(x,4,cv.height-4-24*SC,SC,f,false);};
  kresli(0);blok.appendChild(cv);
  /* Telefon a tablet na výšku (25. 12. 2026): pod formulářem byla půlka obrazovky prázdná. Teď tam stojí svět hry — hrdina proti poslednímu
     protivníkovi, kreslí ho jádro arény (`scena`), ale boj neběží. Na šířku je hrdina vlevo a scéna skrytá (rpg-siroke.css). */
  const wr=document.querySelector('#s-intro .wrap'),sc=typeof sp.scena==='function'&&wr?document.createElement('canvas'):null;
  const kresliScenu=t=>{if(!sc||!sc.isConnected||getComputedStyle(sc).display==='none')return;skin();const h=sp.scena(sc,sc.clientWidth,'7-3',t);if(h)sc.style.height=h+'px';};
  if(sc){sc.className='intro-scena';sc.setAttribute('aria-hidden','true');wr.appendChild(sc);kresliScenu(0);window.addEventListener('resize',()=>{const a=document.getElementById('s-intro');if(a&&a.classList.contains('active'))kresliScenu(0);});}
  /* znak světa v barvě místo staré jednobarevné ikony; pohupuje se po celých bodech, neotáčí se (otočený pixel je rozmazaný) */
  const zn=document.querySelector('#s-intro .intro-sword'),ZNAK={3:'3-5',4:'4-1',5:'5-7',6:'6-1',7:'7-1',8:'8-7',9:'9-3'}[n];
  if(zn&&window.RPGIkony&&ZNAK){const ob=RPGIkony.svg(ZNAK[0],ZNAK[2],64);if(ob){zn.innerHTML=ob;zn.classList.add('intro-znak');}}
  let f=0,krok=0;
  const iv=setInterval(()=>{
   const a=document.getElementById('s-intro');
   if(!a||!a.classList.contains('active')){clearInterval(iv);return;}
   if((window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)||document.documentElement.classList.contains('reduced-motion'))return;
   if(cv.offsetParent&&(krok++&1)){f^=1;kresli(f);}
   kresliScenu(performance.now());
  },325);
 }
 if(document.readyState==='complete')introHrdina();else if(typeof window!=='undefined'&&typeof window.addEventListener==='function')window.addEventListener('load',introHrdina);
})();

/* Pozadí světa na úvodu, mapě a v oblasti (26. 12. 2026): do té doby byla kolem karet jednobarevná tma (na tabletu na šířku přes polovinu
   okna). Kreslí ho malíř arény (`krajina` v rpg-sprite-core.js), takže svět vypadá stejně jako v boji: v oblasti je to její krajina, na mapě
   krajina nejdál odemčené oblasti. Plátno leží pod stránkou a stojí (žádná smyčka). Ztmaví se barvou stránky PŘESNĚ TOLIK, kolik potřebují
   texty přímo na pozadí: denní nebe 3. a 4. ročníku hodně, jeskyně a vesmír málo (hlídá rpg-pozadi-sveta). Téma z obchodu má přednost.
   Bez jádra nebo bez HD zůstane stránka jako dřív. */
(function(){
 if(typeof document==='undefined'||typeof MutationObserver==='undefined'||typeof window.addEventListener!=='function')return;
 const KDE={intro:1,map:1,area:1};
 let cv=null,klic='',vyska=0;
 const jadro=()=>{for(let n=3;n<=9;n++){const s=window['RPGSprites'+n];if(s)return s;}return null;};
 function oblastPro(scr){
  if(typeof AREAS==='undefined')return 1;
  if(scr==='area'&&typeof curArea!=='undefined'&&curArea)return curArea.id;
  if(scr==='map'){let k=0;document.querySelectorAll('#map-grid .map-node').forEach((e,i)=>{if(!e.classList.contains('locked'))k=i;});return AREAS[k]?AREAS[k].id:1;}
  return 1;
 }
 const hex=v=>{const m=/^#([0-9a-f]{6})$/i.exec(String(v).trim());return m?[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)):null;};
 const lin=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);};
 const jas=(r,g,b)=>.2126*lin(r)+.7152*lin(g)+.0722*lin(b);
 /* nejmenší ztmavení, po kterém má 97 % pozadí jas pod mezí, z níž vyjde textu barvy `text` kontrast `pomer` */
 function ztmav(g,w,h,bg,text,pomer){
  const mez=(jas(...text)+.05)/pomer-.05,d=g.getImageData(0,0,w,h).data,vz=[];
  for(let i=0,k=4*Math.max(7,Math.round(w*h/2500)|1);i<d.length;i+=k)vz.push([d[i],d[i+1],d[i+2]]);      // ~2 500 vzorků stačí; celé plátno stálo na tabletu desetiny sekundy
  const svetlych=a=>vz.reduce((k,p)=>k+(jas(p[0]*(1-a)+bg[0]*a,p[1]*(1-a)+bg[1]*a,p[2]*(1-a)+bg[2]*a)>mez?1:0),0)>vz.length*.03;
  let a=.3;
  if(svetlych(a)){let b=.94;for(let i=0;i<5;i++){const s=(a+b)/2;if(svetlych(s))a=s;else b=s;}a=b;}      // půlení intervalu
  g.globalAlpha=a;g.fillStyle='rgb('+bg+')';g.fillRect(0,0,w,h);g.globalAlpha=1;
 }
 const ukaz=()=>{cv.style.display='block';document.documentElement.classList.add('svet');};
 const schovej=()=>{if(cv)cv.style.display='none';document.documentElement.classList.remove('svet');};
 function kresli(){
  const a=document.querySelector('.screen.active'),scr=a?a.id.slice(2):'',sp=jadro();
  if(scr==='map')predkresliBosse();
  if(!(scr in KDE)||!sp||typeof sp.krajina!=='function'||document.querySelector('canvas[data-tema]')){schovej();return;}
  const st=getComputedStyle(document.documentElement),barva=n=>hex(st.getPropertyValue(n)),bg=barva('--bg'),text=barva(scr==='intro'?'--gold':'--muted');
  if(!bg||!text){schovej();return;}
  const d=window.devicePixelRatio||1,bod=Math.max(1,Math.round((innerWidth<600?3:4)*d))/d,w=innerWidth,h=innerHeight,ob=oblastPro(scr);
  const k=[scr==='intro'?'u':'m',ob,w,bod].join('|');
  if(cv&&k===klic&&h<=vyska+60&&h>vyska-90){ukaz();return;}   // lišta prohlížeče na telefonu se schovává: kvůli pár desítkám px se nekreslí znovu
  if(!cv){cv=document.createElement('canvas');cv.id='svet-pozadi';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);}
  const hh=innerWidth<600?h+60:h;
  if(!sp.krajina(cv,w,hh,ob,bod,Math.max(2,hh/290))){schovej();klic='';return;}
  ztmav(cv.getContext('2d'),cv.width,cv.height,bg,text,scr==='intro'?3.1:3.4);      // přímo na krajině leží jen velký zlatý název úvodu; lišta, poznámka a podtitulek mají vlastní podklad
  cv.style.cssText='position:fixed;left:0;bottom:0;width:'+cv.width*bod+'px;height:'+cv.height*bod+'px;z-index:-1;pointer-events:none;image-rendering:pixelated;display:block';
  klic=k;vyska=h;ukaz();
 }
 let ceka=0;const naplanuj=()=>{if(!ceka)ceka=requestAnimationFrame(()=>{ceka=0;try{kresli();}catch(e){schovej();}});};
 function start(){
  naplanuj();
  const mo=new MutationObserver(naplanuj);
  document.querySelectorAll('.screen').forEach(e=>mo.observe(e,{attributes:true,attributeFilter:['class']}));
  const mg=document.getElementById('map-grid');if(mg)mo.observe(mg,{childList:true});
  const at=document.getElementById('area-title-sm');if(at)mo.observe(at,{childList:true,characterData:true,subtree:true});
  mo.observe(document.body,{childList:true});          // téma z obchodu si přidá nebo odebere vlastní plátno
  window.addEventListener('resize',naplanuj);
 }
 if(document.readyState==='complete')start();else window.addEventListener('load',start);
})();

/* Obrázek oblasti (21. 12. 2026): barevný z `rpg-ikony.js` podle ročníku hry a čísla oblasti; bez modulu stará pixelová ikona.
   `ar.icon` je jen NÁZEV ikony („pine“) — do stránky se nikdy nevypisuje přímo (panel „Dnes k oživení“ ho dřív ukazoval jako slovo). */
function ikonaOblasti(ar,px){return obrazHry(window.RPGIkony,ar,px,ar&&ar.icon);}
/* Obrázek artefaktu = odměny za oblast (24. 12. 2026, `rpg-artefakty.js`); bez modulu nebo bez kresby stará pixelová ikona. */
function obrazArtefaktu(ar,px){return obrazHry(window.RPGArtefakty,ar,px,ar&&ar.art&&ar.art.ic);}
/* Obrázek odznaku (25. 12. 2026, `rpg-odznaky.js`): barevný medailon, zamčený v šedé se zámkem. Toast umí i hlášku, která odznak není
   (odměna za souboj nemá `id`), a stránka bez modulu — obojí dostane starou pixelovou ikonu. Životní úspěchy mají v `ic` emoji
   („📚“), pro které `RPGIcons` nic nemá: hláška proto do 25. 12. 2026 vyjížděla bez obrázku. Emoji se vypíše, NÁZEV ikony nikdy. */
function obrazOdznaku(a,mam,px){
 return window.RPGOdznaky&&a&&a.id&&RPGOdznaky.obraz(a.id,rocnikHry(),mam,px)||(typeof RPGIcons!=='undefined'?RPGIcons.svg(mam?a.ic:'lock',24):'')||(mam&&a&&/^[^\x00-\x7f]/.test(a.ic||'')?a.ic:'');
}
function rocnikHry(){return (String(typeof SAVE_KEY==='undefined'?'':SAVE_KEY).match(/^RPG_MAT_(\d)$/)||[])[1];}
function obrazHry(sada,ar,px,ikona){
 const g=rocnikHry();
 if(g&&ar&&sada&&sada.has(g,ar.id))return sada.svg(g,ar.id,px);
 return typeof RPGIcons!=='undefined'&&ikona?RPGIcons.svg(ikona,px):'';
}
/* Okno „OBLAST SPLNĚNA!“. První argument je hotový obrázek (řetězec z `obrazArtefaktu`), ne název ikony: do 24. 12. 2026 měla každá
   ze sedmi her vlastní kopii s `textContent=ic` a dítě po dokončení oblasti vidělo přes půl okna slovo „egg“, „map“ nebo „key“. */
function showModal(obrazek,title,txt){
 document.getElementById('modal-ic').innerHTML=obrazek;
 document.getElementById('modal-title').textContent=title;
 document.getElementById('modal-txt').textContent=txt;
 document.getElementById('modal').classList.add('show');
}

/* ═══ Hrdina na mapě (11. 12. 2026) ═══════════════════════════════════════════
   Mapa her neměla žádného hrdinu (0 plátének, naměřeno na 9. ročníku) a na široké obrazovce zůstávala pod dlaždicemi oblastí a vpravo pod
   tlačítky prázdná plocha. `mapaHrdina()` (volá ji na konci `renderMap()` každá hra) postaví KARTU HRDINY — podium se zapnutým skinem,
   rámem a aurou jako v profilu (`RPGKosmetika.podium`), jméno v barvě z obchodu, titul a úroveň — a MINI HRDINU (poprsí, 18 řádků sprite
   v měřítku 2×) do horní lišty. Která z obou podob je vidět, řeší jen CSS (`rpg-siroke.css`): karta od 900 px na šířku a od výšky
   640 px (jinak by se tlačítka nevešla), mini hrdina od 600 px výš všude tam, kde karta není; na telefonu (< 600 px) nic — horní lišta
   je tam už bez něj těsná (u 5. ročníku na 360 px by s ním vyrostla ze 71 na 155 px a LV/XP by se zalomilo na 19 px širokém sloupci;
   naměřeno). Bez modulu rámů se přidá
   jen mini hrdina, bez sprite modulu nic (mapa zůstane jako dřív). Obě části jsou čistá dekorace (duplikují jméno a úroveň z horní
   lišty), proto `aria-hidden`. Jména a tituly jdou do stránky jen přes `textContent`. tests/KONTROLY.md D54. */
(function(){
 function sprite(){
  const n=(location.pathname.match(/rpg-mat-(\d)/)||[])[1];
  const sp=n&&window['RPGSprites'+n];
  return sp&&typeof sp.drawHeroOn==='function'?sp:null;
 }
 function el(tag,cls,id){const e=document.createElement(tag);if(cls)e.className=cls;if(id)e.id=id;return e;}
 window.mapaHrdina=function mapaHrdina(){
  const wrap=document.querySelector('#s-map .wrap');
  const xp=wrap&&wrap.querySelector('.map-xppanel');
  const hrac=typeof S!=='undefined'&&S?S:null;
  const sp=sprite(),K=window.RPGKosmetika,W=window.RPGWallet;
  if(!xp||!hrac||!sp)return;
  const nm=document.getElementById('map-name');
  /* mini hrdina před jménem v horní liště (na úzké obrazovce; na široké ho schová CSS) */
  let mini=document.getElementById('map-mini');
  /* HD: bitmapa mini hrdiny v bodech displeje (kx×), CSS 40 × 36 px; mimo HD jako dřív */
  const mkx=typeof sp.hdKX==='function'&&typeof sp.drawHeroPx==='function'?Math.max(1,Number(sp.hdKX())||1):1;
  if(!mini){mini=el('canvas','map-mini','map-mini');mini.setAttribute('aria-hidden','true');}
  if(mini.width!==Math.round(40*mkx)){mini.width=Math.round(40*mkx);mini.height=Math.round(36*mkx);if(mkx>1){mini.style.width='40px';mini.style.height='36px';}}
  if(nm&&nm.parentNode&&mini.parentNode!==nm.parentNode)nm.parentNode.insertBefore(mini,nm);
  /* Poprsí = prvních 18 řádků SILUETY. `drawHeroOn` kotví sprite k chodidlům 24řádkového výřezu a silueta je o 4 řádky vyšší, takže při y = 0
     se uřízla hlava (horní řádek plátna byl celý nakreslený); o kolik řádků vyčnívá, ví RPGKosmetika.heroView (4 pro všech sedm her). */
  try{const x=mini.getContext('2d'),v=K&&typeof K.heroView==='function'?K.heroView(sp):null,up=v&&v.up>=0?v.up:4;x.clearRect(0,0,mini.width,mini.height);x.imageSmoothingEnabled=false;if(mkx>1)sp.drawHeroPx(x,0,up*2,2,0,false,mkx,undefined,true);else sp.drawHeroOn(x,0,up*2,2,0,false);}catch(e){}
  if(!K||typeof K.podium!=='function')return;
  /* karta hrdiny před panelem zkušeností (na široké obrazovce první místo pravého sloupce) */
  let karta=document.getElementById('map-hrdina');
  if(!karta){
   karta=el('div','panel map-hrdina','map-hrdina');karta.setAttribute('aria-hidden','true');
   const pod=el('div','mh-pod'),cv=el('canvas','','map-hrdina-cv');pod.appendChild(cv);
   const txt=el('div','mh-txt');txt.append(el('div','mh-jmeno'),el('div','mh-titul'),el('div','mh-lv'));
   karta.append(pod,txt);
   wrap.insertBefore(karta,xp);
  }
  /* jméno v barvě z obchodu: třídu `nm-*` nastavuje applyCosmetics() hry na #map-name, tady se jen opíše */
  const jm=karta.querySelector('.mh-jmeno');
  jm.textContent=String(hrac.name||'');
  jm.className='mh-jmeno '+(nm?[...nm.classList].filter(c=>/^nm-[a-z-]+$/.test(c)).join(' '):'');
  /* titul z obchodu (když žádný není zapnutý, řádek se nezobrazí — nic se nevymýšlí) */
  let titul='';
  try{const it=W&&W.activeId&&W.itemById&&W.itemById(W.activeId('title'));if(it&&it.name)titul=String(it.name);}catch(e){}
  const ti=karta.querySelector('.mh-titul');
  ti.textContent=titul;ti.style.display=titul?'':'none';
  karta.querySelector('.mh-lv').textContent='LV '+Math.max(1,Math.min(9999,Math.floor(Number(hrac.level))||1));
  /* hrdina na podiu: skin už nastavila hra (applyCosmetics), rám a aura se berou ze zapnutého rámu */
  let ram=null;try{ram=W&&W.activeId?W.activeId('border'):null;}catch(e){}
  K.podium(karta.querySelector('canvas'),ram&&K.has(ram)?ram:null);
 };
})();

/* ═══ Živý souboj: odměny ze serveru, hodnost a profil (fáze 30) ═══
   Odměnu počítá a vydává server (claim_battle_rewards): jednou za souboj, i když hráč
   zavřel stránku nebo hrál z hubu. Hra ji jen připíše své postavě. Bez nasazené fáze
   vrací bojOdmena null a rpg-battle-ui dá odměnu po starém (onResult v rpg-mat-N). */
const BOJ_HODNOSTI=[
 {od:0,nm:'Nováček'},{od:2000,nm:'Bojovník'},{od:8000,nm:'Veterán'},
 {od:20000,nm:'Elitní bojovník'},{od:45000,nm:'Mistr arény'},{od:100000,nm:'Legenda arény'}];
function bojHodnost(body){
 let b=Math.floor(Number(body));if(!isFinite(b)||b<0)b=0;
 let i=0;while(i+1<BOJ_HODNOSTI.length&&b>=BOJ_HODNOSTI[i+1].od)i++;
 const dalsi=BOJ_HODNOSTI[i+1]||null,od=BOJ_HODNOSTI[i].od;
 return{i:i,nm:BOJ_HODNOSTI[i].nm,od:od,dalsi:dalsi,body:b,pct:dalsi?Math.min(100,Math.floor(100*(b-od)/(dalsi.od-od))):100};
}
function _bojCislo(v,max){v=Math.floor(Number(v));return isFinite(v)?Math.max(0,Math.min(max,v)):0;}
/* Použije odpověď serveru na postavu této hry. Čísla ze serveru se ořežou (|0 nestačí). */
function bojPouzij(res,o){
 o=o||{};
 if(!res||typeof res!=='object')return null;
 const rw=Array.isArray(res.rewards)?res.rewards:[];
 const st=(res.stats&&typeof res.stats==='object')?res.stats:null;
 let xp=0,kr=0;const platne=[];
 rw.forEach(r=>{
  if(!r||typeof r!=='object')return;
  const x=_bojCislo(r.xp,300),k=_bojCislo(r.credits,100);
  if(x<=0)return;            // solo / krátký souboj / málo odpovědí: server nedal nic
  xp+=x;kr+=k;platne.push(r);
 });
 xp=Math.min(xp,180);         // server vydá nejvýš 180 XP najednou (strop jednoho zápisu savu je +200)
 if(xp>0){
  const pred=Math.floor(S.xp/100)+1;
  S.xp+=xp;
  const po=Math.floor(S.xp/100)+1;
  if(po>pred){S.level=po;if(typeof levelUpBurst==='function')setTimeout(()=>levelUpBurst(po),650);}
 }
 if(kr>0&&typeof earnCredits==='function')earnCredits(kr);
 platne.forEach(r=>evalAch({battleResult:{rank:_bojCislo(r.rank,999),total:_bojCislo(r.total,999),correct:_bojCislo(r.correct,999),q_count:_bojCislo(r.q_count,999)}}));
 if(st){
  evalAch({battleStats:{played:_bojCislo(st.played,1e6),wins:_bojCislo(st.wins,1e6),team_wins:_bojCislo(st.team_wins,1e6),streak:_bojCislo(st.streak,1e6)}});
  wMax('battleWins',_bojCislo(st.wins,1e5));
 }
 if(xp>0||kr>0)saveS();
 if(o.toast&&(xp>0||kr>0)&&typeof achToast==='function')achToast({ic:'swords',nm:'Odměna za souboj',desc:'+'+xp+' XP · +'+kr+' kr'});
 return{xp:xp,kr:kr,n:platne.length};
}
let _bojBezi=false,_bojCas=0;
/* Vyzvedne odměny. Promise: objekt = vyzvednuto, null = server odměny nemá (po starém),
   false = přeskočeno (už běží / nedávno / chyba sítě). {force:true} = hned po souboji. */
function bojOdmena(o){
 o=o||{};
 const C=(typeof RPGCloud!=='undefined')?RPGCloud:null;
 if(!C||typeof C.claimBattleRewards!=='function'||!C.currentUser||!C.currentUser())return Promise.resolve(null);
 if(_bojBezi)return Promise.resolve(false);
 const ted=Date.now();
 if(!o.force&&ted-_bojCas<60000)return Promise.resolve(false);
 _bojBezi=true;_bojCas=ted;
 return C.claimBattleRewards().then(res=>{
  _bojBezi=false;
  if(res===null)return null;
  if(!res)return false;
  bojPouzij(res,{toast:!o.force});
  return res;
 },()=>{_bojBezi=false;return false;});
}
/* Panel „Živé souboje“ v profilu: hodnost z bodů, ukazatel k další hodnosti a souhrn.
   3.–5. ročník panel v HTML nemá, vloží se před NASTAVENÍ. */
function bojProfil(){
 let p=document.getElementById('pr-battle');
 if(!p){
  const rm=document.getElementById('pr-rm'),ref=rm&&rm.closest&&rm.closest('.panel');
  if(!ref||!ref.parentNode)return Promise.resolve();
  p=document.createElement('div');p.className='panel';p.id='pr-battle';p.style.display='none';
  p.innerHTML='<div style="font-family:var(--px);font-weight:700;font-size:12px;color:var(--muted);margin-bottom:10px;letter-spacing:1px">— ŽIVÉ SOUBOJE —</div><div id="pr-battle-inner"></div>';
  ref.parentNode.insertBefore(p,ref);
 }
 const inner=document.getElementById('pr-battle-inner');
 if(!inner)return Promise.resolve();
 p.style.display='none';
 const C=(typeof RPGCloud!=='undefined')?RPGCloud:null;
 if(!C||typeof C.battleProfile!=='function'||!C.currentUser||!C.currentUser())return Promise.resolve();
 // bez nasazené fáze 30 zůstává dřívější souhrn (battle_stats_me), jen bez hodnosti
 return C.battleProfile().then(st=>st||(typeof C.battleStatsMe==='function'?C.battleStatsMe(SAVE_KEY):null)).then(st=>{
  if(!st||!_bojCislo(st.played,1e6)){return;}
  const pl=_bojCislo(st.played,1e6),wi=_bojCislo(st.wins,1e6),tw=_bojCislo(st.team_wins,1e6),
   bo=_bojCislo(st.points,1e9),be=_bojCislo(st.best,1e9),sr=_bojCislo(st.streak,1e6),
   ok=_bojCislo(st.correct,1e9),zl=_bojCislo(st.wrong,1e9),h=bojHodnost(bo),
   acc=(ok+zl)?Math.round(100*ok/(ok+zl)):0,cs=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
  inner.innerHTML=
   '<div style="font-family:var(--read,\'Lexend\',sans-serif);font-size:14px">'+
   (st.points!=null?
   '<div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:6px"><span class="bic" data-ic="swords"></span>'+
   '<b style="font-size:17px;color:var(--gold)">'+esc2(h.nm)+'</b><span style="color:var(--muted);font-size:13px">'+cs(bo)+' '+skl(bo,'bod','body','bodů')+'</span></div>'+
   '<div class="boj-bar" role="img" aria-label="Postup k další hodnosti: '+h.pct+' %" style="height:10px;background:var(--panel2,#16203b);border-radius:5px;overflow:hidden;margin-bottom:4px"><i style="display:block;height:100%;width:'+h.pct+'%;background:var(--gold)"></i></div>'+
   '<div style="color:var(--muted);font-size:12px;margin-bottom:10px">'+(h.dalsi?'Do hodnosti „'+esc2(h.dalsi.nm)+'“ ti chybí '+cs(Math.max(0,h.dalsi.od-bo))+' '+skl(h.dalsi.od-bo,'bod','body','bodů')+'.':'Nejvyšší hodnost — gratulujeme!')+'</div>':'')+
   '<div style="display:flex;gap:6px 16px;flex-wrap:wrap">'+
   '<span><b>'+pl+'</b> '+skl(pl,'souboj','souboje','soubojů')+'</span><span>🥇 <b>'+wi+'</b> '+skl(wi,'výhra','výhry','výher')+'</span>'+(tw?'<span>🛡 <b>'+tw+'</b> '+skl(tw,'týmová výhra','týmové výhry','týmových výher')+'</span>':'')+
   '<span>✓ <b>'+acc+' %</b> správně</span>'+(st.points!=null?'<span>nejlepší <b>'+cs(be)+'</b> b.</span>':'')+(sr>=2?'<span>🔥 série <b>'+sr+'</b></span>':'')+
   '</div></div>';
  p.style.display='';
  fillIcons(inner);
 },()=>{});
}

/* Samooprava kreseb bossů (R-046): svět ročníku si je bere při svém načtení, takže když se soubor nenačetl (např. 404 v mezipaměti),
   donačte se malíř, kresby a po nich znovu svět. Do té doby drží boj emoji protivníka. Volá ji každá hra 1 s po načtení. */
function doplnKresbyBossu(g){
 if(window.RPGBossove&&RPGBossove.sada(g))return;
 const dalsi=f=>{if(!f.length)return;const s=document.createElement('script');s.src='./'+f[0]+'?cb='+Date.now();s.onload=()=>dalsi(f.slice(1));document.head.appendChild(s);};
 dalsi(['rpg-bossove.js','rpg-bossove-'+g+'.js','rpg-sprites-'+g+'.js']);
}
