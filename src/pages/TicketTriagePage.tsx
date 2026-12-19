import {
  CheckSquare,
  Download,
  Kanban,
  Search,
  Table2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { TicketDetailDrawer } from '../components/student/TicketDetailDrawer';
import { PriorityBadge, SlaBadge, StatusBadge } from '../components/ui/Badge';
import { GlassBackground } from '../components/ui/GlassBackground';
import { GlassCard } from '../components/ui/GlassCard';
import { useApp } from '../context/AppContext';
import { STAFF_MEMBERS, TICKET_PRIORITIES } from '../data/seed';
import type { TicketPriority, TicketStatus } from '../types';
import { exportTicketsToCsv, getSlaStatus } from '../utils/format';

const COLUMNS: TicketStatus[] = ['Open', 'In Progress', 'Resolved', 'Closed'];

export function TicketTriagePage() {
  const {
    tickets,
    updateTicket,
    bulkUpdateTicketStatus,
    addToast,
    focusedEntityId,
    clearFocusedEntity,
  } = useApp();

  const [viewMode, setViewMode] = useState<'table' | 'board'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TicketStatus>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | TicketPriority>('All');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [drawerTicketId, setDrawerTicketId] = useState<string | null>(null);

  useEffect(() => {
    if (focusedEntityId && tickets.some((t) => t.id === focusedEntityId)) {
      setDrawerTicketId(focusedEntityId);
      clearFocusedEntity();
    }
  }, [clearFocusedEntity, focusedEntityId, tickets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((ticket) => {
      if (statusFilter !== 'All' && ticket.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && ticket.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        ticket.id.toLowerCase().includes(q) ||
        ticket.title.toLowerCase().includes(q) ||
        ticket.building.toLowerCase().includes(q) ||
        ticket.category.toLowerCase().includes(q)
      );
    });
  }, [priorityFilter, search, statusFilter, tickets]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    if (selectedIds.length === filtered.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((t) => t.id));
    }
  };

  const handleBulkExport = () => {
    const targets =
      selectedIds.length > 0 ? filtered.filter((t) => selectedIds.includes(t.id)) : filtered;
    exportTicketsToCsv(targets, (id) => STAFF_MEMBERS.find((s) => s.id === id)?.name ?? 'Unassigned');
    addToast('Exported CSV', `${targets.length} tickets saved to file.`, 'success');
  };

  const activeTicket = drawerTicketId
    ? tickets.find((t) => t.id === drawerTicketId) ?? null
    : null;

  return (
    <div className="space-y-6">
      <GlassBackground variant="faculty" opacity={0.8} blurPx={2} />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-violet-300 [html[data-theme=light]_&]:text-violet-700">
            Faculty & Admin Triage
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Ticket Management Console
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Update statuses, assign technicians, override priorities, add internal notes, and export CSV reports.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="glass-subtle inline-flex rounded-xl p-1">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'table'
                  ? 'bg-cyan-500/20 text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'board'
                  ? 'bg-violet-500/25 text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              Board
            </button>
          </div>

          <button
            type="button"
            onClick={handleBulkExport}
            className="btn-glow-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Export {selectedIds.length > 0 ? `(${selectedIds.length})` : 'CSV'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <GlassCard className="grid gap-3 p-4 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by ID, issue, building, category..."
            aria-label="Filter triage tickets"
            className="glass-input w-full rounded-xl py-2 pl-10 pr-4 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | TicketStatus)}
          aria-label="Filter by status"
          className="glass-input rounded-xl px-3.5 py-2 text-sm"
        >
          <option value="All">All Statuses</option>
          {COLUMNS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as 'All' | TicketPriority)}
          aria-label="Filter by priority"
          className="glass-input rounded-xl px-3.5 py-2 text-sm"
        >
          <option value="All">All Priorities</option>
          {TICKET_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </GlassCard>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="glass-panel-strong flex flex-wrap items-center justify-between gap-3 rounded-2xl border-cyan-400/45 px-4 py-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
            <CheckSquare className="h-4 w-4 text-cyan-400" />
            {selectedIds.length} ticket(s) selected
          </div>
          <div className="flex flex-wrap gap-2">
            {(['In Progress', 'Resolved', 'Closed'] as TicketStatus[]).map((status) => (
              <button
                key={status}
                type="button"
                onClick={async () => {
                  if (await bulkUpdateTicketStatus(selectedIds, status)) {
                    setSelectedIds([]);
                  }
                }}
                className="rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-cyan-400/50"
              >
                Mark {status}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Table View (Responsive with @container query stacked cards) */}
      {viewMode === 'table' ? (
        <GlassCard className="overflow-hidden">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="triage-table-caption"
            className="kiet-table-wrapper"
          >
            <table className="kiet-table text-left text-xs">
              <caption id="triage-table-caption" className="sr-only">
                Faculty ticket triage table
              </caption>
              <thead>
                <tr className="border-b border-[var(--glass-border)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <th scope="col" className="p-3.5">
                    <input
                      type="checkbox"
                      aria-label="Select all visible tickets"
                      checked={filtered.length > 0 && selectedIds.length === filtered.length}
                      onChange={toggleAll}
                      className="h-4 w-4 accent-cyan-400"
                    />
                  </th>
                  <th scope="col" className="p-3.5">
                    Ticket
                  </th>
                  <th scope="col" className="p-3.5">
                    Status
                  </th>
                  <th scope="col" className="p-3.5">
                    Priority
                  </th>
                  <th scope="col" className="p-3.5">
                    Assigned To
                  </th>
                  <th scope="col" className="p-3.5">
                    SLA
                  </th>
                  <th scope="col" className="p-3.5 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--glass-border)]">
                {filtered.map((ticket) => {
                  const sla = getSlaStatus(ticket);
                  return (
                    <tr
                      key={ticket.id}
                      className="transition hover:bg-white/[0.04]"
                    >
                      <td data-label="Select" className="p-3.5">
                        <input
                          type="checkbox"
                          aria-label={`Select ticket ${ticket.id}`}
                          checked={selectedIds.includes(ticket.id)}
                          onChange={() => toggleSelect(ticket.id)}
                          className="h-4 w-4 accent-cyan-400"
                        />
                      </td>
                      <th scope="row" className="max-w-xs p-3.5 text-left font-normal">
                        <button
                          type="button"
                          onClick={() => setDrawerTicketId(ticket.id)}
                          className="text-left"
                        >
                          <p className="font-mono text-xs font-bold text-[var(--accent-cyan)]">
                            {ticket.id} · {ticket.category}
                          </p>
                          <p className="mt-0.5 line-clamp-1 font-semibold text-[var(--text-primary)]">
                            {ticket.title}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {ticket.building} · {ticket.room}
                          </p>
                        </button>
                      </th>
                      <td data-label="Status" className="p-3.5">
                        <select
                          aria-label={`Status for ${ticket.id}`}
                          value={ticket.status}
                          onChange={(e) =>
                            updateTicket(
                              ticket.id,
                              { status: e.target.value as TicketStatus },
                              `Moved to ${e.target.value}`,
                            )
                          }
                          className="glass-input rounded-lg px-2.5 py-1 text-xs font-semibold"
                        >
                          {COLUMNS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td data-label="Priority" className="p-3.5">
                        <select
                          aria-label={`Priority for ${ticket.id}`}
                          value={ticket.priority}
                          onChange={(e) =>
                            updateTicket(
                              ticket.id,
                              { priority: e.target.value as TicketPriority },
                              `Priority set to ${e.target.value}`,
                            )
                          }
                          className="glass-input rounded-lg px-2.5 py-1 text-xs font-semibold"
                        >
                          {TICKET_PRIORITIES.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td data-label="Staff" className="p-3.5">
                        <select
                          aria-label={`Assignee for ${ticket.id}`}
                          value={ticket.assignedToId ?? ''}
                          onChange={(e) => {
                            const id = e.target.value || null;
                            const name = STAFF_MEMBERS.find((s) => s.id === id)?.name ?? 'Unassigned';
                            void updateTicket(ticket.id, { assignedToId: id }, `Assigned to ${name}`);
                          }}
                          className="glass-input rounded-lg px-2.5 py-1 text-xs"
                        >
                          <option value="">Unassigned</option>
                          {STAFF_MEMBERS.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td data-label="SLA" className="p-3.5">
                        <SlaBadge health={sla.health} label={sla.label} />
                      </td>
                      <td data-label="Manage" className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setDrawerTicketId(ticket.id)}
                          className="rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-3 py-1 text-xs font-semibold text-[var(--accent-cyan)] transition hover:bg-cyan-500/25"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </GlassCard>
      ) : (
        /* Kanban Board View */
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((status) => {
            const colTickets = filtered.filter((t) => t.status === status);
            return (
              <GlassCard key={status} className="flex flex-col p-3.5">
                <div className="mb-3 flex items-center justify-between px-1">
                  <StatusBadge status={status} />
                  <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
                    {colTickets.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colTickets.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[var(--glass-border)] py-8 text-center text-xs text-[var(--text-muted)]">
                      Empty lane
                    </p>
                  ) : (
                    colTickets.map((ticket) => {
                      const sla = getSlaStatus(ticket);
                      return (
                        <button
                          key={ticket.id}
                          type="button"
                          onClick={() => setDrawerTicketId(ticket.id)}
                          className="glass-subtle block w-full rounded-xl p-3 text-left transition hover:border-cyan-400/45 hover:bg-cyan-500/10"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-bold text-[var(--accent-cyan)]">
                              {ticket.id}
                            </span>
                            <PriorityBadge priority={ticket.priority} />
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-xs font-semibold text-[var(--text-primary)]">
                            {ticket.title}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <span className="truncate text-[11px] text-[var(--text-muted)]">
                              {ticket.room}
                            </span>
                            <SlaBadge health={sla.health} label={sla.label} />
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      <TicketDetailDrawer
        ticket={activeTicket}
        onClose={() => setDrawerTicketId(null)}
        triageMode
      />
    </div>
  );
}
