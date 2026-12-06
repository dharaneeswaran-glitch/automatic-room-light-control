import { useState } from 'react';
import { useAutoluxSystem } from './hooks/useAutoluxSystem';
import { useSerialSensor } from './hooks/useSerialSensor';
import { useTheme } from './hooks/useTheme';
import { DashboardLayout, type NavRoute } from './layouts/DashboardLayout';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DashboardPage } from './pages/DashboardPage';
import { DiagnosticsPage } from './pages/DiagnosticsPage';
import { EventsPage } from './pages/EventsPage';
import { LiveMonitoringPage } from './pages/LiveMonitoringPage';
import { OccupancyPage } from './pages/OccupancyPage';
import { SettingsPage } from './pages/SettingsPage';
import type { LampMode, LampState, SystemSettings } from './types/telemetry';

export default function App() {
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const { theme, toggleTheme } = useTheme();
  const serial = useSerialSensor();
  const {
    statusData,
    events,
    settings,
    loading,
    backendError,
    actionBusy,
    refreshAll,
    sendLightCommand,
    sendHardwarePacket,
    disconnectHardware,
    updateSystemSettings,
  } = useAutoluxSystem();

  const snapshot = statusData?.snapshot;

  const handleLightCommand = async (mode: LampMode, lampState?: LampState) => {
    await sendLightCommand(mode, lampState);
    if (serial.connected) {
      await serial.sendSerialCommand(`MODE:${mode}`);
      if (lampState) {
        await serial.sendSerialCommand(`LAMP:${lampState}`);
      }
    }
  };

  const handleSaveSettings = async (next: SystemSettings) => {
    const saved = await updateSystemSettings(next);
    if (serial.connected) {
      await serial.sendSerialCommand(`THRESH:${saved.ldrThreshold}`);
      await serial.sendSerialCommand(`TIMEOUT:${saved.idleTimeoutSec}`);
    }
    return saved;
  };

  return (
    <DashboardLayout
      activeRoute={activeRoute}
      onNavigate={setActiveRoute}
      roomId={snapshot?.roomId ?? settings.roomId}
      connectionState={snapshot?.connectionState ?? 'OFFLINE'}
      lastDataReceived={snapshot?.controller.lastDataReceived ?? 'Not connected'}
      transport={snapshot?.transport ?? 'NONE'}
      backendError={backendError}
      isLoading={loading && !statusData}
      theme={theme}
      onToggleTheme={toggleTheme}
    >
      {loading && !statusData ? (
        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-8 text-sm text-slate-500 dark:text-slate-400">
          Connecting to AUTOLUX real-time telemetry stream...
        </div>
      ) : !statusData ? (
        <div className="bg-white dark:bg-[#1B212B] border border-rose-200 dark:border-rose-800 rounded-lg p-6 space-y-3">
          <h2 className="text-base font-semibold text-rose-700 dark:text-rose-400">
            Telemetry Backend Unavailable
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {backendError || 'Could not retrieve system status from the Express server.'}
          </p>
          <button
            type="button"
            onClick={() => void refreshAll()}
            className="px-4 py-2 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700"
          >
            Retry Connection
          </button>
        </div>
      ) : (
        <>
          {activeRoute === 'dashboard' && (
            <DashboardPage
              statusData={statusData}
              events={events}
              actionBusy={actionBusy}
              serial={serial}
              onSendPacket={sendHardwarePacket}
              onDisconnectHardware={disconnectHardware}
              onChangeLightMode={handleLightCommand}
              onNavigate={setActiveRoute}
            />
          )}
          {activeRoute === 'live' && (
            <LiveMonitoringPage
              snapshot={statusData.snapshot}
              actionBusy={actionBusy}
              serial={serial}
              onSendPacket={sendHardwarePacket}
              onDisconnectHardware={disconnectHardware}
            />
          )}
          {activeRoute === 'occupancy' && (
            <OccupancyPage snapshot={statusData.snapshot} />
          )}
          {activeRoute === 'events' && <EventsPage events={events} />}
          {activeRoute === 'diagnostics' && (
            <DiagnosticsPage statusData={statusData} />
          )}
          {activeRoute === 'analytics' && (
            <AnalyticsPage
              connectionState={statusData.snapshot.connectionState}
              packetsReceived={statusData.snapshot.controller.packetsReceived}
            />
          )}
          {activeRoute === 'settings' && (
            <SettingsPage
              settings={settings}
              busy={actionBusy}
              onSaveSettings={handleSaveSettings}
            />
          )}
        </>
      )}
    </DashboardLayout>
  );
}
