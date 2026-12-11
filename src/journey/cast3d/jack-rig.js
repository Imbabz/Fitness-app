/*
 * Jack, le chien couché : squelette (dos, poitrine, cou, tête, queue), animation par
 * ressorts (même principe que Firmin : rien ne saute). Module réutilisable.
 *  - il respire : la poitrine se soulève lentement ;
 *  - il écoute : à la fin d'une phrase de flûte il lève un peu la tête, puis la repose ;
 *  - la queue bat quand la musique s'anime (petite amplitude : elle porte aussi l'arrière-train).
 */
import * as THREE from 'three';
import { Spring } from './rig.js';

export function makeJack({ geometry, material, bonesDef }) {
  const by = {}; const bones = [];
  for (const [name, h, t, par] of bonesDef) {
    const b = new THREE.Bone(); b.name = name; b.userData.head = new THREE.Vector3(...h);
    if (par) { by[par].add(b); b.position.copy(b.userData.head.clone().sub(by[par].userData.head)); } else b.position.copy(b.userData.head);
    by[name] = b; bones.push(b);
  }
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.add(bones[0]); mesh.bind(new THREE.Skeleton(bones));
  const S = {
    breath: new Spring(0, 1.2, 1), headLift: new Spring(0, 0.7, 0.9), headTurn: new Spring(0, 0.5, 0.9),
    wag: new Spring(0, 3.2, 0.25),   // la queue : souple, elle rebondit
    wagAmp: new Spring(0, 0.6, 1),   // l'envie de remuer : elle monte et descend en douceur
    earL: new Spring(0, 2.4, 0.22), earR: new Spring(0, 2.6, 0.22),   // les oreilles : elles rebondissent quand la tête bouge
  };
  let wagPhase = 0, prevLift = 0, prevTurn = 0;
  function update(dt, t, playing, lvl) {
    S.breath.target = Math.sin(t * 2 * Math.PI / 3.4); S.breath.step(dt);
    // il écoute : en fin de phrase (toutes les 9 s), il lève la tête vers Firmin
    const phrase = (t / 9) % 1;
    S.headLift.target = playing && phrase > 0.55 && phrase < 0.85 ? 0.22 : 0;
    S.headTurn.target = playing ? 0.12 * Math.sin(t * 0.3) : 0;
    S.headLift.step(dt); S.headTurn.step(dt);
    // la queue : des battements quand la musique est forte
    wagPhase += dt * (4 + 6 * lvl);
    const sstep = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
    S.wagAmp.target = playing ? sstep(0.45, 0.8, lvl) : 0; S.wagAmp.step(dt);
    S.wag.target = 0.25 * S.wagAmp.x * Math.sin(wagPhase); S.wag.step(dt);
    for (const b of bones) b.quaternion.identity();
    by.chest.scale.set(1, 1 + 0.035 * S.breath.x, 1 + 0.025 * S.breath.x);
    by.hips.quaternion.setFromEuler(new THREE.Euler(0, 0, 0.01 * S.breath.x));
    by.neck.quaternion.setFromEuler(new THREE.Euler(0, S.headTurn.x * 0.5, -S.headLift.x * 0.5));
    by.head.quaternion.setFromEuler(new THREE.Euler(0, S.headTurn.x * 0.5, -S.headLift.x * 0.6));
    if (by['ear.L']) {
      // la tête qui se lève ou tourne donne une impulsion aux oreilles (elles traînent, puis rebondissent)
      const vl = (S.headLift.x - prevLift) / Math.max(dt, 1e-3), vt = (S.headTurn.x - prevTurn) / Math.max(dt, 1e-3);
      prevLift = S.headLift.x; prevTurn = S.headTurn.x;
      S.earL.v += (-vl * 0.9 + vt * 0.6) * dt * 30; S.earR.v += (-vl * 0.9 - vt * 0.6) * dt * 30;
      S.earL.target = 0.15 * S.headLift.x + 0.03 * S.breath.x; S.earR.target = S.earL.target;
      S.earL.step(dt); S.earR.step(dt);
      by['ear.L'].quaternion.setFromEuler(new THREE.Euler(S.earL.x, 0, -0.4 * S.earL.x));
      by['ear.R'].quaternion.setFromEuler(new THREE.Euler(-S.earR.x, 0, -0.4 * S.earR.x));
    }
    by.tail1.quaternion.setFromEuler(new THREE.Euler(0, S.wag.x * 0.5, 0));
    by.tail2.quaternion.setFromEuler(new THREE.Euler(0, S.wag.x, 0));
  }
  return { mesh, bones: by, update, springs: S };
}
