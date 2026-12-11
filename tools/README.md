# Outils de production des images

Rien ici n'entre dans l'app : ce sont les scripts qui fabriquent ses images.

- **Firmin et Jack** — ce ne sont plus des planches : ce sont les modèles 3D de la
  scène du soir, en direct dans la clairière (`src/journey/cast3d/`). Le modèle
  s'itère dans le dépôt Magellan, `prototypes/firmin-3d/` ; pour faire passer une
  nouvelle version dans l'app, copier tels quels `rig.js`, `jack-rig.js` et
  `gestures.js` dans `src/journey/cast3d/`, et les données (`rig11/`, `tex11/`,
  `jack5/`, renommées `firmin-*` / `jack-*`, les `.bin.gz` en `.bin`) dans
  `src/assets/cast3d/`. Les tests du prototype (collisions, fluidité, raccords des
  gestes : `test11.mjs`, `smooth-sprite.mjs`) restent la vérification.
  L'app charge la **version légère** du modèle (dernière subdivision défaite par
  `prototypes/firmin-3d/lite.py` : Firmin 104 000 sommets au lieu de 417 000, Jack
  26 000) ; c'est elle qu'on copie, depuis `lite/lite-firmin-2/` et `lite/lite-jack-2/`.
- `firmin.py`, `jack.py` — la génération précédente (modèle tourné dans Blender,
  rendu en planches de sprites). Gardés pour mémoire ; l'app ne les utilise plus.
- `make_normal.py` — la carte de normales d'une image peinte, pour que la
  scène WebGL l'éclaire : `python make_normal.py <image> <sortie> [force]`
  (numpy + Pillow).

Le décor de la clairière n'a pas d'outil : il est peint en code, au chargement,
dans `src/journey/campArt.ts`.

- `icon/gen_icon.py` — l'icône de l'app : une peinture générée par Cloudflare
  Workers AI (FLUX.2 Klein), à partir de la peinture de référence du camp pour
  garder le même style — la pleine lune derrière un sommet enneigé, au crépuscule.
  C'est une exception voulue par le propriétaire à la règle de la skill
  `visual-language` (une icône est un SVG écrit à la main) : il a choisi cette
  peinture parmi trois (`RIDGE_GEN=<dossier> python gen_icon.py a b c`).
  `icon-source.jpg` est l'original 1024 px ; les PNG de `public/` en sont des
  réductions (512, 192, 180 pour iOS) à 256 couleurs. La version masquable
  d'Android est la même image : le sommet et la lune tiennent dans la zone sûre.
