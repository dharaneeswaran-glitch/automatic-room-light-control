import type { Request, Response } from 'express';
import {
  disconnectHardware,
  getAnalyticsData,
  getEvents,
  getSettings,
  getSnapshot,
  getStatusPayload,
  ingestHardwareTelemetry,
  registerSseClient,
  setLightControl,
  unregisterSseClient,
  updateSettings,
} from '../data/telemetryStore';
import type {
  AnalyticsTimeframe,
  HardwareTransport,
  LampMode,
  LampState,
  SystemSettings,
} from '../../src/types/telemetry';

export function handleGetStatus(_req: Request, res: Response) {
  res.json(getStatusPayload());
}

export function handleGetSensors(_req: Request, res: Response) {
  res.json(getSnapshot());
}

export function handleGetEvents(_req: Request, res: Response) {
  res.json({ events: getEvents() });
}

export function handleGetDiagnostics(_req: Request, res: Response) {
  const status = getStatusPayload();
  res.json({
    snapshot: status.snapshot,
    overallHealth: status.overallHealth,
    activeIssuesCount: status.activeIssuesCount,
    anomalies: status.anomalies,
    componentHealth: status.componentHealth,
  });
}

export function handleGetAnalytics(req: Request, res: Response) {
  const tf = req.query.timeframe;
  const timeframe: AnalyticsTimeframe =
    tf === '7d' || tf === '30d' ? tf : 'today';
  res.json(getAnalyticsData(timeframe));
}

export function handleStreamSse(req: Request, res: Response) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  registerSseClient(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': keepalive\n\n');
    } catch {
      clearInterval(heartbeat);
      unregisterSseClient(res);
    }
  }, 15_000);

  req.on('close', () => {
    clearInterval(heartbeat);
    unregisterSseClient(res);
  });
}

export function handlePostHardwareTelemetry(req: Request, res: Response) {
  const body = req.body as Record<string, unknown> | undefined;
  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Invalid telemetry JSON body' });
    return;
  }

  const pirRaw = body.pir;
  if (pirRaw !== 0 && pirRaw !== 1) {
    res.status(400).json({ error: 'pir must be 0 or 1' });
    return;
  }

  const ldrNum = Number(body.ldr);
  if (!Number.isFinite(ldrNum) || ldrNum < 0 || ldrNum > 1023) {
    res.status(400).json({ error: 'ldr must be a number between 0 and 1023' });
    return;
  }

  let lamp: LampState | undefined;
  if (body.lamp !== undefined) {
    if (body.lamp !== 'ON' && body.lamp !== 'OFF') {
      res.status(400).json({ error: 'lamp must be ON or OFF' });
      return;
    }
    lamp = body.lamp;
  }

  const transport: HardwareTransport =
    body.transport === 'USB_SERIAL' ? 'USB_SERIAL' : 'WIFI_HTTP';

  const status = ingestHardwareTelemetry({
    roomId:
      typeof body.roomId === 'string' && body.roomId.trim().length > 0
        ? body.roomId.trim().slice(0, 24)
        : undefined,
    pir: pirRaw,
    ldr: Math.round(ldrNum),
    lamp,
    relayCycles:
      typeof body.relayCycles === 'number' && Number.isFinite(body.relayCycles)
        ? Math.max(0, Math.round(body.relayCycles))
        : undefined,
    wifiRssi:
      typeof body.wifiRssi === 'number' && Number.isFinite(body.wifiRssi)
        ? Math.min(0, Math.max(-110, Math.round(body.wifiRssi)))
        : undefined,
    uptimeSeconds:
      typeof body.uptimeSeconds === 'number' && Number.isFinite(body.uptimeSeconds)
        ? Math.max(0, Math.round(body.uptimeSeconds))
        : undefined,
    firmwareVersion:
      typeof body.firmwareVersion === 'string'
        ? body.firmwareVersion.trim().slice(0, 32)
        : undefined,
    transport,
  });

  res.json(status);
}

export function handlePostHardwareDisconnect(req: Request, res: Response) {
  const reason =
    typeof (req.body as { reason?: unknown } | undefined)?.reason === 'string'
      ? String((req.body as { reason: string }).reason).slice(0, 100)
      : 'Hardware disconnected by user';
  res.json(disconnectHardware(reason));
}

export function handleGetHardwareCommand(_req: Request, res: Response) {
  const settings = getSettings();
  const snap = getSnapshot();
  res.json({
    roomId: settings.roomId,
    lightingMode: settings.lightingMode,
    lampState: snap.lamp.state,
    ldrThreshold: settings.ldrThreshold,
    idleTimeoutSec: settings.idleTimeoutSec,
  });
}

export function handlePostLight(req: Request, res: Response) {
  const body = req.body as Record<string, unknown> | undefined;
  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Invalid request body' });
    return;
  }

  const mode = body.mode;
  const lampState = body.lampState;

  if (mode !== undefined && mode !== 'AUTOMATIC' && mode !== 'MANUAL') {
    res.status(400).json({ error: 'Invalid lighting mode' });
    return;
  }
  if (lampState !== undefined && lampState !== 'ON' && lampState !== 'OFF') {
    res.status(400).json({ error: 'Invalid lamp state' });
    return;
  }

  const updated = setLightControl({
    mode: mode as LampMode | undefined,
    lampState: lampState as LampState | undefined,
  });
  res.json(updated);
}

export function handlePostSettings(req: Request, res: Response) {
  const body = req.body as Partial<SystemSettings> | undefined;
  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Invalid settings payload' });
    return;
  }

  const sanitized: Partial<SystemSettings> = {};
  if (typeof body.roomId === 'string' && body.roomId.trim().length > 0) {
    sanitized.roomId = body.roomId.trim().slice(0, 24);
  }
  if (body.lightingMode === 'AUTOMATIC' || body.lightingMode === 'MANUAL') {
    sanitized.lightingMode = body.lightingMode;
  }
  if (
    typeof body.ldrThreshold === 'number' &&
    Number.isFinite(body.ldrThreshold)
  ) {
    sanitized.ldrThreshold = Math.min(1023, Math.max(0, Math.round(body.ldrThreshold)));
  }
  if (
    typeof body.idleTimeoutSec === 'number' &&
    Number.isFinite(body.idleTimeoutSec)
  ) {
    sanitized.idleTimeoutSec = Math.min(3600, Math.max(10, Math.round(body.idleTimeoutSec)));
  }
  if (typeof body.anomalyDetectionEnabled === 'boolean') {
    sanitized.anomalyDetectionEnabled = body.anomalyDetectionEnabled;
  }
  if (
    body.refreshIntervalSec === 1 ||
    body.refreshIntervalSec === 2 ||
    body.refreshIntervalSec === 5
  ) {
    sanitized.refreshIntervalSec = body.refreshIntervalSec;
  }

  const saved = updateSettings(sanitized);
  res.json(saved);
}
