import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateLocalControl,
  detectAnomalies,
  computeComponentHealth,
  computeOverallHealth,
} from './diagnosticsEngine';
import type { SensorSnapshot } from '../types/telemetry';

function createBaseSnapshot(): SensorSnapshot {
  return {
    roomId: 'DEMO-01',
    transport: 'WIFI_HTTP',
    connectionState: 'CONNECTED',
    occupancy: 'OCCUPIED',
    pir: {
      value: 1,
      stateLabel: 'Motion Detected',
      lastTriggerTime: '10:04:15',
      lastTriggerIso: '2026-12-06T10:04:15.000Z',
      triggerCountToday: 64,
      baselineTriggersPerDay: 68,
      responseTimeSec: 0.7,
      triggersPerHour: 8.2,
      abnormalInactivity: false,
      possibleObstruction: false,
      forcedWarning: false,
    },
    ldr: {
      value: 280,
      threshold: 500,
      classification: 'DARK',
      averageReading: 310,
      recentReadings: [
        { time: '10:00', value: 295 },
        { time: '10:01', value: 290 },
        { time: '10:02', value: 285 },
        { time: '10:03', value: 282 },
        { time: '10:04', value: 278 },
        { time: '10:05', value: 280 },
      ],
      readingStability: 'Stable',
      missingReadingsCount: 0,
      suddenChangeDetected: false,
    },
    lamp: {
      state: 'ON',
      mode: 'AUTOMATIC',
      lastStateChange: '10:04:15',
      onDurationMinutesToday: 145,
    },
    relay: {
      state: 'ON',
      cycleCountTotal: 1420,
      cyclesLastHour: 4,
      switchingResponseMs: 18,
      lastSwitchingTime: '10:04:15',
      unexpectedSwitching: false,
      excessiveSwitching: false,
      forcedWarning: false,
    },
    controller: {
      online: true,
      uptimeSeconds: 18420,
      lastDataReceived: '10:05:00',
      lastDataReceivedIso: '2026-12-06T10:05:00.000Z',
      firmwareVersion: 'v1.4.2-mdp',
      restartCount: 0,
      localControlActive: true,
      packetsReceived: 42,
    },
    wifi: {
      connected: true,
      signalStrengthDbm: -58,
      signalQualityLabel: 'Strong',
      disconnectionCountToday: 0,
      lastSuccessfulTransmission: '10:05:00',
    },
    activityMetrics: {
      activityLevel: 'Moderate',
      averageActivePeriodMin: 24,
      peakActivityPeriod: '10:00 - 11:00',
      idleTimeoutSec: 120,
      secondsSinceLastMotion: 0,
    },
  };
}

test('evaluateLocalControl turns lamp ON when motion detected and room is dark', () => {
  const result = evaluateLocalControl({
    pir: 1,
    ldr: 280,
    ldrThreshold: 500,
    mode: 'AUTOMATIC',
    manualLampState: 'OFF',
    secondsSinceLastMotion: 0,
    idleTimeoutSec: 120,
    currentLampState: 'OFF',
  });
  assert.equal(result.nextLampState, 'ON');
  assert.equal(result.occupancyState, 'OCCUPIED');
  assert.equal(result.lightClassification, 'DARK');
  assert.equal(result.reason, 'Motion + Dark');
});

test('evaluateLocalControl turns lamp OFF when ambient light is bright even if occupied', () => {
  const result = evaluateLocalControl({
    pir: 1,
    ldr: 720,
    ldrThreshold: 500,
    mode: 'AUTOMATIC',
    manualLampState: 'OFF',
    secondsSinceLastMotion: 0,
    idleTimeoutSec: 120,
    currentLampState: 'ON',
  });
  assert.equal(result.nextLampState, 'OFF');
  assert.equal(result.lightClassification, 'BRIGHT');
  assert.equal(result.occupancyState, 'OCCUPIED');
});

test('evaluateLocalControl enforces idle timeout when no motion exceeds threshold', () => {
  const result = evaluateLocalControl({
    pir: 0,
    ldr: 250,
    ldrThreshold: 500,
    mode: 'AUTOMATIC',
    manualLampState: 'OFF',
    secondsSinceLastMotion: 125,
    idleTimeoutSec: 120,
    currentLampState: 'ON',
  });
  assert.equal(result.nextLampState, 'OFF');
  assert.equal(result.occupancyState, 'VACANT');
  assert.equal(result.shouldTriggerTimeout, true);
  assert.equal(result.reason, 'Idle timeout');
});

test('evaluateLocalControl respects manual override mode', () => {
  const result = evaluateLocalControl({
    pir: 0,
    ldr: 850,
    ldrThreshold: 500,
    mode: 'MANUAL',
    manualLampState: 'ON',
    secondsSinceLastMotion: 400,
    idleTimeoutSec: 120,
    currentLampState: 'OFF',
  });
  assert.equal(result.nextLampState, 'ON');
  assert.equal(result.reason, 'Manual override active (ON)');
});

test('detectAnomalies reports nominal state when sensors are healthy', () => {
  const snapshot = createBaseSnapshot();
  const anomalies = detectAnomalies(snapshot, { anomalyDetectionEnabled: true });
  assert.equal(anomalies.length, 0);
  assert.equal(computeOverallHealth(anomalies, snapshot.connectionState), 'HEALTHY');
});

test('detectAnomalies flags low PIR frequency, excessive relay cycles, and offline Wi-Fi', () => {
  const snapshot = createBaseSnapshot();
  snapshot.pir.triggerCountToday = 20;
  snapshot.relay.cyclesLastHour = 18;
  snapshot.connectionState = 'OFFLINE';
  snapshot.wifi.connected = false;

  const anomalies = detectAnomalies(snapshot, { anomalyDetectionEnabled: true });
  assert.equal(anomalies.length, 3);
  assert.ok(anomalies.some((a) => a.component === 'PIR Sensor' && a.severity === 'WARNING'));
  assert.ok(anomalies.some((a) => a.component === 'Relay' && a.severity === 'WARNING'));
  assert.ok(anomalies.some((a) => a.component === 'Wi-Fi Link' && a.severity === 'OFFLINE'));
  assert.equal(computeOverallHealth(anomalies, snapshot.connectionState), 'WARNING');

  const healthRows = computeComponentHealth(snapshot, anomalies);
  assert.equal(healthRows.length, 4);
  assert.equal(healthRows[0].healthEstimate, 'Unknown (Offline)');
});

test('detectAnomalies does not flag low PIR baseline warning on initial hardware packets', () => {
  const snapshot = createBaseSnapshot();
  snapshot.pir.triggerCountToday = 1;
  snapshot.pir.baselineTriggersPerDay = 40;
  snapshot.controller.packetsReceived = 1;
  snapshot.controller.uptimeSeconds = 1;

  const anomalies = detectAnomalies(snapshot, { anomalyDetectionEnabled: true });
  assert.equal(anomalies.length, 0);
  assert.equal(computeOverallHealth(anomalies, snapshot.connectionState), 'HEALTHY');
});

