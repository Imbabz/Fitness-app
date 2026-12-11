/*
 * Les proportions des planches de sprites de Firmin et Jack, rendues depuis leurs
 * modèles v11 / v5 (voir tools/README.md). Les deux sortent de la même caméra
 * orthographique : le rapport de leurs hauteurs est leur vrai rapport de taille, et
 * Jack, couché, garde sa taille de chien à côté de Firmin.
 */
export const FIRMIN_ASPECT = 166 / 271;
export const JACK_ASPECT = 152 / 78;
/** La hauteur de Jack dans la scène, à l'échelle de Firmin (124 px). */
export const JACK_H = Math.round((78 / 271) * 124);
