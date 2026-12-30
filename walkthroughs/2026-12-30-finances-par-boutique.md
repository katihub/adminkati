# Finances par boutique

## What I built

Le total restant dû inclut le disponible après réserves, les commandes gelées et les demandes de retrait en cours. Les versements effectués figurent à part. Le classement précède la pagination et les totaux suivent la recherche.

## Plan coverage

| Plan item | Status | Where |
| --- | --- | --- |
| Calcul et classement | Terminé | BackendKati, finance-vendeur.service.ts |
| Affichage et compteur | Terminé | SellerFinanceWorkspace.vue, seller-finance.ts |
| Régression | Terminé | finance-administration.spec.ts, seller-finance-workspace.test.ts |

## Deviations

La répartition a été simulée avec 535 boutiques fictives.

## Tests

28 tests Jest et 4 tests Nuxt réussis. Contrôles TypeScript réussis dans les deux projets.

## Not done

Aucun déploiement ni rapprochement des données de production.

## Notes for the reviewer

Seul le disponible sert à autoriser un versement. Le total dû est plafonné à zéro en cas de solde net négatif pour éviter de compenser une dette avec le déficit d’une autre boutique.
