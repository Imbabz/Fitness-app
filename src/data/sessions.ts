import type { Block, Exercise, Session, Workout } from '../types';
import { EXERCISE_BY_ID } from './exercises';
import { CIRCUIT_WARMUP } from './circuit';
import { formatOf, specOf } from './hiit';

/*
 * Session composition. The exercise content itself lives in exercises.ts —
 * this file only decides which movements belong to which session, and in what
 * order.
 *
 * NON-NEGOTIABLE: the spine block renders last within every gym session.
 * `orderBlocks` below enforces it structurally so a future edit to these arrays
 * cannot break it by accident. Loaded flexion on a cold spine is the specific
 * thing this programme exists to avoid.
 */

export const BLOCK_ORDER: Record<Block, number> = {
  warmup: 0,
  main: 1,
  mobility: 2,
  spine: 3, // always last — see CLAUDE.md rule 2
};

export const BLOCK_LABEL: Record<Block, string> = {
  warmup: 'Warm-up',
  main: 'Main work',
  spine: 'Spine block',
  mobility: 'Restore',
};

function pick(ids: string[]): Exercise[] {
  const found = ids.map((id) => {
    const ex = EXERCISE_BY_ID[id];
    if (!ex) throw new Error(`Unknown exercise id: ${id}`);
    return ex;
  });
  // Stable sort by block, so spine work lands last regardless of array order.
  return found
    .map((ex, i) => ({ ex, i }))
    .sort((a, b) => BLOCK_ORDER[a.ex.block] - BLOCK_ORDER[b.ex.block] || a.i - b.i)
    .map(({ ex }) => ex);
}

export const SESSIONS: Session[] = [
  {
    id: 'A',
    mode: 'day',
    title: 'Pull',
    subtitle: 'Lats, mid-back, elbows',
    durationMin: 60,
    exercises: pick([
      'a-cardio',
      'a-shoulder-prep',
      'a-lat-pulldown',
      'a-cable-row',
      'a-pullups',
      'a-hammer-wrist',
      'a-jefferson',
      'a-deadlift',
    ]),
  },
  {
    id: 'B',
    mode: 'day',
    title: 'Push',
    subtitle: 'Chest, shoulders, cuff',
    durationMin: 60,
    exercises: pick([
      'b-cardio',
      'b-band-pull-aparts',
      'b-bench',
      'b-dips',
      'b-shoulder-press',
      'b-external-rotation',
      'b-jefferson',
      'b-rdl',
    ]),
  },
  {
    id: 'C',
    mode: 'day',
    title: 'Mixed',
    subtitle: 'Grip, carries, hips',
    durationMin: 60,
    exercises: pick([
      'c-cardio',
      'c-wrist-prep',
      'c-chinups',
      'c-chest-supported-row',
      'c-farmers-carry',
      'c-pinch-block',
      'c-jefferson',
      'c-hip-thrust',
    ]),
  },
  {
    id: 'daily',
    mode: 'night',
    title: 'Restore',
    subtitle: 'McGill Big 3 · every day',
    durationMin: 20,
    // Cat-cow first: McGill's cat-camel is a motion exercise done BEFORE the
    // Big 3, to get the spine moving freely rather than to stretch it.
    //
    // The Jefferson curl is in the spine block, so `pick()` sorts it last here
    // exactly as it does in the gym sessions — and the evening is the right
    // time for it. Discs rehydrate overnight and are at their most pressurised
    // in the morning (see MorningWarning); by the end of the day they are least
    // vulnerable to flexion, which is when graded loaded flexion belongs.
    exercises: pick([
      'd-cat-cow',
      'd-cobra',
      'd-deadbug',
      'd-side-plank',
      'd-bird-dog',
      'd-wall-glides',
      'd-jefferson',
    ]),
  },
  {
    // The owner's mother's leg circuit, from her physiotherapist — see the
    // header of data/maman.ts. Night, outside the A/B/C rotation and outside
    // the daily streak. Run as a real circuit, as prescribed: one set of each,
    // then back to the top, three times.
    id: 'maman',
    mode: 'night',
    title: 'Rééducation maman',
    subtitle: 'Jambe droite · escalier, fentes, élastiques',
    durationMin: 20,
    fixed: true,
    circuit: { format: 'sequential', level: 'beginner', rounds: 3 },
    exercises: pick([
      'm-step-knee-raise',
      'm-step-leg-side',
      'm-lunge-rock',
      'm-band-knee-raise',
      'm-band-adduct',
    ]),
  },
];

export const SESSION_BY_ID: Record<string, Session> = Object.fromEntries(
  SESSIONS.map((s) => [s.id, s]),
);

export const GYM_SESSIONS = SESSIONS.filter((s) => s.mode === 'day');
export const DAILY_SESSION = SESSION_BY_ID['daily'] as Session;
/** Other evening sessions, offered beside the daily routine. */
export const EXTRA_NIGHT_SESSIONS = SESSIONS.filter((s) => s.mode === 'night' && s.id !== 'daily');

/** The A → B → C rotation, in order. */
export const ROTATION: Array<'A' | 'B' | 'C'> = ['A', 'B', 'C'];

/** Distinct blocks in a session, in render order. Drives the progress arc. */
export function blocksOf(session: Session): Block[] {
  const seen: Block[] = [];
  for (const ex of session.exercises) {
    if (!seen.includes(ex.block)) seen.push(ex.block);
  }
  return seen;
}


/**
 * A circuit, as a Session.
 *
 * Everything downstream — the journey, the trailhead, tuning, history — works
 * on Sessions, so a workout becomes one here rather than growing a parallel
 * code path. `pick()` does the block sort, which means a station that is
 * somehow not main-block work still cannot jump ahead of the spine block.
 *
 * The warm-up is prepended and is not one of the stored ids: it is structural,
 * for the reason given in circuit.ts. Unknown ids are dropped rather than
 * thrown on, because a stored circuit must survive the library changing under
 * it.
 */
export function workoutSession(workout: Workout): Session | null {
  const stations = workout.exerciseIds.filter((id) => EXERCISE_BY_ID[id]);
  if (stations.length === 0) return null;

  const spec = specOf(workout.config);
  const format = formatOf(workout.config);
  const detail = spec.timed
    ? `${spec.rounds} × ${spec.work}s · ${spec.rest}s rest`
    : `${spec.rounds} rounds · ${spec.rest}s rest`;

  return {
    id: workout.id,
    mode: 'day',
    title: workout.name,
    subtitle: `${format.label} · ${detail}`,
    // Replaced by hiitSession() once the config is applied; this is only what
    // shows before the circuit is resolved.
    durationMin: Math.max(1, Math.round((spec.rounds * stations.length * (spec.work + spec.rest)) / 60)),
    exercises: pick([CIRCUIT_WARMUP, ...stations]),
  };
}
