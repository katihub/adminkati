# Review — Soldes vendeurs

## Verdict

La vue admin respecte le contrat des soldes. Les corrections de conservation des filtres et de libellé des réserves sont intégrées. Le volume des réponses reste à mesurer.

- MAJOR 0 · MEDIUM 0 · MINOR 0 · INT 1
- Tests exécutés avec `bun.cmd run test:nuxt --run test/nuxt/cash-transaction-register.test.ts --testTimeout=60000` — quatre tests réussis, dernière exécution terminée avec le code 0.

## Plan fidelity

| Plan item | Verdict | Evidence |
| :-- | :-- | :-- |
| Contrat et données absentes | DONE | `app/types/api/caisse.ts:191`, `app/components/operations/SellerBalances.vue:41` |
| Soldes distincts, boutiques actives, historique et recherche | DONE | `app/components/operations/SellerBalances.vue:10`, `app/components/operations/CashTransactionRegister.vue:306` |
| Détail vendeur et registre | DONE | `app/components/operations/SellerBalances.vue:110`, `app/components/operations/CashTransactionRegister.vue:348` |
| Extraction du composant | DEVIATED | `app/components/operations/CashTransactionRegister.vue:317` délègue les soldes pour isoler les filtres locaux. Choix justifié dans le walkthrough. |

Le walkthrough est cohérent avec les sources et les tests relancés. Les vérifications navigateur sont rapportées par l’implémentation. La revue indépendante porte sur le code et les tests Nuxt, sans données de production.

## Findings

### INT

**1. Historique vendeur transmis en entier**

- Where — `app/composables/useCaisse.ts:84`, `app/components/operations/SellerBalances.vue:134`, `../BackendKati/src/caisse/caisse-transactions.service.ts:348`.
- Axis — Performance.
- Problem — Chaque réponse de transactions contient les sous-commandes de toutes les boutiques, y compris celles qui sont repliées.
- Failure — Le changement de page de transactions télécharge à nouveau cet historique. La quantité de détails reçus augmente avec le nombre de commandes, indépendamment des 50 transactions affichées.
- Fix — Mesurer le poids des réponses et privilégier le chargement paginé des détails sur sélection si le volume le justifie.

## Clean axes

Aucun blocage identifié sur la sécurité côté interface, les calculs affichés, les interactions, la qualité des tests ciblés ou la structure du code. Le cumul client reste distinct des sommes dues. Les libellés FR et EN distinguent les mouvements historiques bruts de la disponibilité courante.
