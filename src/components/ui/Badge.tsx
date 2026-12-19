import type { ClaimStatus, TicketPriority, TicketStatus } from '../../types';
import type { SlaHealth } from '../../utils/format';

export function StatusBadge({ status }: { status: TicketStatus }) {
  const styles: Record<TicketStatus, string> = {
    Open: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-300 light-badge-cyan',
    'In Progress': 'border-violet-400/40 bg-violet-500/18 text-violet-200',
    Resolved: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
    Closed: 'border-slate-400/35 bg-slate-500/18 text-slate-300',
  };

  const lightOverrides: Record<TicketStatus, string> = {
    Open: '[html[data-theme=light]_&]:bg-cyan-100 [html[data-theme=light]_&]:text-cyan-800 [html[data-theme=light]_&]:border-cyan-300',
    'In Progress':
      '[html[data-theme=light]_&]:bg-violet-100 [html[data-theme=light]_&]:text-violet-800 [html[data-theme=light]_&]:border-violet-300',
    Resolved:
      '[html[data-theme=light]_&]:bg-emerald-100 [html[data-theme=light]_&]:text-emerald-800 [html[data-theme=light]_&]:border-emerald-300',
    Closed:
      '[html[data-theme=light]_&]:bg-slate-200 [html[data-theme=light]_&]:text-slate-700 [html[data-theme=light]_&]:border-slate-300',
  };

  const dotColors: Record<TicketStatus, string> = {
    Open: 'bg-cyan-400',
    'In Progress': 'bg-violet-400',
    Resolved: 'bg-emerald-400',
    Closed: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status]} ${lightOverrides[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotColors[status]}`} />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const styles: Record<TicketPriority, string> = {
    Low: 'border-slate-400/30 bg-slate-500/12 text-slate-300 [html[data-theme=light]_&]:bg-slate-100 [html[data-theme=light]_&]:text-slate-700',
    Medium:
      'border-cyan-400/30 bg-cyan-500/12 text-cyan-200 [html[data-theme=light]_&]:bg-cyan-100 [html[data-theme=light]_&]:text-cyan-800',
    High: 'border-amber-400/35 bg-amber-500/15 text-amber-200 [html[data-theme=light]_&]:bg-amber-100 [html[data-theme=light]_&]:text-amber-800',
    Critical:
      'border-rose-400/45 bg-rose-500/18 text-rose-200 [html[data-theme=light]_&]:bg-rose-100 [html[data-theme=light]_&]:text-rose-800',
  };

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${styles[priority]}`}
    >
      {priority}
    </span>
  );
}

export function SlaBadge({ health, label }: { health: SlaHealth; label: string }) {
  const styles: Record<SlaHealth, string> = {
    met: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300 [html[data-theme=light]_&]:bg-emerald-100 [html[data-theme=light]_&]:text-emerald-800',
    healthy:
      'border-cyan-400/30 bg-cyan-500/10 text-cyan-200 [html[data-theme=light]_&]:bg-cyan-100 [html[data-theme=light]_&]:text-cyan-800',
    'at-risk':
      'border-amber-400/45 bg-amber-500/16 text-amber-200 [html[data-theme=light]_&]:bg-amber-100 [html[data-theme=light]_&]:text-amber-800',
    overdue:
      'border-rose-400/50 bg-rose-500/20 text-rose-200 [html[data-theme=light]_&]:bg-rose-100 [html[data-theme=light]_&]:text-rose-800',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium ${styles[health]}`}
    >
      {label}
    </span>
  );
}

export function ClaimBadge({ status }: { status: ClaimStatus }) {
  const styles: Record<ClaimStatus, string> = {
    Pending:
      'border-amber-400/35 bg-amber-500/15 text-amber-200 [html[data-theme=light]_&]:bg-amber-100 [html[data-theme=light]_&]:text-amber-800',
    Approved:
      'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 [html[data-theme=light]_&]:bg-emerald-100 [html[data-theme=light]_&]:text-emerald-800',
    Rejected:
      'border-rose-400/35 bg-rose-500/15 text-rose-200 [html[data-theme=light]_&]:bg-rose-100 [html[data-theme=light]_&]:text-rose-800',
  };
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}
