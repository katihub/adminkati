# Revue des tarifs publicitaires

## Verdict

Le formulaire respecte les huit champs du contrat. Les droits de direction et la validation stricte côté API sont conservés.

## Plan fidelity

| Plan item | Verdict | Evidence |
| --- | --- | --- |
| Filtrer les métadonnées | Conforme | Le test Nuxt échouait avant correction et passe après correction. |
| Conserver les deux tarifs | Conforme | Après suppression du cache et réouverture, les valeurs sont 1 250 et 3 200 FCFA. |

Les dix tests des règles publicitaires passent. Le contrôle du service utilise un stockage simulé. La persistance en production reste hors du périmètre de ce test.
