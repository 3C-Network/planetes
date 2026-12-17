// Compte les médias visuels rapportés par Bobine. Elle l'annonce elle-même, mais une vidéo a été montée avec
// 9 médias au lieu de 15, les mêmes images revenant partout : l'appli vérifie donc sur le disque.
'use strict';
const fs = require('fs');
const path = require('path');

const VISUEL = /\.(png|jpe?g|webp|gif|avif|mp4|webm|mov)$/i;
const PLANCHE = /planche-\d+\.png$/i; // vignettes de tri, pas des médias
const SECONDES_PAR_MEDIA = 5; // au moins un média différent toutes les 5 s

const lire = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
// Durée de la voix anglaise ; à défaut, d'après ses mots (2,8 par seconde) ; sinon, une vidéo d'une minute.
function duree(dossier) {
  const meta = lire(path.join(dossier, 'audio', 'voix.en.meta.json'));
  if (meta && meta.dureeMs > 0) return meta.dureeMs / 1000;
  const n = lire(path.join(dossier, 'narration.en.json'));
  const mots = n && Array.isArray(n.scenes) ? n.scenes.reduce((s, x) => s + String(x.texte || '').split(/\s+/).filter(Boolean).length, 0) : 0;
  return mots ? mots / 2.8 : 61;
}
function compter(dossier) {
  if (!dossier || !fs.existsSync(dossier)) return null;
  let visuels = 0;
  for (const d of ['images', 'clips']) {
    try { visuels += fs.readdirSync(path.join(dossier, 'medias', d)).filter((f) => VISUEL.test(f) && !PLANCHE.test(f)).length; } catch (e) { /* dossier absent */ }
  }
  const s = Math.round(duree(dossier));
  return { visuels, secondes: s, minimum: Math.ceil(s / SECONDES_PAR_MEDIA) };
}

module.exports = { compter };
