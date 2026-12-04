import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  Building2,
  Bus,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileWarning,
  Megaphone,
  PackageSearch,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getSupabaseClient } from '../../lib/supabase';
import { formatDateOnly, formatDateTime, isOverdue } from '../../lib/format';
import { ROLE_LABELS } from '../../lib/rbac';
import { env } from '../../lib/env';
import type { Announcement, AppNotification, Complaint, FoundItem } from '../../types/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function HomeDashboardPage() {
  const { user, profile, primaryRole, roles, can } = useAuth();
  const [recentComplaints, setRecentComplaints] = useState<Complaint[]>([]);
  const [notices, setNotices] = useState<Announcement[]>([]);
  const [foundItems, setFoundItems] = useState<FoundItem[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const supabase = getSupabaseClient();
    const loadHome = async () => {
      setLoading(true);
      try {
        const [compRes, noticeRes, foundRes, notifRes] = await Promise.all([
          supabase
            .from('complaints')
            .select('*, category:complaint_categories(id, name, sla_hours)')
            .order('created_at', { ascending: false })
            .limit(20),
          supabase
            .from('announcements')
            .select('*')
            .eq('status', 'published')
            .eq('is_official_verified', true)
            .order('published_at', { ascending: false })
            .limit(4),
          supabase.from('found_items').select('*').eq('status', 'open').order('created_at', { ascending: false }).limit(4),
          supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(5),
        ]);

        setRecentComplaints((compRes.data ?? []) as Complaint[]);
        setNotices((noticeRes.data ?? []) as Announcement[]);
        setFoundItems((foundRes.data ?? []) as FoundItem[]);
        setNotifications((notifRes.data ?? []) as AppNotification[]);
      } finally {
        setLoading(false);
      }
    };
    void loadHome();
  }, [user]);

  const totalCount = recentComplaints.length;
  const pendingCount = recentComplaints.filter((c) => ['submitted', 'reviewed', 'assigned', 'reopened'].includes(c.status)).length;
  const inProgressCount = recentComplaints.filter((c) => c.status === 'in_progress').length;
  const resolvedCount = recentComplaints.filter((c) => ['resolved', 'closed'].includes(c.status)).length;
  const overdueCount = recentComplaints.filter((c) => isOverdue(c.sla_due_at, c.status)).length;

  return (
    <div className="space-y-6">
      <section className="cf-card p-6 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-[var(--cf-surface)] to-[var(--cf-surface-muted)]">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--cf-brand)]">
            {env.institutionName} • {ROLE_LABELS[primaryRole]} Workspace
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            Welcome, {profile?.full_name ?? 'Campus Member'}
          </h1>
          <p className="text-sm text-[var(--cf-text-muted)]">
            {profile?.institutional_id ? `ID: ${profile.institutional_id} • ` : ''}
            {profile?.academic_year_or_designation || 'Verified CampusFix Account'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {can('complaint:create') && (
            <Link to="/complaints/new" className="cf-btn cf-btn-primary no-underline">
              <FileWarning aria-hidden="true" className="w-4 h-4" />
              <span>Report Issue</span>
            </Link>
          )}
          {roles.includes('campus_staff') && (
            <Link to="/staff/tasks" className="cf-btn cf-btn-secondary no-underline">
              Open Staff Task Board
            </Link>
          )}
          {(roles.includes('department_admin') || roles.includes('super_admin')) && (
            <Link to="/department" className="cf-btn cf-btn-secondary no-underline">
              Department Console
            </Link>
          )}
          {roles.includes('super_admin') && (
            <Link to="/admin" className="cf-btn cf-btn-secondary no-underline">
              Super Admin
            </Link>
          )}
        </div>
      </section>

      <section aria-label="Complaint summary metrics" className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard icon={ClipboardList} label="Authorized Issues" value={loading ? '—' : String(totalCount)} />
        <StatCard icon={Clock} label="Pending / Assigned" value={loading ? '—' : String(pendingCount)} />
        <StatCard icon={AlertCircle} label="In Progress" value={loading ? '—' : String(inProgressCount)} />
        <StatCard icon={CheckCircle2} label="Resolved / Closed" value={loading ? '—' : String(resolvedCount)} />
        <StatCard icon={FileWarning} label="SLA Overdue" value={loading ? '—' : String(overdueCount)} danger={overdueCount > 0} />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="cf-card p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">Recent Issues & Status</h2>
            <Link to="/complaints" className="text-xs font-semibold text-[var(--cf-brand)] hover:underline">
              View all
            </Link>
          </div>
          {loading ? (
            <p className="text-sm text-[var(--cf-text-muted)]">Loading...</p>
          ) : recentComplaints.length === 0 ? (
            <p className="text-sm text-[var(--cf-text-muted)]">
              No complaints visible in your scope yet. Submit a campus issue when needed.
            </p>
          ) : (
            <ul className="space-y-2.5 list-none p-0 m-0">
              {recentComplaints.slice(0, 6).map((c) => (
                <li key={c.id} className="p-3 rounded-xl border border-[var(--cf-border)] flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <Link to={`/complaints/${c.id}`} className="font-semibold text-sm hover:underline block truncate">
                      {c.title}
                    </Link>
                    <span className="text-xs text-[var(--cf-text-muted)] font-mono">
                      {c.reference_code} • {c.category?.name ?? 'General'} • {formatDateTime(c.created_at)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge value={c.priority} />
                    <StatusBadge value={c.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="cf-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Bell aria-hidden="true" className="w-4 h-4 text-[var(--cf-brand)]" />
              <span>Notifications</span>
            </h2>
            <Link to="/notifications" className="text-xs font-semibold text-[var(--cf-brand)] hover:underline">
              Center
            </Link>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-[var(--cf-text-muted)]">No notifications yet.</p>
          ) : (
            <ul className="space-y-2 list-none p-0 m-0 text-xs">
              {notifications.map((n) => (
                <li key={n.id} className="p-2.5 rounded-lg bg-[var(--cf-surface-muted)]">
                  <p className="font-semibold">{n.title}</p>
                  <p className="text-[var(--cf-text-muted)] mt-0.5">{n.body}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="cf-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Megaphone aria-hidden="true" className="w-4 h-4 text-[var(--cf-brand)]" />
              <span>Verified Notices</span>
            </h2>
            <Link to="/notices" className="text-xs font-semibold text-[var(--cf-brand)] hover:underline">
              All notices
            </Link>
          </div>
          {notices.length === 0 ? (
            <p className="text-sm text-[var(--cf-text-muted)]">No official notices published yet.</p>
          ) : (
            <ul className="space-y-2.5 list-none p-0 m-0 text-sm">
              {notices.map((n) => (
                <li key={n.id} className="border-b border-[var(--cf-border)] pb-2 last:border-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <StatusBadge value={n.priority} />
                    <span className="text-[11px] text-[var(--cf-text-muted)]">
                      {formatDateOnly(n.published_at || n.created_at)}
                    </span>
                  </div>
                  <p className="font-semibold text-sm">{n.title}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="cf-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold flex items-center gap-2">
              <PackageSearch aria-hidden="true" className="w-4 h-4 text-[var(--cf-brand)]" />
              <span>Lost & Found Updates</span>
            </h2>
            <Link to="/lost-found" className="text-xs font-semibold text-[var(--cf-brand)] hover:underline">
              Browse
            </Link>
          </div>
          {foundItems.length === 0 ? (
            <p className="text-sm text-[var(--cf-text-muted)]">No open found items listed.</p>
          ) : (
            <ul className="space-y-2 list-none p-0 m-0 text-sm">
              {foundItems.map((item) => (
                <li key={item.id} className="p-2.5 rounded-lg bg-[var(--cf-surface-muted)]">
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-xs text-[var(--cf-text-muted)]">
                    {item.category} • Found {formatDateOnly(item.found_date)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="cf-card p-5 space-y-3">
          <h2 className="text-base font-bold">Campus Information</h2>
          <p className="text-xs text-[var(--cf-text-muted)]">
            Explore verified departments, campus facilities, and bus transport schedules configured for {env.institutionName}.
          </p>
          <div className="flex flex-col gap-2">
            <Link to="/directory" className="cf-btn cf-btn-secondary justify-start no-underline">
              <Building2 aria-hidden="true" className="w-4 h-4" />
              <span>Campus Directory & Facilities</span>
            </Link>
            <Link to="/transport" className="cf-btn cf-btn-secondary justify-start no-underline">
              <Bus aria-hidden="true" className="w-4 h-4" />
              <span>Bus Routes & Transport</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  danger = false,
}: {
  icon: typeof ClipboardList;
  label: string;
  value: string;
  danger?: boolean;
}) {
  return (
    <div className="cf-card p-4 space-y-1">
      <div className="flex items-center justify-between text-xs text-[var(--cf-text-muted)]">
        <span>{label}</span>
        <Icon aria-hidden="true" className={`w-4 h-4 ${danger ? 'text-[var(--cf-danger)]' : 'text-[var(--cf-brand)]'}`} />
      </div>
      <p className={`text-2xl font-extrabold ${danger ? 'text-[var(--cf-danger)]' : ''}`}>{value}</p>
    </div>
  );
}
