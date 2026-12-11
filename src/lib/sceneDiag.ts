/*
 * Ce que la scène 3D a fait sur cet appareil, pour pouvoir le lire dans Réglages.
 *
 * La clairière WebGL se rabat sans un mot sur la version CSS quand quelque chose
 * manque : c'est voulu (jamais d'écran blanc), mais sans trace, une panne sur un
 * téléphone est invisible de l'extérieur. On garde ici les dernières notes — la
 * carte graphique, les extensions dont dépendent les effets, la raison d'un repli,
 * le rythme d'images mesuré — en localStorage, sur l'appareil, jamais envoyées.
 */
const KEY = 'ridge:scene-diag';
const MAX = 24;

export function noteScene(line: string): void {
  try {
    const prev: string[] = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    const stamp = new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    prev.push(`${stamp}  ${line}`);
    localStorage.setItem(KEY, JSON.stringify(prev.slice(-MAX)));
  } catch {
    // Stockage indisponible : le diagnostic se tait, la scène continue.
  }
}

export function sceneNotes(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function clearSceneNotes(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* rien */
  }
}
