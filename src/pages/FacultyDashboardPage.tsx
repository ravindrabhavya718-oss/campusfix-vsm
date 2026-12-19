import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  ShieldAlert,
  TrendingDown,
} from 'lucide-react';
import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PriorityBadge, SlaBadge } from '../components/ui/Badge';
import { GlassBackground } from '../components/ui/GlassBackground';
import { GlassCard } from '../components/ui/GlassCard';
import { useApp } from '../context/AppContext';
import { STAFF_MEMBERS, TICKET_CATEGORIES, WEEKLY_RESOLUTION_TREND } from '../data/seed';
import { exportTicketsToCsv, getSlaStatus } from '../utils/format';

const CHART_COLORS = ['#22d3ee', '#8b5cf6', '#e879f9', '#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#fb7185'];

export function FacultyDashboardPage() {
  const { tickets, navigate, addToast, theme } = useApp();

  const metrics = useMemo(() => {
    const active = tickets.filter((t) => t.status === 'Open' || t.status === 'In Progress');
    const resolved = tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed');
    const slaAlerts = active
      .map((t) => ({ ticket: t, sla: getSlaStatus(t) }))
      .filter((entry) => entry.sla.health === 'overdue' || entry.sla.health === 'at-risk')
      .sort((a, b) => a.sla.hoursRemaining - b.sla.hoursRemaining);

    const metCount = tickets.filter((t) => {
      const s = getSlaStatus(t);
      return s.health === 'met' || s.health === 'healthy';
    }).length;
    const compliancePct = tickets.length > 0 ? Math.round((metCount / tickets.length) * 100) : 100;

    return {
      total: tickets.length,
      activeCount: active.length,
      resolvedCount: resolved.length,
      overdueCount: slaAlerts.filter((e) => e.sla.health === 'overdue').length,
      slaAlerts,
      compliancePct,
    };
  }, [tickets]);

  const categoryData = useMemo(() => {
    return TICKET_CATEGORIES.map((category) => ({
      category: category.replace('Equipment', 'Equip').replace('Cleanliness', 'Clean'),
      count: tickets.filter((t) => t.category === category).length,
    })).filter((row) => row.count > 0);
  }, [tickets]);

  const buildingHotspots = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of tickets) {
      const short = t.building.split(' ')[0] ?? t.building;
      counts.set(short, (counts.get(short) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([building, count]) => ({ building, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [tickets]);

  const handleExport = () => {
    exportTicketsToCsv(tickets, (id) => STAFF_MEMBERS.find((s) => s.id === id)?.name ?? 'Unassigned');
    addToast('CSV report exported', `Downloaded ${tickets.length} tickets.`, 'success');
  };

  const axisColor = theme === 'dark' ? '#94a3b8' : '#475569';
  const gridColor = theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(30,27,75,0.1)';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? 'rgba(11, 15, 34, 0.94)' : 'rgba(255, 255, 255, 0.96)',
    border: theme === 'dark' ? '1px solid rgba(255,255,255,0.18)' : '1px solid rgba(30,27,75,0.16)',
    borderRadius: '14px',
    color: theme === 'dark' ? '#f8fafc' : '#0f172a',
    fontSize: '12px',
    backdropFilter: 'blur(16px)',
  };

  return (
    <div className="space-y-6">
      <GlassBackground variant="faculty" opacity={0.82} blurPx={2} />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-violet-300 [html[data-theme=light]_&]:text-violet-700">
            Executive Campus Operations
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Faculty Analytics Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Real-time SLA health, building hotspots, resolution velocity, and bulk export controls.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="glass-subtle inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-cyan-400/45"
          >
            <Download className="h-4 w-4 text-[var(--accent-cyan)]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => navigate('ticket-triage')}
            className="btn-glow-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            Open Triage Board
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <section aria-label="Executive KPIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard sheen className="bg-gradient-to-br from-cyan-500/18 to-transparent p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Active Queue
              </p>
              <p className="mt-2 text-3xl font-extrabold text-[var(--text-primary)]">
                {metrics.activeCount}
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                of {metrics.total} total tickets
              </p>
            </div>
            <Clock className="h-5 w-5 text-cyan-400" />
          </div>
        </GlassCard>

        <GlassCard sheen className="bg-gradient-to-br from-violet-500/20 to-transparent p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Avg Resolution
              </p>
              <p className="mt-2 text-3xl font-extrabold text-[var(--text-primary)]">9.2h</p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-300 [html[data-theme=light]_&]:text-emerald-700">
                <TrendingDown className="h-3.5 w-3.5" /> 18% faster vs last week
              </p>
            </div>
            <CheckCircle2 className="h-5 w-5 text-violet-400" />
          </div>
        </GlassCard>

        <GlassCard sheen className="bg-gradient-to-br from-emerald-500/16 to-transparent p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                SLA Compliance
              </p>
              <p className="mt-2 text-3xl font-extrabold text-[var(--text-primary)]">
                {metrics.compliancePct}%
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">Target threshold: 90%</p>
            </div>
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
          </div>
        </GlassCard>

        <GlassCard sheen className="bg-gradient-to-br from-rose-500/20 to-transparent p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Overdue SLA
              </p>
              <p className="mt-2 text-3xl font-extrabold text-[var(--text-primary)]">
                {metrics.overdueCount}
              </p>
              <p className="mt-1 text-xs text-rose-200 [html[data-theme=light]_&]:text-rose-700">
                {metrics.slaAlerts.length} total watch items
              </p>
            </div>
            <ShieldAlert className="h-5 w-5 text-rose-400" />
          </div>
        </GlassCard>
      </section>

      {/* SLA Alerts Strip */}
      {metrics.slaAlerts.length > 0 && (
        <GlassCard className="border-rose-400/35 bg-rose-500/10 p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-rose-200 [html[data-theme=light]_&]:text-rose-800">
              <AlertTriangle className="h-4 w-4 text-rose-400" />
              Active SLA Breach & Risk Alerts ({metrics.slaAlerts.length})
            </div>
            <button
              type="button"
              onClick={() => navigate('ticket-triage')}
              className="text-xs font-semibold text-rose-200 underline hover:opacity-80 [html[data-theme=light]_&]:text-rose-800"
            >
              Triage now
            </button>
          </div>
          <div className="mt-3 grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            {metrics.slaAlerts.slice(0, 3).map(({ ticket, sla }) => (
              <button
                key={ticket.id}
                type="button"
                onClick={() => navigate('ticket-triage', ticket.id)}
                className="flex flex-col items-start rounded-xl border border-rose-400/25 bg-[var(--glass-bg)] p-3 text-left transition hover:border-rose-400/60"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--accent-cyan)]">
                    {ticket.id}
                  </span>
                  <SlaBadge health={sla.health} label={sla.label} />
                </div>
                <p className="mt-1.5 line-clamp-1 text-xs font-semibold text-[var(--text-primary)]">
                  {ticket.title}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <PriorityBadge priority={ticket.priority} />
                  <span className="text-[11px] text-[var(--text-muted)]">{ticket.room}</span>
                </div>
              </button>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Charts Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Weekly Resolution Time */}
        <GlassCard className="p-5">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Avg Resolution Time (Hours)
          </h2>
          <p className="text-xs text-[var(--text-muted)]">7-day campus turnaround trend</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={WEEKLY_RESOLUTION_TREND}>
                <defs>
                  <linearGradient id="kietCyanGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="day" stroke={axisColor} fontSize={12} />
                <YAxis stroke={axisColor} fontSize={12} unit="h" />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="avgHours"
                  name="Avg Hours"
                  stroke="#22d3ee"
                  strokeWidth={2.5}
                  fill="url(#kietCyanGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Tickets by Category */}
        <GlassCard className="p-5">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">Tickets by Category</h2>
          <p className="text-xs text-[var(--text-muted)]">Distribution across maintenance teams</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="category" stroke={axisColor} fontSize={11} interval={0} angle={-18} textAnchor="end" height={50} />
                <YAxis stroke={axisColor} fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Tickets" radius={[8, 8, 0, 0]}>
                  {categoryData.map((entry, idx) => (
                    <Cell key={entry.category} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Building Hotspots */}
        <GlassCard className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">Building Hotspots</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Highest issue density by campus facility
              </p>
            </div>
            <span className="glass-subtle rounded-full px-3 py-1 text-[11px] font-semibold text-[var(--text-secondary)]">
              Top {buildingHotspots.length} Zones
            </span>
          </div>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={buildingHotspots} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" stroke={axisColor} fontSize={12} allowDecimals={false} />
                <YAxis type="category" dataKey="building" stroke={axisColor} fontSize={12} width={84} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Issues" radius={[0, 10, 10, 0]}>
                  {buildingHotspots.map((entry, idx) => (
                    <Cell
                      key={entry.building}
                      fill={idx === 0 ? '#e879f9' : idx === 1 ? '#8b5cf6' : '#22d3ee'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
