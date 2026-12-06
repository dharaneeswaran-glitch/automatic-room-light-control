import { Cpu, Radio, SunDim, ToggleRight, Wifi } from 'lucide-react';
import { StatusText } from '../components/StatusText';
import type { SystemStatusResponse } from '../types/telemetry';

interface DiagnosticsPageProps {
  statusData: SystemStatusResponse;
}

export function DiagnosticsPage({ statusData }: DiagnosticsPageProps) {
  const { snapshot, anomalies, componentHealth, overallHealth, settings } =
    statusData;

  const pirRatioPct =
    snapshot.controller.packetsReceived > 0
      ? Math.round(
          (snapshot.pir.triggerCountToday /
            Math.max(1, snapshot.pir.baselineTriggersPerDay)) *
            100
        )
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            System Diagnostics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Rule-based anomaly detection and software-estimated component health indicators from live sensor telemetry
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-slate-500 dark:text-slate-400">Overall:</span>
          <StatusText status={overallHealth} className="font-mono" />
        </div>
      </div>

      {/* 5 Subsystem Telemetry Inspection Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-4 text-xs space-y-2">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
            <Radio className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>PIR Sensor</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Triggers vs Baseline</span>
            <span className="font-mono tabular-nums">
              {snapshot.controller.packetsReceived > 0 ? `${pirRatioPct}%` : '—'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Response Latency</span>
            <span className="font-mono tabular-nums">{snapshot.pir.responseTimeSec.toFixed(2)}s</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Last Trigger</span>
            <span className="font-mono tabular-nums">{snapshot.pir.lastTriggerTime}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Inactivity / Obstruction</span>
            <span className="font-mono">
              {snapshot.pir.abnormalInactivity || snapshot.pir.forcedWarning ? 'Flagged' : 'Normal'}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-4 text-xs space-y-2">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
            <SunDim className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            <span>LDR Sensor</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Stability</span>
            <span className="font-mono">{snapshot.ldr.readingStability}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Missing Readings</span>
            <span className="font-mono tabular-nums">{snapshot.ldr.missingReadingsCount}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Sudden Changes</span>
            <span className="font-mono">
              {snapshot.ldr.suddenChangeDetected ? 'Detected' : 'None'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Threshold Behaviour</span>
            <span className="font-mono">{snapshot.ldr.classification} (&lt;{snapshot.ldr.threshold})</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-4 text-xs space-y-2">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
            <ToggleRight className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>Relay</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Cycle Count</span>
            <span className="font-mono tabular-nums">{snapshot.relay.cycleCountTotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Switch Response</span>
            <span className="font-mono tabular-nums">{snapshot.relay.switchingResponseMs} ms</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Excessive Switching</span>
            <span className="font-mono">
              {snapshot.relay.excessiveSwitching || snapshot.relay.forcedWarning ? 'Flagged' : 'Normal'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Unexpected State</span>
            <span className="font-mono">
              {snapshot.relay.unexpectedSwitching ? 'Flagged' : 'None'}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-4 text-xs space-y-2">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
            <Cpu className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" aria-hidden="true" />
            <span>Controller</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Uptime</span>
            <span className="font-mono tabular-nums">
              {Math.floor(snapshot.controller.uptimeSeconds / 3600)}h {Math.floor((snapshot.controller.uptimeSeconds % 3600) / 60)}m
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Packets Received</span>
            <span className="font-mono tabular-nums">{snapshot.controller.packetsReceived}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Communication</span>
            <span className="font-mono">{snapshot.controller.online ? 'Active' : 'Offline'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Last Data Received</span>
            <span className="font-mono tabular-nums">{snapshot.controller.lastDataReceived}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-4 text-xs space-y-2">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
            <Wifi className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" aria-hidden="true" />
            <span>Telemetry Link</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Connection</span>
            <span className="font-mono">{snapshot.connectionState}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Transport</span>
            <span className="font-mono">{snapshot.transport}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Disconnections</span>
            <span className="font-mono tabular-nums">{snapshot.wifi.disconnectionCountToday}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Last Transmission</span>
            <span className="font-mono tabular-nums">{snapshot.wifi.lastSuccessfulTransmission}</span>
          </div>
        </div>
      </div>

      {/* Rule-Based Anomaly Detection Layer */}
      <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Rule-Based Anomaly Detection
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Deterministic threshold and baseline checks evaluated on incoming hardware telemetry
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Rule Engine: {settings.anomalyDetectionEnabled ? 'ENABLED' : 'DISABLED'}
          </span>
        </div>

        {!settings.anomalyDetectionEnabled ? (
          <div className="p-4 rounded-md bg-slate-50 dark:bg-[#14181F] border border-slate-200 dark:border-slate-700/60 text-sm text-slate-600 dark:text-slate-300">
            Anomaly detection is turned off in Settings. Enable it to monitor baseline deviations.
          </div>
        ) : anomalies.length === 0 ? (
          <div className="p-4 rounded-md bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50 flex flex-wrap items-center justify-between gap-3">
            <StatusText status="NORMAL" className="text-sm" />
            <span className="text-xs text-slate-600 dark:text-slate-300">
              All monitored PIR, LDR, relay, and controller parameters are within expected ranges.
            </span>
          </div>
        ) : (
          <div className="space-y-3">
            {anomalies.map((anom) => (
              <div
                key={anom.id}
                className="p-4 rounded-md bg-slate-50 dark:bg-[#14181F] border border-slate-200 dark:border-slate-700/70 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <StatusText status={anom.severity} className="text-xs font-mono" />
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {anom.component}
                    </span>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    Detected: {anom.detectedTime}
                  </span>
                </div>

                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {anom.issue}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
                  <div>
                    <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Possible causes:
                    </div>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-400">
                      {anom.possibleCauses.map((cause) => (
                        <li key={cause}>{cause}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Recommended action:
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">
                      {anom.recommendedAction}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Component Health Table */}
      <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Component Health Overview
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Health indicators below are software-estimated indicators derived from observed telemetry and require physical inspection for confirmation.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-[#14181F] text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="px-4 py-3">Component</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Observed Behaviour</th>
                <th className="px-4 py-3">Cycles / Metric</th>
                <th className="px-4 py-3">Health Estimate (Software)</th>
                <th className="px-4 py-3">Recommendation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {componentHealth.map((row) => (
                <tr key={row.component}>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {row.component}
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap">
                    <StatusText status={row.status} />
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.observedBehaviour}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {row.cyclesOrMetric}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    {row.healthEstimate}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.recommendation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
