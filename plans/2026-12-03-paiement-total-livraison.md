# Paiement total à la livraison

## Objectif

Ajouter un troisième choix de règlement permettant de confirmer une commande sans avance monétaire et d’encaisser la totalité restante lors de chaque livraison ou retrait.

## Réutilisation

- Le calcul `calculerReglement`, la confirmation atomique des commandes et les encaissements à la porte existants.
- Le composant `ReglementCommande` et l’estimation frontend existante.
- Les contrôles qui imposent déjà le paiement complet pour l’expédition en agence.

## Contrat et états

- Nouveau mode API `livraison`, distinct de `acompte` et `complet`.
- Il est indisponible si une sous-commande utilise l’expédition en agence.
- `aPayerMaintenantFcfa` vaut 0 ; produits, frais et services, diminués des KATI, sont ventilés sur les expéditions et encaissés à la remise.
- La commande est confirmée immédiatement, son stock est engagé et son statut de paiement reste `en_attente` jusqu’au dernier encaissement.
- Les clients sans compte sont dirigés vers le suivi plutôt que vers une demande Mobile Money immédiate.

## Tâches

1. Ajouter des tests backend dans `reglement.spec.ts`, `creation-commande-marketplace.service.spec.ts` et `livraisons-encaissement.spec.ts` couvrant zéro avance, services ventilés, agence refusée et paiement final. Terminé lorsque ces tests échouent avec les deux modes actuels.
2. Ajouter la valeur Prisma, la migration et la ventilation des services par expédition. Terminé lorsque la création confirme la commande et que les écritures à la porte séparent produits, frais et services.
3. Étendre `websitekati/src/lib/reglement.ts`, `ReglementCommande.tsx` et `MarketplaceCheckout.tsx` avec le nouveau choix et la redirection vers le suivi. Terminé lorsque le récapitulatif affiche 0 maintenant et le total dû à la livraison.
4. Adapter les projections et libellés de paiement nécessaires afin que client, vendeur et administration voient explicitement « paiement à la livraison ». Terminé lorsque les détails de commande restent cohérents avant et après encaissement.

## Tests

- Jest backend sur calcul, création, confirmation et encaissement espèces/Mobile Money.
- Tests Node et Playwright du checkout.
- Prisma generate, lint, typecheck et builds.

## Risques et hypothèses

- Les services sont répartis au prorata des produits entre les expéditions ; cette allocation est figée en base pour une comptabilité exacte.
- Le paiement à la livraison reste compatible avec les KATI : les KATI réduisent le montant encaissé, sans créer d’avance Mobile Money.
- Aucun paiement à la livraison n’est autorisé pour l’agence, car personne de KatiMarket n’y encaisse ni ne prouve le paiement.
