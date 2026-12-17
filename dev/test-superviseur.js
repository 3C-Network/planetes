// Test du superviseur avec le faux claude : file d'idées, Démarrer / Arrêter, validations différées,
// reprise après fermeture, Écho et Bobine ensemble, rendu final par l'appli, limite bien entamée. Usage : node dev/test-superviseur.js   (aucun appel à Claude, aucun abonnement)
'use strict';
const Module = require('module');
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'planetes-test-'));
const studio = path.join(tmp, 'studio');
fs.mkdirSync(path.join(studio, '.claude', 'skills', 'script'), { recursive: true });
fs.mkdirSync(path.join(studio, 'productions', '2026-12-13_test'), { recursive: true });
fs.writeFileSync(path.join(studio, 'AGENTS.md'), '# test');
fs.writeFileSync(path.join(studio, '.claude', 'skills', 'script', 'SKILL.md'), '# test');
for (const c of ['crash-test', '_modele']) { fs.mkdirSync(path.join(studio, 'chaines', c), { recursive: true }); fs.writeFileSync(path.join(studio, 'chaines', c, 'charte.md'), '# ' + c); }
fs.writeFileSync(path.join(studio, 'CHARTE.md'), '# commune');
fs.writeFileSync(path.join(tmp, 'agents.json'), JSON.stringify({ reglages: { studioDir: studio, owner: 'Testeur' } }));
process.env.PLANETES_CLAUDE = path.join(__dirname, 'faux-claude.js');
process.env.PLANETES_RENDU = path.join(__dirname, 'faux-rendu.js');
const RENDUS = path.join(studio, 'productions', '2026-12-13_test', 'rendus');
const existe = (f) => fs.existsSync(path.join(RENDUS, f));

// Electron simulé : juste ce que le superviseur utilise.
let handlers, quitters;
const veille = { suivant: 1, actifs: new Map(), batterie: false, ecoutes: {} }; // blocages de mise en veille en cours
const electron = {
  app: { getPath: () => tmp, on: (ev, fn) => { if (ev === 'before-quit') quitters.push(fn); } },
  ipcMain: { handle: (nom, fn) => { handlers[nom] = fn; } },
  dialog: {}, shell: {},
  powerSaveBlocker: { start: (type) => { veille.actifs.set(veille.suivant, type); return veille.suivant++; }, stop: (id) => { assert.ok(veille.actifs.delete(id), 'blocage inconnu'); } },
  powerMonitor: { isOnBatteryPower: () => veille.batterie, on: (ev, fn) => { veille.ecoutes[ev] = fn; } }
};
const charge = Module._load;
Module._load = function (req, ...r) { return req === 'electron' ? electron : charge.call(this, req, ...r); };
const SUP = path.join(__dirname, '..', 'agents', 'supervisor.js');
function nouveauSuperviseur() {
  handlers = {}; quitters = [];
  delete require.cache[require.resolve(SUP)];
  const s = require(SUP);
  s.init({ isDestroyed: () => false, webContents: { send: () => {} } });
  s.demarrer();
  return (nom, ...a) => handlers[nom](null, ...a);
}
const attendre = async (quoi, f, ms = 15000) => {
  const t0 = Date.now();
  while (!(await f())) { if (Date.now() - t0 > ms) { const s = await handlers['agents-etat'](); for (const k of s.ordre) console.log(k, s.agents[k].statut, JSON.stringify(s.agents[k].journal.slice(-6).map((l) => l.texte)), s.agents[k].erreur); throw new Error('délai dépassé : ' + quoi); } await new Promise((r) => setTimeout(r, 50)); }
};

(async () => {
  let ipc = nouveauSuperviseur();
  let e = await ipc('agents-verifier');
  assert.ok(e.pret.connecte && e.pret.studioOk, 'Claude (faux) prêt');
  assert.strictEqual(e.production, 'arret', 'à l’arrêt au lancement');

  // Les chaînes du studio, sans le modèle ; une idée ne part que vers une chaîne connue.
  assert.deepStrictEqual(e.chaines, ['crash-test']);
  assert.ok(!(await ipc('agents-idee', 'Idée', 'Testeur', 'inconnue')).ok, 'chaîne inconnue refusée');

  // Deux idées pendant l'arrêt : personne ne bouge.
  assert.ok((await ipc('agents-idee', 'Première idée', 'Testeur', 'crash-test')).ok);
  assert.ok((await ipc('agents-idee', 'Deuxième idée')).ok);
  e = await ipc('agents-etat');
  assert.strictEqual(e.idees.length, 2); assert.strictEqual(e.agents.plume.statut, 'libre');

  // Démarrer : Plume prend la première idée et demande la validation 1.
  assert.ok((await ipc('agents-production', true)).ok);
  e = await ipc('agents-etat');
  assert.strictEqual(e.agents.plume.tache.sujet, 'Première idée'); assert.strictEqual(e.idees.length, 1);
  assert.ok(/Note « Chaîne : crash-test »[^]*Chaîne de cette vidéo : crash-test\. Lis CHARTE\.md/.test(e.agents.plume.brief), 'Plume sait quelle charte lire');
  await attendre('validation 1', async () => (await ipc('agents-etat')).agents.plume.statut === 'attente');

  // Arrêter, puis valider : la réponse est gardée pour le démarrage.
  await ipc('agents-production', false);
  const v = await ipc('agents-valider', 'plume', 'ok', '');
  assert.ok(v.ok && v.differe, 'validation différée');
  e = await ipc('agents-etat');
  assert.strictEqual(e.agents.plume.statut, 'pause');

  // Redémarrer : Plume livre, Écho et Bobine prennent le dossier en même temps, Plume enchaîne sur la deuxième idée.
  await ipc('agents-production', true);
  await attendre('Écho au travail', async () => (await ipc('agents-etat')).agents.echo.statut === 'travail');
  e = await ipc('agents-etat');
  assert.strictEqual(e.agents.bobine.statut, 'travail', 'Bobine part avec Écho');
  assert.deepStrictEqual([...veille.actifs.values()], ['prevent-app-suspension'], 'pas de veille pendant le travail');
  veille.batterie = true; veille.ecoutes['on-battery']();
  assert.deepStrictEqual([...veille.actifs.values()], ['prevent-display-sleep'], 'sur batterie, l’écran reste allumé');
  veille.batterie = false; veille.ecoutes['on-ac']();
  assert.deepStrictEqual([...veille.actifs.values()], ['prevent-app-suspension'], 'de nouveau sur secteur');
  assert.strictEqual(e.agents.bobine.tache.id, e.agents.echo.tache.id);
  await attendre('Plume sur l’idée 2', async () => { const a = (await ipc('agents-etat')).agents.plume; return a.tache && a.tache.sujet === 'Deuxième idée'; });

  // Arrêt en plein travail d'Écho : pause, puis reprise de la même session.
  await attendre('session d’Écho ouverte', async () => !!(await ipc('agents-etat')).agents.echo.sessionId);
  await ipc('agents-production', false);
  e = await ipc('agents-etat');
  assert.strictEqual(e.agents.echo.statut, 'pause', 'Écho en pause');
  assert.strictEqual(veille.actifs.size, 0, 'à l’arrêt, le PC peut se mettre en veille');
  const session = e.agents.echo.sessionId;
  assert.ok(session, 'session gardée');

  // Fermeture de l'appli puis réouverture : production à l'arrêt, Écho toujours en pause.
  quitters.forEach((f) => f());
  ipc = nouveauSuperviseur();
  await ipc('agents-verifier');
  e = await ipc('agents-etat');
  assert.strictEqual(e.production, 'arret');
  assert.strictEqual(e.agents.echo.statut, 'pause');
  assert.strictEqual(e.agents.echo.sessionId, session);

  await ipc('agents-production', true);
  await attendre('Raccord reçoit les médias', async () => /Note de Bobine \(donnée\) : 70 %/.test((await ipc('agents-etat')).agents.raccord.brief || ''), 20000);
  e = await ipc('agents-etat');
  assert.strictEqual(Object.keys(e.jonctions).length, 0, 'jonction finie');
  // Le faux studio n'a aucun média : Bobine est renvoyée chercher une fois, sa deuxième livraison passe.
  assert.strictEqual(e.agents.bobine.journal.filter((l) => /^Retourne chercher : 0 médias visuels/.test(l.texte)).length, 1, 'Bobine relancée une seule fois');
  assert.strictEqual(e.agents.raccord.tache.cumul.neufs, e.agents.plume.tache.sujet === 'Deuxième idée' ? e.agents.echo.tache.cumul.neufs + e.agents.echo.tache.mesure.neufs + e.agents.bobine.tache.mesure.neufs : -1, 'cumul : Plume comptée une seule fois');
  await attendre('session de montage', async () => !!(await ipc('agents-etat')).agents.raccord.sessionId);
  const montage = (await ipc('agents-etat')).agents.raccord.sessionId;
  await attendre('Loupe relit', async () => { const l = (await ipc('agents-etat')).agents.loupe; return l.tache && l.tache.phase === 'relecture'; }, 20000);
  const avantRelecture = (await ipc('agents-etat')).agents.raccord.tache.mesure;
  await attendre('Raccord corrige', async () => { const r = (await ipc('agents-etat')).agents.raccord; return r.tache && r.tache.phase === 'corrections' && r.tache.relu; }, 20000);
  assert.ok(!existe('Test.en.apercu.mp4'), 'aucun aperçu avant la relecture');
  const raccord = async () => (await ipc('agents-etat')).agents.raccord;
  await attendre('Raccord demande la validation 2', async () => (await raccord()).statut === 'attente', 20000);
  let r = await raccord();
  assert.strictEqual(r.sessionId, montage, 'corrections dans la session du montage');
  // Le compte de Raccord continue après la relecture, et chaque agent n'est compté qu'une fois dans le total du dossier.
  assert.ok(avantRelecture.neufs > 0 && r.tache.mesure.neufs > avantRelecture.neufs && r.tache.mesure.actions > avantRelecture.actions, 'mesures du montage gardées');
  e = await ipc('agents-etat');
  assert.strictEqual(r.tache.cumul.neufs, e.agents.echo.tache.cumul.neufs + e.agents.echo.tache.mesure.neufs + e.agents.bobine.tache.mesure.neufs + e.agents.loupe.tache.mesure.neufs, 'cumul : les autres agents seulement');
  assert.deepStrictEqual(r.validation.fichiers.filter((f) => /provisoire/.test(f)), [], 'le rendu provisoire n’est pas proposé à la validation');

  // Le rendu final tourne pendant la validation. Refusée : il s'arrête, ses fichiers partent, et tout recommence.
  await attendre('rendu final prêt', async () => (await raccord()).rendu.etat === 'pret');
  assert.ok(existe('Test.en.provisoire.mp4') && existe('Test.fr.provisoire.mp4') && !existe('Test.en.mp4'));
  assert.strictEqual((await raccord()).statut, 'attente', 'jamais livré sans validation');
  assert.strictEqual((await ipc('agents-etat')).agents.buzz.tache, null);
  process.env.FAUX_RENDU_PAS = '300';
  assert.ok((await ipc('agents-valider', 'raccord', 'corriger', 'Plus vif')).ok);
  assert.ok(!existe('Test.en.provisoire.mp4') && !existe('Test.fr.provisoire.mp4'), 'fichiers refusés supprimés');
  await attendre('nouvel aperçu', async () => (await raccord()).statut === 'attente', 20000);
  await attendre('nouveau rendu en cours', async () => { const x = (await raccord()).rendu; return x.etat === 'cours' && x.pct >= 20; });
  assert.ok((await ipc('agents-valider', 'raccord', 'corriger', 'Encore')).ok); // refusé en plein rendu
  await attendre('troisième aperçu', async () => (await raccord()).statut === 'attente' && (await raccord()).rendu, 20000);

  // Arrêt pendant le rendu : il est coupé. Validé pendant l'arrêt, il repart au démarrage sans rouvrir la session de Raccord.
  await attendre('langue finie', async () => !!(await raccord()).rendu.faits.en);
  assert.ok(existe('Test.en.provisoire.mp4'));
  assert.strictEqual(veille.actifs.size, 1, 'pas de veille pendant le rendu final');
  await ipc('agents-production', false);
  assert.strictEqual(veille.actifs.size, 0, 'rendu coupé : veille permise');
  assert.strictEqual((await raccord()).rendu.etat, 'arrete');
  assert.ok((await ipc('agents-valider', 'raccord', 'ok', 'Parfait')).differe);
  assert.strictEqual((await raccord()).statut, 'pause');
  const avant = (await raccord()).tache.mesure;
  await new Promise((ok) => setTimeout(ok, 1500)); // le rendu coupé a le temps de sortir
  fs.writeFileSync(path.join(RENDUS, 'lancements.txt'), '');
  await ipc('agents-production', true);
  r = await raccord();
  assert.strictEqual(r.statut, 'travail'); assert.strictEqual(r.tache.phase, 'rendu-final');
  assert.ok(!(await ipc('agents-recadrer', 'raccord', 'x')).ok, 'rien à corriger pendant le rendu final');
  await attendre('vidéo finale livrée', async () => existe('Test.fr.mp4') && (await raccord()).statut === 'libre');
  assert.ok(existe('Test.en.mp4') && !existe('Test.en.provisoire.mp4'));
  assert.strictEqual(fs.readFileSync(path.join(RENDUS, 'lancements.txt'), 'utf8'), 'fr\n', 'la langue déjà finie n’est pas recalculée');
  r = await raccord();
  assert.strictEqual(r.tache.mesure.neufs, avant.neufs, 'rendu final sans un token');
  assert.ok(r.tache.mesure.ms - avant.ms < 500, 'attente et rendu comptés comme du travail de Claude');
  await attendre('Buzz a le dossier', async () => /Remarque de Testeur[^]*Parfait/.test((await ipc('agents-etat')).agents.buzz.brief || ''));
  process.env.FAUX_RENDU_PAS = '20';
  await attendre('Buzz livre', async () => { const a = (await ipc('agents-etat')).agents.buzz; return a.statut === 'libre' && a.tache && a.tache.etat === 'valide'; }, 20000);

  // Coût de la vidéo dans son dossier : un compte par agent, Raccord compté une fois malgré ses deux passages.
  const cout = JSON.parse(fs.readFileSync(path.join(studio, 'productions', '2026-12-13_test', 'cout.json'), 'utf8'));
  e = await ipc('agents-etat');
  assert.deepStrictEqual(Object.keys(cout.agents).sort(), ['bobine', 'buzz', 'echo', 'loupe', 'plume', 'raccord']);
  assert.strictEqual(cout.agents.raccord.neufs, e.agents.raccord.tache.mesure.neufs, 'Raccord : ses deux passages');
  assert.strictEqual(cout.total.neufs, Object.values(cout.agents).reduce((s, x) => s + x.neufs, 0));
  assert.strictEqual(cout.agents.raccord.modele, 'claude-opus-faux', 'sans choix, Raccord a le modèle du compte');
  assert.strictEqual(cout.agents.echo.modele, 'claude-sonnet-faux');
  assert.strictEqual(cout.chaine, 'crash-test', 'la chaîne suit la vidéo jusqu’à Buzz');
  assert.ok(/Chaîne de cette vidéo : crash-test/.test(e.agents.buzz.brief));

  // Vidéo terminée : marquer comme publiée, avec ce que le bilan comparera.
  const DOS = 'productions/2026-12-13_test';
  fs.writeFileSync(path.join(studio, DOS, 'publication.md'), '# kit');
  let tv = await ipc('agents-terminees');
  assert.deepStrictEqual(tv.videos.map((x) => [x.dossier, x.chaine, x.publiee.length]), [[DOS, 'crash-test', 0]]);
  const pub = { chaine: 'crash-test', plateforme: 'TikTok', langue: 'FR', lien: 'https://www.tiktok.com/@x/video/1', date: '2026-12-20' };
  assert.ok(!(await ipc('agents-publiee', DOS, Object.assign({}, pub, { lien: 'javascript:alert(1)' }))).ok, 'lien https seulement');
  assert.ok(!(await ipc('agents-publiee', 'productions/../AGENTS.md', pub)).ok, 'hors des productions');
  tv = await ipc('agents-publiee', DOS, pub);
  assert.strictEqual(tv.videos[0].publiee[0].lien, pub.lien);
  assert.strictEqual(JSON.parse(fs.readFileSync(path.join(studio, DOS, 'publiee.json'), 'utf8'))[0].plateforme, 'TikTok');
  tv = await ipc('agents-retirer-publiee', DOS, 0);
  assert.strictEqual(tv.videos[0].publiee.length, 0);

  // Les .md dans l'appli : productions et ma chaîne modifiables ; CHARTE.md et les autres chaînes en lecture seule.
  let md = await ipc('agents-lire-md', DOS + '/publication.md');
  assert.ok(md.ok && md.modifiable && md.texte === '# kit');
  assert.ok((await ipc('agents-ecrire-md', DOS + '/publication.md', '# kit v2', md.mtime)).ok);
  assert.ok(!(await ipc('agents-ecrire-md', DOS + '/publication.md', '# écrase', md.mtime)).ok, 'fichier changé depuis son ouverture');
  md = await ipc('agents-lire-md', 'CHARTE.md');
  assert.ok(md.ok && !md.modifiable);
  assert.ok(!(await ipc('agents-ecrire-md', 'CHARTE.md', 'x', md.mtime)).ok, 'charte commune en lecture seule');
  assert.ok(!(await ipc('agents-lire-md', 'AGENTS.md')).ok && !(await ipc('agents-lire-md', 'productions/../AGENTS.md')).ok, 'rien hors des productions et des chartes');
  assert.ok(!(await ipc('agents-lire-md', 'chaines/crash-test/charte.md')).modifiable, 'pas ma chaîne');
  assert.ok(!(await ipc('agents-creer-chaine', 'Pas Bon')).ok && !(await ipc('agents-creer-chaine', 'crash-test')).ok);
  assert.ok((await ipc('agents-creer-chaine', 'carnet')).ok);
  e = await ipc('agents-etat');
  assert.deepStrictEqual([e.chaines, e.reglages.chaine], [['carnet', 'crash-test'], 'carnet'], 'ma nouvelle chaîne');
  md = await ipc('agents-lire-md', 'chaines/carnet/charte.md');
  assert.ok(md.ok && md.modifiable && md.texte === '# _modele', 'copiée du modèle, et modifiable');
  assert.ok(e.agents.buzz.journal.some((l) => /^Coût de la vidéo : \d+ k tokens, \d+ actions \(détail par agent dans Vidéos terminées\)$/.test(l.texte)), 'bilan de Buzz');
  // Poids : 2 + 1,25 × 898 + 0,1 × 5000 + 5 × 100 = 2124,5 par réponse de Sonnet, 5/3 de plus pour Opus.
  const rac = e.agents.raccord.tache.mesure;
  assert.ok(Math.abs(rac.poids - rac.neufs / 1000 * 2124.5 * 5 / 3) < 1e-6, 'poids d’Opus : ' + rac.poids);

  // Journal en clair, sans commande npm.
  e = await ipc('agents-etat');
  const lignes = Object.values(e.agents).flatMap((a) => a.journal.map((l) => l.texte));
  assert.ok(lignes.includes('Génère la voix (EN)'), 'voix en clair : ' + JSON.stringify(lignes));
  assert.ok(!lignes.some((l) => l.startsWith('Rend la vidéo finale')), 'Raccord ne rend plus la vidéo finale');
  assert.ok(lignes.some((l) => /^Vidéo finale prête/.test(l)) && lignes.includes('Livré : Test.en.mp4, Test.fr.mp4'), JSON.stringify(lignes));
  assert.ok(lignes.includes('Écrit le script'), 'fichier en clair');
  assert.ok(lignes.includes('Assemble des planches d’images pour relire la vidéo'), 'planche en clair');
  assert.ok(lignes.includes('Cherche des vidéos : « ghast official trailer »'), 'recherche en clair');
  assert.ok(lignes.includes('Regarde une vidéo source en planche d’images'), 'planche source en clair');
  assert.ok(lignes.includes('Écrit la liste des médias'), 'medias.md en clair');
  assert.ok(!lignes.some((l) => /npm/.test(l)), 'aucune commande npm');

  // Mesures : 1 000 tokens neufs par réponse dans le faux flux (2 + 898 + 100), jamais comptés deux fois.
  const echo = e.agents.echo, lus = echo.journal.filter((l) => l.genre === 'auto');
  assert.ok(lus.length >= 3 && lus.every((l) => Math.round(l.tk) === 1000 && l.ms > 0 && !l.enCours), 'tokens et durée par action : ' + JSON.stringify(lus));
  assert.strictEqual(echo.tache.mesure.neufs % 1000, 0); assert.strictEqual(echo.tache.mesure.cache, echo.tache.mesure.neufs * 5);
  assert.strictEqual(echo.tache.mesure.poids, echo.tache.mesure.neufs / 1000 * 2124.5, 'poids de Sonnet');
  assert.strictEqual(e.taux, null, 'pas de part de la limite sans relevés d’une même fenêtre');
  assert.ok(echo.tache.mesure.actions >= 3 && echo.tache.mesure.ms > 0, 'actions et temps de travail');
  assert.ok(e.agents.buzz.tache.cumul.neufs > echo.tache.mesure.neufs, 'le dossier porte les tokens des agents précédents');
  assert.ok(e.jour.neufs >= e.agents.buzz.tache.cumul.neufs, 'total du jour');
  assert.strictEqual(e.agents.buzz.tache.cumul.neufs, e.agents.raccord.tache.cumul.neufs + e.agents.raccord.tache.mesure.neufs, 'Raccord compté une seule fois');
  assert.strictEqual(e.quota.fenetres.five_hour.utilization, 0.26);
  assert.ok(echo.vuA > 0, 'dernière nouvelle');
  // Action refusée : une seule ligne, avec la demande et la raison.
  const refusees = echo.journal.filter((l) => l.refus);
  assert.ok(refusees.length >= 1 && refusees.length === echo.journal.filter((l) => /refusée/.test(l.texte)).length, 'un refus, une ligne');
  assert.ok(/^curl /.test(refusees[0].refus.demande) && /Écho/.test(refusees[0].refus.pourquoi) && refusees[0].refus.detail === 'This command requires approval', JSON.stringify(refusees[0].refus));

  // Textes longs : rien n'est coupé, ni dans le fil, ni dans ce que reçoit l'agent.
  const long = 'Première ligne\n' + 'mot '.repeat(1500) + 'FIN';
  await attendre('Plume attend la validation de l’idée 2', async () => (await ipc('agents-etat')).agents.plume.statut === 'attente');
  assert.ok(!(await ipc('agents-etat')).agents.plume.validation.fichiers.includes('cout.json'), 'cout.json n’est pas à valider');
  await ipc('agents-production', false);
  assert.ok((await ipc('agents-valider', 'plume', 'corriger', long)).differe);
  e = await ipc('agents-etat');
  assert.ok(e.agents.plume.journal.some((l) => l.texte === 'Corrections demandées : ' + long), 'remarque entière dans le fil');
  assert.ok(e.agents.plume.aEnvoyer.includes(long), 'remarque entière pour l’agent');
  assert.ok((await ipc('agents-idee', long)).ok);
  e = await ipc('agents-etat');
  assert.strictEqual(e.idees[e.idees.length - 1].sujet, long, 'idée entière, lignes comprises');
  assert.ok((await ipc('agents-retirer-idee', e.idees[e.idees.length - 1].id)).ok);

  // Retirer une idée, abandonner une tâche.
  await ipc('agents-idee', 'Idée à retirer');
  e = await ipc('agents-etat');
  assert.ok((await ipc('agents-retirer-idee', e.idees[e.idees.length - 1].id)).ok);
  assert.ok((await ipc('agents-arreter', 'plume')).ok);
  e = await ipc('agents-etat');
  assert.strictEqual(e.agents.plume.statut, 'libre'); assert.strictEqual(e.agents.plume.tache, null);

  // ----- Parler à un agent -----
  const plume = async () => (await ipc('agents-etat')).agents.plume;
  for (const i of (await ipc('agents-etat')).idees) await ipc('agents-retirer-idee', i.id);
  await ipc('agents-production', true);
  // Question de l'agent : des choix, puis la réponse le fait repartir.
  await ipc('agents-idee', 'Idée avec DOUTE');
  await attendre('Plume pose ses questions', async () => (await plume()).statut === 'bloque');
  let pl = await plume();
  assert.strictEqual(pl.questions.length, 2); assert.deepStrictEqual(pl.questions[0].choix, ['30 à 45 s', '61 s et plus']);
  assert.ok(pl.journal.some((l) => l.genre === 'question' && /Quelle durée/.test(l.texte)));
  assert.ok((await ipc('agents-repondre', 'plume', '61 s et plus')).ok);
  await attendre('Plume écrit après la réponse', async () => (await plume()).statut === 'attente');
  assert.strictEqual((await plume()).questions.length, 0);
  // Question à l'agent pendant qu'il attend : la copie répond, sa session et son état ne changent pas.
  pl = await plume();
  const avantQ = pl.tache.mesure.neufs, sessionQ = pl.sessionId;
  assert.ok((await ipc('agents-questionner', 'plume', 'Pourquoi ce titre ?')).ok);
  assert.ok(!(await ipc('agents-questionner', 'plume', 'Encore ?')).ok, 'une question à la fois');
  assert.strictEqual((await plume()).question.texte, 'Pourquoi ce titre ?');
  await attendre('réponse de la copie', async () => !(await plume()).question);
  pl = await plume();
  const rep = pl.journal.filter((l) => l.genre === 'reponse');
  assert.strictEqual(rep.length, 1); assert.strictEqual(rep[0].texte, 'Réponse de la copie de ' + sessionQ); assert.strictEqual(rep[0].tk, 300);
  assert.strictEqual(pl.tache.mesure.neufs, avantQ + 300); assert.strictEqual(pl.statut, 'attente'); assert.strictEqual(pl.sessionId, sessionQ);
  await ipc('agents-questionner', 'plume', 'SANS REPONSE');
  await attendre('échec de la copie signalé', async () => (await plume()).journal.some((l) => /^Question restée sans réponse/.test(l.texte)));
  assert.strictEqual((await plume()).statut, 'attente', 'une question ratée ne met pas l’agent en erreur');
  assert.ok(!(await ipc('agents-recadrer', 'plume', 'x')).ok, 'rien à interrompre pendant une validation');
  await ipc('agents-arreter', 'plume');
  // Corriger en plein travail : la même session reprend avec le message, sans passer par une erreur.
  await ipc('agents-idee', 'Idée LENT');
  await attendre('Plume en recherche', async () => (await plume()).journal.slice(-1)[0].enCours && !!(await plume()).sessionId);
  const sessionL = (await plume()).sessionId;
  assert.ok((await ipc('agents-recadrer', 'plume', 'Plus court')).ok);
  assert.ok((await ipc('agents-recadrer', 'plume', 'Et plus drôle')).ok, 'deux corrections de suite');
  await attendre('Plume finit après la correction', async () => (await plume()).statut === 'attente');
  pl = await plume();
  assert.strictEqual(pl.sessionId, sessionL); assert.strictEqual(pl.aEnvoyer, '');
  assert.ok(!pl.journal.some((l) => l.genre === 'erreur'), 'aucune erreur pendant la correction');
  await ipc('agents-arreter', 'plume');
  // Relancer, et corriger pendant une pause : le message attend le démarrage.
  await ipc('agents-idee', 'Autre idée LENT');
  await attendre('Plume en recherche', async () => (await plume()).journal.slice(-1)[0].enCours && !!(await plume()).sessionId);
  assert.ok((await ipc('agents-recadrer', 'plume', '')).ok, 'relance');
  await ipc('agents-production', false); // arrêt pendant la relance : rien n'est perdu
  pl = await plume();
  assert.strictEqual(pl.statut, 'pause'); assert.ok(/relancé/.test(pl.aEnvoyer));
  assert.ok((await ipc('agents-recadrer', 'plume', 'Ajoute une blague')).differe);
  assert.ok(/relancé[^]*Ajoute une blague/.test((await plume()).aEnvoyer));
  await new Promise((r) => setTimeout(r, 1000));
  assert.strictEqual((await plume()).statut, 'pause', 'la relance ne repart pas pendant l’arrêt');
  await ipc('agents-production', true);
  await attendre('Plume reprend et finit', async () => (await plume()).statut === 'attente');

  await ipc('agents-arreter', 'plume');

  // ----- Limite bien entamée : le montage attend, sauf « Lancer maintenant » ; session perdue et rendu raté : repli -----
  fs.writeFileSync(path.join(studio, 'LIMITE'), '');
  fs.rmSync(RENDUS, { recursive: true, force: true });
  fs.mkdirSync(RENDUS);
  // Modèle de Raccord choisi pour les prochains montages.
  assert.ok(!(await ipc('agents-modele', 'gpt')).ok, 'modèle inconnu refusé');
  assert.ok((await ipc('agents-modele', 'sonnet')).ok);
  assert.strictEqual((await ipc('agents-etat')).reglages.modeleRaccord, 'sonnet');
  await ipc('agents-idee', 'Idée sous la limite');
  await attendre('script prêt', async () => (await plume()).statut === 'attente');
  await ipc('agents-valider', 'plume', 'ok', '');
  await attendre('montage retenu', async () => !!(await raccord()).limite, 20000);
  r = await raccord();
  assert.strictEqual(r.statut, 'libre'); assert.strictEqual(r.file.length, 1); assert.strictEqual(r.limite.part, 0.72); assert.ok(r.limite.repriseA > Date.now());
  fs.writeFileSync(path.join(RENDUS, 'ECHEC'), '');
  assert.ok((await ipc('agents-lancer')).ok);
  r = await raccord();
  assert.strictEqual(r.statut, 'travail'); assert.strictEqual(r.limite, null);
  await attendre('Loupe relit', async () => (await ipc('agents-etat')).agents.loupe.statut === 'travail', 20000);
  fs.writeFileSync(path.join(studio, 'SESSION_PERDUE'), '');
  const avantReprise = (await raccord()).sessionId;
  await attendre('aperçu malgré la session perdue', async () => (await raccord()).statut === 'attente', 20000);
  r = await raccord();
  assert.ok(r.journal.some((l) => /^Session précédente introuvable/.test(l.texte)) && !r.journal.some((l) => l.genre === 'erreur'));
  assert.notStrictEqual(r.sessionId, avantReprise);
  assert.ok(/ta note d’alors, donnée : Composition Test/.test(r.brief), 'la session neuve reçoit le message complet');
  assert.strictEqual(r.modele, 'claude-sonnet-faux', 'le montage et ses corrections sur le modèle choisi');
  assert.strictEqual(r.tache.modeleRaccord, 'sonnet');
  await attendre('échec du rendu signalé', async () => (await raccord()).rendu.etat === 'erreur');
  await ipc('agents-valider', 'raccord', 'ok', '');
  await attendre('Raccord rend lui-même', async () => (await raccord()).journal.some((l) => l.texte.startsWith('Rend la vidéo finale (FR)')));
  await attendre('Buzz reçoit', async () => { const b = (await ipc('agents-etat')).agents.buzz; return b.tache.sujet === 'Idée sous la limite' && b.tache.etat === 'valide'; }, 20000);

  // Abandonner Écho abandonne aussi la part de Bobine, qui travaille sur le même dossier.
  await ipc('agents-idee', 'Idée abandonnée');
  await attendre('script prêt', async () => (await plume()).statut === 'attente');
  await ipc('agents-valider', 'plume', 'ok', '');
  await attendre('Écho et Bobine', async () => { const g = (await ipc('agents-etat')).agents; return g.echo.statut === 'travail' && g.bobine.statut === 'travail'; });
  await ipc('agents-arreter', 'echo');
  const fin = await ipc('agents-etat');
  assert.strictEqual(fin.agents.bobine.tache, null); assert.strictEqual(fin.agents.bobine.statut, 'libre'); assert.deepStrictEqual(fin.jonctions, {});

  // Corrections retenues plus d'une heure : la session du montage est sortie du cache, elles partent dans une session neuve.
  quitters.forEach((f) => f());
  const fichier = path.join(tmp, 'agents.json'), etat = JSON.parse(fs.readFileSync(fichier, 'utf8'));
  Object.assign(etat.agents.raccord, { statut: 'pause', sessionId: 'vieille', reprise: 'Court.', aEnvoyer: 'Court.\n\nEt plus vif', brief: 'Loupe a relu : message complet', validation: null, rendu: null, file: [],
    tache: { id: 'x', sujet: 'Vieux montage', titre: '', dossier: 'productions/2026-12-13_test', phase: 'corrections', relu: true, sessionRaccord: { id: 'vieille', vuA: Date.now() - 2 * 3600 * 1000 } } });
  fs.writeFileSync(fichier, JSON.stringify(etat));
  ipc = nouveauSuperviseur();
  await ipc('agents-verifier');
  await ipc('agents-production', true);
  await attendre('corrections dans une session neuve', async () => (await raccord()).statut === 'attente', 20000);
  assert.ok(!/vieille/.test((await raccord()).sessionId) && !(await raccord()).reprise);
  assert.strictEqual((await raccord()).modele, 'claude-opus-faux', 'une vidéo commencée sans choix garde le modèle du compte');

  // ----- Part de la limite et budgets : la limite monte d'un point par session, budgets réduits à 4 % -----
  quitters.forEach((f) => f());
  fs.rmSync(path.join(studio, 'LIMITE'));
  fs.writeFileSync(path.join(studio, 'MONTE'), JSON.stringify({ n: 0, fin: Math.round(Date.now() / 1000) + 7200 }));
  process.env.PLANETES_BUDGET = '0.04'; // Plume : 1 action (40 × 0,04, arrondi en dessous) et 0,24 % de la limite par budget
  ipc = nouveauSuperviseur();
  await ipc('agents-verifier');
  await ipc('agents-production', true);
  await ipc('agents-idee', 'Idée trop chère');
  // Deuxième action : budget d'actions dépassé, Plume s'arrête et la question part, avec ses deux réponses.
  await attendre('budget d’actions dépassé', async () => (await plume()).budget);
  pl = await plume();
  assert.strictEqual(pl.statut, 'bloque'); assert.strictEqual(pl.tache.mesure.actions, 2);
  assert.ok(/^Plume a dépassé son budget pour cette vidéo : 2 actions, pour un budget de 1\./.test(pl.questions[0].question), pl.questions[0].question);
  assert.deepStrictEqual(pl.questions[0].choix, ['Continuer', 'Abandonner la tâche']);
  assert.ok(pl.journal.some((l) => l.genre === 'alerte' && /^Arrêté par Planètes : budget dépassé/.test(l.texte)));
  assert.strictEqual((await ipc('agents-etat')).taux, null, 'un seul relevé dans la fenêtre : part encore inconnue');
  // « Continuer » : un budget de plus, la même session reprend. Le relevé suivant donne la part de la limite,
  // et le budget de 0,48 % de la limite est dépassé à son tour.
  const sessionB = pl.sessionId;
  assert.ok((await ipc('agents-repondre', 'plume', 'Continuer (précision : Fais court)')).ok);
  await attendre('budget de la limite dépassé', async () => (await plume()).budget && /limite/.test((await plume()).blocage));
  pl = await plume(); e = await ipc('agents-etat');
  assert.strictEqual(pl.sessionId, sessionB, 'même session'); assert.deepStrictEqual(pl.tache.rallonges, { plume: 1 });
  assert.ok(e.taux > 0, 'part de la limite connue');
  assert.ok(pl.tache.mesure.poids * e.taux > 0.0048, 'au-delà de deux budgets');
  assert.ok(/de la limite de 5 heures, pour un budget de moins de 1 %/.test(pl.blocage), pl.blocage);
  // « Abandonner la tâche » : Plume lâche le dossier.
  assert.ok((await ipc('agents-repondre', 'plume', 'Abandonner la tâche')).ok);
  pl = await plume();
  assert.strictEqual(pl.statut, 'libre'); assert.strictEqual(pl.tache, null); assert.strictEqual(pl.budget, false);

  quitters.forEach((f) => f());
  console.log('Superviseur : tous les tests passent.');
  console.log('Journal de Raccord :\n  ' + fin.agents.raccord.journal.map((l) => l.texte).join('\n  '));
  // Windows garde parfois un fichier du dossier ouvert un instant : le dossier temporaire sera nettoyé plus tard.
  try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch (err) { console.log('Dossier temporaire laissé : ' + tmp); }
  process.exit(0);
})().catch((err) => { console.error('ÉCHEC : ' + err.message); process.exit(1); });
