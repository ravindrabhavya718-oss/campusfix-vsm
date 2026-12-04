import { formatLabel } from '../../lib/format';

type Tone = 'neutral' | 'info' | 'warning' | 'success' | 'danger';

const STATUS_TONES: Record<string, Tone> = {
  submitted: 'info',
  reviewed: 'info',
  assigned: 'info',
  in_progress: 'warning',
  resolved: 'success',
  closed: 'neutral',
  rejected: 'danger',
  reopened: 'warning',
  escalated: 'danger',
  active: 'success',
  pending_verification: 'warning',
  pending_approval: 'warning',
  suspended: 'danger',
  low: 'neutral',
  medium: 'info',
  high: 'warning',
  urgent: 'danger',
  important: 'warning',
  normal: 'neutral',
  open: 'info',
  claim_pending: 'warning',
  verified: 'success',
  handed_over: 'success',
  published: 'success',
  draft: 'neutral',
  archived: 'neutral',
  pending: 'warning',
  cancelled: 'neutral',
  available: 'success',
  busy: 'warning',
  on_leave: 'neutral',
  offline: 'neutral',
};

const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-slate-200/80 text-slate-900 dark:bg-slate-700/60 dark:text-slate-100',
  info: 'bg-sky-100 text-sky-900 dark:bg-sky-900/50 dark:text-sky-100',
  warning: 'bg-amber-100 text-amber-950 dark:bg-amber-900/50 dark:text-amber-100',
  success: 'bg-emerald-100 text-emerald-950 dark:bg-emerald-900/50 dark:text-emerald-100',
  danger: 'bg-red-100 text-red-950 dark:bg-red-900/50 dark:text-red-100',
};

export function StatusBadge({ value, label }: { value: string; label?: string }) {
  const tone = STATUS_TONES[value] ?? 'neutral';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-tight ${TONE_CLASSES[tone]}`}
    >
      <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-current" />
      {label ?? formatLabel(value)}
    </span>
  );
}
