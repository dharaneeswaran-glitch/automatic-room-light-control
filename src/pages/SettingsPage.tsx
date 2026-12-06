import { useEffect, useState, type FormEvent } from 'react';
import { Check, Save } from 'lucide-react';
import type { LampMode, SystemSettings } from '../types/telemetry';

interface SettingsPageProps {
  settings: SystemSettings;
  busy: boolean;
  onSaveSettings: (next: SystemSettings) => Promise<SystemSettings>;
}

export function SettingsPage({
  settings,
  busy,
  onSaveSettings,
}: SettingsPageProps) {
  const [form, setForm] = useState<SystemSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSavedNotice(false);

    if (!form.roomId.trim()) {
      setErrorMsg('Room ID is required.');
      return;
    }

    try {
      await onSaveSettings({
        ...form,
        roomId: form.roomId.trim(),
        ldrThreshold: Math.min(1023, Math.max(0, Number(form.ldrThreshold) || 500)),
        idleTimeoutSec: Math.min(3600, Math.max(10, Number(form.idleTimeoutSec) || 120)),
      });
      setSavedNotice(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save settings');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          System Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Configure room parameters, local controller thresholds, and fallback polling interval
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="setting-room-id"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Room ID
            </label>
            <input
              id="setting-room-id"
              type="text"
              maxLength={24}
              value={form.roomId}
              onChange={(e) => setForm({ ...form, roomId: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14181F] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
            />
          </div>

          <div>
            <label
              htmlFor="setting-lighting-mode"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Lighting Mode
            </label>
            <select
              id="setting-lighting-mode"
              value={form.lightingMode}
              onChange={(e) =>
                setForm({ ...form, lightingMode: e.target.value as LampMode })
              }
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14181F] text-slate-900 dark:text-slate-100"
            >
              <option value="AUTOMATIC">Automatic (PIR + LDR Local Control)</option>
              <option value="MANUAL">Manual Override</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="setting-ldr-threshold"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              LDR Darkness Threshold (0–1023)
            </label>
            <input
              id="setting-ldr-threshold"
              type="number"
              min={0}
              max={1023}
              value={form.ldrThreshold}
              onChange={(e) =>
                setForm({ ...form, ldrThreshold: Number(e.target.value) })
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14181F] text-slate-900 dark:text-slate-100"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Readings below this ADC value are classified as DARK.
            </p>
          </div>

          <div>
            <label
              htmlFor="setting-idle-timeout"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Idle Timeout (seconds)
            </label>
            <input
              id="setting-idle-timeout"
              type="number"
              min={10}
              max={3600}
              value={form.idleTimeoutSec}
              onChange={(e) =>
                setForm({ ...form, idleTimeoutSec: Number(e.target.value) })
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14181F] text-slate-900 dark:text-slate-100"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Holdover delay after last PIR motion before switching OFF.
            </p>
          </div>

          <div>
            <label
              htmlFor="setting-refresh-interval"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Fallback Sync Interval
            </label>
            <select
              id="setting-refresh-interval"
              value={form.refreshIntervalSec}
              onChange={(e) =>
                setForm({
                  ...form,
                  refreshIntervalSec: Number(e.target.value) as 1 | 2 | 5,
                })
              }
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14181F] text-slate-900 dark:text-slate-100"
            >
              <option value={1}>1 second (Real-Time SSE active)</option>
              <option value={2}>2 seconds</option>
              <option value={5}>5 seconds</option>
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-700/70 space-y-3">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Rule-Based Anomaly Detection
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Evaluate baseline PIR frequency, LDR stability, and relay cycles
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.anomalyDetectionEnabled}
              onChange={(e) =>
                setForm({ ...form, anomalyDetectionEnabled: e.target.checked })
              }
              className="w-4 h-4 accent-blue-600"
            />
          </label>
        </div>

        {errorMsg && (
          <div className="text-xs text-rose-700 dark:text-rose-400 font-medium">
            {errorMsg}
          </div>
        )}

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          {savedNotice ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Check className="w-4 h-4" aria-hidden="true" />
              Settings saved to local storage and controller store.
            </span>
          ) : (
            <span />
          )}

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
}
