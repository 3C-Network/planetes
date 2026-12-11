// Données de démonstration : rien ici ne vient encore de vraies sessions Claude Code.
var DATA = {
  steps: ['Script', 'Validation 1', 'Voix', 'Alignement', 'Aperçu', 'Validation 2', 'Kit de publication'],
  agents: [
    { id: 'a1', st: 'wait', step: 1, name: 'Script · FNAF : était-il seul dans le costume ?', station: 'Bureau d’écriture', since: 'depuis 12 min',
      log: [['14:02', 'Dossier de production créé'], ['14:03', 'Recherche web : 9 pages consultées'], ['14:09', 'sources.md : 11 faits, 2 à confirmer'], ['14:14', 'script.md EN et FR prêt pour la validation 1']],
      files: ['script.md', 'sources.md'] },
    { id: 'a2', st: 'work', step: 3, name: 'Production · FNAF 3, partie 1', station: 'Cabine son', since: 'depuis 3 min',
      log: [['14:10', 'narration.en.json et narration.fr.json générés'], ['14:11', 'Voix EN générée (Gemini, 1 requête)'], ['14:12', 'Alignement EN en cours (whisper.cpp)']],
      files: ['narration.en.json', 'audio/voix.en.wav'] },
    { id: 'a3', st: 'err', step: 4, name: 'Aperçu · FNAF 3, version courte', station: 'Salle de montage', since: 'il y a 34 min',
      log: [['13:40', 'Composition créée dans studio/src/compositions/'], ['13:41', 'Images de contrôle rendues'], ['13:42', 'Erreur : medias/teaser.mp4 introuvable']],
      files: ['FnafCourt.tsx'] },
    { id: 'a4', st: 'done', step: 7, name: 'Kit · Présentation d’ARCA', station: 'Publication', since: 'il y a 20 min',
      log: [['13:20', 'publication.md rédigé pour 3 plateformes et 2 langues'], ['13:21', 'Rappel : cocher « contenu généré par IA »']],
      files: ['publication.md'] }
  ],
  // Ce que la démo fait faire à l'agent a2, une étape toutes les quelques secondes.
  demo: [
    { step: 3, log: 'Alignement EN terminé, mots.en.json écrit', file: 'audio/mots.en.json' },
    { step: 3, log: 'Voix FR générée (Gemini, 1 requête)', file: 'audio/voix.fr.wav' },
    { step: 4, station: 'Salle de montage', log: 'Composition Remotion créée', file: 'Fnaf3Partie1.tsx' },
    { step: 4, log: 'Images de contrôle rendues (6 images)' },
    { step: 5, st: 'wait', log: 'Aperçu prêt, en attente de ta validation', file: 'rendus/apercu.mp4', notify: true }
  ],
  activity: [
    { c: '#ffc23d', t: 'Script « FNAF 3, partie 2 » prêt à valider', s: 'Shorts · il y a 4 min' },
    { c: '#5cc8ff', t: 'Voix anglaise générée, alignement en cours', s: 'Shorts · il y a 9 min' },
    { c: '#ff8fc4', t: 'Membre 3 a réservé un sujet anime', s: 'Shorts · récupéré de GitHub · 1 h' }
  ]
};
