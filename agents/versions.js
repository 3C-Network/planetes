// Versions d'une vidéo (processus principal) : ranger l'ancienne avant d'en faire une nouvelle, y revenir si la nouvelle
// est abandonnée, et garder avec chaque vidéo le code de son montage.
//
// <dossier>/versions/v1/ : script, sources, kit, coût, voix, rendus et montage/ de la version 1, plus version.json.
// Les médias restent communs à toutes les versions : ce sont eux qui pèsent, et la nouvelle les réutilise.
'use strict';
const fs = require('fs');
const path = require('path');

// Toujours rangés : la nouvelle version les refait. Avec un nouveau script, la voix est à refaire aussi : laissée en place,
// elle passerait pour la bonne.
const RANGES = ['rendus', 'cout.json', 'montage'];
const VOIX = ['audio', 'narration.en.json', 'narration.fr.json', 'motscles.json'];
// Copiés : la nouvelle version part d'eux.
const COPIES = ['script.md', 'sources.md', 'medias.md', 'musique.json', 'publication.md'];
const FINAL = /^([\w-]+)\.([a-z]{2})(\.nouveau)?\.mp4$/; // ni aperçu, ni rendu provisoire

const lire = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const existe = (...p) => fs.existsSync(path.join(...p));

// Les rendus finaux d'un dossier, un par langue : le plus récent.
function finaux(abs) {
  const l = {};
  let noms = [];
  try { noms = fs.readdirSync(path.join(abs, 'rendus')); } catch (e) { /* pas encore de rendu */ }
  for (const f of noms) {
    const m = f.match(FINAL);
    if (!m) continue;
    const t = fs.statSync(path.join(abs, 'rendus', f)).mtimeMs;
    if (!l[m[2]] || t > l[m[2]].t) l[m[2]] = { langue: m[2], fichier: 'rendus/' + f, composition: m[1], t };
  }
  return Object.keys(l).sort().map((k) => l[k]);
}
function numeros(abs) {
  try { return fs.readdirSync(path.join(abs, 'versions')).map((n) => Number((n.match(/^v(\d+)$/) || [])[1])).filter(Boolean).sort((x, y) => x - y); } catch (e) { return []; }
}
function courante(abs) { return (numeros(abs).pop() || 0) + 1; }

// ---------- Code du montage ----------
// Une vidéo a deux rangements possibles : inscrite dans Root.tsx, ou, depuis le 20/12/2026, dans son propre dossier
// studio/src/compositions/<vidéo>/, dont un fichier exporte `composition` et que Root.tsx trouve seul.
function texte(f) { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return ''; } }
function parDossier(studioDir) { return /require\.context\(/.test(texte(path.join(studioDir, 'studio', 'src', 'Root.tsx'))); }
function dansSonDossier(src, id) {
  const racine = path.join(src, 'compositions');
  let dossiers = [];
  try { dossiers = fs.readdirSync(racine, { withFileTypes: true }).filter((e) => e.isDirectory()); } catch (e) { return null; }
  for (const d of dossiers) for (const f of fs.readdirSync(path.join(racine, d.name))) {
    if (!/\.tsx$/.test(f)) continue;
    const abs = path.join(racine, d.name, f), t = texte(abs);
    if (/export\s+const\s+composition\b/.test(t) && id.test(t)) return abs;
  }
  return null;
}
function tous(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? tous(path.join(d, e.name)) : [path.join(d, e.name)])); }
// Le fichier de la composition, et tout ce qu'il importe dans studio/src, de proche en proche. null : code introuvable.
function codeDe(studioDir, composition) {
  const src = path.join(studioDir, 'studio', 'src'), root = texte(path.join(src, 'Root.tsx')), id = new RegExp('id=\\{?["\']' + composition + '["\']');
  const i = root.search(id);
  const nom = i < 0 ? null : (root.slice(i).match(/component=\{(\w+)\}/) || [])[1];
  const imp = nom && [...root.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"](\.[^'"]+)['"]/g)].find((m) => new RegExp('\\b' + nom + '\\b').test(m[1]));
  const resoudre = (de, vers) => {
    const base = path.resolve(path.dirname(de), vers);
    return ['', '.tsx', '.ts', '/index.tsx', '/index.ts'].map((x) => base + x).find((f) => f.startsWith(src + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile());
  };
  const inscrite = imp && resoudre(path.join(src, 'Root.tsx'), imp[2]), entree = inscrite || dansSonDossier(src, id);
  if (!entree) return null;
  const vus = new Set(inscrite ? [entree] : tous(path.dirname(entree))); // son dossier n'est qu'à elle : il est gardé en entier
  for (const f of vus) {
    if (!/\.tsx?$/.test(f)) continue;
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) { const g = resoudre(f, m[1]); if (g) vus.add(g); }
  }
  const rel = (f) => path.relative(src, f).split(path.sep).join('/');
  return { src, entree: rel(entree), fichiers: [...vus].map(rel).sort() };
}
// Où est le code d'une composition, depuis la racine du studio ; '' s'il est introuvable.
function fichierDe(studioDir, composition) { const c = codeDe(studioDir, composition); return c ? 'studio/src/' + c.entree : ''; }
// La copie gardée avec la vidéo existe-t-elle, et correspond-elle à l'endroit où le code est rangé aujourd'hui ?
function montageAJour(studioDir, abs, composition) {
  const m = lire(path.join(abs, 'montage', 'montage.json')), ici = m && fichierDe(studioDir, composition);
  return !!m && (!ici || ici === 'studio/src/' + m.entree);
}
// Copie ce code dans <dest>/montage/ : avec la voix et les médias, la vidéo se refait alors depuis son seul dossier.
function sauverMontage(studioDir, dest, composition) {
  const c = codeDe(studioDir, composition);
  if (!c) return false;
  const d = path.join(dest, 'montage');
  fs.rmSync(d, { recursive: true, force: true });
  for (const f of c.fichiers.concat('Root.tsx')) {
    fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true });
    fs.copyFileSync(path.join(c.src, f), path.join(d, f));
  }
  fs.writeFileSync(path.join(d, 'montage.json'), JSON.stringify({ composition, entree: c.entree, fichiers: c.fichiers, sauveA: new Date().toISOString() }, null, 1));
  return true;
}

// ---------- Ranger, revenir ----------
// Déplace plusieurs éléments, ou aucun : un fichier ouvert dans un lecteur fait échouer Windows en cours de route.
function deplacer(de, vers, noms) {
  const faits = [];
  fs.mkdirSync(vers, { recursive: true });
  try {
    for (const n of noms) if (existe(de, n)) { fs.renameSync(path.join(de, n), path.join(vers, n)); faits.push(n); }
  } catch (e) {
    for (const n of faits.reverse()) fs.renameSync(path.join(vers, n), path.join(de, n));
    throw new Error(/EBUSY|EPERM|EACCES/.test(e.code || '') ? 'un fichier de cette vidéo est ouvert ailleurs : fermez le lecteur vidéo et la fenêtre du dossier, puis réessayez' : e.message);
  }
}
// mode : « montage » (la voix ne change pas) ou « script ». Renvoie { version (la nouvelle), composition }.
function archiver(studioDir, abs, mode, remarques) {
  const f = finaux(abs), n = courante(abs), v = path.join(abs, 'versions', 'v' + n);
  if (!f.length) throw new Error('cette vidéo n’a pas de rendu final');
  const composition = f.slice().sort((x, y) => y.t - x.t)[0].composition, cout = lire(path.join(abs, 'cout.json')) || {};
  if (!montageAJour(studioDir, abs, composition)) sauverMontage(studioDir, abs, composition);
  if (mode === 'montage' && !existe(abs, 'montage')) throw new Error('le code de son montage (« ' + composition + ' ») est introuvable sur ce PC. Vous pouvez repartir du script');
  try {
    fs.mkdirSync(v, { recursive: true });
    for (const c of COPIES) if (existe(abs, c)) fs.copyFileSync(path.join(abs, c), path.join(v, c));
    fs.writeFileSync(path.join(v, 'version.json'), JSON.stringify({ version: n, composition, suite: mode, remarques, rangeeA: new Date().toISOString() }, null, 1));
    deplacer(abs, v, RANGES.concat(mode === 'script' ? VOIX : []));
  } catch (e) {
    for (const c of COPIES.concat('version.json')) fs.rmSync(path.join(v, c), { force: true });
    try { fs.rmdirSync(v); fs.rmdirSync(path.dirname(v)); } catch (x) { /* il y a d'autres versions */ }
    throw e;
  }
  fs.writeFileSync(path.join(abs, 'cout.json'), JSON.stringify({ titre: cout.titre, chaine: cout.chaine, version: n + 1 }, null, 1)); // la nouvelle version a son propre compte
  // Images de contrôle : refaites à chaque montage, et 100 à 160 Mo.
  try { fs.rmSync(path.join(v, 'rendus', 'controle'), { recursive: true, force: true }); } catch (e) { /* ouvertes ailleurs : elles restent */ }
  return { version: n + 1, composition };
}
// Nouvelle version abandonnée : elle est mise de côté (versions/brouillon-v2), et la précédente reprend sa place, code compris.
function revenir(studioDir, abs) {
  const n = numeros(abs).pop(), v = n && path.join(abs, 'versions', 'v' + n);
  if (!v) throw new Error('aucune version précédente');
  if (finaux(abs).length) throw new Error('la version actuelle est terminée');
  let b = path.join(abs, 'versions', 'brouillon-v' + (n + 1)), k = 1;
  while (fs.existsSync(b)) b = path.join(abs, 'versions', 'brouillon-v' + (n + 1) + '-' + ++k);
  const noms = fs.readdirSync(v).filter((x) => x !== 'version.json');
  deplacer(abs, b, noms);
  try { deplacer(v, abs, noms); } catch (e) { deplacer(b, abs, noms); throw e; }
  fs.rmSync(path.join(v, 'version.json'), { force: true });
  fs.rmdirSync(v);
  const m = lire(path.join(abs, 'montage', 'montage.json')), src = path.join(studioDir, 'studio', 'src');
  if (!m) return n;
  // Seul le code propre à cette vidéo revient : les décors partagés servent peut-être à d'autres depuis.
  const d = path.posix.dirname(m.entree);
  for (const f of m.fichiers.filter((x) => x === m.entree || (d !== 'compositions' && x.startsWith(d + '/')))) {
    const ici = path.join(src, f), garde = path.join(b, 'montage', f);
    if (fs.existsSync(ici)) { fs.mkdirSync(path.dirname(garde), { recursive: true }); fs.copyFileSync(ici, garde); }
    fs.mkdirSync(path.dirname(ici), { recursive: true });
    fs.copyFileSync(path.join(abs, 'montage', f), ici);
  }
  return n;
}
// Les anciennes versions, la plus récente d'abord.
function anciennes(abs) {
  return numeros(abs).reverse().map((n) => ({ version: n, rendus: finaux(path.join(abs, 'versions', 'v' + n)).map((r) => ({ langue: r.langue, chemin: 'versions/v' + n + '/' + r.fichier })) }));
}

module.exports = { parDossier, fichierDe, montageAJour, finaux, courante, anciennes, archiver, revenir, sauverMontage };
