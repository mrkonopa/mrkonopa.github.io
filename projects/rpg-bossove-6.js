/* RPG Matematika 6 (Vesmírná expedice) — 21 bossů, každá mise má svého protivníka (23. 12. 2026).
   Malíř a zásady: `rpg-bossove.js`. */
(function () {
  'use strict';
  if (!window.RPGBossove) return;
  const { zr, krystal, znak } = window.RPGBossove;

  /* cípy kolem středu: n cípů, vnější poloměr R, vnitřní r, natočení (0 = cíp nahoru) */
  const cipy = (cx, cy, R, r, n, rot) => Array.from({ length: 2 * n }, (_, i) => {
    const u = (rot || 0) - Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; return [cx + Math.cos(u) * q, cy + Math.sin(u) * q];
  });
  /* ozubené kolo: disk se zuby, volitelně s dírou */
  const kolo = (g, cx, cy, r, n, rot, [barva, svetlo, stin], dira) => g.cast(l => {
    for (let i = 0; i < n; i++) { const u = rot + i * 2 * Math.PI / n, x = cx + Math.cos(u) * (r + 1), y = cy + Math.sin(u) * (r + 1); l.el(x, y, 2, 2, barva); }
    l.el(cx, cy, r, r, barva); if (dira) l.el(cx, cy, dira, dira, '.');
  }, { [barva]: [svetlo, stin] });
  /* jiskra o čtyřech cípech (5 × 5) */
  const jiskra = (g, x, y, c) => g.cast(l => l.px(x - 2, y - 2, ['..#..', '..#..', '#####', '..#..', '..#..'].map(r => r.replace(/#/g, c))));
  /* bedna / krychle: čelo, horní a pravá stěna */
  const krychle = (g, x, y, n, [celo, horni, bok]) => { const q = Math.round(n / 3);
    g.cast(l => l.poly([[x, y], [x + q, y - q], [x + n + q, y - q], [x + n, y]], horni).poly([[x + n, y], [x + n + q, y - q], [x + n + q, y + n - q], [x + n, y + n]], bok).box(x, y, x + n - 1, y + n - 1, celo));
    g.line([[x, y], [x + n - 1, y]], 'K').line([[x + n, y], [x + n, y + n - 1]], 'K'); };

  window.RPGBossove.pridej(6, {
    '1-1': {   // PALUBNÍ ROBOT
      pal: {A:'#dfe8f6',h:'#ffffff',a:'#93a4c4',B:'#3f66c8',i:'#92b4ff',b:'#22387a',Y:'#ff9a3a',y:'#a8521a',C:'#5ff0ff',v:'#0e1830',D:'#8c98b0',d:'#4a546a'},
      kresli(g, d) {
        // pásy
        g.cast(l=>l.poly([[6,38],[29,38],[32,41],[32,45],[30,46.6],[5,46.6],[3,45],[3,41]],'d'),{d:['D','d']});g.kazdy((x,y,c)=>y===46&&'dD'.includes(c)&&(x+(d?2:0))%4<2?'v':0);for(const x of [8,14,21,27])g.cast(l=>l.el(x,42,2.4,2.4,'D'));
        // trup s displejem
        g.cast(l=>l.poly([[7,19],[28,19],[30,37.6],[5,37.6]],'A'),{A:['h','a',1]});g.box(8,22,25,34,'v');znak(g,10,23,'2','C');znak(g,18,23,'5','C');g.box(8,36,27,36,'Y');
        // paže s kleštěmi
        for(const s of [0,1]){const z=s?zr:p=>p,o=s?-d*2:0;g.cast(l=>l.line(z([[6,22],[3,26],[3,30+o]]),'D',3),{D:['W','d']});g.cast(l=>l.line(z([[3,31+o],[0.6,34+o],[1,37+o]]),'Y',2));g.cast(l=>l.line(z([[3,31+o],[6,34+o],[5,37+o]]),'Y',2));}
        // hlava a kapitánská čepice
        g.cast(l=>l.poly([[10,5],[25,5],[27,8],[27,15],[25,18],[10,18],[8,15],[8,8]],'A'),{A:['h','a',1]});g.box(10,8,25,15,'v');
        g.poly([[11,9],[17,11.4],[17,14.4],[11,14.4]],'C').poly([[25,9],[19,11.4],[19,14.4],[25,14.4]],'C');g.box(11,12,12,14,'v').box(19,12,20,14,'v');
        g.cast(l=>l.poly([[9,3],[11,0.6],[24,0.6],[26,3],[26,5],[9,5]],'B'),{B:['i','b']});g.cast(l=>l.box(6,6,24,6,'v'));g.box(16,2,19,4,'Y').set(16,2,'W');
      },
      lo: [[5, 5, ['CCvvvvCC', 'vCCvvCCv', 'vvvvvvvv']]]
    },
    '1-2': {   // MĚŘICÍ DRON
      pal: {A:'#ffd23a',h:'#fff4b0',a:'#b07c10',D:'#d4dcec',d:'#78849c',v:'#141c30',C:'#5ff0ff',c:'#2a86b0',S:'#ff5a4a',L:'#fff8e0'},
      kresli(g, d) {
        // ramena s vrtulemi
        for(const s of [0,1]){const z=s?zr:p=>p;g.cast(l=>l.line(z([[11,14],[6,8]]),'D',3),{D:['W','d']});const[[x]]=z([[5.5,0]]);g.cast(l=>l.box(Math.floor(x),3,Math.floor(x)+1,8,'d'));g.cast(l=>l.el(x+0.5,3,d?2.6:5.4,1.4,'D'),{D:['W','D']});}
        // pouzdro svinovacího metru
        g.cast(l=>l.poly([[11,10],[24,10],[30,16],[31,30],[28,33],[8,33],[5,30],[6,16]],'A'),{A:['h','a',1]});
        g.cast(l=>l.el(17.5,21,8.6,8.6,'v'),0,'a');g.el(17.5,21,6.4,6.4,'c');g.el(17.5,21,5.4,5.4,'C');g.box(13,20,16,23,'v').box(13,20,14,21,'W');g.box(8,12,27,15,'a').box(9,16,26,16,'v');
        g.box(8,29,9,30,'v').box(26,29,27,30,'v');
        // vysunutý pásek s ryskami
        const x0=d?5:1;g.cast(l=>l.box(x0,34,26,38,'L'),{L:['W','L']});for(let x=x0+2,i=0;x<27;x+=2,i++)g.box(x,34,x,i%4===3?37:35,'v');g.cast(l=>l.box(x0-1,34,x0,40,'D'),{D:['W','d']});g.box(24,36,25,37,'S');
      },
      lo: [[3, 17, ['vLvLvLvLvL']]]
    },
    '1-3': {   // NAVIGAČNÍ AI
      pal: {A:'#3ad0f0',h:'#d0fcff',a:'#1a7ca8',v:'#082038',m:'#0e3454',D:'#c4d0e4',d:'#66748e',S:'#ff5a6a',s:'#a82c3c',Y:'#ffe06a',N:'#f4ffff'},
      kresli(g, d) {
        // promítačka a kužel světla
        g.cast(l=>l.poly([[14,40],[21,40],[27,33],[8,33]],'a'));g.cast(l=>l.poly([[9,40],[26,40],[30,46.6],[5,46.6]],'D'),{D:['W','d',1]});g.box(14,40,21,41,'Y');g.box(8,44,9,45,'S').box(12,44,13,45,'Y').box(16,44,17,45,'A');
        // růžice kompasu
        g.cast(l=>l.el(17.5,18.5,17,17.4,'A'),{A:['h','a']});g.el(17.5,18.5,14.6,15,'v');g.kazdy((x,y,c)=>c==='v'&&(y+(d?2:0))%4<1&&y<34?'m':0);
        krystal(g,[[17.5,3.6],[22,13],[13,13]],['S','S','s']);krystal(g,[[17.5,33],[22,26],[13,26]],['N','D','d']);
        for(const s of [0,1])krystal(g,(s?zr:p=>p)([[2.6,18.5],[8,15],[8,22]]),['N','D','d']);
        // tvář a hlasová vlna místo pusy
        g.cast(l=>l.poly([[10,13],[17,16],[17,20.4],[10,20.4]],'N'),0,'v');g.cast(l=>l.poly([[25,13],[18,16],[18,20.4],[25,20.4]],'N'),0,'v');g.box(10,17,12,20,'S').box(19,17,21,20,'S');
        const w=d?[1,2,0,2,1,0,2]:[0,1,2,1,2,1,0];g.box(10,22,25,27,'v');w.forEach((n,i)=>g.box(11+i*2,24-n,11+i*2,25+n,'A'));
      },
      lo: [[4, 7, ['vNvvvvvvNv', 'vNNNvvNNNv', 'vSSNvvSSNv', 'vvvvvvvvvv', 'vvAvAvAvAv', 'vAvAvAvAvv']]],
      lo1: [[4, 11, ['vAvAvAvAvv', 'vvAvAvAvAv']]]
    },
    '2-1': {   // OBLAČNÝ STRÁŽCE
      pal: {A:'#e4ebfb',h:'#ffffff',a:'#98a6d8',B:'#5a74d0',i:'#aac0ff',b:'#2e4088',Y:'#ffd84a',y:'#c08a1c',v:'#26306a',S:'#ff6a5a'},
      kresli(g, d) {
        const o=d?1:0;
        // mrak
        g.cast(l=>{l.el(10,30,8,7,'A');l.el(27.4,30,8,7,'A');l.el(17.5,33,13,6.6,'A');l.box(8,20,27,34,'A');l.el(12,21,7,6,'A');l.el(23,21,7,6,'A')},{A:['h','a',1]});
        // číslo s čárkou
        znak(g,8,26,'2','v');znak(g,16,34,',','v');g.box(16,34,17,36,'v');znak(g,20,26,'5','v');
        // přilba s křidélky
        for(const s of [0,1])g.cast(l=>l.poly((s?zr:p=>p)([[10,13],[4,11-o],[1,3-o],[6,5-o],[11,8]]),'A'),{A:['h','a']});
        g.cast(l=>l.poly([[9,17],[9,9],[13,4],[22,4],[26,9],[26,17]],'B'),{B:['i','b',1]});g.cast(l=>l.poly([[15,8],[17.5,-0.4],[20,8],[17.5,12]],'Y'),{Y:['W','y']});
        // oči pod okrajem přilby
        g.box(10,15,25,21,'v');g.poly([[10,16],[17,18],[17,20.6],[11,20.6]],'Y').poly([[25,16],[18.6,18],[18.6,20.6],[25,20.6]],'Y');g.box(10,18,12,20,'v').box(18,18,20,20,'v');g.cast(l=>l.box(8,13,27,14,'Y'),{Y:['Y','y']});
        // blesk místo kopí
        g.cast(l=>l.poly([[4,14-o],[7.4,14-o],[5.4,22-o],[8,22-o],[2,38-o],[3,27-o],[0.6,27-o]],'Y'),{Y:['W','Y']});g.cast(l=>l.poly([[30,23+o],[33.4,23+o],[32,28+o],[34.6,28+o],[30,38+o],[30.6,31+o],[28,31+o]],'Y'),{Y:['W','Y']});
      },
      lo: [[5, 9, ['YYvvvvYY', 'vYYvvYYv']]]
    },
    '2-2': {   // JISKŘÍCÍ MLHOVINA
      pal: {A:'#d858c8',h:'#ffb8f0',a:'#7a2a98',B:'#ff9a5a',Y:'#fff0a0',v:'#2a0e3c',N:'#ffffff',C:'#7ae0ff'},
      kresli(g, d) {
        // dvě ramena spirály
        g.cast(l=>l.kazdy((x,y)=>{const X=x-17.5,Y=(y-20.5)*0.98,r=Math.hypot(X,Y);if(r>17||r<7)return 0;let u=(Math.atan2(Y,X)-r*0.2+(d?0.3:0))%Math.PI;if(u<0)u+=Math.PI;return u<1.9-r*0.03?(r>15?'a':'A'):0;}),{a:['A','a'],A:['h','A']});
        // jádro s tváří
        g.cast(l=>l.el(17.5,20.5,10.4,9.8,'B'),{B:['Y','A',1]});
        g.poly([[10,15],[17,18],[17,22],[10,22]],'v').poly([[25,15],[18.6,18],[18.6,22],[25,22]],'v');g.poly([[11,17.6],[16,19.4],[16,21.4],[11,21.4]],'N').poly([[24,17.6],[19.6,19.4],[19.6,21.4],[24,21.4]],'N');g.box(11,19,12,21,'v').box(19,19,20,21,'v');g.poly([[13,24],[22,24],[20,27],[15,27]],'v').box(15,24,16,24,'N').box(19,24,20,24,'N');
        // jiskry
        for(const[x,y,c]of d?[[4,8,'N'],[31,34,'C'],[30,5,'Y'],[7,35,'N']]:[[6,5,'C'],[33,27,'N'],[27,37,'Y'],[3,29,'N']])jiskra(g,x,y,c);
      }
    },
    '2-3': {   // PRSTENCOVÝ DUCH
      pal: {A:'#f4e6c0',h:'#fffdf0',a:'#b89a68',Y:'#ff9a4a',j:'#ffd8a8',y:'#a84e1c',B:'#7a58a8',b:'#46306c',i:'#a88ad0',v:'#2a1840',C:'#7ae0ff'},
      kresli(g, d) {
        // prstenec ze čtyř čtvrtin, jedna chybí (tmavá); zadní půlka je za tělem
        const kde=(x,y)=>{const c=Math.cos(-0.22),s=Math.sin(-0.22),X=(x-17.5)*c+(y-26)*s,Y=-(x-17.5)*s+(y-26)*c,q=Math.hypot(X/18,Y/6.4);return q>1||q<0.7?null:[X,Y];};
        const prstenec=pred=>g.cast(l=>l.kazdy((x,y)=>{const m=kde(x,y);return m&&(m[1]>0)===pred?(m[0]>0&&m[1]>0?'B':'Y'):0;}),{Y:['j','y'],B:['i','b']});
        prstenec(false);
        const o=d?2:0;
        g.cast(l=>{l.el(17.5,13,10,11.4,'A');l.poly([[7.6,13],[27.4,13],[28,32],[29+o/2,39],[25,36],[22-o,41],[18,36],[14-o,41],[10,36],[6+o/2,39],[7,32]],'A')},{A:['h','a',1]});
        g.kazdy((x,y,c)=>'Ah'.includes(c)&&(y===5||y===8||y===9)?'a':0);
        // oči a pusa
        for(const x of [12.5,22.5]){g.el(x,15,3,4,'v');g.box(Math.floor(x)-2,15,Math.floor(x),17,'C').set(Math.floor(x)-2,15,'W');}g.el(17.5,22.4,2,1.8,'v');
        prstenec(true);g.kazdy((x,y,c)=>{const m=kde(x,y);return c==='K'&&m&&Math.abs(m[0])>10.6?(m[0]>0?'b':'Y'):0;});
      },
      lo: [[6, 9, ['A']], [11, 9, ['A']]]
    },
    '3-1': {   // KAMENNÝ KOLOS
      pal: {A:'#9c88ac',h:'#e0d0ec',a:'#5a4870',v:'#1c1228',Y:'#ffc04a',o:'#ff6a2a',m:'#7c688e'},
      kresli(g, d) {
        const krater=(x,y,r)=>{g.el(x,y,r,r*0.8,'a');g.el(x+0.6,y+0.6,r-1,r*0.8-1,'v');};
        // nohy
        for(const s of [0,1])g.cast(l=>l.poly((s?zr:p=>p)([[8,36],[16,36],[16,46.6],[4,46.6],[5,41]]),'A'),{A:['h','a',1]});
        // tělo
        g.cast(l=>l.poly([[10,13],[25,12],[31,18],[32,29],[28,38],[19,41],[9,39],[4,31],[4,19]],'A'),{A:['h','a',1]});krater(8,31,2.6);krater(27,35,2.4);krater(27,17,2);
        // znak dělení svítí v hrudi
        g.box(11,24,24,29,'v').el(17.5,21,3,3,'v').el(17.5,32,3,3,'v');g.box(12,26,23,27,d?'Y':'o').box(16,20,19,21,d?'Y':'o').box(16,32,19,33,d?'Y':'o');g.box(13,26,22,26,'Y').box(17,20,18,20,'Y').box(17,32,18,32,'Y');
        // hlava
        g.cast(l=>l.poly([[12,2],[22,0.6],[27,5],[26,13],[21,17],[13,17],[8,12],[9,5]],'A'),{A:['h','a',1]});krater(21,4,2);
        g.poly([[9,7],[17,10],[17,13.4],[10,13.4]],'v').poly([[26,7],[18.6,10],[18.6,13.4],[25,13.4]],'v');g.poly([[10,9.4],[16,11],[16,12.8],[10.6,12.8]],'Y').poly([[25,9.4],[19.6,11],[19.6,12.8],[24.4,12.8]],'Y');g.box(10,10,11,12,'v').box(19,11,20,12,'v');
        // pěsti = dva asteroidy
        for(const s of [0,1]){const z=s?zr:p=>p,q=s?-d*2:d*2;g.cast(l=>l.poly(z([[1,26+q],[6,25+q],[9,29+q],[8,35+q],[3,37+q],[0.6,33+q]]),'A'),{A:['h','a',1]});const[[x]]=z([[4,0]]);g.box(x-(s?1:0),29+q,x+(s?0:1),30+q,'a');}
        // kamínky
        for(const[x,y]of d?[[3,12],[33,8]]:[[3,8],[33,12]])g.cast(l=>l.box(x-1,y,x+1,y+1,'A'),{A:['h','a']});
      },
      lo: [[5, 5, ['YYvAAvYY', 'vYYAAYYv']]]
    },
    '3-2': {   // OZUBENÝ AUTOMAT
      pal: {A:'#e09a40',h:'#ffe0a0',a:'#8a4e18',D:'#bcc8dc',d:'#66738c',v:'#1c120a',C:'#6af0d0',B:'#b06a4a',i:'#e8a888',b:'#6a3420',S:'#ff5a4a'},
      kresli(g, d) {
        const t=d?0.31:0;
        // nohy
        for(const x of [10,21])g.cast(l=>l.box(x,39,x+3,43,'D').box(x-2,43,x+5,46,'A'),{D:['W','d'],A:['h','a']});
        // kola na bocích jako ramena
        kolo(g,5,29,3.8,7,t,['B','i','b']);kolo(g,30,29,3.8,7,-t,['B','i','b']);for(const x of [5,30])g.box(x-1,28,x,29,'v');
        for(const s of [0,1]){const z=s?zr:p=>p,o=s?-d:d;g.cast(l=>l.line(z([[4,33],[3,37+o]]),'D',2),{D:['W','d']});g.cast(l=>l.box(...(s?[30,38+o,34,41+o]:[1,38+o,5,41+o]),'A'),{A:['h','a']});}
        // skříň s prvočíslem v okénku
        g.cast(l=>l.box(10,25,25,39,'D'),{D:['W','d',1]});g.box(12,27,23,38,'v');znak(g,14,28,'7','C');for(const[x,y]of[[11,26],[24,26],[11,38],[24,38]])g.set(x,y,'v');
        // hlava = velké ozubené kolo
        kolo(g,17.5,13,10,11,-t,['A','h','a']);g.el(17.5,13,8,8,'a');g.el(17.5,13,7.4,7.4,'v');
        g.poly([[11,8],[17,11],[17,15],[11,15]],'C').poly([[24,8],[18.6,11],[18.6,15],[24,15]],'C');g.box(11,11,12,14,'v').box(19,11,20,14,'v');g.box(13,17,22,19,'D');for(const x of [14,17,20])g.box(x,17,x,19,'v');
        // klíček na natažení
        g.cast(l=>l.box(31,12,33,13,'D'));g.cast(l=>{l.el(33.6,8.6+(d?2:0),1.8,2.6,'S');l.el(33.6,16.6-(d?2:0),1.8,2.6,'S')});
      },
      lo: [[6, 5, ['CvvvvvC', 'CCvvvCC', 'vCvvvCv', 'vvvvvvv']]]
    },
    '3-3': {   // ORBITÁLNÍ SONDA
      pal: {A:'#f0c050',h:'#fff2b8',a:'#a06c1c',B:'#3a6ae0',i:'#b0d0ff',b:'#1e3688',D:'#d8e0ee',d:'#7c88a0',v:'#101828',C:'#6af0ff',c:'#2a86b0',S:'#ff5a5a',Y:'#ffe06a'},
      kresli(g, d) {
        // panely s čísly 4 a 6
        g.cast(l=>l.box(8,20,27,22,'D'),{D:['W','d']});for(const[x,n]of[[0,'4'],[27,'6']]){g.cast(l=>l.box(x+(x?0:0),12,x+8,31,'B'),{B:['i','b']});g.line([[x+1,d?29:27],[x+7,d?29:27]],'i');znak(g,x?28:2,16,n,'W');}
        // parabola
        g.cast(l=>l.box(17,2,18,9,'d'));g.cast(l=>l.poly([[9,4],[26,4],[22,10],[13,10]],'D'),{D:['W','d']});g.cast(l=>l.box(16,0,19,2,'S'));if(d)g.box(16,0,19,1,'Y');
        // tělo ve zlaté fólii
        g.cast(l=>l.poly([[12,10],[23,10],[26.6,15],[26.6,29],[23,34],[12,34],[9,29],[9,15]],'A'),{A:['h','a',1]});for(const[p]of[[[[11,14],[14,12]]],[[[21,32],[25,28]]],[[[10,27],[13,31]]]])g.line(p,'h');
        // objektiv
        g.cast(l=>l.el(17.5,21.5,7,7,'D'),{D:['W','d']});g.el(17.5,21.5,5.4,5.4,'v');g.el(17.5,21.5,4.6,4.6,'c');g.el(17.5,21.5,3.6,3.6,'C');g.box(13,21,16,23,'v').set(14,20,'W').set(15,20,'W');g.box(10,14,25,17,'a').box(11,18,24,18,'K');
        // tryska
        g.cast(l=>l.poly([[14,34],[21,34],[23,38],[12,38]],'d'),{d:['D','d']});g.cast(l=>l.poly([[15,39],[20,39],[17.5,d?40.6:39.6]],d?'Y':'C'));
      }
    },
    '4-1': {   // MLHOVINNÝ STRÁŽCE
      pal: {A:'#5a5ae0',h:'#c0ccff',a:'#322c98',M:'#a850d8',m:'#6a2a98',v:'#120c34',N:'#ffffff',Y:'#ffd84a',y:'#b0801c',S:'#ff6a7a',C:'#8af0ff'},
      kresli(g, d) {
        const o=d?1:0;
        // tělo z plynu, dole se rozplývá
        g.cast(l=>l.poly([[14,16],[27,16],[32,26],[34+o,36],[30,34],[29-o,41],[25,36],[21+o,41],[18,36],[13-o,40],[12,33],[8+o,35],[11,25]],'A'),{A:['h','a',1]});
        g.kazdy((x,y,c)=>y>27&&x>8?({A:(x*3+y*5)%7<y-27?'M':0,a:y>31?'m':0,h:y>33?'M':0})[c]||0:0);
        for(const[x,y]of[[16,22],[24,20],[27,27],[19,28],[29,31],[23,33],[15,31]])g.set(x+(d&&y%2?1:0),y,'N');
        // kápě a tvář z hvězd
        g.cast(l=>l.poly([[11,19],[11,8],[15,3],[22,0.6],[28,2],[26,4],[31,9],[31,19],[27,22],[15,22]],'A'),{A:['h','a',1]});g.el(21,13,7.4,7,'v');
        g.poly([[14,9.6],[20,12],[20,15],[14,15]],'C').poly([[28,9.6],[22,12],[22,15],[28,15]],'C');g.box(14,12,15,14,'v').box(22,12,23,14,'v');g.set(18,18,'N').set(23,19,'N').set(20,5,'N').set(27,6,'N');
        // úhel: dvě ramena, oblouček a ruka ve vrcholu
        g.cast(l=>l.line([[1,14],[6,11],[11,14]],'S',2));g.cast(l=>l.line([[5,33],[1,6-o]],'Y',2),{Y:['Y','y']});g.cast(l=>l.line([[5,33],[13-o,6]],'Y',2),{Y:['Y','y']});
        g.cast(l=>l.line([[14,25],[9,31]],'A',4),{A:['h','a']});g.cast(l=>l.box(2,30,9,35,'M'),{M:['h','m']});
      }
    },
    '4-2': {   // DVOJHVĚZDA
      pal: {A:'#4f9cff',h:'#d8f0ff',a:'#2454b8',B:'#ff9a3a',j:'#ffe49a',b:'#b84a18',v:'#1a1230',Y:'#ffe06a',y:'#b0801c',S:'#ff6a8a',N:'#ffffff'},
      kresli(g, d) {
        // dvě přímky se kříží mezi hvězdami
        g.cast(l=>l.line([[3,2],[33,38]],'Y',2));g.cast(l=>l.line([[32,3],[3,38]],'Y',2),{Y:['Y','y']});
        const q=d?0.2:0;
        g.cast(l=>l.poly(cipy(11,12,12.4,8.4,8,q),'A'),{A:['h','a']});g.cast(l=>l.el(11,12,7.6,7.6,'A'),{A:['h','a',1]},'a');
        g.cast(l=>l.poly(cipy(24.5,28,12,8.8,8,-q),'B'),{B:['j','b']});g.cast(l=>l.el(24.5,28.5,8,8,'B'),{B:['j','b',1]},'b');
        // tváře
        g.poly([[5,8],[10.4,10.6],[10.4,13.4],[5,13.4]],'v').poly([[17,8],[11.8,10.6],[11.8,13.4],[17,13.4]],'v');g.box(6,11,9,12,'N').box(13,11,16,12,'N').box(6,11,7,12,'S').box(13,11,14,12,'S');g.line([[8,16],[11,15],[14,16]],'v');
        for(const x of [18,26]){g.box(x,25,x+5,29,'v').box(x+1,26,x+4,28,'N').box(x+1,27,x+2,28,'v');}g.poly([[20,32],[29,32],[27,35],[22,35]],'v').box(21,32,28,32,'N');
      },
      lo: [[2, 5, ['vvvAvvv', 'SNNASNN']]]
    },
    '4-3': {   // KOMETÁRNÍ MISTR
      pal: {A:'#3a7ae8',h:'#a8d8ff',a:'#1e3e9c',C:'#8af0ff',L:'#fff8e4',l:'#d0b888',Y:'#ffc83a',j:'#fff0a8',y:'#a86c14',v:'#1c1430',S:'#ff5a5a',N:'#ffffff'},
      kresli(g, d) {
        const o=d?1.6:0;
        // ohon
        g.cast(l=>l.poly([[6,16],[14,9],[16,3+o],[21,6],[26,0.6],[27,6-o],[35.4,1],[30,10],[35.4,12+o],[28,17],[33,22-o],[25,26],[22,36],[12,30]],'A'),{A:['h','a']});
        g.poly([[10,18],[17,10],[20,8+o],[22,10],[27,6],[26,11],[31,8],[25,17],[28,21-o],[20,28]],'C');g.poly([[12,20],[20,13],[25,11+o/2],[22,17],[18,24]],'N');
        // jádro = ciferník
        g.cast(l=>l.el(13,27,12.6,12.4,'Y'),{Y:['j','y',1]});g.el(13,27,10,9.8,'y');g.el(13,27,9.4,9.2,'L');g.kazdy((x,y,c)=>c==='L'&&x+y>47?'l':0);
        for(let i=0;i<12;i++){const u=i*Math.PI/6;g.box(12.5+Math.cos(u)*7.8,26.5+Math.sin(u)*7.8,(i%3?12.5:13)+Math.cos(u)*7.8,(i%3?26.5:27)+Math.sin(u)*7.8,'v');}
        // oči a ručičky jako knír
        g.poly([[5,20],[12,23],[12,26.4],[6,26.4]],'v').poly([[21,20],[14.4,23],[14.4,26.4],[20,26.4]],'v');g.box(7,24,11,25,'N').box(15,24,19,25,'N').box(7,24,8,25,'S').box(15,24,16,25,'S');
        g.line([[13,28],[8,31]],'v',2).line(d?[[13,28],[19,30]]:[[13,28],[18,32]],'v',2);g.box(12,27,13,28,'S');
      }
    },
    '5-1': {   // ZRCADLOVÝ DVOJNÍK
      pal: {A:'#dfe8f6',h:'#ffffff',a:'#8c9cc0',C:'#5ff0ff',v:'#101a38',Y:'#ffd84a',D:'#5a86e8',d:'#2e4a9c',B:'#7a3a8c',i:'#c87ad8',b:'#44205c',S:'#ff5a8a',R:'#ff9a4a',r:'#a84e1c'},
      kresli(g, d) {
        const o=d?1:0;
        // levá půlka astronauta
        g.cast(l=>l.box(9,37,15,43,'A').box(6,43,15,46,'D'),{A:['h','a'],D:['h','d']});
        g.cast(l=>l.poly([[8,21],[20,21],[20,38],[7,38]],'A'),{A:['h','a',1]});g.box(12,25,20,30,'v').box(13,26,14,27,'Y').box(13,29,14,29,'C');g.box(8,34,20,35,'D');
        g.cast(l=>l.line([[8,24],[4,21-o],[4,16-o]],'A',5),{A:['h','a']});g.cast(l=>l.box(1,11-o,7,15-o,'D'),{D:['h','d']});
        g.cast(l=>l.el(17.5,11,10.8,10.4,'A'),{A:['h','a']});g.el(17.5,11.4,8.4,7.4,'d');g.el(17.5,11.4,7.6,6.6,'v');g.poly([[10,8],[16,11],[16,14.6],[11,14.6]],'C');g.box(11,12,12,14,'v');g.box(14,16,18,16,'C');
        // pravá = obraz v osové souměrnosti, jiné barvy
        const m={A:'B',h:'i',a:'b',D:'R',d:'r',C:'S',Y:'C',v:'v',K:'K'},c=g.g.map(r=>r.slice());
        g.kazdy((x,y)=>x>18?m[c[y][35-x]]||'.':x>16?'.':0);g.kazdy((x,y,z)=>z==='.'&&(x===17||x===18)&&g.get(16,y)!=='.'?'K':0);
        // osa
        for(let y=d?2:0;y<47;y+=4)g.box(17,y,18,y+1,'Y');
      },
      lo: [[5, 4, ['CvvvvvvS', 'CCvYYvSS', 'vCvvvvSv', 'vvvYYvvv']]]
    },
    '5-2': {   // STŘÍBRNÁ HLADINA
      pal: {A:'#c4d0e2',h:'#ffffff',a:'#7484a8',B:'#4a6cb0',i:'#86acec',b:'#2a4078',v:'#141c34',C:'#8ae8ff',c:'#3a8ac0',S:'#ff5a6a',Y:'#ffe06a'},
      kresli(g, d) {
        // horní půlka: postava z tekutého stříbra
        g.cast(l=>l.poly([[8,24],[7,18],[10,14],[25,14],[28,18],[27,24]],'A'),{A:['h','a',1]});
        for(const s of [0,1])g.cast(l=>l.line((s?zr:p=>p)([[9,19],[4,17],[3,11-d]]),'A',4),{A:['h','a']});
        g.cast(l=>l.poly([[17.5,0.6],[20,4],[26,7],[27,13],[23,18],[12,18],[8,13],[9,7],[15,4]],'A'),{A:['h','a',1]});
        g.poly([[9,8],[17,11],[17,14.6],[10,14.6]],'v').poly([[26,8],[18.6,11],[18.6,14.6],[25,14.6]],'v');g.box(11,12,15,13,'C').box(20,12,24,13,'C').box(11,12,12,13,'v').box(20,12,21,13,'v');g.box(14,16,21,16,'v');g.line([[12,6],[14,5]],'h',2);
        // hladina a obraz pod ní
        const m={A:'B',h:'i',a:'b',C:'c',S:'S',v:'v',K:'K'},c=g.g.map(r=>r.slice());
        g.kazdy((x,y)=>{if(y<24)return 0;const q=(y>>2)%2?(d?1:0):(d?0:1);return m[(c[47-y]||[])[x-(y>30?q:0)]]||'.';});
        g.kazdy((x,y,z)=>y>26&&y%5===0&&'Bib'.includes(z)?'i':0);
        g.cast(l=>l.el(17.5,23.5,17.6,2.6,'C'),{C:['h','c']});g.line(d?[[6,23],[14,23]]:[[20,24],[29,24]],'h');
        // svislá spojnice bodu a jeho obrazu
        for(const y of [7,11,15,31,35,39])g.box(4,y,5,y+1,'Y');for(const y of [2,44])g.cast(l=>l.box(4,y,5,y+1,'S'));
      },
      lo: [[5, 5, ['vvvAAvvv', 'vCCAAvCC', 'vvvAAvvv']]]
    },
    '5-3': {   // TEMNÁ STRANA
      pal: {A:'#f0e6c8',h:'#ffffff',a:'#a89870',M:'#463c84',m:'#2c2458',i:'#7468c0',v:'#0c0820',N:'#ff6af0',C:'#7af0e0',c:'#2a9088'},
      kresli(g, d) {
        // měsíc: osvětlený srpek a temná strana
        g.cast(l=>{l.el(18,20,16.6,16.6,'A');l.kazdy((x,y,c)=>c!=='A'?0:Math.hypot(x-24,y-17)<16?'M':0)},{A:['h','a'],M:['i','m',1]});
        const krater=(x,y,s,b)=>g.px(x,y,['.ss.','sssb','.bb.'].map(r=>r.replace(/s/g,s).replace(/b/g,b)));krater(3,17,'a','h');krater(7,28,'a','h');krater(25,9,'m','i');krater(16,7,'m','i');krater(27,30,'m','i');
        // tvář na temné straně
        g.poly([[11,14],[20,18.4],[20,23],[13,23]],'v').poly([[32,14],[22,18.4],[22,23],[31,23]],'v');g.poly([[13,17.6],[19,20],[19,22],[14,22]],'N').poly([[31,17.6],[23.4,20],[23.4,22],[30,22]],'N');g.box(14,20,15,22,'v').box(23,20,24,22,'v');
        g.poly([[15,26],[28,26],[25,30],[18,30]],'v');for(const x of [17,21,25])g.box(x,26,x+1,27,'N');
        // dva shodné trojúhelníky, druhý je otočený
        const o=d?1:0,t=[[0.6,31+o],[0.6,40+o],[7,40+o]];g.cast(l=>l.poly(t,'C'),{C:['h','c']});g.cast(l=>l.poly(t.map(([x,y])=>[35.4-x,41-y]),'C'),{C:['h','c']});
      }
    },
    '6-1': {   // NÁKLADNÍ ROBOT
      pal: {A:'#ffa82e',h:'#ffe08a',a:'#a85c10',D:'#c4ccdc',d:'#66708a',v:'#141a28',C:'#6af0ff',G:'#4fae5a',g:'#a4ec94',e:'#246a34',S:'#e85048',s:'#ffa090',t:'#8c2420',Y:'#fff0a0'},
      kresli(g, d) {
        // pásy
        g.cast(l=>l.poly([[16,38],[32,38],[35.4,41],[35.4,45],[33,46.6],[15,46.6],[13,45],[13,41]],'d'),{d:['D','d']});for(const x of [18,24,30])g.cast(l=>l.el(x,42.4,2.2,2.2,'D'));
        // trup s výstražnými pruhy
        g.cast(l=>l.poly([[16,18],[33,18],[34,37.6],[15,37.6]],'A'),{A:['h','a',1]});g.kazdy((x,y,c)=>y>32&&y<37&&'Aha'.includes(c)&&(x+y)%6<3?'v':0);g.cast(l=>l.box(21,22,29,29,'D'),{D:['W','d']});for(const y of [24,26])g.box(23,y,27,y,'d');
        // kabina
        g.cast(l=>l.poly([[18,4],[31,4],[33,8],[33,17],[16,17],[16,8]],'A'),{A:['h','a',1]});g.box(17,8,31,14,'v');g.poly([[17,9],[23.4,11],[23.4,13.6],[17,13.6]],'C').poly([[31,9],[25,11],[25,13.6],[31,13.6]],'C');g.box(17,11,18,13,'v').box(25,11,26,13,'v');
        g.cast(l=>l.box(23,1,26,3,d?'Y':'S'),{});
        // stožár a vidlice
        const q=d?-2:0;g.cast(l=>l.box(13,7,14,44,'D'),{D:['W','d']});g.cast(l=>l.box(0,38+q,13,39+q,'D'),{D:['W','d']});
        krychle(g,1,28+q,9,['G','g','e']);krychle(g,1,15+q,9,['S','s','t']);g.box(3,32+q,7,33+q,'e').box(3,19+q,7,20+q,'t');
        g.cast(l=>l.line([[18,24],[15,27+q]],'A',4),{A:['h','a']});g.cast(l=>l.box(12,26+q,16,30+q,'D'),{D:['W','d']});
      }
    },
    '6-2': {   // SVÁŘECÍ DRON
      pal: {A:'#5f9a86',h:'#b8ecd4',a:'#2c5648',D:'#ccd4e2',d:'#6a7490',v:'#10181c',G:'#a4ff5a',g:'#3f9a2a',Y:'#ffe06a',o:'#ff9a2a',C:'#8af0ff',N:'#ffffff',B:'#e87a3a',b:'#94401a'},
      kresli(g, d) {
        // trysky po stranách
        for(const x of [8,30]){g.cast(l=>l.box(x,8,x+4,17,'D'),{D:['W','d',1]});g.cast(l=>l.poly([[x,18],[x+5,18],[x+2.4,d?25:22]],'C'));}
        g.cast(l=>l.box(12,11,30,14,'d'));
        // tělo a svářečská kukla
        g.cast(l=>l.poly([[15,2],[27,2],[31,8],[31,19],[27,25],[15,25],[11,19],[11,8]],'A'),{A:['h','a',1]});
        g.cast(l=>l.poly([[13,5],[27,5],[29,9],[28,20],[24,26],[16,26],[12,20],[11,9]],'d'),{d:['D','d']});g.cast(l=>l.box(13,10,26,16,'v'),0,'D');g.poly([[13,10.6],[19,13],[19,16],[13,16]],'G').poly([[26,10.6],[20.6,13],[20.6,16],[26,16]],'G');g.box(13,13,14,15,'v').box(21,13,22,15,'v');for(const x of [17,20,23])g.box(x,20,x,23,'v');
        // krychle z poloviny opláštěná
        krychle(g,1,30,10,['D','N','d']);g.kazdy((x,y,c)=>x>5&&x<11&&y>30&&y<40&&c==='D'?(x===6||x===10||y===31||y===39?'B':'v'):0);
        // rameno s hořákem
        g.cast(l=>l.line([[16,25],[18,31],[14,32]],'A',3),{A:['h','a']});g.cast(l=>l.line([[15,32],[11,28]],'B',2),{B:['B','b']});
        // jiskry
        jiskra(g,9,27,'N');for(const[x,y,c]of d?[[4,24,'Y'],[13,23,'o'],[2,28,'o'],[14,38,'Y']]:[[6,22,'o'],[12,25,'Y'],[3,26,'Y'],[16,36,'o']])g.cast(l=>l.box(x,y,x+1,y+1,c));
      },
      lo: [[6, 6, ['GGvvvvG', 'vGGvvGG']]]
    },
    '6-3': {   // SERVISNÍ JEDNOTKA
      pal: {A:'#e04a44',h:'#ffa89a',a:'#861f24',D:'#d0d8e6',d:'#6c768e',v:'#121a2a',C:'#6af0ff',c:'#2a86b0',Y:'#ffd24a',y:'#a87414',G:'#8af06a'},
      kresli(g, d) {
        // kolo
        g.cast(l=>l.poly([[13,36],[22,36],[20,42],[15,42]],'d'),{d:['D','d']});g.cast(l=>l.el(17.5,42,6.4,4.8,'v'),0,'d');g.el(17.5,42,3,2.4,'D');g.box(d?16:18,41,d?17:19,42,'d');
        // bedna na nářadí se sítí krychle
        g.cast(l=>l.poly([[8,18],[27,18],[29,21],[28,37],[7,37],[6,21]],'A'),{A:['h','a',1]});g.cast(l=>l.box(12,20,23,36,'v'),0,'D');for(const[x,y]of[[16,21],[13,25],[16,25],[19,25],[16,29],[16,33]])g.box(x,y,x+2,y+2,'C').box(x+2,y,x+2,y+2,'c');
        // krk a dvě kukátka
        g.cast(l=>l.box(16,13,19,18,'d'),{d:['D','d']});
        for(const x of [11.5,23.5]){g.cast(l=>l.el(x,8,6,6,'D'),{D:['W','d',1]});g.el(x,8,4.2,4.2,'v');g.el(x,8,3.4,3.4,'C');const q=Math.floor(x);g.box(q-3,8,q-1,10,'v').set(q-2,7,'W').set(q-1,7,'W');}
        g.cast(l=>l.poly([[4,2],[16,5.4],[16,7],[4,4]],'A'));g.cast(l=>l.poly([[31,2],[19,5.4],[19,7],[31,4]],'A'));
        // klíč a šroubovák
        const o=d?1:0;g.cast(l=>l.line([[8,24],[4,28]],'d',3),{d:['D','d']});g.cast(l=>{l.box(2,17-o,4,34-o,'D');l.el(3.4,15-o,3.8,3.8,'D');l.box(2,10-o,4,14-o,'.')},{D:['W','d']});g.cast(l=>l.box(1,27-o,6,30-o,'A'),{A:['h','a']});
        g.cast(l=>l.line([[27,24],[31,28]],'d',3),{d:['D','d']});g.cast(l=>l.box(31,12+o,32,24+o,'D'),{D:['W','d']});g.cast(l=>l.poly([[30,24+o],[33.6,24+o],[34,33+o],[29.6,33+o]],'Y'),{Y:['W','y']});g.cast(l=>l.box(29,27+o,34,30+o,'A'),{A:['h','a']});
      },
      lo: [[6, 10, ['vvCCvv', 'vvCCvv', 'CCccCC', 'CCccCC', 'vvCCvv', 'vvCCvv', 'vvccvv', 'vvccvv']]]
    },
    '7-1': {   // TROJHVĚZDA
      pal: {A:'#8a6af0',h:'#d8ccff',a:'#4a32a0',m:'#1c1444',v:'#0c0828',Y:'#ffd84a',j:'#fff8c0',y:'#b0801c',S:'#ff6a8a',s:'#ffc4d0',t:'#a02c50',C:'#5ae0ff',c:'#d4faff',e:'#2278b0',N:'#ffffff'},
      kresli(g, d) {
        // trojúhelník
        g.cast(l=>l.poly([[17.5,2],[33,33.6],[2,33.6]],'A'),{A:['h','a',1]});g.poly([[17.5,9],[28,30.6],[7,30.6]],'m');
        // tvář uvnitř
        g.poly([[12,19],[17,21],[17,24.4],[11,24.4]],'N').poly([[23,19],[18.6,21],[18.6,24.4],[24,24.4]],'N');g.box(12,22,13,24,'S').box(19,22,20,24,'S');g.box(12,27,23,29,'v');for(const x of [13,16,19,22])g.box(x,27,x,28,'N');
        // tři hvězdy ve vrcholech
        const q=d?0.32:0;for(const[x,y,c]of[[17.5,7,['Y','j','y']],[6.6,31.6,['S','s','t']],[28.4,31.6,['C','c','e']]])g.cast(l=>l.poly(cipy(x,y,7.6,4,5,q*(x>20?-1:1)),c[0]),{[c[0]]:[c[1],c[2]]});
        for(const[x,y]of[[17,7],[6,31],[28,31]])g.box(x,y,x+1,y+1,'N');
      },
      lo: [[5, 12, ['mmmmmmmm']], [6, 14, ['vNvNvN']]]
    },
    '7-2': {   // HVĚZDNÝ GEOMETR
      pal: {A:'#ffcf3a',h:'#fff6b8',a:'#c07c14',B:'#3a52b8',i:'#8ca8ff',b:'#1e2c70',v:'#141030',N:'#ffffff',C:'#6af0c8',c:'#2a9078',D:'#d4dcec',d:'#7480a0',S:'#ff6a6a',L:'#f4f0ff'},
      kresli(g, d) {
        // boty a plášť se souhvězdím
        for(const x of [11,20])g.cast(l=>l.box(x,42,x+5,46,'b').box(x-2,44,x+5,46,'b'),{b:['i','b']});
        g.cast(l=>l.poly([[12,21],[24,21],[28,31],[30,43],[6,43],[8,31]],'B'),{B:['i','b',1]});g.line([[12,28],[16,33],[22,30],[24,37]],'i');for(const[x,y]of[[12,28],[16,33],[22,30],[24,37],[13,39]])g.box(x-1,y-1,x,y,'N');
        g.cast(l=>l.poly([[13,20],[23,20],[18,26]],'S'));
        // hlava = hvězda
        g.cast(l=>l.poly(cipy(18,13,14,7.4,5,d?0.06:-0.02),'A'),{A:['h','a',1]});
        for(const x of [11,20]){g.cast(l=>l.box(x,10,x+5,14,'N'),0,'v');g.box(x,11,x+2,14,'v').set(x,11,'N');}g.box(17,11,19,11,'v');g.line([[14,17],[18,18],[22,17]],'v');
        // trojúhelníkové pravítko
        const o=d?1:0;g.cast(l=>{l.poly([[0.6,12-o],[0.6,38-o],[11,38-o]],'C');l.poly([[3,23-o],[3,35-o],[7.6,35-o]],'.')},{C:['N','c']});g.cast(l=>l.line([[11,25],[9,31]],'B',4),{B:['i','b']});g.cast(l=>l.box(7,32-o,12,36-o,'A'),{A:['h','a']});
        // kružítko
        g.cast(l=>l.line([[31,22+o],[28,38+o]],'D',2),{D:['N','d']});g.cast(l=>l.line([[32,22+o],[34,38+o]],'D',2),{D:['N','d']});g.cast(l=>l.box(30,18+o,33,21+o,'S'));g.cast(l=>l.line([[25,25],[29,27]],'B',4),{B:['i','b']});g.cast(l=>l.box(28,24+o,33,27+o,'A'),{A:['h','a']});
      }
    },
    '7-3': {   // VLÁDCE GALAXIE
      pal: {A:'#7ad84a',h:'#dcff9c',a:'#33803a',M:'#7a2ec0',i:'#c88aff',m:'#431878',Y:'#ffd24a',j:'#fff4b4',y:'#a87414',v:'#0e0a24',S:'#ff4a8a',N:'#ffffff',C:'#6af4ff',B:'#2c2a5c',b:'#181638',G:'#ff9af0'},
      kresli(g, d) {
        // plášť s límcem a pancíř
        g.cast(l=>l.poly([[9,20],[26,20],[33,32],[35.4,46.6],[0.6,46.6],[3,32]],'M'),{M:['i','m',1]});for(const s of [0,1])g.cast(l=>l.poly((s?zr:p=>p)([[11,25],[3,20],[1,11],[8,15]]),'M'),{M:['i','m']});
        g.cast(l=>l.poly([[12,22],[23,22],[26,33],[24,46.6],[11,46.6],[9,33]],'B'),{B:['i','b',1]});g.cast(l=>l.poly([[13,24],[22,24],[17.5,33]],'Y'),{Y:['j','y']});g.box(16,25,19,27,'S').set(16,25,'N');g.box(11,36,24,38,'Y').box(15,36,20,38,'y').box(16,37,19,37,'C');for(const y of [41,44])g.box(12,y,23,y,'M');
        // hlava se třema očima
        g.cast(l=>l.poly([[7,6],[12,4],[23,4],[28,6],[30,12],[27,18],[22,23],[13,23],[8,18],[5,12]],'A'),{A:['h','a',1]});
        g.poly([[7,10],[15,14],[15,18.4],[9,18.4]],'v').poly([[28,10],[20.4,14],[20.4,18.4],[26,18.4]],'v');g.poly([[8.4,13],[14,15.6],[14,17.4],[9.4,17.4]],'S').poly([[26.6,13],[21.4,15.6],[21.4,17.4],[25.6,17.4]],'S');g.box(9,15,10,17,'v').box(21,16,22,17,'v');
        g.cast(l=>l.el(17.5,10.6,3.4,3.4,'N'),0,'v');g.box(15,10,17,12,'C').box(15,11,16,12,'v');g.box(13,20,22,21,'v');for(const x of [14,17,20])g.set(x,20,'N');
        // koruna
        g.cast(l=>l.poly([[9,6],[7,-0.6],[12,3],[14,-1],[17.5,2.6],[21,-1],[23,3],[28,-0.6],[26,6]],'Y'),{Y:['j','y']});for(const x of [11,17,23])g.box(x,4,x+1,5,x===17?'S':'C');
        // žezlo s galaxií
        const o=d?1:0;g.cast(l=>l.box(4,20-o,5,46,'Y'),{Y:['j','y']});g.cast(l=>l.el(4.8,13.5-o,5.4,5.4,'b'),0);g.kazdy((x,y,c)=>{const X=x-4.5,Y=y-13.5+o,r=Math.hypot(X,Y);if(c!=='b'||r>5||x>10)return 0;let u=(Math.atan2(Y,X)-r*0.6+(d?0.8:0))%Math.PI;if(u<0)u+=Math.PI;return r<1.6?'N':u<1.3?(r<3.4?'G':'C'):0;});
        g.cast(l=>l.line([[9,28],[6,32]],'M',5),{M:['i','m']});g.cast(l=>l.box(2,30-o,8,34-o,'A'),{A:['h','a']});
        // chapadlová ruka
        g.cast(l=>l.line([[27,28],[31,32]],'M',5),{M:['i','m']});g.cast(l=>l.line([[31,33],[33,30+o],[34,26+o]],'A',2),{A:['h','a']});g.cast(l=>l.line([[31,34],[28,32],[28,29-o]],'A',2),{A:['h','a']});g.cast(l=>l.box(28,33,33,36,'A'),{A:['h','a']});
      },
      lo: [[6, 10, ['vNvNvN']]]
    }
  });
})();
