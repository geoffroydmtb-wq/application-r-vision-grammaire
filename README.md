# Révision de grammaire anglaise, GMZ Group

Application web de révision de la grammaire anglaise (prépa D2), organisée selon le sommaire du manuel.

## Onglets

- **Fiches** : la fiche PDF de chaque chapitre, à lire ou télécharger.
- **Flashcards** : une carte par règle, en répétition espacée.
- **Express** : toutes les règles en un tableau, avec colonnes masquables et mode défilement.
- **QCM** : mini-QCM de chapitre, mélange, examen façon DST (50 questions, chrono facultatif).
- **Erreurs** : une erreur y revient 1 à 3 jours après avoir été faite, avec une autre question sur la même règle quand il y en a une ; une bonne réponse suffit pour la retirer, une nouvelle erreur la fait revenir le lendemain. Le bouton « J'ai hésité » (après une bonne réponse en QCM) envoie aussi la règle dans Erreurs.
- **Réglages** : couleurs, ordre et affichage des blocs des cartes ; export / import de la progression.

La progression est enregistrée dans le navigateur de chaque appareil.

## Organisation des fichiers

| Chemin | Contenu |
| --- | --- |
| `data/chapitres.json` | Liste des chapitres (C2 à C30) et fichiers associés |
| `data/regles/Cx.json` | Règles d'un chapitre (flashcards et révision express) |
| `data/qcm/Cx.json` | Banque de questions d'un chapitre (QCM à 4 propositions, méthode EDHEC : identifiant `Cx-Rnn-Qn`, niveau, nombre de blancs) |
| `fiches/Cx.pdf` | Fiche PDF du chapitre |

Ajouter un chapitre : créer ses fichiers `regles`, `qcm` et `fiches`, puis renseigner leurs chemins dans `data/chapitres.json`.
