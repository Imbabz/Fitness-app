# Outils de production des images

Rien ici n'entre dans l'app : ce sont les scripts qui fabriquent ses images.

- **Firmin et Jack (planches actuelles)** — rendues depuis les modèles v11 de
  Firmin et v5 de Jack, ceux de la scène du soir (pièces séparées liées chacune
  à leurs os, collisions vérifiées). La chaîne vit dans le dépôt Magellan,
  `prototypes/firmin-3d/` : `gestures.js` (les gestes en boucle sur le squelette
  v11 : marcher avec le bâton, attendre, planter un piquet, souffler sur le feu,
  jouer de la flûte ; Jack couché qui se repose ou lève la tête), `sprite.js` (la
  couleur peinte sans lumière et les normales en espace caméra, caméra
  orthographique commune aux deux personnages, le sol coupe ce qui passe dessous),
  `make-sheets.mjs` (16 images par geste, recadrées sur une boîte commune par
  personnage, assemblées en planches 4×4). Les bras contournent le buste et la
  barbe (même capsules que la scène) ; chaque boucle se raccorde à 0 mm.
  `bash build-sprite.sh && node make-sheets.mjs 200`, puis copier `sheets/` dans
  `src/assets/adventures/` et reporter les tailles de `sheets/meta.json` dans
  `src/data/characters.ts`.
- `firmin.py`, `jack.py` — la génération précédente (modèle tourné dans Blender,
  sprites 4×3). Gardés pour mémoire ; ils ne produisent plus les planches de l'app.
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
