# Planètes

Appli de bureau de l'équipe pour piloter les agents Claude Code du studio de shorts.
Chaque membre a son usine sur la planète Shorts ; dedans, six agents (Plume, Écho, Bobine, Raccord, Loupe, Buzz)
écrivent, enregistrent, trouvent les médias, montent, relisent et préparent la publication des vidéos, et deux bibliothécaires
transportent les dossiers entre eux.

## Lancer

```
npm install
npm start
```

## Installer et mettre à jour

**Installer (une seule fois par PC)** : télécharger `Planetes-Setup-x.y.z.exe` dans la dernière version publiée sur
https://github.com/3C-Network/planetes/releases, puis le lancer. Windows affiche « Windows a protégé votre ordinateur »
car l'appli n'est pas signée : **Informations complémentaires → Exécuter quand même**.

**Mises à jour** : l'appli installée vérifie au lancement puis toutes les heures s'il existe une nouvelle version,
la télécharge en arrière-plan et affiche « Nouvelle version prête · Redémarrer ». Sans clic, elle s'installe à la prochaine fermeture.

**Publier une nouvelle version** (depuis ce dossier, une fois les changements commités) :

```
npm run release          # petite mise à jour : 1.0.0 → 1.0.1
npm run release:minor    # nouveauté plus importante : 1.0.1 → 1.1.0
```

La commande crée le numéro de version et l'envoie sur GitHub ; la tâche « Publier une version »
(`.github/workflows/release.yml`) fabrique alors l'installateur et le publie (compter 5 à 10 minutes).
Suivi : onglet **Actions** du dépôt.

Fabriquer l'installateur en local (test) : `npm run dist` → dossier `dist/`. Le chemin du dossier doit faire moins
de 200 caractères environ, sinon l'outil d'installation échoue.

## L'accueil

Les planètes flottent autour du soleil. Shorts est ouverte, les autres arrivent plus tard.
Le numéro de version est en bas à gauche.

## Mon profil

Sur la planète Shorts, en haut à droite : la couleur de son usine (les couleurs déjà prises par un collègue sont grisées)
et l'interrupteur **Absent**. Absent, l'usine reste allumée mais ses fenêtres passent à l'orange, et l'équipe le voit.

## La planète Shorts

Un campus plus grand que l'écran : on glisse pour se déplacer, on zoome à la molette,
« Vue d'ensemble » recadre tout. L'appli occupe toute la fenêtre, plein écran compris.

- **Trois petites usines fermées**, une par membre, à sa couleur. On ne voit rien de l'intérieur :
  fenêtres allumées quand le propriétaire est connecté, orange s'il est absent, éteintes hors ligne.
  La cheminée fume quand des agents travaillent.
- **Espaces communs** : terrasse-salon, jardin et bassin, kiosque café, coffre vidéo et Drive de l'équipe.
  Chaque vidéo finie file dans le tuyau enterré de son usine (un filet lumineux à sa couleur) jusqu'au coffre,
  puis monte dans le Drive. L'envoi vers le vrai Drive n'existe pas encore : c'est une animation.
- **Le parc**, à droite : kiosque à musique, fontaine, bancs, pigeons, pique-nique ; des canards sur le bassin du jardin.
- **Usines des collègues** : on peut y entrer pour regarder, en lecture seule.

## Une usine

Deux étages, reliés par un ascenseur vitré (boutons Étage / Rez-de-chaussée / Tout) :

- **Étage, la production** : studios Écriture (Plume), Son (Écho), Relecture (Loupe),
  Montage (Raccord, avec Bobine à son bureau de recherche) et Publication (Buzz).
- **Rez-de-chaussée, l'accueil et la logistique** : bibliothèque et étagère des validations, cafétéria,
  salle de réunion (tableau des idées), expédition vers le coffre.

| Qui | Rôle |
| --- | --- |
| Plume | Écrit le script et les sources, puis demande la validation 1 |
| Écho | Narration, voix EN et FR, sous-titres calés sur la voix |
| Bobine | Documentaliste, en même temps qu'Écho : trouve sur internet les extraits vidéo et les images de chaque scène (skill medias), les découpe et note les crédits dans `medias.md` |
| Raccord | Montage ; après la relecture, dans la même session : corrections, aperçus, validation 2 |
| Loupe | Relecteur : regarde des images du montage avant vous et avant les aperçus, d'après la charte du studio, et écrit un rapport pour Raccord |
| Buzz | Kit de publication |
| Navette, Relais | Bibliothécaires : transportent les dossiers avec leur chariot |

**Démarrer / Arrêter** (en bas, au centre) : on note plusieurs idées de vidéos (bouton **Idées**), puis on démarre.
Plume prend les idées une à une ; chaque dossier passe ensuite d'agent en agent.
**Arrêter** met chacun en pause là où il en est ; **Démarrer** les fait reprendre. Fermer l'appli revient à arrêter :
à la réouverture, la production attend le signal. Une validation ou une réponse donnée pendant l'arrêt part au démarrage.

**Chaînes** : chaque idée part vers une chaîne (liste **Chaîne**, au-dessus de l'idée). Les chaînes sont les dossiers
`chaines/<chaîne>/charte.md` du studio : thème, ton et style de la chaîne, qui s'ajoutent aux règles communes de `CHARTE.md`.
Chaque agent reçoit la chaîne de la vidéo et lit les deux chartes ; elle est notée dans l'en-tête de `script.md` et dans `cout.json`.
**Ma chaîne** (tableau de bord) : celle proposée sur chaque idée, et la seule charte modifiable dans l'appli. « Créer depuis
le modèle » ouvre une chaîne à partir de `chaines/_modele/charte.md`. Les règles communes, les skills et les chartes des autres
sont en lecture seule : ils se modifient par une demande de fusion sur GitHub (studio), relue par un autre membre. Une nouvelle
chaîne reste sur votre PC tant que son dossier n'est pas envoyé sur GitHub.

**Chaîne sans voix** : sa charte porte, sous le titre, la ligne `> Production : **sans voix**.` Le script validé va alors directement
au montage, sans Écho ni Bobine ; la composition calcule elle-même ses scènes et sa durée. Demande le studio du 20 décembre 2026 ou après.

**Fichiers `.md`** : un clic sur un `.md` (étagère des validations, vidéos terminées, chartes) l'ouvre dans l'appli. On modifie
ceux des productions et la charte de sa chaîne. Si un agent a modifié le fichier entre-temps, l'enregistrement est refusé :
rouvrez-le, puis refaites vos changements. Les autres fichiers (vidéos, JSON) s'ouvrent toujours avec Windows.

**Vidéos terminées** (tableau de bord) : les vidéos dont Buzz a écrit le kit de publication, les plus récentes d'abord.
**Vidéo EN**, **Vidéo FR** et **Ouvrir le dossier** ouvrent les rendus finaux avec Windows.
**Marquer comme publiée** note la plateforme, la langue, le lien et la date de chaque mise en ligne, avec la chaîne, dans
`publiee.json` du dossier de la production : c'est ce que le bilan comparera.

**Coût** (dans Vidéos terminées) : la part estimée de la limite de 5 heures et les tokens de chaque vidéo, avec le détail par agent
(modèle, actions, durée) en un clic, version par version. Il vient de `cout.json` ; les vidéos d'avant la 1.2.3 n'en ont pas.

**Retravailler une vidéo finie** (dans Vidéos terminées) : écrivez ce qu'il faut changer, puis choisissez.
**Retoucher le montage** : Raccord corrige sans toucher au script ni à la voix, puis aperçu à valider, rendu final et nouveau kit.
**Repartir du script** : Plume le réécrit et toute la chaîne suit, avec les médias déjà trouvés. L'ancienne version (script, kit,
coût, voix, rendus, code du montage) est rangée dans `versions/v1/` du dossier ; les médias restent communs. Si vous abandonnez la
nouvelle en route, **Revenir à la version 1** remet tout en place et met l'essai de côté dans `versions/brouillon-v2/`.

**Code des montages** : à la livraison de la vidéo finale, l'appli le copie dans `montage/` du dossier de la production (et, au
lancement, pour les vidéos déjà finies). Ce dossier n'est pas sur GitHub : il reste à sauvegarder avec les productions.
L'appli trouve ce code où qu'il soit : vidéo inscrite dans `Root.tsx`, ou rangée dans `studio/src/compositions/<vidéo>/` (studio
depuis le 20 décembre 2026). Raccord suit le rangement du studio installé.

**Mise en veille** : le PC ne s'endort pas tout seul tant qu'un agent travaille ou qu'une vidéo se calcule (sur batterie,
l'écran reste aussi allumé). Quand plus rien ne tourne, il retrouve ses réglages. Fermer le capot l'endort toujours.

**Vidéo finale** : l'appli la calcule elle-même, sans IA, dès que l'aperçu attend votre validation. Validé, le dossier part chez
Buzz dès qu'elle est prête ; refusé, le calcul s'arrête et ses fichiers sont supprimés. Elle n'est jamais livrée sans votre accord.

**Seuil des agents** : dans la pastille des métriques, un curseur sur la barre des 5 heures fixe la part de la limite que les
agents peuvent utiliser. Au seuil, ils dorment jusqu'à la remise à zéro, comme à 100 %, et leur session reprend où elle en était.
**Continuer quand même** ignore le seuil jusqu'à la remise à zéro. Il porte sur tout votre compte Claude, votre propre usage compris,
et suit les relevés de Claude : il peut être dépassé de quelques points. Plus il est bas, plus tôt un montage est retenu (ci-dessous).

**Limite bien entamée** : un nouveau montage ne commence que s'il reste assez de la limite de 5 heures pour couvrir le budget
de Raccord (45 % aujourd'hui) ; sinon, il attend sa remise à zéro. Une fenêtre propose de le lancer quand même (aussi dans le panneau de Raccord).

**Budget de chaque agent** : sur une vidéo, chaque agent a un plafond d'actions et de part de la limite de 5 heures
(`BUDGETS` dans `agents/supervisor.js`). Au-delà, Planètes l'arrête avant sa prochaine action et demande : **Continuer**
(un budget de plus, la session reprend où elle en était) ou **Abandonner la tâche**. Les budgets sont réglés au-dessus de ce
que coûte une vidéo aujourd'hui : ils arrêtent un agent qui s'emballe, et baisseront à chaque version (voir FEUILLE_DE_ROUTE.md).

**Coût de chaque vidéo** : le fichier `cout.json` du dossier de la production garde, agent par agent, les tokens, le contexte
relu, les actions, le temps de travail, le modèle et la part estimée de la limite. Buzz en écrit le total dans son fil à la fin.

**Modèle de Raccord** : dans son panneau, quand il est disponible : celui du compte, Opus ou Sonnet. Le choix vaut à partir du
prochain montage et reste le même jusqu'à la fin de la vidéo (en changer en route ferait tout relire). Les autres agents sont sur Sonnet.

**Panneau de droite** : le tableau de bord (ce qui vous attend, les productions et leur étape sur 10,
ce que fait chaque agent en une phrase), puis, en cliquant sur un agent, son fil de discussion.
Le fil défile à l'intérieur du panneau ; les actions techniques sont regroupées et repliées.

**Métriques** (pastille en haut, sur tous les écrans) : agents au travail, tokens du jour et limite de l'abonnement ;
un clic la déroule (remise à zéro, actions, temps de travail, détail par agent). Chaque agent au travail porte ses mesures
au-dessus de lui, et chaque action du fil affiche ses tokens et sa durée. « ≈ » : la réponse de Claude a lancé plusieurs
actions, ses tokens sont partagés entre elles. Les tokens affichés ne comptent pas le contexte déjà connu, relu depuis le
cache à chaque réponse ; il est indiqué à part. Après 1 min 30 sans nouvelle d'un agent, l'appli dit ce qui est en cours.
La **part de la limite** (« ≈ 9 % de la limite ») est estimée : Claude envoie de temps en temps la part utilisée de la fenêtre
de 5 heures, et Planètes rapporte sa hausse aux tokens dépensés entre-temps, pondérés comme les tarifs de l'API. L'estimation
apparaît après quelques relevés et s'affine ensuite. Votre usage de Claude ailleurs, pendant que les agents travaillent, leur est compté.

**Alertes** : une fenêtre s'ouvre, sur n'importe quel écran, quand un agent rencontre une erreur, attend une réponse ou que la
limite est atteinte ; son bouton mène à l'agent. Sur « Action refusée par les garde-fous », le « i » montre l'action
demandée et la raison du refus.

**Parler à un agent** (en bas de son fil) :

- **Poser la question** : il répond sans s'arrêter. C'est une copie de sa session qui répond : elle peut lire, jamais modifier.
  Chaque question consomme quelques tokens ; l'agent lui-même n'en garde pas la trace.
- **Corriger** : coupe l'action en cours, puis l'agent reprend la même session avec votre message. En pause ou à la limite,
  le message l'attend et part à la reprise.
- **Relancer** : même chose sans message, pour un agent qui semble planté (à confirmer d'un second clic).

Quand un agent hésite sur un choix important (durée, série, angle…), il pose une à trois questions : la fenêtre d'alerte
propose des réponses à cliquer et un champ libre, et l'agent reprend dès la réponse envoyée.

Les agents sont de vraies sessions Claude Code, sur l'abonnement de la personne devant le PC (`claude` doit être
installé et connecté). Aucune notification Windows : tout se suit dans l'appli.

## Connexion de l'équipe

Sans configuration, l'appli tourne en **mode démo**. Une fois `src/config.js` rempli (voir [SUPABASE.md](SUPABASE.md)) :

- chacun se connecte avec son e-mail et son mot de passe (compte créé une fois dans l'appli) ;
- seuls les e-mails de la table `members` entrent ;
- la présence partage le nom, la couleur et l'état absent ; rien d'autre ne circule (ni compte Claude, ni vidéo).

## Développement

| Commande | Rôle |
| --- | --- |
| `npm test` | Teste le superviseur (file d'idées, Démarrer / Arrêter, reprise, questions, corrections, rendu final, limite, seuil, budgets, coût par vidéo, modèle de Raccord) avec un faux `claude` et un faux rendu, sans abonnement |
| `npx electron dev/capture.js <scenario.json>` | Captures d'écran d'un scénario (voir l'en-tête du fichier) ; `"agents": true` branche le vrai superviseur sur le faux `claude`, `"etat"` complète l'état de départ |
| ouvrir `dev/demo.html` | Démo sans Supabase |
| ouvrir `dev/qg-fake.html` | Présence à plusieurs onglets avec un faux Supabase (`pierre@demo.test`, `membre2@demo.test`, `membre3@demo.test`) |

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `main.js` | Fenêtre Electron, mises à jour, notifications refusées |
| `preload.js` | Pont minimal page ↔ programme : version, mises à jour, agents |
| `agents/supervisor.js` | Lance et pilote les sessions Claude Code, production, file d'idées |
| `agents/rendu-final.js` | Rendu final calculé par l'appli pendant la validation de l'aperçu |
| `mcp/planetes-mcp.js` | Outils des agents : journal, demander_validation, poser_question, signaler_blocage, livrer |
| `src/vox.js` | Moteur de cubes isométriques (CSS), tri de profondeur |
| `src/camera.js` | Déplacement et zoom des grands plans |
| `src/team.js` | Personnages, usine sur deux étages, extérieur de l'usine |
| `src/office.js` | Simulation d'une usine, son dessin, son panneau |
| `src/agents.js` | Lien page ↔ superviseur |
| `src/suivi.js` | Métriques et alertes de mes agents, sur tous les écrans |
| `src/profil.js` | Couleur et état absent |
| `src/qg.js` | Campus de la planète Shorts |
| `src/net.js` | Connexion par e-mail et mot de passe, présence en direct |
| `src/scenes.js`, `src/app.js` | Accueil (planètes autour du soleil) et navigation |
| `src/config.js` | Adresse du projet Supabase et clé publique (vides = mode démo) |
| `supabase/setup.sql` | Table de l'équipe et règles d'accès, à lancer dans Supabase |
| `.github/workflows/release.yml` | Publication automatique d'une version sur GitHub |
| `dev/` | Outils de développement (démo, faux Supabase, faux claude, captures, tests) |
