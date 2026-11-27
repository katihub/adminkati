# Walkthrough — Zone médias d’accueil

## Résultat

La page d’accueil comporte désormais une bande visuelle compacte sous les promotions. Elle montre deux médias côte à côte sur desktop et devient une piste horizontale tactile sur mobile. Le composant ne rend aucun titre, paragraphe ou bouton : tout message commercial éventuel appartient exclusivement au fichier image ou GIF.

## Administration

Le gestionnaire existant `Contenu > Bannières` propose un quatrième emplacement, **Zone médias d’accueil**. Il conserve les fonctions déjà éprouvées : création, variante mobile facultative, lien interne, texte alternatif, publication, désactivation, remplacement, suppression et réordonnancement.

Les formats acceptés pour les créations de marque sont maintenant JPEG, PNG, WebP et GIF. Le navigateur filtre ces types, tandis que le backend contrôle la signature réelle, lit les dimensions du canevas GIF et transmet le MIME vérifié au stockage.

## Valeurs par défaut

Tant qu’aucun média actif n’est publié dans le nouvel emplacement, la vitrine réutilise deux créations déjà présentes dans `websitekati/public` : électronique et mode. Dès qu’un média administré est disponible, cette liste administrée remplace entièrement le repli local.

## Contrat et déploiement

- Nouvel emplacement : `media_accueil`.
- Endpoint inchangé : `GET /v1/vitrine/bannieres`.
- Migration idempotente : `20261127090000_media_accueil_gif`.
- Le bucket `branding` autorise désormais `image/gif` en plus des formats existants.

## Vérifications effectuées

- Backend : 157 tests ciblés réussis (DTO, SQL, dimensions, stockage, service et contrôleur) ; compilation Nest réussie.
- Administration : 27 tests ciblés réussis ; `nuxt typecheck` réussi.
- Vitrine : test du composant média réussi ; `tsc --noEmit` réussi.
- Qualité Git : `diff --check` réussi dans les trois dépôts.
- Playwright desktop 1440 × 900 : deux cartes visibles, page et titre corrects, aucun overlay framework.
- Playwright mobile 390 × 844 : deux cartes présentes, glissement horizontal vérifié de 0 à 305 px.

Pendant la recette locale, les seules erreurs console provenaient des API métier non démarrées (`ERR_NETWORK_ACCESS_DENIED`). La vitrine a utilisé ses données de repli comme prévu. L’avertissement LCP concernait une image d’accueil existante hors de cette zone.

## Écart assumé par rapport à la référence

La référence montre du texte et des boutons à l’intérieur des créations. Ils ne sont pas reconstruits en HTML, conformément à la demande : l’administration charge directement le fichier final, statique ou animé. La zone reste également limitée à la colonne centrale afin de respecter l’encadrement rouge et de ne pas déplacer la navigation latérale ni les engagements.
