export type OccupancyState = 'OCCUPIED' | 'VACANT';
export type LightClassification = 'DARK' | 'BRIGHT';
export type LampMode = 'AUTOMATIC' | 'MANUAL';
export type LampState = 'ON' | 'OFF';
export type HealthStatus = 'HEALTHY' | 'WARNING' | 'FAULT';
export type DiagnosticSeverity = 'NORMAL' | 'WARNING' | 'FAULT' | 'OFFLINE';
export type ConnectionState = 'CONNECTED' | 'OFFLINE';
export type HardwareTransport = 'NONE' | 'USB_SERIAL' | 'WIFI_HTTP';

export type SupportedEventType =
  | 'Motion detected'
  | 'No motion'
  | 'Darkness detected'
  | 'Light ON'
  | 'Light OFF'
  | 'Idle timeout'
  | 'Bright condition'
  | 'Sensor warning'
  | 'Relay warning'
  | 'Communication lost'
  | 'Communication restored'
  | 'Hardware connected'
  | 'Hardware disconnected';

export interface LdrSample {
  time: string;
  value: number;
}

export interface HardwareTelemetryPayload {
  roomId?: string;
  pir: 0 | 1;
  ldr: number;
  lamp?: LampState;
  relayCycles?: number;
  wifiRssi?: number;
  uptimeSeconds?: number;
  firmwareVersion?: string;
  transport?: HardwareTransport;
}

export interface SensorSnapshot {
  roomId: string;
  transport: HardwareTransport;
  connectionState: ConnectionState;
  occupancy: OccupancyState;
  pir: {
    value: 0 | 1;
    stateLabel: 'Motion Detected' | 'No Motion';
    lastTriggerTime: string;
    lastTriggerIso: string;
    triggerCountToday: number;
    baselineTriggersPerDay: number;
    responseTimeSec: number;
    triggersPerHour: number;
    abnormalInactivity: boolean;
    possibleObstruction: boolean;
    forcedWarning: boolean;
  };
  ldr: {
    value: number;
    threshold: number;
    classification: LightClassification;
    averageReading: number;
    recentReadings: LdrSample[];
    readingStability: 'Stable' | 'Fluctuating' | 'Frozen' | 'No Signal';
    missingReadingsCount: number;
    suddenChangeDetected: boolean;
  };
  lamp: {
    state: LampState;
    mode: LampMode;
    lastStateChange: string;
    onDurationMinutesToday: number;
  };
  relay: {
    state: LampState;
    cycleCountTotal: number;
    cyclesLastHour: number;
    switchingResponseMs: number;
    lastSwitchingTime: string;
    unexpectedSwitching: boolean;
    excessiveSwitching: boolean;
    forcedWarning: boolean;
  };
  controller: {
    online: boolean;
    uptimeSeconds: number;
    lastDataReceived: string;
    lastDataReceivedIso: string;
    firmwareVersion: string;
    restartCount: number;
    localControlActive: boolean;
    packetsReceived: number;
  };
  wifi: {
    connected: boolean;
    signalStrengthDbm: number;
    signalQualityLabel: 'Strong' | 'Moderate' | 'Weak' | 'USB Serial' | 'Disconnected';
    disconnectionCountToday: number;
    lastSuccessfulTransmission: string;
  };
  activityMetrics: {
    activityLevel: 'Low' | 'Moderate' | 'High' | 'Idle';
    averageActivePeriodMin: number;
    peakActivityPeriod: string;
    idleTimeoutSec: number;
    secondsSinceLastMotion: number;
  };
}

export interface EventLogEntry {
  id: string;
  timestamp: string;
  isoTime: string;
  event: SupportedEventType;
  pir: 0 | 1;
  ldr: number;
  lamp: LampState;
  reason: string;
  status: DiagnosticSeverity;
}

export interface DiagnosticAnomaly {
  id: string;
  component: 'PIR Sensor' | 'LDR Sensor' | 'Relay' | 'Controller' | 'Wi-Fi Link';
  issue: string;
  severity: DiagnosticSeverity;
  detectedTime: string;
  possibleCauses: string[];
  recommendedAction: string;
}

export interface ComponentHealthItem {
  component: 'PIR Sensor' | 'LDR Sensor' | 'Relay' | 'Controller';
  status: DiagnosticSeverity;
  observedBehaviour: string;
  cyclesOrMetric: string;
  healthEstimate: string;
  recommendation: string;
}

export type AnalyticsTimeframe = 'today' | '7d' | '30d';

export interface AnalyticsDataset {
  timeframe: AnalyticsTimeframe;
  motionByHour: { label: string; triggers: number }[];
  lampOnDuration: { label: string; minutes: number }[];
  relaySwitchingCycles: { label: string; cycles: number }[];
  ambientLightVariation: { label: string; ldr: number; threshold: number }[];
  occupancyActivityTrend: { label: string; activityIndex: number; occupiedMinutes: number }[];
  averageResponseTime: { label: string; responseSec: number }[];
}

export interface SystemSettings {
  roomId: string;
  lightingMode: LampMode;
  ldrThreshold: number;
  idleTimeoutSec: number;
  anomalyDetectionEnabled: boolean;
  refreshIntervalSec: 1 | 2 | 5;
}

export interface SystemStatusResponse {
  snapshot: SensorSnapshot;
  overallHealth: HealthStatus;
  activeIssuesCount: number;
  anomalies: DiagnosticAnomaly[];
  componentHealth: ComponentHealthItem[];
  settings: SystemSettings;
}
