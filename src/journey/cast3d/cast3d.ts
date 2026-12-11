import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  Plane,
  Quaternion,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  Uint16BufferAttribute,
  Uint8BufferAttribute,
  Vector3,
  Vector4,
  type Color,
  type IUniform,
  type Texture,
} from 'three';
import { makeRig, type Rig } from './rig';
import { makeJack, type JackRig } from './jack-rig';
import { makeFirminGestures, makeJackGestures, type Props, type Seg } from './gestures';
import { noteScene } from '../../lib/sceneDiag';
import fPos from '../../assets/cast3d/firmin-pos.bin?url';
import fIdx from '../../assets/cast3d/firmin-idx.bin?url';
import fSkin from '../../assets/cast3d/firmin-skin.bin?url';
import fVis from '../../assets/cast3d/firmin-vis.bin?url';
import fCol from '../../assets/cast3d/firmin-col.bin?url';
import fA0 from '../../assets/cast3d/firmin-alb-0.webp';
import fA45 from '../../assets/cast3d/firmin-alb-45.webp';
import fA90 from '../../assets/cast3d/firmin-alb-90.webp';
import fA135 from '../../assets/cast3d/firmin-alb-135.webp';
import fA180 from '../../assets/cast3d/firmin-alb-180.webp';
import fA225 from '../../assets/cast3d/firmin-alb-225.webp';
import fA270 from '../../assets/cast3d/firmin-alb-270.webp';
import fA315 from '../../assets/cast3d/firmin-alb-315.webp';
import F_GEO from '../../assets/cast3d/firmin-geo.json';
import F_BONES from '../../assets/cast3d/firmin-bones.json';
import F_ALIGN from '../../assets/cast3d/firmin-align.json';
import F_VIEWS from '../../assets/cast3d/firmin-views.json';
import jPos from '../../assets/cast3d/jack-pos.bin?url';
import jIdx from '../../assets/cast3d/jack-idx.bin?url';
import jSkin from '../../assets/cast3d/jack-skin.bin?url';
import jVis from '../../assets/cast3d/jack-vis.bin?url';
import jCol from '../../assets/cast3d/jack-col.bin?url';
import jSide from '../../assets/cast3d/jack-alb-side.webp';
import jSideR from '../../assets/cast3d/jack-alb-side-R.webp';
import jBack from '../../assets/cast3d/jack-alb-back.webp';
import jFront from '../../assets/cast3d/jack-alb-front.webp';
import jTop from '../../assets/cast3d/jack-alb-top.webp';
import J_GEO from '../../assets/cast3d/jack-geo.json';
import J_BONES from '../../assets/cast3d/jack-bones.json';
import J_DIMS from '../../assets/cast3d/jack-dims.json';

/*
 * Firmin et Jack, en volume, dans la clairière.
 *
 * Ce sont les modèles de la scène du soir (Firmin v11, Jack v5) — pièces séparées
 * liées chacune à leurs os, collisions vérifiées — et leurs fichiers de squelette et
 * de gestes sont copiés tels quels depuis le prototype (Magellan/prototypes/firmin-3d) :
 * une nouvelle itération du modèle arrive ici par une copie, sans rien refaire.
 *
 * Sur le téléphone, on charge leur version légère : la dernière subdivision de la
 * topologie défaite (Magellan/prototypes/firmin-3d/lite.py), quatre fois moins de
 * sommets (Firmin 104 000, Jack 26 000), mêmes os, même peinture, sommet pour sommet.
 *
 * La peinture est projetée depuis les vues peintes (huit pour Firmin, cinq pour Jack),
 * puis éclairée par la lumière de la clairière — le ciel, le feu, le liseré tourné vers
 * le feu — avec les mêmes uniformes que les plans peints : tout le monde est éclairé
 * par le même feu. Ce qui passe sous le sol (la cloche du manteau quand il s'agenouille)
 * est coupé au niveau du sol.
 */

export interface Light {
  ambient: IUniform<Color>;
  skyColor: IUniform<Color>;
  skyDir: IUniform<Vector3>;
  fireColor: IUniform<Color>;
  firePos: IUniform<Vector3>;
  fire: IUniform<number>;
}

interface Geo { n: number; quads: number; lo: number[]; sc: number[] }

async function fetchGz(url: string): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') throw new Error('DecompressionStream indisponible (iOS < 16.4)');
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`${url} : ${res.status}`);
  const stream = res.body!.pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
const pause = () => new Promise((r) => setTimeout(r, 0));

/** Géométrie compacte : positions 16 bits en différences, quads codés par rapport au plus grand indice vu. */
function decode(G: Geo, pos16: Uint8Array, idx: Uint8Array, skin: Uint8Array): BufferGeometry {
  const n = G.n;
  const dq = new Uint16Array(pos16.buffer, pos16.byteOffset, pos16.byteLength / 2);
  const pos = new Float32Array(n * 3);
  for (let c = 0; c < 3; c++) {
    let acc = 0;
    for (let v = 0; v < n; v++) { acc = (acc + dq[c * n + v]!) & 0xffff; pos[v * 3 + c] = G.lo[c]! + acc * G.sc[c]!; }
  }
  const e = new Uint32Array(idx.buffer, idx.byteOffset, idx.byteLength / 4);
  const flat = new Uint32Array(e.length);
  for (let k = 0, hw = -1; k < e.length; k++) { const i = hw + 1 - e[k]!; flat[k] = i; if (i > hw) hw = i; }
  const ix = new Uint32Array(G.quads * 6);
  for (let q = 0; q < G.quads; q++) {
    const a = flat[q * 4]!, b = flat[q * 4 + 1]!, c = flat[q * 4 + 2]!, d = flat[q * 4 + 3]!;
    ix.set([a, b, c, a, c, d], q * 6);
  }
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) for (let k = 0; k < 4; k++) { si[v * 4 + k] = skin[k * n + v]!; sw[v * 4 + k] = skin[(4 + k) * n + v]! / 255; }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(new BufferAttribute(ix, 1));
  g.setAttribute('skinIndex', new Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new Float32BufferAttribute(sw, 4));
  g.computeVertexNormals();
  return g;
}

const VS = (attrs: string, copy: string) => /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  #include <clipping_planes_pars_vertex>
  varying vec3 vRest, vRestN, vN, vW, vCol; ${attrs}
  void main(){
    vCol = aCol; ${copy}
    vec3 objectNormal = normal;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    vec3 transformed = position;
    #include <skinning_vertex>
    vRest = position; vRestN = normal;
    vN = normalize(mat3(modelMatrix) * objectNormal);
    vec4 w = modelMatrix * vec4(transformed, 1.0); vW = w.xyz;
    vec4 mvPosition = viewMatrix * w;
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }`;

/** La lumière de la clairière sur un volume : la même que celle des plans peints. */
const LIGHT = /* glsl */ `
  uniform vec3 uAmbient, uSkyColor, uSkyDir, uFireColor, uFirePos; uniform float uFire;
  vec3 campLight(vec3 alb, vec3 n, vec3 w){
    vec3 toFire = uFirePos - w; float d = length(toFire); vec3 lf = toFire / max(d, 1e-3);
    float att = uFire / (1.0 + d * d * 0.09);
    // la lumière enveloppe un peu (wrap) : un personnage peint n'a pas d'ombre noire
    float sky = max((dot(n, normalize(uSkyDir)) + 0.35) / 1.35, 0.0);
    float fire = max((dot(n, lf) + 0.2) / 1.2, 0.0) * att;
    vec3 V = normalize(cameraPosition - w);
    float rim = pow(1.0 - max(dot(n, V), 0.0), 2.2) * max(dot(n, lf), 0.0) * att;
    return alb * (uAmbient * 0.82 + uSkyColor * sky + uFireColor * fire * 1.6) + uFireColor * rim * 1.1;
  }`;

function lightUniforms(L: Light) {
  return { uAmbient: L.ambient, uSkyColor: L.skyColor, uSkyDir: L.skyDir, uFireColor: L.fireColor, uFirePos: L.firePos, uFire: L.fire };
}

export interface Cast {
  group: Group;
  firmin: Group;
  jack: Group;
  /** Résolu quand les deux sont chargés et posés. */
  ready: Promise<void>;
  update(now: number, dt: number, firminAction: string, jackAction: string, level: number): void;
  dispose(): void;
}

/** Une pose figée, pour fondre d'un geste au suivant au lieu de sauter. */
interface Snapshot { q: Quaternion[]; root: Vector3 }

export function makeCast(L: Light, groundY: number): Cast {
  const owned: Array<{ dispose: () => void }> = [];
  let dead = false;
  const keep = <T extends { dispose: () => void }>(x: T) => {
    if (dead) x.dispose();   // arrivé après la fermeture : rendu aussitôt
    else owned.push(x);
    return x;
  };
  // la scène peut être refermée pendant le chargement (repli, étape suivante) : on s'arrête là
  const alive = () => {
    if (dead) throw new Error('scène refermée pendant le chargement');
  };
  const clip = [new Plane(new Vector3(0, 1, 0), -groundY)];
  const loader = new TextureLoader();
  const tex = (url: string) => new Promise<Texture>((ok) => loader.load(url, (t) => { t.colorSpace = SRGBColorSpace; t.anisotropy = 4; ok(keep(t)); }));

  const group = new Group();
  const firmin = new Group();
  const jack = new Group();
  const props = new Group();
  firmin.add(props);
  group.add(firmin, jack);
  firmin.visible = jack.visible = false;

  // ---------- les accessoires : du bois peint, éclairé comme le reste ----------
  const woodMat = (hex: string) =>
    keep(
      new ShaderMaterial({
        uniforms: { ...lightUniforms(L), uCol: { value: new Vector3().fromArray(hexRGB(hex)) } },
        clipping: true,
        clippingPlanes: clip,
        vertexShader: /* glsl */ `
          #include <clipping_planes_pars_vertex>
          varying vec3 vN, vW;
          void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
            vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
            #include <clipping_planes_vertex>
          }`,
        fragmentShader: /* glsl */ `
          #include <clipping_planes_pars_fragment>
          uniform vec3 uCol; varying vec3 vN, vW; ${LIGHT}
          void main(){
            #include <clipping_planes_fragment>
            gl_FragColor = vec4(campLight(uCol, normalize(vN), vW), 1.0);
          }`,
      }),
    );
  const WOOD = { staff: woodMat('#a07a5a'), peg: woodMat('#c8ad86'), handle: woodMat('#a5805e'), head: woodMat('#8a6446'), flute: woodMat('#d6ae80'), log: woodMat('#8b6a4e') };
  const unitCyl = keep(new CylinderGeometry(1, 1.08, 1, 12, 1));
  const sticks: Record<string, Mesh> = {};
  const stick = (name: keyof typeof WOOD) => (sticks[name] ??= (() => { const m = new Mesh(unitCyl, WOOD[name]); props.add(m); return m; })());
  const placeStick = (name: keyof typeof WOOD, s: Seg | undefined) => {
    const m = stick(name);
    m.visible = !!s;
    if (!s) return;
    const d = s.b.clone().sub(s.a);
    m.position.copy(s.a).addScaledVector(d, 0.5);
    m.scale.set(s.r, d.length(), s.r);
    m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
  };
  // la bûche où il s'assied : même centre et même rayon que celle du squelette (logTop 0,18 m)
  const log = new Mesh(keep(new CylinderGeometry(0.086, 0.09, 0.56, 20, 1)), WOOD.log);
  log.position.set(0.08, 0.09, -0.2);
  log.rotation.set(0, 0.06, Math.PI / 2, 'YXZ');
  props.add(log);

  let rig: Rig | null = null;
  let jr: JackRig | null = null;
  let FG: ReturnType<typeof makeFirminGestures>['gestures'] | null = null;
  let JG: ReturnType<typeof makeJackGestures> | null = null;

  const ready = (async () => {
    // ---------- Firmin ----------
    const [pos, idx, skin, vis, col] = await Promise.all([fPos, fIdx, fSkin, fVis, fCol].map(fetchGz));
    alive();
    await pause();
    alive();
    const g = keep(decode(F_GEO as Geo, pos!, idx!, skin!));
    const n = (F_GEO as Geo).n;
    const va = new Uint8Array(n * 4), vb = new Uint8Array(n * 4), vc = new Uint8Array(n * 3);
    for (let v = 0; v < n; v++) {
      for (let k = 0; k < 4; k++) { va[v * 4 + k] = vis![k * n + v]!; vb[v * 4 + k] = vis![(4 + k) * n + v]!; }
      for (let k = 0; k < 3; k++) vc[v * 3 + k] = col![k * n + v]!;
    }
    g.setAttribute('aVisA', new Uint8BufferAttribute(va, 4, true));
    g.setAttribute('aVisB', new Uint8BufferAttribute(vb, 4, true));
    g.setAttribute('aCol', new Uint8BufferAttribute(vc, 3, true));
    const views = F_VIEWS as { H: number; NZ: number; views: Record<string, { w: number; axis: number }> };
    const align = F_ALIGN as Record<string, { dx: number; sx: number }>;
    const T = await Promise.all([fA0, fA45, fA90, fA135, fA180, fA225, fA270, fA315].map(tex));
    alive();
    const U: Record<string, IUniform> = { ...lightUniforms(L), uPx: { value: views.H / views.NZ } };
    ['0', '45', '90', '135', '180', '225', '270', '315'].forEach((k, i) => {
      U['t' + k] = { value: T[i] };
      U['v' + k] = { value: new Vector3(views.views[k]!.w, views.views[k]!.axis + align[k]!.dx, align[k]!.sx) };
    });
    const fMat = keep(
      new ShaderMaterial({
        uniforms: U,
        clipping: true,
        clippingPlanes: clip,
        vertexShader: VS('varying vec4 vVisA, vVisB; attribute vec4 aVisA, aVisB; attribute vec3 aCol;', 'vVisA = aVisA; vVisB = aVisB;'),
        fragmentShader: /* glsl */ `
          #include <clipping_planes_pars_fragment>
          uniform sampler2D t0, t45, t90, t135, t180, t225, t270, t315; uniform vec3 v0, v45, v90, v135, v180, v225, v270, v315; uniform float uPx;
          varying vec3 vRest, vRestN, vN, vW, vCol; varying vec4 vVisA, vVisB;
          ${LIGHT}
          void acc8(sampler2D t, vec3 V, float deg, float vis, vec3 n0, inout vec3 alb, inout float sum){
            float ph = radians(deg);
            vec3 d = vec3(sin(ph), 0.0, cos(ph));
            float h = vRest.x * cos(ph) - vRest.z * sin(ph);
            vec4 c = texture2D(t, vec2((V.y + h / uPx * V.z) / V.x, vRest.y / 1.3));
            float main = mod(deg, 90.0) < 1.0 ? 1.0 : 0.55;
            float face = smoothstep(0.88, 0.94, vRest.y) * (1.0 - smoothstep(1.14, 1.2, vRest.y)) * smoothstep(0.05, 0.2, vRest.z) * smoothstep(0.2, 0.45, n0.z);
            main *= deg < 1.0 ? 1.0 + 8.0 * face : 1.0 - 0.9 * face;
            float w = pow(max(dot(n0, d), 0.0), 6.0) * main * smoothstep(0.55, 0.95, c.a) * vis;
            alb += c.rgb * w; sum += w;
          }
          void main(){
            #include <clipping_planes_fragment>
            vec3 n0 = normalize(vRestN);
            vec3 alb = vec3(0.0); float sum = 0.0;
            acc8(t0, v0, 0.0, vVisA.x, n0, alb, sum); acc8(t45, v45, 45.0, vVisA.y, n0, alb, sum);
            acc8(t90, v90, 90.0, vVisA.z, n0, alb, sum); acc8(t135, v135, 135.0, vVisA.w, n0, alb, sum);
            acc8(t180, v180, 180.0, vVisB.x, n0, alb, sum); acc8(t225, v225, 225.0, vVisB.y, n0, alb, sum);
            acc8(t270, v270, 270.0, vVisB.z, n0, alb, sum); acc8(t315, v315, 315.0, vVisB.w, n0, alb, sum);
            alb = mix(pow(vCol, vec3(2.2)), alb / max(sum, 1e-4), smoothstep(0.02, 0.15, sum));
            alb *= mix(0.78, 1.0, smoothstep(0.0, 0.18, vRest.y));
            gl_FragColor = vec4(campLight(alb, normalize(vN), vW), 1.0);
          }`,
      }),
    );
    alive();
    rig = makeRig({ geometry: g, material: fMat, bonesDef: F_BONES });
    rig.mesh.frustumCulled = false;
    firmin.add(rig.mesh);
    FG = makeFirminGestures(rig).gestures;
    await pause();
    alive();

    // ---------- Jack ----------
    const [jp, ji, js, jv, jc] = await Promise.all([jPos, jIdx, jSkin, jVis, jCol].map(fetchGz));
    alive();
    await pause();
    alive();
    const h = keep(decode(J_GEO as Geo, jp!, ji!, js!));
    const m = (J_GEO as Geo).n;
    const ja = new Uint8Array(m * 4), jt = new Uint8Array(m), jcol = new Uint8Array(m * 3);
    for (let v = 0; v < m; v++) {
      for (let k = 0; k < 4; k++) ja[v * 4 + k] = jv![k * m + v]!;
      jt[v] = jv![4 * m + v]!;
      for (let k = 0; k < 3; k++) jcol[v * 3 + k] = jc![k * m + v]!;
    }
    h.setAttribute('aVis', new Uint8BufferAttribute(ja, 4, true));
    h.setAttribute('aVisT', new Uint8BufferAttribute(jt, 1, true));
    h.setAttribute('aCol', new Uint8BufferAttribute(jcol, 3, true));
    const [tS, tS2, tB, tF, tT] = await Promise.all([jSide, jSideR, jBack, jFront, jTop].map(tex));
    alive();
    const D = J_DIMS as { LEN: number; HGT: number; WID: number; S: number };
    const jMat = keep(
      new ShaderMaterial({
        uniforms: { ...lightUniforms(L), tS: { value: tS }, tS2: { value: tS2 }, tB: { value: tB }, tF: { value: tF }, tT: { value: tT }, uDim: { value: new Vector4(D.LEN, D.HGT, D.WID, D.S) } },
        clipping: true,
        clippingPlanes: clip,
        vertexShader: VS('varying vec4 vVis; varying float vVisT; attribute vec4 aVis; attribute float aVisT; attribute vec3 aCol;', 'vVis = aVis; vVisT = aVisT;'),
        fragmentShader: /* glsl */ `
          #include <clipping_planes_pars_fragment>
          uniform sampler2D tS, tS2, tB, tF, tT; uniform vec4 uDim;
          varying vec3 vRest, vRestN, vN, vW, vCol; varying vec4 vVis; varying float vVisT;
          ${LIGHT}
          void main(){
            #include <clipping_planes_fragment>
            vec3 n0 = normalize(vRestN);
            float xi = vRest.x / uDim.w + uDim.x * 0.5, yi = vRest.y / uDim.w, zi = vRest.z / uDim.w + uDim.z * 0.5;
            vec2 su = vec2(xi / uDim.x, yi / uDim.y);
            vec4 cs = mix(texture2D(tS2, su), texture2D(tS, su), smoothstep(-0.15, 0.15, n0.z));
            vec2 fu = vec2(zi / uDim.z, yi / uDim.y);
            vec4 cf = mix(texture2D(tB, fu), texture2D(tF, fu), 1.0 - smoothstep(-0.15, 0.15, n0.x));
            vec4 ct = texture2D(tT, vec2(zi / uDim.z, 1.0 - xi / uDim.x));
            float kz = smoothstep(-0.15, 0.15, n0.z), kx = 1.0 - smoothstep(-0.15, 0.15, n0.x);
            float ws = pow(abs(n0.z), 3.0) * smoothstep(0.3, 0.6, cs.a) * mix(vVis.y, vVis.x, kz);
            float wf = pow(abs(n0.x), 3.0) * smoothstep(0.3, 0.6, cf.a) * mix(vVis.w, vVis.z, kx);
            float wt = pow(max(n0.y, 0.0), 3.0) * smoothstep(0.3, 0.6, ct.a) * vVisT;
            float sum = ws + wf + wt;
            vec3 alb = mix(pow(vCol, vec3(2.2)), (cs.rgb * ws + cf.rgb * wf + ct.rgb * wt) / max(sum, 1e-4), smoothstep(0.02, 0.12, sum));
            gl_FragColor = vec4(campLight(alb * 0.95, normalize(vN), vW), 1.0);
          }`,
      }),
    );
    alive();
    jr = makeJack({ geometry: h, material: jMat, bonesDef: J_BONES });
    jr.mesh.frustumCulled = false;
    jack.add(jr.mesh);
    JG = makeJackGestures(jr);
    firmin.visible = jack.visible = true;
    noteScene(`Firmin et Jack chargés (${(F_GEO as Geo).n + (J_GEO as Geo).n} sommets)`);
  })().catch((e) => {
    if (dead) return;   // refermée exprès : rien à signaler
    noteScene(`Firmin et Jack : échec du chargement — ${e instanceof Error ? e.message : String(e)}`);
    // Une erreur ici ne doit jamais emporter la clairière : la scène continue sans eux,
    // et la cause reste lisible dans la console.
    console.error('[cast3d] Firmin et Jack n’ont pas pu se charger :', e);
  });

  // ---------- d'un geste au suivant : un fondu de pose, jamais un saut ----------
  const BLEND = 0.7;
  const snap = (bones: Record<string, { quaternion: Quaternion }>, root: { position: Vector3 }): Snapshot => ({
    q: Object.values(bones).map((b) => b.quaternion.clone()),
    root: root.position.clone(),
  });
  const blendTo = (from: Snapshot, bones: Record<string, { quaternion: Quaternion }>, root: { position: Vector3 }, k: number) => {
    const e = k * k * (3 - 2 * k);
    Object.values(bones).forEach((b, i) => b.quaternion.copy(from.q[i]!.clone().slerp(b.quaternion, e)));
    root.position.lerpVectors(from.root, root.position.clone(), e);
  };
  const state = {
    f: { action: '', since: 0, from: null as Snapshot | null, t0: 0 },
    j: { action: '', since: 0, from: null as Snapshot | null },
  };
  const unitY = new Vector3(0, 1, 0);

  function update(now: number, dt: number, fAction: string, jAction: string, level: number) {
    if (!rig || !jr || !FG || !JG) return;
    const t = now / 1000;
    const phase = (t / 2) % 1;   // les gestes bouclent en 2 s, comme dans le prototype

    // ---------- Firmin ----------
    const B = rig.bones;
    if (fAction !== state.f.action) {
      state.f = { action: fAction, since: t, from: state.f.action ? snap(B, B.root!) : null, t0: t };
    }
    let P: Props;
    if (fAction === 'flute') {
      // la scène du soir elle-même : il s'assied, sort la flûte, joue avec la musique
      rig.update(Math.min(dt, 0.1), t, 1, 0.3 + 0.7 * level);
      const f = rig.flute;
      P = { flute: (rig.springs.play?.x ?? 0) > 0.6 ? { a: f.start.clone(), b: f.end.clone(), r: f.radius } : undefined, log: true };
    } else {
      P = (FG[fAction] ?? FG.idle!)(phase);
    }
    const k = (t - state.f.since) / BLEND;
    if (state.f.from && k < 1 && fAction !== 'flute') blendTo(state.f.from, B, B.root!, k);
    placeStick('staff', P.staff);
    placeStick('peg', P.peg);
    placeStick('handle', P.mallet?.handle);
    placeStick('head', P.mallet?.head);
    placeStick('flute', P.flute);
    log.visible = !!P.log;
    void unitY;

    // ---------- Jack ----------
    const J = jr.bones;
    if (jAction !== state.j.action) state.j = { action: jAction, since: t, from: state.j.action ? snap(J, J.root!) : null };
    (JG[jAction] ?? JG.lie!)(phase);
    const kj = (t - state.j.since) / BLEND;
    if (state.j.from && kj < 1) blendTo(state.j.from, J, J.root!, kj);
  }

  return {
    group,
    firmin,
    jack,
    ready,
    update,
    dispose: () => {
      dead = true;
      owned.forEach((o) => o.dispose());
    },
  };
}

function hexRGB(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  // sRGB → linéaire, comme les textures
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((c) => Math.pow(c / 255, 2.2)) as [number, number, number];
}
