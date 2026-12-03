## What I built

Un troisième mode `livraison` confirme la commande sans avance en ligne, réserve le stock et répartit produits, frais et services entre les expéditions pour un encaissement intégral à la remise.

## Plan coverage

| Plan item | Status | Where |
| :-- | :-- | :-- |
| Contrat et migration Prisma | Done | `schema.prisma`, migration `20261203120000_paiement_total_livraison` |
| Calcul et confirmation sans paiement initial | Done | `reglement.ts`, `creation-commande-marketplace.service.ts`, `acompte-marketplace.service.ts` |
| Encaissement et comptabilité par expédition | Done | `livraisons.service.ts` |
| Choix checkout et redirection vers le suivi | Done | `ReglementCommande.tsx`, `MarketplaceCheckout.tsx`, `MarketplacePayment.tsx` |
| Lisibilité vendeur et administration | Done | `commandes.ts`, `SellerWorkspace.tsx`, type API admin |

## Deviations

- L’expédition en agence refuse ce mode et continue d’exiger le paiement complet en ligne.
- Les services sont ventilés au prorata des produits et figés par expédition.

## Tests

- Jest backend : 51/51 tests ciblés passés.
- Playwright du paiement total à la livraison : passé sur le build de production.
- Prisma validate/generate, builds backend/website, typechecks website/admin : passés.

## Not done

- Aucun déploiement ni migration de production n’a été exécuté.

## Notes for the reviewer

- Déployer la migration avant l’API, puis la vitrine et l’admin.
- Les webhooks KratosPay ne sont pas appelés pour ce mode ; les paiements Mobile Money à la porte existants restent utilisables par le parcours de livraison.
