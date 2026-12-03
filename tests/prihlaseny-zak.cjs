/* ═════════════════════════════════════════════════════════════════════
   Sdílená napodobenina PŘIHLÁŠENÉHO žáka RPG her (3. 12. 2026): Supabase bez sítě, session přihlášeného žáka, jeden vzkaz, jedno zadání
   úkolu a žebříček třídy o 14 řádcích (aby byly vidět i panely, které odhlášený žák nemá). Vkládá se jako init skript PŘED stránkou;
   hra se čte z `window.__HRA`, postava se předem uloží do úložiště zařízení (`uloz`) a vlastník zařízení je ten samý účet,
   takže hra rovnou skočí na mapu. Autor: Vojtěch Konopa.
   ═════════════════════════════════════════════════════════════════════ */
'use strict';
const POSTAVA = { name: 'TESTER', xp: 665, level: 7, attrs: { calc: 5, geo: 5, anal: 5, craft: 5 }, done: { '1-1-0': true, '1-1-1': true, '1-1-2': true }, errs: { '1-1': 4, '1-2': 3 }, inv: [], teacherUnlocked: [], tutorialDone: true };

const MOCK = `(function () {
  const U = { id: 'u1', email: 'zak@husovaliberec.cz', user_metadata: { full_name: 'Rozálie Harcubová' } };
  const POST = ${JSON.stringify(POSTAVA)};
  const NOTES = [{ id: 1, author_name: 'Učitel', body: 'Skvělá práce!', created_at: '2026-10-06T10:00:00Z', read_at: null }];
  const ASG = [{ id: 'a1', game: window.__HRA, mission_id: '2-3', due_date: '2026-10-20', class_name: 'Třída' }];
  const LB = Array.from({ length: 14 }, (_, i) => ({ display_name: i === 6 ? 'Rozálie' : 'Spolužák ' + (i + 1), xp: 1300 - 80 * i, lvl: 14 - i, is_me: i === 6 }));
  function from(t) {
    let single = false;
    const b = { select() { return b; }, eq() { return b; }, is() { return b; }, order() { return b; }, limit() { return b; }, in() { return b; },
      insert() { return b; }, update() { return b; }, delete() { return b; }, upsert() { return Promise.resolve({ data: null, error: null }); },
      maybeSingle() { single = true; return b; }, single() { single = true; return b; },
      then(res, rej) { const data = t === 'notes' ? NOTES : (t === 'saves' && single ? { data: POST } : (single ? null : [])); return Promise.resolve({ data, error: null }).then(res, rej); } };
    return b;
  }
  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: { user: U, access_token: 't' } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signInWithOAuth: async () => {}, signOut: async () => ({ error: null }) },
    from, rpc: async fn => ({ data: fn === 'my_assignments' ? ASG : (fn === 'leaderboard' ? LB : []), error: null })
  }) };
})();`;

/* Postava a vlastník zařízení se uloží na prázdné stránce STEJNÉHO původu (404 by nemělo localStorage). */
async function uloz(pg, base, g) {
  await pg.goto(base + '/__prazdna');
  await pg.evaluate(([k, p]) => { localStorage.clear(); localStorage.setItem('RPG_CLOUD_OWNER', 'u1'); localStorage.setItem(k, JSON.stringify(p)); }, ['RPG_MAT_' + g, POSTAVA]);
}
module.exports = { MOCK, POSTAVA, uloz };
