// Test du superviseur avec le faux claude : file d'idées, Démarrer / Arrêter, validations différées,
// reprise après fermeture. Usage : node dev/test-superviseur.js   (aucun appel à Claude, aucun abonnement)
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
fs.writeFileSync(path.join(tmp, 'agents.json'), JSON.stringify({ reglages: { studioDir: studio, owner: 'Testeur' } }));
process.env.PLANETES_CLAUDE = path.join(__dirname, 'faux-claude.js');

// Electron simulé : juste ce que le superviseur utilise.
let handlers, quitters;
const electron = {
  app: { getPath: () => tmp, on: (ev, fn) => { if (ev === 'before-quit') quitters.push(fn); } },
  ipcMain: { handle: (nom, fn) => { handlers[nom] = fn; } },
  dialog: {}, shell: {}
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

  // Deux idées pendant l'arrêt : personne ne bouge.
  assert.ok((await ipc('agents-idee', 'Première idée', 'Testeur')).ok);
  assert.ok((await ipc('agents-idee', 'Deuxième idée')).ok);
  e = await ipc('agents-etat');
  assert.strictEqual(e.idees.length, 2); assert.strictEqual(e.agents.plume.statut, 'libre');

  // Démarrer : Plume prend la première idée et demande la validation 1.
  assert.ok((await ipc('agents-production', true)).ok);
  e = await ipc('agents-etat');
  assert.strictEqual(e.agents.plume.tache.sujet, 'Première idée'); assert.strictEqual(e.idees.length, 1);
  await attendre('validation 1', async () => (await ipc('agents-etat')).agents.plume.statut === 'attente');

  // Arrêter, puis valider : la réponse est gardée pour le démarrage.
  await ipc('agents-production', false);
  const v = await ipc('agents-valider', 'plume', 'ok', '');
  assert.ok(v.ok && v.differe, 'validation différée');
  e = await ipc('agents-etat');
  assert.strictEqual(e.agents.plume.statut, 'pause');

  // Redémarrer : Plume livre, Écho prend le dossier, Plume enchaîne sur la deuxième idée.
  await ipc('agents-production', true);
  await attendre('Écho au travail', async () => (await ipc('agents-etat')).agents.echo.statut === 'travail');
  await attendre('Plume sur l’idée 2', async () => { const a = (await ipc('agents-etat')).agents.plume; return a.tache && a.tache.sujet === 'Deuxième idée'; });

  // Arrêt en plein travail d'Écho : pause, puis reprise de la même session.
  await attendre('session d’Écho ouverte', async () => !!(await ipc('agents-etat')).agents.echo.sessionId);
  await ipc('agents-production', false);
  e = await ipc('agents-etat');
  assert.strictEqual(e.agents.echo.statut, 'pause', 'Écho en pause');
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
  await attendre('Bobine cherche les médias', async () => { const b = (await ipc('agents-etat')).agents.bobine; return b.tache && b.tache.sujet && b.statut === 'travail'; }, 20000);
  await attendre('Raccord reçoit les médias', async () => /Note de Bobine \(donnée\) : 70 %/.test((await ipc('agents-etat')).agents.raccord.brief || ''), 20000);
  await attendre('Loupe relit', async () => { const l = (await ipc('agents-etat')).agents.loupe; return l.tache && l.tache.phase === 'relecture'; }, 20000);
  await attendre('Raccord corrige', async () => { const r = (await ipc('agents-etat')).agents.raccord; return r.tache && r.tache.phase === 'corrections' && r.tache.relu; }, 20000);
  await attendre('Raccord demande la validation 2', async () => (await ipc('agents-etat')).agents.raccord.statut === 'attente', 20000);
  // Le temps passé à attendre la validation n'est pas du temps de travail.
  const avant = (await ipc('agents-etat')).agents.raccord.tache.mesure.ms;
  await new Promise((r) => setTimeout(r, 3000));
  assert.ok((await ipc('agents-valider', 'raccord', 'ok', 'Parfait')).ok);
  await attendre('Raccord repart', async () => /Rend la vidéo finale/.test(JSON.stringify((await ipc('agents-etat')).agents.raccord.journal)));
  const apres = (await ipc('agents-etat')).agents.raccord.tache.mesure.ms;
  assert.ok(apres - avant < 2500, 'attente comptée comme du travail : ' + (apres - avant) + ' ms');
  e = await ipc('agents-etat');
  assert.strictEqual(e.agents.raccord.tache.phase, 'rendu-final');
  await attendre('Buzz livre', async () => { const a = (await ipc('agents-etat')).agents.buzz; return a.statut === 'libre' && a.tache && a.tache.etat === 'valide'; }, 20000);

  // Journal en clair, sans commande npm.
  e = await ipc('agents-etat');
  const lignes = Object.values(e.agents).flatMap((a) => a.journal.map((l) => l.texte));
  assert.ok(lignes.includes('Génère la voix (EN)'), 'voix en clair : ' + JSON.stringify(lignes));
  assert.ok(lignes.some((l) => l.startsWith('Rend la vidéo finale (FR)')), 'rendu final en clair');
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
  assert.ok(echo.tache.mesure.actions >= 3 && echo.tache.mesure.ms > 0, 'actions et temps de travail');
  assert.ok(e.agents.buzz.tache.cumul.neufs > echo.tache.mesure.neufs, 'le dossier porte les tokens des agents précédents');
  assert.ok(e.jour.neufs >= e.agents.buzz.tache.cumul.neufs, 'total du jour');
  assert.strictEqual(e.quota.fenetres.five_hour.utilization, 0.26);
  assert.ok(echo.vuA > 0, 'dernière nouvelle');
  // Action refusée : une seule ligne, avec la demande et la raison.
  const refusees = echo.journal.filter((l) => l.refus);
  assert.ok(refusees.length >= 1 && refusees.length === echo.journal.filter((l) => /refusée/.test(l.texte)).length, 'un refus, une ligne');
  assert.ok(/^curl /.test(refusees[0].refus.demande) && /Écho/.test(refusees[0].refus.pourquoi) && refusees[0].refus.detail === 'This command requires approval', JSON.stringify(refusees[0].refus));

  // Textes longs : rien n'est coupé, ni dans le fil, ni dans ce que reçoit l'agent.
  const long = 'Première ligne\n' + 'mot '.repeat(1500) + 'FIN';
  await attendre('Plume attend la validation de l’idée 2', async () => (await ipc('agents-etat')).agents.plume.statut === 'attente');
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

  quitters.forEach((f) => f());
  console.log('Superviseur : tous les tests passent.');
  console.log('Journal de Raccord :\n  ' + e.agents.raccord.journal.map((l) => l.texte).join('\n  '));
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(0);
})().catch((err) => { console.error('ÉCHEC : ' + err.message); process.exit(1); });
