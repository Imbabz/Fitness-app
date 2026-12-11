// Types des gestes en boucle (gestures.js, copié tel quel depuis le prototype).
import type { Vector3 } from 'three';
import type { Rig } from './rig';
import type { JackRig } from './jack-rig';
export interface Seg { a: Vector3; b: Vector3; r: number }
export interface Props { staff?: Seg; peg?: Seg; mallet?: { handle: Seg; head: Seg }; flute?: Seg; log?: boolean }
export function makeFirminGestures(rig: Rig): { gestures: Record<string, (phase: number) => Props>; reset: () => void };
export function makeFluteLoop(rig: Rig): (phase: number) => Props;
export function makeJackGestures(jr: JackRig): Record<string, (phase: number) => void>;
