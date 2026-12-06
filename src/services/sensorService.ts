import type {
  AnalyticsDataset,
  AnalyticsTimeframe,
  ComponentHealthItem,
  DiagnosticAnomaly,
  EventLogEntry,
  HardwareTelemetryPayload,
  LampMode,
  LampState,
  SensorSnapshot,
  SystemSettings,
  SystemStatusResponse,
} from '../types/telemetry';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let errorMessage = `Request failed (${response.status})`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody?.error) {
        errorMessage = errBody.error;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(errorMessage);
  }

  return (await response.json()) as T;
}

export const sensorService = {
  async getStatus(): Promise<SystemStatusResponse> {
    return fetchJson<SystemStatusResponse>('/api/status');
  },

  async getSensorData(): Promise<SensorSnapshot> {
    return fetchJson<SensorSnapshot>('/api/sensors');
  },

  /**
   * Subscribes to real-time Server-Sent Events (/api/stream) with automatic polling fallback.
   */
  subscribeToRealTimeUpdates(
    fallbackIntervalMs: number,
    onUpdate: (payload: { status: SystemStatusResponse; events: EventLogEntry[] }) => void,
    onError: (err: Error) => void
  ): () => void {
    let closed = false;
    let fallbackTimer: number | null = null;
    let eventSource: EventSource | null = null;

    const startPollingFallback = () => {
      if (fallbackTimer !== null || closed) return;
      fallbackTimer = window.setInterval(async () => {
        try {
          const [status, events] = await Promise.all([
            sensorService.getStatus(),
            sensorService.getEventLog(),
          ]);
          if (!closed) {
            onUpdate({ status, events });
          }
        } catch (err) {
          if (!closed) {
            onError(err instanceof Error ? err : new Error('Backend connection failed'));
          }
        }
      }, Math.max(1000, fallbackIntervalMs));
    };

    if (typeof EventSource !== 'undefined') {
      eventSource = new EventSource('/api/stream');
      eventSource.onmessage = (event) => {
        if (closed) return;
        try {
          const parsed = JSON.parse(event.data) as {
            status: SystemStatusResponse;
            events: EventLogEntry[];
          };
          onUpdate(parsed);
        } catch {
          // ignore malformed keepalive
        }
      };
      eventSource.onerror = () => {
        if (closed) return;
        startPollingFallback();
      };
    } else {
      startPollingFallback();
    }

    return () => {
      closed = true;
      eventSource?.close();
      if (fallbackTimer !== null) {
        window.clearInterval(fallbackTimer);
      }
    };
  },

  async pushHardwareTelemetry(
    payload: HardwareTelemetryPayload
  ): Promise<SystemStatusResponse> {
    return fetchJson<SystemStatusResponse>('/api/hardware/telemetry', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async disconnectHardware(reason?: string): Promise<SystemStatusResponse> {
    return fetchJson<SystemStatusResponse>('/api/hardware/disconnect', {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  async sendLightCommand(mode: LampMode, lampState?: LampState): Promise<SensorSnapshot> {
    return fetchJson<SensorSnapshot>('/api/light', {
      method: 'POST',
      body: JSON.stringify({ mode, lampState }),
    });
  },

  async getEventLog(): Promise<EventLogEntry[]> {
    const res = await fetchJson<{ events: EventLogEntry[] }>('/api/events');
    return res.events;
  },

  async getDiagnostics(): Promise<{
    snapshot: SensorSnapshot;
    overallHealth: SystemStatusResponse['overallHealth'];
    activeIssuesCount: number;
    anomalies: DiagnosticAnomaly[];
    componentHealth: ComponentHealthItem[];
  }> {
    return fetchJson('/api/diagnostics');
  },

  async getAnalytics(timeframe: AnalyticsTimeframe): Promise<AnalyticsDataset> {
    return fetchJson<AnalyticsDataset>(
      `/api/analytics?timeframe=${encodeURIComponent(timeframe)}`
    );
  },

  async saveSettings(settings: SystemSettings): Promise<SystemSettings> {
    return fetchJson<SystemSettings>('/api/settings', {
      method: 'POST',
      body: JSON.stringify(settings),
    });
  },
};
