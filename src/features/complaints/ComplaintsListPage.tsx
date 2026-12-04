import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, ShieldQuestion } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getSupabaseClient } from '../../lib/supabase';
import { formatDateTime, isOverdue } from '../../lib/format';
import { normalizeError } from '../../lib/errors';
import type { Complaint, ComplaintStatus } from '../../types/domain';
import { ResponsiveTable, type TableColumn } from '../../components/ui/ResponsiveTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { FormField } from '../../components/ui/FormField';
import { useToast } from '../../components/ui/ToastRegion';

export function ComplaintsListPage() {
  const { can } = useAuth();
  const { notify } = useToast();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  const [lookupOpen, setLookupOpen] = useState(false);
  const [refInput, setRefInput] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [lookupResult, setLookupResult] = useState<Partial<Complaint> | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('complaints')
        .select(
          `
          *,
          category:complaint_categories(id, name, sla_hours),
          location:campus_locations(id, name, building, block),
          department:departments(id, name, code)
        `,
        )
        .order('created_at', { ascending: false })
        .limit(200);

      if (error) throw error;
      setComplaints((data ?? []) as Complaint[]);
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadComplaints();
  }, [loadComplaints]);

  const filtered = complaints.filter((c) => {
    if (statusFilter !== 'all' && c.status !== (statusFilter as ComplaintStatus)) return false;
    if (priorityFilter !== 'all' && c.priority !== priorityFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const matches =
        c.reference_code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        (c.category?.name ?? '').toLowerCase().includes(q) ||
        (c.location?.name ?? '').toLowerCase().includes(q);
      if (!matches) return false;
    }
    return true;
  });

  const handleAnonymousLookup = async (e: FormEvent) => {
    e.preventDefault();
    setLookupBusy(true);
    setLookupResult(null);
    try {
      const supabase = getSupabaseClient();
      const rpcRes = await supabase.rpc('lookup_anonymous_complaint', {
        p_reference_code: refInput.trim(),
        p_tracking_token: tokenInput.trim(),
      });
      if (rpcRes.error) throw rpcRes.error;
      const rows: Array<Partial<Complaint>> = Array.isArray(rpcRes.data)
        ? (rpcRes.data as Array<Partial<Complaint>>)
        : [];
      const firstRow = rows[0] ?? null;
      if (!firstRow) {
        notify('No matching anonymous complaint found for that reference and token.', 'error');
      } else {
        setLookupResult(firstRow);
      }
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setLookupBusy(false);
    }
  };

  const columns: TableColumn<Complaint>[] = [
    {
      key: 'reference',
      header: 'Reference',
      isRowHeader: true,
      render: (row) => (
        <Link to={`/complaints/${row.id}`} className="font-mono font-bold text-[var(--cf-brand)] hover:underline">
          {row.reference_code}
        </Link>
      ),
    },
    {
      key: 'title',
      header: 'Issue',
      render: (row) => (
        <div>
          <Link to={`/complaints/${row.id}`} className="font-semibold hover:underline block">
            {row.title}
          </Link>
          <span className="text-xs text-[var(--cf-text-muted)]">
            {row.category?.name ?? 'Uncategorized'}
            {row.is_anonymous ? ' • Anonymous' : ''}
          </span>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (row) => (
        <span className="text-xs">
          {row.location?.name || row.custom_location_note || 'Unspecified'}
        </span>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (row) => <StatusBadge value={row.priority} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div className="flex flex-col gap-1">
          <StatusBadge value={row.status} />
          {isOverdue(row.sla_due_at, row.status) && (
            <span className="text-[11px] font-bold text-[var(--cf-danger)]">SLA Overdue</span>
          )}
        </div>
      ),
    },
    {
      key: 'submitted',
      header: 'Submitted',
      render: (row) => <span className="text-xs">{formatDateTime(row.created_at)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Campus Complaints & Issues</h1>
          <p className="text-sm text-[var(--cf-text-muted)]">
            Track submitted issues, inspect updates, and collaborate within permitted department workflows.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setLookupOpen(true)} className="cf-btn cf-btn-secondary">
            <ShieldQuestion aria-hidden="true" className="w-4 h-4" />
            <span>Track Anonymous Token</span>
          </button>
          {can('complaint:create') && (
            <Link to="/complaints/new" className="cf-btn cf-btn-primary no-underline">
              <Plus aria-hidden="true" className="w-4 h-4" />
              <span>Report Issue</span>
            </Link>
          )}
        </div>
      </div>

      <search className="cf-card p-4">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="grid grid-cols-1 md:grid-cols-4 gap-3"
        >
          <div className="md:col-span-2 relative">
            <label htmlFor="complaint-search" className="visually-hidden">
              Search complaints
            </label>
            <Search
              aria-hidden="true"
              className="w-4 h-4 absolute inset-inline-start-3.5 top-1/2 -translate-y-1/2 text-[var(--cf-text-muted)]"
            />
            <input
              id="complaint-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reference code, title, category, or location..."
              className="cf-input pl-10"
            />
          </div>

          <div>
            <label htmlFor="status-filter" className="visually-hidden">
              Filter by status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="cf-select"
            >
              <option value="all">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="reviewed">Reviewed</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
              <option value="reopened">Reopened</option>
              <option value="escalated">Escalated</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div>
            <label htmlFor="priority-filter" className="visually-hidden">
              Filter by priority
            </label>
            <select
              id="priority-filter"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="cf-select"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </form>
      </search>

      {loading ? (
        <div className="cf-card p-8 text-center text-sm text-[var(--cf-text-muted)]">Loading authorized issues...</div>
      ) : (
        <ResponsiveTable
          caption={`Authorized complaints (${filtered.length})`}
          columns={columns}
          rows={filtered}
          getRowKey={(r) => r.id}
          emptyMessage="No complaints match your current filters."
        />
      )}

      <ModalDialog
        open={lookupOpen}
        onClose={() => setLookupOpen(false)}
        title="Track Anonymous Complaint"
      >
        <form onSubmit={handleAnonymousLookup} className="space-y-3">
          <p className="text-xs text-[var(--cf-text-muted)]">
            Enter the Reference Code and one-time Tracking Token issued when you submitted an anonymous report.
          </p>
          <FormField label="Reference Code" required>
            {(p) => (
              <input
                {...p}
                type="text"
                required
                placeholder="CF-2026-001001"
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                className="cf-input font-mono"
              />
            )}
          </FormField>
          <FormField label="Anonymous Tracking Token" required>
            {(p) => (
              <input
                {...p}
                type="text"
                required
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                className="cf-input font-mono"
              />
            )}
          </FormField>
          <button type="submit" disabled={lookupBusy} className="cf-btn cf-btn-primary w-full">
            {lookupBusy ? 'Checking...' : 'Check Status'}
          </button>
        </form>

        {lookupResult && (
          <div className="mt-4 p-4 rounded-xl bg-[var(--cf-surface-muted)] space-y-2 text-sm">
            <div className="flex items-center justify-between gap-2">
              <strong className="font-mono">{lookupResult.reference_code}</strong>
              {lookupResult.status && <StatusBadge value={lookupResult.status} />}
            </div>
            <p className="font-semibold">{lookupResult.title}</p>
            {lookupResult.resolution_summary && (
              <p className="text-xs text-[var(--cf-text-muted)]">
                Resolution: {lookupResult.resolution_summary}
              </p>
            )}
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
