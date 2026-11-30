# Tri des candidatures vendeur

## Objectif

Afficher les candidatures vendeur du dossier le plus récent au plus ancien dans tous les onglets de la file d'administration.

## Travaux

1. Modifier `BackendKati/src/vendeurs/onglets-candidatures.ts` afin que chaque onglet trie d'abord par la date pertinente décroissante, avec `creeLe desc` comme départage stable. Terminé quand « Sans pièce » montre la dernière inscription en premier et « À traiter » la dernière soumission en premier.
2. Adapter `BackendKati/src/vendeurs/suivi-candidatures.spec.ts` avant le code pour verrouiller ce comportement. Terminé quand le test échoue avec le tri ascendant actuel puis passe avec le tri descendant.
3. Exécuter le test ciblé et vérifier que la pagination backend conserve ce tri ; aucune modification visuelle admin n'est requise.

## Risques et états

- Les dossiers sans `derniereSoumissionLe` restent après ceux qui ont une soumission dans l'onglet « À traiter ».
- La recherche et les compteurs ne changent pas ; seul l'ordre paginé change.

## Questions ouvertes

Aucune : la demande fixe explicitement l'ordre décroissant.
