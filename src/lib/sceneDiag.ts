/*
 * Ce que la scène 3D a fait sur cet appareil, pour pouvoir le lire dans Réglages.
 *
 * La clairière WebGL se rabat sans un mot sur la version CSS quand quelque chose
 * manque : c'est voulu (jamais d'écran blanc), mais sans trace, une panne sur un
 * téléphone est invisible de l'extérieur. On garde ici les dernières notes — la
 * carte graphique, les extensions dont dépendent les effets, la raison d'un repli,
 * le rythme d'images mesuré.
 *
 * En mémoire seulement, le temps de la session : l'état persistant de l'app tient
 * dans une seule clé (CLAUDE.md), et un diagnostic se lit juste après la séance,
 * dans la même session. Rien n'est stocké, rien n'est envoyé.
 */
const MAX = 24;
const notes: string[] = [];

export function noteScene(line: string): void {
  const stamp = new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  // chaque constat une seule fois, à sa première occurrence : une raison de repli notée
  // à la première étape ne se fait pas chasser par les notes des étapes suivantes
  if (notes.some((n) => n.endsWith(`  ${line}`))) return;
  notes.push(`${stamp}  ${line}`);
  if (notes.length > MAX) notes.splice(0, notes.length - MAX);
}

export function sceneNotes(): string[] {
  return [...notes];
}

export function clearSceneNotes(): void {
  notes.length = 0;
}

/*
 * Le repli, retenu pour la session. Journey remonte l'étape à chaque exercice : sans
 * mémoire, chaque étape recréerait un contexte WebGL et repasserait 1,5 s de cadre
 * noir avant de se rabattre. On essaie d'abord des images en octets (sans demi-
 * flottants), puis, si le cadre reste vide, la version CSS jusqu'à la fin de la session.
 */
export const sceneFallback = { bytes: false, css: false };

/** WebGL 2 existe-t-il ici ? Mesuré une fois, et le contexte d'essai rendu aussitôt. */
let probed: boolean | null = null;
export function webglAvailable(): boolean {
  if (probed !== null) return probed;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    probed = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    probed = false;
  }
  return probed;
}
