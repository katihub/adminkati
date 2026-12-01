# Incident de chargement de l'administration — intégrité SRI

## Question

Pourquoi l'administration renvoie-t-elle une erreur de module dynamique et reste-t-elle inutilisable alors que le runtime Nuxt répond ?

## Méthode

- Lecture du journal runtime Coolify exporté le 1er décembre 2026.
- Classement des réponses par niveau et statut HTTP.
- Vérification des requêtes vers la connexion, les bundles Nuxt et l'API d'authentification.
- Comparaison avec les erreurs de console du navigateur et la configuration `nuxt-security`.

Le contrôle n'a pas examiné le contenu du cache du navigateur, le conteneur de production ni les octets du bundle servis directement par l'origine Coolify.

## Constats

Le runtime ne présente ni crash, ni arrêt, ni erreur serveur sur le parcours de connexion :

- `GET /fr/connexion` répond `200` ;
- `GET /_nuxt/Cqim7K1_.js` répond `200` en 1,224 seconde ;
- `POST /api/auth/login` répond `200` en 989 millisecondes ;
- les autres chunks observés répondent également `200`.

Les 97 entrées de niveau `error` sont toutes des réponses `429 Too Many Requests` à un scanner automatisé qui cherche des fichiers tels que `.git`, `bitrix`, `config` ou `schema.prisma`. Elles ne correspondent pas au parcours administrateur.

Lors du chargement observé à 01:26 UTC, la page et les images sont redemandées, mais aucun bundle JavaScript ne l'est. Le navigateur réutilise donc une ressource locale. La console indique ensuite que son SHA-384 calculé ne correspond pas à l'attribut `integrity`, puis bloque cette ressource. Les erreurs `NUXT_E1005` et d'hydratation arrivent après ce blocage.

`nuxt-security` active SRI par défaut. Ce mécanisme transforme un décalage entre le HTML courant et un bundle mis en cache en panne totale de l'interface, alors que les fichiers Nuxt portent déjà un identifiant de contenu dans leur nom.

## Décision

Désactiver seulement SRI avec `security.sri: false`. Les protections CSP, CSRF, XSS et les autres en-têtes de sécurité restent actives.

## Vérification attendue

Après reconstruction et redéploiement, le HTML ne doit plus contenir d'attribut `integrity` sur les bundles Nuxt. La route `/fr/connexion` doit s'hydrater sans blocage SRI et la soumission doit continuer à appeler `/api/auth/login`.
