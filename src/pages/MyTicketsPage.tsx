import { FilePlus2, MessageSquare, Search, Ticket as TicketIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { TicketDetailDrawer } from '../components/student/TicketDetailDrawer';
import { PriorityBadge, SlaBadge, StatusBadge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { GlassBackground } from '../components/ui/GlassBackground';
import { GlassCard } from '../components/ui/GlassCard';
import { ProgressStepper } from '../components/ui/ProgressStepper';
import { useApp } from '../context/AppContext';
import { TICKET_CATEGORIES } from '../data/seed';
import type { TicketCategory, TicketStatus } from '../types';
import { formatRelativeTime, getSlaStatus } from '../utils/format';

const STATUS_FILTERS: ('All' | TicketStatus)[] = ['All', 'Open', 'In Progress', 'Resolved', 'Closed'];

export function MyTicketsPage() {
  const { tickets, navigate, focusedEntityId, clearFocusedEntity } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TicketStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | TicketCategory>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (focusedEntityId && tickets.some((t) => t.id === focusedEntityId)) {
      setSelectedId(focusedEntityId);
      clearFocusedEntity();
    }
  }, [clearFocusedEntity, focusedEntityId, tickets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((ticket) => {
      if (statusFilter !== 'All' && ticket.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && ticket.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        ticket.id.toLowerCase().includes(q) ||
        ticket.title.toLowerCase().includes(q) ||
        ticket.building.toLowerCase().includes(q) ||
        ticket.room.toLowerCase().includes(q) ||
        ticket.category.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, search, statusFilter, tickets]);

  const activeTicket = selectedId ? tickets.find((t) => t.id === selectedId) ?? null : null;

  return (
    <div className="space-y-6">
      <GlassBackground variant="student" opacity={0.74} blurPx={3} />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-cyan)]">
            Live Progress Tracker
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            My Tickets
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Click any ticket to inspect the full timeline, photo attachment, and comment thread.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('submit-ticket')}
          className="btn-glow-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <FilePlus2 className="h-4 w-4" />
          New Ticket
        </button>
      </div>

      {/* Filters Toolbar */}
      <GlassCard className="space-y-4 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ticket ID, title, building, or room..."
              aria-label="Search tickets"
              className="glass-input w-full rounded-xl py-2.5 pl-10 pr-4 text-sm"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | TicketCategory)}
            aria-label="Filter by category"
            className="glass-input rounded-xl px-3.5 py-2.5 text-sm"
          >
            <option value="All">All Categories</option>
            {TICKET_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status;
            const count =
              status === 'All'
                ? tickets.length
                : tickets.filter((t) => t.status === status).length;
            return (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(status)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 text-[var(--text-primary)] shadow-glow-cyan'
                    : 'border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--glass-border-strong)]'
                }`}
              >
                {status}
                <span className="rounded-full bg-white/10 px-1.5 py-0.2 text-[10px]">{count}</span>
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Ticket List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<TicketIcon className="h-6 w-6" />}
          title="No matching tickets"
          description="Try clearing your search or status filter, or report a new campus issue."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('All');
                setCategoryFilter('All');
              }}
              className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-[var(--accent-cyan)]"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((ticket, idx) => {
            const sla = getSlaStatus(ticket);
            return (
              <GlassCard
                key={ticket.id}
                interactive
                sheen
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.04, 0.25) }}
                onClick={() => setSelectedId(ticket.id)}
                className="flex cursor-pointer flex-col p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--accent-cyan)]">
                    {ticket.id}
                  </span>
                  <SlaBadge health={sla.health} label={sla.label} />
                </div>

                <h2 className="mt-2 line-clamp-2 text-base font-bold text-[var(--text-primary)]">
                  {ticket.title}
                </h2>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {ticket.category} · {ticket.building} ({ticket.room})
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                </div>

                <div className="mt-4">
                  <ProgressStepper status={ticket.status} compact />
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--glass-border)] pt-3 text-xs text-[var(--text-muted)]">
                  <span>Updated {formatRelativeTime(ticket.updatedAt)}</span>
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--text-secondary)]">
                    <MessageSquare className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                    {ticket.comments.length}
                  </span>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      <TicketDetailDrawer ticket={activeTicket} onClose={() => setSelectedId(null)} />
    </div>
  );
}
