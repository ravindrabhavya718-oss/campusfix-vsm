import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Droplets,
  FilePlus2,
  Flame,
  Plus,
  Sparkles,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { TicketDetailDrawer } from '../components/student/TicketDetailDrawer';
import { PriorityBadge, SlaBadge, StatusBadge } from '../components/ui/Badge';
import { GlassBackground } from '../components/ui/GlassBackground';
import { GlassCard } from '../components/ui/GlassCard';
import { ProgressStepper } from '../components/ui/ProgressStepper';
import { useApp } from '../context/AppContext';
import type { Ticket, TicketCategory } from '../types';
import { formatRelativeTime, getSlaStatus } from '../utils/format';

const QUICK_CATEGORIES: { label: TicketCategory; icon: React.ReactNode; tone: string }[] = [
  { label: 'Wi-Fi / IT', icon: <Wifi className="h-4 w-4" />, tone: 'text-cyan-400 bg-cyan-500/15 border-cyan-400/30' },
  { label: 'Electrical', icon: <Zap className="h-4 w-4" />, tone: 'text-amber-300 bg-amber-500/15 border-amber-400/30' },
  { label: 'Plumbing', icon: <Droplets className="h-4 w-4" />, tone: 'text-sky-300 bg-sky-500/15 border-sky-400/30' },
  { label: 'HVAC', icon: <Flame className="h-4 w-4" />, tone: 'text-violet-300 bg-violet-500/15 border-violet-400/30' },
  { label: 'Lab Equipment', icon: <Wrench className="h-4 w-4" />, tone: 'text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-400/30' },
  { label: 'Safety', icon: <AlertCircle className="h-4 w-4" />, tone: 'text-rose-300 bg-rose-500/15 border-rose-400/30' },
];

export function StudentDashboardPage() {
  const { user, tickets, navigate } = useApp();
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);

  const myTickets = tickets.filter(
    (t) => t.reporterId === user.id || (!t.anonymous && t.reporterName === user.name),
  );
  const displayTickets = myTickets.length > 0 ? myTickets : tickets.slice(0, 6);

  const openCount = displayTickets.filter((t) => t.status === 'Open').length;
  const inProgressCount = displayTickets.filter((t) => t.status === 'In Progress').length;
  const resolvedCount = displayTickets.filter(
    (t) => t.status === 'Resolved' || t.status === 'Closed',
  ).length;
  const urgentCount = displayTickets.filter(
    (t) => (t.priority === 'Critical' || t.priority === 'High') && t.status !== 'Closed' && t.status !== 'Resolved',
  ).length;

  const recentEvents = displayTickets
    .flatMap((t) =>
      t.timeline.map((ev) => ({
        ...ev,
        ticketId: t.id,
        ticketTitle: t.title,
        ticket: t,
      })),
    )
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 6);

  const stats = [
    {
      label: 'Open Tickets',
      value: openCount,
      sub: 'Awaiting pickup',
      icon: <AlertCircle className="h-5 w-5 text-cyan-400" />,
      glow: 'from-cyan-500/20 to-transparent',
    },
    {
      label: 'In Progress',
      value: inProgressCount,
      sub: 'Crew dispatched',
      icon: <Clock className="h-5 w-5 text-violet-400" />,
      glow: 'from-violet-500/22 to-transparent',
    },
    {
      label: 'Resolved',
      value: resolvedCount,
      sub: 'Completed fixes',
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-400" />,
      glow: 'from-emerald-500/20 to-transparent',
    },
    {
      label: 'High / Critical',
      value: urgentCount,
      sub: 'Active priority alerts',
      icon: <Sparkles className="h-5 w-5 text-fuchsia-400" />,
      glow: 'from-fuchsia-500/20 to-transparent',
    },
  ];

  // Keep drawer synced with latest state updates
  const liveSelected = selectedTicket
    ? tickets.find((t) => t.id === selectedTicket.id) ?? null
    : null;

  return (
    <div className="space-y-6 pb-16">
      <GlassBackground variant="student" opacity={0.78} blurPx={2} />

      {/* Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-cyan)]">
            Student Workspace · {user.identifier}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Good to see you, {user.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Track maintenance requests in real time or file a new campus report in under 30 seconds.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('submit-ticket')}
          className="btn-glow-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <FilePlus2 className="h-4 w-4" />
          Report Campus Issue
        </button>
      </motion.div>

      {/* KPI Grid */}
      <section aria-label="Issue statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((card, idx) => (
          <GlassCard
            key={card.label}
            interactive
            sheen
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.06, duration: 0.35 }}
            className={`relative overflow-hidden bg-gradient-to-br p-5 ${card.glow}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {card.label}
                </p>
                <p className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{card.sub}</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)]">
                {card.icon}
              </span>
            </div>
          </GlassCard>
        ))}
      </section>

      {/* Quick Category Shortcuts */}
      <GlassCard className="p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">Quick Report by Category</h2>
          <button
            type="button"
            onClick={() => navigate('submit-ticket')}
            className="text-xs font-semibold text-[var(--accent-cyan)] hover:underline"
          >
            All 8 categories
          </button>
        </div>
        <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {QUICK_CATEGORIES.map((cat) => (
            <button
              key={cat.label}
              type="button"
              onClick={() => navigate('submit-ticket', cat.label)}
              className="group flex flex-col items-center gap-2 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] p-3.5 text-center transition hover:border-cyan-400/45 hover:bg-cyan-500/10"
            >
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl border ${cat.tone}`}>
                {cat.icon}
              </span>
              <span className="text-xs font-semibold text-[var(--text-primary)]">{cat.label}</span>
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Main Split Grid: Active Tickets + Recent Updates Timeline */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Active Ticket Cards */}
        <div className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text-primary)]">Active Tickets</h2>
            <button
              type="button"
              onClick={() => navigate('my-tickets')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-cyan)] hover:underline"
            >
              View all ({displayTickets.length})
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {displayTickets.slice(0, 4).map((ticket) => {
              const sla = getSlaStatus(ticket);
              return (
                <GlassCard
                  key={ticket.id}
                  interactive
                  onClick={() => setSelectedTicket(ticket)}
                  className="cursor-pointer p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[var(--accent-cyan)]">
                          {ticket.id}
                        </span>
                        <StatusBadge status={ticket.status} />
                        <PriorityBadge priority={ticket.priority} />
                        <SlaBadge health={sla.health} label={sla.label} />
                      </div>
                      <h3 className="mt-2 truncate text-sm font-bold text-[var(--text-primary)] sm:text-base">
                        {ticket.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        {ticket.building} · {ticket.room} · Updated {formatRelativeTime(ticket.updatedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <ProgressStepper status={ticket.status} compact />
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>

        {/* Recent Updates Timeline */}
        <GlassCard className="h-fit p-5">
          <h2 className="text-base font-bold text-[var(--text-primary)]">Recent Updates</h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">Live campus resolution feed</p>

          <ol className="mt-5 space-y-4 border-l border-[var(--glass-border-strong)] pl-4">
            {recentEvents.map((ev) => (
              <li key={ev.id} className="relative">
                <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-gradient-to-r from-cyan-400 to-violet-400 shadow-glow-cyan" />
                <button
                  type="button"
                  onClick={() => setSelectedTicket(ev.ticket)}
                  className="text-left transition hover:opacity-90"
                >
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    <span className="font-mono text-[var(--accent-cyan)]">{ev.ticketId}</span> · {ev.label}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                    {ev.detail}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {ev.actor} · {formatRelativeTime(ev.timestamp)}
                  </p>
                </button>
              </li>
            ))}
          </ol>
        </GlassCard>
      </div>

      {/* Floating Quick-Report FAB */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => navigate('submit-ticket')}
        aria-label="Quick report campus issue"
        className="btn-glow-primary fixed bottom-6 right-6 z-30 flex items-center gap-2 rounded-full px-5 py-3.5 text-sm font-bold shadow-glow-cyan"
      >
        <Plus className="h-5 w-5" />
        <span className="hidden sm:inline">Quick Report</span>
      </motion.button>

      <TicketDetailDrawer ticket={liveSelected} onClose={() => setSelectedTicket(null)} />
    </div>
  );
}
