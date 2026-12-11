import type { ReactNode } from 'react';
import { Figure, Ground, Head, LoopOverride, Prop, type AnimProps } from './primitives';
import './animations.css';

/*
 * One stick figure per movement. 64×64, 2-3 stroke elements, pure CSS keyframes
 * (see animations.css).
 *
 * Design rule that keeps these honest: every animated limb is a RIGID group
 * rotating about its proximal joint, or a rigid body translating. Nothing is
 * ever animated in a way that detaches an endpoint from what it is attached to.
 * Where a real movement needs a joint the stick figure does not have, nested
 * groups are used (see `roll` and `hinge`) rather than faking it.
 *
 * Day loops run 1.8-2.4s and snap. Night loops run 2.8-3.2s and breathe.
 */

const legs = (hipX = 32, hipY = 38, footY = 54, spread = 6) => (
  <>
    <line x1={hipX} y1={hipY} x2={hipX - spread} y2={footY} />
    <line x1={hipX} y1={hipY} x2={hipX + spread} y2={footY} />
  </>
);

// ── Day · warm-up ──────────────────────────────────────────────────────────

const bike = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2} className={className}>
    <Ground y={58} />
    <Prop>
      <circle cx={36} cy={46} r={8} />
      <line x1={40} y1={29} x2={46} y2={25} />
    </Prop>
    <Head cx={20} cy={16} r={4.5} />
    <line x1={21} y1={20.5} x2={28} y2={34} />
    <line x1={22} y1={23} x2={40} y2={29} />
    <g className="ra-bike-leg">
      <polyline points="28,34 36,40 36,46" />
    </g>
    <g className="ra-bike-crank">
      <line x1={36} y1={46} x2={36} y2={39} />
    </g>
  </Figure>
);

const scapRetract = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.2} className={className}>
    <Ground />
    <Head />
    <line x1={32} y1={17} x2={32} y2={38} />
    {legs()}
    <g className="ra-open-l">
      <polyline points="32,22 20,22 20,31" />
    </g>
    <g className="ra-open-r">
      <polyline points="32,22 44,22 44,31" />
    </g>
  </Figure>
);

const pullApart = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2} className={className}>
    <Ground />
    <Head />
    <line x1={32} y1={17} x2={32} y2={38} />
    {legs()}
    <Prop>
      <path d="M16 26 Q32 21 48 26" />
    </Prop>
    <g className="ra-open-l">
      <line x1={32} y1={22} x2={16} y2={26} />
    </g>
    <g className="ra-open-r">
      <line x1={32} y1={22} x2={48} y2={26} />
    </g>
  </Figure>
);

const wristRotate = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={1.8} className={className}>
    <line x1={20} y1={48} x2={32} y2={32} />
    <g className="ra-wrist-hand">
      <polyline points="32,32 42,25 48,27" />
      <line x1={42} y1={25} x2={44} y2={18} />
    </g>
  </Figure>
);

// ── Day · main work ────────────────────────────────────────────────────────

const pull = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.2} className={className}>
    <Ground />
    <Prop>
      <line x1={10} y1={14} x2={54} y2={14} className="ra-pull-bar" />
    </Prop>
    <Head cx={32} cy={21} />
    <line x1={32} y1={26} x2={32} y2={42} />
    {legs(32, 42, 54, 7)}
    <g className="ra-pull-arm-l">
      <line x1={32} y1={30} x2={14} y2={14} />
    </g>
    <g className="ra-pull-arm-r">
      <line x1={32} y1={30} x2={50} y2={14} />
    </g>
  </Figure>
);

const pullup = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.4} className={className}>
    <Prop>
      <line x1={10} y1={12} x2={54} y2={12} />
    </Prop>
    <g className="ra-pullup-body">
      <Head cx={32} cy={24} />
      <line x1={32} y1={29} x2={32} y2={42} />
      {legs(32, 42, 56, 5)}
    </g>
    <g className="ra-pullup-arm-l">
      <line x1={22} y1={12} x2={32} y2={29} />
    </g>
    <g className="ra-pullup-arm-r">
      <line x1={42} y1={12} x2={32} y2={29} />
    </g>
  </Figure>
);

const row = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.2} className={className}>
    <Ground y={58} />
    <Prop>
      <line x1={56} y1={22} x2={56} y2={50} />
    </Prop>
    <Head cx={20} cy={20} />
    <line x1={20} y1={25} x2={20} y2={42} />
    <line x1={20} y1={42} x2={36} y2={44} />
    <line x1={36} y1={44} x2={36} y2={54} />
    <g className="ra-row-arm">
      <polyline points="20,28 34,25 46,29" />
      <line x1={44} y1={23} x2={44} y2={35} />
    </g>
  </Figure>
);

const curl = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2} className={className}>
    <Ground />
    <Head />
    <line x1={32} y1={17} x2={32} y2={38} />
    {legs()}
    <line x1={32} y1={22} x2={24} y2={34} />
    <g className="ra-curl-forearm">
      <line x1={24} y1={34} x2={20} y2={46} />
      <line x1={16} y1={46} x2={24} y2={46} />
    </g>
  </Figure>
);

const press = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.2} className={className}>
    <Ground />
    <Prop>
      <line x1={12} y1={42} x2={50} y2={42} />
    </Prop>
    <Head cx={16} cy={37} r={4.5} />
    <line x1={21} y1={39} x2={42} y2={39} />
    <line x1={42} y1={39} x2={50} y2={47} />
    <line x1={50} y1={47} x2={50} y2={54} />
    <g className="ra-press-arm">
      <line x1={24} y1={38} x2={24} y2={24} />
      <line x1={17} y1={24} x2={31} y2={24} />
    </g>
  </Figure>
);

const dip = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.2} className={className}>
    <Prop>
      <line x1={14} y1={24} x2={28} y2={24} />
      <line x1={36} y1={24} x2={50} y2={24} />
    </Prop>
    <g className="ra-dip-body">
      <Head cx={32} cy={13} r={4.5} />
      <line x1={32} y1={17.5} x2={32} y2={34} />
      {legs(32, 34, 46, 4)}
    </g>
    <g className="ra-dip-arm-l">
      <line x1={24} y1={24} x2={32} y2={18} />
    </g>
    <g className="ra-dip-arm-r">
      <line x1={40} y1={24} x2={32} y2={18} />
    </g>
  </Figure>
);

const shoulderPress = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.2} className={className}>
    <Ground y={54} />
    <Prop>
      <line x1={44} y1={20} x2={44} y2={44} />
    </Prop>
    <Head cx={32} cy={16} />
    <line x1={32} y1={21} x2={32} y2={38} />
    {legs(32, 38, 50, 6)}
    <g className="ra-shoulder-arm-l">
      <polyline points="32,24 20,30 20,20" />
      <line x1={15} y1={20} x2={25} y2={20} />
    </g>
    <g className="ra-shoulder-arm-r">
      <polyline points="32,24 44,30 44,20" />
      <line x1={39} y1={20} x2={49} y2={20} />
    </g>
  </Figure>
);

const externalRotation = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2} className={className}>
    <Ground />
    <Head />
    <line x1={32} y1={17} x2={32} y2={38} />
    {legs()}
    <line x1={32} y1={22} x2={26} y2={32} />
    <g className="ra-extrot-forearm">
      <line x1={26} y1={32} x2={40} y2={34} />
    </g>
  </Figure>
);

const carry = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2} className={className}>
    <Ground />
    <Head />
    <line x1={32} y1={17} x2={32} y2={36} />
    <g className="ra-carry-leg-l">
      <line x1={32} y1={36} x2={28} y2={54} />
    </g>
    <g className="ra-carry-leg-r">
      <line x1={32} y1={36} x2={36} y2={54} />
    </g>
    <g className="ra-carry-load">
      <line x1={27} y1={22} x2={24} y2={38} />
      <line x1={37} y1={22} x2={40} y2={38} />
      <line x1={18} y1={38} x2={30} y2={38} />
      <line x1={34} y1={38} x2={46} y2={38} />
    </g>
  </Figure>
);

const pinch = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.4} className={className}>
    <Ground y={58} />
    <g className="ra-pinch-lift">
      <line x1={32} y1={10} x2={32} y2={30} />
      <polyline points="28,30 32,34 36,30" />
      <rect x={26} y={36} width={12} height={16} rx={1.5} />
    </g>
  </Figure>
);

// ── Day · spine block ──────────────────────────────────────────────────────

const roll = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.8} className={className}>
    <Prop>
      <line x1={20} y1={54} x2={44} y2={54} />
    </Prop>
    {legs(32, 36, 54, 4)}
    <g className="ra-roll-lower">
      <line x1={32} y1={36} x2={32} y2={28} />
      <g className="ra-roll-upper">
        <line x1={32} y1={28} x2={32} y2={20} />
        <Head cx={32} cy={15} r={4.5} />
        <g className="ra-roll-arms">
          <line x1={32} y1={22} x2={32} y2={38} />
          <line x1={27} y1={38} x2={37} y2={38} />
        </g>
      </g>
    </g>
  </Figure>
);

const hinge = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.2} className={className}>
    <Ground />
    {legs(32, 36, 54, 3)}
    <g className="ra-hinge-torso">
      <line x1={32} y1={36} x2={32} y2={18} />
      <Head cx={32} cy={13} r={4.5} />
      <g className="ra-hinge-arms">
        <line x1={32} y1={21} x2={32} y2={38} />
        <line x1={23} y1={38} x2={41} y2={38} />
      </g>
    </g>
  </Figure>
);

const hipThrust = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.2} className={className}>
    <Ground y={54} />
    <Prop>
      <line x1={8} y1={30} x2={26} y2={30} />
    </Prop>
    <g className="ra-thrust-body">
      <Head cx={13} cy={28} r={4.5} />
      <line x1={18} y1={32} x2={38} y2={34} />
      <line x1={38} y1={34} x2={46} y2={44} />
      <line x1={46} y1={44} x2={46} y2={52} />
      <line x1={32} y1={29} x2={44} y2={29} />
    </g>
  </Figure>
);

// ── Night · restore ────────────────────────────────────────────────────────

const cobra = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3} className={className}>
    <Ground />
    <line x1={34} y1={50} x2={56} y2={54} />
    <Prop>
      <line x1={22} y1={48} x2={22} y2={55} />
    </Prop>
    <g className="ra-cobra-torso">
      <line x1={34} y1={50} x2={18} y2={50} />
      <Head cx={13} cy={49} r={4.5} />
    </g>
  </Figure>
);

const deadbug = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3} className={className}>
    <Ground />
    <line x1={24} y1={44} x2={40} y2={44} />
    <Head cx={19} cy={43} r={4.5} />
    <g className="ra-deadbug-arm">
      <line x1={28} y1={44} x2={28} y2={30} />
    </g>
    <g className="ra-deadbug-leg">
      <polyline points="36,44 36,32 46,32" />
    </g>
  </Figure>
);

const plank = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3} className={className}>
    <Ground y={58} />
    <g className="ra-plank-body">
      <polyline points="14,54 20,42 38,46 52,52" />
      <Head cx={20} cy={37} r={4.5} />
    </g>
  </Figure>
);

const birddog = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3.2} className={className}>
    <Ground />
    <line x1={22} y1={38} x2={44} y2={38} />
    <line x1={22} y1={38} x2={22} y2={54} />
    <line x1={44} y1={38} x2={44} y2={54} />
    <Head cx={17} cy={36} r={4.5} />
    <g className="ra-birddog-arm">
      <line x1={22} y1={38} x2={6} y2={36} />
    </g>
    <g className="ra-birddog-leg">
      <line x1={44} y1={38} x2={60} y2={36} />
    </g>
  </Figure>
);

/*
 * Cat-cow. Hands and knees are planted, so the shoulders and hips are fixed and
 * the only genuinely free ends are the head and the tailbone — which is also
 * where the movement actually reads. Both rotate about their own joint, so
 * nothing detaches, and they share keyframe percentages so the round and the
 * arch arrive together rather than chasing each other.
 *
 * The loop rests on the rounded pose and passes through flat to the arch at
 * 50%, which is both the pose worth freezing on for reduced motion and the half
 * of the movement that is harder to recognise from a still.
 */
const catCow = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3} className={className}>
    <Ground />
    <line x1={22} y1={38} x2={44} y2={38} />
    <line x1={22} y1={38} x2={22} y2={54} />
    <line x1={44} y1={38} x2={44} y2={54} />
    <g className="ra-catcow-neck">
      <line x1={22} y1={38} x2={14} y2={34} />
      <Head cx={10.5} cy={32} r={4.5} />
    </g>
    <g className="ra-catcow-tail">
      <line x1={44} y1={38} x2={52} y2={36} />
    </g>
  </Figure>
);

const wallslide = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3} className={className}>
    <Ground />
    <Prop>
      <line x1={14} y1={6} x2={14} y2={56} />
    </Prop>
    <Head cx={22} cy={16} />
    <line x1={22} y1={21} x2={22} y2={40} />
    <line x1={22} y1={40} x2={27} y2={54} />
    <line x1={22} y1={40} x2={19} y2={54} />
    <g className="ra-glide-arm">
      <polyline points="22,24 34,24 34,14" />
    </g>
  </Figure>
);

const standExt = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.6} className={className}>
    <Ground />
    {legs(32, 38, 54, 5)}
    <g className="ra-standext-torso">
      <line x1={32} y1={38} x2={32} y2={17} />
      <Head />
      <polyline points="32,26 23,32 29,38" />
      <polyline points="32,26 41,32 35,38" />
    </g>
  </Figure>
);

const downDog = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3.2} className={className}>
    <Ground />
    <g className="ra-downdog">
      <line x1={32} y1={24} x2={13} y2={54} />
      <Head cx={20} cy={41} r={4.5} />
      <line x1={32} y1={24} x2={45} y2={42} />
      <line x1={45} y1={42} x2={50} y2={54} />
    </g>
  </Figure>
);

const nerveGlide = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.4} className={className}>
    <Ground y={58} />
    <Prop>
      <line x1={10} y1={38} x2={30} y2={38} />
      <line x1={12} y1={38} x2={12} y2={56} />
    </Prop>
    <g className="ra-glide-torso">
      <line x1={22} y1={38} x2={22} y2={20} />
      <Head cx={22} cy={15} r={4.5} />
    </g>
    <line x1={22} y1={38} x2={36} y2={38} />
    <g className="ra-glide-shin">
      <line x1={36} y1={38} x2={36} y2={52} />
      <line x1={36} y1={52} x2={43} y2={52} />
    </g>
  </Figure>
);

const walk = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2} className={className}>
    <Ground />
    <Head />
    <line x1={32} y1={17} x2={32} y2={36} />
    <g className="ra-carry-leg-l">
      <line x1={32} y1={36} x2={28} y2={54} />
    </g>
    <g className="ra-carry-leg-r">
      <line x1={32} y1={36} x2={36} y2={54} />
    </g>
    <g className="ra-walk-arm-l">
      <line x1={32} y1={22} x2={26} y2={34} />
    </g>
    <g className="ra-walk-arm-r">
      <line x1={32} y1={22} x2={38} y2={34} />
    </g>
  </Figure>
);

const pushup = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.2} className={className}>
    <Ground y={54} />
    <g className="ra-pushup-body">
      <Head cx={14} cy={30} r={4.5} />
      <line x1={19} y1={32} x2={48} y2={40} />
      <line x1={48} y1={40} x2={54} y2={52} />
    </g>
    <line x1={22} y1={34} x2={22} y2={54} />
  </Figure>
);

const lateralRaise = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.2} className={className}>
    <Ground />
    <Head />
    <line x1={32} y1={17} x2={32} y2={38} />
    {legs()}
    <g className="ra-raise-arm-l">
      <line x1={32} y1={23} x2={22} y2={38} />
      <line x1={18} y1={38} x2={26} y2={38} />
    </g>
    <g className="ra-raise-arm-r">
      <line x1={32} y1={23} x2={42} y2={38} />
      <line x1={38} y1={38} x2={46} y2={38} />
    </g>
  </Figure>
);

const kneeHug = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3} className={className}>
    <Ground y={52} />
    <Head cx={12} cy={44} r={4.5} />
    <line x1={17} y1={45} x2={34} y2={46} />
    <g className="ra-kneehug">
      <polyline points="34,46 40,32 30,26" />
      <line x1={26} y1={31} x2={34} y2={25} />
    </g>
  </Figure>
);

const childPose = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3.2} className={className}>
    <Ground y={52} />
    <g className="ra-childpose">
      <polyline points="12,44 30,48 44,44" />
      <Head cx={12} cy={40} r={4.5} />
      <line x1={44} y1={44} x2={46} y2={52} />
    </g>
  </Figure>
);

const frontPlank = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3} className={className}>
    <Ground y={52} />
    <Prop>
      <line x1={16} y1={44} x2={16} y2={52} />
    </Prop>
    <g className="ra-frontplank">
      <Head cx={12} cy={30} r={4.5} />
      <line x1={16} y1={33} x2={50} y2={44} />
      <line x1={50} y1={44} x2={52} y2={52} />
    </g>
  </Figure>
);

const squat = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.6} className={className}>
    <Ground />
    <g className="ra-squat-body">
      <Head cx={30} cy={14} />
      <line x1={30} y1={19} x2={32} y2={36} />
      <line x1={30} y1={22} x2={46} y2={22} />
    </g>
    <g className="ra-squat-thigh">
      <line x1={32} y1={36} x2={28} y2={45} />
    </g>
    <line x1={28} y1={45} x2={30} y2={54} />
  </Figure>
);

// ── Night · deep stretches ─────────────────────────────────────────────────
//
// Cinq tenues longues, toutes au rythme de nuit. Un seul groupe articulé
// chacune, sauf l'ouverture de poitrine qui en a deux : la main est posée sur
// un montant et ne peut donc pas voyager avec le buste.

/** Fente genou à terre : le bassin se glisse sous le buste. */
const hipFlexor = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3} className={className}>
    <Ground y={52} />
    {/* Jambe arrière, genou au sol. Jambe avant, pied planté. Les deux sont
        fixes : ce qui bouge dans cet étirement, c'est le bassin. */}
    <polyline points="32,36 22,50 14,52" />
    <polyline points="32,36 44,40 44,52" />
    <g className="ra-hipflex-torso">
      <line x1={32} y1={36} x2={32} y2={17} />
      <Head />
      <polyline points="32,24 40,30 44,38" />
    </g>
  </Figure>
);

/** 90/90 : assis, le buste s'incline sur le tibia avant. */
const hip9090 = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3} className={className}>
    <Ground y={52} />
    <line x1={32} y1={44} x2={17} y2={48} />
    <line x1={17} y1={48} x2={20} y2={52} />
    <line x1={32} y1={44} x2={48} y2={47} />
    <line x1={48} y1={47} x2={47} y2={52} />
    <g className="ra-9090-torso">
      <line x1={32} y1={44} x2={32} y2={25} />
      <Head cx={32} cy={20} r={4.4} />
      <line x1={32} y1={30} x2={41} y2={41} />
    </g>
  </Figure>
);

/** Chiffre 4 au sol : la cheville croisée sur le genou, le tout vers la poitrine. */
const figureFour = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3} className={className}>
    <Ground y={52} />
    <Head cx={12} cy={44} r={4.4} />
    <line x1={17} y1={45} x2={34} y2={46} />
    {/* Les deux jambes partent de la même hanche et tournent ensemble : le
        croisement est une forme rigide, il ne se défait pas en route. */}
    <g className="ra-fig4-leg">
      <polyline points="34,46 43,30 47,45" />
      {/* La jambe croisée monte franchement du bassin puis redescend en
          barre sur le genou porteur : c'est le croisement qui fait lire le
          « 4 », et à 30 px il faut qu'il ne touche pas le tronc. */}
      <polyline points="34,46 27,33 41,29" />
    </g>
  </Figure>
);

/** Ouverture de poitrine au montant de porte. */
const doorwayPec = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3} className={className}>
    <Ground y={54} />
    <Prop>
      <line x1={50} y1={6} x2={50} y2={54} />
    </Prop>
    {legs(32, 40, 54, 5)}
    {/* Le buste tourne autour de la hanche, et le bras contre-tourne de
        l'exact même angle autour de l'épaule, aux mêmes pourcentages et avec
        la même courbe. Sans cette égalité la main quitte le montant, ce qui
        est la seule chose que cet étirement ne peut pas faire. */}
    <g className="ra-pec-torso">
      <line x1={32} y1={40} x2={32} y2={17} />
      <Head />
      <g className="ra-pec-arm">
        <polyline points="32,23 42,19 50,22" />
      </g>
    </g>
  </Figure>
);

/** Livre ouvert : couché sur le côté, le bras du dessus balaie. */
const openBook = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3} className={className}>
    <Ground y={52} />
    <Head cx={13} cy={42} r={4.4} />
    <line x1={18} y1={43} x2={34} y2={44} />
    {/* Genoux pliés et empilés : c'est eux qui verrouillent le bas du dos,
        et c'est pour ça qu'ils sont dessinés. */}
    <polyline points="34,44 44,36 52,44" />
    {/* Le bras part franchement en avant et en haut, pas couché sur le
        tronc : à plat il disparaissait dedans, et une figure dont le membre
        animé est invisible au repos ne dit rien. */}
    <g className="ra-book-arm">
      <line x1={22} y1={43} x2={33} y2={32} />
    </g>
  </Figure>
);

// ── Aventure · le Grand Camphrier ──────────────────────────────────────────
//
// Prototype : le personnage de l'histoire à la place du stickman, sur le
// squelette exact des tractions. Mêmes groupes, mêmes classes, mêmes origines :
// les articulations ne bougent pas d'un pixel, seul le dessin change. C'est ce
// qui permet de dessiner un animal sans jamais rien enseigner de faux.

/** Le momonga aux tractions : silhouette d'encre, une touche d'ambre. */
const momongaPullup = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={2.4} className={className}>
    <Prop>
      <line x1={10} y1={12} x2={54} y2={12} />
    </Prop>
    <g className="ra-pullup-body">
      {/* La queue plate du momonga, puis le corps : une seule masse. */}
      <path d="M32 43 C35 47, 36 52, 33 57" strokeWidth={4.2} />
      <path d="M26 31 C25 38, 26.5 44, 32 45 C37.5 44, 39 38, 38 31 C36 28.6, 28 28.6, 26 31Z" fill="currentColor" stroke="none" />
      {/* La membrane, repliée le long des flancs. */}
      <path d="M26.4 31 L22.6 41.6 L27 43Z M37.6 31 L41.4 41.6 L37 43Z" fill="currentColor" stroke="none" opacity={0.5} />
      <line x1={29} y1={44} x2={27.4} y2={51} strokeWidth={3.2} />
      <line x1={35} y1={44} x2={36.6} y2={51} strokeWidth={3.2} />
      {/* La tête ronde, deux oreilles rondes, deux yeux en réserve de papier. */}
      <circle cx={32} cy={23} r={5.6} fill="currentColor" stroke="none" />
      <circle cx={27.4} cy={18.4} r={2.1} fill="currentColor" stroke="none" />
      <circle cx={36.6} cy={18.4} r={2.1} fill="currentColor" stroke="none" />
      <circle cx={29.8} cy={23.4} r={1.05} className="ridge-paper-fill" stroke="none" />
      <circle cx={34.2} cy={23.4} r={1.05} className="ridge-paper-fill" stroke="none" />
      {/* La sacoche : le seul éclat de la palette du camphrier. */}
      <rect x={35.4} y={36} width={4.4} height={3.8} rx={1} className="ridge-eclat-camphrier" stroke="none" />
    </g>
    <g className="ra-pullup-arm-l">
      <line x1={22} y1={12} x2={32} y2={29} strokeWidth={3.4} />
    </g>
    <g className="ra-pullup-arm-r">
      <line x1={42} y1={12} x2={32} y2={29} strokeWidth={3.4} />
    </g>
  </Figure>
);

// ── Night · Rééducation maman ──────────────────────────────────────────────

/** Side view, facing right. Thigh rotates about the hip, shin nested about
 *  the knee and counter-rotated so the lower leg hangs plumb at 90°. */
const kneeRaise =
  (step: boolean) =>
  ({ size, className }: AnimProps) => (
    <Figure size={size} loop={3} className={className}>
      <Ground />
      {step && (
        <Prop>
          <polyline points="46,56 46,48 54,48 54,40 60,40" />
        </Prop>
      )}
      <Head cx={30} cy={12} />
      <line x1={30} y1={17} x2={30} y2={36} />
      <line x1={30} y1={22} x2={36} y2={32} />
      <line x1={30} y1={36} x2={30} y2={56} />
      <g className="ra-knee-thigh">
        <line x1={30} y1={36} x2={30} y2={46} />
        <g className="ra-knee-shin">
          <line x1={30} y1={46} x2={30} y2={56} />
        </g>
      </g>
    </Figure>
  );

/** Front view. One straight leg rotates about its hip. `stair` swings it out
 *  (abduction); `table` starts it out against the band and brings it back in. */
const legSide =
  (prop: 'stair' | 'table') =>
  ({ size, className }: AnimProps) => (
    <Figure size={size} loop={3} className={className}>
      <Ground />
      <Prop>
        {prop === 'stair' ? (
          <polyline points="4,56 4,48 12,48 12,40 20,40" />
        ) : (
          <>
            <line x1={46} y1={36} x2={62} y2={36} />
            <line x1={58} y1={36} x2={58} y2={56} />
          </>
        )}
      </Prop>
      <Head cx={28} />
      <line x1={28} y1={17} x2={28} y2={38} />
      <line x1={28} y1={22} x2={20} y2={34} />
      <line x1={28} y1={22} x2={36} y2={34} />
      <line x1={28} y1={38} x2={24} y2={56} />
      <g className={prop === 'stair' ? 'ra-side-abduct' : 'ra-side-adduct'}>
        <line x1={28} y1={38} x2={32} y2={56} />
      </g>
    </Figure>
  );

/**
 * Side view, split stance, rocking from a back lunge (0%) to a front lunge
 * (50%). Both feet stay planted, so each leg is a closed chain: the shin
 * rotates about the fixed foot and the thigh, nested, about the knee, with
 * angles solved per keyframe so the hip lands exactly on the translating
 * torso. Keyframes are generated, linear, and share percentages — see the
 * CSS block for why.
 */
const lunge = ({ size, className }: AnimProps) => (
  <Figure size={size} loop={3.2} className={className}>
    <Ground />
    <g className="ra-lunge-body">
      <Head cx={32} cy={11.9} />
      <line x1={32} y1={16.9} x2={32} y2={35.9} />
      <polyline points="32,21 37,28 33,34" />
    </g>
    <g className="ra-lunge-bs">
      <line x1={20} y1={56} x2={28.3} y2={47.3} />
      <g className="ra-lunge-bt">
        <line x1={28.3} y1={47.3} x2={32} y2={35.9} />
      </g>
    </g>
    <g className="ra-lunge-fs">
      <line x1={44} y1={56} x2={40.3} y2={44.6} />
      <g className="ra-lunge-ft">
        <line x1={40.3} y1={44.6} x2={32} y2={35.9} />
      </g>
    </g>
  </Figure>
);

export const ANIMATIONS: Record<string, (p: AnimProps) => ReactNode> = {
  bike,
  scapRetract,
  pullApart,
  wristRotate,
  pull,
  pullup,
  row,
  curl,
  press,
  dip,
  shoulderPress,
  externalRotation,
  carry,
  pinch,
  roll,
  hinge,
  hipThrust,
  cobra,
  deadbug,
  plank,
  birddog,
  catcow: catCow,
  wallslide,
  standext: standExt,
  downdog: downDog,
  nerveglide: nerveGlide,
  walk,
  pushup,
  latraise: lateralRaise,
  kneehug: kneeHug,
  childpose: childPose,
  frontplank: frontPlank,
  hipflexor: hipFlexor,
  hip9090,
  figurefour: figureFour,
  doorwaypec: doorwayPec,
  openbook: openBook,
  momongaPullup,
  squat,
  stepKneeRaise: kneeRaise(true),
  bandKneeRaise: kneeRaise(false),
  stepLegSide: legSide('stair'),
  bandLegAdduct: legSide('table'),
  lunge,
};

/** Renders the animation for a key, or a neutral placeholder if it is missing.
 *  A typo in seed data must never take the stage down mid-session. */
export function ExerciseAnimation({
  animation,
  size = 64,
  className,
  loopSeconds,
}: {
  animation: string;
  size?: number;
  className?: string;
  /** Play one repetition over this many seconds instead of the figure's own
   *  loop. Pass an exercise's tempo so the demonstration matches the work. */
  loopSeconds?: number;
}) {
  const Anim = ANIMATIONS[animation];
  const figure = Anim ? (
    <>{Anim({ size, ...(className !== undefined ? { className } : {}) })}</>
  ) : (
    <Figure size={size} className={className}>
      <Head />
      <line x1={32} y1={17} x2={32} y2={38} />
      {legs()}
    </Figure>
  );

  if (loopSeconds === undefined) return figure;
  return <LoopOverride.Provider value={loopSeconds}>{figure}</LoopOverride.Provider>;
}
