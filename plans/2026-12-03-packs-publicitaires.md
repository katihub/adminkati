# Packs publicitaires Standard et Premium

## Objectif

Faire évoluer les campagnes publicitaires existantes vers deux packs facturés par produit et par jour : Standard pour une diffusion sur KatiMarket, Premium pour une diffusion sur KatiMarket et les réseaux sociaux gérés par l’équipe KatiMarket.

## Réutilisation

- Le cycle existant de campagne, paiement KratosPay, programmation, suspension et remboursement.
- `PublicitesBoutique` pour le choix vendeur et `MarketplaceAdvertisingWorkspace` pour la configuration Direction.
- La grille et les formulaires existants, sans créer une seconde route publicitaire.

## Contrat et états

- Ajouter le type persistant `standard | premium` sur chaque campagne ; les campagnes historiques deviennent `standard`.
- Conserver `actif` comme interrupteur général et ajouter, pour chaque pack, un interrupteur et un prix journalier. Le prix Standard réutilise le champ tarifaire historique ; Premium reçoit son propre tarif.
- La création vendeur exige `pack`; le serveur choisit le tarif correspondant, refuse un pack désactivé et fige pack et tarif sur la campagne.
- Les listes vendeur et admin affichent le pack. L’admin identifie clairement qu’une campagne Premium requiert aussi une diffusion sociale.
- Les états chargement, erreur, vide, paiement, suspension et remboursement restent ceux du module actuel.

## Tâches

1. Étendre Prisma, la migration, le DTO, les règles de calcul et leurs tests. Terminé lorsque Standard et Premium utilisent leurs tarifs respectifs et qu’un pack désactivé est refusé.
2. Adapter `PublicitesService` pour persister le pack et exposer les nouveaux réglages sans modifier le cycle de paiement. Terminé lorsque les anciennes campagnes restent Standard et que les projections vendeur/admin contiennent le pack.
3. Ajouter le choix des deux packs dans `websitekati/src/components/marketplace/vendeur/PublicitesBoutique.tsx`, avec description, disponibilité et total recalculé. Terminé lorsque le vendeur voit les deux offres et envoie le pack choisi.
4. Étendre les types, traductions et `MarketplaceAdvertisingWorkspace.vue` pour configurer activation et prix des deux packs, et afficher le pack des campagnes. Terminé lorsque seule la Direction peut enregistrer ces réglages via la route existante.
5. Vérifier Jest, Prisma, typechecks, lint, builds et les interactions rendues avec Playwright/Vitest. Terminé lorsque le choix vendeur et la configuration admin sont couverts.

## Tests

- Jest sur le calcul des tarifs, pack désactivé, persistance et compatibilité Standard.
- Playwright vendeur sur sélection du pack et total.
- Vitest admin sur les champs des deux packs et le payload enregistré.
- Prisma validate/generate, builds et typechecks.

## Risques et hypothèses

- Le tarif reste facturé par produit et par jour pour les deux packs.
- Premium signifie une obligation opérationnelle visible par l’équipe ; cette phase ne publie pas automatiquement sur Meta, TikTok ou un autre réseau.
- Les descriptions fonctionnelles des packs sont fixes pour éviter qu’un réglage admin promette un service non implémenté ; l’admin configure activation et prix.
