# Publicités marketplace — réalisation

## Résultat

Le parcours publicitaire est disponible de bout en bout : création par un propriétaire ou gestionnaire de boutique, calcul serveur du prix par offre et par jour, paiement Mobile Money via KratosPay, activation automatique après encaissement, affichage conditionnel sur l'accueil et supervision par l'administration.

Les réglages initiaux sont : 1 000 FCFA par offre et par jour, entre 1 et 10 offres par campagne et 12 cartes au maximum sur l'accueil. La direction peut modifier ces valeurs et désactiver le service depuis l'espace Opérations.

## Comportements livrés

- Les vendeurs choisissent un pack Standard (diffusion sur KatiMarket) ou Premium (KatiMarket et réseaux sociaux gérés par l’équipe KatiMarket). La Direction règle séparément leur disponibilité et leur prix journalier.
- Le pack Premium n’automatise pas la publication sur les réseaux sociaux : son affichage dans l’administration rappelle à l’équipe cette prestation à réaliser.
- Le tarif et les limites applicables sont figés dans chaque campagne à sa création.
- Les dates sont des jours civils en heure du Cameroun ; la date de fin est inclusive.
- Une campagne reste en attente jusqu'à la confirmation KratosPay, puis devient automatiquement programmée ou active selon sa date de début.
- Seules les offres publiées, illustrées, disponibles et appartenant à la boutique sont acceptées.
- Une offre ou une boutique devenue invisible n'est jamais réexposée par la publicité.
- L'accueil ne réserve aucun espace lorsqu'aucune publicité n'est active ou lorsque l'API est indisponible.
- La sélection publique tourne quotidiennement entre les campagnes et limite une boutique à deux cartes par lot.
- L'annulation avant le début rembourse intégralement un paiement reçu. Après le début, aucun remboursement vendeur n'est accordé.
- La direction peut suspendre une campagne et choisir un remboursement KatiMarket. Une campagne remboursée ne peut pas être réactivée.
- Les remboursements réutilisent le décaissement KratosPay et son webhook idempotent.

## Fichiers principaux

- Backend : schéma et migration Prisma, module `src/marketplace/publicites/`, intégration dans `paiements.service.ts` et routage des webhooks de décaissement.
- Site vendeur/public : panneau `PublicitesBoutique.tsx`, panneau vendeur, lecture des annonces et section sponsorisée conditionnelle sur l'accueil.
- Administration : `MarketplaceAdvertisingWorkspace.vue`, composable API, types et traductions FR/EN dans la page Opérations.

## Vérifications réalisées

- Schéma Prisma valide.
- Build NestJS réussi.
- 25 tests ciblés réussis pour les règles publicitaires et le tri des candidatures.
- 64 tests de non-régression réussis pour les paiements et leurs DTO.
- Lint ciblé backend réussi.
- Typecheck du site public réussi.
- Build Next.js de production réussi, y compris en mode dégradé lorsque l'API locale est absente.
- Typecheck Vue/Nuxt de l'administration réussi.
- Lint administration réussi avec un avertissement préexistant hors périmètre.
- Contrôle i18n administration réussi.
- Le test Nuxt `operations-page.test.ts` n'a pas exécuté ses assertions : le hook de démarrage a expiré après les tentatives de téléchargement de polices externes, interdites dans l'environnement isolé. Aucun échec fonctionnel du module n'a été rapporté.

## Déploiement

La migration `20261130120000_publicites_marketplace` doit être appliquée avant le déploiement du nouveau backend. Les variables KratosPay déjà utilisées par les paiements de la plateforme restent la configuration requise ; aucune variable publicitaire supplémentaire n'est nécessaire.

## Périmètre différé

Les statistiques d'impressions et de clics ne font pas partie de cette première version. L'administration supervise les campagnes, leurs états et les montants encaissés.
