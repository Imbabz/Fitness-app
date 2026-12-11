import type { AmbientKind, SynthKind } from './lib/ambient';
import type { HiitConfig } from './data/hiit';
import type { LibraryCredentials } from './lib/library';

export type Mode = 'day' | 'night';

export type Block = 'warmup' | 'main' | 'spine' | 'mobility';

export type TrackingMode = 'reps' | 'hold' | 'distance' | 'duration' | 'interval';

export type View = 'home' | 'session' | 'routine' | 'history' | 'settings' | 'builder';

export interface Exercise {
  id: string;
  name: string;
  block: Block;
  /** Human-readable summary, e.g. "3 × 12 · rest 90 sec". */
  prescription: string;
  /** Drives which tracker the stage renders. */
  tracking: TrackingMode;
  sets: number;
  /**
   * One entry per set. [12,12,12] for straight sets, [6,4,2] for McGill's
   * descending format. Never collapse this to `sets × reps` — see CLAUDE.md.
   */
  repScheme: number[];
  /** Per rep, for tracking: 'hold'. */
  holdSeconds?: number;
  /** Whole-set duration, for tracking: 'duration'. */
  durationSeconds?: number;
  /** Target metres per set, for tracking: 'distance'. */
  distanceM?: number;
  /** Seconds per phase. Drives the metronome bar on the rep counter. */
  tempo?: { down: number; up: number };
  restSeconds: number;
  execution: string;
  /** The one thing to hold in your head mid-set. */
  cue?: string;
  /** Rationale. Part of the product — it is what makes the user comply. */
  why?: string;
  /** Key into the animation registry. */
  animation: string;
  loadTracked: boolean;
  /**
   * Side-specific work (side plank, bird dog, dead bug). Both sides must be
   * completed before the set counts. Only meaningful for tracking: 'hold'.
   */
  bilateral?: boolean;
  /**
   * This exercise is a station in a circuit: one bout per visit, then on to the
   * next station, looping back until every round is done.
   *
   * Set only by `hiitSession()`, never in seed data. It is a separate flag
   * rather than `tracking === 'interval'` because a sequential circuit is
   * rep-counted, not timed, and must still loop.
   */
  circuit?: boolean;
  /**
   * Suggested stand-ins, by exercise id — the movements that genuinely cover the
   * same pattern. A **suggestion, not a gate**: anything in the same block may
   * be substituted. These are surfaced first because "which one actually
   * replaces this" is knowledge worth keeping, not a restriction worth imposing.
   *
   * Must sit in the same block, or the suggestion could not be honoured.
   */
  alternates?: string[];
}

export type { HiitConfig };

/**
 * A circuit: an ordered list of stations and the format to run them in.
 *
 * Stored rather than seeded, because the whole point is building your own. The
 * built-in presets use the same shape but live in data/presets.ts and are never
 * written to state, so they cannot be edited away by accident.
 *
 * Only ids are stored. The exercises themselves resolve through
 * EXERCISE_BY_ID at render time, so an entry that stops existing disappears
 * from the circuit rather than corrupting it.
 */
export interface Workout {
  id: string;
  name: string;
  /** One line under the name in the list. */
  note?: string;
  exerciseIds: string[];
  config: HiitConfig;
  /** A preset. Not stored, not editable, not deletable. */
  builtIn?: boolean;
  createdAt?: string;
}

export interface Session {
  /**
   * 'A' | 'B' | 'C' | 'daily' for the seeded programme, or a workout's id for a
   * circuit. Kept wide so a circuit is a Session like any other and the whole
   * journey, history and tuning pipeline works on it unchanged.
   */
  id: string;
  mode: Mode;
  title: string;
  subtitle: string;
  durationMin: number;
  exercises: Exercise[];
  /**
   * Somebody else's prescription (the maman session): no swap, add, remove,
   * reorder or tuning. The trailhead hides the controls and the context
   * refuses the edits, so the guard does not live only in a view.
   */
  fixed?: boolean;
  /** A seeded circuit format, used when the user has not set one of their own. */
  circuit?: HiitConfig;
}

export interface LoggedSet {
  exerciseId: string;
  setIndex: number;
  reps: number;
  weightKg: number | null;
  completedAt: string;
}

export interface CompletedSession {
  sessionId: string;
  /** YYYY-MM-DD, local time. */
  date: string;
  startedAt: string;
  finishedAt: string;
  sets: LoggedSet[];
  note?: string;
  painFlag: boolean;
  /**
   * exerciseId → the repScheme that was prescribed when this session was
   * finished. Frozen here so "was it clean?" is judged against the target of
   * the day, not against whatever the exercise has been adjusted to since.
   *
   * Absent on sessions logged before adjustments existed; those fall back to
   * the exercise's current scheme, which is what they were judged by anyway.
   */
  targets?: Record<string, number[]>;
}

export interface ActiveSession {
  sessionId: string;
  startedAt: string;
  sets: LoggedSet[];
  /** -1 is the trailhead, exercises.length is the summit. */
  stageIndex: number;
}

/**
 * User adjustments to an exercise's prescribed numbers. Every field is optional
 * and absent means "use the seed value", so clearing one restores the original.
 *
 * Deliberately limited to how much work and for how long. Movement selection,
 * ordering, block and tempo are medical decisions and are not adjustable here.
 */
export interface ExerciseTuning {
  /** One entry per set, so `sets` stays derived. Never collapse to a count. */
  repScheme?: number[];
  holdSeconds?: number;
  durationSeconds?: number;
  distanceM?: number;
  restSeconds?: number;
}

export interface Settings {
  /** Fallback when an exercise has no restSeconds of its own. */
  restDefaultSeconds: number;
  /** Duration timer finishing sound. Off by default — see BUILD_SPEC §5.3. */
  soundOnTimerEnd: boolean;
  haptics: boolean;
  /** exerciseId → auto-chain preference for the hold timer. */
  autoChain: Record<string, boolean>;
  /**
   * exerciseId → beep through the last seconds of that exercise's timers.
   * Per exercise rather than global: a rest timer you want to hear during
   * deadlifts is not one you want during the nightly routine.
   */
  countdown: Record<string, boolean>;
  /** What plays while a session is open. Off by default. */
  ambient: AmbientKind;
  /**
   * A texture laid under your own music. Only ever a texture, never a pad or a
   * second track: rain and surf have no key, so they cannot clash with whatever
   * the music is doing. Two arbitrary recordings would.
   */
  ambientLayer: 'off' | SynthKind;
  /**
   * Per-block overrides. The main block can carry something with more weight
   * than the spine block wants, and one choice for a whole session cannot say
   * that. Absent entries fall back to `ambient`.
   */
  ambientByBlock: Partial<Record<Block, AmbientKind>>;
  /**
   * The remote catalogue, when one is configured. The key is a credential:
   * it is stored on this device only, never committed, and stripped from any
   * export. See supabase/schema.sql.
   */
  library: LibraryCredentials | null;
  /**
   * Play your own music the way a music app does: through the iPhone's silent
   * switch, and onward when the screen locks. Costs the filter and reverb — see
   * player.ts. On by default, because hearing it at all beats shaping it.
   */
  musicAppMode: boolean;
}

export interface AppState {
  version: 1;
  mode: Mode;
  /** YYYY-MM-DD the manual mode override was set. Expires the next day. */
  modeOverrideDate: string | null;
  history: CompletedSession[];
  activeSession: ActiveSession | null;
  /** exerciseId → last used kg. */
  lastWeights: Record<string, number>;
  /** exerciseId → adjusted prescription. Absent entries use the seed values. */
  tuning: Record<string, ExerciseTuning>;
  /**
   * sessionId → the exercises that session contains, in order. Absent means
   * "as seeded". This one field covers adding, removing, replacing and
   * reordering: each is just a different edit to the same list.
   *
   * Order within it is honoured only *within* a block. `resolveSession()`
   * sorts by block first, so no stored composition — however written, imported
   * or corrupted — can lift spine work off the end. See CLAUDE.md rule 2.
   */
  composition: Record<string, string[]>;
  /**
   * sessionId → interval settings. Absent means the session runs as straight
   * sets, which is the default and the only thing the night routine can do.
   *
   * Only the main block is converted; see `hiitSession()` and the note in
   * data/hiit.ts for why the spine block and the warm-up are never touched.
   */
  hiit: Record<string, HiitConfig>;
  /**
   * Circuits built in the app. The presets are not in here — they are seed
   * data — so this list is exactly what the user made and nothing else.
   */
  workouts: Workout[];
  streak: { current: number; longest: number; lastDailyDate: string | null };
  settings: Settings;
}
