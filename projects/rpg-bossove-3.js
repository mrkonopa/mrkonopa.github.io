/* RPG Matematika 3 (Kouzelný les) — 21 bossů, každá mise má svého protivníka (23. 12. 2026).
   Malíř a zásady: `rpg-bossove.js`. Hrají osmiletí: zvířata jsou spíš uličníci než příšery. */
(function () {
  'use strict';
  if (!window.RPGBossove) return;
  const { zr, znak } = window.RPGBossove;

  /* Oči má každý svoje (Vojta 23. 12. 2026: „všichni úplně stejný model očí“): tvar je šablona po bodech u postavy, druhé oko
     je zrcadlené, zornice ne (oba koukají na hrdinu). Souřadnice i zornice na sudých bodech, aby oko přežilo hrubou verzi.
     Obrys = tmavý odstín těla: černý se přes kořen nosu spojil a z očí byly brýle; null = bez obrysu. */
  const oko = (g, x, y, tvar, obrys = 'a') => g.cast(l => l.px(x, y, tvar), 0, obrys);
  const oci = (g, x1, x2, y, tvar, [dx, dy, zornice] = [0, 0, []], obrys) => {
    oko(g, x1, y, tvar, obrys); oko(g, x2, y, tvar.map(r => [...r].reverse().join('')), obrys);
    for (const x of [x1, x2]) g.px(x + dx, y + dy, zornice);
  };
  const ZOR = ['vv', 'vv'];

  window.RPGBossove.pridej(3, {
    '1-1': {   // HLEMÝŽĎ POČTÁŘ
      pal: {A:'#e8c890',h:'#fff2cc',a:'#a87c48',B:'#d8703a',i:'#ffb878',b:'#8a3a1c',v:'#2a1a12',Y:'#ffd84a',S:'#e8606a',D:'#8a5a34'},
      kresli(g, d) {
        // noha a krk
        g.cast(l=>l.poly([[2,38],[12,37],[33,40],[35.4,46.6],[1,46.6]],'A'),{A:['h','a',1]});
        g.cast(l=>l.poly([[3,20],[14,20],[16,42],[2,42]],'A'),{A:['h','a',1]});
        // ulita se spirálou
        g.cast(l=>l.el(22.5,25,13,13.6,'B'),{B:['i','b',1]});
        g.kazdy((x,y,c)=>{const X=x-22.5,Y=y-25,r=Math.hypot(X,Y*0.96);if(!'Bib'.includes(c)||r>9.8)return 0;let u=(Math.atan2(Y,X)/(2*Math.PI)+1)%1;return ((r/4.6-u)%1+1)%1<0.36?'b':0;});
        // tykadla s očima
        g.cast(l=>l.line([[6,18],[4,11]],'A',3),{A:['h','a']});g.cast(l=>l.line([[11,18],[13,11]],'A',3),{A:['h','a']});
        g.cast(l=>l.poly([[2,18],[5,16],[12,16],[15,19],[15,27],[2,27]],'A'),{A:['h','a',1]});
        const o=d?0:2;for(const[x,y]of[[2,4+o],[10,4+(d?2:0)]])oko(g,x,y,['hhhhhh','AAAAAA','aaaaaa','WWvvWW','WWvvWW','WWWWWW'],'K');
        g.box(4,23,11,23,'v').set(3,22,'v').set(12,22,'v').box(4,20,5,21,'S').box(11,20,12,21,'S');
        // tabulka s číslem
        g.cast(l=>l.box(1,30,18,43,'D'),{D:['i','b']});g.box(2,31,17,42,'v');znak(g,4,32,'1','W');znak(g,10,32,'0','Y');
        g.uklid('Aha',3).set(31,30,'B').set(31,31,'B');
      },
      lo: [[3, 11, ['vvvv']]]
    },
    '1-2': {   // BERUŠKA SOUDKYNĚ
      pal: {A:'#e43a34',h:'#ff9a84',a:'#96201e',v:'#1e1a28',V:'#3a3450',u:'#6a6288',L:'#f4f2fa',l:'#b4aec8',B:'#a8703c',b:'#5e3a1c',j:'#dca868',U:'#fff6dc',Y:'#ffc83a'},
      kresli(g, d) {
        // nožičky a krovky s tečkami
        for(const x of [9,21])g.cast(l=>l.box(x,42,x+5,46,'V'),{V:['u','v']});
        g.cast(l=>l.el(17.5,31,14,13.6,'A'),{A:['h','a',1]});g.line([[17,20],[17,44]],'v',2);
        for(const[x,y]of[[12,30],[22,29],[12,39],[23,39]])g.el(x,y,2.6,2.6,'v');
        // hlava, tykadla
        for(const s of [0,1]){const z=s?zr:p=>p;g.cast(l=>{l.line(z([[11,8],[6,4]]),'V',1);const[[x]]=z([[s?5:4,0]]);l.box(x,2,x+1,3,'u')});}
        g.cast(l=>l.el(17.5,13,9.6,8.6,'V'),{V:['u','v',1]});
        // soudcovská paruka
        g.cast(l=>{l.el(17.5,5.8,6.6,3.8,'L');for(const x of [6.5,28.5])for(const y of [13,18.4])l.el(x,y,3.2,3,'L')},{L:['W','l']});
        oci(g,8,20,8,['..YYYY..','.YvvvvY.','YvvvWWWY','YWWWWWWY','YWWWWWWY','YWWWWWWY','.YWWWWY.','..YYYY..'],[2,4,ZOR],null);g.box(16,11,19,12,'Y');g.box(14,19,21,19,'U').box(15,20,20,20,'U');
        // kladívko
        const o=d?-3:0;g.cast(l=>l.line([[10,26],[6,28+o]],'V',3),{V:['u','v']});g.cast(l=>l.box(4,20+o,5,36+o,'B'),{B:['j','b']});g.cast(l=>l.box(0,16+o,9,21+o,'B'),{B:['j','b']});g.box(2,16+o,2,21+o,'b').box(7,16+o,7,21+o,'b');
        // cedulka se znaménkem
        g.cast(l=>l.line([[25,26],[30,29]],'V',3),{V:['u','v']});g.cast(l=>l.box(24,22,35,35,'U'),{U:['W','l']});
        g.px(26,24,['vv......','vvvv....','..vvvv..','....vvvv','....vvvv','..vvvv..','vvvv....','vv......'].map(r=>d?[...r].reverse().join(''):r));
      },
      lo: [[4, 4, ['.YY.', '.WWY', '.vWY', '.YY.']], [10, 4, ['.YY.', 'YWWY', 'YvWY', '.YY.']], [13, 12, ['vUUU', 'UvUU', 'UUvU', 'UvUU', 'vUUU', 'UUUU']]],
      lo1: [[13, 12, ['UUUv', 'UUvU', 'UvUU', 'UUvU', 'UUUv', 'UUUU']]]
    },
    '1-3': {   // CVRČEK SKOKAN
      pal: {A:'#8ac83a',h:'#dcf88a',a:'#4a7a1c',B:'#a8703c',b:'#5e3a1c',j:'#dca868',v:'#1c1a10',S:'#e8606a',Y:'#ffd84a',M:'#c8ecf0',E:'#f07a2a',F:'#ffd0a0',e:'#a83c10'},
      kresli(g, d) {
        // špalek s číslem 10
        g.cast(l=>l.box(5,34,32,46,'B'),{B:['j','b',1]});g.box(5,34,32,34,'j');znak(g,10,35,'1','Y');znak(g,18,35,'0','Y');
        const o=d?-2:0;
        // zadní skákací nohy
        g.cast(l=>l.line([[20,26+o],[32,13+o],[29,28+o/2],[33,32]],'A',4),{A:['h','a']});
        // křídlo a zadeček
        g.cast(l=>l.poly([[14,17+o],[22,16+o],[31,27+o],[27,31+o],[17,29+o]],'A'),{A:['h','a',1]});g.cast(l=>l.poly([[17,16+o],[23,16+o],[30,24+o],[24,25+o]],'M'),{M:['W','a']});
        for(const x of [13,19])g.cast(l=>l.line([[x,27+o],[x-3,30+o/2],[x-2,33]],'A',2),{A:['h','a']});
        // hlava a tykadla
        g.cast(l=>l.line([[9,8+o],[7,5+o],[2,4+o]],'a',2));g.cast(l=>l.line([[16,8+o],[18,5+o],[25,4+o]],'a',2));
        g.cast(l=>l.poly([[4,9+o],[9,6+o],[17,7+o],[21,12+o],[20,20+o],[14,25+o],[7,24+o],[3,17+o]],'A'),{A:['h','a',1]});
        const q=d?8:10;for(const x of [4,12])oko(g,x,q-2,['.EEEE.','EFFEEE','EFFEEE','EEEEEE','EEvvEE','EEvvEE','EEEEEe','.EEEe.']);g.line([[6,20+o],[9,22+o],[14,21+o]],'v').box(4,18+o,5,19+o,'S').box(17,18+o,18,19+o,'S');
      }
    },
    '2-1': {   // MUCHOMŮRKA
      pal: {A:'#e4342e',h:'#ff8a78',a:'#8e1a1c',L:'#f8f0dc',l:'#c4b48c',W:'#ffffff',v:'#2a1414',S:'#ff9aa8',G:'#ffe04a'},
      kresli(g, d) {
        // noha
        g.cast(l=>l.poly([[12,18],[23,18],[25,34],[29,46.6],[6,46.6],[10,34]],'L'),{L:['W','l',1]});for(const x of [12,17,23])g.box(x,43,x,45,'l');
        // sukýnka
        g.cast(l=>l.poly([[9,32],[26,32],[30,38],[26,36.6],[22,39],[17.5,37],[13,39],[9,36.6],[5,38]],'L'),{L:['W','l']});
        // klobouk, který se nafukuje
        const q=d?1.4:0;g.cast(l=>{l.el(17.5,17,16+q,16+q/2,'A');l.box(0,20,35,47,'.')},{A:['h','a',1]});g.cast(l=>l.box(2,19,33,21,'L'),{L:['L','l']});
        for(const[x,y,r]of[[9,8,3],[19,4,2.6],[27,9,3],[17.5,12,2.4],[4,15,2],[31,16,2]])g.el(x,y,r,r*0.86,'W');
        // tvář
        oci(g,10,20,24,['.vvvv.','vvvvvv','vvvvvv','vvvvvv','.vvvv.'],[2,2,['WW','WW']],'l');for(const s of [0,1])g.line((s?zr:p=>p)([[10,22],[16,24]]),'a',2);g.poly([[13,29.6],[22.6,29.6],[20,32],[15,32]],'v');
        // výtrusy
        for(const[x,y]of d?[[2,28],[32,30],[2,40]]:[[2,32],[32,26],[32,38]])g.cast(l=>l.box(x,y,x+1,y+1,'G'));
      }
    },
    '2-2': {   // HLADOVÁ HOUSENKA
      pal: {A:'#a8d84a',h:'#ecff9c',a:'#5a8a1c',B:'#5aa0d8',H:'#ff9a3a',j:'#ffd08a',b:'#a84e1c',G:'#3f9a4a',g:'#8ae07a',e:'#1e5a2c',v:'#1c2010',S:'#c83a4a',W:'#ffffff'},
      kresli(g, d) {
        const o=d?1:0;
        // článkované tělo od ocasu k hlavě
        for(const[x,y,r]of[[31,41,4.2],[25,40.6-o*2,5],[18,40.6,5.6],[11,38.6-o,6],[10,30,6.4]]){g.cast(l=>l.el(x,y,r,r,'A'),{A:['h','a',1]});}
        for(const[x,y]of[[8,28],[8,38],[18,38],[24,38-o*2],[30,38]])g.box(x,y,x+1,y+1,'B');
        for(const x of [30,24,17,10])g.cast(l=>l.box(x,45,x+2,46,'H'),{H:['j','b']});
        // list s okousaným okrajem
        g.cast(l=>{l.poly([[20,32],[20,20],[26,13],[35.4,10],[35.4,24],[30,32]],'G');l.el(21,19+o,3.4,3.4,'.');l.el(25.6,14.4+o,3,3,'.')},{G:['g','e',1]});g.line([[21,31],[33,13]],'e');g.line([[27,23],[33,23]],'e').line([[26,24],[26,30]],'e');
        // hlava s chocholkou
        g.cast(l=>l.poly([[10,6],[7,0.6],[12,3],[14,-0.6],[17,3],[21,0.6],[19,6]],'H'),{H:['j','b']});
        g.cast(l=>l.el(13,14,11,9.6,'A'),{A:['h','a',1]});
        oko(g,4,6,['..WWWW..','.WWWWWW.','WWWWWWWW','WWWWWWWW','WWWWWWWW','WWWWWWWW','.WWWWWW.','..WWWW..']);oko(g,16,8,['.WWWW.','WWWWWW','WWWWWW','WWWWWW','WWWWWW','.WWWW.']);g.px(6,10,ZOR).px(18,8+(d?2:0),ZOR);g.poly([[6,17],[19,17],[17,22],[9,22]],'v').box(10,20,15,21,'S').box(7,17,8,18,'W').box(16,17,17,18,'W');
        // ruce
        g.cast(l=>l.line([[15,28],[21,29]],'A',3),{A:['h','a']});
      }
    },
    '2-3': {   // MOTÝLÍ DUCH
      pal: {A:'#6a7af0',h:'#c4d0ff',a:'#3438a0',B:'#c86af0',i:'#f0c0ff',b:'#742a9c',L:'#eefcff',l:'#a4c8e0',v:'#1c1a3c',Y:'#ffe06a',S:'#ff9ac8'},
      kresli(g, d) {
        const w=d?3:0;
        // křídla mávají
        for(const s of [0,1]){const z=s?zr:p=>p;g.cast(l=>l.poly(z([[15,20],[10+w,6],[4+w,2],[0.6+w,6],[0.6+w,15],[5+w,21]]),'A'),{A:['h','a',1]});g.cast(l=>l.poly(z([[15,21],[6+w,22],[2+w,28],[5+w,37],[11+w/2,36],[15,29]]),'B'),{B:['i','b',1]});
          const[[x],[u]]=z([[6+w,0],[8+w,0]]);g.el(x,10,2.6,3,'Y');g.el(x,10,1.2,1.4,'v');g.el(u,29,2,2.4,'i');}
        // tykadla a tělo ducha
        for(const s of [0,1])g.cast(l=>l.line((s?zr:p=>p)([[14,9],[12,3],[9,2]]),'L',2));
        g.cast(l=>l.poly([[17.5,6],[25,9],[27,16],[25,24],[23,32],[25,38],[20,36],[17.5,41],[15,36],[10,38],[12,32],[10,24],[8,16],[10,9]],'L'),{L:['W','l',1]});
        oci(g,12,20,10,['.vv.','vvvv','vWWv','vWWv','vvvv','vAAv','vAAv','.vv.'],undefined,'l');g.box(15,21,20,22,'v').box(16,23,19,23,'v');g.box(10,19,11,20,'S').box(24,19,25,20,'S');
        // otazník hádanky
        g.px(15,26,['vvvvvv','vv..vv','....vv','..vvvv','..vv..','......','..vv..','..vv..']);
      }
    },
    '3-1': {   // LSTIVÁ LIŠKA
      pal: {A:'#f07a24',h:'#ffc07a',a:'#a8440e',L:'#fff4e4',l:'#d0b494',v:'#2a1810',G:'#3f9a5a',g:'#9ae8a4',e:'#1e5a34',Y:'#ffe06a',S:'#3a2018'},
      kresli(g, d) {
        // ocas
        const o=d?-2:0;g.cast(l=>l.poly([[24,44],[31,42],[35.4,34],[35,25+o],[31.6,16+o],[29,22+o],[27,28],[25,34],[21,38]],'A'),{A:['h','a',1]});g.kazdy((x,y,c)=>x>25&&y<25+o+(x%4<2?1:0)?{A:'L',h:'W',a:'l'}[c]||0:0);
        // tělo a tlapky
        g.cast(l=>l.poly([[10,26],[24,26],[28,38],[27,46.6],[7,46.6],[7,38]],'A'),{A:['h','a',1]});g.cast(l=>l.poly([[13,28],[21,28],[22,38],[17,43],[12,38]],'L'),{L:['W','l']},'a');
        for(const x of [7,20])g.cast(l=>l.box(x,42,x+6,46,'S'),{S:['a','S']});
        // uši
        for(const s of [0,1]){const z=s?zr:p=>p;g.cast(l=>l.poly(z([[5,14],[4,0.6],[14,7]]),'A'),{A:['h','a']});g.poly(z([[6,10],[6,4],[11,8]]),'S');}
        // hlava s bílými lícemi
        g.cast(l=>l.poly([[5,10],[12,6],[23,6],[30,10],[31,17],[26,23],[17.5,28],[9,23],[4,17]],'A'),{A:['h','a',1]});
        g.poly([[5,17],[12,20],[17.5,20],[23,20],[30,17],[26,22.6],[17.5,27.4],[9,22.6]],'L');
        oci(g,6,22,12,['vv......','vvvvv...','YYYvvvv.','YYYYYYvv','.YYYYYY.','..YYYY..'],[2,2,['vv','vv','vv']]);g.cast(l=>l.poly([[15,21],[20,21],[17.6,24]],'v'));g.line([[12,24],[17,26],[23,23]],'v');
        // šátek s násobením
        g.cast(l=>l.poly([[8,27],[27,27],[25,32],[10,32]],'G'),{G:['g','e']});g.cast(l=>l.el(17.5,32,4.6,4.4,'Y'),0);g.px(15,30,['vv..vv','.vvvv.','..vv..','.vvvv.','vv..vv']);
      },
      lo: [[3, 6, ['vv..', 'YvYv', 'aYYa']], [11, 6, ['..vv', 'vYvY', 'aYYa']], [6, 14, ['.YYYY.', 'YvYYvY', 'YYvvYY', 'YYvvYY', 'YvYYvY', '.YYYY.']]]
    },
    '3-2': {   // VLČÍ MLÁDĚ
      pal: {A:'#8fa4c4',h:'#dce8fa',a:'#4e6284',L:'#f4f8ff',l:'#b4c0d8',v:'#1a2032',S:'#ff9aa8',Y:'#ffd23a',j:'#fff4b0',y:'#a87410',n:'#2c3448',C:'#3a8ae8'},
      kresli(g, d) {
        const o=d?1:0;
        // ocásek
        g.cast(l=>l.poly([[25,42],[32,38-o*2],[34.6,30-o*3],[29,33-o],[24,36]],'A'),{A:['h','a',1]});
        // tělíčko
        g.cast(l=>l.poly([[11,27],[24,27],[27,36],[26,46.6],[9,46.6],[8,36]],'A'),{A:['h','a',1]});g.cast(l=>l.el(17.5,37,5,6,'L'),{L:['W','l']},'a');
        for(const x of [7,20])g.cast(l=>l.box(x,42,x+7,46,'A'),{A:['h','a']});
        // uši a hlava s rozčepýřenými lícemi
        for(const s of [0,1])g.cast(l=>l.poly((s?zr:p=>p)([[3,16],[4,0.6],[15,9]]),'A'),{A:['h','a']});
        g.cast(l=>l.poly([[9,8],[26,8],[31,14],[34.4,20],[31,20],[32,25],[28,25],[24,29],[11,29],[7,25],[3,25],[4,20],[0.6,20],[4,14]],'A'),{A:['h','a',1]});
        for(const s of [0,1])g.poly((s?zr:p=>p)([[6,11],[6,4],[11,9]]),'S');
        g.poly([[15,8],[20,8],[19,14],[16,14]],'n');
        g.cast(l=>l.poly([[13,19],[22,19],[25,24],[21,28.6],[14,28.6],[10,24]],'L'),{L:['W','l']},'a');
        oci(g,8,22,12,['.CCCC.','CCCCCC','CCCCCC','CCCCCC','CCCCCC','.CCCC.'],[0,0,['......','.WWvv.','.WWvv.','.vvvv.','.vvvW.']],'L');g.cast(l=>l.poly([[14,18],[21,18],[20,21],[15,21]],'v'));g.set(16,18,'W');g.box(13,24,22,24,'v').box(16,25,19,27,'S');g.box(13,25,14,26,'W').box(21,25,22,26,'W');
        // dvě nuly na hraní
        for(const[x,q]of[[5,o*2],[30,-o*2]])g.cast(l=>{l.el(x,34+q,5,6,'Y');l.el(x,34+q,2.4,3.4,'.')},{Y:['j','y']});
        g.cast(l=>l.box(7,31,11,35,'A'),{A:['h','a']});g.cast(l=>l.box(24,31,28,35,'A'),{A:['h','a']});
      },
      lo: [[4, 6, ['WvC', 'vvC', 'CCC']], [11, 6, ['WvC', 'vvC', 'CCC']]]
    },
    '3-3': {   // MÝVAL ŠKODÍŠ
      pal: {A:'#9a94a4',h:'#dcd8e4',a:'#5a5464',L:'#f6f4fa',l:'#bab4c6',v:'#241e2c',n:'#3a3246',B:'#b07a44',j:'#e4b47c',b:'#6a4220',R:'#e8483e',r:'#96241e',Y:'#ffd84a'},
      kresli(g, d) {
        // pytel s kořistí a pruhovaný ocas
        g.cast(l=>l.poly([[22,20],[28,17],[33,20],[35.4,30],[34,40],[24,40]],'B'),{B:['j','b',1]});g.cast(l=>l.poly([[25,18],[27,13],[33,13],[32,18]],'B'),{B:['j','b']});g.line([[25,18],[32,18]],'v',2);
        g.cast(l=>l.line([[22,43],[30,45],[34,42-(d?2:0)]],'A',5),{A:['h','a']});g.kazdy((x,y,c)=>x>24&&y>38&&'Aha'.includes(c)&&x%5<2?'n':0);
        // tělo
        g.cast(l=>l.poly([[9,25],[22,25],[26,36],[25,46.6],[7,46.6],[6,36]],'A'),{A:['h','a',1]});g.cast(l=>l.el(15.6,36,5,7,'L'),{L:['W','l']},'a');
        for(const x of [6,18])g.cast(l=>l.box(x,43,x+7,46,'n'),{n:['a','v']});
        // hlava s maskou
        for(const s of [0,1]){const z=p=>s?p.map(([x,y])=>[31-x,y]):p;g.cast(l=>l.poly(z([[4,10],[5,1],[11,5]]),'A'),{A:['h','a']});g.poly(z([[6,7],[6.4,4],[9,6]]),'n');}
        g.cast(l=>l.poly([[7,5],[24,5],[29,12],[28,20],[22,26],[9,26],[3,20],[2,12]],'A'),{A:['h','a',1]});
        g.poly([[3,12],[13,10],[15.6,13],[18,10],[28,12],[28,18],[21,21],[10,21],[3,18]],'n');g.box(15,6,16,11,'n');g.poly([[10,20],[21,20],[22,24],[18,26],[13,26],[9,24]],'L');
        oci(g,6,20,14,['WWWWWW','WWWWWW','WWWWWW','.WWWW.'],[2,0,ZOR],'v');g.cast(l=>l.box(13,19,18,21,'v'));g.set(14,19,'W');g.line([[11,23],[15,24],[21,23]],'v');
        // tři jablka v tlapkách
        for(const[x,y]of[[2,30+(d?-2:0)],[8,34],[2,38]])g.cast(l=>l.box(x+1,y,x+4,y+5,'R').box(x,y+1,x+5,y+4,'R'),{R:['W','r']}).box(x+2,y,x+3,y,'b');
        g.cast(l=>l.line([[10,27],[14,30],[12,32]],'A',3),{A:['h','a']});
      }
    },
    '4-1': {   // LAKOMÁ VEVERKA
      pal: {A:'#c8622a',h:'#ffb47c',a:'#7c3212',L:'#fff0dc',l:'#d0ac84',v:'#2a140a',B:'#b8843c',j:'#f0cc84',b:'#6e4818',C:'#7a4a20',c:'#4a2a10',S:'#ff9a8a'},
      kresli(g, d) {
        // ocas stočený nad záda
        const o=d?1:0;g.cast(l=>l.poly([[22,45],[31,42],[35,32],[34.6,18],[31,8-o],[25,4-o],[20,8-o],[24,12],[27,18],[27,28],[23,36]],'A'),{A:['h','a',1]});g.line([[26,8],[30,16],[31,28],[28,38]],'h',2);
        // tělo
        g.cast(l=>l.poly([[8,26],[21,26],[26,36],[25,46.6],[6,46.6],[5,36]],'A'),{A:['h','a',1]});
        for(const x of [5,18])g.cast(l=>l.box(x,43,x+7,46,'A'),{A:['h','a']});
        // uši se štětičkami a hlava
        for(const s of [0,1]){const z=p=>s?p.map(([x,y])=>[29-x,y]):p;g.cast(l=>l.poly(z([[4,12],[3,0.6],[10,7]]),'A'),{A:['h','a']});}
        g.cast(l=>l.poly([[6,7],[23,7],[28,14],[27,22],[21,27],[8,27],[2,22],[1,14]],'A'),{A:['h','a',1]});
        g.poly([[3,19],[14.6,17],[26,19],[21,26],[8,26]],'L');
        oci(g,6,20,12,['.vv.','vWWv','vWWv','vvvv','vvvv','.vv.'],undefined,'L');g.line([[4,9],[10,11]],'a',2).line([[25,9],[19,11]],'a',2);g.cast(l=>l.box(13,18,16,19,'v'));g.box(13,22,16,25,'W').box(14,22,15,25,'l').box(12,21,17,21,'v');
        // velký žalud, který nikomu nedá, a dva v zásobě
        const zalud=(x,y,r)=>{g.cast(l=>l.poly([[x-r,y-r*0.4],[x+r,y-r*0.4],[x+r*0.9,y+r*0.7],[x,y+r*1.7],[x-r*0.9,y+r*0.7]],'B'),{B:['j','b',r>3?1:0]});g.cast(l=>{l.poly([[x-r*1.2,y-r*0.3],[x-r*0.8,y-r*1.2],[x+r*0.8,y-r*1.2],[x+r*1.2,y-r*0.3]],'C');l.box(x-1,y-r*1.6,x,y-r*1.2,'C')},{C:['B','c']});};
        zalud(14.5,34-o,6);
        for(const s of [0,1])g.cast(l=>l.line(s?[[25,30],[26,36],[22,38]]:[[4,30],[3,36],[7,38]],'A',4),{A:['h','a']});
      },
      lo: [[3, 6, ['Wv']], [10, 6, ['Wv']]]
    },
    '4-2': {   // JEŽEK BODLINÁČ
      pal: {A:'#e8c49a',h:'#fff0d8',a:'#a87c50',B:'#7a5638',j:'#c49a6c',b:'#422a18',v:'#22140c',R:'#e8403a',r:'#8e1e1c',G:'#5ab84a',S:'#ff9a8a'},
      kresli(g, d) {
        // bodlinatý kožich: velké zuby po obvodu, uvnitř řady stříšek
        const o=d?1:0;g.cast(l=>l.poly([[9,15],[12,8],[16,12],[19,4+o],[22,11],[27,6],[27,14],[33,11+o],[30.6,19],[35.4,19],[31.6,25],[35.4,27+o],[31.4,31],[35,35],[30,37],[32,43+o],[26,42],[24,45],[10,44]],'B'),{B:['j','b',1]});
        for(const[x,y]of[[22,14],[26,19],[22,24],[27,26],[23,31],[27,34],[23,38]])g.px(x,y,['..j..','.jbb.','jb..b']);
        // bříško a nožky
        g.cast(l=>l.poly([[7,24],[18,23],[23,31],[22,43],[7,43],[4,33]],'A'),{A:['h','a',1]});for(const x of [5,17])g.cast(l=>l.box(x,43,x+6,46,'A'),{A:['h','a']});
        // hlava s čumáčkem
        g.cast(l=>l.poly([[7,14],[17,12],[22,18],[21,26],[14,30],[6,28],[1,24],[2,20]],'A'),{A:['h','a',1]});g.cast(l=>l.el(2.6,22,2.6,2.4,'v'));g.set(2,21,'W');
        for(const x of [6,14])oko(g,x,16,['hAAAAA','AAAAAa','vvvvvv','vvvWWW','vvvWWW','.WWWW.']);g.line([[6,27],[10,27],[13,25]],'v').box(14,24,16,25,'S');
        // jablka na bodlinách a jedno, které zbylo
        const jablko=(x,y)=>{g.cast(l=>l.el(x,y,3.6,3.4,'R'),{R:['W','r',1]});const u=x>>1<<1,v=(y-4)>>1<<1;g.cast(l=>l.box(u,v,u+1,v+1,'G'));};
        jablko(15,8);jablko(29,12);jablko(5,38+(d?-2:0));
        g.cast(l=>l.line([[14,32],[9,35]],'A',3),{A:['h','a']});
      }
    },
    '4-3': {   // JEZEVEC HRABAL
      pal: {A:'#7c8290',h:'#c4cad6',a:'#444a58',L:'#fafafa',l:'#c0c4cc',v:'#1c1c24',n:'#30323e',B:'#8a5a34',j:'#c8925c',b:'#4e2e18',D:'#d4dce8',d:'#7a8498',S:'#ff9aa8'},
      kresli(g, d) {
        // hromada hlíny
        g.cast(l=>l.poly([[0.6,46.6],[4,40],[10,37],[14,40],[22,42],[30,38],[35.4,46.6]],'B'),{B:['j','b',1]});for(const[x,y]of[[8,43],[16,45],[27,43]])g.box(x,y,x+1,y,'j');
        // tělo
        g.cast(l=>l.poly([[9,24],[27,24],[32,34],[30,44],[7,44],[5,34]],'A'),{A:['h','a',1]});g.poly([[14,28],[22,28],[25,34],[23,42],[13,42],[11,34]],'n');
        // uši a pruhovaná hlava
        for(const s of [0,1])g.cast(l=>l.el(s?28:7.6,7,3.6,3.6,'n'),{n:['l','v']});
        g.cast(l=>l.poly([[9,4],[26,4],[31,11],[30,19],[24,26],[11,26],[5,19],[4,11]],'L'),{L:['W','l',1]});
        for(const s of [0,1])g.poly((s?zr:p=>p)([[7,8],[12,4.6],[15,6],[16,16],[13,23],[7,20],[5,13]]),'n');g.box(16,6,19,18,'L');
        oci(g,8,22,12,['WWW...','WWWWW.','WWWWWW','.WWWWW'],[2,2,ZOR],'v');g.cast(l=>l.poly([[14,20],[21,20],[19,24],[16,24]],'v'));g.set(15,21,'W');g.box(14,26,21,26,'v');
        // rýč zaražený do hlíny
        const o=d?-2:0;g.cast(l=>l.box(3,20+o,4,38+o,'B'),{B:['j','b']});g.cast(l=>l.box(1,18+o,6,20+o,'B'),{B:['j','b']});g.cast(l=>l.poly([[0.6,37+o],[7.4,37+o],[7.4,42+o],[4,46+o],[0.6,42+o]],'D'),{D:['W','d']});
        // tlapy s drápy
        for(const s of [0,1]){const q=s?0:o,x=s?27:1,y=s?32:26;g.cast(l=>l.line(s?[[28,28],[32,32]]:[[10,28],[6,28+q]],'A',5),{A:['h','a']});g.cast(l=>l.box(x,y+q,x+7,y+3+q,'n'),{n:['a','v']});for(const u of [1,3,5])g.box(x+u,y+4+q,x+u,y+5+q,'L');}
      }
    },
    '5-1': {   // STARÝ DUB
      pal: {A:'#8a5a34',h:'#d49c68',a:'#4e2e18',G:'#6ab83a',g:'#c4f07a',e:'#2e6a24',v:'#1e120a',Y:'#ffe06a',y:'#c08a1c',R:'#e85a4a',S:'#a8703c'},
      kresli(g, d) {
        const o=d?1:0;
        // kořeny a kmen
        g.cast(l=>l.poly([[8,14],[27,14],[26,36],[29,42],[34,46.6],[24,46.6],[21,43],[17.5,46.6],[13,43],[10,46.6],[1,46.6],[7,42],[10,36]],'A'),{A:['h','a',1]});
        for(const[x,y]of[[12,40],[23,40],[17,42]])g.line([[x,y],[x,y+3]],'a');
        // větve drží trojúhelník
        g.cast(l=>l.line([[11,31],[8,31],[6,31+(d?-2:0)]],'A',3),{A:['h','a']});g.cast(l=>l.line([[24,30],[30,33],[32,29+o]],'A',3),{A:['h','a']});g.cast(l=>l.line([[32,30+o],[34,25+o]],'A',2));
        // koruna
        g.cast(l=>{for(const[x,y,r]of[[8,12,7.6],[27,12,7.8],[17.5,8,9],[12,6,6],[24,6,6],[17.5,14,8]])l.el(x+(d&&x>20?0.6:0),y,r,r*0.86,'G')},{G:['g','e',1]});for(const[x,y]of[[7,10],[14,5],[24,8],[29,14],[19,12]])g.box(x,y,x+2,y,'g').box(x+1,y+1,x+3,y+1,'e');
        for(const[x,y]of[[5,14],[31,10],[21,4]])g.box(x,y,x+1,y+1,'R');
        // tvář v kůře
        oci(g,10,20,24,['WWWWWW','WWWWWW','WWWWWW','WWWWWW','.WWWW.'],[2,2,ZOR]);for(const s of [0,1])g.cast(l=>l.poly((s?zr:p=>p)([[7,20],[13,20],[17,23],[15,24],[11,23],[8,23.6]]),'G'),{G:['g','e']},'e');g.cast(l=>l.poly([[16,28],[20,28],[21,32],[15,32]],'S'),{S:['h','a']});g.poly([[12,34],[24,34],[21,38.6],[15,38.6]],'v').box(14,34,15,35,'Y').box(20,34,21,35,'Y');
        // trojúhelník z větviček
        const q=d?-2:0;g.cast(l=>{l.poly([[5.6,32+q],[12,45.6+q],[-0.6,45.6+q]],'Y');l.poly([[5.6,37.4+q],[8.6,43.4+q],[2.8,43.4+q]],'v')},{Y:['W','y']});g.cast(l=>l.box(4,30+q,7,33+q,'A'),{A:['h','a']});
      },
      lo: [[0, 17, ['..KYK..', '..KYK..', '.KYvYK.', '.KYvYK.', 'KYvvvYK', 'KYYYYYK']]],
      lo1: [[0, 16, ['..KYK..', '..KYK..', '.KYvYK.', '.KYvYK.', 'KYvvvYK', 'KYYYYYK', 'KKhaaaK']]]
    },
    '5-2': {   // DŘEVĚNÝ GOLEM
      pal: {A:'#b07a44',h:'#eec48c',a:'#6a4220',R:'#f0d8a4',r:'#b8905a',v:'#22140a',Y:'#b8ff5a',G:'#5ab84a',g:'#b4f08a',e:'#2a6a2c',S:'#e8483e',s:'#ff9a88'},
      kresli(g, d) {
        const letokruhy=(x,y,n)=>{g.cast(l=>l.box(x,y,x+n,y+n,'R'),{R:['R','r']},'a');g.box(x+2,y+2,x+n-2,y+n-2,'r');if(n>5)g.box(x+3,y+3,x+n-3,y+n-3,'R');};
        // nohy
        for(const x of [7,20])g.cast(l=>l.box(x,37,x+8,46,'A'),{A:['h','a',1]});for(const x of [10,23])g.line([[x,40],[x,45]],'a');
        // obdélníkový trup
        g.cast(l=>l.box(6,19,29,37,'A'),{A:['h','a',1]});for(const y of [24,30,34])g.line([[8,y],[27,y]],'a');letokruhy(12,23,11);
        // paže z polen
        for(const s of [0,1]){const q=s?-d*2:d*2,x=s?30:0;g.cast(l=>l.box(s?29:1,19,s?34:6,30+q,'A'),{A:['h','a']});g.cast(l=>l.box(x,29+q,x+5,38+q,'A'),{A:['h','a',1]});g.box(x+1,34+q,x+4,37+q,'R').box(x+2,35+q,x+3,36+q,'r');}
        // čtvercová hlava
        g.cast(l=>l.box(9,4,26,19,'A'),{A:['h','a',1]});for(const x of [12,23])g.line([[x,5],[x,8]],'a');
        g.box(11,9,16,13,'v').box(19,9,24,13,'v');g.box(12,10,15,12,'Y').box(20,10,23,12,'Y').box(12,11,13,12,'v').box(20,11,21,12,'v');g.box(12,16,23,17,'v');for(const x of [14,18,21])g.box(x,16,x,16,'R');
        // výhonek a houba
        g.cast(l=>l.line([[20,4],[20,0]],'G',2));g.cast(l=>l.poly([[21,2],[25,-0.6],[28,1.4],[24,4]],'G'),{G:['g','e']});g.cast(l=>l.box(3,16,5,18,'R'));g.cast(l=>l.poly([[0.6,16],[2,12],[6,12],[8,16]],'S'));g.box(3,13,4,13,'W');
      },
      lo: [[6, 12, ['RRRRRR', 'RrrrrR', 'RrRRrR', 'RrRRrR', 'RrrrrR', 'rrrrrr']]]
    },
    '5-3': {   // LISTOVÝ PŘÍZRAK
      pal: {A:'#e8862a',h:'#ffd07a',a:'#9a4412',B:'#d84a2a',i:'#ff9a74',b:'#8a2214',Y:'#ffd23a',j:'#fff4b0',y:'#b07c10',v:'#2a1208',W:'#ffffff'},
      kresli(g, d) {
        const o=d?1:0;
        // list: kosočtverec se žilkou
        const list=(x,y,r,[c,s,t],k)=>{g.cast(l=>l.poly([[x,y-r*1.3],[x+r,y],[x,y+r*1.3],[x-r,y]],c),{[c]:[s,t]});g.line([[x,y-r+1],[x,y+r]],t);if(k)g.line([[x-r/2,y],[x,y+1]],t);};
        const O=['A','h','a'],C=['B','i','b'],Z=['Y','j','y'];
        // plášť z listí
        for(const[x,y,r,c]of[[7,31+o,5,C],[28,31-o,5,Z],[14,33-o,4.6,Z],[21,33+o,4.6,O],[5,23,5,Z],[30,23,5,O],[11,28,6,O],[24,28,6,C],[17.5,29,6,C]])list(x,y,r,c,1);
        // hlava = javorový list
        g.cast(l=>l.poly([[17.5,0.4],[21,6],[26,3],[26,8],[33,8],[30,14],[33.6,18],[27,20],[26,26],[20,24],[17.5,28],[15,24],[9,26],[8,20],[1.4,18],[5,14],[2,8],[9,8],[9,3],[14,6]],'A'),{A:['h','a',1]});
        g.line([[17,3],[17,8]],'a',2);
        oci(g,6,22,10,['vv......','vvvv....','vvYYvv..','vvYYvvvv','vvvvvvvv','.vvvvvv.']);g.poly([[12,18],[23,18],[21,22],[19,20.4],[17.5,22.6],[16,20.4],[14,22]],'v');
        // poletující lístky
        for(const[x,y,c]of d?[[2,32,O],[33,29,C]]:[[2,35,O],[33,35,C]])g.cast(l=>l.poly([[x,y-3],[x+2.4,y],[x,y+3],[x-2.4,y]],c[0]),{[c[0]]:[c[1],c[2]]});
      }
    },
    '6-1': {   // MOUDRÁ SOVA
      pal: {A:'#c08a4a',h:'#f8d49a',a:'#74481c',L:'#fff2d8',l:'#d8b684',v:'#22160c',Y:'#ffb02a',y:'#a8640e',W:'#ffffff',D:'#ffe27a',d:'#b88a1c',C:'#5a3a9a',c:'#34205c',i:'#a48ae0'},
      kresli(g, d) {
        const o=d?2:0;
        // pařátky
        for(const x of [10,20]){g.cast(l=>l.box(x,43,x+5,46,'Y'),{Y:['D','y']});g.box(x+2,45,x+2,46,'v');}
        // tělo a křídla
        g.cast(l=>l.poly([[7,14],[28,14],[32,26],[30,38],[24,44],[11,44],[5,38],[3,26]],'A'),{A:['h','a',1]});
        g.cast(l=>l.poly([[11,24],[24,24],[26,34],[22,43],[13,43],[9,34]],'L'),{L:['W','l',1]},'a');for(const[x,y]of[[13,29],[18,29],[22,29],[15,33],[20,33],[13,37],[18,37],[22,37]])g.px(x,y,['a.a','.a.']);
        g.cast(l=>l.poly([[29,20],[34.6,28-o],[33,38-o],[28,40]],'A'),{A:['h','a',1]});
        // ušaté pírka a kruhy kolem očí
        for(const s of [0,1])g.cast(l=>l.poly((s?zr:p=>p)([[5,12],[4,1],[13,7]]),'A'),{A:['h','a']});
        g.cast(l=>l.poly([[6,8],[29,8],[32,15],[29,23],[6,23],[3,15]],'A'),{A:['h','a',1]});
        for(const x of [10.5,24.5])g.cast(l=>l.el(x,15,7,7,'L'),{L:['L','l']},'a');
        for(const x of [10,24]){g.cast(l=>l.el(x+0.5,15,4.8,4.8,'Y'),{Y:['D','y']});g.box(x-2,14,x+1,17,'v').box(x-2,14,x-1,15,'W');}
        g.cast(l=>l.poly([[3,5],[17.5,11],[32,5],[31,9],[17.5,15],[4,9]],'a'));g.line([[5,7],[17.5,12]],'A').line([[30,7],[17.5,12]],'A');
        g.cast(l=>l.poly([[14,16],[21,16],[17.6,24]],'Y'),{Y:['D','y']});
        // pravítko v křídle
        g.cast(l=>l.poly([[7,22],[3,28],[4,38],[9,38]],'A'),{A:['h','a',1]});
        g.cast(l=>l.box(0,20-o,4,45-o,'D'),{D:['W','d']});for(let y=22,i=0;y<45;y+=2,i++)g.box(0,y-o,i%3?1:3,y-o,'v');
        g.cast(l=>l.box(3,32,7,35,'A'),{A:['h','a']});
      }
    },
    '6-2': {   // HODINOVÝ SKŘÍTEK
      pal: {A:'#8ac85a',h:'#d8f8a0',a:'#4a7e2a',R:'#5a58c8',s:'#a8a8ff',r:'#8a1c24',q:'#322e80',Y:'#f0c040',j:'#fff0a8',y:'#a07014',L:'#fff8e4',l:'#d4c49c',v:'#241a14',D:'#7a8498',e:'#c4ccdc',d:'#444c60',B:'#7a5030',b:'#442814'},
      kresli(g, d) {
        // nohy v botách
        for(const x of [9,20]){g.cast(l=>l.box(x+1,40,x+4,43,'A'),{A:['h','a']});g.cast(l=>l.poly([[x-3,46.6],[x-2,43],[x+6,43],[x+6,46.6]],'B'),{B:['Y','b']});}
        // břicho = hodiny
        g.cast(l=>l.el(17.5,32,10.6,10,'Y'),{Y:['j','y',1]});g.el(17.5,32,8.2,7.8,'y');g.el(17.5,32,7.6,7.2,'L');
        for(const[x,y]of[[17,26],[17,37],[11,31],[23,31]])g.box(x,y,x+1,y+1,'v');g.line(d?[[17,32],[21,29]]:[[17,32],[17,28]],'v',2).line([[17,32],[14,33]],'r',2);
        // hlava s ušima
        for(const s of [0,1])g.cast(l=>l.poly((s?zr:p=>p)([[10,14],[1,10],[4,18],[10,20]]),'A'),{A:['h','a']});
        g.cast(l=>l.poly([[8,11],[27,11],[28,18],[23,24],[12,24],[7,18]],'A'),{A:['h','a',1]});
        oko(g,10,14,['aaaaaa','WWvvWW','WWvvWW','.WWWW.']);oko(g,20,12,['..YYYY..','.YeeeeY.','YeWWWWeY','YeWWWWeY','YeWWWWeY','YeWWWWeY','.YeeeeY.','..YYYY..'],'y');g.px(22,14,['vv','vv','vv']);g.cast(l=>l.el(17.5,18,2.6,2.6,'A'),{A:['h','a']});g.box(13,21,22,22,'v').box(14,21,15,21,'W').box(19,21,20,21,'W');
        // čepice
        g.cast(l=>l.poly([[7,11],[12,4],[20,0.6],[30,2],[33,7],[27,6],[28,11]],'R'),{R:['s','q',1]});g.cast(l=>l.box(6,9,29,11,'Y'),{Y:['j','y']});g.cast(l=>l.el(32,9,3,3,'Y'),{Y:['j','y']});g.box(31,10,32,11,'v');
        // klíček a závaží
        const o=d?-2:0;g.cast(l=>l.line([[8,28],[4,31+o]],'A',3),{A:['h','a']});g.cast(l=>l.box(3,20+o,4,34+o,'Y'),{Y:['j','y']});g.cast(l=>{l.el(3.6,18+o,3.6,3.4,'Y');l.el(3.6,18+o,1.4,1.4,'.')},{Y:['j','y']});g.box(5,24+o,6,25+o,'Y').box(5,28+o,6,28+o,'Y');g.cast(l=>l.box(2,30+o,6,33+o,'A'),{A:['h','a']});
        g.cast(l=>l.line([[27,28],[30,30]],'A',3),{A:['h','a']});g.cast(l=>{l.box(29,29,33,33,'D');l.box(30,30,32,33,'.')},{D:['e','d']});g.cast(l=>l.poly([[27,33],[35,33],[35.6,46],[25,46]],'D'),{D:['e','d',1]});znak(g,28,35,'1','L');
      },
      lo: [[10, 6, ['.YY.', 'YvWY', 'YWWY', '.YY.']]]
    },
    '6-3': {   // STRAKA ZLODĚJKA
      pal: {A:'#2c3866',h:'#7a94f0',a:'#161c3a',C:'#3aa0c8',c:'#1c5a80',i:'#9ae8ff',L:'#fafaff',l:'#b8bcd4',v:'#0e0e18',Y:'#ffd23a',j:'#fff6b8',y:'#b07c10',D:'#5a6078',S:'#ff6a7a'},
      kresli(g, d) {
        const o=d?1:0;
        // dlouhý ocas
        g.cast(l=>l.poly([[23,30],[29,30],[35.4,8+o*2],[31,4+o*2],[26,16]],'C'),{C:['i','c',1]});g.line([[27,28],[32,8+o*2]],'c');
        // hromádka mincí
        const mince=(x,y)=>{g.cast(l=>l.el(x,y+1,3.6,2,'y'));g.cast(l=>l.el(x,y,3.6,2,'Y'),{Y:['j','Y']},'y');};
        for(const[x,y]of[[8,42],[15,42],[22,42],[29,43],[5,45],[12,45],[19,45],[26,45],[32,45.4]])mince(x,y-0.6);
        // nohy, tělo
        for(const x of [15,21])g.cast(l=>l.box(x,36,x+1,41,'D'));
        g.cast(l=>l.poly([[12,14],[22,14],[29,22],[29,32],[23,38],[14,38],[9,31],[9,20]],'A'),{A:['h','a',1]});g.cast(l=>l.poly([[10,23],[16,22],[20,29],[18,37],[14,37],[10,31]],'L'),{L:['W','l']},'a');
        // křídlo
        g.cast(l=>l.poly([[17,20],[25,20],[31,30-o],[28,36-o],[22,33],[18,27]],'C'),{C:['i','c',1]});g.poly([[19,21],[24,21],[25,25],[20,25]],'L');g.line([[23,28],[28,34-o]],'c');
        // hlava a zobák s mincí
        g.cast(l=>l.el(15.5,10.6,8.6,8.4,'A'),{A:['h','a',1]});
        g.cast(l=>l.poly([[10,7],[4,10],[0.6,13],[10,13]],'D'),{D:['l','v']});g.cast(l=>l.poly([[10,14],[3,14],[9,17]],'D'),{D:['D','v']});
        oko(g,12,6,['.YYYY.','YvvvvY','YvWWvY','YvWvvY','YvvvvY','.YYYY.'],null);
        g.cast(l=>l.el(4,17+o*2,3.6,3.6,'Y'),{Y:['j','y']});g.box(3,15+o*2,4,18+o*2,'y');
        // náhrdelník
        g.line([[9,19],[13,21],[18,21],[21,19]],'y',2);for(const[x,y]of[[9,18],[13,20],[17,20],[21,18]])g.box(x,y,x+1,y+1,'Y');
      }
    },
    '7-1': {   // ŠEDÝ VLK
      pal: {A:'#94a0b4',h:'#e8eef8',a:'#525c72',L:'#f4f8ff',l:'#bcc6d8',v:'#10131e',Y:'#ffd23a',S:'#c83a4a',s:'#6e1a28',n:'#343c50'},
      kresli(g, d) {
        const o=d?1:0;
        // ocas a zadní část
        g.cast(l=>l.poly([[26,42],[28,34],[29,26-o*3],[33,18-o*3],[35.4,24-o*3],[35.4,34],[32,41]],'A'),{A:['h','a',1]});
        g.cast(l=>l.poly([[10,22],[25,22],[28,32],[28,46.6],[21,46.6],[20,41],[14,41],[13,46.6],[6,46.6],[6,32]],'A'),{A:['h','a',1]});
        for(const x of [5,20])g.cast(l=>l.box(x,42,x+8,46,'A'),{A:['h','a']});for(const x of [7,10,22,25])g.box(x,45,x,46,'v');
        // hříva
        g.cast(l=>l.poly([[6,18],[29,18],[31,25],[28,28],[28,33],[23,31],[21,37],[17,33],[13,37],[12,31],[7,33],[7,28],[4,25]],'L'),{L:['W','l',1]});
        // uši
        for(const s of [0,1]){const z=s?zr:p=>p;g.cast(l=>l.poly(z([[6,12],[6,-0.6],[15,6]]),'A'),{A:['h','a']});g.poly(z([[8,8],[8,3],[12,6]]),'n');}
        // hlava s jizvou
        g.cast(l=>l.poly([[8,6],[27,6],[32,14],[30,20],[25,22],[23,28],[12,28],[10,22],[5,20],[3,14]],'A'),{A:['h','a',1]});g.poly([[15,6],[20,6],[19,14],[16,14]],'n');
        g.cast(l=>l.poly([[12,17],[23,17],[24,24],[21,28],[14,28],[11,24]],'L'),{L:['W','l']},'a');
        g.poly([[6,10],[16,14],[16,18],[8,18]],'v').poly([[29,10],[19,14],[19,18],[27,18]],'v');g.poly([[8,13],[15,15.6],[15,17],[9,17]],'Y').poly([[27,13],[20,15.6],[20,17],[26,17]],'Y');g.box(9,15,10,17,'v').box(20,15,21,17,'v');g.line([[25,8],[27,12]],'S');
        g.cast(l=>l.box(15,17,20,19,'v'));g.set(16,17,'W');
        g.box(12,22,23,26+o,'v');for(const x of [13,16,18,21])g.box(x,22,x+1,23,'W');g.box(14,25+o,15,25+o,'W').box(20,25+o,21,25+o,'W');g.box(16,25,19,26,'S');
      }
    },
    '7-2': {   // STÍN LESA
      pal: {A:'#4a4690',h:'#a8a4ff',a:'#2c2860',v:'#0a0818',N:'#7affc8',n:'#2a9a78',M:'#6a5ac8',T:'#7a6a9a',t:'#3e3260',u:'#b8a8dc'},
      kresli(g, d) {
        const o=d?1:0;
        // parohy z větví
        for(const s of [0,1]){const z=s?zr:p=>p;g.cast(l=>{l.line(z([[13,10],[8,6],[6,0]]),'T',2);l.line(z([[9,7],[3,6],[1,2]]),'T',2);l.line(z([[11,9],[12,2]]),'T',2)},{T:['u','t']});}
        // tělo ze stínu
        g.cast(l=>l.poly([[17.5,6],[26,9],[30,18],[32,28],[35-o,38],[30,35],[28+o,41],[23,36],[19-o,41],[15,36],[10+o,41],[7,35],[1+o,38],[4,28],[5,18],[9,9]],'A'),{A:['h','a',1]});
        for(const[x,y]of[[8,30],[26,32],[14,33],[21,31]])g.box(x,y,x+1,y+2,'M');
        // oči = dvě svítící nuly
        for(const x of [8,20]){g.cast(l=>{l.box(x,12,x+7,21,'N');l.box(x+2,14,x+5,19,'v')},{N:['N','n']},'v');}
        g.poly([[10,25],[25,25],[23,30],[21,27.6],[19,30],[17,27.6],[15,30],[13,27.6],[12,30]],'v');
        // dlouhé ruce
        for(const s of [0,1]){const z=s?zr:p=>p;g.cast(l=>l.line(z([[6,22],[2,27],[3,32-o]]),'A',3),{A:['h','a']});for(const x of [1,3,5]){const[[u]]=z([[x,0]]);g.box(u,33-o,u,35-o,'T');}}
        // světlušky
        for(const[x,y]of d?[[2,10],[32,10]]:[[2,14],[32,14]])g.cast(l=>l.box(x,y,x+1,y+1,'N'));
      }
    },
    '7-3': {   // KRÁL LESA
      pal: {A:'#b8763c',h:'#f8c488',a:'#6a3c16',L:'#fff0d8',l:'#d4b48a',T:'#e8c884',u:'#fff4cc',t:'#9a7434',G:'#3f9a4a',g:'#a4f08a',e:'#1c5a2c',Y:'#ffd23a',j:'#fff6b8',y:'#b07c10',v:'#1e1208',R:'#e8404a',C:'#6af0ff'},
      kresli(g, d) {
        const o=d?2:0;
        // plášť z listí s vysokým límcem
        g.cast(l=>l.poly([[8,29],[27,29],[33,36],[35.4,46.6],[0.6,46.6],[2,36]],'G'),{G:['g','e',1]});for(const[x,y]of[[4,38],[7,42],[2,43],[28,38],[31,43],[26,43]])g.px(x,y,['.gg.','ggee','.ee.']);
        g.cast(l=>l.poly([[12,30],[23,30],[24,46.6],[11,46.6]],'A'),{A:['h','a',1]});g.cast(l=>l.poly([[14,30],[21,30],[22,38],[17.5,45],[13,38]],'L'),{L:['W','l']},'a');
        // parohy
        for(const s of [0,1]){const z=s?zr:p=>p;g.cast(l=>{l.line(z([[12,13+o],[6,11+o],[2,6+o],[2,2+o]]),'T',2);l.line(z([[5,10+o],[7,2+o]]),'T',2);l.line(z([[10,12+o],[11,5+o]]),'T',2)},{T:['u','t']});}
        // uši a hlava
        for(const s of [0,1]){g.cast(l=>l.poly((s?zr:p=>p)([[11,16+o],[1.4,15+o],[4,20+o],[11,20+o]]),'A'),{A:['h','a']});}
        g.cast(l=>l.poly([[10,12+o],[25,12+o],[27,19+o],[24,26+o],[22,32+o],[13,32+o],[11,26+o],[8,19+o]],'A'),{A:['h','a',1]});
        g.cast(l=>l.poly([[14,24+o],[21,24+o],[23,29+o],[21,32+o],[14,32+o],[12,29+o]],'L'),{L:['W','l']},'a');g.cast(l=>l.box(15,25+o,20,27+o,'v'));g.set(16,25+o,'W');g.box(15,30+o,20,30+o,'v');
        g.line([[9,14+o],[15,16+o]],'a',2).line([[26,14+o],[20,16+o]],'a',2);
        for(const x of [10,20])g.box(x+1,16+o,x+4,22+o,'v').box(x,17+o,x+5,21+o,'v').box(x+2,18+o,x+3,19+o,'W').set(x+4,21+o,'A');
        // koruna
        g.cast(l=>l.poly([[13,14+o],[13,7+o],[15.4,10+o],[17.5,4+o],[19.6,10+o],[22,7+o],[22,14+o]],'Y'),{Y:['j','y']});g.box(17,10+o,18,12+o,'R');
        // spona pláště
        g.cast(l=>l.el(17.5,39,3,3,'Y'),{Y:['j','y']});g.box(17,38,18,39,'C');
      }
    }
  });
})();
