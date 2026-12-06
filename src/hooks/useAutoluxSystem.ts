import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from '../data/demoDefaults';
import { sensorService } from '../services/sensorService';
import type {
  EventLogEntry,
  HardwareTelemetryPayload,
  LampMode,
  LampState,
  SystemSettings,
  SystemStatusResponse,
} from '../types/telemetry';

function loadStoredSettings(): SystemSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SystemSettings>;
      return { ...DEFAULT_SETTINGS, ...parsed };
    }
  } catch {
    // fallback to defaults
  }
  return DEFAULT_SETTINGS;
}

export function useAutoluxSystem() {
  const [statusData, setStatusData] = useState<SystemStatusResponse | null>(null);
  const [events, setEvents] = useState<EventLogEntry[]>([]);
  const [settings, setSettings] = useState<SystemSettings>(loadStoredSettings);
  const [loading, setLoading] = useState<boolean>(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<boolean>(false);

  const refreshAll = useCallback(async () => {
    try {
      const [statusRes, eventsRes] = await Promise.all([
        sensorService.getStatus(),
        sensorService.getEventLog(),
      ]);
      setStatusData(statusRes);
      setEvents(eventsRes);
      setBackendError(null);
    } catch (err) {
      setBackendError(
        err instanceof Error ? err.message : 'Unable to reach AUTOLUX backend'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Sync stored settings once on mount
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        const stored = loadStoredSettings();
        const synced = await sensorService.saveSettings(stored);
        if (mounted) {
          setSettings(synced);
        }
      } catch {
        // continue with fetch
      }
      if (mounted) {
        await refreshAll();
      }
    };
    void init();
    return () => {
      mounted = false;
    };
  }, [refreshAll]);

  // Real-time SSE stream subscription
  useEffect(() => {
    const intervalMs = (settings.refreshIntervalSec || 1) * 1000;
    const unsubscribe = sensorService.subscribeToRealTimeUpdates(
      intervalMs,
      ({ status, events: nextEvents }) => {
        setStatusData(status);
        setEvents(nextEvents);
        setBackendError(null);
        setLoading(false);
      },
      (err) => {
        setBackendError(err.message);
      }
    );
    return unsubscribe;
  }, [settings.refreshIntervalSec]);

  const sendLightCommand = useCallback(
    async (mode: LampMode, lampState?: LampState) => {
      setActionBusy(true);
      try {
        await sensorService.sendLightCommand(mode, lampState);
        const nextSettings = { ...settings, lightingMode: mode };
        setSettings(nextSettings);
        try {
          window.localStorage.setItem(
            SETTINGS_STORAGE_KEY,
            JSON.stringify(nextSettings)
          );
        } catch {
          // ignore storage error
        }
        await refreshAll();
      } catch (err) {
        setBackendError(
          err instanceof Error ? err.message : 'Failed to send light command'
        );
      } finally {
        setActionBusy(false);
      }
    },
    [refreshAll, settings]
  );

  const sendHardwarePacket = useCallback(
    async (payload: HardwareTelemetryPayload) => {
      setActionBusy(true);
      try {
        const updated = await sensorService.pushHardwareTelemetry(payload);
        setStatusData(updated);
        const evts = await sensorService.getEventLog();
        setEvents(evts);
        setBackendError(null);
      } catch (err) {
        setBackendError(
          err instanceof Error ? err.message : 'Failed to ingest sensor packet'
        );
      } finally {
        setActionBusy(false);
      }
    },
    []
  );

  const disconnectHardware = useCallback(async () => {
    setActionBusy(true);
    try {
      const updated = await sensorService.disconnectHardware();
      setStatusData(updated);
      const evts = await sensorService.getEventLog();
      setEvents(evts);
    } catch (err) {
      setBackendError(
        err instanceof Error ? err.message : 'Failed to disconnect hardware'
      );
    } finally {
      setActionBusy(false);
    }
  }, []);

  const updateSystemSettings = useCallback(
    async (next: SystemSettings) => {
      setActionBusy(true);
      try {
        const saved = await sensorService.saveSettings(next);
        setSettings(saved);
        try {
          window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(saved));
        } catch {
          // ignore storage errors
        }
        await refreshAll();
        return saved;
      } catch (err) {
        setBackendError(
          err instanceof Error ? err.message : 'Failed to save settings'
        );
        throw err;
      } finally {
        setActionBusy(false);
      }
    },
    [refreshAll]
  );

  return {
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
  };
}
