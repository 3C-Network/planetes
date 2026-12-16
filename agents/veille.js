// Empêche le PC de se mettre en veille tout seul pendant que les agents travaillent : une veille en plein calcul fait
// échouer la vidéo. Dès que plus rien ne tourne (attente de l'humain, limite, arrêt), le PC retrouve ses réglages.
// Fermer le capot ou choisir « Veille » endort toujours le PC.
'use strict';
const { powerSaveBlocker, powerMonitor } = require('electron');

let blocage = null; // { id, type }
let occupe = false;
let ecoute = false;

// Sur batterie, Windows lève le blocage quelques minutes après l'extinction de l'écran : il doit donc rester allumé.
function regler() {
  const type = !occupe ? null : powerMonitor.isOnBatteryPower() ? 'prevent-display-sleep' : 'prevent-app-suspension';
  if ((blocage && blocage.type) === type) return;
  if (blocage) powerSaveBlocker.stop(blocage.id);
  blocage = type ? { id: powerSaveBlocker.start(type), type } : null;
}
function eveiller(oui) {
  if (oui && !ecoute) { ecoute = true; powerMonitor.on('on-ac', regler); powerMonitor.on('on-battery', regler); }
  if (occupe === !!oui) return;
  occupe = !!oui;
  regler();
}

module.exports = { eveiller };
