import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  ExternalLink,
  Usb,
  Wifi,
  Unplug,
} from 'lucide-react';
import type {
  ConnectionState,
  HardwareTelemetryPayload,
  HardwareTransport,
} from '../types/telemetry';

interface HardwareConnectPanelProps {
  connectionState: ConnectionState;
  transport: HardwareTransport;
  roomId: string;
  ldrThreshold: number;
  serial: {
    supported: boolean;
    policyBlocked: boolean;
    connected: boolean;
    connecting: boolean;
    baudRate: number;
    setBaudRate: (baud: number) => void;
    serialError: string | null;
    recentLines: string[];
    lastParsedSummary: string | null;
    connectSerial: () => Promise<void>;
    disconnectSerial: () => Promise<void>;
  };
  busy: boolean;
  onSendPacket: (payload: HardwareTelemetryPayload) => Promise<void>;
  onDisconnect: () => Promise<void>;
}

export function HardwareConnectPanel({
  connectionState,
  transport,
  roomId,
  ldrThreshold,
  serial,
  busy,
  onSendPacket,
  onDisconnect,
}: HardwareConnectPanelProps) {
  const [showWifiGuide, setShowWifiGuide] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'endpoint' | 'url' | 'bridge' | null>(null);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const currentHref =
    typeof window !== 'undefined' ? window.location.href : 'http://localhost:3000';
  const telemetryUrl = `${origin}/api/hardware/telemetry`;

  const espSnippet = `// ESP32 / ESP8266 Real-Time Push Snippet
// Send every 1-2s or on PIR state change:
// POST ${telemetryUrl}
// Content-Type: application/json
// {"roomId":"${roomId}","pir":digitalRead(PIR_PIN),"ldr":analogRead(LDR_PIN),"transport":"WIFI_HTTP"}`;

  const arduinoSerialSnippet = `// Arduino Uno / Nano USB Serial Output (9600 baud)
void loop() {
  int pir = digitalRead(PIR_PIN);
  int ldr = analogRead(LDR_PIN);
  Serial.print("PIR:"); Serial.print(pir);
  Serial.print(",LDR:"); Serial.println(ldr);
  delay(500);
}`;

  const pythonBridgeSnippet = `# autolux_usb_bridge.py (pip install pyserial)
# Works even inside embedded browser previews: python autolux_usb_bridge.py COM3
import json, re, sys, urllib.request, serial

port = sys.argv[1] if len(sys.argv) > 1 else "COM3"
baud = int(sys.argv[2]) if len(sys.argv) > 2 else ${serial.baudRate}
ser = serial.Serial(port, baud, timeout=1)
print(f"Streaming {port} @ {baud} -> ${telemetryUrl}")

while True:
    line = ser.readline().decode("utf-8", errors="ignore").strip()
    if not line:
        continue
    m_pir = re.search(r"pir\\s*[:=]\\s*([01])", line, re.I)
    m_ldr = re.search(r"ldr\\s*[:=]\\s*(\\d+)", line, re.I)
    pir = int(m_pir.group(1)) if m_pir else (1 if line == "1" else 0 if line == "0" else None)
    ldr = int(m_ldr.group(1)) if m_ldr else 250
    if pir is None:
        continue
    body = json.dumps({"roomId": "${roomId}", "pir": pir, "ldr": ldr, "transport": "USB_SERIAL"}).encode()
    req = urllib.request.Request("${telemetryUrl}", data=body, headers={"Content-Type": "application/json"})
    urllib.request.urlopen(req, timeout=3).read()`;

  const handleCopy = async (key: 'endpoint' | 'url' | 'bridge', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <section
      aria-label="Connect Physical Sensor Hardware"
      className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Connect PIR &amp; LDR Sensor Hardware (Real-Time)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Stream live readings directly from an Arduino / ESP32 over USB Serial or from an ESP8266 / ESP32 over Wi-Fi HTTP.
          </p>
        </div>

        <div className="text-xs font-mono">
          {connectionState === 'CONNECTED' ? (
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
              LIVE STREAM ACTIVE ({transport === 'USB_SERIAL' ? 'USB SERIAL' : 'WI-FI HTTP'})
            </span>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              AWAITING SENSOR DATA
            </span>
          )}
        </div>
      </div>

      {/* Primary Connection Controls */}
      <div className="flex flex-wrap items-center gap-3">
        {!serial.connected ? (
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="serial-baud-rate">
              Serial Baud Rate
            </label>
            <select
              id="serial-baud-rate"
              value={serial.baudRate}
              onChange={(e) => serial.setBaudRate(Number(e.target.value))}
              className="px-2.5 py-2 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14181F] text-slate-900 dark:text-slate-100"
            >
              <option value={9600}>9600 baud</option>
              <option value={115200}>115200 baud</option>
            </select>

            <button
              type="button"
              disabled={serial.connecting}
              onClick={() => void serial.connectSerial()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Usb className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {serial.connecting ? 'Selecting Port...' : 'Connect Sensor via USB Serial'}
              </span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void serial.disconnectSerial()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-colors whitespace-nowrap"
          >
            <Unplug className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Disconnect USB Sensor</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowWifiGuide((prev) => !prev)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
        >
          <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
          <span>ESP8266 / ESP32 Wi-Fi &amp; USB Bridge</span>
          {showWifiGuide ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>

        {/* Live Hardware Signal Test Controls for Bench Verification */}
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void onSendPacket({
                roomId,
                pir: 1,
                ldr: Math.max(100, ldrThreshold - 220),
                transport: 'WIFI_HTTP',
              })
            }
            className="px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap"
          >
            Test PIR Motion (1)
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void onSendPacket({
                roomId,
                pir: 0,
                ldr: Math.min(950, ldrThreshold + 240),
                transport: 'WIFI_HTTP',
              })
            }
            className="px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap"
          >
            Test Idle + Bright
          </button>
          {connectionState === 'CONNECTED' && !serial.connected && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onDisconnect()}
              className="px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Disconnect
            </button>
          )}
        </div>
      </div>

      {/* Embedded Frame Permissions-Policy Notice */}
      {serial.policyBlocked && !serial.connected && (
        <div className="p-3.5 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-950 dark:text-amber-200 space-y-2.5">
          <div>
            <span className="font-semibold">
              Browser iframe restriction detected (Permissions-Policy: serial):
            </span>{' '}
            Direct USB COM-port selection is blocked when running inside an embedded preview frame. Open AUTOLUX in a standalone Chrome/Edge browser tab to connect via USB Serial directly, or run the local Python USB Bridge below.
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={currentHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open in New Tab (Enables USB Serial)</span>
            </a>
            <button
              type="button"
              onClick={() => void handleCopy('url', currentHref)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-300 dark:border-amber-700 bg-white dark:bg-[#1B212B] text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {copiedKey === 'url' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>App URL Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy App URL</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowWifiGuide(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-300 dark:border-amber-700 bg-white dark:bg-[#1B212B] text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <span>Use Local Python USB Bridge</span>
            </button>
          </div>
        </div>
      )}

      {/* Non-policy Serial Errors */}
      {serial.serialError && !serial.policyBlocked && (
        <div className="p-3 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200">
          {serial.serialError}
        </div>
      )}

      {serial.connected && (
        <div className="p-3 rounded-md bg-slate-50 dark:bg-[#14181F] border border-slate-200 dark:border-slate-700/70 text-xs space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Live USB Serial Monitor ({serial.baudRate} baud)
            </span>
            {serial.lastParsedSummary && (
              <span className="font-mono text-emerald-700 dark:text-emerald-400">
                Parsed: {serial.lastParsedSummary}
              </span>
            )}
          </div>
          <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400 max-h-20 overflow-y-auto">
            {serial.recentLines.length === 0
              ? 'Waiting for serial lines (e.g. PIR:1,LDR:280 or {"pir":1,"ldr":280})...'
              : serial.recentLines.map((line, i) => <div key={i}>{line}</div>)}
          </div>
        </div>
      )}

      {/* Expandable Wi-Fi / Arduino / Python USB Bridge Guide */}
      {showWifiGuide && (
        <div className="pt-3 border-t border-slate-200 dark:border-slate-700/70 space-y-4 text-xs">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-md bg-slate-50 dark:bg-[#14181F] border border-slate-200 dark:border-slate-700/60 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Wi-Fi Endpoint (ESP8266 / ESP32)
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy('endpoint', telemetryUrl)}
                  className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {copiedKey === 'endpoint' ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy URL</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-2.5 rounded bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 overflow-x-auto text-[11px] font-mono text-slate-700 dark:text-slate-300">
                {espSnippet}
              </pre>
            </div>

            <div className="p-3.5 rounded-md bg-slate-50 dark:bg-[#14181F] border border-slate-200 dark:border-slate-700/60 space-y-2">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Arduino USB Serial Output Format
              </div>
              <pre className="p-2.5 rounded bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 overflow-x-auto text-[11px] font-mono text-slate-700 dark:text-slate-300">
                {arduinoSerialSnippet}
              </pre>
            </div>
          </div>

          <div className="p-3.5 rounded-md bg-slate-50 dark:bg-[#14181F] border border-slate-200 dark:border-slate-700/60 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Local PC USB Serial Bridge (Works in Any Browser &amp; Preview Frame)
              </span>
              <button
                type="button"
                onClick={() => void handleCopy('bridge', pythonBridgeSnippet)}
                className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
              >
                {copiedKey === 'bridge' ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copied Script</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Python Bridge</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-2.5 rounded bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 overflow-x-auto text-[11px] font-mono text-slate-700 dark:text-slate-300">
              {pythonBridgeSnippet}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}
