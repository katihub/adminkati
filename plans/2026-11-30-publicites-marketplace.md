# Publicités marketplace

## Objectif

Permettre à une boutique de payer la mise en avant de 1 à 10 offres publiées, au tarif courant par offre et par jour. Une campagne payée devient automatiquement éligible à sa date de début. La direction configure les limites et le prix, supervise les campagnes, peut les suspendre et déclencher le remboursement prévu par la politique validée.

## Hypothèses retenues

- Une publicité cible une `Offre`, pas la fiche produit seule.
- La date de fin est inclusive et calculée côté serveur à partir de la date de début et du nombre de jours.
- Le tarif et les limites sont copiés dans la campagne à sa création ; les changements futurs ne sont pas rétroactifs.
- Le paiement est un encaissement KratosPay distinct d'une commande, mais utilise le même journal, la consultation UUID et le webhook idempotent.
- Annulation avant le début : remboursement intégral sur le numéro ayant payé. Après le début : aucun remboursement, sauf suspension décidée par KatiMarket.
- L'accueil affiche au plus la limite configurée, avec rotation aléatoire et au plus deux offres d'une même boutique dans un lot.

## Réutilisation

- `BackendKati/src/paiements/paiements.service.ts` pour l'initiation, la reprise UUID et l'application idempotente d'un encaissement.
- `BackendKati/src/marketplace/finance/decaissements.service.ts` pour les remboursements KratosPay.
- `BackendKati/src/vendeurs/acces-boutique.ts` pour vérifier l'appartenance et les rôles vendeur.
- `websitekati/src/components/marketplace/ProductCard.tsx` et `ProductCarouselAccueil` pour l'affichage public.
- `adminkati/app/pages/operations.vue`, TanStack Query et `useApiWrite` pour l'espace de supervision.

## Contrats à créer

- `GET /marketplace/publicites/actives` public : offres sponsorisées actuellement éligibles.
- `GET /marketplace/publicites/reglages` vendeur : prix, limites et disponibilité du service.
- `GET /marketplace/boutiques/:boutiqueId/publicites` vendeur : campagnes de la boutique et offres éligibles.
- `POST /marketplace/boutiques/:boutiqueId/publicites` vendeur : `{ offreIds, dateDebut, nombreJours }` ; le serveur calcule fin et total.
- `POST /paiements/publicites/:campagneId/direct` vendeur : `{ telephone, operateur? }` ; le montant vient de la campagne.
- `POST /marketplace/boutiques/:boutiqueId/publicites/:id/annulation` vendeur.
- `GET /marketplace/publicites/administration` équipe : réglages, indicateurs et campagnes.
- `PUT /marketplace/publicites/administration/reglages` direction : prix, minimum, maximum, capacité et activation.
- `POST /marketplace/publicites/administration/:id/suspension` direction : motif et remboursement si la campagne avait commencé.
- `POST /marketplace/publicites/administration/:id/reactivation` direction, seulement si aucun remboursement n'a été engagé.

## États

- Campagne : `en_attente_paiement`, `programmee`, `suspendue`, `annulee`, `remboursee`; `active` et `terminee` sont calculés depuis les dates pour résister aux arrêts de l'API.
- Paiement : les états existants KratosPay restent la source de vérité.
- Interface : chargement, erreur relançable, liste vide et action en cours sont distincts sur les écrans vendeur et admin.
- Accueil : absence ou erreur de l'endpoint produit exactement aucun espace publicitaire.

## Travaux

1. **Persistance et invariants.** Ajouter enums, réglages, campagne, liaison offres, remboursement et relations de paiement dans `BackendKati/prisma/schema.prisma`, plus une migration SQL sous `BackendKati/prisma/migrations/`. Terminé quand Prisma valide et que la base peut représenter prix figé, dates, paiement et remboursement sans ambiguïté.
2. **Service métier et routes.** Créer `BackendKati/src/marketplace/publicites/` et le raccorder à `marketplace.module.ts`. Valider dates, limites, propriété, publication, image et stock au serveur. Terminé quand les tests refusent une offre étrangère/inéligible, calculent le total et exposent uniquement les campagnes payées en cours.
3. **Paiement et remboursement.** Étendre `paiements.dto.ts`, `paiements.controller.ts` et `paiements.service.ts` pour la cible campagne ; raccorder le webhook et la reprise UUID. Raccorder les remboursements au service de décaissement. Terminé quand paiement dupliqué, webhook dupliqué, annulation avant début et suspension admin sont idempotents.
4. **Espace vendeur.** Ajouter un panneau Publicités dans `websitekati/src/components/marketplace/SellerWorkspace.tsx` et un composant dédié sous `websitekati/src/components/marketplace/vendeur/`. Terminé quand propriétaire/gestionnaire sélectionne 1..N offres, voit le total serveur, paie et suit les états ; les autres rôles ne peuvent pas engager la dépense.
5. **Accueil public.** Ajouter la lecture dans `websitekati/src/lib/marketplace-data.ts` et une section conditionnelle dans `MarketplaceHome.tsx`. Terminé quand aucune campagne ne laisse aucun vide et que les cartes présentes portent le libellé « Sponsorisé ».
6. **Administration.** Ajouter types, composable et workspace dans `adminkati/app/`, raccorder l'onglet d'opérations et les traductions FR/EN. Terminé quand la direction règle prix/limites, suspend/réactive, et que gestionnaire peut consulter sans modifier les paramètres financiers.
7. **Vérification.** Exécuter tests ciblés backend, tests Nuxt, typecheck/build des trois dépôts et documenter les résultats réels dans le walkthrough.

## Tests utiles

- Calcul `prix × offres × jours`, bornes configurées, date passée et durée invalide.
- Autorisation inter-boutiques et rôle vendeur sans droit financier.
- Tarif figé malgré modification admin.
- Paiement réussi/attente/refus, webhook rejoué, reprise UUID.
- Annulation avant/après début et suspension avec remboursement.
- Offre suspendue ou en rupture retirée de l'accueil.
- Section publique absente quand la liste est vide.

## Risques

- Une migration incomplète du journal de paiement ferait recevoir l'argent sans activer la campagne ; le test d'application transactionnelle doit arriver avant l'UI.
- Un remboursement à issue inconnue ne doit jamais être relancé automatiquement ; il reste à rapprocher.
- Les dates calendaires doivent être normalisées en `Africa/Douala` pour éviter un jour de décalage.

## Questions ouvertes

- Les impressions et clics ne sont pas requis dans la première livraison fonctionnelle ; l'administration supervise les campagnes et montants. Les analytics peuvent être ajoutées sans changer le contrat de facturation.
