// Types du squelette de Firmin (rig.js, copié tel quel depuis le prototype : Magellan/prototypes/firmin-3d).
import type { Bone, BufferGeometry, Material, SkinnedMesh, Vector3 } from 'three';
export interface Rig {
  mesh: SkinnedMesh;
  bones: Record<string, Bone>;
  update(dt: number, t: number, play: number, lvl?: number): Record<string, number>;
  measure(): Record<string, number>;
  flute: { start: Vector3; end: Vector3; radius: number };
  springs: Record<string, { x: number }>;
  tools: Record<string, unknown>;
}
export function makeRig(o: { geometry: BufferGeometry; material: Material; bonesDef: unknown; logTop?: number }): Rig;
