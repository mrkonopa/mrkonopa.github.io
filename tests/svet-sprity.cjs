/* Zdroj sprite světa ročníku i s kresbami bossů, které musí běžet PŘED ním (od 22. 12. 2026 má 4. ročník bosse
   v `rpg-bossove-4.js`; další ročníky přibudou). Testy, které svět načítají v Node, berou zdroj odsud, aby neměřily
   svět bez bossů a netvářily se zeleně. */
'use strict';
const fs = require('fs'), path = require('path');
const P = f => path.join(__dirname, '..', 'projects', f);
const maBosse = g => fs.existsSync(P(`rpg-bossove-${g}.js`));
/* jména souborů v pořadí načtení */
const soubory = g => (maBosse(g) ? ['rpg-bossove.js', `rpg-bossove-${g}.js`] : []).concat(`rpg-sprites-${g}.js`);
const bosse = g => soubory(g).slice(0, -1).map(f => fs.readFileSync(P(f), 'utf8')).join('\n;\n');
const zdroj = g => soubory(g).map(f => fs.readFileSync(P(f), 'utf8')).join('\n;\n');
module.exports = { soubory, bosse, zdroj, maBosse };
