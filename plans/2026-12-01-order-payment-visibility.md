# Visibilité des commandes et paiements

## Objectif

Unifier la lecture des commandes classiques et marketplace, puis afficher leurs produits et leur situation de paiement dans les espaces KatiMarket, vendeur et client, sans exposer de données sensibles.

## Réutilisation

- Backend : projections de `commandes.reponse.ts`, lecture marketplace existante et tentatives `PaiementPasserelle`.
- Admin : `OrdersDetailPanel`, `OrdersLinesTable` et `OrdersPaymentStatus`.
- Marketplace : `MesCommandes`, `SuiviMarketplace` et `OrdersPanel` du vendeur.

## Contrat cible

Chaque commande expose `origine` et un résumé `paiement` contenant l'état lisible, les montants dus/reçus/restants, la possibilité de réessayer et une dernière tentative avec téléphone masqué. Le payload brut de la passerelle et le numéro complet ne quittent jamais le backend.

## Phases

### 1. Projection backend unifiée

- **Quoi :** dériver le résumé de paiement, joindre la dernière tentative et adapter les lignes marketplace au détail commun.
- **Où :** `BackendKati/src/commandes/`, `BackendKati/src/marketplace/commandes/`.
- **Terminé quand :** les tests prouvent qu'une commande marketplace renvoie ses produits, son origine et un état `acompte_paye`, `en_cours`, `echoue` ou `paye` cohérent.

### 2. Périmètres admin et vendeur

- **Quoi :** fournir les données complètes à l'admin et uniquement le résumé autorisé au vendeur de la boutique.
- **Où :** `BackendKati/src/commandes/lecture.service.ts`, `BackendKati/src/vendeurs/vendeurs.service.ts`, `adminkati/app/components/orders/`, `websitekati/src/components/marketplace/SellerWorkspace.tsx`.
- **Terminé quand :** l'admin voit les produits et la dernière tentative ; le vendeur voit l'état et les montants de paiement dans sa commande sans numéro complet ni payload PSP.

### 3. Clients connectés et invités

- **Quoi :** orienter une commande marketplace vers son suivi riche et y afficher l'état du paiement avec l'action de reprise lorsque permise.
- **Où :** `websitekati/src/lib/commandes.ts`, `websitekati/src/app/compte/commandes/MesCommandes.tsx`, `websitekati/src/app/marketplace/commande/[reference]/suivi/SuiviMarketplace.tsx`.
- **Terminé quand :** la liste affiche le paiement, utilise la bonne route selon `origine`, et le suivi connecté ou invité explique clairement le montant payé et le solde.

## États asynchrones

Les chargements et erreurs existants sont conservés. Une tentative en cours est affichée sans transformer la commande en commande vide ; une absence de tentative reste distincte d'un échec.

## Tests

- Unitaires backend sur la dérivation du paiement et les projections marketplace.
- Contrats vendeur pour vérifier le périmètre et le masquage.
- Tests composants admin pour les lignes marketplace et le résumé de tentative.
- Tests frontend existants, typecheck et builds des trois applications.

## Risques et hypothèses

- Les anciennes lignes utilisent un identifiant produit numérique, les lignes marketplace un UUID d'offre : l'interface doit accepter une référence textuelle sans lancer une recherche produit invalide.
- `paiement annulé/refusé` décrit la dernière tentative ; la commande reste payable tant qu'elle est soumise et que l'acompte est dû.
- La réconciliation durable (verrous, dates de reprise) reste hors de ces phases 1–3.
