/*
 * Firmin : squelette, animation et collisions. Module réutilisable.
 *
 * - Le squelette (21 os) est celui posé dans Blender sur les mesures du volume ;
 *   la peau est pondérée par « bone heat », donc elle plie sans se déchirer.
 * - Toute l'animation passe par des ressorts amortis : rien ne saute, chaque
 *   articulation arrive, dépasse à peine et se pose (les principes de Klaus :
 *   ralentis aux extrémités, chevauchement, suivi). La tête suit le buste avec
 *   retard ; la barbe suit la tête.
 * - Les bras et les jambes sont placés par cinématique inverse à deux os.
 * - Collisions : capsules attachées aux os (buste, tête, barbe, bras, cuisses),
 *   la bûche, le sol. Après chaque résolution, si un avant-bras entre dans le
 *   corps, la flûte s'incline un peu plus vers l'avant et on recommence.
 *   measure() rend la pénétration la plus forte de chaque paire, pour les tests.
 *
 * Toutes les coordonnées sont en « espace modèle » (le repère de Firmin, en
 * mètres, y vers le haut, z vers l'avant), indépendamment de sa place dans la scène.
 */
import * as THREE from 'three';

// ---------- ressorts ----------
/** Un ressort amorti (fréquence f en Hz, amortissement z ; z = 1 : pas de rebond). */
export class Spring {
  constructor(value = 0, f = 2, z = 1) { this.x = value; this.v = 0; this.f = f; this.z = z; this.target = value; }
  step(dt) {
    const w = 2 * Math.PI * this.f;
    // intégration semi-implicite en petits pas (1/120 s au plus) : stable quelle que soit
    // la cadence d'affichage (un téléphone qui saccade à 10 images/s ne fait rien exploser)
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (w * w * (this.target - this.x) - 2 * this.z * w * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}
const sp = (f, z = 1, v = 0) => new Spring(v, f, z);

// ---------- géométrie ----------
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Distance d'un point à un segment [a, b]. */
function distPointSeg(p, a, b) {
  const ab = b.clone().sub(a); const t = THREE.MathUtils.clamp(p.clone().sub(a).dot(ab) / ab.lengthSq(), 0, 1);
  return p.distanceTo(a.clone().addScaledVector(ab, t));
}
/** Distance entre deux segments (échantillonnée : assez juste pour des capsules). */
/** Points les plus proches entre deux segments (échantillonnés) : [p sur ab, q sur cd, distance]. */
function closestSegSeg(a, b, c, d, n = 16) {
  let best = [a, c, Infinity];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const p = a.clone().lerp(b, i / n), q = c.clone().lerp(d, j / n), dd = p.distanceTo(q);
    if (dd < best[2]) best = [p, q, dd];
  }
  return best;
}
function distSegSeg(a, b, c, d, n = 12) {
  let best = Infinity;
  for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); best = Math.min(best, distPointSeg(p, c, d)); }
  for (let i = 0; i <= n; i++) { const p = c.clone().lerp(d, i / n); best = Math.min(best, distPointSeg(p, a, b)); }
  return best;
}

/**
 * Construit le squelette et le maillage peau.
 * bonesDef : [[nom, tête, queue, parent], ...] (sortie de Blender, coordonnées modèle).
 */
/**
 * body : mesures propres au modèle (en m, relatives à l'os de la tête au repos pour la bouche et la barbe).
 * Les valeurs par défaut sont celles du modèle sculpté v10.
 */
export const BODY_V10 = { mouth: [0, 0.095, 0.226], beard: [[0, 0.06, 0.13], [0, -0.07, 0.19], 0.072], upper: 0.062, fore: 0.062, hand: 0.052, flute: 0.36, grips: [0.48, 0.84], pole: [1.0, -0.7, -0.25], ctrl: [0.16, -0.32, 0.26], ctrlR: [0.18, -0.12, 0.34], fluteSide: -0.25,
  fist: [0.0, -0.05, 0.005], fingerRoll: 0.09 };   // centre du tunnel du poing, depuis le poignet (repère de repos ; x miroir à droite)
export const BODY_V9 = { mouth: [0, 0.05, 0.215], beard: [[0, 0.1, 0.07], [0, -0.01, 0.12], 0.085], upper: 0.055, fore: 0.05, hand: 0.045, flute: 0.3, grips: [0.5, 0.8], pole: [0.6, -1, -0.2], ctrl: [0.22, -0.06, 0.36] };
export function makeRig({ geometry, material, bonesDef, logTop = 0.18, logCenter = V(0, 0.09, -0.2), logRadius = 0.09, body = BODY_V10 }) {
  const byName = {};
  const bones = [];
  for (const [name, h, t, par] of bonesDef) {
    const b = new THREE.Bone(); b.name = name;
    const head = V(...h), tail = V(...t);
    b.userData = { head, tail, dir: tail.clone().sub(head).normalize(), len: tail.distanceTo(head), parent: par };
    if (par) { byName[par].add(b); b.position.copy(head.clone().sub(byName[par].userData.head)); }
    else b.position.copy(head);
    byName[name] = b; bones.push(b);
  }
  const skeleton = new THREE.Skeleton(bones);
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.add(bones[0]);
  mesh.bind(skeleton);
  const B = byName;

  // ---------- transformations en espace modèle ----------
  const mq = (bone) => { const q = new THREE.Quaternion(); const chain = []; for (let b = bone; b && b.isBone; b = b.parent) chain.unshift(b); for (const b of chain) q.multiply(b.quaternion); return q; };
  const mpos = (bone) => {
    const chain = []; for (let b = bone; b && b.isBone; b = b.parent) chain.unshift(b);
    const p = V(); const q = new THREE.Quaternion();
    for (const b of chain) { p.add(b.position.clone().applyQuaternion(q)); q.multiply(b.quaternion); }
    return p;
  };
  const tipOf = (bone) => mpos(bone).add(bone.userData.dir.clone().multiplyScalar(bone.userData.len).applyQuaternion(mq(bone)));
  /** Oriente un os pour que sa direction de repos pointe vers dir (espace modèle). */
  const aim = (bone, dir) => {
    const parentQ = bone.parent && bone.parent.isBone ? mq(bone.parent) : new THREE.Quaternion();
    const world = new THREE.Quaternion().setFromUnitVectors(bone.userData.dir, dir.clone().normalize());
    bone.quaternion.copy(parentQ.invert().multiply(world));
  };
  /** Cinématique inverse à deux os : a (racine), b (milieu) vers la cible, coude/genou vers pole. */
  function ik2(a, b, target, pole) {
    const A = mpos(a); const l1 = a.userData.len, l2 = b.userData.len;
    const toT = target.clone().sub(A);
    // portée « douce » : près du bout de la portée, le bras s'allonge de moins en moins, selon une courbe
    // partout lisse (softplus). Une butée nette faisait claquer le poing (~1 cm), un raccord à 95 % laissait
    // encore un petit à-coup en se relevant.
    const R = l1 + l2 - 1e-4, raw = Math.max(0.02, toT.length());
    const sp_ = 0.025 * R, d = R - sp_ * Math.log1p(Math.exp((R - raw) / sp_));
    const dir = toT.normalize();
    const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
    const p = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
    const mid = A.clone().addScaledVector(dir, l1 * cosA).addScaledVector(p, l1 * Math.sqrt(Math.max(0, 1 - cosA * cosA)));
    aim(a, mid.clone().sub(A));
    const end = A.clone().addScaledVector(dir, d);
    aim(b, end.clone().sub(mid));
    return { mid, end, reach: d };
  }
  const setEuler = (bone, x, y, z) => bone.quaternion.setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));

  // ---------- état animé (tout en ressorts) ----------
  const S = {
    play: sp(0.55, 1, 0),           // 0 : debout, 1 : assis et joue (transition lente, sans rebond)
    playCmd: sp(0.9, 1, 0),         // la commande filtrée avant : le mouvement démarre en douceur (courbe en S)
    pitchCmd: sp(1.4, 1, 0.42),     // la cible d'inclinaison de la flûte, lissée avant le ressort
    lean: sp(1.2), sway: sp(1.0, 0.8), breath: sp(1.6),
    headYaw: sp(0.9, 0.9), headPitch: sp(0.9, 0.9),   // la tête : plus lente que le buste (retard)
    beardX: sp(2.6, 0.32), beardZ: sp(2.6, 0.32),      // la barbe : un ressort souple qui rebondit (suivi)
    capeYaw: sp(1.5, 0.45), capePitch: sp(1.5, 0.5), capeRoll: sp(1.7, 0.4),   // la pèlerine suit la tête en retard
    pushX: sp(5, 0.8), pushZ: sp(5, 0.8),               // la barbe écartée quand une manche la frôle
    flutePitch: sp(2.0, 1, 0.42),
    handL: [sp(3, 0.9), sp(3, 0.9), sp(3, 0.9)], handR: [sp(3, 0.9), sp(3, 0.9), sp(3, 0.9)],
    // évitement de la barbe : un décalage de la main, sur ressort, qui écarte l'avant-bras quand il s'y enfonce
    avoidL: [sp(5, 1), sp(5, 1), sp(5, 1)], avoidR: [sp(5, 1), sp(5, 1), sp(5, 1)],
  };
  let prevHeadPitch = 0, prevHeadYaw = 0;
  const flute = { start: V(), end: V(), radius: 0.012 };
  const REST_HAND = { L: tipOf(B['forearm.L']), R: tipOf(B['forearm.R']) };
  S.handL.forEach((s_, i) => { s_.x = s_.target = REST_HAND.L.getComponent(i); });
  S.handR.forEach((s_, i) => { s_.x = s_.target = REST_HAND.R.getComponent(i); });
  const PELVIS_Y = B.pelvis.userData.head.y;
  const prim = {};
  const handQ = { L: new THREE.Quaternion(), R: new THREE.Quaternion() };   // orientation des poings sur la flûte
  const fistOff = (s) => body.fist ? V(s === 'L' ? body.fist[0] : -body.fist[0], body.fist[1], body.fist[2]) : null;    // les capsules de collision, mises à jour à chaque image

  /** Le corps : capsules (a, b, rayon) en espace modèle. */
  function capsules() {
    const c = {};
    const P = (n) => mpos(B[n]); const T = (n) => tipOf(B[n]);
    // le buste : une capsule ovale approximée par deux capsules côte à côte
    c.torsoL = [P('pelvis').add(V(0.06, 0.06, 0)), T('chest').add(V(0.06, -0.06, 0)), 0.17];
    c.torsoR = [P('pelvis').add(V(-0.06, 0.06, 0)), T('chest').add(V(-0.06, -0.06, 0)), 0.17];
    const hq = mq(B.head), hp = P('head');
    c.head = [hp.clone().add(V(0, 0.12, 0).applyQuaternion(hq)), hp.clone().add(V(0, 0.2, 0).applyQuaternion(hq)), 0.15];
    {
      const bp = P('beard'), rel = mq(B.beard).multiply(mq(B.head).invert());   // la rotation propre de la barbe
      const f = (o) => { const p = hp.clone().add(V(...o).applyQuaternion(hq)); return bp.clone().add(p.sub(bp).applyQuaternion(rel)); };
      c.beard = [f(body.beard[0]), f(body.beard[1]), body.beard[2]];
    }
    for (const s of ['L', 'R']) {
      c['upper' + s] = [P('upperarm.' + s), T('upperarm.' + s), body.upper];
      c['fore' + s] = [P('forearm.' + s), T('forearm.' + s), body.fore];
      c['hand' + s] = [P('hand.' + s), T('hand.' + s), body.hand];
      c['thigh' + s] = [P('thigh.' + s), T('thigh.' + s), 0.07];
      c['shin' + s] = [P('shin.' + s), T('shin.' + s), 0.055];
    }
    c.flute = [flute.start.clone(), flute.end.clone(), flute.radius];
    return c;
  }
  /** Pénétration (m) entre deux capsules (0 si elles ne se touchent pas). */
  const pen = (A, Bc) => Math.max(0, A[2] + Bc[2] - distSegSeg(A[0], A[1], Bc[0], Bc[1]));
  // les paires surveillées (celles qui doivent rester séparées)
  const PAIRS = [
    ['foreL', 'torsoL'], ['foreR', 'torsoR'], ['handL', 'torsoL'], ['handR', 'torsoR'],
    ['foreL', 'beard'], ['foreR', 'beard'], ['handL', 'beard'], ['handR', 'beard'],
    ['flute', 'torsoL'], ['flute', 'torsoR'], ['foreL', 'foreR'], ['handL', 'handR'],
    ['thighL', 'thighR'], ['shinL', 'shinR'],
  ];

  /** Mesure toutes les collisions : paires, bûche, sol, prise des mains sur la flûte. */
  function measure() {
    const c = capsules(); const out = {};
    for (const [a, b] of PAIRS) out[`${a}/${b}`] = pen(c[a], c[b]);
    // la flûte ne doit pas traverser la barbe, sauf à son embouchure (les 3 premiers cm)
    const fdir = flute.end.clone().sub(flute.start).normalize();
    out['flute/beard'] = pen([flute.start.clone().addScaledVector(fdir, 0.03), flute.end, flute.radius], c.beard);
    // le bassin posé sur la bûche (ni enfoncé, ni en l'air) quand il est assis
    const seat = mpos(B.pelvis).y - 0.04;          // le dessous du manteau sous le bassin
    out['seat/log'] = S.play.x > 0.9 ? Math.abs(seat - logTop) : 0;
    // les pieds ne passent pas sous le sol
    for (const s of ['L', 'R']) out[`foot${s}/ground`] = Math.max(0, 0.035 - tipOf(B['shin.' + s]).y);
    // les mains tiennent la flûte (écart à la flûte, au-delà de 4 cm)
    if (S.play.x > 0.9) for (const s of ['L', 'R']) {
      const fo = fistOff(s);
      out[`grip${s}`] = fo ? Math.max(0, distPointSeg(mpos(B['hand.' + s]).add(fo.applyQuaternion(mq(B['hand.' + s]))), flute.start, flute.end) - 0.006)
                           : Math.max(0, distPointSeg(tipOf(B['forearm.' + s]), flute.start, flute.end) - 0.04);
    }
    for (const [k, c_] of Object.entries(c)) prim[k] = c_;
    return out;
  }

  /**
   * Une image d'animation. t : temps (s), play : 0/1, lvl : niveau de la musique (0..1).
   */
  function update(dt, t, play, lvl = 0.5) {
    S.playCmd.target = play; S.playCmd.step(dt); S.play.target = S.playCmd.x; const k = S.play.step(dt);
    const sm = k * k * (3 - 2 * k);                  // la transition ralentit au début et à la fin
    // le souffle : plus lent et plus ample quand il joue (les phrases de la flûte)
    const br = Math.sin(t * (2 * Math.PI / (4.2 + 1.6 * sm)));
    S.breath.target = br; S.breath.step(dt);
    // le buste : se penche vers la flûte, se balance avec la musique
    S.lean.target = 0.1 * sm + 0.02 * S.breath.x;
    S.sway.target = sm * 0.05 * Math.sin(t * 1.1) * (0.5 + lvl) + (1 - sm) * 0.012 * Math.sin(t * 0.7);
    S.lean.step(dt); S.sway.step(dt);
    // la tête : debout, elle regarde le feu puis le ciel ; assise, elle suit la mélodie
    const phrase = (t / 9) % 1, look = phrase > 0.62 && phrase < 0.92 ? Math.sin((phrase - 0.62) / 0.3 * Math.PI) : 0;
    S.headYaw.target = (1 - sm) * (0.25 * Math.sin(t * 0.21)) + sm * 0.07 * Math.sin(t * 0.8);
    // en jouant, la tête reste presque droite (le capuchon cacherait le visage) ; elle suit la mélodie
    S.headPitch.target = (1 - sm) * (0.32 * look) + sm * (0.02 + 0.03 * lvl - 0.12 * look);
    S.headYaw.step(dt); S.headPitch.step(dt);
    // la barbe : poussée par la vitesse de la tête, elle rebondit puis se pose
    const dP = (S.headPitch.x - prevHeadPitch) / Math.max(dt, 1e-3), dY = (S.headYaw.x - prevHeadYaw) / Math.max(dt, 1e-3);
    prevHeadPitch = S.headPitch.x; prevHeadYaw = S.headYaw.x;
    S.beardX.v += -dP * 0.15; S.beardZ.v += dY * 0.12;
    S.beardX.target = -0.04 * S.lean.x; S.beardZ.target = 0;
    S.beardX.step(dt); S.beardZ.step(dt);

    // ---- la pose du corps ----
    for (const b of bones) b.quaternion.identity();
    const drop = Math.max(0, PELVIS_Y - 0.04 - logTop) * sm;   // le dessous du manteau se pose sur la bûche
    B.root.position.set(0, -drop, -0.02 * sm);
    setEuler(B.spine, S.lean.x * 0.6 + S.breath.x * 0.01, 0, S.sway.x * 0.6);
    setEuler(B.chest, S.lean.x * 0.4 - S.breath.x * 0.015, 0, S.sway.x * 0.4);
    setEuler(B.neck, S.headPitch.x * 0.35, S.headYaw.x * 0.4, -S.sway.x * 0.5);
    setEuler(B.head, S.headPitch.x * 0.65, S.headYaw.x * 0.6, -S.sway.x * 0.3);
    if (B.cape) {   // la pèlerine : elle suit la tête avec un temps de retard, et se balance avec le buste
      S.capeYaw.target = 0.45 * S.headYaw.x; S.capePitch.target = 0.25 * S.headPitch.x + 0.02 * S.breath.x; S.capeRoll.target = -0.5 * S.sway.x;
      S.capeYaw.step(dt); S.capePitch.step(dt); S.capeRoll.step(dt);
      setEuler(B.cape, S.capePitch.x, S.capeYaw.x, S.capeRoll.x);
    }
    setEuler(B.beard, S.beardX.x + S.pushX.x, 0, S.beardZ.x + S.pushZ.x);
    // les épaules montent un peu en jouant (les bras portent la flûte)
    // les épaules s'enroulent vers l'avant et montent un peu : c'est ce qui permet à des
    // bras courts d'atteindre une flûte tenue devant une grosse barbe
    setEuler(B['shoulder.L'], 0, -0.75 * sm, 0.1 * sm); setEuler(B['shoulder.R'], 0, 0.75 * sm, -0.1 * sm);

    // ---- les jambes : assis, les pieds posés devant la bûche ----
    for (const [s, sx] of [['L', 1], ['R', -1]]) {
      const standFoot = tipOf(B['shin.' + s]);   // la pose debout : déjà au sol
      const sitFoot = V(sx * 0.115, 0.065, 0.11);
      const target = standFoot.lerp(sitFoot, sm);
      if (sm > 0.001) ik2(B['thigh.' + s], B['shin.' + s], target, V(0, 0.2, 1));
      // le pied reste à plat
      B['foot.' + s].quaternion.copy(mq(B['shin.' + s]).invert());
    }

    // ---- la flûte : de la bouche (sur la barbe) vers le bas et l'avant ----
    // elle suit la tête ; son inclinaison est ajustée par les collisions
    const hq = mq(B.head), hp = mpos(B.head);
    // les mains se calent sur la flûte ; on essaie plusieurs inclinaisons et on garde
    // celle qui ne fait rien traverser et laisse les mains sur la flûte
    const handsStep = (tL, tR, advance) => {
      S.handL.forEach((s_, i) => (s_.target = tL.getComponent(i))); S.handR.forEach((s_, i) => (s_.target = tR.getComponent(i)));
      const hL = advance ? V(...S.handL.map((s_) => s_.step(dt))) : tL, hR = advance ? V(...S.handR.map((s_) => s_.step(dt))) : tR;
      ik2(B['upperarm.L'], B['forearm.L'], hL, V(body.pole[0], body.pole[1], body.pole[2]));
      ik2(B['upperarm.R'], B['forearm.R'], hR, V(-body.pole[0], body.pole[1], body.pole[2]));
      for (const s of ['L', 'R']) {
        if (!body.fist) { B['hand.' + s].quaternion.setFromEuler(new THREE.Euler(-0.6 * sm, 0, 0)); continue; }
        // le poing tourne pour que son tunnel suive la flûte (pouce vers la bouche), en douceur avec sm
        const local = mq(B['forearm.' + s]).invert().multiply(handQ[s]);
        B['hand.' + s].quaternion.identity().slerp(local, sm);
      }
    };
    const pose = (pitch) => {
      flute.start.copy(hp.clone().add(V(...body.mouth).applyQuaternion(hq)));        // l'embouchure, devant la barbe
      const d = V(body.fluteSide || 0, -Math.cos(pitch), Math.sin(pitch)).normalize().applyQuaternion(hq);   // un peu de côté : les mains ne cachent plus la barbe
      flute.end.copy(flute.start.clone().addScaledVector(d, body.flute));
      const fd = flute.end.clone().sub(flute.start).normalize();
      const grip = (u, sx) => {
        const G = flute.start.clone().lerp(flute.end, u);
        if (!body.fist) return G.add(V(sx * 0.03, -0.01, -0.03).applyQuaternion(hq));
        const s = sx > 0 ? 'L' : 'R';
        // repère du poing : z le long de la flûte vers la bouche, y vers l'épaule
        const sh = mpos(B['upperarm.' + s]).sub(G); const y = sh.sub(fd.clone().multiplyScalar(sh.dot(fd))).normalize();
        const z = fd.clone().negate(), x = y.clone().cross(z).normalize();
        handQ[s].setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
        // les doigts jouent : le poing roule de quelques degrés autour de la flûte, en rythme
        const roll = (body.fingerRoll || 0) * sm * Math.sin(2 * Math.PI * 1.7 * t + (s === 'L' ? 0 : 1.9));
        handQ[s].multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), roll));
        return G.sub(fistOff(s).applyQuaternion(handQ[s]));          // le poignet, pour que le tunnel tombe sur la flûte
      };
      // le trajet des mains suit un arc : elles s'écartent et avancent d'abord, contournent
      // le ventre, puis reviennent sur la flûte (jamais en ligne droite à travers le corps)
      // courbe de Bézier : le point de contrôle est devant et sous la prise, la main monte
      // sur la flûte par l'avant (jamais par le côté, où sont la barbe et le ventre)
      const via = (rest, g, sx) => {
        const k = sx < 0 && body.ctrlR ? body.ctrlR : body.ctrl;   // main haute (gauche) / main basse (droite)
        const c = g.clone().add(V(sx * k[0], k[1], k[2]).applyQuaternion(hq)), t = sm, u = 1 - t;
        return rest.clone().multiplyScalar(u * u).addScaledVector(c, 2 * u * t).addScaledVector(g, t * t);
      };
      return [via(REST_HAND.L, grip(body.grips[0], 1), 1), via(REST_HAND.R, grip(body.grips[1], -1), -1)];
    };
    const cost = (m) => 4 * (m['foreL/torsoL'] + m['foreR/torsoR'] + m['handL/torsoL'] + m['handR/torsoR'] + m['foreL/beard'] + m['foreR/beard'] + m['handL/beard'] + m['handR/beard'] + m['flute/beard'] + m['flute/torsoL'] + m['flute/torsoR'] + m['foreL/foreR'] + m['handL/handR']) + (m.gripL || 0) + (m.gripR || 0);
    if (sm > 0.05) {
      let best = S.flutePitch.target, bestC = Infinity;
      for (let pc = 0.12; pc <= 0.95; pc += 0.083) {
        const [tL, tR] = pose(pc); handsStep(tL, tR, false);
        const c_ = cost(measure()) + 0.002 * Math.abs(pc - S.flutePitch.x);   // préférer rester près de l'angle actuel
        if (c_ < bestC) { bestC = c_; best = pc; }
      }
      S.pitchCmd.target = best;
    }
    S.pitchCmd.step(dt); S.flutePitch.target = S.pitchCmd.x; S.flutePitch.step(dt);
    const [tL0, tR0] = pose(S.flutePitch.x);
    const av = (k) => V(...S[k].map((s_) => s_.step(dt)));
    const tL = tL0.clone().add(av('avoidL')), tR = tR0.clone().add(av('avoidR'));
    handsStep(tL, tR, true);
    // la manche frôle-t-elle la barbe ? on règle la cible du décalage pour l'image suivante (lissé par le ressort)
    {
      const c = capsules();
      for (const s of ['L', 'R']) {
        const fore = c['fore' + s], [p, q, d] = closestSegSeg(fore[0], fore[1], c.beard[0], c.beard[1]);
        const pen = fore[2] + c.beard[2] - d, k = 'avoid' + s;
        const cur = V(...S[k].map((s_) => s_.target));
        const tgt = pen > -0.006 ? cur.add(p.clone().sub(q).normalize().multiplyScalar(pen + 0.006)) : cur.multiplyScalar(0.9);
        // les deux poings ne se cognent pas : chacun s'écarte de la moitié du contact
        {
          const hc = c['hand' + s], ho = c['hand' + (s === 'L' ? 'R' : 'L')], [hp, hq, hd] = closestSegSeg(hc[0], hc[1], ho[0], ho[1]);
          const hpen = hc[2] + ho[2] - hd;
          if (hpen > -0.004) tgt.add(hp.clone().sub(hq).normalize().multiplyScalar((hpen + 0.004) * 0.5));
        }
        tgt.clampLength(0, 0.08);
        S[k].forEach((s_, i) => (s_.target = tgt.getComponent(i) * sm));   // actif dès qu'il s'assied ; retombe à zéro quand il n'y a plus de contact
      }
    }
    // la barbe est souple : une manche qui la frôle l'écarte (au lieu de la traverser)
    const beardPen = () => { const c = capsules(); return ['foreL', 'foreR', 'handL', 'handR'].reduce((a, n) => a + pen(c[n], c.beard), 0); };
    const setB = (px, pz) => setEuler(B.beard, S.beardX.x + px, 0, S.beardZ.x + pz);
    let px = S.pushX.x, pz = S.pushZ.x; setB(px, pz);
    if (beardPen() > 0.0005) {
      let best = [0, 0], bestC = Infinity;
      for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {   // la barbe peut s'écarter jusqu'à ±0,72 rad
        const ax = i * 0.12, az = j * 0.12; setB(ax, az);
        const c_ = beardPen() * 50 + Math.hypot(ax, az) * 0.02;
        if (c_ < bestC) { bestC = c_; best = [ax, az]; }
      }
      S.pushX.target = best[0]; S.pushZ.target = best[1];
    } else { S.pushX.target = 0; S.pushZ.target = 0; }
    // la barbe va vite à l'écart (elle est poussée), et revient en douceur
    S.pushX.f = S.pushZ.f = (S.pushX.target !== 0 || S.pushZ.target !== 0) ? 9 : 2.5;
    S.pushX.step(dt); S.pushZ.step(dt); setB(S.pushX.x, S.pushZ.x);
    const solved = measure();
    return solved;
  }
  /* (fin de update) */
  function __unused() {
    // l'inclinaison trouvée devient la nouvelle cible : la flûte glisse, elle ne saute pas
  }

  // ---------- les capsules visibles (pour vérifier) ----------
  const debug = new THREE.Group(); debug.visible = false;
  const dbgMats = { ok: new THREE.LineBasicMaterial({ color: '#7fe08a' }), bad: new THREE.LineBasicMaterial({ color: '#ff5a5a' }) };
  const dbgLines = {};
  function drawDebug(m) {
    if (!debug.visible) return;
    const bad = new Set(); for (const [k, v] of Object.entries(m)) if (v > 0.003) k.split('/').forEach((n) => bad.add(n));
    for (const [k, [a, b, r]] of Object.entries(prim)) {
      let L = dbgLines[k];
      if (!L) { L = new THREE.LineSegments(new THREE.BufferGeometry(), dbgMats.ok); dbgLines[k] = L; debug.add(L); }
      const pts = []; const ax = b.clone().sub(a); const n = ax.length() > 1e-5 ? ax.clone().normalize() : V(0, 1, 0);
      const u = V(1, 0, 0).cross(n).lengthSq() > 0.1 ? V(1, 0, 0).cross(n).normalize() : V(0, 0, 1).cross(n).normalize(); const w = n.clone().cross(u);
      for (const c of [a, b]) for (let i = 0; i < 16; i++) { const t0 = (i / 16) * Math.PI * 2, t1 = ((i + 1) / 16) * Math.PI * 2;
        pts.push(c.clone().addScaledVector(u, Math.cos(t0) * r).addScaledVector(w, Math.sin(t0) * r), c.clone().addScaledVector(u, Math.cos(t1) * r).addScaledVector(w, Math.sin(t1) * r)); }
      for (let i = 0; i < 4; i++) { const t0 = (i / 4) * Math.PI * 2; const o = u.clone().multiplyScalar(Math.cos(t0) * r).addScaledVector(w, Math.sin(t0) * r); pts.push(a.clone().add(o), b.clone().add(o)); }
      L.geometry.setFromPoints(pts); L.material = bad.has(k) ? dbgMats.bad : dbgMats.ok;
    }
  }
  // diagnostic : où l'avant-bras touche-t-il la barbe ?
  function probe(s = 'L') {
    const c = capsules(), f = c['fore' + s], [p, q, d] = closestSegSeg(f[0], f[1], c.beard[0], c.beard[1]);
    const t = p.distanceTo(f[0]) / Math.max(1e-6, f[0].distanceTo(f[1]));
    const sh = mpos(B['upperarm.' + s]), reach = B['upperarm.' + s].userData.len + B['forearm.' + s].userData.len;
    return { pen: f[2] + c.beard[2] - d, t, reach: tipOf(B['forearm.' + s]).distanceTo(sh) / reach, av: S['avoid' + s].map((x) => +x.x.toFixed(3)) };
  }
  // les outils du squelette, pour composer d'autres gestes (gestures.js) sans dupliquer la cinématique
  const tools = { ik2, aim, mpos, tipOf, mq, setEuler, capsules, pen, PAIRS };
  return { mesh, bones: B, update, measure, flute, debug, drawDebug, springs: S, probe, tools };
}
