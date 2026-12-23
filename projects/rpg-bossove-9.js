/* RPG Matematika 9 (NULL_BYTE) — 21 bossů, každá mise má svého protivníka (22. 12. 2026).
   Malíř a zásady: `rpg-bossove.js`. */
(function () {
  'use strict';
  if (!window.RPGBossove) return;

  /* zrcadlení bodů pro pravou stranu */
  const zr = p => p.map(([x, y]) => [35 - x, y]);
  /* neonový blesk s bílým jádrem */
  const blesk = (g, p, c) => { g.cast(l => l.line(p, c, 2)); g.line(p, 'W'); };
  /* čočka = oko strojů: kovový kroužek, duhovka, zornice posunutá doleva a odlesk */
  const cocka = (g, x, y, r, [ram, stin, duha, svetlo]) => {
    g.cast(l => l.el(x, y, r, r, stin)); g.el(x - 0.5, y - 0.5, r - 0.5, r - 0.5, ram); g.el(x, y, r - 1.4, r - 1.4, 'K');
    g.el(x, y, r - 2.1, r - 2.1, duha); g.el(x - 0.7, y + 0.3, (r - 2) * 0.5, (r - 2) * 0.54, 'K');
    const u = Math.round(x - r * 0.42), v = Math.round(y - r * 0.42); g.box(u, v, u + 1, v + 1, 'W'); g.box(Math.round(x + r * 0.2), Math.round(y + r * 0.3), Math.round(x + r * 0.2) + 1, Math.round(y + r * 0.3), svetlo);
  };

  /* zbytky barev (nejvýš n bodů) uvězněné mezi obrysy dvou částí → obrys */
  const uklid = (g, barvy, n) => {
    const bylo = new Set();
    for (let y = 0; y < 48; y++) for (let x = 0; x < 36; x++) {
      if (bylo.has(y * 36 + x) || !barvy.includes(g.get(x, y))) continue;
      const kus = [[x, y]]; bylo.add(y * 36 + x); let volny = false;
      for (let i = 0; i < kus.length; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const u = kus[i][0] + a, v = kus[i][1] + b, c = g.get(u, v);
        if (barvy.includes(c)) { if (!bylo.has(v * 36 + u)) { bylo.add(v * 36 + u); kus.push([u, v]); } } else if (c !== 'K') volny = true;
      }
      if (!volny && kus.length <= (n || 3)) for (const [u, v] of kus) g.set(u, v, 'K');
    }
  };

  /* na pravém skloněném okraji dělá stínování osamělé světlé body → základní barva */
  const pravyOkraj = g => {
    const o = g.radky(), z = (x, y) => (o[y] || '')[x] || '.';
    g.kazdy((x, y, c) => c === 'h' && 'Kn'.includes(z(x, y - 1)) && 'Kn'.includes(z(x + 1, y)) && !'Kh'.includes(z(x - 1, y)) ? 'A' : 0);
  };

  const SADA = {
    '1-1': {   // STRÁŽNÍ BOT
      pal: {A:'#4d638c',h:'#93abd4',a:'#2c3b5c',B:'#36456a',b:'#222c46',C:'#19e6e6',c:'#0d8a8f',S:'#f03246',s:'#ff9aa4',D:'#a3b0c8',d:'#5b6780',Y:'#ffd84a'},
      kresli(g, d) {
        // cedule „zákaz vjezdu“
        g.cast(l=>l.box(29,17,30,45,'D'),{D:['D','d']});g.cast(l=>l.el(29.5,11.5,5,5,'S'),{S:['s','S']});g.box(26,11,33,12,'W');
        // nohy a boty
        g.cast(l=>l.box(10,37,14,43,'B').box(19,37,23,43,'B'),{B:['A','b']});g.box(10,40,14,40,'b').box(19,40,23,40,'b');
        g.cast(l=>l.poly([[7,43],[15,42.6],[15,47],[6,47]],'A').poly([[19,42.6],[27,43],[28,47],[19,47]],'A'),{A:['h','a']});
        // trup
        g.cast(l=>l.poly([[7,20],[27,20],[28,26],[24,38],[10,38],[6,26]],'A'),{A:['h','a',1]});g.box(11,35,23,37,'B').box(16,35,18,37,'Y');
        g.cast(l=>l.poly([[13,23],[22,23],[22,28],[17.5,33],[13,28]],'C'),{C:['C','c']});g.box(16,24,18,26,'K').box(17,27,17,29,'K').set(15,25,'K').set(19,25,'K');
        // pravá paže drží ceduli
        g.cast(l=>l.line([[26,24],[29,29]],'B',5),{B:['A','b']});g.cast(l=>l.box(27,29,32,33,'A'),{A:['h','a']});
        // levá paže s obuškem
        g.cast(l=>l.box(3,14-d,4,31-d,'D'),{D:['D','d']});g.cast(l=>l.box(2,7-d,5,14-d,'C'),{C:['W','c']});
        g.cast(l=>l.line([[8,24],[4,29-d]],'B',5),{B:['A','b']});g.cast(l=>l.box(1,27-d,6,31-d,'A'),{A:['h','a']});
        if(d)g.px(0,3,['.C...C.','C..C..C','...C...']);else g.px(0,4,['...C...','.C...C.']);
        // hlava s majákem
        g.box(11,19,22,22,'K');
        g.cast(l=>l.box(14,2,19,6,'S'));g.box(d?14:17,2,d?16:19,5,'s').box(d?15:18,3,d?15:18,4,'W');
        g.cast(l=>l.poly([[10,6],[23,6],[25,9],[25,17],[22,20.4],[11,20.4],[8,17],[8,9]],'A'),{A:['h','a',1]});
        g.box(8,10,22,15,'K');g.poly([[9,11],[14,12.4],[14,15],[9,15]],'C').poly([[21,11],[16,12.4],[16,15],[21,15]],'C');g.box(9,13,10,14,'W').box(16,13,17,14,'W');
        g.box(12,17,20,17,'b').box(12,19,20,19,'b');uklid(g,'ABhab',4);
      },
      lo: [[9, 12, ['C']]]
    },
    '1-2': {   // BEZPEČNOSTNÍ SKENER
      pal: {A:'#6f7f9e',h:'#c2cee4',a:'#3f4b66',B:'#36456a',b:'#222c46',C:'#19e6e6',c:'#0d8a8f',v:'#07202a',S:'#ff2e4c',s:'#ff9aa4',D:'#a3b0c8',d:'#5b6780',Y:'#ffd84a'},
      kresli(g, d) {
        // paprsek
        const k=d?[0,27]:[0,20];g.cast(l=>l.line([[10,13],k],'S',2));g.line([[10,13],k],'s');
        // trojnožka
        g.cast(l=>l.line([[19,36],[29,45]],'D',3).line([[19,36],[8,45]],'D',3).box(18,35,20,46,'D'),{D:['D','d']});
        g.cast(l=>l.box(5,45,10,46,'B').box(27,45,32,46,'B').box(16,45,22,46,'B'),{B:['A','b']});
        // krk a skříňka s displejem %
        g.cast(l=>l.box(17,17,21,23,'B'),{B:['A','b']});g.box(17,19,21,19,'b');
        g.cast(l=>l.box(10,22,28,36,'A'),{A:['h','a',1]});g.box(12,24,26,34,'K').box(13,25,25,33,'v');
        g.px(15,26,['CC....C','CC...C.','....C..','...C...','..C....','.C...CC','C....CC']);
        // hlava kamery
        g.cast(l=>l.poly([[12,5],[33,5],[34.6,8],[34.6,16],[33,18.6],[12,18.6]],'A'),{A:['h','a',1]});
        g.cast(l=>l.box(9,2,32,5,'B'),{B:['A','b']});
        g.box(22,9,31,9,'a').box(22,11,31,11,'a').box(22,13,31,13,'a');g.box(30,15,31,16,d?'S':'Y').box(27,15,28,16,'C');
        cocka(g,12.5,12.5,6.2,['D','d','S','s']);g.cast(l=>l.poly([[7,5],[19,5],[20,9.6],[14,9.6],[7,7.6]],'B'),{B:['B','b']});uklid(g,'ABDhabd',3);
      },
      lo: [[3, 5, ['DSSSSd', 'DWKSSd', 'DSKSSd', 'KdSSdK']], [7, 12, ['CCvvvC', 'CCvvCv', 'vvvCvv', 'vCvvCC', 'CvvvCC']]]
    },
    '1-3': {   // CHLADICÍ JÁDRO
      pal: {A:'#7fd4ee',h:'#e6fbff',a:'#3a8fb5',I:'#b9ecfa',i:'#5fb4d2',M:'#4d638c',m:'#2c3b5c',H:'#93abd4',C:'#19e6e6',v:'#07202a',N:'#134a66',n:'#1f6c8f'},
      kresli(g, d) {
        // trubky po stranách
        for(const s of [0,1]){const z=s?zr:p=>p;g.cast(l=>l.line(z([[8,6],[3,8],[3,37],[8,41]]),'M',3),{M:['H','m']});
          for(const y of [14,22,30])g.cast(l=>l.poly(z([[1,y],[6,y],[6,y+3],[1,y+3]]),'H'),{H:['H','m']});}
        // válec s ledem
        g.cast(l=>l.box(8,6,27,42,'N'),{N:['n','N']});
        g.cast(l=>l.poly([[9,42],[8.6,24],[12,18],[14,11-d],[18,16],[21,9+d],[24,17],[27,23],[27,42]],'A'),{A:['h','a',1]},'n');
        g.poly([[14,13],[17,19],[14,24],[12,20]],'I').poly([[21,12],[23,19],[21,22],[19.4,18]],'I');
        // obličej v ledu
        g.poly([[10,23],[17,26],[17,29],[11,29]],'K').poly([[26,23],[19,26],[19,29],[25,29]],'K');g.box(12,26,14,28,'C').box(20,26,22,28,'C').set(12,26,'W').set(20,26,'W');
        g.poly([[12,33],[24.6,33],[23,38],[13.4,38]],'K');for(const x of [13,17,21])g.poly([[x,33],[x+3,33],[x+1.5,36.4]],'W');
        // horní deska s rampouchy
        g.cast(l=>{for(const[x,n]of[[9,5],[13,3],[23,4]])l.poly([[x,6],[x+3.4,6],[x+1.7,6+n+d]],'I')},{I:['h','i']});
        g.cast(l=>l.box(6,1,29,5,'M'),{M:['H','m']});g.box(9,3,11,3,'C').box(24,3,26,3,'C');
        // podstavec s displejem a ledem kolem
        g.cast(l=>l.poly([[7,40],[29,40],[33,46.6],[3,46.6]],'M'),{M:['H','m',1]});g.box(12,41,23,46,'K').box(13,41,22,45,'v');g.px(14,41,['....C.C','....C.C','CC..CCC','......C','......C']);
        g.cast(l=>{for(const[x,n]of[[1,9],[5,5],[28,6],[31,10]])l.poly([[x,47],[x+4,47],[x+2,47-n]],'I')},{I:['h','i']});
      },
      lo: [[5, 12, ['KKKAAKKK', 'CCKAAKCC', 'KCAAAAKC']], [6, 21, ['vCCvCC', 'vvvvvv']]],
      lo1: [[5, 12, ['KKKAAKKK', 'WCKAAKWC', 'KCAAAAKC']], [6, 21, ['vvvvvv', 'vCCvCC']]]
    },
    '2-1': {   // PŘETÍŽENÝ ČLÁNEK
      pal: {A:'#f4c22e',h:'#ffe98a',a:'#b07a10',M:'#4a4458',m:'#2c2838',H:'#8a84a0',D:'#c9cfdc',d:'#7b8398',F:'#fff2a0',S:'#ff7a2e',v:'#1c1822',C:'#ff5a3c'},
      kresli(g, d) {
        // výboje
        blesk(g,d?[[9,9],[4,7],[6,3],[1,1]]:[[9,8],[5,9],[5,4],[2,3]],'A');blesk(g,d?[[26,8],[30,9],[29,4],[34,3]]:[[26,9],[31,7],[29,3],[33,1]],'A');
        // kabelové ruce se zástrčkami
        g.cast(l=>l.line([[8,26],[3,29],[3,22-d]],'M',3),{M:['H','m']});g.cast(l=>l.box(1,17-d,6,22-d,'D'),{D:['D','d']});g.cast(l=>l.box(2,13-d,2,16-d,'F').box(5,13-d,5,16-d,'F'));
        g.cast(l=>l.line([[27,28],[32,31],[32,36+d]],'M',3),{M:['H','m']});g.cast(l=>l.box(29,36+d,34,41+d,'D'),{D:['D','d']});g.cast(l=>l.box(30,42+d,30,44+d,'F').box(33,42+d,33,44+d,'F'));
        // nohy
        for(const x of [11,20])g.cast(l=>l.box(x,42,x+4,46,'M'),{M:['H','m']});
        // pól a tělo článku
        g.cast(l=>l.box(13,3,22,8,'D'),{D:['D','d']});
        g.cast(l=>l.poly([[9,7],[26,7],[28,10],[28,41],[26,44],[9,44],[7,41],[7,10]],'A'),{A:['h','a',1]});
        g.cast(l=>l.poly([[7,31],[28,31],[28,41],[26,44],[9,44],[7,41]],'M'),{M:['H','m',1]});
        g.box(16,10,19,10,'W').box(17,9,18,11,'W');
        // prasklina se žárem
        g.line([[24,8],[22,12],[25,16],[23,19]],'K',3);g.line([[24,8],[22,12],[25,16],[23,18]],'C');
        g.line([[12,43],[14,38],[11,35],[13,32]],'K',3);g.line([[12,43],[14,38],[11,35],[13,32]],'C');
        // obličej
        g.poly([[8,15],[17,19],[17,24],[9,24]],'K').poly([[27,17],[19,20],[19,24],[26,24]],'K');g.box(9,19,14,22,'W').box(20,20,24,22,'W');g.box(9,20,10,22,'C').box(20,20,21,22,'C');
        g.box(10,26,25,30,'K');for(const x of [11,14,17,20,23])g.box(x,27,x+1,28,'W');g.box(11,29,24,29,'C');
        // znak blesku na spodku
        g.poly([[22,33],[17,38],[20,38],[17,43],[24,37],[21,37],[24,33]],'F');
      },
      lo: [[5, 9, ['KKAAAAKK', 'CWKAAKCW', 'CWWAACWW']]]
    },
    '2-2': {   // PŘEVODNÍK NAPĚTÍ
      pal: {A:'#7a6a3e',h:'#d6bd6c',a:'#463a1c',B:'#4e4426',b:'#2e2714',P:'#f0e6d0',p:'#a8987a',Y:'#ffd93a',y:'#b98a10',D:'#c9cfdc',d:'#7b8398',v:'#1a1508',C:'#ff5a3c',G:'#62e07a'},
      kresli(g, d) {
        // oblouk mezi izolátory
        blesk(g,d?[[9,3],[13,6],[16,2],[20,7],[23,3],[26,4]]:[[9,4],[13,1],[17,6],[20,2],[23,6],[26,3]],'Y');
        // izolátory
        for(const x of [8,27]){g.cast(l=>l.box(x-1,5,x,18,'P'),{P:['P','p']});for(const y of [7,11,15])g.cast(l=>l.box(x-4,y,x+3,y+1,'P'),{P:['P','p']});g.cast(l=>l.box(x-2,2,x+1,4,'D'),{D:['W','d']});}
        // chladicí žebra
        for(const s of [0,1])for(const y of [22,26,30,34])g.cast(l=>l.box(s?28:1,y,s?34:7,y+2,'B'),{B:['h','b']});
        // nohy a nádoba
        for(const x of [8,22])g.cast(l=>l.box(x,42,x+5,46,'B'),{B:['h','b']});
        g.cast(l=>l.box(5,18,30,43,'A'),{A:['h','a',1]});for(const x of [6,28])g.box(x,41,x+1,42,'D');
        // oči = zlostné kontrolky
        g.poly([[7,18],[16,22],[15,26],[7,26]],'K').poly([[29,18],[20,22],[21,26],[29,26]],'K');g.poly([[8,20],[14.4,22.8],[14.4,25],[8,25]],'Y').poly([[27.6,20],[21,22.8],[21,25],[27.6,25]],'Y');g.box(9,23,10,24,'K').box(22,23,23,24,'K');
        // budík s ručičkou
        g.cast(l=>{l.el(17.5,37,9.6,9.4,'P');l.box(0,37,35,47,'.')});g.poly([[21,29.6],[24.6,31.6],[27,36.9],[23.4,36.9],[21.6,34]],'C');
        for(const[x,y]of[[10,34],[12,31],[15,29],[19,29]])g.box(x,y,x+1,y,'K');
        g.line(d?[[17,35],[25,32]]:[[17,35],[21,30]],'K',2);g.box(16,35,19,36,'K').box(17,35,18,35,'C');
        // zdířky fází
        g.box(8,38,27,42,'K');for(const[x,c]of[[10,'C'],[16,'Y'],[22,'G']])g.box(x,39,x+3,41,c).box(x+1,40,x+2,40,'K');
      },
      lo: [[4, 10, ['KKKAAAAKKK', 'YYKKAAKKYY', 'KYYAAAAKYY']]]
    },
    '2-3': {   // KALIBRAČNÍ SENZOR
      pal: {A:'#ffcf3f',h:'#fff0a6',a:'#b98412',D:'#c9cfdc',d:'#7b8398',B:'#4a4458',b:'#2c2838',H:'#8a84a0',v:'#1a1a2a',C:'#ff4a3c',c:'#ff9c8c',G:'#62e07a'},
      kresli(g, d) {
        // nohy kružítka
        for(const[a,b]of[[[12,34],[8,41]],[[24,34],[28,41]]]){const z=b[0]<18?-1:1;g.cast(l=>l.line([b,[b[0]+z*2,46]],'B',2),{B:['H','b']});g.cast(l=>l.line([a,b],'D',4),{D:['D','d']});g.box(b[0]-1,b[1],b[0],b[1]+1,'K');}
        // laser z ruky
        g.cast(l=>l.line([[15,22],[8,22-d]],'B',3),{B:['H','b']});g.cast(l=>l.box(3,20-d,8,24-d,'D'),{D:['D','d']});g.cast(l=>l.box(0,21-d,2,23-d,'C'));g.set(1,22-d,'c');
        // pravítko: pravoúhlý trojúhelník
        g.cast(l=>l.poly([[30,3],[34.5,3],[34.5,36],[2,36],[1,33]],'A'),{A:['h','a',1]});
        g.cast(l=>l.poly([[29,12],[29,31],[10,31]],'v'),{},'a');
        for(let x=6;x<31;x+=3)g.box(x,34-(x%2?1:0),x,35,'K');for(let y=9;y<31;y+=3)g.box(32-(y%2?1:0),y,34,y,'K');
        // čočka uprostřed a značka pravého úhlu
        cocka(g,22.4,23.6,5.6,['D','d','C','c']);g.cast(l=>l.poly([[19,16],[21,16],[28,18.6],[28,20.6],[22,20.4],[18,18.6]],'B'),{B:['B','b']});uklid(g,'Dd',3);
        g.line([[26,30],[26,28],[28,28]],'h');
        // kontrolka na špičce
        g.cast(l=>l.box(29,3,34,6,'B'),{B:['H','b']});g.cast(l=>l.box(30,1,33,2,d?'G':'C'));
      },
      lo: [[9, 10, ['BBBBb', 'DCCCd', 'DWKCd', 'DCKCd', '.dCd.']]]
    },
    '3-1': {   // ŠIFROVACÍ ZÁMEK
      pal: {A:'#4c8068',h:'#a4dcbe',a:'#284838',D:'#d3e0d9',d:'#74877c',N:'#39ff9e',n:'#159a5a',v:'#06180f'},
      kresli(g, d) {
        for(const x of [7,22])g.cast(l=>l.box(x,42,x+6,46,'A'),{A:['h','a']});
        // třmen (ve druhém snímku povyskočí)
        const u=d,oblouk=(l,x,rx,ry,c)=>{l.el(x,14-u,rx,ry,c);l.box(Math.ceil(x-rx),14-u,Math.floor(x+rx),21,c)};
        g.cast(l=>{oblouk(l,17.5,11,12.4,'D');oblouk(l,17.5,6,7.4,'.')});g.kazdy((x,y,c)=>c==='D'&&(g.get(x+1,y)==='K'||g.get(x+2,y)==='K'&&x>22)?'d':0);g.line([[10,8-u],[13,5-u]],'W',2);
        // tělo
        g.cast(l=>l.poly([[5,19],[31,19],[33,21],[33,41],[31,43.6],[5,43.6],[3,41],[3,21]],'A'),{A:['h','a',1]});
        g.poly([[6,20],[16.6,24.6],[16.6,28.6],[7,28.6]],'K').poly([[30,20],[19.4,24.6],[19.4,28.6],[29,28.6]],'K');
        g.poly([[8,22.4],[15.4,25.8],[15.4,28],[8,28]],'N').poly([[28,22.4],[20.4,25.8],[20.4,28],[28,28]],'N');g.box(10,26,11,27,'K').box(22,26,23,27,'K');
        // čtyři kolečka: 3x=?
        g.box(5,30,30,38,'K');[6,12,18,24].forEach((x,i)=>{g.box(x,31,x+5,37,'v').box(x,31,x+5,31,'n').box(x,37,x+5,37,'n');
          g.px(x+1,32,[['NNN','..N','.NN','..N','NNN'],['N.N','N.N','.N.','N.N','N.N'],['...','NNN','...','NNN','...'],['NNN','..N','.N.','...','.N.']][i]);});
        g.box(16,39,19,41,'K').box(17,42,18,42,'K');
      },
      lo: [[3, 15, ['nnnnnnnnnnnn', 'vNvNvNNNvNNv', 'vvNvvvvvvNNv', 'vNvNvNNNvNNv']]],
      lo1: [[12, 16, ['vv', 'vv', 'vv']]]
    },
    '3-2': {   // DATOVÁ BARIÉRA
      pal: {A:'#3f7058',h:'#7fc3a0',a:'#234434',N:'#39ff9e',n:'#0f6b40',m:'#0c2a1c',L:'#1fbf74',l:'#9affcf',v:'#06180f'},
      kresli(g, d) {
        // zeď s cimbuřím, spáry svítí
        g.cast(l=>{l.box(3,8,32,46,'n');for(const x of [3,14,25])l.box(x,2,x+7,8,'n');});
        const cihla=(x0,y0,x1,y1,sv)=>{const a=Math.max(3,x0),b=Math.min(32,x1);if(b-a<1)return;g.box(a,y0,b,y1,sv?'L':'A').box(a,y0,b,y0,sv?'l':'h').box(a,y1,b,y1,sv?'n':'a');};
        for(const x of [3,14,25])cihla(x,2,x+7,6);
        for(let r=0;r<8;r++)for(let i=-1;i<4;i++){const x=3+i*10+(r%2?5:0),y=8+r*5;cihla(x,y,x+8,Math.min(46,y+3),(r*5+i*3)%7===(d?2:5));}
        // díra s očima
        g.poly([[5,16],[14,17],[18,20],[22,17],[31,16],[31,27],[5,27]],'K');
        g.poly([[7,18],[15,22],[15,25],[7,25]],'N').poly([[29,18],[21,22],[21,25],[29,25]],'N');g.box(9,22,10,24,'K').box(23,22,24,24,'K');
        // pusa z bitů
        g.box(8,32,27,39,'K').box(9,33,26,38,'v');['0110','1001'][d].split('').forEach((c,i)=>g.px(10+i*4+(i>1?1:0),33,c==='0'?['NNN','N.N','N.N','N.N','NNN']:['.N.','NN.','.N.','.N.','NNN']));
        // pěsti z cihel
        for(const s of [0,1]){const z=s?zr:p=>p,o=s?-d:d;g.cast(l=>l.poly(z([[0.6,29+o],[6,29+o],[7,31+o],[7,37+o],[0.6,37+o]]),'A'),{A:['h','a']});for(const y of [31,33,35])g.line(z([[1,y+o],[4,y+o]]),'a');}
      },
      lo: [[5, 16, ['NNNvNvNv', 'NvNvNvNv', 'NvNvNvNv', 'NNNvNvNv']]],
      lo1: [[5, 16, ['NvNvNNNv', 'NvNvNvNv', 'NvNvNvNv', 'NvNvNNNv']]]
    },
    '3-3': {   // VZORCOVÝ AUTOMAT
      pal: {A:'#3f7058',h:'#7fc3a0',a:'#234434',D:'#d3e0d9',d:'#74877c',N:'#39ff9e',n:'#159a5a',v:'#06180f',S:'#ff4a4a',s:'#ffa79a',Y:'#ffd84a',y:'#b98a10',P:'#f4f1e4',p:'#b9b49c',C:'#4fc3ff'},
      kresli(g, d) {
        // páka
        const u=d*7;g.cast(l=>l.line([[27,31],[32,31],[32,16+u]],'D',2),{D:['D','d']});g.cast(l=>l.el(32,13+u,3,3,'S'));g.box(31,11+u,31,12+u,'s');
        for(const x of [6,20])g.cast(l=>l.box(x,43,x+5,46,'a'));
        // skříň a svítící nápis
        g.cast(l=>l.box(4,7,27,44,'A'),{A:['h','a',1]});
        g.cast(l=>l.box(2,1,29,9,'Y'),{Y:['Y','y']});g.box(4,3,27,7,'v');g.px(9,3,['N.N.......NNN','N.N..NNN....N','.N.........N.','N.N..NNN.....','N.N........N.']);for(let x=4;x<28;x+=4)g.box(x+(d?2:0),1,x+1+(d?2:0),1,'W').box(x+(d?0:2),9,x+1+(d?0:2),9,'W');
        // obrazovka s očima
        g.box(6,12,25,23,'K').box(7,13,24,22,'v');g.poly([[8,14],[15,17.4],[15,21],[8,21]],'N').poly([[24,14],[17,17.4],[17,21],[24,21]],'N');g.box(9,18,10,20,'K').box(17,18,18,20,'K');for(let y=13;y<23;y+=3)for(let x=7;x<25;x++)if(g.get(x,y)==='N')g.set(x,y,'n');
        // tlačítka a štěrbina na mince
        for(const[x,y,c]of[[7,26,'S'],[11,26,'Y'],[15,26,'C'],[7,30,'C'],[11,30,'N'],[15,30,'S']])g.box(x,y,x+2,y+2,'K').box(x,y,x+1,y+1,c);
        g.cast(l=>l.box(20,26,24,32,'D'),{D:['D','d']});g.box(22,27,22,30,'K');
        // pusa, ze které leze lístek se vzorcem
        g.box(6,34,25,40,'K');for(const x of [7,10,13,16,19,22])g.box(x,34,x+1,35,'W');
        g.cast(l=>l.box(10,37,20,43+d*2,'P'),{P:['P','p']});g.px(12,39,['K.K.KKK','.K.....','K.K.KKK']);g.box(12,43,18,43,d?'a':'p');
      },
      lo: [[2, 2, ['vNNNvNNNvNNv', 'vvvvvvvvvvvv']], [4, 7, ['NvvvvvvN', 'NNNvvNNN', 'KNNvvKNN', 'vvvvvvvv']], [7, 19, ['a.aa']]],
      lo1: [[11, 2, ['vv']]]
    },
    '4-1': {   // NULOVÝ DĚLITEL
      pal: {A:'#6a3b80',h:'#b98ad0',a:'#3a1c48',N:'#ff5dd5',n:'#a02c86',v:'#120818',D:'#e2dcec',d:'#8a7f9c',B:'#9a6a48',b:'#5a3822'},
      kresli(g, d) {
        // kosa
        g.cast(l=>l.box(29,4,30,40,'B'),{B:['B','b']});
        g.cast(l=>l.poly([[30,1],[19,0.6],[9,3],[2,11],[11,7.6],[20,6.4],[30,7]],'D'),{D:['W','d']});
        // plášť s kápí
        g.cast(l=>l.poly([[16,8],[22,10],[25.6,16],[27,24],[30,40+(d?-2:0)],[26,36],[23,41-(d?0:2)],[19,36.6],[15,41-(d?2:0)],[11,36.6],[6,41-(d?0:2)],[6,29],[7.4,17],[10.6,10]],'A'),{A:['h','a',1]});
        g.line([[9,30],[8,37]],'a').line([[25,29],[26,34]],'h');
        // tma v kápi a oči
        g.el(16,18,6.4,6.8,'K');g.el(16,18.4,5.4,5.8,'v');g.poly([[11,15],[16,18],[15.6,20],[11,20]],'N').poly([[22,15],[17.4,18],[18,20],[22,20]],'N');g.box(12,18,12,19,'W').box(18,18,18,19,'W');
        // zlomková čára a pod ní nula = dělení nulou
        g.box(8,26,24,29,'K').box(9,27,23,28,'N');
        g.el(16,34,5,5.4,'K');g.el(16,34,4,4.6,'N');g.el(16,34,1.8,2.8,'K');
        // ruce
        g.cast(l=>l.poly([[24,21],[30,23],[31,28],[26,29]],'A'),{A:['h','a']});g.cast(l=>l.box(27,24,31,27,'D'),{D:['D','d']});g.box(28,25,31,25,'d');
        g.cast(l=>l.poly([[9,20],[4,22+d],[2,27+d],[8,28]],'A'),{A:['h','a']});g.cast(l=>l.poly([[0.6,23+d],[4,23+d],[4,28+d],[2,28+d],[0.6,26+d]],'D'),{D:['D','d']});
      },
      lo: [[5, 8, ['NNvvNN', 'WNNvWN']], [5, 14, ['KKKKKKK', 'aKNNNKa', 'aKNKNKa', 'aKNKNKa', 'aKNNNKa']], [6, 19, ['KKKKK']]]
    },
    '4-2': {   // ANALYZÁTOR DAT
      pal: {A:'#7f6ba6',h:'#cdbdf0',a:'#48386a',B:'#4a3b66',b:'#2c2240',D:'#e2dcec',d:'#8a7f9c',N:'#ff5dd5',n:'#a02c86',s:'#ffb8ee',v:'#120818',C:'#45e0ff'},
      kresli(g, d) {
        // rameno a podstavec
        g.cast(l=>l.line([[23,41],[30,36],[30,20],[22,13]],'A',6),{A:['h','a',1]});
        g.cast(l=>l.poly([[4,40],[30,40],[34,46.6],[2,46.6]],'A'),{A:['h','a',1]});
        g.box(9,41,26,46,'K').box(10,42,25,45,'v');for(let i=0;i<4;i++){const j=(i+d)%2;g.box(11+i*4,42,12+i*4,45,'N');if(!j)g.box(10+i*4+1,42,10+i*4+1,42,'N');else g.box(13+i*4,42,13+i*4,45,'N').box(12+i*4,43,12+i*4,44,'v');}
        // stolek se sklíčkem a světlo zespodu
        g.cast(l=>l.box(11,36,16,39,'D'),{D:['D','d']});g.box(12,36,15,36,'C');
        g.cast(l=>l.box(3,32,25,34,'D'),{D:['D','d']});g.cast(l=>l.box(7,29,19,31,'C'));g.box(8,30,9,30,'W').box(d?12:14,30,d?13:15,30,'W').set(17,30,'W');
        // objektivy
        g.cast(l=>l.box(18,22,21,25,'B'),{B:['A','b']});g.cast(l=>l.box(6,22,9,25,'B'),{B:['A','b']});
        g.cast(l=>l.box(11,21,16,25,'D').box(12,26,15,27,'d'),{D:['D','d']});if(d)g.box(13,28,14,29,'N');
        // tubus s okem a okuláry
        g.cast(l=>l.box(9,3,13,8,'B').box(17,3,21,8,'B'),{B:['A','b']});g.cast(l=>l.box(8,1,14,3,'D').box(16,1,22,3,'D'),{D:['D','d']});
        g.cast(l=>l.poly([[7,6],[24,6],[26,8],[26,20],[24,22],[7,22],[5,20],[5,8]],'A'),{A:['h','a',1]});
        cocka(g,14,14,6.8,['D','d','N','s']);g.cast(l=>l.poly([[7,6],[14,6],[21,8],[21,10.6],[14,10.4],[7,8.6]],'B'),{B:['B','b']});uklid(g,'ADdh',3);
        g.box(23,10,24,11,'C').box(23,14,24,15,d?'C':'N');
        g.cast(l=>l.el(30,25,3.4,3.4,'D'),{D:['D','d']});g.box(d?29:30,24,d?29:30,26,'K');
      },
      lo: [[5, 6, ['W']]]
    },
    '4-3': {   // ZLOMKOVÝ REAKTOR
      pal: {A:'#6a4a86',h:'#b98ad0',a:'#3a2450',G:'#4a3560',g:'#a58cc4',D:'#e2dcec',d:'#8a7f9c',N:'#ff5dd5',n:'#b8348f',s:'#ffb8ee',v:'#120818'},
      kresli(g, d) {
        // bublinky nad hrdlem
        for(const[x,y,r]of(d?[[14,2,1.6],[20,5,1.2],[25,2,1]]:[[19,2,1.6],[15,5,1.2],[10,3,1]]))g.cast(l=>l.el(x,y,r,r,'N'));
        // držák
        for(const s of [0,1]){const z=s?zr:p=>p;g.cast(l=>l.line(z([[5,35],[3,30],[3,20]]),'A',3),{A:['h','a']});g.cast(l=>l.poly(z([[1,18],[7,18],[7,21],[1,21]]),'D'),{D:['D','d']});}
        // baňka
        g.cast(l=>{l.el(17.5,23,12.6,11.4,'G');l.box(13,7,22,14,'G')},{G:['g','G']});
        g.cast(l=>l.box(11,6,24,8,'D'),{D:['D','d']});
        const y0=x=>17+Math.round(Math.sin(x*0.7+d*3.1)*1.1);
        g.kazdy((x,y,c)=>c==='G'&&y>=y0(x)&&((x-17.5)/12)**2+((y-23)/10.8)**2<=1?(y===y0(x)?'s':y>28||x>25?'n':'N'):0);
        g.line([[9,17],[7,21],[7,25]],'g').line([[15,10],[15,14]],'g');
        // obličej v kapalině
        g.poly([[9,19],[16.6,22.4],[16.6,26],[10,26]],'K').poly([[27,19],[19.4,22.4],[19.4,26],[26,26]],'K');g.box(11,23,14,25,'W').box(21,23,24,25,'W');g.box(11,24,12,25,'K').box(21,24,22,25,'K');
        g.poly([[12,28],[24,28],[22,32],[14,32]],'K');g.box(14,28,15,29,'W').box(20,28,21,29,'W');
        for(const[x,y]of(d?[[8,28],[27,25],[18,20]]:[[27,28],[9,26],[18,19]]))g.box(x,y,x+1,y+1,'s');
        // zlomková čára a x ve jmenovateli
        g.cast(l=>l.box(1,34,34,37,'D'),{D:['W','d']});for(const x of [3,31])g.box(x,35,x+1,36,'d');
        g.cast(l=>l.poly([[7,38],[29,38],[31,46.6],[5,46.6]],'A'),{A:['h','a',1]});g.box(12,38,23,46,'K').box(13,39,22,45,'v');
        g.line([[15,40],[20,45]],'N',2).line([[20,40],[15,45]],'N',2);
      },
      lo: [[7, 19, ['NvvN', 'vNNv', 'vNNv', 'NvvN']]]
    },
    '5-1': {   // KŘÍŽOVÝ PŘEPÍNAČ
      pal: {A:'#46648a',h:'#9cc2e6',a:'#263a56',N:'#5dc8ff',n:'#28628f',T:'#ff9a3c',t:'#b45a14',v:'#08131f',D:'#d6e2ee',d:'#74869a',Y:'#ffd84a',G:'#62e07a',S:'#ff4a5c'},
      kresli(g, d) {
        // čtyři kabely do kříže, na koncích síťové konektory
        const konektor=(x,y,dolu)=>{g.cast(l=>l.box(x,y,x+6,y+6,'D'),{D:['W','d']});const v=dolu?y+4:y;g.box(x+1,v,x+5,v+2,'K');for(const i of [1,3,5])g.box(x+i,v+(dolu?0:0),x+i,v+1,'Y');};
        for(const s of [0,1]){const z=s?zr:p=>p,o=s?-d:d,[a,b]=s?['T','t']:['N','n'],[e,f]=s?['N','n']:['T','t'];
          g.cast(l=>l.line(z([[13,20],[7,14],[5,8+o]]),a,3),{[a]:[a,b]});konektor(s?28:1,2+o,0);
          g.cast(l=>l.line(z([[13,28],[6,33],[5,39]]),e,3),{[e]:[e,f]});konektor(s?28:1,40,1);
          g.cast(l=>l.box(s?20:12,34,s?23:15,43,'a').box(s?19:11,44,s?25:16,46,'A'),{A:['h','a']});}
        // skříňka
        g.cast(l=>l.poly([[8,14],[28,14],[31,17],[31,31],[28,34],[8,34],[5,31],[5,17]],'A'),{A:['h','a',1]});
        // čtyři pavoučí oči
        g.box(7,17,28,24,'K');g.poly([[8,18],[15,21.4],[15,24],[8,24]],'N').poly([[28,18],[20,21.4],[20,24],[28,24]],'N');g.box(9,22,10,23,'K').box(21,22,22,23,'K');
        g.box(13,18,14,19,'S').box(21,18,22,19,'S');
        // zdířky a kontrolky
        [7,13,19,25].forEach((x,i)=>{g.box(x,28,x+4,32,'K').box(x+1,29,x+3,31,'v').box(x+1,29,x+1,30,'Y').box(x+3,29,x+3,30,'Y');g.box(x+1,26,x+3,26,(i+d)%2?'G':'n');});
      }
    },
    '5-2': {   // MÍCHACÍ MODUL
      pal: {A:'#46648a',h:'#9cc2e6',a:'#263a56',G:'#1e3a52',g:'#b8e0f8',N:'#5dc8ff',n:'#2f7fb4',T:'#ff9a3c',t:'#c4621a',D:'#d6e2ee',d:'#74869a',v:'#08131f',S:'#ff4a5c',Y:'#ffd84a',E:'#62e07a'},
      kresli(g, d) {
        // držadlo džbánu a ruka se zkumavkou
        g.cast(l=>l.line([[26,14],[32,14],[32,25],[26,28]],'D',3),{D:['D','d']});
        g.cast(l=>l.line([[8,37],[3,35],[3,31-d]],'A',4),{A:['h','a']});g.cast(l=>l.box(1,14-d,4,28-d,'G'));g.box(1,14-d,1,27-d,'g').box(2,20-d,4,28-d,'S').box(2,20-d,4,20-d,'W');g.cast(l=>l.box(0,12-d,5,13-d,'D'));g.cast(l=>l.box(0,28-d,6,31-d,'A'),{A:['h','a']});
        // džbán se dvěma kapalinami
        g.cast(l=>l.poly([[7,8],[29,8],[26,32],[10,32]],'G'));
        g.kazdy((x,y,c)=>{if(c!=='G'||x<6||y<13)return 0;const p=(x-17.5)*0.95,q=y-22,v=Math.sin(Math.atan2(q,p)*2+Math.hypot(p,q)*0.62-d*1.5);const kr=g.get(x+1,y)==='K'||g.get(x+2,y)==='K';return v>0?(kr?'n':'N'):(kr?'t':'T');});
        for(let x=6;x<30;x++)if('NTnt'.includes(g.get(x,13)))g.set(x,13,'W');
        for(let y=9;y<31;y++){const x=Math.ceil(7+(y-8)/8);g.set(x,y,'g');if(y>14&&y<21)g.set(x+2,y,'g');}g.box(15,29,20,30,'K').box(13,28,14,28,'D').box(21,28,22,28,'D').box(16,28,19,30,'D');
        // víko
        g.cast(l=>l.box(14,1,21,4,'A'),{A:['h','a']});g.cast(l=>l.box(6,5,29,8,'D'),{D:['W','d']});
        // podstavec s obličejem
        g.cast(l=>l.poly([[8,32],[28,32],[32,46.6],[4,46.6]],'A'),{A:['h','a',1]});
        g.poly([[9,33],[17,36.4],[17,40],[8,40]],'K').poly([[27,33],[19,36.4],[19,40],[28,40]],'K');g.box(10,37,15,39,'W').box(20,37,25,39,'W').set(10,36,'W').set(25,36,'W');g.box(10,38,11,39,'K').box(20,38,21,39,'K');
        g.box(9,42,26,45,'K');['S','Y','E','N'].forEach((c,i)=>g.box(10+i*4+(i>1?1:0),43,12+i*4+(i>1?1:0),44,(i+d)%2?c:'v').box(10+i*4+(i>1?1:0),43,10+i*4+(i>1?1:0),43,c));
        uklid(g,'hAa',3);
      }
    },
    '5-3': {   // RYCHLOSTNÍ PROTOKOL
      pal: {A:'#dfe8f2',h:'#ffffff',a:'#8fa4be',B:'#2f7cc4',b:'#1d4a78',M:'#3a4c66',m:'#1e2a3c',H:'#8aa4c2',N:'#5dc8ff',v:'#08131f',S:'#ff4a5c',s:'#a82236',Y:'#ffe14d',P:'#fff6dc',p:'#c9b98c'},
      kresli(g, d) {
        // rychlostní čáry za zády
        for(const[x,y,n]of(d?[[30,12,4],[30,20,4],[31,42,3]]:[[30,16,4],[30,24,4],[31,38,3]]))g.cast(l=>l.box(x,y,x+n,y+1,'N'));
        // kolo
        g.cast(l=>l.el(17.5,34.5,12.4,12.4,'M'));g.kazdy((x,y,c)=>c==='M'&&Math.hypot(x-16.4,y-33.4)>11.8?'m':0);
        for(let i=0;i<12;i++){const u=(i+(d?0.5:0))*Math.PI/6;g.set(17.5+Math.cos(u)*11.4,34.5+Math.sin(u)*11.4,'H');}
        g.el(17.5,34.5,9,9,'K');g.el(17.5,34.5,8.2,8.2,'N');g.el(17.5,34.5,6.8,6.8,'v');
        for(let i=0;i<3;i++){const u=i*Math.PI/3+(d?0.52:0);g.line([[17.5-Math.cos(u)*6,34.5-Math.sin(u)*6],[17.5+Math.cos(u)*6,34.5+Math.sin(u)*6]],'H');}
        g.el(17.5,34.5,2.6,2.6,'K');g.el(17.5,34.5,1.8,1.8,'Y');
        // blatník, noha a trup nakloněný dopředu
        g.cast(l=>l.poly([[12,14],[25,13],[28,20],[25,27],[14,27],[10,20]],'B'),{B:['N','b',1]});
        g.cast(l=>l.poly([[6,31],[9,25],[14,22.4],[22,22.4],[27,25],[30,31],[26,30],[22,27],[14,27],[10,30]],'A'),{A:['h','a']});
        g.box(17,16,23,18,'K').box(18,17,d?20:22,17,'Y');
        // hlava jako čelo rychlovlaku
        g.cast(l=>l.poly([[20,4],[28,0.6],[32,1],[28,9],[22,10]],'S'),{S:['S','s']});
        g.cast(l=>l.poly([[1,13],[4,9],[11,4],[19,2],[25,4],[27,9],[25,14.6],[16,16],[4,16]],'A'),{A:['h','a',1]});
        g.poly([[1,13],[26,10.4],[25.4,13],[3,15]],'B');
        g.poly([[7,9],[12,5],[19,4.4],[19,10],[7,11]],'K');g.poly([[9,8],[12,8.4],[12,10],[8,10]],'N').poly([[17.8,6.4],[14,8.4],[14,10],[17.8,10]],'N');
        g.box(2,12,4,13,'Y').set(2,12,'W');
        // ruka s datovým paketem
        g.cast(l=>l.line([[16,19],[10,22],[6,21+d]],'A',4),{A:['h','a']});g.cast(l=>l.box(0,18+d,8,24+d,'P'),{P:['P','p']});g.line([[0,18+d],[4,21+d],[8,18+d]],'S');uklid(g,'N',1);uklid(g,'Bbh',3);
      }
    },
    '6-1': {   // GRAFOVÝ GENERÁTOR
      pal: {A:'#447a70',h:'#a4e6d6',a:'#244740',N:'#45e0c0',n:'#175246',v:'#06181a',D:'#dcebe6',d:'#7a918a',S:'#ff5a6a',Y:'#ffd84a',y:'#b98a10',T:'#f0c8a0'},
      kresli(g, d) {
        // antény a nohy
        g.cast(l=>l.line([[18,7],[13,2]],'D').line([[23,7],[29,2]],'D'));for(const x of [12,29])g.cast(l=>l.box(x,0,x+1,1,'S'));
        for(const x of [11,24])g.cast(l=>l.box(x,38,x+4,43,'a').box(x-2,43,x+5,46,'A'),{A:['h','a']});
        // monitor
        g.cast(l=>l.poly([[9,6],[33,6],[35,8],[35,36],[33,38],[9,38],[7,36],[7,8]],'A'),{A:['h','a',1]});
        g.box(9,8,32,33,'K').box(10,9,31,32,'v');for(let y=12;y<32;y+=4)g.box(10,y,31,y,'n');for(let x=15;x<32;x+=4)g.box(x,9,x,32,'n');
        // osy a přímka
        g.box(12,20,12,32,'D').box(10,30,31,30,'D');
        g.line(d?[[12,22],[30,29]]:[[12,29],[30,21]],'K',4);g.line(d?[[12,22],[30,29]]:[[12,29],[30,21]],'S',2);
        // oči
        g.poly([[11,10],[19.6,14],[19.6,19],[11,19]],'K').poly([[31,10],[22.4,14],[22.4,19],[31,19]],'K');g.poly([[12,12],[18.6,15],[18.6,18],[12,18]],'N').poly([[30,12],[23.4,15],[23.4,18],[30,18]],'N');g.box(13,16,14,17,'K').box(24,16,25,17,'K');
        g.box(24,35,25,36,'S').box(27,35,28,36,'Y').box(30,35,31,36,d?'N':'n');g.box(11,35,18,35,'a').box(11,37,18,37,'a');
        // tužka v ruce
        g.cast(l=>l.px(1,8-d,['..K..','..T..','.TTT.','.TTT.','TTTTT','TTTTT']));g.cast(l=>l.box(1,14-d,5,38-d,'Y'));g.box(1,14-d,1,38-d,'W').box(4,14-d,5,38-d,'y');g.cast(l=>l.box(1,38-d,5,41-d,'S'));
        g.cast(l=>l.box(0,25-d,7,30-d,'A'),{A:['h','a']});g.box(1,27-d,5,27-d,'a').box(1,29-d,5,29-d,'a');
      },
      lo: [[14, 0, ['S']]]
    },
    '6-2': {   // DIAGNOSTICKÝ MODUL
      pal: {A:'#447a70',h:'#a4e6d6',a:'#244740',P:'#eef8f2',p:'#b4cfc4',N:'#45e0c0',v:'#06181a',D:'#dcebe6',d:'#7a918a',S:'#f23c50',s:'#ffa0a8',G:'#35c466',g:'#a6f2b8',Y:'#ffd84a'},
      kresli(g, d) {
        // nohy
        for(const x of [11,20])g.cast(l=>l.box(x,36,x+4,43,'a').box(x-2,43,x+5,46,'A'),{A:['h','a']});
        // paže s terčíky ANO a NE
        g.cast(l=>l.line([[8,27],[4,25],[4,19+d]],'A',3),{A:['h','a']});g.cast(l=>l.line([[27,27],[31,25],[31,19-d]],'A',3),{A:['h','a']});
        g.cast(l=>l.box(0,8+d,8,17+d,'G'),{G:['g','G']});g.px(1,10+d,['......W','.....WW','W...WW.','WW.WW..','.WWW...','..W....']);
        g.cast(l=>l.box(27,8-d,35,17-d,'S'),{S:['s','S']});g.px(28,10-d,['WW...WW','.WW.WW.','..WWW..','..WWW..','.WW.WW.','WW...WW']);
        // hlavička s křížkem
        g.cast(l=>l.box(12,2,23,12,'P'),{P:['W','p',1]});g.box(16,4,19,11,'N').box(14,6,21,9,'N');
        // tělo = kompas
        g.cast(l=>l.el(17.5,26,12.4,12.2,'A'),{A:['h','a',1]});g.el(17.5,26,10,9.8,'K');g.el(17.5,26,9.2,9,'P');g.kazdy((x,y,c)=>c==='P'&&y>15&&Math.hypot(x-16.4,y-24.8)>8.6?'p':0);
        for(const[x,y]of[[17,17],[17,34]])g.box(x,y,x+1,y,'K');for(const x of [9,26])g.box(x,26,x,27,'K');
        g.poly([[10,19],[17,22.4],[17,25.6],[10,25.6]],'K').poly([[26,19],[19,22.4],[19,25.6],[26,25.6]],'K');g.box(12,23,15,24,'Y').box(20,23,23,24,'Y').box(12,22,12,22,'Y').box(23,22,23,22,'Y');g.box(12,24,13,24,'K').box(20,24,21,24,'K');
        // střelka
        const [u,v]=d?[6.6,-1.8]:[5.4,-4];g.poly([[17.5-u,29.5-v],[17.5+v*0.5,29.5-u*0.42],[17.5-v*0.5,29.5+u*0.42]],'S');g.poly([[17.5+u,29.5+v],[17.5+v*0.5,29.5-u*0.42],[17.5-v*0.5,29.5+u*0.42]],'d');g.box(17,29,18,30,'K');
      },
      lo: [[0, 3, ['KKKKK', 'ggggg', 'gGGGW', 'WGGWG', 'gWWGG', 'GGGGG']], [13, 3, ['KKKKK', 'sssss', 'sWSWS', 'sSWSS', 'sWSWS', 'SSSSS']]]
    },
    '6-3': {   // HYPERBOLICKÝ UZEL
      pal: {A:'#2fae94',h:'#a4f4e0',a:'#16604f',P:'#d8fff0',p:'#8cc9b4',N:'#ffd84a',S:'#ff4a5c',Y:'#ffe14d',v:'#06181a',D:'#dcebe6',d:'#7a918a'},
      kresli(g, d) {
        // ocas se zástrčkou
        g.cast(l=>l.line([[31,40],[33,34],[31,29-d]],'A',3),{A:['h','a']});g.cast(l=>l.box(29,23-d,34,28-d,'D'),{D:['D','d']});g.cast(l=>l.box(30,19-d,30,22-d,'Y').box(33,19-d,33,22-d,'Y'));
        // krk, smyčky do nekonečna
        g.cast(l=>l.box(13,28,22,38,'A'),{A:['h','a',1]});
        const smycka=x=>g.cast(l=>{l.el(x,39,8.8,7.4,'A');l.el(x,39,3.4,2.4,'.')},{A:['h','a',1]});
        smycka(9.5);smycka(26);g.cast(l=>l.line([[12,35],[22,42]],'A',5),{A:['h','a',1]},'a');
        for(const[x,y]of[[3,38],[5,43],[10,45],[30,43],[32,38],[27,33]])g.box(x,y,x+1,y,'N');
        // kápě kobry s hyperbolou
        g.cast(l=>l.poly([[17.5,3],[25,5],[30,12],[31,19],[27,26],[21,32],[15,32],[9,26],[5,19],[6,12],[11,5]],'A'),{A:['h','a',1]});
        g.poly([[17.5,14],[26,16],[27,20],[23,26],[19,30],[17,30],[13,26],[9,20],[10,16]],'P');g.box(18,18,18,29,'p').box(10,22,26,22,'p');
        g.line([[19,17],[20,20],[22,21],[25,21]],'S').line([[17,28],[16,24],[14,23],[11,23]],'S');
        // hlava
        g.cast(l=>l.poly([[8,10],[11,5],[17,2],[23,4],[25,9],[23,14],[18,17],[11,16]],'A'),{A:['h','a',1]});
        g.poly([[10,7],[16,9.4],[16,12],[10,12]],'K').poly([[24,7],[18.6,9.4],[18.6,12],[24,12]],'K');g.box(11,9,14,11,'Y').box(19,9,22,11,'Y').set(11,8,'Y').set(22,8,'Y');g.box(12,9,12,11,'K').box(20,9,20,11,'K');
        g.line([[10,14],[16,15],[21,13]],'K');g.box(12,15,12,17,'W').box(17,16,17,18,'W');
        g.cast(l=>l.line(d?[[11,16],[6,18],[3,16]]:[[11,16],[6,17],[3,20]],'S'));g.cast(l=>l.line(d?[[6,18],[3,20]]:[[6,17],[2,17]],'S'));
      },
      lo: [[4, 4, ['KKAAAAKK', 'YKYAAYKY', 'AAAAAAAA']], [5, 8, ['W']], [5, 9, ['PPPPpSPP', 'PPPPpPSS', 'pppppppp']], [6, 12, ['SSPpPP', '.PSpP.', '..Sp..']]]
    },
    '7-1': {   // MŘÍŽKOVÝ SKENER
      pal: {A:'#a0435c',h:'#f0a0b4',a:'#561e2e',N:'#ff5d7f',n:'#8f2a44',s:'#ffc0cc',v:'#1a060c',D:'#ecdde1',d:'#8f7a80',C:'#ffd84a'},
      kresli(g, d) {
        // promítaná mřížka
        g.cast(l=>l.poly([[10,28],[26,28],[34,40],[2,40]],'v'),{},'n');
        for(const y of (d?[30,34,39]:[28,32,37]))for(let x=1;x<35;x++)if(g.get(x,y)==='v')g.set(x,y,'N');
        for(const[a,b]of[[12,7],[15.5,14],[19.5,21],[23,28]])for(let y=28;y<40;y++){const x=Math.round(a+(b-a)*(y-28)/12);if(g.get(x,y)==='v')g.set(x,y,'n');}
        // zmenšené kopie
        for(const s of [0,1]){const z=s?zr:p=>p,o=s?d:-d*2;g.cast(l=>l.poly(z([[5,2-o],[9,9-o],[0.6,9-o]]),'N'),{N:['s','n']});}
        // velký trojúhelník
        g.cast(l=>l.poly([[17.5,-1],[19,1],[34.6,27],[34,28.4],[2,28.4],[1,27],[16.6,1]],'A'),{A:['h','a',1]});
        g.cast(l=>l.poly([[17.8,7],[29,25.4],[6.6,25.4]],'v'),{},'n');
        cocka(g,17.5,19,5.8,['D','d','N','s']);g.cast(l=>l.poly([[13,12],[22,12],[23,15],[17.6,16.6],[12,14.4]],'A'),{A:['h','a']});uklid(g,'DdA',2);
        g.box(8,23,9,24,'C').box(26,23,27,24,d?'C':'n');
      },
      lo: [[6, 8, ['DNNNNd', 'DWKNNd', 'DNKNNd', '.dNNd.']]]
    },
    '7-2': {   // OBJEMOVÝ TREZOR
      pal: {A:'#8a5562',h:'#e0b0ba',a:'#4a2832',B:'#6b3c48',D:'#ecdde1',d:'#94808a',N:'#ff5d7f',n:'#a12a4a',s:'#ffc0cc',v:'#1a060c',Y:'#ffd84a',y:'#b98a10'},
      kresli(g, d) {
        for(const x of [9,20])g.cast(l=>l.box(x,42,x+5,46,'B'),{B:['h','a']});
        // válec
        g.cast(l=>{l.box(7,17,28,41,'A');l.el(17.5,41,11,3,'A');});
        g.kazdy((x,y,c)=>c==='A'&&y>16&&x>6&&x<29?(x<9?'h':x>25?'a':x>22?'B':0):0);
        g.cast(l=>l.el(17.5,16.5,11,3,'h'));
        // helma = kužel
        g.cast(l=>{l.poly([[17.5,-0.6],[18.6,1],[27,14],[8,14],[16.6,1]],'Y');l.el(17.5,14,9.4,2.6,'Y');});g.kazdy((x,y,c)=>c==='Y'&&y<17?(x>17.5+(y+1)*0.28?'y':x<17.5-(y-3)*0.42?'W':0):0);
        // paže a pěsti = koule
        for(const s of [0,1]){const z=s?zr:p=>p,o=s?-d:d,k=s?31.2:3.8;g.cast(l=>l.line(z([[8,27],[4,29+o]]),'d',3));
          g.cast(l=>l.el(k,34+o,4.2,4.2,'n'));g.el(k-0.5,33.5+o,3.6,3.6,'N');g.box(Math.round(k)-2,32+o,Math.round(k)-1,33+o,'s');}
        // oči
        g.poly([[9,18],[17,21.6],[17,25],[9,25]],'K').poly([[27,18],[19,21.6],[19,25],[27,25]],'K');g.poly([[10,20],[16,22.6],[16,24.6],[10,24.6]],'N').poly([[26,20],[20,22.6],[20,24.6],[26,24.6]],'N');g.box(11,23,12,24,'K').box(21,23,22,24,'K');
        // dveře s kolem
        g.el(17.5,34,8,8,'K');g.el(17.5,34,7.2,7.2,'d');g.el(17,33.5,6.6,6.6,'D');g.el(17.5,33.5,5.2,5.2,'v');
        g.kazdy((x,y,c)=>{const p=x-17.5,q=y-33.5,u=d?(p+q)*0.707:p,w=d?(p-q)*0.707:q;return c==='v'&&Math.hypot(p,q)<6&&Math.min(Math.abs(u),Math.abs(w))<1?'D':0;});
        g.box(16,32,19,35,'K').box(17,33,18,34,'Y');
      },
      lo: [[5, 10, ['KKAAAAKK', 'NNKAAKNN', 'KNNAAKNN']], [5, 13, ['.DDDDDD.', 'DDvDDvDD', 'DvvDDvvD', 'DDDYYDDD', 'DDDYYDDd', 'DvvDDvvd', 'DDvDDvdd', '.dddddd.']], [1, 16, ['s']], [15, 16, ['s']]],
      lo1: [[5, 14, ['DDvvvvDD', 'DvDvvDvD', 'DvvYYvvD', 'DvvYYvvd', 'DvDvvDvd', 'DDvvvvdd']]]
    },
    '7-3': {   // SPRÁVCE SYSTÉMU
      pal: {A:'#5a3446',h:'#c08aa0',a:'#2c1620',B:'#3c2230',N:'#ff5d7f',n:'#a12a4a',S:'#ff2244',s:'#ffb0bc',D:'#ecdde1',d:'#94808a',v:'#14060c',Y:'#ffd84a',y:'#b98a10'},
      kresli(g, d) {
        // kabely
        for(const s of [0,1]){const z=s?zr:p=>p,o=s?1-d:d;g.cast(l=>l.line(z([[10,33],[4,33],[2+o,38],[4-o,42],[3,45]]),'N',3),{N:['N','n']});}
        // roucho
        g.cast(l=>l.poly([[11,25],[25,25],[28,34],[32,46.6],[25,44],[21,46.8],[17.5,44],[14,46.8],[10,44],[4,46.6],[8,34]],'A'),{A:['h','a',1]});
        g.poly([[14,36],[22,36],[24,43],[20,45.6],[17.5,43],[15,45.6],[11,43]],'B');
        // ramena s bodci
        for(const s of [0,1]){const z=s?zr:p=>p;g.cast(l=>l.poly(z([[13,23],[7,20],[0.6,16],[2.6,22],[0.6,27],[5,30],[12,30]]),'A'),{A:['h','a',1]});g.box(s?27:6,25,s?29:8,26,'N');}
        // příkazová řádka na hrudi
        g.box(11,28,24,36,'K').box(12,29,23,35,'v');g.px(13,30,['N....','.N...','..N..','.N...','N....']);if(!d)g.box(18,34,21,34,'N');else g.box(18,30,21,34,'N');
        // hlava = jedno velké oko
        g.cast(l=>l.el(17.5,16,12,9.4,'A'),{A:['h','a',1]});g.el(17.5,16.4,10,7.2,'K');g.el(17.5,16.6,9.2,6.4,'W');
        g.kazdy((x,y,c)=>c==='W'&&y>9&&y<24&&(y>21||x>25)?'s':0);
        g.el(15.6,16.6,5,5.4,'n');g.el(15.6,16.6,4.2,4.6,'S');g.box(15,13,16,20,'K').box(14,12,14,19,'K').box(12,13,13,14,'W');g.box(18,19,18,20,'s');
        // víčko ztěžklé hněvem
        g.cast(l=>l.poly([[6,10],[10,8],[25,8],[29.6,10],[28,13],[22,11.6],[17.5,12.6],[13,11.6],[7,13]],'A'),{A:['h','a']});
        // koruna správce
        g.cast(l=>l.poly([[8.6,9.4],[7,1.6],[12.6,5],[17.5,-0.6],[18.4,-0.6],[23.4,5],[29,1.6],[27.4,9.4]],'Y'),{Y:['W','y']});
        g.box(12,6,13,7,d?'N':'n').box(17,5,18,7,d?'n':'N').box(22,6,23,7,d?'N':'n');
        uklid(g,'AahWN',2);
      },
      lo: [[6, 14, ['vNvvvv', 'vvNvvv', 'vNvNNv', 'vvvvvv']]],
      lo1: [[9, 15, ['NN']]]
    }
  };
  for (const m in SADA) { const kresli = SADA[m].kresli; SADA[m].kresli = (g, d) => { kresli(g, d); pravyOkraj(g); }; }
  window.RPGBossove.pridej(9, SADA);
})();
