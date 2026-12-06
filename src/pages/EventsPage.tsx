import { useMemo, useState } from 'react';
import { ArrowUpDown, Search } from 'lucide-react';
import { StatusText } from '../components/StatusText';
import type { DiagnosticSeverity, EventLogEntry } from '../types/telemetry';

interface EventsPageProps {
  events: EventLogEntry[];
}

type SortField = 'isoTime' | 'event' | 'ldr' | 'status';

const PAGE_SIZE = 8;

export function EventsPage({ events }: EventsPageProps) {
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<SortField>('isoTime');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);

  const uniqueEventTypes = useMemo(
    () => Array.from(new Set(events.map((e) => e.event))).sort(),
    [events]
  );

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = events.filter((ev) => {
      if (eventFilter !== 'ALL' && ev.event !== eventFilter) return false;
      if (statusFilter !== 'ALL' && ev.status !== statusFilter) return false;
      if (q) {
        const match =
          ev.event.toLowerCase().includes(q) ||
          ev.reason.toLowerCase().includes(q) ||
          ev.timestamp.toLowerCase().includes(q) ||
          ev.status.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'ldr') {
        cmp = a.ldr - b.ldr;
      } else {
        cmp = String(a[sortField]).localeCompare(String(b[sortField]));
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [events, eventFilter, search, sortAsc, sortField, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredAndSorted.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field !== 'isoTime');
    }
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Controller Event Log
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Timestamped sensor triggers, threshold crossings, relay switches, and fault events
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          Showing {filteredAndSorted.length} of {events.length} records
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            aria-label="Search event log"
            placeholder="Search event, reason, or timestamp..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14181F] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span>Event:</span>
          <select
            value={eventFilter}
            onChange={(e) => {
              setEventFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14181F] text-slate-900 dark:text-slate-100"
          >
            <option value="ALL">All Events</option>
            {uniqueEventTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span>Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14181F] text-slate-900 dark:text-slate-100"
          >
            <option value="ALL">All Statuses</option>
            {(['NORMAL', 'WARNING', 'FAULT', 'OFFLINE'] as DiagnosticSeverity[]).map(
              (st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              )
            )}
          </select>
        </label>
      </div>

      {/* Events Table */}
      <div className="bg-white dark:bg-[#1B212B] border border-slate-200 dark:border-slate-700/70 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-[#14181F] text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="px-4 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('isoTime')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>Timestamp</span>
                    <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-4 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('event')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>Event</span>
                    <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right whitespace-nowrap">PIR</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('ldr')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>LDR</span>
                    <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-4 py-3 whitespace-nowrap">Lamp</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>Status</span>
                    <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {pageItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No matching events found. Adjust your search or filter criteria.
                  </td>
                </tr>
              ) : (
                pageItems.map((ev) => (
                  <tr
                    key={ev.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-2.5 font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {ev.timestamp}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {ev.event}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">
                      {ev.pir}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">
                      {ev.ldr}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {ev.lamp}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                      {ev.reason}
                    </td>
                    <td className="px-4 py-2.5 text-xs whitespace-nowrap">
                      <StatusText status={ev.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-[#14181F] flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-mono tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1B212B] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1B212B] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
