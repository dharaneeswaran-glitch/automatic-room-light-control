import { ArrowRight } from 'lucide-react';

export function ArchitecturePanel() {
  return (
    <section
      aria-label="System Architecture"
      className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5"
    >
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          System Architecture &amp; Local Control Independence
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Physical lighting actuation runs locally on the microcontroller; the web application receives live sensor telemetry via USB Serial or Wi-Fi HTTP.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Physical Control Loop */}
        <div className="p-4 rounded-md bg-slate-50 dark:bg-[#14181F] border border-slate-200 dark:border-slate-700/60">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-3">
            1. Local Physical Control Loop (Works Offline)
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
              PIR + LDR Sensors
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span className="px-2.5 py-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
              Microcontroller
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span className="px-2.5 py-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
              Relay Module
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span className="px-2.5 py-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
              Demo Lamp
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
            If Wi-Fi or the dashboard server is unavailable, the controller continues executing occupancy + darkness switching locally.
          </p>
        </div>

        {/* Telemetry & Monitoring Extension */}
        <div className="p-4 rounded-md bg-slate-50 dark:bg-[#14181F] border border-slate-200 dark:border-slate-700/60">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-3">
            2. Real-Time Telemetry &amp; Rule-Based Diagnostics
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
              USB Serial / Wi-Fi
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span className="px-2.5 py-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
              SSE Real-Time API
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span className="px-2.5 py-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
              Dashboard &amp; Logs
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span className="px-2.5 py-1.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
              Rule Diagnostics
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
            Live sensor packets stream immediately over Server-Sent Events into charts, event history, and deterministic anomaly checks.
          </p>
        </div>
      </div>
    </section>
  );
}
