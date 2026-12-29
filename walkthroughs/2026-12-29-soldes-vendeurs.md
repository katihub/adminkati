## What I built

La caisse affiche les montants réservés aux commandes, le disponible, les retraits en cours et les reversements par boutique. La sélection ouvre les sous-commandes et le registre paginé. Le cumul des paiements clients reste séparé.

## Plan coverage

Le panneau de paiement et le registre distinguent aussi les retraits des commandes gelées. La direction peut rattraper les clôtures éligibles depuis `SellerFinanceWorkspace.vue`. Le calcul automatique reste côté serveur.

| Plan item | Status | Where |
| :-- | :-- | :-- |
| Champs de soldes et états financiers | Done | `app/types/api/caisse.ts:191` |
| Cumul plateforme, recherche et boutiques actives | Done | `app/components/operations/CashTransactionRegister.vue:306`, `app/components/operations/SellerBalances.vue:23` |
| Détail de chaque commande et accès au registre | Done | `app/components/operations/SellerBalances.vue:110`, `app/components/operations/CashTransactionRegister.vue:348` |
| Traductions | Done | `i18n/locales/caisse/fr.json` et `en.json` |

## Deviations

Un composant dédié isole la liste des boutiques et le détail pour limiter la taille du registre. Pendant un changement de filtre, les soldes globaux restent visibles le temps que les transactions se rechargent.

## Tests

Les quatre fichiers de tests Nuxt du registre, des reversements et des finances vendeur totalisent 8 tests réussis. Le contrôle des types a également été relancé après l'ajout des montants gelés dans le panneau de paiement.

- `bunx.cmd oxlint` sur les cinq fichiers applicatifs, code 0. `bunx.cmd oxfmt --check` a indiqué « All matched files use the correct format. »
- Vite et Playwright Chromium sur `http://127.0.0.1:52793/view`, composant SellerBalances avec données fictives et traductions FR. Clic boutique, détail des montants, case boutiques inactives, recherche « 2K » avec un résultat. Captures vérifiées à 1200 et 390 px. Pas de débordement de la page, aucune erreur de console sur le dernier passage.
- `bun.cmd run typecheck` a terminé avec le code 0. `bunx.cmd vitest run --coverage.enabled=false test/nuxt/cash-transaction-register.test.ts` a indiqué « Tests 4 passed (4) ».

## Not done

Aucune vérification avec un compte de production. Les tests Nuxt utilisent des réponses simulées.

## Notes for the reviewer

Un champ financier absent sur une ancienne API produit un tiret. La disponibilité est fournie par le serveur, les opérations historiques restent brutes. Nuxt signale un import dupliqué de useKatiMutations, hors de la caisse.
