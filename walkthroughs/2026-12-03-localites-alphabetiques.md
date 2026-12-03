## What I built

Les villes et quartiers sont maintenant renvoyés par ordre alphabétique par l’API, puis retriés côté vitrine après toute fusion avec des villes issues des offres, adresses ou plans de livraison.

## Plan coverage

| Plan item | Status | Where |
| :-- | :-- | :-- |
| Trier l’API publique et administrative | Done | `BackendKati/src/marketplace/livraisons/localites.ts` |
| Stabiliser les listes fusionnées côté client et vendeur | Done | `websitekati/src/lib/tri-localites.ts`, checkout, inscription vendeur, devis et paiement échelonné |
| Couvrir le tri | Done | `localites.spec.ts`, `qa/localites.test.mjs` |

## Deviations

- Le champ historique `ordre` reste en base pour compatibilité, mais n’influence plus l’affichage.

## Tests

- Jest backend ciblé : passé.
- Tests Node website : 69/69 passés.
- Typecheck et builds backend/website : passés.

## Not done

- Aucune donnée existante n’a été réécrite : le tri est appliqué à la lecture.

## Notes for the reviewer

- Le tri utilise la collation française côté navigateur afin de traiter correctement accents et nombres.
