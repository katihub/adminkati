# Tarifs publicitaires

## What I built

Le formulaire copie uniquement les huit réglages modifiables et attend leur chargement avant d’autoriser la saisie. Il ignore les demandes d’enregistrement pendant une sauvegarde.

## Plan coverage

| Plan item | Status | Where |
| --- | --- | --- |
| Reproduire la fuite des métadonnées et relire les tarifs | Réalisé | test/nuxt/marketplace-advertising-workspace.test.ts |
| Restreindre la copie aux champs du PUT | Réalisé | app/components/operations/MarketplaceAdvertisingWorkspace/MarketplaceAdvertisingWorkspace.vue |

## Deviations

La vérification utilise des services locaux avec stockage simulé.

## Tests

Avant correction, le test Nuxt détectait quatre propriétés supplémentaires. Le test vérifie le corps exact et les prix après réouverture sans cache. Le validateur Nest reproduit le rejet HTTP 400 de l’ancien corps et accepte le nouveau. Le service vendeur relit les deux tarifs avec Prisma simulé.

## Not done

Aucun déploiement ni changement des tarifs en production.

## Notes for the reviewer

Le tarif est mémorisé à la création de chaque campagne. Les campagnes existantes gardent leur prix.
