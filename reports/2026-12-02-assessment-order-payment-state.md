# Assessment — état actuel des commandes et paiements

**Date :** 2026-12-02  
**Question :** Après les phases 1 à 5, les commandes et paiements sont-ils cohérents pour l'admin, les vendeurs, les clients connectés et les invités, et quels défauts restent ?  
**Conclusion :** Le parcours applicatif est cohérent et la matrice fonctionnelle demandée est couverte par les tests automatisés. La réconciliation est maintenant durable, idempotente et compatible avec plusieurs instances au niveau du contrat SQL. Les risques restants concernent surtout la preuve en environnement réel, l'observabilité et le cas où KratosPay ne fournit ni UUID ni webhook.

## Méthode et périmètre

Le contrôle a porté sur le schéma Prisma, les services de commande classique et marketplace, la création et l'application des paiements KratosPay, les webhooks, la reprise par UUID, l'expiration des commandes, les projections admin/vendeur/client et les composants admin concernés. Les suites existantes ont été complétées puis exécutées ensemble.

N'ont pas été examinés directement : les commandes présentes dans la base de production, une exécution réelle contre l'API KratosPay de production, ni la concurrence de deux conteneurs connectés à un PostgreSQL réel. Le rapport décrit donc l'état du code et de ses tests, pas un audit des données déjà stockées en production.

## Résultats par scénario

| Scénario | État | Preuve principale |
| --- | --- | --- |
| Commande classique | Couvert | suites `commandes.service` et `paiements.service` |
| Marketplace, une boutique | Couvert | création marketplace et acompte marketplace |
| Marketplace, plusieurs boutiques | Couvert | planification d'une sous-commande par boutique et règlement |
| Client connecté | Couvert | contrôle de propriété client dans les paiements |
| Client sans compte | Couvert | jeton de suivi invité et reprise de paiement |
| Paiement complet réussi | Couvert | application idempotente du succès à la commande |
| Acompte réussi avec solde restant | Couvert | calcul de l'exigible et conservation du solde |
| Refus | Couvert | statut final échoué et message public sûr |
| Annulation | Couvert | projection publique `CANCELLED` et commande fermée |
| Solde insuffisant | Couvert | contrat KratosPay 422 et message public dédié |
| Attente puis succès | Couvert | reprise durable par UUID puis application du succès |
| Webhook reçu deux fois | Couvert | deuxième application sans double encaissement |
| Coupure réseau après envoi | Couvert | état indéterminé conservé en attente |
| Récupération par UUID | Couvert | consultation KratosPay et rapprochement |
| Expiration après 24 heures | Couvert | annulation, restitution des réservations et protection d'un paiement en vol |
| Séparation stricte entre vendeurs | Couvert | filtrage boutique, refus d'une autre boutique et absence de données PSP brutes |

## Ce qui est maintenant solide

### Les détails de commande sont projetés selon le bon périmètre

Les produits, quantités, montants et résumé de paiement sont disponibles dans les lectures destinées à l'admin, au propriétaire de la boutique et au client. Les données sensibles de la passerelle restent côté serveur : le numéro est masqué et le payload brut KratosPay n'est pas exposé.

### La reprise survit aux redémarrages et aux instances multiples

La table de paiements porte `derniere_verification_le`, `prochaine_verification_le` et `tentatives_verification`. La tâche ne dépend donc plus de mémoire locale. Une requête CTE sélectionne au maximum 50 lignes dues avec `FOR UPDATE SKIP LOCKED`, les marque avant l'appel réseau, puis chaque issue finale ou temporaire est persistée.

### Les webhooks restent prioritaires et idempotents

Le traitement d'un webhook ne consulte pas l'état courant des interrupteurs Orange/MTN. Une transaction lancée avant une désactivation peut donc encore se terminer. La mise à jour conditionnelle empêche aussi une consultation lente de remettre en attente une ligne déjà résolue par webhook.

### L'expiration ne coupe pas un paiement récent en plein vol

La commande marketplace impayée expire après 24 heures, mais la tâche protège une demande de paiement encore active dans sa fenêtre de traitement. L'annulation remet les ressources réservées dans leur état attendu.

## Défauts ou risques restants

### 1. La concurrence n'est pas encore prouvée par un test PostgreSQL d'intégration

La forme SQL atomique est correcte et vérifiée dans les tests, mais deux workers réels n'ont pas été lancés simultanément sur une même base pendant cette recette. Un test d'intégration PostgreSQL avec deux connexions reste recommandé avant d'augmenter fortement le nombre de réplicas.

### 2. Une transaction sans UUID et sans webhook n'est pas consultable

Si la coupure intervient après l'envoi à KratosPay mais avant la réception de son UUID, et que KratosPay n'envoie ensuite aucun webhook, le serveur ne possède pas de clé de consultation par UUID. La tentative finit correctement en `UNRECOVERABLE`, mais une recherche automatique n'est pas possible avec le contrat actuel. Une future consultation par clé d'idempotence, si KratosPay l'offre, supprimerait ce dernier angle mort.

### 3. L'état irrécupérable n'émet pas encore d'alerte proactive

La direction peut voir `UNRECOVERABLE`, le compteur et les dates dans l'interface, mais aucun e-mail ou notification critique n'est émis automatiquement. Il faut donc surveiller l'onglet des échecs ou ajouter une alerte d'exploitation.

### 4. La recette réelle KratosPay reste à effectuer

Les formes officielles de succès, refus, solde insuffisant, attente et webhook sont couvertes par mocks de contrat. Cela ne remplace pas une transaction de faible montant en production avec vérification du webhook, du UUID et du statut final de commande.

### 5. Avertissement technique admin existant

Le build et le typecheck passent, mais Nuxt signale toujours un import dupliqué `useKatiMutations` entre deux composables. Cet avertissement est antérieur et sans rapport avec la commande ; il mérite toutefois un nettoyage séparé pour éviter qu'un mauvais composable soit sélectionné implicitement.

## Recommandations

1. Déployer la migration et le backend dans le même déploiement, puis vérifier que les trois nouvelles colonnes et l'index existent.
2. Réaliser une petite transaction Orange puis MTN en production et conserver les UUID, identifiants de requête et horaires de webhook.
3. Lancer un test de concurrence PostgreSQL avec deux instances de `reprendre()` sur les mêmes lignes dues.
4. Ajouter une alerte direction lorsqu'une transaction passe à `UNRECOVERABLE`.
5. Demander à KratosPay une consultation par `idempotency_key` pour couvrir le cas rare sans UUID.

## Vérifications exécutées

- Backend : 11 suites ciblées, 209 tests réussis.
- Backend : génération/validation Prisma, lint ciblé et build réussis.
- Admin : 4 tests KratosPay réussis, typecheck et build de production réussis.
- Admin : `git diff --check` sans erreur.
- Vitrine : typecheck et 68 tests réussis lors des phases précédentes ; aucun changement vitrine dans cette phase.

