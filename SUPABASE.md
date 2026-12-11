# Brancher le QG partagé (Supabase)

Le QG partagé permet à chaque appli de savoir qui de l'équipe est connecté, pour allumer son bureau.
À cette étape, seule la présence circule : ni les comptes Claude, ni les tokens, ni les vidéos.

Il faut le faire **une seule fois**, par une seule personne de l'équipe (compter 10 minutes).
Les deux autres n'ont rien à créer : ils reçoivent l'appli avec le fichier `src/config.js` déjà rempli.

## 1. Créer le projet

1. Crée un compte sur [supabase.com](https://supabase.com), puis **New project**.
2. Nom : `planetes-qg`. Région : une région européenne (par exemple Paris ou Francfort).
3. Garde le mot de passe de la base dans ton gestionnaire de mots de passe. L'appli n'en a pas besoin.

## 2. Créer l'équipe et les règles d'accès

1. Ouvre le fichier [`supabase/setup.sql`](supabase/setup.sql) et remplace, tout en bas,
   les 3 e-mails et les prénoms. Place 0 = bureau de gauche, 1 = milieu, 2 = droite.
2. Dans Supabase : **SQL Editor** → **New query**, colle tout le fichier, puis **Run**.
   Le message attendu est « Success. No rows returned ».

Pour changer l'e-mail d'un membre plus tard, supprime d'abord sa ligne
(**Table Editor** → `members`), puis relance le script.

## 3. Fermer le salon en direct aux inconnus

Barre de gauche → **Realtime** → **Settings** → **Channel restrictions** : désactive **Allow public access**, puis **Save**.

## 4. Connexion par mot de passe, sans e-mail

L'appli se connecte avec e-mail + mot de passe : Supabase n'a aucun e-mail à envoyer (pas de SMTP à configurer).
**Authentication** → **Sign In / Providers** → **Email** : désactive **Confirm email**, puis **Save**.

## 5. Brancher l'appli

1. **Project Settings** → **API** (ou **API Keys**) : copie **Project URL** et la clé publique
   (**anon** ou **publishable**).
2. Colle-les dans [`src/config.js`](src/config.js) :

```js
window.PLANETES_CONFIG = {
  supabaseUrl: 'https://xxxxxxxx.supabase.co',
  supabaseKey: 'la-cle-publique'
};
```

La clé publique est faite pour être dans l'appli : c'est l'étape 2 qui protège l'accès.
Ne mets jamais la clé **service_role** (ou **secret**) dans l'appli.

## 6. Essayer

1. `npm start`, puis ouvre la planète Shorts : l'écran « Rejoindre le QG » apparaît.
2. La première fois : **Première fois ? Créer mon compte**, avec l'e-mail inscrit dans l'équipe. Ton bureau s'allume.
3. Chaque collègue fait pareil sur son PC : son bureau s'allume chez toi en quelques secondes, et s'éteint quand il ferme l'appli.

## 7. Fermer les inscriptions (dès que les trois ont leur compte)

1. **Authentication** → **Users** : il doit y avoir exactement les 3 e-mails de l'équipe. Supprime tout autre compte.
2. **Authentication** → **Sign In / Providers** : désactive **Allow new users to sign up**, puis **Save**.

Plus personne ne peut alors créer de compte. Même avant, un inconnu ne voit que « Accès refusé ».

## Tester sans projet Supabase

Ouvre `dev/qg-fake.html` dans deux onglets (avec le serveur de prévisualisation).
Crée les comptes `pierre@demo.test`, `membre2@demo.test` ou `membre3@demo.test` avec **Première fois ? Créer mon compte** (n'importe quel mot de passe de 8 caractères).
