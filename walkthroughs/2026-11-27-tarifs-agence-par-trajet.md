# Tarifs d'expedition en agence par trajet

## Resultat livre

- Une grille directionnelle `ville de depart -> ville d'arrivee` remplace le taux fixe de 10 %.
- Le taux est stocke en points de base (`500 = 5 %`, `1000 = 10 %`) et applique au sous-total de chaque boutique.
- L'administration dispose d'un espace dedie pour creer, modifier, activer, desactiver et supprimer un trajet.
- Le client voit la ville de depart issue de la boutique, choisit la ville d'arrivee et ne peut selectionner l'agence que lorsqu'un trajet actif existe.
- Le backend revalide le trajet, les deux villes et le taux ; le navigateur ne fait jamais autorite sur les frais.
- Le trajet et son taux sont figes sur la sous-commande pour conserver l'historique meme si la grille change ensuite.

## Couverture du plan

| Zone | Implementation |
| --- | --- |
| Base de donnees | `TarifAgenceTrajet`, contrainte d'unicite directionnelle, controles du taux et des villes distinctes, snapshots sur la sous-commande |
| API publique | Liste des trajets actifs et des villes actives |
| API administration | Liste complete, creation, modification, activation/desactivation et suppression protegee |
| Calcul de commande | Recherche exacte depart/arrivee et calcul `ceil(sous-total * tauxBps / 10000)` par boutique |
| Vitrine | Commande classique, commande sans compte, paiement en plusieurs fois et devis |
| Administration | Onglet et entree de navigation dedies, formulaire et tableau de gestion |

## Decisions et ecarts documentes

- La reponse HTTP des tarifs reste plate (`villeDepartId`, `villeDepart`, etc.) au lieu d'imbriquer les villes. Elle correspond aux grilles existantes de l'administration et evite des transformations dans les trois clients.
- La boutique conserve pour l'instant sa ville sous forme de texte. Le serveur compare ce nom a la ville canonique du trajet et compare l'identifiant de la ville d'arrivee lorsqu'il est fourni. La grille, elle, utilise exclusivement les identifiants de localites.
- Le selecteur de trajet est affiche des qu'une boutique propose l'agence. Cela evite le blocage ergonomique ou l'option agence serait desactivee avant que le client puisse choisir sa destination.

## Verification

- Backend : 4 suites ciblees, 52 tests passes.
- Backend : build Nest et `prisma validate` passes.
- Backend : lint cible sur tous les fichiers modifies passe. Le lint global reste bloque par 4 erreurs anterieures dans `src/assistant/ia/controles.ts`, `src/marketplace/livraisons/kati-express-suggestion.ts` et `src/marketplace/publication-directe.spec.ts`.
- Administration : test Nuxt cible, 2 tests passes.
- Administration : lint, controle i18n et typecheck passes ; un avertissement de lint preexistant subsiste dans `test/unit/categorie-schema.test.ts`.
- Vitrine : 67 tests Node passes.
- Vitrine : typecheck et build Next.js passes.
- Vitrine : le scenario Playwright principal passe sur bureau et mobile ; quatre scenarios dependants d'un backend local ont ete ignores. Le runner a du etre interrompu pendant sa fermeture apres les resultats, car le backend local sur le port 3101 etait absent.

## Mise en production

La migration `20261127090000_tarifs_agence_par_trajet` doit etre deployee avant les nouvelles versions du backend, de l'administration et de la vitrine. L'administrateur doit ensuite creer les trajets actifs utiles, par exemple Douala -> Kribi a 5 % et Douala -> Maroua a 10 %.
