/* ══════════════════════════════════════════════════════════════════
   Test FÁZE 21 — konzole PŘIJÍMAČKY (Playwright, mock Supabase).
   Učitel vybere třídu → pz_class_readiness → řádky připravenosti (jméno,
   %, počet testů), XSS ve jméně escapováno, prázdný stav.
   Bez vybrané třídy (FÁZE 34, 21. 12. 2026) seznam VŠECH žáků přes
   pz_all_readiness: kdo počítá nahoře i se třídou, kdo se jen přihlásil pod
   sbaleným řádkem. Bez fáze 34 se seznam složí z tříd a napíše, že v něm
   chybí žáci bez třídy. Pomalá odpověď na starší výběr novější nepřepíše.
   Sabotáže (4): zdroj konzole se mění jen při podání serverem.
   ══════════════════════════════════════════════════════════════════ */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PORT = 18493;
const BASE = `http://localhost:${PORT}`;
const CHROMIUM = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';

let pass = 0, fail = 0;
function ok(name, cond, d='') { if (cond){console.log('  ✅ '+name);pass++;} else {console.log('  ❌ '+name+(d?' — '+d:''));fail++;} }

function mockScript(scenario) {
  return `(function(){
    const S = ${JSON.stringify(scenario)};
    const db = { roles:S.roles||[], saves:S.saves||[], classes:S.classes||[], class_members:S.class_members||[] };
    window.__rpcCalls = [];
    function mkClient(){
      function q(table){
        let single=false, filters=[];
        function rows(){ let r=(db[table]||[]).slice(); filters.forEach(([c,v])=>{r=r.filter(x=>String(x[c])===String(v));}); return r; }
        function resolve(){ const r=rows(); return Promise.resolve({data: single?(r[0]||null):r, error:null}); }
        const b={ select(){return b;}, insert(){return b;}, upsert(){return b;}, update(){return b;}, delete(){return b;},
          eq(c,v){filters.push([c,v]);return b;}, order(){return b;}, limit(){return b;}, range(){return b;}, is(){return b;}, in(){return b;},
          maybeSingle(){single=true;return resolve();}, single(){single=true;return resolve();},
          then(res,rej){return resolve().then(res,rej);} };
        return b;
      }
      return {
        auth:{ getSession:async()=>({data:{session:S.session||null}}), onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}), signInWithOAuth:async()=>{}, signOut:async()=>{} },
        from:q,
        rpc:async(fn,args)=>{
          window.__rpcCalls.push({fn,args});
          if(fn==='pz_class_readiness'){ if(window.__zdrzTridu) await new Promise(r=>setTimeout(r,window.__zdrzTridu)); const po=S.podleTrid; return {data:po?(po[args.p_class]||[]):(S.readiness||[]), error:null}; }
          if(fn==='pz_all_readiness'){ return S.vsichni?{data:S.vsichni,error:null}:{data:null,error:{message:'Could not find the function public.pz_all_readiness'}}; }
          if(fn==='staff_emails'){ return {data:(S.roles||[]).map(r=>({email:r.email})),error:null}; }
          return {data:[],error:null};
        }
      };
    }
    window.supabase = { createClient:()=>mkClient() };
  })();`;
}

let PREPIS=null;   // sabotáž: přepis rpg-ucitel.html při podání
function startServer() {
  const mime={html:'text/html',js:'application/javascript',css:'text/css',svg:'image/svg+xml'};
  const srv=http.createServer((req,res)=>{ let p=req.url.split('?')[0]; if(p==='/')p='/index.html';
    const fp=path.normalize(path.join(ROOT,p));
    if(!fp.startsWith(ROOT+path.sep)){res.writeHead(403);res.end('forbidden');return;}
    try{let buf=fs.readFileSync(fp);if(PREPIS&&/rpg-ucitel\.html$/.test(p))buf=PREPIS(String(buf));res.writeHead(200,{'Content-Type':mime[p.split('.').pop()]||'application/octet-stream'});res.end(buf);}
    catch{res.writeHead(404);res.end('nf');} });
  return new Promise(r=>srv.listen(PORT,()=>r(srv)));
}

async function run() {
  console.log('\n── Fáze 21: konzole PŘIJÍMAČKY ──\n');
  const srv = await startServer();
  const browser = await chromium.launch({ headless:true, executablePath:CHROMIUM });
  const errors = [];
  try {
    const admin='vojtech.konopa@husovaliberec.cz';
    const scenario = {
      roles: [{ email: admin, role:'superadmin' }],
      session: { user:{ id:'u-admin', email:admin, user_metadata:{full_name:'Vojta'} } },
      classes: [{ id:'cls-9b', name:'9.B', section:'B', cohort_start_year:null, archived:false }],
      class_members: [{ class_id:'cls-9b', user_id:'u1' }, { class_id:'cls-9b', user_id:'u2' }],
      readiness: [
        { user_id:'u1', display_name:'Anička', readiness:82, attempts:3, updated_at:'2026-07-26T10:00:00Z' },
        { user_id:'u2', display_name:'<img src=x onerror="window.__xss=3">', readiness:40, attempts:1, updated_at:null },
      ],
    };
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    page.on('pageerror', e=>errors.push(e.message));
    page.on('dialog', d=>d.accept());
    await page.addInitScript(mockScript(scenario));
    await page.goto(`${BASE}/projects/rpg-ucitel.html`, { waitUntil:'load' });
    await page.waitForFunction(()=>!document.getElementById('console').classList.contains('hidden'), null, {timeout:8000});

    // ── záložka PŘIJÍMAČKY ──
    await page.click('[data-tab="prijimacky"]');
    await page.waitForFunction(()=>!document.getElementById('t-prijimacky').classList.contains('hidden'), null, {timeout:4000});
    ok('záložka PŘIJÍMAČKY se otevře', true);

    // select tříd naplněn
    await page.waitForFunction(()=>document.querySelectorAll('#pz-class option').length>=2, null, {timeout:4000});
    ok('select tříd naplněn', await page.evaluate(()=>document.querySelectorAll('#pz-class option').length)>=2);

    // před výběrem: seznam všech žáků (bez fáze 34 složený z tříd)
    await page.waitForFunction(()=>document.querySelectorAll('#pz-wrap .pz-radek').length===2, null, {timeout:4000});
    ok('bez vybrané třídy je hned vidět seznam žáků, ne výzva k výběru', !/Vyber třídu/.test(await page.evaluate(()=>document.getElementById('pz-wrap').textContent)));

    // vyber třídu → připravenost
    await page.selectOption('#pz-class','cls-9b');
    await page.waitForFunction(()=>window.__rpcCalls.some(c=>c.fn==='pz_class_readiness'), null, {timeout:4000});
    await page.waitForFunction(()=>/Anička/.test(document.getElementById('pz-wrap').textContent), null, {timeout:4000});
    await page.waitForFunction(()=>!/9\.B|bez třídy/.test(document.getElementById('pz-wrap').textContent), null, {timeout:4000});
    const called = await page.evaluate(()=>window.__rpcCalls.filter(c=>c.fn==='pz_class_readiness').pop());
    ok('pz_class_readiness volán se správnou třídou', called && called.args.p_class==='cls-9b', JSON.stringify(called&&called.args));

    const txt = await page.evaluate(()=>document.getElementById('pz-wrap').textContent);
    ok('řádek žáka: jméno + %', /Anička/.test(txt) && /82 %/.test(txt), txt.slice(0,80));
    ok('řádek žáka: počet testů', /3× test/.test(txt), txt.slice(0,120));
    ok('druhý žák s 40 %', /40 %/.test(txt));

    // XSS ve jméně žáka se nespustí
    ok('XSS ve jméně žáka neprovedeno', !(await page.evaluate(()=>window.__xss)));

    // prázdný výběr → zase všichni
    await page.selectOption('#pz-class','');
    await page.waitForFunction(()=>/Přijímačky vyplňuje/.test(document.getElementById('pz-wrap').textContent), null, {timeout:4000});
    ok('návrat na „Všichni žáci“ ukáže seznam všech', true);
    await ctx.close();

    // ── všichni žáci (fáze 34) ──
    const v=[
      { user_id:'u1', display_name:'Anička', readiness:82, attempts:3, tasks:16, diag:false, updated_at:null },
      { user_id:'u5', display_name:'Bez Třídy', readiness:12, attempts:0, tasks:1, diag:false, updated_at:null },
      { user_id:'u6', display_name:'Jen Diagnostika', readiness:0, attempts:0, tasks:0, diag:true, updated_at:null },
      { user_id:'u7', display_name:'<img src=x onerror="window.__xss=4">', readiness:'1e9', attempts:'x', tasks:'<b>', diag:null, updated_at:null },
      { user_id:'u3', display_name:'Jen Přihlášený', readiness:0, attempts:0, tasks:0, diag:false, updated_at:null }];
    const dveTridy={ roles:scenario.roles, session:scenario.session,
      classes:[...scenario.classes,{ id:'cls-9c', name:'9.C', section:'C', cohort_start_year:null, archived:false },{ id:'cls-old', name:'9.X', section:'X', cohort_start_year:null, archived:true }],
      class_members:[{class_id:'cls-9b',user_id:'u1'},{class_id:'cls-9c',user_id:'u2'},{class_id:'cls-9c',user_id:'u-admin'},{class_id:'cls-old',user_id:'u5'}],
      saves:[{ user_id:'u-admin', game:'RPG_MAT_9', email:admin, full_name:'Vojta', name:'V', data:{}, updated_at:null }] };
    const otevri=async sc=>{
      const c=await browser.newContext(), pg=await c.newPage(); pg.on('pageerror', e=>errors.push(e.message));
      await pg.addInitScript(mockScript(sc)); await pg.goto(`${BASE}/projects/rpg-ucitel.html`, { waitUntil:'load' });
      await pg.waitForFunction(()=>!document.getElementById('console').classList.contains('hidden'), null, {timeout:8000});
      await pg.waitForFunction(n=>typeof CLASSES!=='undefined'&&CLASSES.length===n, sc.classes.length, {timeout:8000});
      await pg.click('[data-tab="prijimacky"]');
      await pg.waitForFunction(()=>!/Načítám/.test(document.getElementById('pz-wrap').textContent), null, {timeout:6000});
      return {c,pg};
    };
    const stav=pg=>pg.evaluate(()=>{ const w=document.getElementById('pz-wrap'),j=document.getElementById('pz-jen'),t=e=>e.textContent.replace(/\s+/g,' ').trim();
      return { hlavni:[...w.children].filter(e=>e.classList.contains('pz-radek')).map(t), jen:j?[...j.querySelectorAll('.pz-radek')].map(t):[], sbaleno:!!j&&!j.open, text:t(w), okruhy:!document.getElementById('pz-topics-box').classList.contains('hidden'), rpc:window.__rpcCalls.map(c=>c.fn) }; });
    async function casti(f){
      let o=await otevri(Object.assign({vsichni:v},dveTridy)); let s=await stav(o.pg);
      f('všichni: jeden dotaz pz_all_readiness, žádné dotazy po třídách', s.rpc.filter(x=>x==='pz_all_readiness').length===1&&!s.rpc.includes('pz_class_readiness'), s.rpc.join());
      f('všichni: nahoře čtyři, kteří něco vyřešili', s.hlavni.length===4&&/Přijímačky vyplňuje: 4/.test(s.text), JSON.stringify(s.hlavni));
      f('všichni: u žáka je třída, počet testů a úloh ve správném tvaru', /^Anička 9\.B ?82 % ?3× test ?16 úloh$/.test(s.hlavni[0]||''), s.hlavni[0]);
      f('všichni: žák jen z archivované třídy má „bez třídy“ a „1 úloha“', /^Bez Třídy bez třídy ?12 % ?0× test ?1 úloha$/.test(s.hlavni[1]||''), s.hlavni[1]);
      f('všichni: kdo prošel jen diagnostikou, je mezi počítajícími', /^Jen Diagnostika/.test(s.hlavni[2]||''), s.hlavni[2]);
      f('všichni: kdo se jen přihlásil, je pod sbaleným řádkem', s.jen.length===1&&/^Jen Přihlášený/.test(s.jen[0])&&s.sbaleno, JSON.stringify(s.jen));
      f('všichni: jméno s HTML je text a podvržená čísla nic nevloží', !(await o.pg.evaluate(()=>window.__xss))&&/onerror/.test(s.hlavni[3]||'')&&/100 %|0 %/.test(s.hlavni[3]||''), s.hlavni[3]);
      f('všichni: rozbor po okruzích je schovaný a poznámka o neúplnosti chybí', !s.okruhy&&!/chybí v něm žáci/.test(s.text));
      await o.c.close();
      o=await otevri(Object.assign({podleTrid:{ 'cls-9b':[{user_id:'u1',display_name:'Anička',readiness:20,attempts:1}], 'cls-9c':[{user_id:'u2',display_name:'Bořek',readiness:50,attempts:0},{user_id:'u1',display_name:'Anička',readiness:20,attempts:1},{user_id:'u-admin',display_name:'Vojta',readiness:99,attempts:9}], 'cls-old':[{user_id:'u8',display_name:'Archiv',readiness:9,attempts:1}] }},dveTridy)); s=await stav(o.pg);
      f('bez fáze 34: seznam z aktivních tříd, bez opakování, bez učitele, podle odhadu', s.hlavni.length===2&&/^Bořek 9\.C ?50 %/.test(s.hlavni[0])&&/^Anička 9\.B ?20 %/.test(s.hlavni[1]), JSON.stringify(s.hlavni));
      f('bez fáze 34: napíše, že chybí žáci bez třídy', /chybí v něm žáci, kteří v žádné třídě nejsou/.test(s.text));
      // pomalá odpověď třídy nesmí přepsat později vybraný seznam
      await o.c.close(); o=await otevri(Object.assign({vsichni:v,readiness:[{user_id:'u9',display_name:'Pomalá Odpověď',readiness:5,attempts:1}]},dveTridy));
      await o.pg.evaluate(()=>{ window.__zdrzTridu=500; });
      await o.pg.selectOption('#pz-class','cls-9b'); await o.pg.selectOption('#pz-class','');
      await o.pg.waitForTimeout(1100); s=await stav(o.pg);
      f('pomalá odpověď na dřívější výběr seznam nepřepíše', s.hlavni.length===4&&!/Pomalá/.test(s.text), JSON.stringify(s.hlavni));
      await o.c.close();
    }
    await casti(ok);
    ok('žádné JS chyby', errors.length===0, errors[0]||'');

    console.log('\n── Sabotáže ──');
    const ZDROJ=fs.readFileSync(path.join(ROOT,'projects','rpg-ucitel.html'),'utf8');
    for(const [jm,zm,rx] of [
      ['kdo se jen přihlásil, je mezi počítajícími', s=>s.replace('const pocitaji=rows.filter(pzPocita),jen=rows.filter(r=>!pzPocita(r));','const pocitaji=rows,jen=[];'), /nahoře čtyři/],
      ['jméno se nevkládá přes esc()', s=>s.replace("onlineDot(r.updated_at)+esc(r.display_name)+\n","onlineDot(r.updated_at)+r.display_name+\n"), /jméno s HTML/],
      ['starší odpověď přepíše novější', s=>s.replace(' if(beh!==pzBeh)return;\n',''), /pomalá odpověď/],
      ['náhradní seznam nevynechá učitele', s=>s.replace('&&!ucitele.has(r.user_id)',''), /bez učitele/]
    ]){
      const n=[]; ok('sabotáž „'+jm+'“ se aplikovala', zm(ZDROJ)!==ZDROJ);
      PREPIS=zm; try{ await casti((t,c)=>{ if(!c)n.push(t); }); }catch(e){ n.push('výjimka '+e.message.slice(0,80)); } PREPIS=null;
      ok('sabotáž „'+jm+'“ je chycena správnou kontrolou', n.some(t=>rx.test(t)), n.join(' | ')||'prošla bez nálezu');
    }
  } finally {
    await browser.close(); srv.close();
  }
  console.log('\n══════════════════════════════════════════');
  console.log('  VÝSLEDEK: '+pass+' ✅ / '+fail+' ❌');
  console.log('══════════════════════════════════════════');
  process.exit(fail?1:0);
}
run().catch(e=>{console.error(e);process.exit(1);});
