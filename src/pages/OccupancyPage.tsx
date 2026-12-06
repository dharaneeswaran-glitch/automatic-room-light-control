import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { sensorService } from '../services/sensorService';
import type { AnalyticsDataset, SensorSnapshot } from '../types/telemetry';

interface OccupancyPageProps {
  snapshot: SensorSnapshot;
}

export function OccupancyPage({ snapshot }: OccupancyPageProps) {
  const [todayData, setTodayData] = useState<AnalyticsDataset | null>(null);
  const [weeklyData, setWeeklyData] = useState<AnalyticsDataset | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      sensorService.getAnalytics('today'),
      sensorService.getAnalytics('7d'),
    ])
      .then(([todayRes, weekRes]) => {
        if (active) {
          setTodayData(todayRes);
          setWeeklyData(weekRes);
        }
      })
      .catch(() => {
        // charts gracefully show empty/loading state
      });
    return () => {
      active = false;
    };
  }, [snapshot.pir.triggerCountToday]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Occupancy &amp; Room Activity
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Presence and motion activity inferred from PIR triggers (PIR detects motion presence, not exact occupant headcount)
          </p>
        </div>
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
          {snapshot.connectionState === 'CONNECTED' ? 'LIVE HARDWARE STREAM' : 'AWAITING HARDWARE'}
        </span>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Current Occupancy State
          </div>
          <div
            className={`text-lg font-bold font-mono mt-1 ${
              snapshot.occupancy === 'OCCUPIED'
                ? 'text-blue-700 dark:text-blue-400'
                : 'text-slate-700 dark:text-slate-300'
            }`}
          >
            {snapshot.occupancy}
          </div>
        </div>

        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            PIR Signal Status
          </div>
          <div className="text-lg font-bold font-mono mt-1 text-slate-900 dark:text-slate-100">
            {snapshot.pir.value === 1 ? 'MOTION DETECTED' : 'VACANT / IDLE'}
          </div>
        </div>

        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Activity Level
          </div>
          <div className="text-lg font-bold font-mono mt-1 text-slate-900 dark:text-slate-100">
            {snapshot.activityMetrics.activityLevel.toUpperCase()}
          </div>
        </div>

        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Last Detected Movement
          </div>
          <div className="text-lg font-bold font-mono tabular-nums mt-1 text-slate-900 dark:text-slate-100">
            {snapshot.pir.lastTriggerTime}
          </div>
        </div>

        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Motion Events Today
          </div>
          <div className="text-lg font-bold font-mono tabular-nums mt-1 text-slate-900 dark:text-slate-100">
            {snapshot.pir.triggerCountToday}
          </div>
        </div>

        <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Avg Active / Peak Period
          </div>
          <div className="text-sm font-bold font-mono tabular-nums mt-1 text-slate-900 dark:text-slate-100">
            {snapshot.activityMetrics.averageActivePeriodMin}m ·{' '}
            {snapshot.activityMetrics.peakActivityPeriod}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Motion Events by Hour */}
        <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Motion Events by Hour (Today)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            PIR trigger counts grouped by 2-hour windows
          </p>
          <div className="h-64 w-full">
            {todayData ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={todayData.motionByHour}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip />
                  <Bar dataKey="triggers" name="PIR Triggers" fill="#2563eb" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Loading occupancy distribution...
              </div>
            )}
          </div>
        </section>

        {/* Activity Trend */}
        <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Activity Level Trend (Today)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Relative PIR activity index across the day (0–100 scale)
          </p>
          <div className="h-64 w-full">
            {todayData ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={todayData.occupancyActivityTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="activityIndex"
                    name="Activity Index"
                    stroke="#0d9488"
                    fill="#0d9488"
                    fillOpacity={0.18}
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Loading activity trend...
              </div>
            )}
          </div>
        </section>

        {/* Occupancy Duration Over Time (Daily) */}
        <section className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Daily Occupied Minutes &amp; Activity Overview (Last 7 Days)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Total minutes the room remained in OCCUPIED state (including idle holdover) per day
          </p>
          <div className="h-64 w-full">
            {weeklyData ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData.occupancyActivityTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip />
                  <Bar
                    dataKey="occupiedMinutes"
                    name="Occupied Duration (min)"
                    fill="#3b82f6"
                    radius={[3, 3, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Loading weekly occupancy timeline...
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
