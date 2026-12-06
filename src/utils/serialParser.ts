import type { HardwareTelemetryPayload, LampState } from '../types/telemetry';

/**
 * Parses incoming serial lines from an Arduino Uno / Nano / ESP8266 / ESP32.
 * Supports:
 * 1. JSON line: {"pir":1,"ldr":280,"lamp":"ON"}
 * 2. Key-value line: PIR:1,LDR:280,LAMP:ON
 * 3. Simple CSV: 1,280 or 1,280,1
 * 4. Plain PIR value: 1 or 0 (uses fallbackLdr if LDR sensor isn't wired yet)
 */
export function parseSerialSensorLine(
  rawLine: string,
  fallbackLdr = 320
): HardwareTelemetryPayload | null {
  const line = rawLine.trim();
  if (!line) return null;

  // 1. JSON format
  if (line.startsWith('{') && line.endsWith('}')) {
    try {
      const parsed = JSON.parse(line) as Record<string, unknown>;
      const pirRaw = parsed.pir ?? parsed.motion ?? parsed.PIR;
      if (pirRaw !== 0 && pirRaw !== 1 && pirRaw !== true && pirRaw !== false) {
        return null;
      }
      const pir: 0 | 1 = pirRaw === 1 || pirRaw === true ? 1 : 0;
      const ldrNum = Number(parsed.ldr ?? parsed.LDR ?? fallbackLdr);
      const ldr = Number.isFinite(ldrNum)
        ? Math.min(1023, Math.max(0, Math.round(ldrNum)))
        : fallbackLdr;

      let lamp: LampState | undefined;
      if (parsed.lamp === 'ON' || parsed.lamp === 1 || parsed.lamp === true) {
        lamp = 'ON';
      } else if (parsed.lamp === 'OFF' || parsed.lamp === 0 || parsed.lamp === false) {
        lamp = 'OFF';
      }

      const wifiRssi =
        typeof parsed.rssi === 'number' && Number.isFinite(parsed.rssi)
          ? parsed.rssi
          : undefined;

      return {
        pir,
        ldr,
        lamp,
        wifiRssi,
        transport: 'USB_SERIAL',
      };
    } catch {
      return null;
    }
  }

  // 2. Key-value format (e.g. PIR:1,LDR:280,LAMP:ON or PIR=1 LDR=280)
  const pirMatch = line.match(/PIR\s*[:=]\s*([01])/i);
  if (pirMatch) {
    const pir: 0 | 1 = pirMatch[1] === '1' ? 1 : 0;
    const ldrMatch = line.match(/LDR\s*[:=]\s*(\d{1,4})/i);
    const ldr = ldrMatch
      ? Math.min(1023, Math.max(0, Number(ldrMatch[1])))
      : fallbackLdr;
    const lampMatch = line.match(/LAMP\s*[:=]\s*(ON|OFF|1|0)/i);
    let lamp: LampState | undefined;
    if (lampMatch) {
      const v = lampMatch[1].toUpperCase();
      lamp = v === 'ON' || v === '1' ? 'ON' : 'OFF';
    }
    return {
      pir,
      ldr,
      lamp,
      transport: 'USB_SERIAL',
    };
  }

  // 3. CSV format: "1,280" or "1,280,ON"
  if (line.includes(',')) {
    const parts = line.split(',').map((p) => p.trim());
    if (parts[0] === '0' || parts[0] === '1') {
      const pir: 0 | 1 = parts[0] === '1' ? 1 : 0;
      const ldrNum = Number(parts[1]);
      const ldr =
        parts[1] !== undefined && Number.isFinite(ldrNum)
          ? Math.min(1023, Math.max(0, Math.round(ldrNum)))
          : fallbackLdr;
      let lamp: LampState | undefined;
      if (parts[2]) {
        const v = parts[2].toUpperCase();
        if (v === 'ON' || v === '1') lamp = 'ON';
        else if (v === 'OFF' || v === '0') lamp = 'OFF';
      }
      return {
        pir,
        ldr,
        lamp,
        transport: 'USB_SERIAL',
      };
    }
  }

  // 4. Bare single PIR digit ("0" or "1")
  if (line === '0' || line === '1') {
    return {
      pir: line === '1' ? 1 : 0,
      ldr: fallbackLdr,
      transport: 'USB_SERIAL',
    };
  }

  return null;
}
