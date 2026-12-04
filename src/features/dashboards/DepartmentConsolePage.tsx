import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSupabaseClient } from '../../lib/supabase';
import { formatDateTime, isOverdue } from '../../lib/format';
import { normalizeError } from '../../lib/errors';
import type { Complaint, StaffProfile } from '../../types/domain';
import { ResponsiveTable, type TableColumn } from '../../components/ui/ResponsiveTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastRegion';

export function DepartmentConsolePage() {
  const { notify } = useToast();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const [compRes, staffRes] = await Promise.all([
        supabase
          .from('complaints')
          .select('*, category:complaint_categories(id, name, sla_hours), department:departments(id, name, code)')
          .order('created_at', { ascending: false })
          .limit(200),
        supabase
          .from('staff_profiles')
          .select('*, profile:profiles(full_name, email, account_status)')
          .order('designation'),
      ]);
      if (compRes.error) throw compRes.error;
      setComplaints((compRes.data ?? []) as Complaint[]);
      if (staffRes.data) setStaff(staffRes.data as StaffProfile[]);
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = complaints.filter((c) => (statusFilter === 'all' ? true : c.status === statusFilter));

  const columns: TableColumn<Complaint>[] = [
    {
      key: 'ref',
      header: 'Reference',
      isRowHeader: true,
      render: (r) => (
        <Link to={`/complaints/${r.id}`} className="font-mono font-bold text-[var(--cf-brand)] hover:underline">
          {r.reference_code}
        </Link>
      ),
    },
    {
      key: 'issue',
      header: 'Title',
      render: (r) => (
        <div>
          <span className="font-semibold block">{r.title}</span>
          <span className="text-xs text-[var(--cf-text-muted)]">
            {r.department?.name ?? 'Unassigned Dept'} • {r.category?.name ?? 'General'}
          </span>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (r) => <StatusBadge value={r.priority} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <div className="flex flex-col gap-1">
          <StatusBadge value={r.status} />
          {isOverdue(r.sla_due_at, r.status) && (
            <span className="text-[11px] font-bold text-[var(--cf-danger)]">Overdue</span>
          )}
        </div>
      ),
    },
    {
      key: 'created',
      header: 'Created',
      render: (r) => <span className="text-xs">{formatDateTime(r.created_at)}</span>,
    },
    {
      key: 'action',
      header: 'Manage',
      render: (r) => (
        <Link to={`/complaints/${r.id}`} className="text-xs font-semibold text-[var(--cf-brand)] hover:underline">
          Review / Assign
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Department Administration Console</h1>
          <p className="text-sm text-[var(--cf-text-muted)]">
            Monitor department-scoped complaints, assign campus staff, and track SLA compliance.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/notices" className="cf-btn cf-btn-secondary no-underline">
            Department Notices
          </Link>
          <Link to="/lost-found" className="cf-btn cf-btn-secondary no-underline">
            Moderate Lost & Found
          </Link>
        </div>
      </div>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="cf-card p-4">
          <p className="text-xs text-[var(--cf-text-muted)]">Total in Queue</p>
          <p className="text-2xl font-extrabold">{complaints.length}</p>
        </div>
        <div className="cf-card p-4">
          <p className="text-xs text-[var(--cf-text-muted)]">Unassigned / Pending</p>
          <p className="text-2xl font-extrabold">
            {complaints.filter((c) => ['submitted', 'reviewed', 'reopened'].includes(c.status)).length}
          </p>
        </div>
        <div className="cf-card p-4">
          <p className="text-xs text-[var(--cf-text-muted)]">Overdue SLA</p>
          <p className="text-2xl font-extrabold text-[var(--cf-danger)]">
            {complaints.filter((c) => isOverdue(c.sla_due_at, c.status)).length}
          </p>
        </div>
        <div className="cf-card p-4">
          <p className="text-xs text-[var(--cf-text-muted)]">Active Staff</p>
          <p className="text-2xl font-extrabold">{staff.length}</p>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <label htmlFor="dept-status-filter" className="text-sm font-semibold">
          Filter Status:
        </label>
        <select
          id="dept-status-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="cf-select max-w-xs"
        >
          <option value="all">All Statuses</option>
          <option value="submitted">Submitted</option>
          <option value="reviewed">Reviewed</option>
          <option value="assigned">Assigned</option>
          <option value="in_progress">In Progress</option>
          <option value="escalated">Escalated</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {loading ? (
        <div className="cf-card p-8 text-center text-sm text-[var(--cf-text-muted)]">Loading queue...</div>
      ) : (
        <ResponsiveTable
          caption={`Department Complaints (${filtered.length})`}
          columns={columns}
          rows={filtered}
          getRowKey={(r) => r.id}
        />
      )}
    </div>
  );
}
