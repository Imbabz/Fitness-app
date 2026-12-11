import type { Exercise } from '../types';

/*
 * ─────────────────────────────────────────────────────────────────────────────
 * RÉÉDUCATION MAMAN — a separate pool, for somebody else.
 *
 * The owner's mother is rehabbing her right leg, and the owner asked for her
 * physiotherapist's circuit to live in the app as its own evening session
 * (December 2026, explicit sign-off under CLAUDE.md rule 1). It is not part of
 * the L5-S1 programme, and the way it is wired keeps it apart:
 *
 *   · These are deliberately NOT in `EXERCISES`. That array is what the swap
 *     and add pickers offer; putting a stair knee raise in it would put it in
 *     every main-block picker of the owner's own sessions. Like the circuit
 *     pool, they resolve through `EXERCISE_BY_ID` so history and trackers find
 *     them, and they are offered nowhere else.
 *   · The session is `fixed` (see sessions.ts): no swap, add, remove, reorder
 *     or tuning. It is somebody else's prescription, the same standing as the
 *     `p-` items — do not edit the numbers to match this app's conventions.
 *   · Block 'main', because it is strengthening — the Restore interstitial
 *     ("nothing here should feel like effort") would tell her the opposite —
 *     and because the circuit conversion (`hiitSession`) only touches main.
 *     None is load-tracked, so progression readiness never fires on them.
 *
 * The prescription, as given: the whole circuit three times, ten of each, the
 * right leg first and both sides if she can. The text is in French because
 * she is the one reading it.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export const MAMAN_EXERCISES: Exercise[] = [
  {
    id: 'm-step-knee-raise',
    name: 'Montée de genou à la marche',
    block: 'main',
    prescription: '3 × 10 · jambe droite d’abord',
    tracking: 'reps',
    sets: 3,
    repScheme: [10, 10, 10],
    restSeconds: 30,
    execution:
      'Face à la marche, une main sur la rampe. Monte le genou jusqu’à ce que la cuisse soit ' +
      'à l’horizontale, genou plié à 90°, puis repose le pied doucement. Dix fois, puis ' +
      'change de jambe si tu fais les deux côtés.',
    cue: 'Cuisse à l’horizontale, le dos reste droit.',
    why:
      'La jambe qui monte travaille les fléchisseurs de hanche ; celle qui reste au sol tient ' +
      'tout le poids du corps sur un pied. Les deux côtés comptent pour la jambe droite : ' +
      'la soulever, et la porter. La rampe est là pour l’équilibre, pas pour tirer.',
    animation: 'stepKneeRaise',
    loadTracked: false,
  },
  {
    id: 'm-step-leg-side',
    name: 'Jambe tendue sur le côté',
    block: 'main',
    prescription: '3 × 10 · jambe droite d’abord',
    tracking: 'reps',
    sets: 3,
    repScheme: [10, 10, 10],
    restSeconds: 30,
    execution:
      'L’escalier à côté de toi, une main sur la rampe. Écarte la jambe tendue sur le côté, ' +
      'pointe du pied vers l’avant, puis ramène-la lentement. Le buste ne penche pas vers la ' +
      'rampe. Dix fois, puis tourne-toi pour l’autre jambe.',
    cue: 'Le buste reste droit, la jambe fait le travail.',
    why:
      'Écarter la jambe fait travailler le moyen fessier, le muscle qui garde le bassin à ' +
      'niveau à chaque pas. S’il faiblit d’un côté, la marche se met à boiter de ce côté-là. ' +
      'Si le buste penche, c’est le tronc qui fait le mouvement à la place de la hanche.',
    animation: 'stepLegSide',
    loadTracked: false,
  },
  {
    id: 'm-lunge-rock',
    name: 'Fente avant puis arrière',
    block: 'main',
    prescription: '3 × 10 · en alternant les jambes',
    tracking: 'reps',
    sets: 3,
    repScheme: [10, 10, 10],
    restSeconds: 30,
    execution:
      'Pieds décalés, un devant, un derrière. Bascule le poids vers l’avant en pliant la jambe ' +
      'de devant, la jambe arrière tendue. Puis bascule vers l’arrière en pliant la jambe de ' +
      'derrière. Un aller-retour compte pour un. Change de pied devant à chaque tour.',
    cue: 'Le genou de devant reste au-dessus du pied.',
    why:
      'Passer d’un pied sur l’autre en pliant le genou, c’est le geste de la marche, des ' +
      'escaliers et du relever de chaise. Il renforce les cuisses et les fessiers des deux ' +
      'jambes et entraîne l’équilibre en même temps. Un genou qui part en dedans ou dépasse ' +
      'loin devant le pied prend la charge à la place du muscle.',
    animation: 'lunge',
    loadTracked: false,
  },
  {
    id: 'm-band-knee-raise',
    name: 'Montée de genou, petit élastique',
    block: 'main',
    prescription: '3 × 10 · jambe droite d’abord',
    tracking: 'reps',
    sets: 3,
    repScheme: [10, 10, 10],
    restSeconds: 30,
    execution:
      'Le petit élastique autour des pieds, une main en appui sur la table ou un dossier. ' +
      'Monte le genou à 90° contre l’élastique, puis repose le pied sans le laisser claquer. ' +
      'Dix fois, puis l’autre jambe si tu fais les deux côtés.',
    cue: 'Monte contre l’élastique, redescends lentement.',
    why:
      'Le même geste qu’à la marche, avec une résistance en plus : l’élastique fait travailler ' +
      'la montée et oblige à freiner la descente. C’est ce contrôle qui sert à lever le pied ' +
      'pour une marche ou un trottoir sans accrocher.',
    animation: 'bandKneeRaise',
    loadTracked: false,
  },
  {
    id: 'm-band-adduct',
    name: 'Jambe ramenée, grand élastique',
    block: 'main',
    prescription: '3 × 10 · jambe droite d’abord',
    tracking: 'reps',
    sets: 3,
    repScheme: [10, 10, 10],
    restSeconds: 30,
    execution:
      'Le grand élastique accroché au pied de la table, l’autre bout à la cheville. Debout de ' +
      'côté, la jambe attachée du côté de la table. Pars jambe écartée et ramène-la tendue à ' +
      'côté de l’autre, puis laisse-la repartir lentement. Dix fois, puis l’autre côté.',
    cue: 'Jambe tendue, retour lent.',
    why:
      'Ramener la jambe fait travailler les adducteurs, à l’intérieur de la cuisse. Avec le ' +
      'moyen fessier de l’exercice sur le côté, ils tiennent le bassin et le genou alignés ' +
      'quand on est sur un pied. Le retour lent compte autant que l’effort.',
    animation: 'bandLegAdduct',
    loadTracked: false,
  },
];
