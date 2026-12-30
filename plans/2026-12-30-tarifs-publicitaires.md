# Tarifs publicitaires

Le GET existant de /marketplace/publicites/administration renvoie les réglages Prisma. Le PUT /marketplace/publicites/administration/reglages accepte les huit propriétés de AdvertisingSettings. Conserver les droits de direction, le formulaire, la gestion des erreurs et la relecture Vue Query. Empêcher l'envoi des valeurs par défaut pendant le chargement.

1. Dans `test/nuxt/marketplace-advertising-workspace.test.ts`, simuler les métadonnées du GET et vérifier le corps exact puis la réouverture des deux packs. Le test doit détecter toute fuite de métadonnées.
2. Dans `app/components/operations/MarketplaceAdvertisingWorkspace/MarketplaceAdvertisingWorkspace.vue`, copier uniquement les champs éditables. Valider avec Vitest et le contrôle TypeScript. Le risque principal est de confondre les données lues et les données modifiables.

Aucune modification du contrat ni des campagnes déjà créées.
