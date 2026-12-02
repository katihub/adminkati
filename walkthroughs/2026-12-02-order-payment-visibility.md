# Visibilité des commandes et paiements — compte rendu

## What I built

Une projection backend commune expose désormais l'origine de la commande, ses lignes marketplace et un résumé sûr de son paiement. Les espaces admin, vendeur et client affichent les produits concernés, l'état global du paiement et la dernière tentative autorisée. Le suivi client permet de reprendre un paiement échoué, y compris pour une commande sans compte.

## Plan coverage

| Plan item | Status | Where |
| --- | --- | --- |
| Projection backend unifiée | Terminé | `BackendKati/src/commandes/paiement-commande.ts`, lectures commandes et marketplace |
| Périmètres admin et vendeur | Terminé | Composants commandes admin, lecture vendeur et `SellerWorkspace.tsx` |
| Clients connectés et invités | Terminé | `MesCommandes.tsx`, `SuiviMarketplace.tsx`, contrat frontend commandes |
| Protection des données PSP | Terminé | Numéro masqué et message public uniquement ; payload brut absent des réponses |

## Deviations

- Aucun changement de schéma ni nouvelle variable d'environnement n'a été nécessaire.
- La réconciliation périodique automatique des paiements reste volontairement hors des phases 1–3.

## Tests

- Backend ciblé : 3 suites, 20 tests réussis.
- Backend commandes existantes : 3 suites, 80 tests réussis.
- Backend build : réussi.
- Admin détail commande : 15 tests réussis.
- Admin typecheck, i18n et build : réussis.
- Vitrine : typecheck, build et 68 tests réussis.
- Playwright : rendu ordinateur et mobile vérifié pour une commande invitée en échec ; clic de reprise et conservation du jeton vérifiés.

Le lint ciblé backend est propre. Le lint complet backend reste bloqué par des erreurs antérieures dans `assistant/ia/controles.ts`, `marketplace/livraisons/kati-express-suggestion.ts` et `marketplace/publication-directe.spec.ts`, sans rapport avec ce travail.

## Not done

- Tâche planifiée de consultation périodique KratosPay et réconciliation par UUID.
- Notifications automatiques au changement d'état de paiement.

## Notes for reviewer

- Une tentative refusée ou annulée ne ferme pas la commande : le bouton de reprise reste disponible si un montant est encore exigible.
- Les rôles admin financiers voient le résumé de paiement ; les rôles opérationnels conservent leur périmètre actuel.
- Un vendeur ne reçoit ni le numéro complet, ni le payload KratosPay, ni les données des autres boutiques.
