# Filtre de catégorie du catalogue vendeur

## Objectif

Permettre au vendeur de filtrer ses produits par catégorie depuis la barre d’outils de son catalogue, en complément de la recherche et du statut.

## Réutilisation

- `ListeProduits` et sa pagination existante dans `websitekati/src/components/marketplace/vendeur/AdministrationProduits.tsx`.
- `cheminCategorie` et les catégories déjà présentes sur chaque produit.
- Les styles existants de `statusFilter`.

## Contrat et états

- Le premier choix est « Toutes les catégories ».
- Les options sont uniques et alphabétiques.
- Un changement de catégorie revient à la page 1.
- L’état vide explique que les filtres peuvent être modifiés.

## Tâches

1. Ajouter un scénario Playwright au catalogue vendeur qui sélectionne une catégorie et vérifie que seuls ses produits restent visibles. Terminé lorsque ce scénario échoue avant l’implémentation.
2. Ajouter le sélecteur et la logique de filtre dans `AdministrationProduits.tsx`, puis adapter `administration-produits.module.css` pour desktop et mobile. Terminé lorsque recherche, statut et catégorie se combinent correctement.

## Tests

- Scénario Playwright ciblé du catalogue vendeur.
- Typecheck, lint et build Next.js.
- Validation visuelle desktop et mobile si l’authentification de recette locale est disponible.

## Risques et hypothèses

- La catégorie affichée est le chemin final déjà visible dans le tableau ; les produits sans catégorie sont regroupés sous « À classer ».

