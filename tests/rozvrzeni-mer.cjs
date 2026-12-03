/* ═════════════════════════════════════════════════════════════════════
   Sdílené měřidlo rozvržení (3. 12. 2026): `window.__rozv()` vrátí seznam vad AKTIVNÍ obrazovky (nebo stránky). Používá ho
   rpg-prihlaseny-rozvrzeni (hry) a jde použít u každé stránky — vkládá se jako init skript PŘED stránkou.

   Proč vzniklo: pruh „Přihlášen: …“ (#map-cloud, vkládá ho rpg-cloud.js jen PŘIHLÁŠENÉMU) se do mřížky široké mapy nikdy nezapojil
   a rozbil ji u každého přihlášeného žáka na tabletu na šířku; testy měřily jen odhlášeného. Měří se tedy to, co vidí dítě v každém
   stavu, ne jen to, co je v HTML:
     1. vodorovné přetečení stránky;
     2. mřížky: překryv dětí, vyčnívání z kontejneru, prvek přes celou šířku musí být v pořadí DOM, dva sloupce zarovnané nahoru
        nesmí začínat v různé výšce o víc než 150 px (sloupec 1,5 : 1 se bere z grid-template-columns, ne z poloviny šířky);
     3. ovladač mimo okno vodorovně;
     4. ovladač zakrytý CIZÍM prvkem (banner náhledu, vkládaný pruh…); záměrné překryvy (modální okna, návod, toast, plovoucí
        Úkoly/Vzkazy/mazlíček — ty plují přes rolující obsah z podstaty) se nepočítají.
   ═════════════════════════════════════════════════════════════════════ */
'use strict';
const MER = `(function(){
 const ZAMER='.ach-toast,.modal,.fail-overlay,#tutorial-overlay,#levelup,#rpg-asg-btn,#rpg-notes-btn,#rpg-asg-panel,#rpg-notes-panel,#rw-sponka,#rpg-widget-mezera';
 window.__rozv=function(){
  const out=[];const vis=e=>{const c=getComputedStyle(e);return c.display!=='none'&&c.visibility!=='hidden'&&!['fixed','absolute'].includes(c.position)};
  const R=e=>e.getBoundingClientRect();
  const vPosuvu=e=>{for(let p=e.parentElement;p&&p!==document.documentElement;p=p.parentElement){const o=getComputedStyle(p).overflowX;if(o==='auto'||o==='scroll')return true}return false};   // pruh záložek na telefonu se záměrně posouvá
  const nm=e=>(e.id?'#'+e.id:e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\\s+/)[0]:''));
  const act=document.querySelector('.screen.active')||document.body;
  if(document.documentElement.scrollWidth>innerWidth+1)out.push('vodorovné přetečení '+document.documentElement.scrollWidth+' > '+innerWidth);
  for(const g of act.querySelectorAll('*')){
   const cs=getComputedStyle(g);if(cs.display!=='grid'&&cs.display!=='inline-grid')continue;if(R(g).height<2)continue;
   const ch=[...g.children].filter(e=>vis(e)&&R(e).height>1&&R(e).width>1);if(ch.length<2)continue;
   const gr=R(g);const tr=cs.gridTemplateColumns.split(' ').map(parseFloat).filter(x=>!isNaN(x));const gap=parseFloat(cs.columnGap)||0;const x0=gr.left+(parseFloat(cs.paddingLeft)||0);
   const starts=[];let acc=x0;tr.forEach(t=>{starts.push(acc);acc+=t+gap});const Wc=tr.reduce((p,c)=>p+c,0)+gap*(tr.length-1);
   const sloupec=e=>{const l=R(e).left+2;let k=0;starts.forEach((s,i)=>{if(s<=l)k=i});return k};
   const plna=e=>R(e).width>=Wc-4;
   for(const e of ch){const r=R(e);if(r.right>gr.right+2&&r.right-gr.right>2&&r.width<Wc*3)out.push('mřížka '+nm(g)+': '+nm(e)+' vyčnívá z kontejneru o '+Math.round(r.right-gr.right)+' px')}
   // 1) překryv
   for(let i=0;i<ch.length;i++)for(let j=i+1;j<ch.length;j++){const a=R(ch[i]),b=R(ch[j]);const ov=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));if(ov>40&&!(ch[i].contains(ch[j])||ch[j].contains(ch[i])))out.push('mřížka '+nm(g)+': překryv '+nm(ch[i])+' × '+nm(ch[j])+' '+Math.round(ov)+' px²')}
   // 2) prvek přes celou šířku: všechno, co je v DOM před ním, je nad ním, a co je za ním, pod ním
   ch.forEach((e,i)=>{if(!plna(e))return;const r=R(e);ch.forEach((o,j)=>{if(i===j)return;const q=R(o);
     if(j<i&&q.top>=r.bottom-3)out.push('mřížka '+nm(g)+': '+nm(o)+' (v DOM před) leží POD '+nm(e)+' přes celou šířku');
     if(j>i&&q.bottom<=r.top+3)out.push('mřížka '+nm(g)+': '+nm(o)+' (v DOM za) leží NAD '+nm(e)+' přes celou šířku')})});
   // 3) dva sloupce začínají v různé výšce o víc než 150 px (jen děti zabírající jeden sloupec)
   if(tr.length>=2){const jed=ch.filter(e=>!plna(e));const T=k=>{const v=jed.filter(e=>sloupec(e)===k).map(e=>R(e).top);return v.length?Math.min(...v):null};const t0=T(0),t1=T(1);
    if(t0!=null&&t1!=null&&Math.abs(t0-t1)>150&&!['center','end','flex-end','baseline'].includes(cs.alignItems)&&!jed.some(e=>getComputedStyle(e).position==='sticky'))out.push('mřížka '+nm(g)+': sloupce začínají v různé výšce (vlevo '+Math.round(t0)+', vpravo '+Math.round(t1)+')')}
  }
  // 4) ovladače: mimo okno vodorovně / zakryté
  for(const e of act.querySelectorAll('button,a[href],input,select')){const c=getComputedStyle(e);if(c.display==='none'||c.visibility==='hidden'||e.disabled)continue;const r=R(e);if(r.width<2||r.height<2)continue;
   if((r.left<-1||r.right>innerWidth+1)&&!vPosuvu(e))out.push('ovladač '+nm(e)+' „'+(e.textContent||e.value||'').trim().slice(0,16)+'“ mimo okno vodorovně ('+Math.round(r.left)+'–'+Math.round(r.right)+')')}
  for(const e of act.querySelectorAll('button,a[href],input,select')){const c=getComputedStyle(e);if(c.display==='none'||c.visibility==='hidden'||e.disabled)continue;const r=R(e);if(r.width<2||r.height<2)continue;
   const cx=Math.min(Math.max(r.left+r.width/2,0),innerWidth-1),cy=r.top+r.height/2;if(cy<0||cy>innerHeight)continue;const t=document.elementFromPoint(cx,cy);
   if(t&&!e.contains(t)&&!t.contains(e)&&!act.contains(t)&&!t.closest(ZAMER))out.push('ovladač '+nm(e)+' „'+(e.textContent||e.value||'').trim().slice(0,16)+'“ zakrývá '+nm(t))}
  return out};
})();`;
module.exports = { MER };
