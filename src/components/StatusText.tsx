import { AlertTriangle, CheckCircle2, WifiOff, XCircle } from 'lucide-react';
import type { DiagnosticSeverity, HealthStatus } from '../types/telemetry';

interface StatusTextProps {
  status: DiagnosticSeverity | HealthStatus;
  className?: string;
}

/**
 * Displays semantic status with an explicit icon and text label (never color alone).
 * Avoids decorative rounded-full pills per engineering dashboard discipline.
 */
export function StatusText({ status, className = '' }: StatusTextProps) {
  switch (status) {
    case 'HEALTHY':
    case 'NORMAL':
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400 ${className}`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    case 'WARNING':
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-400 ${className}`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    case 'FAULT':
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-medium text-rose-700 dark:text-rose-400 ${className}`}
        >
          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    case 'OFFLINE':
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-400 ${className}`}
        >
          <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
  }
}
