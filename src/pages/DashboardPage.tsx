import {
  Activity,
  Lightbulb,
  ShieldCheck,
  SunDim,
  Users,
} from 'lucide-react';
import { ArchitecturePanel } from '../components/ArchitecturePanel';
import { HardwareConnectPanel } from '../components/HardwareConnectPanel';
import { ManualOverrideCard } from '../components/ManualOverrideCard';
import { RoomSchematic } from '../components/RoomSchematic';
import { StatusText } from '../components/StatusText';
import type { NavRoute } from '../layouts/DashboardLayout';
import type {
  EventLogEntry,
  HardwareTelemetryPayload,
  LampMode,
  LampState,
  SystemStatusResponse,
} from '../types/telemetry';

interface DashboardPageProps {
  statusData: SystemStatusResponse;
  events: EventLogEntry[];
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
  onChangeLightMode: (mode: LampMode, lampState?: LampState) => void;
  onNavigate: (route: NavRoute) => void;
}

export function DashboardPage({
  statusData,
  events,
  actionBusy,
  serial,
  onSendPacket,
  onDisconnectHardware,
  onChangeLightMode,
  onNavigate,
}: DashboardPageProps) {
  const { snapshot, overallHealth, activeIssuesCount } = statusData;
  const isOccupied = snapshot.occupancy === 'OCCUPIED';
  const isDark = snapshot.ldr.classification === 'DARK';
  const isLampOn = snapshot.lamp.state === 'ON';
  const sensorsOnline =
    snapshot.connectionState === 'CONNECTED' && snapshot.controller.online
      ? snapshot.ldr.missingReadingsCount >= 3
        ? 1
        : 2
      : 0;

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Room Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time occupancy detection, ambient light sensing, relay output, and controller status for {snapshot.roomId}
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          Last packet: {snapshot.controller.lastDataReceived}
        </div>
      </div>

      {/* 4 Primary Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* CARD 1 — OCCUPANCY */}
        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Occupancy
            </span>
            <Users
              className="w-4 h-4 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
          </div>

          <div className="mt-3">
            <div
              className={`text-2xl font-bold font-mono tracking-tight ${
                isOccupied
                  ? 'text-blue-700 dark:text-blue-400'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              {snapshot.occupancy}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              PIR: <span className="font-medium">{snapshot.pir.stateLabel}</span>
            </div>
          </div>

          <dl className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Last Motion</dt>
              <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                {snapshot.pir.lastTriggerTime}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">
                Motion Events Today
              </dt>
              <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                {snapshot.pir.triggerCountToday}
              </dd>
            </div>
          </dl>
        </div>

        {/* CARD 2 — AMBIENT LIGHT */}
        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Ambient Light
            </span>
            <SunDim
              className="w-4 h-4 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
          </div>

          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.ldr.value}
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                ADC
              </span>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Classification:{' '}
              <span
                className={`font-mono font-semibold ${
                  isDark
                    ? 'text-indigo-700 dark:text-indigo-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {snapshot.ldr.classification}
              </span>
            </div>
          </div>

          <dl className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Threshold</dt>
              <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                {snapshot.ldr.threshold} ADC
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Stability</dt>
              <dd className="font-mono text-slate-800 dark:text-slate-200">
                {snapshot.ldr.readingStability}
              </dd>
            </div>
          </dl>
        </div>

        {/* CARD 3 — LAMP */}
        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Lamp
            </span>
            <Lightbulb
              className={`w-4 h-4 ${
                isLampOn
                  ? 'text-amber-500'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
              aria-hidden="true"
            />
          </div>

          <div className="mt-3">
            <div
              className={`text-2xl font-bold font-mono tracking-tight ${
                isLampOn
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              {snapshot.lamp.state}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Mode:{' '}
              <span className="font-mono font-medium">
                {snapshot.lamp.mode}
              </span>
            </div>
          </div>

          <dl className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">
                Last State Change
              </dt>
              <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                {snapshot.lamp.lastStateChange}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">
                Relay Cycles
              </dt>
              <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                {snapshot.relay.cycleCountTotal.toLocaleString()}
              </dd>
            </div>
          </dl>
        </div>

        {/* CARD 4 — SYSTEM HEALTH */}
        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              System Health
            </span>
            <ShieldCheck
              className="w-4 h-4 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
          </div>

          <div className="mt-3">
            <StatusText status={overallHealth} className="text-xl font-mono" />
            <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Sensors:{' '}
              <span className="font-mono font-medium">
                {sensorsOnline}/2 Online
              </span>
            </div>
          </div>

          <dl className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Controller</dt>
              <dd className="font-mono font-medium text-slate-800 dark:text-slate-200">
                {snapshot.connectionState === 'CONNECTED' &&
                snapshot.controller.online
                  ? 'ONLINE'
                  : 'OFFLINE'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Issues</dt>
              <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                {activeIssuesCount}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Physical Sensor Connection Panel (USB Serial + Wi-Fi HTTP) */}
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

      {/* Room Floorplan Visualization + Manual Override */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2">
          <RoomSchematic snapshot={snapshot} />
        </div>

        <div className="space-y-5">
          <ManualOverrideCard
            mode={snapshot.lamp.mode}
            lampState={snapshot.lamp.state}
            busy={actionBusy}
            onChangeMode={onChangeLightMode}
          />

          {/* Compact Recent Events Snapshot */}
          <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Activity
                  className="w-4 h-4 text-slate-400 dark:text-slate-500"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Latest Controller Events
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('events')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                View All
              </button>
            </div>

            {events.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No sensor events recorded yet. Connect your PIR sensor via USB Serial or Wi-Fi HTTP above.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {events.slice(0, 5).map((ev) => (
                  <div
                    key={ev.id}
                    className="py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {ev.event}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 truncate">
                        {ev.reason}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {ev.timestamp}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        Lamp: {ev.lamp}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* System Architecture Overview */}
      <ArchitecturePanel />
    </div>
  );
}
