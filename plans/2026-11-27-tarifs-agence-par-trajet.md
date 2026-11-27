# Tarifs d’expédition en agence par trajet

## Objectif

Remplacer le taux d’agence global de 10 % par une grille directionnelle administrable `ville de départ → ville d’arrivée`. Lorsqu’un client choisit l’expédition en agence, chaque sous-commande utilise la ville canonique de sa boutique comme départ, la ville canonique choisie par le client comme arrivée, et le pourcentage actif du trajet. Le serveur reste l’autorité du calcul et fige le trajet, le taux et le montant dans la commande.

## Hypothèses retenues

- Un trajet est directionnel : Douala → Kribi et Kribi → Douala sont deux tarifs distincts.
- Le départ est déterminé par la ville de la boutique et présenté au client comme un choix verrouillé ; le client sélectionne explicitement la ville d’arrivée dans la liste officielle.
- Le pourcentage s’applique au total produits de la sous-commande expédiée en agence, jamais aux produits d’une autre boutique ou d’un autre mode.
- Le montant est arrondi au FCFA supérieur : `ceil(totalSousCommande × tauxBps / 10_000)`.
- Un trajet absent ou inactif rend le mode agence indisponible ; aucun taux de secours n’est appliqué.
- Le paiement complet déjà imposé pour l’agence reste inchangé.
- Le nom de l’agence de voyage reste une information libre complémentaire, distincte des villes du trajet.
- Les commandes historiques conservent leurs données et restent lisibles ; la migration n’essaie pas de reconstruire un trajet sur les anciennes commandes.

## Réutilisation

- Les villes proviennent de `LocaliteVille` et des endpoints existants `GET /marketplace/localites` et `GET /marketplace/localites/administration`.
- L’autorisation direction/gestionnaire, les DTO validés, le journal d’audit et les opérations CRUD reprennent la forme de `BackendKati/src/marketplace/livraisons/tarifs-livraison.ts`.
- L’écran admin réutilise `DeliveryFeesWorkspace.vue`, TanStack Query, `useApiFetch`, `useApiWrite`, `Dialog`, `NativeSelect`, `Input`, `Badge`, `Button`, `AlertDialog`, `ApiErrorCard` et `EmptyStateCard`.
- Le checkout réutilise le chargement parallèle des localités/tarifs, le regroupement par boutique et le contrôle optimiste `fraisLivraisonAttendusFcfa` de `MarketplaceCheckout.tsx`.
- La création de commande conserve `planifierCommandeMarketplace` comme fonction pure d’autorité et `CreationCommandeMarketplaceService.planifier` comme frontière de lecture transactionnelle.

## Contrats de données

### Nouveau modèle serveur

`TarifAgenceTrajet` :

- `id: UUID`
- `villeDepartId: UUID` → `LocaliteVille`
- `villeArriveeId: UUID` → `LocaliteVille`
- `tauxBps: Int` compris entre 0 et 10 000
- `actif: Boolean`
- `creeLe`, `modifieLe`
- unicité sur `(villeDepartId, villeArriveeId)` et interdiction applicative d’un trajet d’une ville vers elle-même.

`SousCommandeMarketplace` reçoit des captures nullables pour les seules nouvelles sous-commandes agence : identifiant du tarif, noms et identifiants des villes de départ/arrivée, et `tauxAgenceBps`. Le montant demeure dans `fraisLivraisonFcfa` et dans l’expédition existante.

### Nouveaux endpoints

- `GET /marketplace/livraison/tarifs-agence` — public, retourne uniquement les trajets actifs dont les deux villes sont actives.
- `GET /marketplace/livraison/tarifs-agence/administration` — direction/gestionnaire, inclut les trajets inactifs.
- `POST /marketplace/livraison/tarifs-agence` avec `{ villeDepartId, villeArriveeId, tauxBps }`.
- `PATCH /marketplace/livraison/tarifs-agence/:id` avec `{ tauxBps?, actif? }`.
- `DELETE /marketplace/livraison/tarifs-agence/:id` uniquement si aucune commande ne le référence ; dans le parcours normal l’administration désactive un trajet pour préserver l’historique.

Réponse commune : `{ id, villeDepart: { id, nom }, villeArrivee: { id, nom }, tauxBps, actif, creeLe, modifieLe }`.

### Commande et devis

`LivraisonBoutiqueDto` ajoute, lorsque `mode === "agence"` :

```ts
villeDepartId: string
villeArriveeId: string
noteAgence?: string
```

`AdresseLivraisonMarketplaceDto` ajoute `villeId?: string`, obligatoire dès qu’au moins un groupe choisit l’agence. Le serveur vérifie que `villeArriveeId === adresse.villeId`, que le nom officiel correspond à `adresse.ville`, que `villeDepartId` correspond à la ville canonique de la boutique, et qu’un tarif actif existe pour la paire.

Les mêmes champs traversent l’acceptation de devis et le choix de livraison d’un plan en plusieurs fois ; aucun appel interne ne doit recréer l’ancien taux de 10 %.

## États asynchrones

- **Administration — chargement :** squelette existant pendant le chargement conjoint des villes et trajets.
- **Administration — vide :** message expliquant qu’aucun trajet agence n’est paramétré, avec action de création.
- **Administration — erreur :** `ApiErrorCard` et nouvelle tentative des deux requêtes.
- **Administration — partiel :** ville ou trajet inactif clairement badgé ; impossible de créer un trajet avec une ville inactive.
- **Checkout — chargement :** le choix agence reste indisponible jusqu’à réception des villes et tarifs.
- **Checkout — vide/indisponible :** message explicite « Aucun tarif actif de X vers Y » ; jamais « offert ».
- **Checkout — erreur :** erreur dédiée avec bouton de rechargement, sans permettre la validation.
- **Checkout — changement :** changer la ville d’arrivée recalcule tous les groupes agence et réinitialise toute sélection devenue invalide.

## Phases d’implémentation

### 1. Fixer le comportement par des tests serveur

**Ce qui change :** remplacer les scénarios du taux global par des cas de trajet : calcul par sous-commande, deux boutiques/deux départs, trajet manquant, trajet inactif non fourni, villes incohérentes, arrondi, exclusion des groupes retrait/domicile et comparaison des frais attendus.

**Où :**

- `BackendKati/src/marketplace/commandes/planifier-commande.spec.ts`
- nouveau `BackendKati/src/marketplace/livraisons/tarifs-agence.spec.ts`
- tests ciblés de `BackendKati/src/marketplace/commandes/creation-commande-marketplace.service.spec.ts` si présents, sinon le spec de service le plus proche.

**Terminé quand :** les nouveaux tests échouent pour l’absence de modèle/service et prouvent notamment que 100 000 FCFA sur Douala → Kribi à 5 % donnent 5 000 FCFA, sans facturer les produits hors agence.

### 2. Ajouter le modèle persistant et l’API administrable

**Ce qui change :** ajouter le modèle relationnel, les captures de commande, la migration SQL, le CRUD sécurisé, le filtrage public et les événements de journal. Les suppressions référencées sont refusées avec un conflit ; la désactivation reste possible.

**Où :**

- `BackendKati/prisma/schema.prisma`
- `BackendKati/prisma/migrations/20261127*_tarifs_agence_par_trajet/migration.sql`
- nouveau `BackendKati/src/marketplace/livraisons/tarifs-agence.ts`
- `BackendKati/src/marketplace/marketplace.module.ts`

**Terminé quand :** `pnpm prisma:generer`, les tests du service CRUD et `pnpm build` passent ; les doublons, villes identiques, villes absentes/inactives et taux hors bornes sont refusés.

### 3. Rendre le calcul serveur autoritaire par trajet

**Ce qui change :** enrichir les DTO, charger en transaction les villes et tarifs nécessaires, valider départ/arrivée contre boutique et adresse, calculer chaque groupe agence avec son taux, supprimer la branche globale `Math.ceil(totalProduitsFcfa / 10)`, puis figer les captures dans la sous-commande et l’adresse d’expédition.

**Où :**

- `BackendKati/src/marketplace/commandes/commande-marketplace.dto.ts`
- `BackendKati/src/marketplace/commandes/planifier-commande.ts`
- `BackendKati/src/marketplace/commandes/creation-commande-marketplace.service.ts`
- `BackendKati/src/marketplace/devis/devis.service.ts` et ses DTO/tests
- `BackendKati/src/marketplace/echelonnement/plans-echelonnement.service.ts` et ses DTO/tests

**Terminé quand :** les tests de planification passent pour un panier multi-boutiques/multi-villes, le serveur retourne 409 si le tarif change entre affichage et validation, et une nouvelle commande agence contient le snapshot exact du trajet et du taux.

### 4. Exposer une interface d’administration dédiée

**Ce qui change :** ajouter types, clés de requête, composable CRUD et une section dédiée « Tarifs agence par trajet » dans l’espace des tarifs. Le formulaire propose deux listes de villes, exclut la même ville et convertit le pourcentage affiché en `tauxBps`. La liste affiche départ, arrivée, pourcentage, statut et actions modifier/activer/désactiver/supprimer.

**Où :**

- nouveau `adminkati/app/types/api/agency-route-fees.ts`
- nouveau `adminkati/app/composables/useAgencyRouteFees.ts`
- `adminkati/app/utils/api-query-keys.ts`
- nouveau `adminkati/app/components/operations/AgencyRouteFeesWorkspace/AgencyRouteFeesWorkspace.vue`
- `adminkati/app/components/operations/DeliveryFeesWorkspace.vue` ou `adminkati/app/pages/operations.vue` pour la navigation dédiée, selon la composition la plus légère.
- `adminkati/i18n/locales/operations/fr.json`
- `adminkati/i18n/locales/operations/en.json`
- `adminkati/i18n/locales/common/fr.json` et `en.json` uniquement si une nouvelle entrée de navigation globale est créée.
- nouveau `adminkati/test/nuxt/agency-route-fees-workspace.test.ts`

**Terminé quand :** les tests de composant couvrent création, validation départ ≠ arrivée, modification, désactivation, état vide et erreur ; `bun run i18n:check`, `bun run typecheck` et le test ciblé passent.

### 5. Mettre à jour le checkout et les parcours dérivés

**Ce qui change :** typer et charger la grille de trajets, associer la ville texte de chaque boutique à une ville canonique, rendre le départ visible et verrouillé, rendre l’arrivée explicitement sélectionnable, calculer le montant par groupe, transmettre les deux identifiants, et empêcher la commande si la boutique n’a pas de ville canonique ou si le trajet manque. Mettre les mêmes sélecteurs et contrats dans les devis et paiements en plusieurs fois.

**Où :**

- `websitekati/src/lib/marketplace-checkout.ts`
- nouveau ou existant utilitaire de tarifs sous `websitekati/src/lib/`
- `websitekati/src/components/marketplace/checkout/MarketplaceCheckout.tsx`
- `websitekati/src/components/marketplace/checkout/checkout.module.css`
- `websitekati/src/app/compte/devis/[reference]/DetailDevis.tsx`
- `websitekati/src/components/marketplace/plusieurs-fois/ChoixLivraisonPlan.tsx`
- `websitekati/src/lib/paiement-plusieurs-fois.ts`
- textes publics qui annoncent encore le taux fixe dans `websitekati/src/components/marketplace/MarketplaceProductDetail.tsx` et `websitekati/src/app/services/page.tsx`.

**Terminé quand :** le client voit « Douala → Kribi · 5 % · 5 000 FCFA », ne peut pas sélectionner une origine différente de celle de la boutique, ne peut pas commander un trajet non paramétré, et la requête contient les identifiants affichés.

### 6. Vérifier les contrats de bout en bout et documenter

**Ce qui change :** adapter les fixtures et scénarios existants, ajouter un scénario multi-boutiques, vérifier les textes qui mentionnent encore 10 %, puis produire le walkthrough exigé avec les sorties réellement observées.

**Où :**

- `websitekati/e2e/commande-sans-compte.spec.ts`
- `websitekati/e2e/devis.spec.ts`
- tests API/checkout connexes découverts par `rg "10 %|10%|noteAgence"`.
- `BackendKati/seed/connaissances.json` et `BackendKati/scripts/construire-connaissances.mjs` pour retirer la promesse publique du taux fixe.
- `adminkati/walkthroughs/2026-11-27-tarifs-agence-par-trajet.md`

**Terminé quand :** les tests ciblés des trois dépôts, leurs typechecks/builds et la recherche finale des anciens libellés passent ; le walkthrough liste seulement les commandes effectivement exécutées et leurs résultats.

## Tests nécessaires

- **Fonctionnalité :** calcul exact par paire de villes et par sous-commande, CRUD admin, affichage/requête checkout.
- **Robustesse :** panier avec plusieurs origines, tarif désactivé entre affichage et validation, ville de boutique absente de la liste, arrondi au FCFA, ancienne commande sans snapshot.
- **Sécurité :** le client ne peut ni fournir un faux départ ni un faux taux ; les endpoints d’écriture restent réservés à la direction/gestionnaire ; le serveur ignore tout montant calculé par le navigateur et recalcule depuis la base.
- **Non-régression :** livraison Kati Express/vendeur par quartier, retrait gratuit, paiement complet agence, devis et échelonnement.

## Risques et détection précoce

- **Villes de boutique non canoniques :** les boutiques stockent actuellement `ville` en texte. Faire dès la phase 2 un rapport de correspondance insensible à la casse avec `LocaliteVille`; une boutique non résolue doit rendre l’agence indisponible, jamais contourner la règle.
- **Compatibilité des parcours secondaires :** devis et échelonnement réutilisent les DTO de commande. Leurs tests doivent être adaptés dans la phase 3 avant le frontend.
- **Références historiques :** une suppression physique peut casser l’audit. La FK restrictive et la désactivation doivent être validées avant d’exposer le bouton supprimer.
- **Ancien calcul global :** il apparaît dans les textes, tests, FAQ et scripts de connaissance. La recherche finale doit trouver uniquement les migrations/historiques figés qui ne doivent pas être réécrits.
- **Arrondis multi-boutiques :** calculer puis arrondir chaque sous-commande est la règle retenue ; les tests doivent figer ce choix pour éviter une future répartition ambiguë.

## Questions ouvertes et recommandations

- **Faut-il permettre 0 % ?** Recommandation : oui, un trajet peut être promotionnellement offert, mais l’interface doit afficher « offert (0 %) » et non confondre absence de tarif et gratuité.
- **Faut-il sélectionner une agence dans un référentiel ?** Non dans cet incrément. Conserver `noteAgence` libre ; un catalogue d’agences serait une fonctionnalité distincte.
- **Faut-il normaliser immédiatement toutes les boutiques avec une FK ville ?** Recommandation pour cet incrément : résolution stricte vers `LocaliteVille` et blocage explicite des boutiques non résolues. Ajouter une FK boutique demanderait de modifier l’onboarding et la gestion vendeur au-delà du besoin tarifaire ; elle pourra suivre dans une migration dédiée.
- **Que faire d’une ancienne commande agence à 10 % ?** La laisser intacte. Les nouvelles captures ne sont obligatoires que pour les commandes créées après déploiement.
