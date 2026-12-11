/*
 * Les gestes de Firmin et de Jack pour les planches de sprites de l'app.
 *
 * Chaque geste est une boucle : `phase` va de 0 à 1 et la pose à 1 est celle à 0,
 * si bien qu'une planche de 16 images tourne sans raccord visible. Toutes les
 * oscillations ont donc une période qui divise la boucle (1, 2 ou 4 fois par tour).
 *
 * Les gestes s'écrivent avec les outils du squelette (rig.tools : cinématique à
 * deux os, orientation, positions en espace modèle) : rien n'est dupliqué, et les
 * collisions se mesurent avec les mêmes capsules que la scène (rig.measure).
 *
 * Espace modèle : y vers le haut, z vers l'avant (le visage), x vers la gauche du
 * personnage. Les jambes de Firmin sont courtes (cuisse 11 cm, tibia 9 cm) et cachées
 * par la cloche du manteau : on lit surtout les bottes, le bassin et le buste.
 */
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const smooth = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const lerpV = (a, b, t) => a.clone().lerp(b, t);

export function makeFirminGestures(rig) {
  const B = rig.bones; const T = rig.tools;
  const bones = Object.values(B);
  const KNEEL_Y = 0.035 + B['thigh.L'].userData.len - B.pelvis.userData.head.y + 0.0;   // le bassin pour un genou au sol
  const ANK = { L: T.tipOf(B['shin.L']), R: T.tipOf(B['shin.R']) };                     // les chevilles au repos

  function reset() {
    for (const b of bones) { b.quaternion.identity(); b.scale.set(1, 1, 1); }
    B.root.position.set(0, 0, 0);
  }
  /** Une jambe vers sa cheville ; le pied tourné de `pitch` (orteils vers le bas si > 0). */
  function leg(s, ankle, pole, pitch = 0) {
    T.ik2(B['thigh.' + s], B['shin.' + s], ankle, pole);
    const flat = T.mq(B['shin.' + s]).invert();
    B['foot.' + s].quaternion.copy(flat.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, 0, 0))));
  }
  /** Les deux points les plus proches de deux segments (échantillonnage puis affinage). */
  function closest(a, b, c, d) {
    let best = [a, c, Infinity];
    const P = (p, q, u) => p.clone().lerp(q, u);
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
      const x = P(a, b, i / 12), y = P(c, d, j / 12), dd = x.distanceTo(y);
      if (dd < best[2]) best = [x, y, dd];
    }
    return best;
  }
  /**
   * Un bras vers son poignet, sans traverser le corps : si l'avant-bras ou la main s'enfonce
   * dans le buste, la barbe ou l'autre bras, le poignet s'écarte de la profondeur du contact
   * (plus 6 mm), et on recommence. Le geste garde son intention, il contourne le volume.
   */
  function arm(s, wrist, pole, avoid = ['torsoL', 'torsoR', 'beard']) {
    const w = wrist.clone();
    for (let it = 0; it < 14; it++) {
      T.ik2(B['upperarm.' + s], B['forearm.' + s], w, pole);
      const c = T.capsules(); let push = null, worst = 0;
      for (const part of ['fore' + s, 'hand' + s]) for (const o of avoid) {
        const A = c[part], O = c[o]; if (!O) continue;
        const [x, y, d] = closest(A[0], A[1], O[0], O[1]);
        const pen = A[2] + O[2] - d + 0.006;
        if (pen > worst) { worst = pen; push = x.clone().sub(y).normalize().multiplyScalar(pen); }
      }
      if (!push || worst < 0.0015) break;
      w.add(push);
    }
    return w;
  }
  const POLE = { L: V(0.6, -0.4, -0.7), R: V(-0.6, -0.4, -0.7) };   // les coudes en dehors et en arrière
  /** La pèlerine suit la tête, en retard d'un quart de tour (une boucle : le retard boucle aussi). */
  function cape(yaw, pitch, roll) { if (B.cape) T.setEuler(B.cape, pitch, yaw, roll); }

  /** Le bâton : le haut dans la main, le bout au sol. */
  function staffFrom(wristR, tipZ) {
    const top = wristR.clone().add(V(0.0, 0.16, 0.02));
    const tip = V(wristR.x - 0.01, 0, tipZ);
    return { a: top, b: tip, r: 0.016 };
  }

  const G = {
    // ---------- debout, le bâton à la main : il respire, regarde un peu autour ----------
    idle(p) {
      reset();
      const br = Math.sin(TAU * p);
      T.setEuler(B.spine, 0.01 * br, 0, 0);
      T.setEuler(B.chest, -0.015 * br, 0, 0);
      const yaw = 0.12 * Math.sin(TAU * p), pitch = 0.03 * Math.sin(TAU * 2 * p) - 0.02;
      T.setEuler(B.neck, pitch * 0.35, yaw * 0.4, 0);
      T.setEuler(B.head, pitch * 0.65, yaw * 0.6, 0);
      cape(0.45 * 0.12 * Math.sin(TAU * p - 0.6), 0.02 * br, 0);
      leg('L', ANK.L.clone(), V(0, 0.2, 1)); leg('R', ANK.R.clone(), V(0, 0.2, 1));
      // la main droite tient le bâton devant lui ; la gauche pend, détendue
      const wR = V(-0.28, 0.5 + 0.004 * br, 0.17);
      arm('R', wR, POLE.R);
      const wL = V(0.3, 0.46 + 0.003 * br, 0.03 + 0.01 * Math.sin(TAU * p));
      arm('L', wL, POLE.L);
      return { staff: staffFrom(T.tipOf(B['forearm.R']), 0.2) };
    },

    // ---------- il marche (sur place : la scène ne le déplace pas) ----------
    walk(p) {
      reset();
      const A = 0.055, lift = 0.03;
      const foot = (s) => {
        s = ((s % 1) + 1) % 1;
        if (s < 0.5) return { z: A - 4 * A * s, y: 0 };                      // appui : le pied recule sous lui
        const u = (s - 0.5) / 0.5; return { z: -A + 2 * A * smooth(u), y: lift * Math.sin(Math.PI * u) };   // en l'air
      };
      const fL = foot(p), fR = foot(p + 0.5);
      // le bassin descend un peu au double appui, remonte au milieu du pas
      B.root.position.set(0, -0.012 + 0.012 * Math.sin(TAU * p) ** 2, 0);
      T.setEuler(B.pelvis, 0, 0.07 * Math.cos(TAU * p), 0.015 * Math.sin(TAU * p));
      T.setEuler(B.spine, 0.06, -0.05 * Math.cos(TAU * p), -0.012 * Math.sin(TAU * p));
      T.setEuler(B.chest, 0.02, -0.03 * Math.cos(TAU * p), 0);
      const bob = 0.02 * Math.cos(TAU * 2 * p);
      T.setEuler(B.neck, -0.03 + bob * 0.3, 0.03 * Math.cos(TAU * p), 0);
      T.setEuler(B.head, -0.04 + bob * 0.5, 0.05 * Math.cos(TAU * p), 0);
      cape(0.03 * Math.cos(TAU * p - 0.8), -0.02 + 0.02 * Math.cos(TAU * 2 * p - 0.8), 0.02 * Math.sin(TAU * p - 0.8));
      leg('L', ANK.L.clone().add(V(0, fL.y, fL.z)), V(0, 0.3, 1), -1.2 * fL.y);
      leg('R', ANK.R.clone().add(V(0, fR.y, fR.z)), V(0, 0.3, 1), -1.2 * fR.y);
      // les bras se balancent à l'opposé des jambes ; la droite, avec le bâton, moins
      const swL = Math.cos(TAU * p);   // la jambe gauche devant à p = 0 : le bras gauche derrière
      arm('L', V(0.3, 0.47, 0.03 - 0.07 * swL), POLE.L);
      const wR = V(-0.25, 0.5, 0.15 + 0.06 * swL);
      arm('R', wR, POLE.R);
      return { staff: staffFrom(T.tipOf(B['forearm.R']), 0.22 + 0.08 * swL) };
    },

    // ---------- à genou, il plante un piquet : deux coups de maillet par boucle ----------
    hammer(p) {
      reset();
      B.root.position.set(0, KNEEL_Y, 0.02);
      const q = (2 * p) % 1;
      // le maillet : monte lentement, frappe vite, rebondit un peu
      // une frappe dure environ une image et demie sur les huit d'un coup : assez vite pour
      // claquer, assez lent pour qu'on voie le maillet descendre
      let up;
      if (q < 0.5) up = smooth(q / 0.5);
      else if (q < 0.6) up = 1;
      else if (q < 0.8) up = 1 - ((q - 0.6) / 0.2) ** 2;
      else up = 0.1 * Math.sin(Math.PI * (q - 0.8) / 0.2);
      const hit = Math.exp(-(((q - 0.86) / 0.11) ** 2));   // le contrecoup dans le buste, en douceur
      T.setEuler(B.spine, 0.34 - 0.04 * up + 0.03 * hit, -0.12, 0);
      T.setEuler(B.chest, 0.2 - 0.05 * up, -0.1, 0);
      T.setEuler(B.neck, 0.18, 0.1, 0);
      T.setEuler(B.head, 0.22, 0.12, 0);
      cape(0.04, 0.05 - 0.03 * up, 0);
      // le genou droit au sol, le pied gauche posé devant
      const hipY = B.pelvis.userData.head.y + KNEEL_Y;
      leg('R', V(-0.12, 0.04, -0.075), V(0, -0.3, 1), 1.2);
      leg('L', V(0.12, 0.06, 0.13), V(0, 1, 0.6));
      void hipY;
      // le piquet devant lui, la main gauche le tient
      const peg = { a: V(0.03, 0.11, 0.36), b: V(0.03, -0.02, 0.36), r: 0.012 };
      arm('L', V(0.06, 0.17, 0.33), POLE.L);
      // la main droite : du haut (près de l'épaule) au coup (le maillet sur la tête du piquet)
      const sh = T.mpos(B['upperarm.R']);
      const strike = peg.a.clone().add(V(0, 0.05, 0));
      const dS = strike.clone().sub(sh).normalize();
      const wStrike = strike.clone().addScaledVector(dS, -0.2);
      const wUp = sh.clone().add(V(-0.08, 0.06, 0.12));
      arm('R', lerpV(wStrike, wUp, up), POLE.R);
      // le maillet dans le prolongement de l'avant-bras
      const w = T.tipOf(B['forearm.R']), el = T.mpos(B['forearm.R']);
      const d = w.clone().sub(el).normalize();
      const head = w.clone().addScaledVector(d, 0.2);
      const side = d.clone().cross(V(1, 0, 0)).normalize();
      return { mallet: { handle: { a: w.clone().addScaledVector(d, -0.02), b: head, r: 0.01 }, head: { a: head.clone().addScaledVector(side, -0.05), b: head.clone().addScaledVector(side, 0.05), r: 0.03 } }, peg };
    },

    // ---------- à genoux, penché, il souffle sur les brindilles ----------
    kneel(p) {
      reset();
      B.root.position.set(0, KNEEL_Y, 0.0);
      // inspire (il se redresse un peu), puis souffle longtemps en se penchant
      const blow = p < 0.35 ? 1 - smooth(p / 0.35) : smooth((p - 0.35) / 0.25);
      T.setEuler(B.spine, 0.42 + 0.06 * blow, 0, 0);
      T.setEuler(B.chest, 0.3 + 0.05 * blow, 0, 0);
      T.setEuler(B.neck, 0.12 + 0.04 * blow, 0, 0);
      T.setEuler(B.head, 0.1 + 0.06 * blow, 0, 0);
      cape(0, 0.06 + 0.04 * blow, 0);
      leg('L', V(0.12, 0.04, -0.08), V(0, -0.3, 1), 1.2);
      leg('R', V(-0.12, 0.04, -0.08), V(0, -0.3, 1), 1.2);
      // les mains en appui devant lui, de part et d'autre des brindilles
      arm('L', V(0.16, 0.12, 0.3 + 0.01 * blow), POLE.L);
      arm('R', V(-0.16, 0.12, 0.3 + 0.01 * blow), POLE.R);
      return {};
    },
  };
  return { gestures: G, reset };
}

/**
 * La flûte : le geste assis de la scène (rig.update, ressorts réglés), figé à l'équilibre,
 * puis animé en boucle par des rotations du buste — le buste porte la tête, les bras et la
 * flûte d'un seul bloc, si bien que les poings restent sur la flûte image après image.
 */
export function makeFluteLoop(rig) {
  const B = rig.bones; const T = rig.tools;
  let t0 = 0;
  for (let i = 0; i < 360; i++) { t0 = i / 30; rig.update(1 / 30, t0, 1, 0.6); }
  return function pose(p) {
    rig.update(1e-5, t0, 1, 0.6);
    const pivot = T.mpos(B.spine);
    const dq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.025 * Math.sin(TAU * p + 0.5), 0.02 * Math.sin(TAU * p), 0.035 * Math.sin(TAU * p), 'YXZ'));
    B.spine.quaternion.multiply(dq);
    const tr = (v) => v.clone().sub(pivot).applyQuaternion(dq).add(pivot);
    return { flute: { a: tr(rig.flute.start), b: tr(rig.flute.end), r: 0.012 }, log: true };
  };
}

/** Jack, couché tout du long : il se repose, ou il lève la tête et écoute. */
export function makeJackGestures(jr) {
  const by = jr.bones; const bones = Object.values(by);
  const reset = () => { for (const b of bones) { b.quaternion.identity(); b.scale.set(1, 1, 1); } };
  const breathe = (p) => { const br = Math.sin(TAU * p); by.chest.scale.set(1, 1 + 0.035 * br, 1 + 0.025 * br); by.hips.quaternion.setFromEuler(new THREE.Euler(0, 0, 0.01 * br)); return br; };
  return {
    lie(p) {
      reset(); const br = breathe(p);
      by.neck.quaternion.setFromEuler(new THREE.Euler(0, 0, 0.01 * br));
      by.head.quaternion.setFromEuler(new THREE.Euler(0, 0, 0.01 * br));
      const ear = 0.03 * br;
      by['ear.L'].quaternion.setFromEuler(new THREE.Euler(ear, 0, -0.4 * ear));
      by['ear.R'].quaternion.setFromEuler(new THREE.Euler(-ear, 0, -0.4 * ear));
      const w = 0.06 * Math.sin(TAU * p);
      by.tail1.quaternion.setFromEuler(new THREE.Euler(0, w * 0.5, 0));
      by.tail2.quaternion.setFromEuler(new THREE.Euler(0, w, 0));
    },
    watch(p) {
      reset(); const br = breathe(p);
      const lift = 0.22 + 0.015 * Math.sin(TAU * 2 * p), turn = 0.1 + 0.04 * Math.sin(TAU * p);
      by.neck.quaternion.setFromEuler(new THREE.Euler(0, turn * 0.5, -lift * 0.5));
      by.head.quaternion.setFromEuler(new THREE.Euler(0, turn * 0.5, -lift * 0.6));
      // les oreilles : dressées un peu, elles suivent le hochement avec un retard
      const ear = 0.06 + 0.04 * Math.sin(TAU * 2 * p - 1.2) + 0.02 * br;
      by['ear.L'].quaternion.setFromEuler(new THREE.Euler(ear, 0, -0.4 * ear));
      by['ear.R'].quaternion.setFromEuler(new THREE.Euler(-ear, 0, -0.4 * ear));
      // la queue bat : deux battements par boucle, le bout en retard sur la base
      by.tail1.quaternion.setFromEuler(new THREE.Euler(0, 0.12 * Math.sin(TAU * 2 * p), 0));
      by.tail2.quaternion.setFromEuler(new THREE.Euler(0, 0.25 * Math.sin(TAU * 2 * p - 0.9), 0));
    },
  };
}
