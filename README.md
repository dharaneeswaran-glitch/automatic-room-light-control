# AUTOLUX — Intelligent Room Lighting & Occupancy Monitoring System

**VIT Chennai Multidisciplinary Project (MDP) Prototype**  
Project Title: *Automatic Room Light Control Based on Occupancy*

---

## 1. System Overview

AUTOLUX pairs a local-first automatic room lighting controller (`PIR + LDR -> Microcontroller -> Relay -> Low-Voltage Lamp`) with a **real-time web monitoring dashboard** backed by Server-Sent Events (SSE) and Web Serial / Wi-Fi HTTP hardware ingestion.

- **Local Physical Control:** Switching logic operates locally on the microcontroller without relying on internet or cloud availability.
- **Real-Time Hardware Connectivity:**
  - **USB Serial (Web Serial API):** Open AUTOLUX in a standalone Chrome or Edge tab (`http://localhost:3000` locally, or open the app URL in a new tab outside embedded preview frames), plug in an Arduino/ESP32 via USB, and click **Connect Sensor via USB Serial**.
  - **Local Python USB Bridge:** Use the built-in `autolux_usb_bridge.py` snippet (`pip install pyserial`) to forward USB COM-port readings over HTTP from any browser or preview iframe.
  - **Wi-Fi HTTP Push (ESP8266 / ESP32):** Point your microcontroller to `POST /api/hardware/telemetry` to stream live packets in real time over Server-Sent Events (`/api/stream`).

---

## 2. Project Structure

```text
.
├── backend/
│   ├── controllers/systemController.ts   # HTTP & SSE request handlers
│   ├── data/telemetryStore.ts            # Real-time hardware state, SSE broadcast & timeout loop
│   └── routes/apiRoutes.ts               # /api/* endpoints
├── src/                                  # React + TypeScript + Tailwind frontend
│   ├── components/                       # HardwareConnectPanel, RoomSchematic, ManualOverrideCard, etc.
│   ├── data/demoDefaults.ts              # Default calibration settings
│   ├── hooks/                            # useAutoluxSystem, useSerialSensor, useTheme
│   ├── layouts/DashboardLayout.tsx       # Sidebar navigation + status header
│   ├── pages/                            # Dashboard, LiveMonitoring, Occupancy, Events, Diagnostics, Analytics, Settings
│   ├── services/sensorService.ts         # EventSource (SSE) + REST API client
│   ├── types/telemetry.ts                # Shared TypeScript interfaces
│   ├── utils/                            # Local control, anomaly rules, serial parser + unit tests
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── server.ts                             # Express + Vite server entry point (port 3000)
├── package.json
├── index.html
├── tsconfig.json
└── vite.config.ts
```

---

## 3. Connecting Your Physical PIR & LDR Sensors

### Option A: USB Serial (Arduino / ESP32 via USB Cable)
Print sensor readings from your sketch at `9600` or `115200` baud in any of these formats:
- `PIR:1,LDR:280` (or `PIR:1,LDR:280,LAMP:ON`)
- `{"pir":1,"ldr":280,"lamp":"ON"}`
- `1,280` or bare `1` / `0` (for PIR-only testing)

Open the app in its own Chrome/Edge tab (not inside an embedded preview iframe, which blocks `Permissions-Policy: serial`), click **Connect Sensor via USB Serial**, and select your COM/USB port.

### Option B: Wi-Fi HTTP Push (ESP8266 / ESP32)
Send an HTTP `POST` request to `/api/hardware/telemetry`:
```json
{
  "roomId": "ROOM-01",
  "pir": 1,
  "ldr": 280,
  "lamp": "ON",
  "wifiRssi": -56,
  "transport": "WIFI_HTTP"
}
```
Microcontrollers can also poll `GET /api/hardware/command` to read Manual Override or updated `ldrThreshold` and `idleTimeoutSec` settings.

---

## 4. Running Locally

```bash
npm install
npm run dev
```
Open `http://localhost:3000` in Chrome or Edge.

For production build:
```bash
npm run build
npm start
```

Run unit tests:
```bash
npx --yes tsx --test src/utils/diagnosticsEngine.test.ts src/utils/serialParser.test.ts
```
