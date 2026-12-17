# Planètes : feuille de route après la 1.2.4

Récapitulatif du 17 décembre 2026, mis à jour après la publication de la 1.2.4, pour les trois collaborateurs. Il réunit :
- la feuille de route du 14 décembre (v1.0.2 à v1.4) ;
- le rapport « optimisations 1.2.1 » du 15 décembre ;
- le plan du 17 décembre (garde-fous, chaînes, coûts sur Pro) ;
- la mesure d'une vidéo faite après la 1.2.1.

Rien de ce qui suit « À faire » n'est codé.

**Objectif.** Chacun produit **3 shorts (EN + FR) par fenêtre de 5 h** avec son abonnement **Pro**, sous **70 % de la limite**, soit **23 % par short** au plus.

**Calendrier.**
- Pierre a ouvert la première chaîne et publie d'ici le week-end, avec la version actuelle.
- Le thème et le style des autres chaînes sont à définir.
- Le bilan a lieu entre fin janvier et mi-février. Pour avoir un mois de chiffres, chaque chaîne doit publier **dès début janvier**. Thèmes et styles sont donc à fixer **avant fin décembre**.

---

## 1. Ce qui est fait

| Version | Contenu | État |
|---|---|---|
| 1.0.2 | Menu du profil retiré de l'accueil, noms des salles lisibles, textes entiers, compteur Drive fictif masqué | ✅ |
| 1.1 | Métriques partout, tokens et temps par action, détail des refus, alertes | ✅ |
| 1.2 | Poser une question, corriger, relancer, questions à choix | ✅ |
| 1.2.1 | Les sept points du rapport du 15/12 : relecture avant les aperçus, planches de 9 images, rendu final lancé par l'appli, montage retenu à 50 % de la limite, horodatages abrégés et catalogue, Écho et Bobine en même temps, commandes autorisées accordées | ✅ |
| 1.2.2 | Compteur de Raccord complet, consignes plus économes, pas de mise en veille pendant le travail | ✅ |
| 1.2.3 | Bobine renvoyée chercher une fois s'il manque des médias (un toutes les 5 s), Raccord part d'un modèle court et ne relit que les passages à corriger | ✅ |
| 1.2.4 | Coût de chaque vidéo : part estimée de la limite par agent et par vidéo, historique dans `cout.json`, budget par agent avec arrêt et question, montage lancé seulement si la limite restante couvre le budget de Raccord, choix du modèle de Raccord, modèle réel de chaque agent affiché | ✅ |
| 1.3 | Une chaîne par vidéo : charte commune et charte de chaque chaîne (studio), chaîne choisie sur chaque idée et transmise à chaque agent, « Ma chaîne » et création depuis le modèle, `.md` ouverts et modifiés dans l'appli (productions et sa chaîne seulement), « Vidéos terminées » et « Marquer comme publiée » (`publiee.json`) | ✅ |

**Les budgets de la 1.2.4 sont des plafonds, pas les cibles du §2** : ils sont réglés au-dessus du coût actuel (Raccord : 45 % de la limite et 260 actions), pour arrêter un agent qui s'emballe. On les baissera vers les cibles à chaque version (`BUDGETS` dans `agents/supervisor.js`).

Reste de la feuille de route du 14/12 : Google Drive (point 13).

## 2. Où en est le coût d'une vidéo

| Mesure | Version | Limite de 5 h | Tokens neufs | Contexte relu | Actions | Temps de travail |
|---|---|---|---|---|---|---|
| 14/12 | 1.2.0 | une fenêtre entière, plus 12 % de la suivante | 1,5 M | 13 M | 640 | 59 min |
| 15/12, Hollow Knight | 1.2.0 | 95 %, Raccord pas fini | 1,1 M | 21,9 M | 399 | 65 min |
| **Après la 1.2.1** | 1.2.1 | **49 %** | **795 k** | **9,1 M** | **295** | **43 min** |

**La 1.2.1 a divisé le coût par deux.** Il reste à le diviser encore par deux.

Après la 1.2.1, par agent :

| Agent | Modèle | Tokens neufs | Actions | Temps | Part estimée de la limite | Cible |
|---|---|---|---|---|---|---|
| Plume | Sonnet | 79,7 k | 20 | 2 min 38 | ≈ 3 % | 3 % |
| Écho | Sonnet | 46,5 k | 17 | 4 min | ≈ 2 % | 2 % |
| Bobine | Sonnet | 74,9 k | 43 | 2 min 55 | ≈ 4 % | 4 % |
| **Raccord** | **Opus** | **495 k** | **196** | **32 min** | **≈ 36 %** | **11 %** |
| Loupe | Sonnet | 48,5 k | 11 | 58 s | ≈ 2 % | 2 % |
| Buzz | Sonnet | 50,9 k | 8 | 32 s | ≈ 2 % | 1 % |
| **Total** | | **795 k** | **295** | **43 min** | **49 % (relevé)** | **23 %** |

**Comment lire ce tableau :**
- **La part estimée** répartit les 49 % relevés selon les tarifs de l'API : Opus environ 1,7 fois plus cher que Sonnet, contexte relu à 1/10 du prix. Anthropic ne publie pas le poids exact du contexte relu dans la limite : depuis la 1.2.4, Planètes l'estime d'après les relevés de Claude, vidéo par vidéo (`cout.json`). Le modèle de Raccord (« Opus ») est aussi à confirmer : la 1.2.4 affiche celui qu'il utilise vraiment.
- **Les autres agents sont déjà presque à leur cible.** Ils font environ 13 % ensemble. Il n'y a plus rien de gros à gagner chez eux.
- **Tout se joue sur Raccord.** Il fait les trois quarts du coût et les deux tiers des actions. Or chaque action renvoie toute la conversation : c'est elle qui fait grossir le contexte relu.
- **Ce que donnerait Sonnet pour Raccord**, sans rien changer d'autre : environ 22 % au lieu de 36 %, soit environ 35 % par vidéo. Cela fait 2 shorts par fenêtre, pas 3. Pour 3, il faut en plus réduire ses actions : c'est le montage par données (1.5).

---

## 3. Ce qui reste, dans l'ordre

| Version | Thème | Pour quand | Dépôts |
|---|---|---|---|
| ~~1.3~~ | ~~Une chaîne par membre, marquer comme publiée, modifier les `.md` dans l'appli~~ (fait) | | planetes, 3cn-studio |
| 1.4 | Garde-fous calculés par le code : visibilité, durées, sons | Avant fin décembre | 3cn-studio, planetes |
| 1.5 | Montage par données et styles de chaîne | Janvier | 3cn-studio, planetes |
| 1.6 | Google Drive | Après le bilan, ou dès que les disques saturent | planetes, 3cn-studio |

**Avant la 1.4, cette semaine, sans code :**
1. Faire une vidéo avec la 1.2.4 et comparer son `cout.json` aux 49 % du §2.
2. Refaire le même sujet avec Raccord sur Sonnet (réglage dans son panneau), puis comparer : coût, points relevés par Loupe, votre avis.

**Pourquoi cet ordre :**
- Depuis la 1.2.4, chaque vidéo est mesurée : chaque version suivante se juge sur son `cout.json`.
- Les chaînes passent avant tout le reste : sans elles, pas de chiffres par chaîne au bilan.
- Les garde-fous viennent avant le montage par données, car celui-ci réutilisera leurs vérifications.
- Le Drive passe en dernier : c'est le seul chantier qui supprime des fichiers.

### 1.3 : une chaîne par membre (studio et Planètes) : fait

> Écart avec le plan ci-dessous : le style actuel (jeux vidéo, ARCA) est resté dans `chaines/crash-test/`, la chaîne qui existait déjà, au lieu d'une nouvelle `chaines/commune/`. Renommer cette chaîne reste possible quand la chaîne de Pierre sera décidée (§7).

**Principe.** Les skills et les règles communes sont partagés. Le style appartient à la chaîne. Chacun ne modifie que le dossier de sa chaîne, donc personne ne dépend du style d'un autre.

| Fichier | Contenu |
|---|---|
| `CHARTE.md` | Les **règles communes** seulement : lisibilité, zones de l'interface, rythme, écriture, droits, public de 13 à 17 ans |
| `chaines/commune/charte.md` | Le style actuel : jeux vidéo, médias réels d'abord, ARCA, 3D low-poly (sections 2 à 4 de l'actuelle `CHARTE.md`) |
| `chaines/<chaîne>/charte.md` | Thème, public, ton, humour, règles d'image, gabarits de format, journal des retours de la chaîne |

À faire :
- **Studio, skills** : chaque skill lit `CHARTE.md` puis la charte de la chaîne. Rien de « jeux vidéo » ou d'« ARCA » ne reste écrit en dur, notamment dans la consigne du relecteur. Un retour sur un aperçu devient une règle de la chaîne, sauf s'il touche une règle commune.
- **Planètes, idées** : une liste « Chaîne » sur chaque idée, préremplie avec la chaîne choisie dans son profil. Chaque brief d'agent dit quelle charte lire. `script.md` porte la chaîne dans son en-tête.
- **Planètes, « Marquer comme publiée »** (avancé depuis la v1.4 du 14/12) : chaîne, plateforme, lien et date pour chaque vidéo. C'est ce que le bilan comparera. Le Drive peut attendre, ces données non.
- **Planètes, les `.md` dans l'appli** (point 11 du 14/12) : lecture et modification des fichiers d'une production et de **sa propre chaîne**. `CHARTE.md` et les skills, communs à tous, restent en lecture seule dans l'appli : ils se modifient par une demande de fusion dans git, relue par un autre membre. Sinon, un changement fait par l'un modifierait la production des deux autres sans qu'ils le sachent.

### 1.4 : garde-fous calculés par le code (studio)

Tout ce qui se mesure est vérifié par une commande, en une seconde et sans IA. Loupe et l'humain ne gardent que le jugement.

**a) Visibilité**
- Un composant `Info` (texte, date, chiffre, nom, tampon) se place toujours dans une couche au-dessus de tout : 3D, médias, ARCA. Opacité d'au moins 90 %, contour ou plaque de fond.
- `controle --verifier` calcule chaque image avec et sans les `Info`. La différence situe chaque texte, et permet de repérer :
  - un contraste insuffisant ;
  - un texte qui touche le bord du cadre ;
  - un texte dans les zones de l'interface TikTok et Shorts ;
  - un texte caché.

**b) Durées.** Chaque effet déclare sa durée minimale. La vérification refuse :
- une scène plus courte que son effet ;
- un effet qui finit moins de 0,5 s avant la coupe ;
- un texte affiché moins de 1,2 s, ou moins de 0,3 s par mot.

**c) Sons**
- Un seul composant `Son` pour les bruitages et les vrais sons du jeu, avec un **gain fixé à 1/4** dans le code.
- La commande `son` normalise chaque son téléchargé au même niveau, pour que « 1/4 » veuille dire la même chose d'un fichier à l'autre.
- La vérification refuse :
  - plus de 8 sons par minute ;
  - deux sons à moins de 1,5 s d'écart ;
  - un `<Audio>` écrit directement dans une composition (en dehors de la voix et de la musique).

**d) Branchement.** `npm run garde-fous -- <dossier>` réunit tout. Planètes le lance lui-même quand Raccord appelle `livrer`, et ne transmet à Loupe qu'un montage sans défaut bloquant. Loupe ne relit plus ce que le code vérifie.

**Nouvelles règles communes de la charte :**
- **C28. Visible.** Un texte, un chiffre, une date ou un tampon est toujours au premier plan, opaque (au moins 90 %) et contrasté (4,5 pour 1 au moins). Jamais caché en partie par un objet 3D, ARCA, un média ou le bord du cadre. *Vérifiée par le code.*
- **C29. Le temps de lire et de voir.**
  - Un texte reste au moins 1,2 s, et au moins 0,3 s par mot.
  - Un plan dure au moins 1 s, sauf un flash voulu (trois par vidéo au plus).
  - Un effet tient en entier dans sa scène, suivi d'au moins 0,5 s avant la coupe.
  - *Vérifiée par le code.*
- **C30. Des sons rares et discrets.**
  - Un son à 1/4 de son niveau normalisé, jamais plus.
  - Chaque son est lié à quelque chose qu'on voit.
  - 8 par minute au plus, jamais deux à moins de 1,5 s d'écart.
  - Dans le doute, pas de son.
  - *Vérifiée par le code, sauf « lié à quelque chose qu'on voit », qui revient à Loupe.*

### 1.5 : montage par données et styles de chaîne (studio et Planètes, le gros levier)

**Aujourd'hui :** Raccord écrit 600 à 860 lignes de code par vidéo et les retouche ligne à ligne : 196 actions.

**Demain :**
- Raccord écrit `<dossier>/montage.json`, de 150 à 250 lignes : scène par scène, le décor, le média et son cadrage, les `Info` et les sons calés sur un mot, l'effet.
- Une composition unique, `MontageAuto`, le rend avec le **style de la chaîne** (`studio/src/styles/<style>/`, réglé par `chaines/<chaîne>/style.json`).
- Un schéma, puis les garde-fous de la 1.4, vérifient le fichier en une seconde.

**Ce que ça change :**
- **Moins d'actions pour Raccord** : il ne lit plus le code des scènes et ne fait plus de retouches ligne à ligne.
- **Un contexte plus court**, donc moins de contexte relu à chaque action.
- **Sonnet suffit pour Raccord.**
- **Opus reste disponible pour l'« atelier »** : créer une nouvelle scène ou un nouvel effet réutilisable, sur demande, en dehors du budget des vidéos.
- **Les vidéos en cours restent montables comme avant.**

### 1.6 : Google Drive (point 13 du 14/12)

- Envoi dans le Drive de ce qui est publié ou archivé.
- Registre des médias, pour réutiliser ce qui existe déjà. Bobine y cherche avant de télécharger ailleurs.
- Suppression locale des sources, seulement après vérification de l'envoi et confirmation.

**Avis sur l'accès au Drive.** Le dossier synchronisé (Google Drive pour ordinateur) est le plus simple : pas de connexion Google dans l'appli. Mais l'appli ne peut pas vérifier qu'un fichier est bien arrivé en ligne. Avec ce choix, la suppression locale reste manuelle. L'API ne vaut le coût que si cette suppression doit être automatique.

---

## 4. Style proposé pour une chaîne minimaliste : « Carnet »

**Tendances 2026.** Les textes animés au mot près restent le format sans visage le plus répandu. Les styles tactiles et faits main sont en hausse : papier, bords déchirés, scotch, typographie forte. Frutiger Aero revient aussi sur les réseaux.

**« Carnet » : papier découpé et typographie cinétique.**
- **Fond** : une feuille crème avec son grain et une ombre douce.
- **Texte** : une police très grasse en noir, une seule couleur d'accent par vidéo, des mots qui tombent au rythme de la voix.
- **Images** : des photos détourées avec un bord blanc et un morceau de scotch.
- **Annotations** : des traits au feutre qui se dessinent (cercle, flèche, soulignement).
- **Mouvement** : un léger tremblement image par image, à 12 images par seconde. Une coupe toutes les 2 à 3 s.

**Pourquoi lui :**
- **Le plus minimaliste** des styles en tendance, et pourtant dynamique.
- **Original** pour des sujets d'histoire et de culture : on a l'impression d'un dossier d'enquête.
- **Le moins cher** : sans 3D, il se rend bien plus vite sur nos portables, et son `montage.json` est très court.
- **Adaptable** : il va à presque tous les thèmes.

**Deux autres pistes :**
- **Néo-Aero** (bulles, verre, ciel, eau) : pour une chaîne sur internet, la technologie ou la nostalgie des années 2000. Il est plus chargé et plus long à rendre.
- **Metro** (aplats, tuiles) : lisible et rapide à produire, mais vite « gabarit ». Mieux en touche ponctuelle que comme style entier.

**Avant la 1.5**, une chaîne « Carnet » peut déjà publier : sa charte décrit le style, et Raccord le monte en code comme aujourd'hui, plus cher.

Sources : [GDJ](https://graphicdesignjunction.com/2026/01/video-and-motion-creative-trends-2026/), [Genesis](https://genesismotiondesign.com/motion-design-trends-2026/), [Superside](https://www.superside.com/blog/short-form-video-trends), [FluxNote](https://fluxnote.io/guides/faceless-shorts-text-overlay-tips-2026), [Creative Bloq](https://creativebloq.com/news/frutiger-aero-aesthetic-resurgance). Ce sont surtout des blogs de professionnels : des tendances, pas des chiffres mesurés.

## 5. Autres conseils

- **Produire par lots de trois.** On valide les trois scripts ensemble, puis on lance les montages juste après une remise à zéro de la limite.
- **Valider un aperçu en moins d'une heure.** Au-delà, la session de l'agent doit tout relire.
- **Un seul changement de modèle à la fois**, mesuré sur la même vidéo test.
- **Abandonné** du plan du 17/12 : les commandes groupées pour Écho et Bobine. Ils sont déjà à leur cible depuis la 1.2.1.

## 6. Fichiers à modifier

**Studio (`3cn-studio`)** : skills à modifier dans `.agents/skills/`, puis `npm run synchro-agents`.

| Fichier | Version |
|---|---|
| `CHARTE.md` (règles communes, C28 à C30), `chaines/commune/`, `chaines/<chaîne>/` | 1.3, 1.4 |
| `AGENTS.md`, `CAHIER_DES_CHARGES_STUDIO_COMMUN.md` (chaînes ouvertes avant le bilan) | 1.3 |
| skills `script`, `medias`, `relecture` (et `consigne-relecteur.md`), `kit-publication` : lire la charte de la chaîne | 1.3 |
| skill `produire` : `Son` et `Info` obligatoires, `garde-fous` avant `livrer`, puis `montage.json` | 1.4, 1.5 |
| `studio/src/compositions/Bruitage.tsx` devient `Son`, plus `Info` et les durées minimales dans `studio/src/scenes/` | 1.4 |
| `studio/pipeline/` : `garde-fous`, `controle --verifier`, normalisation dans `son` | 1.4 |
| `MontageAuto.tsx`, schéma de `montage.json`, `studio/src/styles/` | 1.5 |

**Planètes**

| Fichier | Version |
|---|---|
| `agents/supervisor.js`, `src/office.js`, `src/profil.js` : chaîne des idées, « Marquer comme publiée », éditeur de `.md` | 1.3 |
| `agents/supervisor.js` : `garde-fous` lancé à `livrer` | 1.4 |
| `dev/test-superviseur.js`, `dev/faux-claude.js`, `README.md` : à chaque version | toutes |

## 7. À décider ensemble, avant fin décembre

1. La chaîne de Pierre : est-ce la chaîne commune, ou la sienne ? Avec quel style : l'actuel (jeux vidéo, ARCA) ou un autre ?
2. Le thème, le ton et le style des deux autres chaînes. « Carnet » est proposé pour la plus minimaliste.
3. Les seuils des règles C28 à C30.
4. Raccord sur Sonnet par défaut, si l'essai avec la 1.2.4 est jugé aussi bon.
5. L'accès au Drive (1.6) : dossier synchronisé ou API.
