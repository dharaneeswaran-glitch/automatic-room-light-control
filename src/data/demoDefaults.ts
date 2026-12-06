import type { SystemSettings } from '../types/telemetry';

export const DEFAULT_SETTINGS: SystemSettings = {
  roomId: 'ROOM-01',
  lightingMode: 'AUTOMATIC',
  ldrThreshold: 500,
  idleTimeoutSec: 120,
  anomalyDetectionEnabled: true,
  refreshIntervalSec: 1,
};

export const SETTINGS_STORAGE_KEY = 'autolux_settings_v2';
export const THEME_STORAGE_KEY = 'autolux_theme_v1';
