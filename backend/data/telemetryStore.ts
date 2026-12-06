import type { Response } from 'express';
import type {
  AnalyticsDataset,
  AnalyticsTimeframe,
  EventLogEntry,
  HardwareTelemetryPayload,
  LampMode,
  LampState,
  SensorSnapshot,
  SupportedEventType,
  SystemSettings,
  SystemStatusResponse,
} from '../../src/types/telemetry';
import {
  computeComponentHealth,
  computeOverallHealth,
  detectAnomalies,
  evaluateLocalControl,
} from '../../src/utils/diagnosticsEngine';

function formatTime(date: Date): string {
  return date.toTimeString().slice(0, 8);
}

function formatShortTime(date: Date): string {
  return date.toTimeString().slice(0, 5);
}

const defaultSettings: SystemSettings = {
  roomId: 'ROOM-01',
  lightingMode: 'AUTOMATIC',
  ldrThreshold: 500,
  idleTimeoutSec: 120,
  anomalyDetectionEnabled: true,
  refreshIntervalSec: 1,
};

let currentSettings: SystemSettings = { ...defaultSettings };
let manualLampState: LampState = 'OFF';
let lastMotionEpochMs: number = 0;
let lastPacketEpochMs: number = 0;
let eventSeq = 1;

const sseClients = new Set<Response>();

let snapshot: SensorSnapshot = {
  roomId: currentSettings.roomId,
  transport: 'NONE',
  connectionState: 'OFFLINE',
  occupancy: 'VACANT',
  pir: {
    value: 0,
    stateLabel: 'No Motion',
    lastTriggerTime: '—',
    lastTriggerIso: '',
    triggerCountToday: 0,
    baselineTriggersPerDay: 40,
    responseTimeSec: 0,
    triggersPerHour: 0,
    abnormalInactivity: false,
    possibleObstruction: false,
    forcedWarning: false,
  },
  ldr: {
    value: 0,
    threshold: currentSettings.ldrThreshold,
    classification: 'DARK',
    averageReading: 0,
    recentReadings: [],
    readingStability: 'No Signal',
    missingReadingsCount: 0,
    suddenChangeDetected: false,
  },
  lamp: {
    state: 'OFF',
    mode: 'AUTOMATIC',
    lastStateChange: '—',
    onDurationMinutesToday: 0,
  },
  relay: {
    state: 'OFF',
    cycleCountTotal: 0,
    cyclesLastHour: 0,
    switchingResponseMs: 18,
    lastSwitchingTime: '—',
    unexpectedSwitching: false,
    excessiveSwitching: false,
    forcedWarning: false,
  },
  controller: {
    online: false,
    uptimeSeconds: 0,
    lastDataReceived: 'Not connected',
    lastDataReceivedIso: '',
    firmwareVersion: 'Awaiting hardware',
    restartCount: 0,
    localControlActive: true,
    packetsReceived: 0,
  },
  wifi: {
    connected: false,
    signalStrengthDbm: 0,
    signalQualityLabel: 'Disconnected',
    disconnectionCountToday: 0,
    lastSuccessfulTransmission: '—',
  },
  activityMetrics: {
    activityLevel: 'Idle',
    averageActivePeriodMin: 0,
    peakActivityPeriod: '—',
    idleTimeoutSec: currentSettings.idleTimeoutSec,
    secondsSinceLastMotion: 0,
  },
};

let eventLog: EventLogEntry[] = [];

// Live hourly buckets for Today analytics
const hourlyBuckets: Record<
  string,
  { triggers: number; cycles: number; ldrSum: number; ldrCount: number; onPackets: number; totalPackets: number }
> = {};

function getBucketKey(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  return `${h}:00`;
}

function appendEvent(
  event: SupportedEventType,
  reason: string,
  status: EventLogEntry['status'] = 'NORMAL'
) {
  const now = new Date();
  const entry: EventLogEntry = {
    id: `evt-${eventSeq++}`,
    timestamp: formatTime(now),
    isoTime: now.toISOString(),
    event,
    pir: snapshot.pir.value,
    ldr: snapshot.ldr.value,
    lamp: snapshot.lamp.state,
    reason,
    status,
  };
  eventLog = [entry, ...eventLog].slice(0, 200);
}

function evaluateIdleAndTimeout() {
  if (snapshot.connectionState !== 'CONNECTED') return;

  const now = new Date();
  const nowMs = now.getTime();

  // If no packet received in > 20s while connected, mark link offline honestly
  if (lastPacketEpochMs > 0 && nowMs - lastPacketEpochMs > 20_000) {
    snapshot.connectionState = 'OFFLINE';
    snapshot.controller.online = false;
    snapshot.wifi.connected = false;
    snapshot.wifi.signalQualityLabel = 'Disconnected';
    snapshot.wifi.disconnectionCountToday += 1;
    appendEvent(
      'Communication lost',
      'No telemetry packet received within 20s timeout',
      'OFFLINE'
    );
    broadcastStreamUpdate();
    return;
  }

  if (lastMotionEpochMs > 0) {
    snapshot.activityMetrics.secondsSinceLastMotion = Math.max(
      0,
      Math.floor((nowMs - lastMotionEpochMs) / 1000)
    );
  }

  const control = evaluateLocalControl({
    pir: snapshot.pir.value,
    ldr: snapshot.ldr.value,
    ldrThreshold: currentSettings.ldrThreshold,
    mode: currentSettings.lightingMode,
    manualLampState,
    secondsSinceLastMotion: snapshot.activityMetrics.secondsSinceLastMotion,
    idleTimeoutSec: currentSettings.idleTimeoutSec,
    currentLampState: snapshot.lamp.state,
  });

  snapshot.occupancy = control.occupancyState;
  snapshot.ldr.classification = control.lightClassification;

  if (control.nextLampState !== snapshot.lamp.state) {
    const nowTime = formatTime(now);
    snapshot.lamp.state = control.nextLampState;
    snapshot.lamp.lastStateChange = nowTime;
    snapshot.relay.state = control.nextLampState;
    snapshot.relay.cycleCountTotal += 1;
    snapshot.relay.cyclesLastHour += 1;
    snapshot.relay.lastSwitchingTime = nowTime;

    if (control.shouldTriggerTimeout) {
      appendEvent('Idle timeout', `${currentSettings.idleTimeoutSec}s without motion`, 'NORMAL');
    }
    appendEvent(
      control.nextLampState === 'ON' ? 'Light ON' : 'Light OFF',
      control.reason,
      'NORMAL'
    );
    broadcastStreamUpdate();
  }
}

// Run idle-timeout & connection watchdog every 1 second
setInterval(evaluateIdleAndTimeout, 1000);

export function getStatusPayload(): SystemStatusResponse {
  const snap = getSnapshot();
  const anomalies = detectAnomalies(snap, currentSettings);
  const componentHealth = computeComponentHealth(snap, anomalies);
  const overallHealth = computeOverallHealth(anomalies, snap.connectionState);

  return {
    snapshot: snap,
    overallHealth,
    activeIssuesCount: anomalies.length,
    anomalies,
    componentHealth,
    settings: getSettings(),
  };
}

export function registerSseClient(res: Response) {
  sseClients.add(res);
  const initialPayload = JSON.stringify({
    status: getStatusPayload(),
    events: getEvents(),
  });
  res.write(`data: ${initialPayload}\n\n`);
}

export function unregisterSseClient(res: Response) {
  sseClients.delete(res);
}

export function broadcastStreamUpdate() {
  if (sseClients.size === 0) return;
  const payload = JSON.stringify({
    status: getStatusPayload(),
    events: getEvents(),
  });
  for (const client of sseClients) {
    try {
      client.write(`data: ${payload}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

export function ingestHardwareTelemetry(
  payload: HardwareTelemetryPayload
): SystemStatusResponse {
  const now = new Date();
  const nowTime = formatTime(now);
  const shortTime = formatShortTime(now);
  const wasOffline = snapshot.connectionState === 'OFFLINE';

  lastPacketEpochMs = now.getTime();
  snapshot.connectionState = 'CONNECTED';
  snapshot.transport = payload.transport ?? 'WIFI_HTTP';
  snapshot.controller.online = true;
  snapshot.controller.packetsReceived += 1;
  snapshot.controller.lastDataReceived = nowTime;
  snapshot.controller.lastDataReceivedIso = now.toISOString();

  if (payload.roomId) {
    currentSettings.roomId = payload.roomId;
    snapshot.roomId = payload.roomId;
  }
  if (payload.firmwareVersion) {
    snapshot.controller.firmwareVersion = payload.firmwareVersion;
  } else if (snapshot.controller.firmwareVersion === 'Awaiting hardware') {
    snapshot.controller.firmwareVersion =
      snapshot.transport === 'USB_SERIAL' ? 'Serial Bridge' : 'ESP-HTTP';
  }
  if (typeof payload.uptimeSeconds === 'number') {
    snapshot.controller.uptimeSeconds = payload.uptimeSeconds;
  } else {
    snapshot.controller.uptimeSeconds += 1;
  }

  if (snapshot.transport === 'USB_SERIAL') {
    snapshot.wifi.connected = true;
    snapshot.wifi.signalStrengthDbm = 0;
    snapshot.wifi.signalQualityLabel = 'USB Serial';
    snapshot.wifi.lastSuccessfulTransmission = nowTime;
  } else {
    snapshot.wifi.connected = true;
    snapshot.wifi.signalStrengthDbm = payload.wifiRssi ?? -58;
    const rssi = snapshot.wifi.signalStrengthDbm;
    snapshot.wifi.signalQualityLabel =
      rssi >= -65 ? 'Strong' : rssi >= -78 ? 'Moderate' : 'Weak';
    snapshot.wifi.lastSuccessfulTransmission = nowTime;
  }

  if (wasOffline) {
    appendEvent(
      'Hardware connected',
      `Live stream active via ${snapshot.transport === 'USB_SERIAL' ? 'USB Serial' : 'Wi-Fi HTTP'}`,
      'NORMAL'
    );
  }

  const prevPir = snapshot.pir.value;
  const prevLdrClass = snapshot.ldr.classification;

  // Update PIR state
  snapshot.pir.value = payload.pir;
  snapshot.pir.stateLabel = payload.pir === 1 ? 'Motion Detected' : 'No Motion';

  const bucketKey = getBucketKey(now);
  if (!hourlyBuckets[bucketKey]) {
    hourlyBuckets[bucketKey] = {
      triggers: 0,
      cycles: 0,
      ldrSum: 0,
      ldrCount: 0,
      onPackets: 0,
      totalPackets: 0,
    };
  }
  hourlyBuckets[bucketKey].totalPackets += 1;

  if (payload.pir === 1) {
    lastMotionEpochMs = now.getTime();
    snapshot.activityMetrics.secondsSinceLastMotion = 0;
    snapshot.pir.lastTriggerTime = nowTime;
    snapshot.pir.lastTriggerIso = now.toISOString();
    snapshot.pir.responseTimeSec = 0.25;
    if (prevPir === 0 || wasOffline) {
      snapshot.pir.triggerCountToday += 1;
      hourlyBuckets[bucketKey].triggers += 1;
      appendEvent('Motion detected', 'Live PIR sensor HIGH', 'NORMAL');
    }
    snapshot.activityMetrics.activityLevel =
      snapshot.pir.triggerCountToday > 25 ? 'High' : 'Moderate';
  } else if (prevPir === 1) {
    appendEvent('No motion', 'PIR signal returned LOW', 'NORMAL');
  }

  if (lastMotionEpochMs > 0) {
    snapshot.activityMetrics.secondsSinceLastMotion = Math.max(
      0,
      Math.floor((now.getTime() - lastMotionEpochMs) / 1000)
    );
  }

  // Update LDR state
  const prevLdrVal = snapshot.ldr.value;
  snapshot.ldr.value = payload.ldr;
  snapshot.ldr.threshold = currentSettings.ldrThreshold;
  snapshot.ldr.recentReadings = [
    ...snapshot.ldr.recentReadings.slice(-11),
    { time: shortTime, value: payload.ldr },
  ];
  snapshot.ldr.averageReading = Math.round(
    snapshot.ldr.recentReadings.reduce((acc, r) => acc + r.value, 0) /
      snapshot.ldr.recentReadings.length
  );
  snapshot.ldr.suddenChangeDetected =
    prevLdrVal > 0 && Math.abs(payload.ldr - prevLdrVal) > 350;
  snapshot.ldr.readingStability = snapshot.ldr.suddenChangeDetected
    ? 'Fluctuating'
    : 'Stable';

  hourlyBuckets[bucketKey].ldrSum += payload.ldr;
  hourlyBuckets[bucketKey].ldrCount += 1;

  // Evaluate local control or respect explicit hardware lamp state
  const control = evaluateLocalControl({
    pir: snapshot.pir.value,
    ldr: snapshot.ldr.value,
    ldrThreshold: currentSettings.ldrThreshold,
    mode: currentSettings.lightingMode,
    manualLampState,
    secondsSinceLastMotion: snapshot.activityMetrics.secondsSinceLastMotion,
    idleTimeoutSec: currentSettings.idleTimeoutSec,
    currentLampState: snapshot.lamp.state,
  });

  snapshot.occupancy = control.occupancyState;
  snapshot.ldr.classification = control.lightClassification;

  if (!wasOffline && prevLdrClass !== control.lightClassification) {
    appendEvent(
      control.lightClassification === 'DARK'
        ? 'Darkness detected'
        : 'Bright condition',
      `LDR reading ${payload.ldr} (${control.lightClassification})`,
      'NORMAL'
    );
  }

  const nextLamp = payload.lamp ?? control.nextLampState;
  if (nextLamp !== snapshot.lamp.state) {
    snapshot.lamp.state = nextLamp;
    snapshot.lamp.lastStateChange = nowTime;
    snapshot.relay.state = nextLamp;
    snapshot.relay.cycleCountTotal =
      typeof payload.relayCycles === 'number'
        ? payload.relayCycles
        : snapshot.relay.cycleCountTotal + 1;
    snapshot.relay.cyclesLastHour += 1;
    snapshot.relay.lastSwitchingTime = nowTime;
    hourlyBuckets[bucketKey].cycles += 1;
    appendEvent(
      nextLamp === 'ON' ? 'Light ON' : 'Light OFF',
      payload.lamp ? 'Reported by controller' : control.reason,
      'NORMAL'
    );
  } else if (typeof payload.relayCycles === 'number') {
    snapshot.relay.cycleCountTotal = payload.relayCycles;
  }

  if (snapshot.lamp.state === 'ON') {
    hourlyBuckets[bucketKey].onPackets += 1;
    snapshot.lamp.onDurationMinutesToday = Math.round(
      Object.values(hourlyBuckets).reduce((acc, b) => acc + b.onPackets * 0.05, 0)
    );
  }

  broadcastStreamUpdate();
  return getStatusPayload();
}

export function disconnectHardware(reason = 'Hardware disconnected by user'): SystemStatusResponse {
  snapshot.connectionState = 'OFFLINE';
  snapshot.transport = 'NONE';
  snapshot.controller.online = false;
  snapshot.wifi.connected = false;
  snapshot.wifi.signalQualityLabel = 'Disconnected';
  appendEvent('Hardware disconnected', reason, 'OFFLINE');
  broadcastStreamUpdate();
  return getStatusPayload();
}

export function getSnapshot(): SensorSnapshot {
  return JSON.parse(JSON.stringify(snapshot));
}

export function getSettings(): SystemSettings {
  return { ...currentSettings };
}

export function updateSettings(partial: Partial<SystemSettings>): SystemSettings {
  currentSettings = {
    ...currentSettings,
    ...partial,
  };
  snapshot.roomId = currentSettings.roomId;
  snapshot.ldr.threshold = currentSettings.ldrThreshold;
  snapshot.activityMetrics.idleTimeoutSec = currentSettings.idleTimeoutSec;
  snapshot.lamp.mode = currentSettings.lightingMode;
  broadcastStreamUpdate();
  return getSettings();
}

export function setLightControl(input: {
  mode?: LampMode;
  lampState?: LampState;
}): SensorSnapshot {
  const now = new Date();
  const nowTime = formatTime(now);

  if (input.mode) {
    currentSettings.lightingMode = input.mode;
    snapshot.lamp.mode = input.mode;
    if (input.mode === 'MANUAL' && !input.lampState) {
      manualLampState = snapshot.lamp.state;
    }
  }

  if (input.lampState && currentSettings.lightingMode === 'MANUAL') {
    manualLampState = input.lampState;
    if (snapshot.lamp.state !== input.lampState) {
      snapshot.lamp.state = input.lampState;
      snapshot.lamp.lastStateChange = nowTime;
      snapshot.relay.state = input.lampState;
      snapshot.relay.cycleCountTotal += 1;
      snapshot.relay.cyclesLastHour += 1;
      snapshot.relay.lastSwitchingTime = nowTime;
      appendEvent(
        input.lampState === 'ON' ? 'Light ON' : 'Light OFF',
        `Manual override (${input.lampState})`,
        'NORMAL'
      );
    }
  }

  broadcastStreamUpdate();
  return getSnapshot();
}

export function getEvents(): EventLogEntry[] {
  return [...eventLog];
}

export function getAnalyticsData(timeframe: AnalyticsTimeframe): AnalyticsDataset {
  const keys = Object.keys(hourlyBuckets).sort();
  const currentBucket = getBucketKey(new Date());
  const labels = keys.length > 0 ? keys : [currentBucket];

  if (timeframe === 'today') {
    return {
      timeframe: 'today',
      motionByHour: labels.map((label) => ({
        label,
        triggers: hourlyBuckets[label]?.triggers ?? 0,
      })),
      lampOnDuration: labels.map((label) => ({
        label,
        minutes: Math.round((hourlyBuckets[label]?.onPackets ?? 0) * 0.5),
      })),
      relaySwitchingCycles: labels.map((label) => ({
        label,
        cycles: hourlyBuckets[label]?.cycles ?? 0,
      })),
      ambientLightVariation: labels.map((label) => {
        const b = hourlyBuckets[label];
        return {
          label,
          ldr: b && b.ldrCount > 0 ? Math.round(b.ldrSum / b.ldrCount) : snapshot.ldr.value,
          threshold: currentSettings.ldrThreshold,
        };
      }),
      occupancyActivityTrend: labels.map((label) => {
        const triggers = hourlyBuckets[label]?.triggers ?? 0;
        return {
          label,
          activityIndex: Math.min(100, triggers * 12),
          occupiedMinutes: Math.round((hourlyBuckets[label]?.onPackets ?? 0) * 0.5),
        };
      }),
      averageResponseTime: labels.map((label) => ({
        label,
        responseSec: snapshot.pir.responseTimeSec || 0,
      })),
    };
  }

  // Multi-day summary incorporating today's real live readings
  const todayTriggers = snapshot.pir.triggerCountToday;
  const todayCycles = snapshot.relay.cycleCountTotal;
  const todayLdr = snapshot.ldr.averageReading || snapshot.ldr.value;

  if (timeframe === '7d') {
    const days = ['Day -6', 'Day -5', 'Day -4', 'Day -3', 'Day -2', 'Yesterday', 'Today'];
    return {
      timeframe: '7d',
      motionByHour: days.map((label, i) => ({
        label,
        triggers: i === 6 ? todayTriggers : 0,
      })),
      lampOnDuration: days.map((label, i) => ({
        label,
        minutes: i === 6 ? snapshot.lamp.onDurationMinutesToday : 0,
      })),
      relaySwitchingCycles: days.map((label, i) => ({
        label,
        cycles: i === 6 ? todayCycles : 0,
      })),
      ambientLightVariation: days.map((label, i) => ({
        label,
        ldr: i === 6 ? todayLdr : 0,
        threshold: currentSettings.ldrThreshold,
      })),
      occupancyActivityTrend: days.map((label, i) => ({
        label,
        activityIndex: i === 6 ? Math.min(100, todayTriggers * 5) : 0,
        occupiedMinutes: i === 6 ? snapshot.lamp.onDurationMinutesToday : 0,
      })),
      averageResponseTime: days.map((label, i) => ({
        label,
        responseSec: i === 6 ? snapshot.pir.responseTimeSec : 0,
      })),
    };
  }

  const weeks = ['Week 1', 'Week 2', 'Week 3', 'Current Week'];
  return {
    timeframe: '30d',
    motionByHour: weeks.map((label, i) => ({
      label,
      triggers: i === 3 ? todayTriggers : 0,
    })),
    lampOnDuration: weeks.map((label, i) => ({
      label,
      minutes: i === 3 ? snapshot.lamp.onDurationMinutesToday : 0,
    })),
    relaySwitchingCycles: weeks.map((label, i) => ({
      label,
      cycles: i === 3 ? todayCycles : 0,
    })),
    ambientLightVariation: weeks.map((label, i) => ({
      label,
      ldr: i === 3 ? todayLdr : 0,
      threshold: currentSettings.ldrThreshold,
    })),
    occupancyActivityTrend: weeks.map((label, i) => ({
      label,
      activityIndex: i === 3 ? Math.min(100, todayTriggers * 5) : 0,
      occupiedMinutes: i === 3 ? snapshot.lamp.onDurationMinutesToday : 0,
    })),
    averageResponseTime: weeks.map((label, i) => ({
      label,
      responseSec: i === 3 ? snapshot.pir.responseTimeSec : 0,
    })),
  };
}
