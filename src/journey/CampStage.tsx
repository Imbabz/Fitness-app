import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import type { SceneSpec } from '../data/adventures';
import { CampScene } from './CampScene';
import { noteScene, sceneFallback, webglAvailable } from '../lib/sceneDiag';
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
  const fail = (reason: FailReason, usedHalfFloat = false) => {
    // Un cadre vide en demi-flottants : un essai en octets, une seule fois.
    if (reason === 'blank' && usedHalfFloat && !sceneFallback.bytes) {
      noteScene('cadre vide avec les demi-flottants : nouvel essai en octets');
      sceneFallback.bytes = true;
      setAttempt((a) => a + 1);
      return;
    }
    if (reason === 'blank') {
      // Seul le cadre vide est retenu pour la session : c'est un défaut de l'appareil,
      // et le refaire à chaque étape coûterait 1,5 s de noir à chaque fois.
      noteScene('repli CSS pour la séance : cadre vide, même en octets');
      sceneFallback.css = true;
    } else {
      // Un contexte perdu (téléphone verrouillé, autre app) ou un départ raté : cette
      // étape seulement — la suivante réessaie.
      noteScene(reason === 'lost' ? 'repli CSS pour cette étape : contexte WebGL perdu' : 'repli CSS pour cette étape : WebGL n’a pas pu démarrer');
    }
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
