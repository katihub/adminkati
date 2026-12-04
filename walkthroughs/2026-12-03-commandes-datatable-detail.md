# Walkthrough — commandes en datatable et fiche structurée

## Résultat

Les commandes utilisent maintenant une datatable dans les deux espaces :

- administration KatiMarket : référence, client, nombre d’articles, remise, paiement, montant, statut et date ;
- espace vendeur : référence, articles, mode de remise, paiement, montant, statut et date ;
- un clic ou les touches Entrée/Espace sélectionnent une commande ;
- la fiche de droite regroupe le paiement, les produits, la livraison et les montants.

## Actions vendeur

Le vendeur peut depuis la fiche :

- imprimer la commande ;
- ouvrir le suivi des livraisons ;
- ouvrir les paiements et finances ;
- signaler un article indisponible lorsque l’API autorise encore le refus de la ligne.

Aucun bouton ne simule une transition de commande que le backend ne persiste pas.

## Responsive et accessibilité

- Sur grand écran, le tableau et la fiche restent côte à côte.
- Sous 1 280 px dans l’espace vendeur, la fiche passe sous la datatable.
- Sur mobile, la datatable conserve un défilement horizontal et les actions occupent toute la largeur utile.
- Les lignes sont accessibles au clavier et l’état sélectionné est visible.

## Vérifications exécutées

- Administration : 20 tests Nuxt ciblés réussis.
- Administration : typecheck, lint et build de production réussis.
- Vendeur : 71 tests Node réussis.
- Vendeur : typecheck, lint et build de production réussis.
- Vendeur : contrôle Playwright aux formats 1 600 × 1 000 et 390 × 844 avec quatre commandes simulées ; sélection d’une ligne et recherche par produit validées.
- Inspection visuelle des deux captures : aucune superposition du module, détail lisible, actions accessibles et empilement mobile correct.

Le navigateur intégré n’était pas disponible ; Playwright a donc été utilisé comme solution de repli. Les erreurs réseau observées pendant ce contrôle provenaient des services externes volontairement non simulés et non du module des commandes.

## Avertissements préexistants

- Le lint vendeur conserve deux avertissements sans rapport dans `boutique-offres/route.ts` et `MesDevis.tsx`.
- Le lint admin conserve un avertissement sans rapport dans `categorie-schema.test.ts`.
- Le build admin signale les avertissements déjà présents liés à Lottie, aux imports dupliqués et à la résolution du schéma Zod ; il se termine néanmoins correctement.
