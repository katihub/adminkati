# Paiements KratosPay et activation par opérateur

## Résultat livré

- La création des commandes marketplace, leur paiement et les versements échelonnés ne dépendent plus de la clôture juridique.
- KratosPay utilise le contrat HTTP actuel : `POST /transactions`, authentification Bearer, `X-Application-ID`, champs snake_case et consultation `GET /transactions/{uuid}`.
- Notre `trans_id` reste la clé d’idempotence ; l’UUID KratosPay est conservé séparément et sert aux consultations.
- Les webhooks reconnaissent une transaction par la référence interne ou par l’UUID KratosPay.
- Orange Money et MTN MoMo sont activables séparément depuis l’espace opérations. Seule la direction voit et utilise les interrupteurs.
- Le backend refuse toute nouvelle demande sur un opérateur suspendu. Les réponses, consultations et webhooks des transactions déjà engagées restent toujours traités.
- La vitrine n’affiche que les opérateurs actifs sur les paiements classiques, sans compte, marketplace et échelonnés.

## Variables Coolify obligatoires

```dotenv
KRATOSPAY_BASE=https://api.kratospay.com/api/v1
KRATOSPAY_API_KEY=sk_live_xxxxxxxxx
KRATOSPAY_APPLICATION_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
KRATOSPAY_WEBHOOK_SECRET=secret_fourni_par_kratospay_16_caracteres_minimum
KRATOSPAY_WEBHOOK_SIGNATURE_HEADER=x-kratospay-signature
KRATOSPAY_CHEMIN_TRANSACTIONS=/transactions
KRATOSPAY_OPERATEUR_ORANGE=orange_money_cm
KRATOSPAY_OPERATEUR_MTN=mtn_momo_cm
KRATOSPAY_DELAI_MS=45000
```

Pour la recette, utiliser `KRATOSPAY_BASE=https://dev-aggregator-api.kratospay.com/api/v1` et les identifiants de recette correspondants. Ne jamais mélanger une clé live et une base de recette.

Dans KratosPay, le webhook doit pointer vers :

```text
https://api.katimarket.com/v1/paiements/kratospay/notification
```

Le nom de l’en-tête configuré dans KratosPay doit correspondre exactement à `KRATOSPAY_WEBHOOK_SIGNATURE_HEADER`. Le secret doit correspondre à `KRATOSPAY_WEBHOOK_SECRET`.

Les anciennes variables `KRATOSPAY_CLE_PUBLIQUE`, `KRATOSPAY_SECRET_NOTIFICATION`, `KRATOSPAY_ENTETE_SIGNATURE`, `KRATOSPAY_CHEMIN_PAYIN`, `KRATOSPAY_CHEMIN_PAYOUT` et `KRATOSPAY_CHEMIN_STATUT` ne sont plus lues.

## Mise en production

1. Renseigner les variables Coolify sans encore supprimer les anciennes.
2. Déployer le backend. Le démarrage applique la migration `20261127150000_kratospay_uuid_et_operateurs` avant de lancer l’application.
3. Configurer le webhook dans le tableau de bord KratosPay.
4. Vérifier dans Opérations > KratosPay que la certification est prête et que Orange/MTN sont actifs.
5. Déployer l’administration et la vitrine.
6. Effectuer un paiement réel de faible montant par opérateur, vérifier l’UUID, le webhook et le solde de la commande.
7. Supprimer ensuite les anciennes variables Coolify.

La migration initialise Orange et MTN à `actif = true`, ce qui évite de couper les paiements au moment du déploiement.

## Vérification

- Backend : 3 suites ciblées, 65 tests passés.
- Backend : build Nest et validation Prisma passés.
- Administration : typecheck Nuxt passé ; test ciblé, 4 tests passés, dont visibilité Direction et mutation d’un opérateur.
- Vitrine : 67 tests passés, typecheck et lint passés. Deux avertissements de lint préexistants restent hors de ce périmètre.
- Les tests couvrent explicitement le refus d’une nouvelle demande sur un opérateur suspendu et l’achèvement d’un webhook déjà engagé malgré la suspension.

## Phase 4 — Recette sandbox

La recette comporte deux niveaux :

| Scénario | Preuve |
| --- | --- |
| Paiement Orange réussi | contrat local officiel + transaction staging avec numéro déclencheur Orange |
| Paiement MTN réussi | contrat local officiel + transaction staging avec numéro déclencheur MTN |
| Refus client | réponse `failed` locale + transaction staging dédiée |
| Solde insuffisant | réponse officielle HTTP 422 `INSUFFICIENT_BALANCE` locale et staging |
| Transaction en attente | statut `pending` puis consultation staging |
| Webhook reçu deux fois | test d’idempotence : le second appel n’encaisse rien |
| Webhook invalide | signature absente, fausse ou corps altéré refusé en 403 |
| Coupure réseau après envoi | `KratospayIndetermine`, tentative conservée en attente |
| Reprise par UUID | `GET /transactions/{uuid}` et application sur le `trans_id` interne |
| Opérateur désactivé | nouvelle demande refusée ; webhook déjà engagé toujours appliqué |

Variables supplémentaires de recette :

```dotenv
KRATOSPAY_BASE=https://dev-aggregator-api.kratospay.com/api/v1
KRATOSPAY_API_KEY=sk_test_xxxxxxxxx
KRATOSPAY_APPLICATION_ID=xxxxxxxx
RECETTE_KRATOSPAY_CONFIRMER=OUI_SANDBOX
RECETTE_KRATOSPAY_MONTANT=100
RECETTE_KRATOSPAY_DELAI_MAX_MS=120000
RECETTE_KRATOSPAY_ORANGE_SUCCES=numero_declencheur_sandbox
RECETTE_KRATOSPAY_MTN_SUCCES=numero_declencheur_sandbox
RECETTE_KRATOSPAY_REFUS_CLIENT=numero_declencheur_sandbox
RECETTE_KRATOSPAY_SOLDE_INSUFFISANT=numero_declencheur_sandbox
RECETTE_KRATOSPAY_ATTENTE=numero_declencheur_sandbox
```

Commande :

```bash
pnpm recette:kratospay:sandbox
```

Le runner refuse `https://api.kratospay.com`, les clés `sk_live_…`, les numéros incomplets et l’absence de confirmation explicite. Les numéros déclencheurs doivent être demandés à KratosPay pour l’application sandbox : leur documentation publique décrit les résultats et le code `INSUFFICIENT_BALANCE`, mais ne publie pas ces numéros.
