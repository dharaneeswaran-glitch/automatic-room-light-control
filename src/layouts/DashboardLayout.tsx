import { useEffect, useState, type ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  LayoutDashboard,
  ListOrdered,
  Menu,
  Moon,
  Radio,
  Settings as SettingsIcon,
  ShieldAlert,
  Sun,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import type { ConnectionState, HardwareTransport } from '../types/telemetry';

export type NavRoute =
  | 'dashboard'
  | 'live'
  | 'occupancy'
  | 'events'
  | 'diagnostics'
  | 'analytics'
  | 'settings';

interface DashboardLayoutProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  roomId: string;
  connectionState: ConnectionState;
  lastDataReceived: string;
  transport: HardwareTransport;
  backendError: string | null;
  isLoading?: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavRoute; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'live', label: 'Live Monitoring', icon: Radio },
  { id: 'occupancy', label: 'Occupancy', icon: Users },
  { id: 'events', label: 'Events', icon: ListOrdered },
  { id: 'diagnostics', label: 'Diagnostics', icon: ShieldAlert },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

export function DashboardLayout({
  activeRoute,
  onNavigate,
  roomId,
  connectionState,
  lastDataReceived,
  transport,
  backendError,
  isLoading = false,
  theme,
  onToggleTheme,
  children,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const currentTime = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const currentDate = now.toLocaleDateString([], {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });

  const effectiveConnection: ConnectionState = backendError
    ? 'OFFLINE'
    : connectionState;

  const transportLabel =
    effectiveConnection === 'OFFLINE'
      ? 'AWAITING SENSOR'
      : transport === 'USB_SERIAL'
        ? 'LIVE · USB SERIAL'
        : 'LIVE · WI-FI HTTP';

  const handleSelectNav = (route: NavRoute) => {
    onNavigate(route);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#14181F] text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-white dark:bg-[#1B212B] border-r border-slate-200 dark:border-slate-700/70 flex flex-col justify-between transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700/70 flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Activity
                  className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0"
                  aria-hidden="true"
                />
                <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  AUTOLUX
                </span>
              </div>
              <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400 mt-1">
                Intelligent Room Lighting &amp; Occupancy Monitoring
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 lg:hidden"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav aria-label="Primary Navigation" className="px-3 py-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Academic Identification */}
        <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-700/70 text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            AUTOLUX
          </p>
          <p>MDP Prototype</p>
          <p>VIT Chennai</p>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white dark:bg-[#1B212B] border-b border-slate-200 dark:border-slate-700/70 px-4 sm:px-6 py-2 sm:py-3">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            {/* Left Cluster: Mobile Menu + Room + Connection + Transport */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-5">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation menu"
                className="p-2 -ml-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2 text-sm">
                <span className="text-slate-500 dark:text-slate-400">Room:</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {roomId}
                </span>
              </div>

              <span
                className="hidden sm:inline text-slate-300 dark:text-slate-600"
                aria-hidden="true"
              >
                |
              </span>

              <div className="flex items-center gap-2 text-sm">
                <span className="text-slate-500 dark:text-slate-400">
                  Hardware:
                </span>
                {effectiveConnection === 'CONNECTED' ? (
                  <span className="inline-flex items-center gap-1.5 font-mono font-medium text-emerald-700 dark:text-emerald-400">
                    <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>CONNECTED</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-mono font-medium text-slate-600 dark:text-slate-400">
                    <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>OFFLINE</span>
                  </span>
                )}
              </div>

              <span
                className="hidden md:inline text-slate-300 dark:text-slate-600"
                aria-hidden="true"
              >
                |
              </span>

              <div className="text-xs font-mono uppercase tracking-wide text-slate-600 dark:text-slate-300">
                <span
                  className={
                    effectiveConnection === 'CONNECTED'
                      ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                      : 'text-slate-500 dark:text-slate-400'
                  }
                >
                  {transportLabel}
                </span>
              </div>
            </div>

            {/* Right Cluster: Clock + Theme Toggle + Settings */}
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="hidden sm:flex items-center gap-2 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                <span>{currentDate}</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {currentTime}
                </span>
              </div>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={
                  theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
                }
                title={
                  theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden md:inline">Light</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden md:inline">Dark</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('settings')}
                aria-label="Open Settings"
                title="Settings"
                className="p-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                <SettingsIcon className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        {/* Backend Error Banner (only when backend API fails) */}
        {!isLoading && backendError && (
          <div
            role="status"
            className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/70 px-4 sm:px-6 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Backend telemetry unavailable ({backendError}).</span>
            </div>
            <span className="font-mono tabular-nums">
              Last data received: {lastDataReceived}
            </span>
          </div>
        )}

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 dark:border-slate-700/70 bg-white dark:bg-[#1B212B] px-4 sm:px-6 py-3 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <span>MDP Prototype · VIT Chennai</span>
          <span>Automatic Room Light Control Based on Occupancy</span>
        </footer>
      </div>
    </div>
  );
}
