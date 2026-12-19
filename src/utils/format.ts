import type { Ticket, TicketPriority } from '../types';

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso).getTime();
  if (Number.isNaN(date)) return 'Recently';
  const diffMs = Date.now() - date;
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export type SlaHealth = 'met' | 'healthy' | 'at-risk' | 'overdue';

export interface SlaStatusInfo {
  health: SlaHealth;
  label: string;
  hoursRemaining: number;
}

export function getSlaStatus(ticket: Ticket): SlaStatusInfo {
  if (ticket.status === 'Resolved' || ticket.status === 'Closed') {
    const finished = ticket.resolvedAt ? new Date(ticket.resolvedAt).getTime() : Date.now();
    const due = new Date(ticket.slaDueAt).getTime();
    return {
      health: finished <= due ? 'met' : 'overdue',
      label: finished <= due ? 'SLA Met' : 'Resolved Late',
      hoursRemaining: 0,
    };
  }

  const diffMs = new Date(ticket.slaDueAt).getTime() - Date.now();
  const hours = Math.round((diffMs / 36e5) * 10) / 10;

  if (diffMs < 0) {
    const overdueHrs = Math.max(1, Math.round(Math.abs(diffMs) / 36e5));
    return {
      health: 'overdue',
      label: `Overdue ${overdueHrs}h`,
      hoursRemaining: hours,
    };
  }
  if (hours <= 6) {
    return {
      health: 'at-risk',
      label: `Due in ${Math.max(1, Math.round(hours))}h`,
      hoursRemaining: hours,
    };
  }
  return {
    health: 'healthy',
    label: hours >= 24 ? `${Math.round(hours / 24)}d left` : `${Math.round(hours)}h left`,
    hoursRemaining: hours,
  };
}

export function slaHoursForPriority(priority: TicketPriority): number {
  switch (priority) {
    case 'Critical':
      return 4;
    case 'High':
      return 12;
    case 'Medium':
      return 24;
    case 'Low':
      return 48;
  }
}

export function generateId(prefix: string): string {
  const suffix =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
  return `${prefix}-${suffix}`;
}

function escapeCsvCell(value: string): string {
  // Guard against spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function exportTicketsToCsv(tickets: Ticket[], getStaffName: (id: string | null) => string): void {
  const headers = [
    'Ticket ID',
    'Title',
    'Category',
    'Priority',
    'Status',
    'Building',
    'Room',
    'Reporter',
    'Assigned Staff',
    'Created At',
    'SLA Due',
    'SLA Status',
  ];

  const rows = tickets.map((ticket) => {
    const sla = getSlaStatus(ticket);
    return [
      ticket.id,
      ticket.title,
      ticket.category,
      ticket.priority,
      ticket.status,
      ticket.building,
      ticket.room,
      ticket.anonymous ? 'Anonymous' : ticket.reporterName,
      getStaffName(ticket.assignedToId),
      formatDateTime(ticket.createdAt),
      formatDateTime(ticket.slaDueAt),
      sla.label,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kiet-campusfix-tickets-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
