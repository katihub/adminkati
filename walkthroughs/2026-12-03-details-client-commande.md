# Walkthrough — détails du client dans une commande

## Résultat

La fiche détaillée d’une commande affiche maintenant les informations personnelles disponibles du client pour les rôles autorisés :

- nom ou raison sociale ;
- adresse e-mail, avec lien direct `mailto:` ;
- téléphone du profil, avec appel direct ;
- adresse et téléphone de livraison figés sur la commande.

Le panneau ne bascule plus vers « Détails client indisponibles » lorsqu’un nom manque mais qu’un e-mail, un téléphone ou une adresse de livraison existe.

## Chaîne de données

1. L’API charge d’abord la commande et applique les contrôles d’identité et de rôle existants.
2. Pour la direction, l’administration ou le comptoir, elle charge ensuite le compte client et son profil.
3. La projection détaillée expose `clientNom`, `clientCourriel` et `clientTelephone` uniquement à ces rôles.
4. L’administration rend chaque champ disponible indépendamment des autres.

## Confidentialité vérifiée

- Le rôle préparation ne reçoit ni nom de profil, ni e-mail, ni téléphone personnel.
- Les coordonnées logistiques figées restent disponibles selon les règles existantes.
- La lecture par un client reste limitée à sa propre commande et n’expose aucun identifiant interne.

## Vérifications exécutées

- Backend : `commandes.service.spec.ts` — 66 tests réussis.
- Backend : compilation Nest réussie.
- Backend : ESLint ciblé sur les trois fichiers modifiés réussi.
- Administration : `orders-detail-workspace.test.ts` — 17 tests réussis.
- Administration : typecheck Nuxt réussi.
- Administration : lint réussi avec un avertissement préexistant dans `categorie-schema.test.ts`.
- Administration : contrôle des traductions réussi.
- Administration : format ciblé réussi.

Le plugin navigateur n’était pas disponible dans cette session. Conformément aux règles du dépôt administration, la validation rendue a été effectuée avec les tests de composants Nuxt plutôt qu’avec une suite e2e.

## Dette préexistante observée

Le lint complet du backend reste bloqué par quatre erreurs sans rapport avec ce changement dans `src/assistant/ia/controles.ts`, `src/marketplace/livraisons/kati-express-suggestion.ts` et `src/marketplace/publication-directe.spec.ts`. Le lint ciblé des fichiers de cette intervention est propre.
