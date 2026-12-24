/* Zdroj sprite světa ročníku i s kresbami bossů, které musí běžet PŘED ním (od 23. 12. 2026 mají všechny ročníky
   bosse v `rpg-bossove-<ročník>.js`; chybějící soubor shodí čtení, ne tiše ubere bosse). Testy, které svět načítají v Node, berou zdroj odsud, aby neměřily
   svět bez bossů a netvářily se zeleně. */
'use strict';
const fs = require('fs'), path = require('path');
const P = f => path.join(__dirname, '..', 'projects', f);
/* jména souborů v pořadí načtení */
const soubory = g => ['rpg-bossove.js', `rpg-bossove-${g}.js`, `rpg-sprites-${g}.js`];
const bosse = g => soubory(g).slice(0, -1).map(f => fs.readFileSync(P(f), 'utf8')).join('\n;\n');
const zdroj = g => soubory(g).map(f => fs.readFileSync(P(f), 'utf8')).join('\n;\n');
module.exports = { soubory, bosse, zdroj };
