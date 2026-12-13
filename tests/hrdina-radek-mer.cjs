/* ══════════════════════════════════════════════════════════════════════
   Sdílené měřidlo: pixelový hrdina v avataru řádku (žebříček třídy, čekárna a pořadí živého souboje, žebříček Věže).

   Avatar spolužáka je plátno 32 × 32 px: tmavá dlaždice, uprostřed (6..25) poprsí hrdiny 20 × 20, přes celé plátno volitelně rám z obchodu
   (`RPGKosmetika.rowAvatar`). Měřidlo porovnává jeho pixely s NEZÁVISLOU kresbou téhož hrdiny — ne s tím, co vrací kontrolovaný modul:
     • 'sprite:N'  hrdina hry N z arény (`RPGSpritesN.setSkin(skin)` + `drawHeroOn`) — cesta, kterou kreslí aréna a mapa
     • 'portret'   avatar z modulu portrétů (`RPGHeroPortrait.paint` s paletou skinu) — cesta hubu
   (u portrétu jde zvolit svět: 'portret:g8' = silueta 8. ročníku, samotné 'portret' = zlatý avatar z hubu)
   a z obou bere horních 20 řádků siluety od prvního nakresleného řádku. Skin přihlášeného hráče se po kreslení vrací.
   Avatar se v řádku hledá podle `.lk-av` (žebříčky her); čtvrtý prvek argumentu ho nahradí jiným selektorem (učitelská konzole: `.ic-av`
   na kartě Infocentra, `.kh-av` v přehledu žáků). Sprite moduly pro 'sprite:N' smí test do stránky přidat AŽ PO nakreslení avatarů —
   `RPGKosmetika` pak vybírá zdroj hrdiny z `RPGSpritesN` místo ze zdroje nastaveného stránkou.

   Funkce `HRDINA_MER` běží VE STRÁNCE (page.evaluate), proto je samostatná a nesmí sahat na nic z Node.
   Vrací { shoda, celkem, pomer, ram, pruhledne, kopie }:
     shoda / celkem   kolik z neprůhledných pixelů referenčního hrdiny je v avataru stejných (vnitřek 6..25)
     ram              kolik pixelů MIMO vnitřek se liší od tmavé dlaždice #0a1224 (rám z obchodu; bez rámu 0)
     pruhledne        kolik pixelů plátna není neprůhledných (dlaždice kryje všechno, takže 0)
   `null`, když v řádku avatar 32 × 32 není.
   ══════════════════════════════════════════════════════════════════════ */
'use strict';

function HRDINA_MER(arg) {
  const radekSel = arg[0], zdroj = arg[1], skin = arg[2], avSel = arg[3] || '.lk-av';
  const r = document.querySelector(radekSel);
  const cv = r && r.querySelector(avSel + ' canvas');
  if (!cv || cv.width !== 32 || cv.height !== 32) return null;
  const x = cv.getContext('2d').getImageData(0, 0, 32, 32).data;
  const vlastni = (() => { try { const it = RPGWallet.itemById(RPGWallet.activeId('skin')); return it && it.skinKey ? it.skinKey : null; } catch (e) { return null; } })();
  const ref = document.createElement('canvas'); ref.width = 20; ref.height = 60;
  const rc = ref.getContext('2d'); rc.imageSmoothingEnabled = false;
  if (String(zdroj).split(':')[0] === 'portret') {
    const klic = String(zdroj).split(':')[1] || 'avatar';
    const P = window.RPGHeroPortrait, sub = document.createElement('canvas'); sub.width = 20; sub.height = 29;
    P.paint(sub, P.grid(klic), P.palette(klic, skin || null), { shadow: false, scale: 1 });
    rc.drawImage(sub, 0, 0);
  } else {
    const sp = window['RPGSprites' + String(zdroj).split(':')[1]];
    sp.setSkin(skin || null); sp.drawHeroOn(rc, 0, 30, 1, 0, false); sp.setSkin(vlastni);
  }
  const rd = rc.getImageData(0, 0, 20, 60).data;
  let first = -1; for (let y = 0; y < 60 && first < 0; y++) for (let c = 0; c < 20; c++) if (rd[(y * 20 + c) * 4 + 3] > 0) { first = y; break; }
  let shoda = 0, celkem = 0;
  for (let y = 0; y < 20; y++) for (let c = 0; c < 20; c++) {
    const i = ((first + y) * 20 + c) * 4; if (rd[i + 3] === 0) continue; celkem++;
    const j = ((y + 6) * 32 + (c + 6)) * 4;
    if (x[j] === rd[i] && x[j + 1] === rd[i + 1] && x[j + 2] === rd[i + 2] && x[j + 3] === 255) shoda++;
  }
  let ram = 0, pruhledne = 0;
  for (let y = 0; y < 32; y++) for (let c = 0; c < 32; c++) {
    const j = (y * 32 + c) * 4; if (x[j + 3] !== 255) pruhledne++;
    if (y >= 6 && y < 26 && c >= 6 && c < 26) continue;
    if (!(x[j] === 10 && x[j + 1] === 18 && x[j + 2] === 36 && x[j + 3] === 255)) ram++;
  }
  return { shoda, celkem, pomer: celkem ? shoda / celkem : 0, ram, pruhledne };
}

/* Podíl shodných pixelů, od kterého se hrdina bere za „ve správném skinu“: vnitřek rámu s nejtlustším okrajem má v rozích pár ozdobných
   pixelů, které hrdinu mírně přebijí. Naměřeno (tests/rpg-hrdina-radek.test.cjs, 10 rámů × 6 barev × 7 her + hub): nejnižší shoda 98,2 %
   (hra 8, věnec); hrdina v jiném skinu se s referencí shoduje nejvýš z 43 %. Práh 97 % leží mezi nimi. */
const SHODA = 0.97;

module.exports = { HRDINA_MER, SHODA };
