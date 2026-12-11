# Planètes — prototype visuel

Appli de bureau, uniquement l'interface, avec des équipes d'agents simulées.
Aucune session Claude Code n'est lancée ni lue pour l'instant.

## Lancer

```
npm install
npm start
```

## Le QG coop (planète Shorts)

Un grand plateau de coworking, plus grand que l'écran : on glisse pour se déplacer, on zoome à la molette,
« Vue d'ensemble » recadre tout, et un clic sur un nom (carte « L'équipe ») amène à son bureau.

- **Trois bureaux** identiques le long du mur du fond, séparés par des cloisons vitrées :
  le tien, puis ceux de Membre 2 et Membre 3. Chacun porte la couleur de son propriétaire.
- **Allumé / éteint** : un bureau est allumé quand son propriétaire est connecté.
  Éteint, il passe en couleurs de nuit, ses agents dorment et tout est figé ; à la connexion, tout reprend.
- **Hall commun** devant les bureaux : salon, bar, coffre vidéo et Drive de l'équipe.
  Chaque vidéo finie glisse dans le tube de son bureau, file dans un tuyau au sol jusqu'au coffre,
  puis monte dans le Drive.
- **Bureaux des collègues** : on peut y entrer pour regarder, en lecture seule ; la validation leur reste réservée.

Les boutons Connecter / Déconnecter simulent la présence des collègues.

## Connexion de l'équipe (étape 1)

Sans configuration, l'appli tourne en **mode démo** : la présence est simulée avec les boutons Connecter / Déconnecter.

Une fois `src/config.js` rempli (voir [SUPABASE.md](SUPABASE.md)), l'appli passe en **QG partagé** :

- chacun se connecte avec son e-mail et son mot de passe (compte créé une fois dans l'appli) ;
- la connexion est retenue d'une ouverture à l'autre ;
- seuls les e-mails de la table `members` entrent ; les autres voient « Accès refusé » ;
- un bureau s'allume quand son propriétaire a l'appli ouverte, et s'éteint quelques secondes après sa fermeture ;
- les noms des bureaux viennent de la table `members`.

Seule la présence est partagée. Les agents des collègues restent simulés jusqu'à l'étape 2.

Pour tester sans projet Supabase : ouvre `dev/qg-fake.html` dans deux onglets. Crée les comptes `pierre@demo.test`, `membre2@demo.test` ou `membre3@demo.test` avec « Première fois ? Créer mon compte ».

## Un bureau

5 agents à rôles font tourner la chaîne :

| Agent | Rôle | Sur lui | Son poste |
| --- | --- | --- | --- |
| Plume | Écrivain | Béret, écharpe, plume | Pupitre sous le tableau des sujets |
| Écho | Ingé son | Casque, enregistreur, perche | Console et enceintes |
| Raccord | Monteur | Casquette à l'envers, clap | PC à deux écrans (timeline, aperçu) |
| Buzz | Publieur | Casquette verte, cravate, téléphone | PC de publication |
| Navette | Bibliothécaire | Nœud papillon, lunettes, chariot | Étagère des reviews |

Trajet d'une production : idée → Plume écrit → Navette pose le script sur l'étagère → validation →
Écho → Raccord → l'aperçu revient sur l'étagère → validation → Buzz prépare le kit →
Navette glisse la vidéo dans le tube du coffre.

Dans ton bureau : clic sur l'étagère pour valider ou corriger, clic sur un agent pour son journal,
« + Nouveau sujet » pour une idée. Le premier montage tombe volontairement en erreur (bouton « Relancer »).
Échap revient au QG, puis à l'accueil.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `main.js` | Fenêtre Electron |
| `src/vox.js` | Moteur de cubes isométriques (CSS) |
| `src/team.js` | Les 5 personnages et la pièce, à n'importe quelle échelle |
| `src/office.js` | Simulation d'un bureau, son dessin, sa vue détaillée |
| `src/qg.js` | QG coop : plateau navigable, 3 bureaux, hall, coffre vidéo, Drive |
| `src/config.js` | Adresse du projet Supabase et clé publique (vides = mode démo) |
| `src/net.js` | Connexion par e-mail + mot de passe et présence en direct |
| `supabase/setup.sql` | Table de l'équipe et règles d'accès, à lancer dans Supabase |
| `dev/qg-fake.html` | Test de la présence à plusieurs onglets avec un faux Supabase |
| `src/scenes.js` | Accueil (planètes) |
| `src/app.js` | Accueil et navigation |
| `dev/equipe.html` | Planche de test des personnages sous 4 angles |
