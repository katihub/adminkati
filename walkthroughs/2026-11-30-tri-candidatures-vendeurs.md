# Tri des candidatures vendeur — réalisation

## Résultat

Les candidatures vendeur sont maintenant renvoyées du dossier le plus récent au plus ancien par l'API. L'interface d'administration hérite de ce tri sans changement visuel ni tri local fragile.

- L'onglet « Sans pièce » trie par date de création décroissante.
- L'onglet « À traiter » trie d'abord par dernière soumission décroissante, place les valeurs absentes à la fin, puis utilise la date de création décroissante comme départage stable.
- Les compteurs, la recherche et la pagination ne changent pas.

## Vérification

Le test ciblé `suivi-candidatures.spec.ts` a été adapté avant le changement de code et passe dans la suite combinée : 25 tests réussis avec les règles publicitaires.
