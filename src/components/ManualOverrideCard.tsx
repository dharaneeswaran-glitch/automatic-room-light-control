import { AlertTriangle, Lightbulb } from 'lucide-react';
import type { LampMode, LampState } from '../types/telemetry';

interface ManualOverrideCardProps {
  mode: LampMode;
  lampState: LampState;
  busy: boolean;
  onChangeMode: (mode: LampMode, lampState?: LampState) => void;
}

export function ManualOverrideCard({
  mode,
  lampState,
  busy,
  onChangeMode,
}: ManualOverrideCardProps) {
  const isManual = mode === 'MANUAL';

  return (
    <section
      aria-label="Manual Override Control"
      className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Manual Override (Low-Voltage Demo)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Switch between local sensor-driven automatic control and manual demonstration relay switching.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
          <button
            type="button"
            disabled={busy}
            onClick={() => onChangeMode('AUTOMATIC')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              !isManual
                ? 'bg-white dark:bg-[#1B212B] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Automatic Mode
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onChangeMode('MANUAL', lampState)}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              isManual
                ? 'bg-amber-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Manual Mode
          </button>
        </div>
      </div>

      {isManual ? (
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700/70 space-y-3">
          <div className="flex items-start gap-2.5 p-3 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Manual Mode Active — Automatic PIR/LDR Switching Paused</p>
              <p className="mt-0.5 text-amber-800 dark:text-amber-300/90">
                Low-voltage demonstration interface only. Disable Manual Mode to restore autonomous occupancy &amp; ambient light control.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm">
              <Lightbulb
                className={`w-4 h-4 ${
                  lampState === 'ON'
                    ? 'text-amber-500'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
                aria-hidden="true"
              />
              <span className="text-slate-600 dark:text-slate-300">
                Demo Lamp Relay Output:
              </span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {lampState}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy || lampState === 'ON'}
                onClick={() => onChangeMode('MANUAL', 'ON')}
                className="px-4 py-2 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                Turn Light ON
              </button>
              <button
                type="button"
                disabled={busy || lampState === 'OFF'}
                onClick={() => onChangeMode('MANUAL', 'OFF')}
                className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                Turn Light OFF
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          Automatic local switching active: Lamp turns ON when motion is detected and LDR falls below threshold; turns OFF after idle timeout or bright ambient light.
        </div>
      )}
    </section>
  );
}
