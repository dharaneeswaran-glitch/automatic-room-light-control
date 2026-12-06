import { Cpu, Radio, SunDim, ToggleRight, Wifi } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HardwareConnectPanel } from '../components/HardwareConnectPanel';
import type { HardwareTelemetryPayload, SensorSnapshot } from '../types/telemetry';

interface LiveMonitoringPageProps {
  snapshot: SensorSnapshot;
  actionBusy: boolean;
  serial: {
    supported: boolean;
    policyBlocked: boolean;
    connected: boolean;
    connecting: boolean;
    baudRate: number;
    setBaudRate: (baud: number) => void;
    serialError: string | null;
    recentLines: string[];
    lastParsedSummary: string | null;
    connectSerial: () => Promise<void>;
    disconnectSerial: () => Promise<void>;
  };
  onSendPacket: (payload: HardwareTelemetryPayload) => Promise<void>;
  onDisconnectHardware: () => Promise<void>;
}

function formatUptime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export function LiveMonitoringPage({
  snapshot,
  actionBusy,
  serial,
  onSendPacket,
  onDisconnectHardware,
}: LiveMonitoringPageProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Live Sensor Monitoring
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Direct hardware-level telemetry panels for PIR, LDR, Relay, Controller, and link status
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          Packets: {snapshot.controller.packetsReceived} · Last received {snapshot.controller.lastDataReceived}
        </span>
      </div>

      <HardwareConnectPanel
        connectionState={snapshot.connectionState}
        transport={snapshot.transport}
        roomId={snapshot.roomId}
        ldrThreshold={snapshot.ldr.threshold}
        serial={serial}
        busy={actionBusy}
        onSendPacket={onSendPacket}
        onDisconnect={onDisconnectHardware}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* PIR PANEL */}
        <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-700/60">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                PIR Motion Sensor
              </h2>
            </div>
            <span
              className={`text-xs font-mono font-semibold ${
                snapshot.pir.value === 1
                  ? 'text-blue-700 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {snapshot.pir.value === 1 ? 'MOTION DETECTED' : 'IDLE'}
            </span>
          </div>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Current State</dt>
              <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
                {snapshot.pir.value} ({snapshot.pir.stateLabel})
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Last Trigger</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.pir.lastTriggerTime}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Trigger Count Today</dt>
              <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                {snapshot.pir.triggerCountToday}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Response Time</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.pir.responseTimeSec.toFixed(2)} sec
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Trigger Frequency</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.pir.triggersPerHour.toFixed(1)} / hr
              </dd>
            </div>
          </dl>
        </section>

        {/* LDR PANEL */}
        <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-700/60">
            <div className="flex items-center gap-2">
              <SunDim className="w-4 h-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                LDR Ambient Light Sensor
              </h2>
            </div>
            <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
              {snapshot.ldr.classification}
            </span>
          </div>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Current Value</dt>
              <dd className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {snapshot.ldr.value} ADC
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Darkness Threshold</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.ldr.threshold} ADC
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Average Reading</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.ldr.averageReading} ADC
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Reading Stability</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100">
                {snapshot.ldr.readingStability}
              </dd>
            </div>
          </dl>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60">
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
              Recent Readings
            </div>
            <div className="h-28 w-full">
              {snapshot.ldr.recentReadings.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  Waiting for LDR telemetry samples...
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={snapshot.ldr.recentReadings}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                    <XAxis dataKey="time" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <YAxis domain={[0, 1023]} tick={{ fontSize: 10 }} stroke="#94a3b8" width={34} />
                    <Tooltip />
                    <ReferenceLine
                      y={snapshot.ldr.threshold}
                      stroke="#d97706"
                      strokeDasharray="4 4"
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#0d9488"
                      strokeWidth={2}
                      dot={{ r: 2.5 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </section>

        {/* RELAY PANEL */}
        <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-700/60">
            <div className="flex items-center gap-2">
              <ToggleRight className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Relay Switching Module
              </h2>
            </div>
            <span
              className={`text-xs font-mono font-semibold ${
                snapshot.relay.state === 'ON'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {snapshot.relay.state}
            </span>
          </div>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Current State</dt>
              <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
                {snapshot.relay.state === 'ON' ? 'Closed (Lamp ON)' : 'Open (Lamp OFF)'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Total Cycle Count</dt>
              <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                {snapshot.relay.cycleCountTotal.toLocaleString()}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Last Switching Time</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.relay.lastSwitchingTime}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Cycles (Last Hour)</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.relay.cyclesLastHour}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Unexpected Switching</dt>
              <dd
                className={`font-mono font-medium ${
                  snapshot.relay.unexpectedSwitching ||
                  snapshot.relay.excessiveSwitching ||
                  snapshot.relay.forcedWarning
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {snapshot.relay.unexpectedSwitching ||
                snapshot.relay.excessiveSwitching ||
                snapshot.relay.forcedWarning
                  ? 'Warning Flagged'
                  : 'None Detected'}
              </dd>
            </div>
          </dl>
        </section>

        {/* CONTROLLER PANEL */}
        <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-700/60">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Microcontroller Node
              </h2>
            </div>
            <span
              className={`text-xs font-mono font-semibold ${
                snapshot.controller.online
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {snapshot.controller.online ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Uptime</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formatUptime(snapshot.controller.uptimeSeconds)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Last Data Received</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.controller.lastDataReceived}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Firmware / Bridge</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100">
                {snapshot.controller.firmwareVersion}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Packets Received</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.controller.packetsReceived}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Local Control Loop</dt>
              <dd className="font-mono text-emerald-700 dark:text-emerald-400">
                {snapshot.controller.localControlActive ? 'Active (Autonomous)' : 'Inactive'}
              </dd>
            </div>
          </dl>
        </section>

        {/* WI-FI / TRANSPORT PANEL */}
        <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-700/60">
            <div className="flex items-center gap-2">
              <Wifi className="w-4 h-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Telemetry Link
              </h2>
            </div>
            <span
              className={`text-xs font-mono font-semibold ${
                snapshot.wifi.connected
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {snapshot.wifi.connected ? 'CONNECTED' : 'DISCONNECTED'}
            </span>
          </div>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Transport</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100">
                {snapshot.transport === 'USB_SERIAL'
                  ? 'USB Serial (Web Serial)'
                  : snapshot.transport === 'WIFI_HTTP'
                    ? 'Wi-Fi HTTP Push'
                    : 'Not Connected'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Signal / Link</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.transport === 'USB_SERIAL'
                  ? 'USB Direct'
                  : snapshot.wifi.connected
                    ? `${snapshot.wifi.signalStrengthDbm} dBm (${snapshot.wifi.signalQualityLabel})`
                    : 'N/A'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Last Communication</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.wifi.lastSuccessfulTransmission}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Disconnects Today</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.wifi.disconnectionCountToday}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
