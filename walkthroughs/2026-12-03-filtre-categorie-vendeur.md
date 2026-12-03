## What I built

La liste Produits de l’espace vendeur propose un filtre de catégorie, construit depuis les catégories réellement présentes et trié alphabétiquement.

## Plan coverage

| Plan item | Status | Where |
| :-- | :-- | :-- |
| Ajouter le sélecteur | Done | `AdministrationProduits.tsx` |
| Combiner catégorie, statut et recherche | Done | `AdministrationProduits.tsx` |
| Vérifier le parcours rendu | Done | `catalogue-vendeur.spec.ts` |

## Deviations

- Aucune route backend supplémentaire : le filtrage porte sur le catalogue vendeur déjà chargé.

## Tests

- Playwright bureau ciblé : passé.
- Typecheck, lint et build website : passés ; le lint conserve deux avertissements préexistants sans erreur.

## Not done

- Aucun filtre serveur/pagination distante n’était nécessaire avec le contrat actuel.

## Notes for the reviewer

- Les produits sans catégorie sont regroupés sous « À classer ».
