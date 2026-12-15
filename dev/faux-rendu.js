// Faux rendu final pour tester le superviseur sans le studio (développement uniquement), activé par PLANETES_RENDU=<ce fichier>.
// Comme `npm run rendu -- … --provisoire` : il avance, écrit <Id>.<langue>.provisoire.mp4 et annonce le fichier.
// FAUX_RENDU_PAS : durée d'une étape en ms (10 étapes) ; un fichier rendus/ECHEC dans le dossier le fait échouer.
'use strict';
const fs = require('fs');
const path = require('path');
const [dossier, langue, composition] = process.argv.slice(2);
const r = path.resolve(dossier, 'rendus');
fs.appendFileSync(path.join(r, 'lancements.txt'), langue + '\n');
let n = 0;
const t = setInterval(() => {
  n += 1;
  process.stdout.write('\r  rendu ' + n * 10 + ' %   ');
  if (n === 5 && fs.existsSync(path.join(r, 'ECHEC'))) { console.error('✖ composition introuvable'); process.exit(1); }
  if (n < 10) return;
  clearInterval(t);
  const f = path.join(r, composition + '.' + langue + '.provisoire.mp4');
  fs.writeFileSync(f, 'final');
  console.log('\n✔ ' + f + ' (3 s)');
}, Number(process.env.FAUX_RENDU_PAS || 20));
