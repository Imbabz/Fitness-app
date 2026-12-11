// Types du squelette de Jack (jack-rig.js, copié tel quel depuis le prototype).
import type { Bone, BufferGeometry, Material, SkinnedMesh } from 'three';
export interface JackRig { mesh: SkinnedMesh; bones: Record<string, Bone>; update(dt: number, t: number, playing: boolean, lvl: number): void }
export function makeJack(o: { geometry: BufferGeometry; material: Material; bonesDef: unknown }): JackRig;
