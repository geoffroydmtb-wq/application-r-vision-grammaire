# Révision de grammaire anglaise, GMZ Group

Application web de révision de la grammaire anglaise (prépa D2), organisée selon le sommaire du manuel.

## Onglets

- **Fiches** : la fiche PDF de chaque chapitre, à lire ou télécharger. « Télécharger » ne quitte pas l'app : sur téléphone, la fenêtre de partage du système s'ouvre (« Enregistrer dans Fichiers »), sur ordinateur le PDF part dans Téléchargements ; une fenêtre propose ensuite « Revenir à l'application ».
- **Flashcards** : une carte par règle, en répétition espacée.
- **Express** : toutes les règles en un tableau, avec colonnes masquables et mode défilement.
- **QCM** : mini-QCM de chapitre, mélange, examen façon DST (50 questions, chrono facultatif).
- **Erreurs** : une erreur y revient 1 à 3 jours après avoir été faite, avec une autre question sur la même règle quand il y en a une ; une bonne réponse suffit pour la retirer, une nouvelle erreur la fait revenir le lendemain. Le bouton « J'ai hésité » (après une bonne réponse en QCM) envoie aussi la règle dans Erreurs.
- **Réglages** : compte, couleurs, ordre et affichage des blocs des cartes.

Un tutoriel guidé se lance au premier démarrage (après la connexion) et peut être relancé depuis Réglages > À propos. Il ne modifie pas la progression.

## Comptes et synchronisation

Le compte est obligatoire : sans connexion, l'app affiche un écran « Créer un compte / J'ai déjà un compte ». Avec un compte (e-mail et mot de passe), la progression est enregistrée sur l'appareil et enregistrée en ligne et la même sur tous les appareils : à chaque synchronisation, la version en ligne et celle de l'appareil sont fusionnées (pour chaque carte et chaque question, la plus avancée est gardée). L'apparence choisie suit aussi le compte.

Les comptes passent par un projet Supabase (gratuit). Mise en place, une seule fois :

1. Créer le projet sur supabase.com.
2. SQL Editor : coller et exécuter `supabase/schema.sql` (table `progression`, chaque élève ne voit que sa ligne).
3. Authentication > Sign In / Providers > Email : désactiver « Confirm email » (le service d'e-mail intégré de Supabase n'envoie que 2 e-mails par heure, et seulement aux membres du projet).
4. Project Settings > API : recopier l'URL du projet et la clé publique `anon` dans `js/config.js`.

Tant que `js/config.js` est vide, l'app fonctionne sans comptes (progression sur chaque appareil, pas d'écran de connexion).

Mot de passe oublié : dans Supabase, SQL Editor, exécuter
`update auth.users set encrypted_password = crypt('NouveauMotDePasse', gen_salt('bf')) where email = 'eleve@exemple.fr';`
puis transmettre le nouveau mot de passe à l'élève, qui pourra se connecter avec.

## Organisation des fichiers

| Chemin | Contenu |
| --- | --- |
| `data/chapitres.json` | Liste des chapitres (C2 à C30) et fichiers associés |
| `data/regles/Cx.json` | Règles d'un chapitre (flashcards et révision express) |
| `data/qcm/Cx.json` | Banque de questions d'un chapitre (QCM à 4 propositions, méthode EDHEC : identifiant `Cx-Rnn-Qn`, niveau, nombre de blancs) |
| `fiches/Cx.pdf` | Fiche PDF du chapitre |
| `js/config.js` | Adresse et clé publique du projet Supabase (comptes) |
| `supabase/schema.sql` | Table et règles de sécurité de la progression en ligne |

Ajouter un chapitre : créer ses fichiers `regles`, `qcm` et `fiches`, puis renseigner leurs chemins dans `data/chapitres.json`.
