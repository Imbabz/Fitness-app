import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import type { SceneSpec } from '../data/adventures';
import { CampScene } from './CampScene';
import { noteScene, sceneFallback } from '../lib/sceneDiag';
import type { FailReason } from './CampSceneGL';

/*
 * Quelle clairière montrer.
 *
 * La version WebGL est la vraie : plans en profondeur, mise au point, rayons,
 * halo. La version CSS est le secours, et elle prend le relais sans un mot :
 *  - le temps que le module WebGL se charge (il n'est téléchargé que pour
 *    cette scène) ;
 *  - si le navigateur n'a pas WebGL, ou s'il le perd en route ;
 *  - si le téléphone demande moins de mouvement : la caméra qui avance et le
 *    vent sont précisément ce qu'on nous demande de retirer.
 * Un écran blanc à la place de l'histoire, jamais.
 */

const CampSceneGL = lazy(() => import('./CampSceneGL'));

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}

function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** Une erreur dans le module WebGL ne doit jamais emporter l'étape. */
class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    noteScene(`repli CSS : erreur — ${error instanceof Error ? error.message : String(error)}`);
    sceneFallback.css = true;
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function CampStage(props: {
  scene: SceneSpec;
  stageIndex: number;
  stageCount: number;
  setsDone: number;
  setsTotal: number;
  mode: 'day' | 'night';
}) {
  const [gl, setGl] = useState(() => {
    if (sceneFallback.css) return false;   // déjà constaté plus tôt dans la session
    const webgl = webglAvailable();
    const reduce = reducedMotion();
    if (!webgl) noteScene('repli CSS : WebGL 2 indisponible');
    if (reduce) noteScene('repli CSS : « Réduire les animations » est activé');
    return webgl && !reduce;
  });
  // une nouvelle tentative (images en octets) remonte le module WebGL
  const [attempt, setAttempt] = useState(0);
  const css = <CampScene {...props} />;
  if (!gl) return css;
  const fail = (reason: FailReason) => {
    if (reason === 'blank' && !sceneFallback.bytes) {
      noteScene('cadre vide avec les demi-flottants : nouvel essai en octets');
      sceneFallback.bytes = true;
      setAttempt((a) => a + 1);
      return;
    }
    noteScene(
      reason === 'blank'
        ? 'repli CSS : cadre vide, même en octets'
        : reason === 'lost'
          ? 'repli CSS : contexte WebGL perdu'
          : 'repli CSS : WebGL n’a pas pu démarrer',
    );
    sceneFallback.css = true;
    setGl(false);
  };
  return (
    <Fallback fallback={css}>
      <Suspense fallback={css}>
        <CampSceneGL
          key={attempt}
          bytes={sceneFallback.bytes}
          scene={props.scene}
          stageIndex={props.stageIndex}
          stageCount={props.stageCount}
          setsDone={props.setsDone}
          setsTotal={props.setsTotal}
          onFail={fail}
        />
      </Suspense>
    </Fallback>
  );
}
