import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { sensorService } from '../services/sensorService';
import type {
  AnalyticsDataset,
  AnalyticsTimeframe,
  ConnectionState,
} from '../types/telemetry';

interface AnalyticsPageProps {
  connectionState: ConnectionState;
  packetsReceived: number;
}

const TIMEFRAMES: { id: AnalyticsTimeframe; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
];

export function AnalyticsPage({
  connectionState,
  packetsReceived,
}: AnalyticsPageProps) {
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('today');
  const [dataset, setDataset] = useState<AnalyticsDataset | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);
    sensorService
      .getAnalytics(timeframe)
      .then((res) => {
        if (active) {
          setDataset(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load analytics');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [timeframe, packetsReceived]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Lighting &amp; Sensor Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time aggregated trends from connected PIR, LDR, and relay telemetry
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {connectionState === 'CONNECTED'
              ? `LIVE STREAM (${packetsReceived} packets)`
              : 'RECORDED TELEMETRY'}
          </span>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeframe(tf.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  timeframe === tf.id
                    ? 'bg-white dark:bg-[#1B212B] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error ? (
        <div className="p-6 rounded-lg bg-white dark:bg-[#1B212B] border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      ) : loading || !dataset ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-72 bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5 flex items-center justify-center text-xs text-slate-400"
            >
              Loading chart data...
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* 1. Motion Events by Hour / Period */}
          <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              1. Motion Events ({TIMEFRAMES.find((t) => t.id === timeframe)?.label})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              PIR motion trigger frequency across intervals
            </p>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dataset.motionByHour}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip />
                  <Bar
                    dataKey="triggers"
                    name="Motion Triggers"
                    fill="#2563eb"
                    radius={[3, 3, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* 2. Lamp ON Duration */}
          <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              2. Lamp ON Duration (Minutes)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Active illumination minutes controlled by relay
            </p>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dataset.lampOnDuration}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip />
                  <Bar
                    dataKey="minutes"
                    name="Lamp ON (min)"
                    fill="#d97706"
                    radius={[3, 3, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* 3. Lamp Switching Cycles */}
          <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              3. Lamp / Relay Switching Cycles
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Relay ON/OFF actuation count per interval
            </p>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dataset.relaySwitchingCycles}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="cycles"
                    name="Switching Cycles"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* 4. Ambient Light Variation */}
          <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              4. Ambient Light Variation (LDR ADC)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Measured LDR values compared against darkness threshold
            </p>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dataset.ambientLightVariation}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis domain={[0, 1023]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip />
                  <ReferenceLine
                    y={dataset.ambientLightVariation[0]?.threshold ?? 500}
                    stroke="#d97706"
                    strokeDasharray="4 4"
                    label={{ value: 'Threshold', fontSize: 10, fill: '#d97706' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="ldr"
                    name="LDR Value"
                    stroke="#0d9488"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* 5. Occupancy / Activity Trend */}
          <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              5. Occupancy Activity Trend
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Composite PIR activity index (0–100) without headcount estimation
            </p>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dataset.occupancyActivityTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="activityIndex"
                    name="Activity Index"
                    stroke="#0284c7"
                    fill="#0284c7"
                    fillOpacity={0.16}
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* 6. Average Response Time */}
          <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              6. Average Response Time (Seconds)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Sensor trigger to relay actuation latency
            </p>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dataset.averageResponseTime}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis domain={[0, 1.5]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="responseSec"
                    name="Response Time (s)"
                    stroke="#16a34a"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
