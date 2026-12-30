# Historique des paiements vendeurs

## What I built

L’historique s’ouvre sans restriction de dates. La caisse relit les paiements à l’ouverture et après un retrait manuel. Les anciens paiements sans moyen connu affichent « Non renseigné ».

## Plan coverage

| Plan item | Status | Where |
| --- | --- | --- |
| Historique et dates | Terminé | CashSellerPayoutHistory.vue, useCaisse.ts |
| Actualisation | Terminé | useMarketplaceOperations.ts |
| Anciens justificatifs | Terminé | BackendKati, caisse-transactions.service.ts |

## Deviations

La vérification des données réelles a échoué car les bases configurées étaient injoignables.

## Tests

Quatre tests Nuxt et cinq tests Jest réussis. Une simulation SQLite avec sept retraits vérifie la sélection et le cumul.

## Not done

Aucun déploiement ni modification des enregistrements.

## Notes for the reviewer

La liste et le cumul par boutique partagent la règle de sélection. Le filtre par moyen exclut les moyens inconnus.
