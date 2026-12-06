import type {
  ComponentHealthItem,
  ConnectionState,
  DiagnosticAnomaly,
  DiagnosticSeverity,
  HealthStatus,
  LampMode,
  LampState,
  LightClassification,
  OccupancyState,
  SensorSnapshot,
  SystemSettings,
} from '../types/telemetry';

export interface LocalControlInput {
  pir: 0 | 1;
  ldr: number;
  ldrThreshold: number;
  mode: LampMode;
  manualLampState: LampState;
  secondsSinceLastMotion: number;
  idleTimeoutSec: number;
  currentLampState: LampState;
}

export interface LocalControlOutput {
  nextLampState: LampState;
  occupancyState: OccupancyState;
  lightClassification: LightClassification;
  reason: string;
  shouldTriggerTimeout: boolean;
}

/**
 * Models the microcontroller's local switching algorithm.
 * Runs locally on the controller without requiring Wi-Fi or dashboard connectivity.
 */
export function evaluateLocalControl(input: LocalControlInput): LocalControlOutput {
  const lightClassification: LightClassification =
    input.ldr < input.ldrThreshold ? 'DARK' : 'BRIGHT';

  const isOccupied =
    input.pir === 1 || input.secondsSinceLastMotion < input.idleTimeoutSec;
  const occupancyState: OccupancyState = isOccupied ? 'OCCUPIED' : 'VACANT';

  if (input.mode === 'MANUAL') {
    return {
      nextLampState: input.manualLampState,
      occupancyState,
      lightClassification,
      reason:
        input.manualLampState === 'ON'
          ? 'Manual override active (ON)'
          : 'Manual override active (OFF)',
      shouldTriggerTimeout: false,
    };
  }

  // Automatic local control logic
  if (lightClassification === 'BRIGHT') {
    return {
      nextLampState: 'OFF',
      occupancyState,
      lightClassification,
      reason:
        input.currentLampState === 'ON'
          ? 'Ambient light above threshold'
          : 'Bright ambient condition',
      shouldTriggerTimeout: false,
    };
  }

  // Ambient light is DARK (< threshold)
  if (input.pir === 1) {
    return {
      nextLampState: 'ON',
      occupancyState: 'OCCUPIED',
      lightClassification,
      reason: 'Motion + Dark',
      shouldTriggerTimeout: false,
    };
  }

  // No active motion right now, check idle timeout holdover
  if (input.secondsSinceLastMotion < input.idleTimeoutSec) {
    return {
      nextLampState: input.currentLampState === 'ON' ? 'ON' : 'OFF',
      occupancyState: 'OCCUPIED',
      lightClassification,
      reason:
        input.currentLampState === 'ON'
          ? 'Waiting for timeout'
          : 'No active motion',
      shouldTriggerTimeout: false,
    };
  }

  const timedOut = input.currentLampState === 'ON';
  return {
    nextLampState: 'OFF',
    occupancyState: 'VACANT',
    lightClassification,
    reason: timedOut ? 'Idle timeout' : 'Room vacant',
    shouldTriggerTimeout: timedOut,
  };
}

/**
 * Rule-based anomaly detection layer for local sensor and relay telemetry.
 * Uses conservative engineering wording and never claims certainty of hardware failure.
 */
export function detectAnomalies(
  snapshot: SensorSnapshot,
  settings: Pick<SystemSettings, 'anomalyDetectionEnabled'>,
  nowTimeStr?: string
): DiagnosticAnomaly[] {
  if (!settings.anomalyDetectionEnabled) {
    return [];
  }

  const detectedTime = nowTimeStr || snapshot.controller.lastDataReceived;
  const anomalies: DiagnosticAnomaly[] = [];

  // 1. Communication / Wi-Fi offline check
  if (snapshot.connectionState === 'OFFLINE') {
    anomalies.push({
      id: 'anom-wifi-offline',
      component: 'Wi-Fi Link',
      issue:
        'Hardware telemetry link is offline (awaiting USB Serial or Wi-Fi packet). Local controller switching continues independently.',
      severity: 'OFFLINE',
      detectedTime: snapshot.wifi.lastSuccessfulTransmission,
      possibleCauses: [
        'Microcontroller not yet connected via USB Serial or Wi-Fi HTTP',
        'Wi-Fi access point unavailable or out of range',
        'Local router DHCP lease interruption',
      ],
      recommendedAction:
        'Connect your PIR/LDR controller via USB Serial or point your ESP8266/ESP32 to POST /api/hardware/telemetry.',
    });
  }

  // 2. Missing LDR readings / sensor stream stall
  if (
    snapshot.connectionState === 'CONNECTED' &&
    (snapshot.ldr.missingReadingsCount >= 3 || !snapshot.controller.online)
  ) {
    anomalies.push({
      id: 'anom-data-stopped',
      component: 'Controller',
      issue: 'Sensor telemetry packets have stopped arriving within the expected polling interval.',
      severity: 'FAULT',
      detectedTime,
      possibleCauses: [
        'Controller power interruption',
        'ADC or GPIO bus read timeout',
        'Firmware watchdog hang or serial disconnection',
      ],
      recommendedAction:
        'Inspect microcontroller power rail (5V/3.3V), sensor header continuity, and serial/telemetry output.',
    });
  }

  // 3. PIR trigger frequency significantly below established baseline or warning flag
  const hasBaselineWindow =
    snapshot.controller.uptimeSeconds >= 3600 &&
    snapshot.controller.packetsReceived >= 30;
  const pirRatio =
    hasBaselineWindow && snapshot.pir.baselineTriggersPerDay > 0
      ? snapshot.pir.triggerCountToday / snapshot.pir.baselineTriggersPerDay
      : 1;

  if (snapshot.pir.forcedWarning || snapshot.pir.abnormalInactivity || pirRatio < 0.55) {
    anomalies.push({
      id: 'anom-pir-low-activity',
      component: 'PIR Sensor',
      issue: 'PIR trigger frequency is below the established baseline.',
      severity: 'WARNING',
      detectedTime,
      possibleCauses: [
        'Sensor Fresnel lens obstruction',
        'Sensor mounting alignment shifted',
        'Loose signal or ground wiring',
        'Supply voltage drop affecting sensitivity',
      ],
      recommendedAction:
        'Inspect PIR placement, clear line-of-sight, jumper/breadboard wiring, and 5V supply stability.',
    });
  }

  // 4. Relay excessive or unexpected switching
  if (
    snapshot.relay.forcedWarning ||
    snapshot.relay.excessiveSwitching ||
    snapshot.relay.cyclesLastHour > 12 ||
    snapshot.relay.unexpectedSwitching
  ) {
    anomalies.push({
      id: 'anom-relay-switching',
      component: 'Relay',
      issue:
        'Relay switching frequency is elevated compared with expected occupancy holdover intervals.',
      severity: 'WARNING',
      detectedTime: snapshot.relay.lastSwitchingTime,
      possibleCauses: [
        'Idle timeout configured too short or unstable PIR signal',
        'Threshold oscillation near LDR darkness boundary (missing hysteresis)',
        'Loose relay trigger wire or contact bounce',
      ],
      recommendedAction:
        'Inspect relay module optocoupler input, verify LDR threshold hysteresis, and review idle timeout configuration.',
    });
  }

  // 5. LDR reading frozen across consecutive samples
  const samples = snapshot.ldr.recentReadings;
  const allEqual =
    samples.length >= 6 &&
    samples.every((sample) => sample.value === samples[0].value);

  if (snapshot.ldr.readingStability === 'Frozen' || allEqual) {
    anomalies.push({
      id: 'anom-ldr-frozen',
      component: 'LDR Sensor',
      issue: 'LDR readings have remained unchanged over an extended sampling window.',
      severity: 'WARNING',
      detectedTime,
      possibleCauses: [
        'Sensor covered or physically shaded continuously',
        'Voltage divider resistor open or shorted',
        'Analog input pin floating or disconnected',
      ],
      recommendedAction:
        'Inspect LDR voltage divider circuit, verify analog pin reading with a multimeter, and test under varied lighting.',
    });
  }

  // 6. Controller repeated resets
  if (snapshot.controller.restartCount >= 3) {
    anomalies.push({
      id: 'anom-controller-resets',
      component: 'Controller',
      issue: `Controller recorded ${snapshot.controller.restartCount} restarts in the current monitoring window.`,
      severity: 'WARNING',
      detectedTime,
      possibleCauses: [
        'Brownout caused by relay coil current draw on shared 5V rail',
        'Unstable USB or bench power supply',
        'Watchdog reset during network reconnection',
      ],
      recommendedAction:
        'Use a dedicated supply or decoupling capacitor for the relay module and inspect brownout logs.',
    });
  }

  return anomalies;
}

/**
 * Builds the 4-row Component Health table.
 * All health ratings are explicitly labelled as software-estimated indicators.
 */
export function computeComponentHealth(
  snapshot: SensorSnapshot,
  anomalies: DiagnosticAnomaly[]
): ComponentHealthItem[] {
  const findHighestSeverity = (
    comp: ComponentHealthItem['component']
  ): DiagnosticSeverity => {
    const matches = anomalies.filter((a) => a.component === comp);
    if (matches.some((a) => a.severity === 'FAULT')) return 'FAULT';
    if (matches.some((a) => a.severity === 'OFFLINE')) return 'OFFLINE';
    if (matches.some((a) => a.severity === 'WARNING')) return 'WARNING';
    return 'NORMAL';
  };

  const isOffline = snapshot.connectionState === 'OFFLINE';

  const pirSeverity = isOffline ? 'OFFLINE' : findHighestSeverity('PIR Sensor');
  const ldrSeverity = isOffline ? 'OFFLINE' : findHighestSeverity('LDR Sensor');
  const relaySeverity = isOffline ? 'OFFLINE' : findHighestSeverity('Relay');
  const ctrlSeverity = isOffline ? 'OFFLINE' : findHighestSeverity('Controller');

  return [
    {
      component: 'PIR Sensor',
      status: pirSeverity,
      observedBehaviour:
        pirSeverity === 'OFFLINE'
          ? 'Telemetry link unavailable'
          : pirSeverity === 'WARNING'
            ? 'Lower trigger frequency than baseline'
            : `${snapshot.pir.triggerCountToday} triggers today (avg ${snapshot.pir.responseTimeSec.toFixed(1)}s response)`,
      cyclesOrMetric: `${snapshot.pir.triggerCountToday} triggers`,
      healthEstimate:
        pirSeverity === 'NORMAL'
          ? 'Nominal (Est.)'
          : pirSeverity === 'WARNING'
            ? 'Inspect (Est.)'
            : pirSeverity === 'OFFLINE'
              ? 'Unknown (Offline)'
              : 'Requires Check (Est.)',
      recommendation:
        pirSeverity === 'WARNING'
          ? 'Inspect PIR alignment, lens, and wiring'
          : pirSeverity === 'OFFLINE'
            ? 'Restore telemetry connection to evaluate'
            : 'No action required',
    },
    {
      component: 'LDR Sensor',
      status: ldrSeverity,
      observedBehaviour:
        ldrSeverity === 'OFFLINE'
          ? 'Telemetry link unavailable'
          : ldrSeverity === 'WARNING'
            ? 'Constant or frozen ADC readings'
            : `Stable response (${snapshot.ldr.value} ADC / ${snapshot.ldr.classification})`,
      cyclesOrMetric: `Avg ${snapshot.ldr.averageReading} ADC`,
      healthEstimate:
        ldrSeverity === 'NORMAL'
          ? 'Nominal (Est.)'
          : ldrSeverity === 'WARNING'
            ? 'Monitor (Est.)'
            : ldrSeverity === 'OFFLINE'
              ? 'Unknown (Offline)'
              : 'Requires Check (Est.)',
      recommendation:
        ldrSeverity === 'WARNING'
          ? 'Verify voltage divider and analog input pin'
          : ldrSeverity === 'OFFLINE'
            ? 'Restore telemetry connection to evaluate'
            : 'No action required',
    },
    {
      component: 'Relay',
      status: relaySeverity,
      observedBehaviour:
        relaySeverity === 'OFFLINE'
          ? 'Telemetry link unavailable'
          : relaySeverity === 'WARNING'
            ? 'High switching activity detected'
            : `Clean switching (${snapshot.relay.switchingResponseMs}ms response)`,
      cyclesOrMetric: `${snapshot.relay.cycleCountTotal.toLocaleString()} cycles`,
      healthEstimate:
        relaySeverity === 'NORMAL'
          ? 'Nominal (Est.)'
          : relaySeverity === 'WARNING'
            ? 'Monitor (Est.)'
            : relaySeverity === 'OFFLINE'
              ? 'Unknown (Offline)'
              : 'Requires Check (Est.)',
      recommendation:
        relaySeverity === 'WARNING'
          ? 'Inspect relay contacts, trigger wire, and timeout'
          : relaySeverity === 'OFFLINE'
            ? 'Restore telemetry connection to evaluate'
            : 'No action required',
    },
    {
      component: 'Controller',
      status: ctrlSeverity,
      observedBehaviour:
        ctrlSeverity === 'OFFLINE'
          ? 'Last packet stale; local loop active'
          : ctrlSeverity === 'FAULT'
            ? 'Telemetry packets stopped arriving'
            : ctrlSeverity === 'WARNING'
              ? `Elevated restart count (${snapshot.controller.restartCount})`
              : `Online (${snapshot.controller.firmwareVersion}) · ${snapshot.controller.restartCount} resets`,
      cyclesOrMetric: `${Math.floor(snapshot.controller.uptimeSeconds / 3600)}h ${Math.floor((snapshot.controller.uptimeSeconds % 3600) / 60)}m uptime`,
      healthEstimate:
        ctrlSeverity === 'NORMAL'
          ? 'Nominal (Est.)'
          : ctrlSeverity === 'WARNING'
            ? 'Monitor (Est.)'
            : ctrlSeverity === 'OFFLINE'
              ? 'Local Active / Link Offline'
              : 'Requires Check (Est.)',
      recommendation:
        ctrlSeverity === 'FAULT' || ctrlSeverity === 'WARNING'
          ? 'Check 5V power rail and controller logs'
          : ctrlSeverity === 'OFFLINE'
            ? 'Check Wi-Fi connectivity'
            : 'No action required',
    },
  ];
}

export function computeOverallHealth(
  anomalies: DiagnosticAnomaly[],
  connectionState: ConnectionState
): HealthStatus {
  if (anomalies.some((a) => a.severity === 'FAULT')) {
    return 'FAULT';
  }
  if (connectionState === 'OFFLINE' || anomalies.some((a) => a.severity === 'WARNING' || a.severity === 'OFFLINE')) {
    return 'WARNING';
  }
  return 'HEALTHY';
}
