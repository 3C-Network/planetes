// Rendu final calculé par l'appli, sans IA (processus principal) : il part dès que l'aperçu attend votre validation,
// et tourne pendant que vous le regardez. Le superviseur décide de la suite : livrer, ou arrêter et supprimer.
//
// Le studio écrit <Id>.<langue>.provisoire.mp4 ; `adopter` le renomme en <Id>.<langue>.mp4 une fois l'aperçu validé.
'use strict';

const { spawn, execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const APERCU = /^([\w-]+)\.([a-z]{2})\.apercu(?:\.nouveau)?\.mp4$/;
const PROVISOIRE = /\.provisoire(\.nouveau)?\.mp4$/;

// Quelle composition rendre, et en quelles langues ? Celles de l'aperçu le plus récent. null : rien de reconnu.
function reperer(absDossier) {
  let l;
  try {
    const r = path.join(absDossier, 'rendus');
    l = fs.readdirSync(r).map((f) => ({ m: f.match(APERCU), t: fs.statSync(path.join(r, f)).mtimeMs })).filter((x) => x.m).sort((x, y) => y.t - x.t);
  } catch (e) { return null; }
  if (!l.length) return null;
  const composition = l[0].m[1];
  return { composition, langues: [...new Set(l.filter((x) => x.m[1] === composition).map((x) => x.m[2]))].sort() };
}

function tuerProgramme(p) {
  if (process.platform === 'win32') execFile('taskkill', ['/pid', String(p.pid), '/T', '/F'], { windowsHide: true }, () => {});
  else p.kill();
}
function supprimer(f) { try { fs.rmSync(f, { force: true }); } catch (e) { /* fichier ouvert ailleurs : il reste, sans gêner */ } }

// opt : { studioDir, dossier (« productions/… »), composition, langues, faits ({ langue: chemin }, complété au fur et à mesure),
//         avance(langue, pourcent), fini(erreur, faits) }. Renvoie { arreter() } ; après un arrêt, plus aucun appel.
function lancer(opt) {
  const faits = opt.faits, rendus = path.join(opt.studioDir, opt.dossier, 'rendus');
  let p = null, arrete = false;
  const finir = (err) => { if (!arrete) { arrete = true; opt.fini(err, faits); } };
  // `npm` passe par le shell : rien d'autre que des noms simples ne doit y entrer.
  const sain = /^productions(\/[\w-][\w.-]*)+$/.test(opt.dossier) && /^[\w-]+$/.test(opt.composition) && opt.langues.length && opt.langues.every((l) => /^[a-z]{2}$/.test(l));
  const suite = () => {
    if (arrete) return;
    const langue = opt.langues.find((l) => !faits[l]);
    if (!langue) return finir('');
    opt.avance(langue, 0);
    const essai = process.env.PLANETES_RENDU; // développement : un faux rendu (dev/faux-rendu.js)
    p = essai
      ? spawn(process.execPath, [essai, opt.dossier, langue, opt.composition], { cwd: opt.studioDir, env: Object.assign({}, process.env, { ELECTRON_RUN_AS_NODE: '1' }), windowsHide: true })
      : spawn('npm --prefix studio run rendu -- ' + opt.dossier + ' ' + langue + ' --composition=' + opt.composition + ' --echelle=1 --provisoire', { cwd: opt.studioDir, shell: true, windowsHide: true });
    // Priorité basse : la lecture de l'aperçu passe avant. Les programmes lancés par celui-ci en héritent.
    try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (e) { /* déjà sorti */ }
    let texte = '', clos = false;
    const lire = (d) => {
      texte = (texte + d).slice(-4000);
      const pct = [...String(d).matchAll(/rendu (\d+) %/g)].pop();
      if (pct && !arrete) opt.avance(langue, Number(pct[1]));
    };
    p.stdout.setEncoding('utf8'); p.stderr.setEncoding('utf8');
    p.stdout.on('data', lire); p.stderr.on('data', lire);
    const sortie = (code, err) => {
      if (clos) return;
      clos = true;
      if (arrete) return;
      // Le studio annonce le fichier écrit. Sans l'option --provisoire (studio pas à jour), c'est déjà le nom final.
      const f = (texte.match(/✔ (.+?\.mp4) \(\d+ s\)/) || [])[1];
      if (code === 0 && f && path.dirname(path.resolve(f)) === path.resolve(rendus) && fs.existsSync(f)) { faits[langue] = path.resolve(f); return suite(); }
      const detail = err || (texte.match(/✖ (.+)/) || [])[1] || texte.trim().split(/\r?\n/).pop() || 'code ' + code;
      finir(detail.slice(0, 300));
    };
    p.on('error', (e) => sortie(1, e.message));
    p.on('close', (code) => sortie(code));
  };
  if (sain) suite(); else setImmediate(() => finir('nom de dossier ou de composition inattendu'));
  return {
    // garder : on reprendra plus tard (arrêt de la production), les langues finies restent.
    arreter(garder) {
      if (arrete) return;
      arrete = true;
      const nettoyer = () => {
        for (const l of opt.langues) if (!faits[l]) for (const n of ['.provisoire.mp4', '.provisoire.nouveau.mp4']) supprimer(path.join(rendus, opt.composition + '.' + l + n));
        if (!garder) effacer(faits);
      };
      if (p && p.exitCode === null) { p.once('close', nettoyer); tuerProgramme(p); } else nettoyer();
    }
  };
}
function effacer(faits) { for (const f of Object.values(faits || {})) supprimer(f); }
// Aperçu validé : les fichiers provisoires prennent leur nom définitif. Renvoie les noms, ou lève une erreur.
function adopter(faits) {
  return Object.values(faits).map((f) => {
    if (!PROVISOIRE.test(f)) return path.basename(f);
    let cible = f.replace(PROVISOIRE, '.mp4');
    try { fs.renameSync(f, cible); } catch (e) {
      // Ancienne vidéo finale ouverte dans un lecteur : la nouvelle se range à côté, comme le fait le studio.
      if (!fs.existsSync(cible)) throw e;
      cible = cible.replace(/\.mp4$/, '.nouveau.mp4');
      fs.renameSync(f, cible);
    }
    return path.basename(cible);
  });
}

module.exports = { reperer, lancer, effacer, adopter, PROVISOIRE };
