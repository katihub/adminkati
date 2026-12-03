# Localités classées alphabétiquement

## Objectif

Présenter toutes les villes puis tous les quartiers dans un ordre alphabétique français stable, dans les réponses publiques et administratives utilisées par l’administration, les vendeurs et les clients.

## Réutilisation

- La source unique `GET /marketplace/localites` et sa variante `/administration`.
- Les sélecteurs existants de la vitrine et de l’espace vendeur.

## Contrat et états

- Le format de réponse ne change pas.
- Les villes sont ordonnées par `nom`, puis les quartiers de chaque ville par `nom`, sans dépendre du champ manuel `ordre`.
- Les listes fusionnées côté vitrine conservent aussi cet ordre lorsque des villes viennent des offres ou des tarifs.

## Tâches

1. Ajouter un test de service dans `BackendKati/src/marketplace/livraisons/localites.spec.ts` qui exige `nom asc` pour les villes et quartiers. Terminé lorsque le test échoue avec l’ordre actuel.
2. Modifier `BackendKati/src/marketplace/livraisons/localites.ts` pour appliquer l’ordre alphabétique aux listes publiques et administratives. Terminé lorsque le test passe.
3. Trier les unions de villes et les quartiers dans `websitekati/src/lib/localites.ts` et leurs consommateurs directs. Terminé lorsque les sélecteurs client et vendeur présentent Douala, Kribi, Yaoundé indépendamment de l’ordre reçu.

## Tests

- Tests Jest du service backend.
- Tests Node des fonctions pures de localités.
- Build et typecheck des trois applications concernées.

## Risques et hypothèses

- Le champ `ordre` reste en base et modifiable pour compatibilité, mais n’influence plus l’affichage demandé.
- Le tri utilise la locale française et ignore les différences de casse et d’accents pour l’affichage.

