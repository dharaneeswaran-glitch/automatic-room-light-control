import type { SensorSnapshot } from '../types/telemetry';

interface RoomSchematicProps {
  snapshot: SensorSnapshot;
}

export function RoomSchematic({ snapshot }: RoomSchematicProps) {
  const isOccupied = snapshot.occupancy === 'OCCUPIED';
  const motionActive = snapshot.pir.value === 1;
  const lampOn = snapshot.lamp.state === 'ON';
  const isDark = snapshot.ldr.classification === 'DARK';
  const isOffline = snapshot.connectionState === 'OFFLINE';

  return (
    <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Room Floorplan &amp; Sensor Telemetry Map
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Engineering schematic of {snapshot.roomId} showing physical sensor coverage, relay actuation, and occupancy state
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
          <span>
            State:{' '}
            <strong
              className={
                isOccupied
                  ? 'text-blue-700 dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-400'
              }
            >
              {snapshot.occupancy}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Lamp:{' '}
            <strong
              className={
                lampOn
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-600 dark:text-slate-400'
              }
            >
              {snapshot.lamp.state}
            </strong>
          </span>
        </div>
      </div>

      <div className="relative bg-slate-50 dark:bg-[#14181F] border border-slate-200 dark:border-slate-700/60 rounded-md overflow-hidden">
        <svg
          viewBox="0 0 720 340"
          className="w-full h-auto block select-none"
          role="img"
          aria-label={`Technical room schematic for ${snapshot.roomId}. Occupancy is ${snapshot.occupancy}. Lamp is ${snapshot.lamp.state}.`}
        >
          <defs>
            <pattern
              id="cad-grid"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.6"
                className="text-slate-200 dark:text-slate-800"
              />
            </pattern>
            <radialGradient id="lamp-illumination" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.34" />
              <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="pir-cone" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop
                offset="0%"
                stopColor={motionActive ? '#2563EB' : '#64748B'}
                stopOpacity={motionActive ? '0.26' : '0.09'}
              />
              <stop
                offset="100%"
                stopColor={motionActive ? '#2563EB' : '#64748B'}
                stopOpacity="0.02"
              />
            </linearGradient>
          </defs>

          {/* Coordinate grid background */}
          <rect width="720" height="340" fill="url(#cad-grid)" />

          {/* Ambient darkness overlay inside room when DARK */}
          <rect
            x="48"
            y="36"
            width="500"
            height="268"
            className={
              isDark
                ? 'fill-slate-900/10 dark:fill-slate-950/55 transition-colors duration-300'
                : 'fill-white/60 dark:fill-slate-800/20 transition-colors duration-300'
            }
          />

          {/* Lamp illumination field when ON */}
          {lampOn && (
            <circle
              cx="300"
              cy="170"
              r="145"
              fill="url(#lamp-illumination)"
            />
          )}

          {/* Room Outer Boundary Walls */}
          <rect
            x="48"
            y="36"
            width="500"
            height="268"
            fill="none"
            strokeWidth="3"
            className="stroke-slate-700 dark:stroke-slate-400"
          />

          {/* Window along top wall (for LDR ambient daylight reference) */}
          <line
            x1="360"
            y1="36"
            x2="476"
            y2="36"
            strokeWidth="5"
            className={
              isDark
                ? 'stroke-slate-500 dark:stroke-slate-600'
                : 'stroke-sky-400 dark:stroke-sky-400'
            }
          />
          <text
            x="418"
            y="24"
            textAnchor="middle"
            className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
          >
            WINDOW ({isDark ? 'LOW LUX' : 'DAYLIGHT'})
          </text>

          {/* Door opening & swing arc on bottom-left */}
          <rect
            x="88"
            y="301"
            width="58"
            height="6"
            className="fill-slate-50 dark:fill-[#14181F]"
          />
          <path
            d="M 88 304 L 88 250 A 54 54 0 0 1 142 304"
            fill="none"
            strokeWidth="1.25"
            strokeDasharray="4 3"
            className="stroke-slate-400 dark:stroke-slate-500"
          />
          <line
            x1="88"
            y1="304"
            x2="88"
            y2="250"
            strokeWidth="2.5"
            className="stroke-slate-700 dark:stroke-slate-400"
          />
          <text
            x="116"
            y="324"
            textAnchor="middle"
            className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
          >
            ENTRY DOOR
          </text>

          {/* PIR Coverage Cone from top-left corner */}
          <path
            d="M 62 50 L 340 165 L 185 288 Z"
            fill="url(#pir-cone)"
            strokeWidth="1"
            strokeDasharray={motionActive ? 'none' : '4 4'}
            className={
              motionActive
                ? 'stroke-blue-600/70 dark:stroke-blue-400/70'
                : 'stroke-slate-400/50 dark:stroke-slate-600/60'
            }
          />

          {/* Wiring / Signal Paths from Sensors -> Controller -> Relay -> Lamp */}
          {/* PIR -> Controller */}
          <polyline
            points="62,50 62,20 620,20 620,108"
            fill="none"
            strokeWidth="1.5"
            className={
              motionActive
                ? 'stroke-blue-600 dark:stroke-blue-400'
                : 'stroke-slate-300 dark:stroke-slate-600'
            }
          />
          {/* LDR -> Controller */}
          <polyline
            points="512,68 620,68 620,108"
            fill="none"
            strokeWidth="1.5"
            className="stroke-teal-600/70 dark:stroke-teal-400/70"
          />
          {/* Controller -> Relay -> Lamp */}
          <polyline
            points="620,176 620,224"
            fill="none"
            strokeWidth="1.5"
            className={
              lampOn
                ? 'stroke-amber-500'
                : 'stroke-slate-300 dark:stroke-slate-600'
            }
          />
          <polyline
            points="572,252 300,252 300,192"
            fill="none"
            strokeWidth="1.75"
            strokeDasharray={lampOn ? 'none' : '4 3'}
            className={
              lampOn
                ? 'stroke-amber-500'
                : 'stroke-slate-300 dark:stroke-slate-600'
            }
          />

          {/* PIR Sensor Node (Top-Left Corner) */}
          <g transform="translate(62, 50)">
            <rect
              x="-14"
              y="-14"
              width="28"
              height="28"
              rx="4"
              className={
                motionActive
                  ? 'fill-blue-600 stroke-blue-700'
                  : 'fill-white dark:fill-slate-800 stroke-slate-400 dark:stroke-slate-500'
              }
              strokeWidth="1.5"
            />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              className={`text-[9px] font-mono font-semibold ${
                motionActive
                  ? 'fill-white'
                  : 'fill-slate-700 dark:fill-slate-200'
              }`}
            >
              PIR
            </text>
          </g>
          <text
            x="90"
            y="53"
            className="fill-slate-700 dark:fill-slate-300 text-[10px] font-mono"
          >
            PIR: {motionActive ? '1 (MOTION)' : '0 (IDLE)'}
          </text>

          {/* LDR Sensor Node (Near Window) */}
          <g transform="translate(500, 68)">
            <rect
              x="-16"
              y="-14"
              width="32"
              height="28"
              rx="4"
              className="fill-white dark:fill-slate-800 stroke-teal-600 dark:stroke-teal-400"
              strokeWidth="1.5"
            />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              className="fill-teal-700 dark:fill-teal-300 text-[9px] font-mono font-semibold"
            >
              LDR
            </text>
          </g>
          <text
            x="500"
            y="100"
            textAnchor="middle"
            className="fill-slate-700 dark:fill-slate-300 text-[10px] font-mono"
          >
            LDR: {snapshot.ldr.value} ({snapshot.ldr.classification})
          </text>

          {/* Ceiling Lamp Fixture (Center) */}
          <g transform="translate(300, 170)">
            <circle
              r="22"
              className={
                lampOn
                  ? 'fill-amber-400 stroke-amber-600'
                  : 'fill-slate-100 dark:fill-slate-800 stroke-slate-400 dark:stroke-slate-500'
              }
              strokeWidth="2"
            />
            <line
              x1="-10"
              y1="-10"
              x2="10"
              y2="10"
              strokeWidth="1.5"
              className={
                lampOn
                  ? 'stroke-amber-900'
                  : 'stroke-slate-400 dark:stroke-slate-500'
              }
            />
            <line
              x1="10"
              y1="-10"
              x2="-10"
              y2="10"
              strokeWidth="1.5"
              className={
                lampOn
                  ? 'stroke-amber-900'
                  : 'stroke-slate-400 dark:stroke-slate-500'
              }
            />
            <text
              x="0"
              y="-30"
              textAnchor="middle"
              className="fill-slate-700 dark:fill-slate-200 text-[10px] font-mono font-semibold"
            >
              DEMO LAMP ({snapshot.lamp.state})
            </text>
          </g>

          {/* Occupancy Indicator inside Detection Zone */}
          {isOccupied ? (
            <g transform="translate(205, 195)">
              <circle
                cx="0"
                cy="-14"
                r="6"
                className="fill-blue-600 dark:fill-blue-400"
              />
              <path
                d="M -10 8 C -10 -2 10 -2 10 8 Z"
                className="fill-blue-600 dark:fill-blue-400"
              />
              {motionActive && (
                <circle
                  cx="0"
                  cy="-2"
                  r="22"
                  fill="none"
                  strokeWidth="1.25"
                  strokeDasharray="3 3"
                  className="stroke-blue-600 dark:stroke-blue-400"
                />
              )}
              <text
                x="0"
                y="24"
                textAnchor="middle"
                className="fill-blue-700 dark:fill-blue-300 text-[10px] font-mono font-semibold"
              >
                {motionActive ? 'OCCUPIED · MOTION' : 'OCCUPIED (HOLDOVER)'}
              </text>
            </g>
          ) : (
            <g transform="translate(205, 195)">
              <rect
                x="-46"
                y="-14"
                width="92"
                height="24"
                rx="3"
                className="fill-slate-100 dark:fill-slate-800/80 stroke-slate-300 dark:stroke-slate-600"
                strokeWidth="1"
              />
              <text
                x="0"
                y="2"
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
              >
                ROOM VACANT
              </text>
            </g>
          )}

          {/* External Controller Node */}
          <g transform="translate(572, 108)">
            <rect
              width="116"
              height="68"
              rx="4"
              className={`stroke-[1.5] ${
                isOffline
                  ? 'fill-slate-100 dark:fill-slate-800 stroke-amber-500'
                  : 'fill-white dark:fill-slate-800 stroke-slate-600 dark:stroke-slate-400'
              }`}
            />
            <text
              x="58"
              y="22"
              textAnchor="middle"
              className="fill-slate-900 dark:fill-slate-100 text-[10px] font-mono font-semibold"
            >
              CONTROLLER
            </text>
            <text
              x="58"
              y="38"
              textAnchor="middle"
              className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono"
            >
              {snapshot.lamp.mode}
            </text>
            <text
              x="58"
              y="54"
              textAnchor="middle"
              className={`text-[9px] font-mono font-medium ${
                snapshot.controller.localControlActive
                  ? 'fill-emerald-700 dark:fill-emerald-400'
                  : 'fill-slate-500'
              }`}
            >
              LOCAL LOGIC: ON
            </text>
          </g>

          {/* Relay Module Node */}
          <g transform="translate(572, 224)">
            <rect
              width="116"
              height="56"
              rx="4"
              className={`stroke-[1.5] ${
                lampOn
                  ? 'fill-amber-50 dark:fill-amber-950/30 stroke-amber-500'
                  : 'fill-white dark:fill-slate-800 stroke-slate-500 dark:stroke-slate-500'
              }`}
            />
            <text
              x="58"
              y="22"
              textAnchor="middle"
              className="fill-slate-900 dark:fill-slate-100 text-[10px] font-mono font-semibold"
            >
              RELAY MODULE
            </text>
            <text
              x="58"
              y="39"
              textAnchor="middle"
              className={`text-[9px] font-mono font-semibold ${
                lampOn
                  ? 'fill-amber-700 dark:fill-amber-400'
                  : 'fill-slate-500 dark:fill-slate-400'
              }`}
            >
              CONTACT: {snapshot.relay.state === 'ON' ? 'CLOSED (ON)' : 'OPEN (OFF)'}
            </text>
          </g>
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span>PIR Signal: GPIO Digital (0/1)</span>
          <span aria-hidden="true">·</span>
          <span>LDR Signal: 10-bit ADC (0–1023)</span>
          <span aria-hidden="true">·</span>
          <span>Relay Output: Low-Voltage Demo Lamp</span>
        </div>
        <span className="font-mono tabular-nums">
          Idle Holdover: {snapshot.activityMetrics.secondsSinceLastMotion}s / {snapshot.activityMetrics.idleTimeoutSec}s
        </span>
      </div>
    </div>
  );
}
