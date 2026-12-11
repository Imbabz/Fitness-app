import { Download, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../state/AppStateContext';
import { exportState, flushState, importState } from '../state/store';
import { todayKey } from '../lib/time';
import { clearSceneNotes, sceneNotes } from '../lib/sceneDiag';
import { AmbientPicker } from '../components/AmbientPicker';
import { BlockAmbient } from '../components/BlockAmbient';
import { Library } from '../components/Library';
import { SoundCheck } from '../components/SoundCheck';
import { humanBytes, MAX_TRACK_BYTES, totalBytes } from '../lib/tracks';
import { stopAmbient } from '../lib/ambient';

export function Settings() {
  const { state, setMode, updateSettings, replaceState, resetAll, resetAllTuning } = useApp();
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // The picker plays each bed as it is selected, which is the only way to
  // choose one. That preview is for this screen only — the bed proper belongs
  // to a session, so leaving here silences it again.
  useEffect(() => stopAmbient, []);

  const [stored, setStored] = useState(0);
  useEffect(() => {
    void totalBytes().then(setStored);
  });

  const doExport = () => {
    const blob = new Blob([exportState(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ridge-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doImport = async (file: File) => {
    try {
      replaceState(importState(await file.text()));
      flushState();
      setMessage('Imported.');
    } catch {
      setMessage('That file could not be read. Nothing was changed.');
    }
  };

  return (
    <div className="ridge-enter space-y-7">
      <h1 className="text-[2rem] ridge-title text-ink">Settings</h1>

      <Group title="Mode">
        <div className="grid grid-cols-2 gap-2 p-3">
          {(['day', 'night'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={[
                'flex h-12 items-center justify-center gap-2 rounded-lg text-sm font-semibold capitalize transition-colors',
                state.mode === m ? 'bg-accent text-base' : 'bg-raised text-muted',
              ].join(' ')}
            >
              {m === 'day' ? <Sun size={16} /> : <Moon size={16} />}
              {m}
            </button>
          ))}
        </div>
        <p className="border-t border-line/50 px-4 py-3 text-xs leading-relaxed text-faint">
          Defaults to day before 18:00 and night after. Choosing one here holds it for the rest of
          today, then the time-of-day default takes over again.
        </p>
      </Group>

      <Group title="Session">
        <Row label="Default rest" hint="Used when an exercise has no rest of its own.">
          <div className="flex gap-1.5">
            {[60, 90, 120].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => updateSettings({ restDefaultSeconds: s })}
                className={[
                  'h-10 w-14 rounded-lg text-sm font-semibold tabular-nums transition-colors',
                  state.settings.restDefaultSeconds === s
                    ? 'bg-accent text-base'
                    : 'bg-raised text-muted',
                ].join(' ')}
              >
                {s}s
              </button>
            ))}
          </div>
        </Row>
        <Row
          label="Adjusted exercises"
          hint="Sets, reps and rest you changed at the trailhead."
        >
          {(() => {
            const count = Object.keys(state.tuning).length;
            return count === 0 ? (
              <span className="text-sm text-faint">None</span>
            ) : (
              <button
                type="button"
                onClick={resetAllTuning}
                className="h-10 rounded-lg bg-raised px-3 text-sm font-semibold text-muted active:opacity-80"
              >
                Restore {count}
              </button>
            );
          })()}
        </Row>
        <Toggle
          label="Timer sound"
          hint="A short tone when a rest or duration timer ends."
          value={state.settings.soundOnTimerEnd}
          onChange={(v) => updateSettings({ soundOnTimerEnd: v })}
        />
        <Toggle
          label="Haptics"
          hint="A short buzz on each rep and at the end of a set."
          value={state.settings.haptics}
          onChange={(v) => updateSettings({ haptics: v })}
        />
        <Row
          label="Countdown beeps"
          hint="On everywhere by default. Switch one off on its card at the trailhead, or on the timer."
        >
          {(() => {
            const off = Object.values(state.settings.countdown).filter((v) => v === false).length;
            return (
              <span className="text-sm text-faint">{off === 0 ? 'All on' : `${off} off`}</span>
            );
          })()}
        </Row>
      </Group>

      <Group title="Ambience">
        <div className="p-3">
          <AmbientPicker manage />
        </div>
        <BlockAmbient />
        <div className="border-t border-line/50">
          <SoundCheck />
        </div>
        <p className="border-t border-line/50 px-4 py-3 text-xs leading-relaxed text-faint">
          <span className="text-muted">Adding your own:</span> pick files from this device — they
          never leave it and nothing uploads. Each is analysed on import, which is what lets a
          collection loop without an audible restart and play its calmest track last. Prefer
          several tracks of a few minutes over one long mix: they all get analysed, and the
          collection can then order them. Up to {humanBytes(MAX_TRACK_BYTES)} per file
          {stored > 0 ? `; ${humanBytes(stored)} stored so far` : ''}.
        </p>
        <p className="border-t border-line/50 px-4 py-3 text-xs leading-relaxed text-faint">
          <span className="text-muted">Where to find music you may use:</span> Alexander Nakarada
          for medieval and fantasy, Scott Buckley for cinematic — both Creative Commons with
          attribution — Musopen for classical, and Freesound (filtered to CC0) for nature. One
          trap worth knowing: a piece written in 1200 is public domain, but a modern recording of
          it is not. It is the recording that has to be free.
        </p>
        <p className="border-t border-line/50 px-4 py-3 text-xs leading-relaxed text-faint">
          Plays quietly while a session is open, and stops when you leave it. A soundtrack layers
          several sounds and follows your progress — sparse at the start, fullest through the
          middle, quiet again over the spine block — and lands on a final chord when you finish.
          A bed is one texture that never changes. Both are generated on the phone as they play,
          so they cost nothing and work with the aeroplane mode on, and your own files are read
          from this device too. Ridge never streams anything. Your files live outside the export,
          so keep the originals; and a browser can evict site data it has not seen in months.
        </p>
      </Group>

      <Group title="Library">
        <Library />
      </Group>

      <Group title="Story scene">
        <SceneDiagnostics />
      </Group>

      <Group title="Data">
        <div className="grid grid-cols-2 gap-2 p-3">
          <button
            type="button"
            onClick={doExport}
            className="flex h-12 items-center justify-center gap-2 rounded-lg bg-raised text-sm font-medium text-ink active:opacity-80"
          >
            <Download size={16} />
            Export
          </button>
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="flex h-12 items-center justify-center gap-2 rounded-lg bg-raised text-sm font-medium text-ink active:opacity-80"
          >
            <Upload size={16} />
            Import
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void doImport(f);
              e.target.value = '';
            }}
          />
        </div>
        <p className="border-t border-line/50 px-4 py-3 text-xs leading-relaxed text-faint">
          Everything lives in this browser and nowhere else. Export is the only backup there is —
          worth doing before clearing site data or changing phone.
        </p>
      </Group>

      <Group title="Danger">
        <div className="p-3">
          {confirmReset ? (
            <div className="space-y-2">
              <p className="px-1 text-sm text-muted">
                This deletes every logged session and all history. It cannot be undone.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="h-12 rounded-lg bg-raised text-sm font-medium text-ink"
                >
                  Keep it
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetAll();
                    flushState();
                    setConfirmReset(false);
                    setMessage('All data cleared.');
                  }}
                  className="h-12 rounded-lg bg-danger text-sm font-semibold text-base"
                >
                  Delete everything
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-danger/40 text-sm font-medium text-danger"
            >
              <RotateCcw size={16} />
              Reset all data
            </button>
          )}
        </div>
      </Group>

      {message && <p className="text-center text-sm text-muted">{message}</p>}

      <p className="text-center text-xs leading-relaxed text-faint">
        Ridge is a training log, not medical advice. It surfaces patterns and never adjusts a load
        on its own — those decisions stay with you and your physio.
      </p>

      {/* The service worker updates silently, so "am I on the new version?" was
          otherwise unanswerable from a phone. */}
      <p className="pb-2 text-center text-[11px] tabular-nums text-faint/70">
        Build {__BUILD_ID__} UTC
      </p>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2.5 text-[11px] font-semibold ridge-label text-faint">
        {title}
      </h2>
      <div className="divide-y divide-line/50 overflow-hidden rounded-card border border-line/50 bg-surface">
        {children}
      </div>
    </section>
  );
}

function Row({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3.5">
      <div className="min-w-0">
        <div className="text-sm font-medium text-ink">{label}</div>
        {hint && <div className="mt-0.5 text-xs text-faint">{hint}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toggle({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Row label={label} {...(hint !== undefined ? { hint } : {})}>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={label}
        onClick={() => onChange(!value)}
        /* 44 px de haut, pas 32. La piste visible en fait toujours 32, mais
           la zone qu'on touche est le bouton, et la règle des 44 px ne
           distingue pas les interrupteurs du reste. Personne ne l'avait vu
           parce que l'audit des cibles ne passait pas par les réglages. */
        className="relative grid h-11 w-14 shrink-0 place-items-center rounded-full"
      >
        <span
          className={[
            'h-8 w-14 rounded-full transition-colors',
            value ? 'bg-accent' : 'bg-raised',
          ].join(' ')}
        />
        {/*
          `left-0` n'est pas décoratif. Sans lui la pastille est positionnée
          sur sa « static position », que le navigateur calcule ici au bord
          DROIT de la piste : mesurée, elle se tenait entièrement hors de son
          interrupteur, dans les deux états, sur les trois interrupteurs de
          l'écran. Un interrupteur dont le bouton est à côté.
        */}
        <span
          className={[
            'absolute left-0 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full border border-line/50 bg-surface shadow-sm transition-transform duration-200',
            value ? 'translate-x-7' : 'translate-x-1',
          ].join(' ')}
        />
      </button>
    </Row>
  );
}

/**
 * Ce que la scène 3D a fait sur ce téléphone (lib/sceneDiag.ts) : la carte graphique,
 * la raison d'un repli sur la version CSS, le rythme d'images. Rien n'est envoyé ;
 * c'est fait pour être lu, ou capturé à l'écran.
 */
function SceneDiagnostics() {
  const [notes, setNotes] = useState(() => sceneNotes());
  return (
    <div className="space-y-2 p-3">
      {notes.length === 0 ? (
        <p className="text-xs text-faint">Nothing recorded yet. Open the evening routine, then come back here.</p>
      ) : (
        <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded-lg bg-raised p-2 text-[11px] leading-relaxed text-muted">
          {notes.join('\n')}
        </pre>
      )}
      <button
        type="button"
        onClick={() => {
          clearSceneNotes();
          setNotes([]);
        }}
        className="h-11 rounded-lg bg-raised px-4 text-sm font-medium text-ink active:opacity-80"
      >
        Clear
      </button>
    </div>
  );
}

