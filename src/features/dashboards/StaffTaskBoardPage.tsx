import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Wrench } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getSupabaseClient } from '../../lib/supabase';
import { formatDateTime, isOverdue } from '../../lib/format';
import { normalizeError } from '../../lib/errors';
import type { Complaint, StaffProfile } from '../../types/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { useToast } from '../../components/ui/ToastRegion';

export function StaffTaskBoardPage() {
  const { user } = useAuth();
  const { notify } = useToast();

  const [tasks, setTasks] = useState<Complaint[]>([]);
  const [staffProfile, setStaffProfile] = useState<StaffProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadTasks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const [taskRes, spRes] = await Promise.all([
        supabase
          .from('complaints')
          .select(
            `
            *,
            category:complaint_categories(id, name, sla_hours),
            location:campus_locations(id, name, building, block)
          `,
          )
          .eq('assigned_staff_id', user.id)
          .order('created_at', { ascending: false }),
        supabase.from('staff_profiles').select('*').eq('user_id', user.id).maybeSingle(),
      ]);

      if (taskRes.error) throw taskRes.error;
      setTasks((taskRes.data ?? []) as Complaint[]);
      setStaffProfile((spRes.data as StaffProfile | null) ?? null);
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [user, notify]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const updateAvailability = async (availability: StaffProfile['availability']) => {
    if (!user) return;
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from('staff_profiles')
        .update({ availability })
        .eq('user_id', user.id);
      if (error) throw error;
      setStaffProfile((prev) => (prev ? { ...prev, availability } : prev));
      notify(`Availability updated to ${availability.replace('_', ' ')}.`, 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    }
  };

  const quickStartTask = async (complaintId: string) => {
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from('complaints')
        .update({ status: 'in_progress' })
        .eq('id', complaintId);
      if (error) throw error;
      await loadTasks();
      notify('Task marked In Progress.', 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Campus Staff Task Board</h1>
          <p className="text-sm text-[var(--cf-text-muted)]">
            Manage assigned maintenance tasks, update progress, and upload resolution evidence.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {staffProfile && (
            <div className="flex items-center gap-2">
              <label htmlFor="staff-avail" className="text-xs font-semibold">
                Availability:
              </label>
              <select
                id="staff-avail"
                value={staffProfile.availability}
                onChange={(e) => updateAvailability(e.target.value as StaffProfile['availability'])}
                className="cf-select py-1.5 text-sm"
              >
                <option value="available">Available</option>
                <option value="busy">Busy</option>
                <option value="on_leave">On Leave</option>
                <option value="offline">Offline</option>
              </select>
            </div>
          )}
          <Link to="/complaints/new" className="cf-btn cf-btn-secondary no-underline">
            <Wrench aria-hidden="true" className="w-4 h-4" />
            <span>Report Maintenance Need</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="cf-card p-8 text-center text-sm text-[var(--cf-text-muted)]">Loading assigned tasks...</div>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No tasks currently assigned"
          description="Complaints assigned to you by your Department Administrator or Super Administrator will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tasks.map((task) => (
            <article key={task.id} className="cf-card p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[var(--cf-brand)]">{task.reference_code}</span>
                <div className="flex items-center gap-2">
                  <StatusBadge value={task.priority} />
                  <StatusBadge value={task.status} />
                </div>
              </div>
              <h2 className="text-base font-bold">{task.title}</h2>
              <p className="text-xs text-[var(--cf-text-muted)]">
                Location: {task.location?.name || task.custom_location_note || 'Unspecified'} •{' '}
                {task.category?.name ?? 'General'}
              </p>
              <p className="text-xs text-[var(--cf-text-muted)]">
                Assigned: {formatDateTime(task.created_at)}
                {isOverdue(task.sla_due_at, task.status) && (
                  <span className="ml-2 text-[var(--cf-danger)] font-bold">SLA Overdue</span>
                )}
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                {task.status === 'assigned' && (
                  <button
                    type="button"
                    onClick={() => quickStartTask(task.id)}
                    className="cf-btn cf-btn-secondary text-xs"
                  >
                    Start Work (In Progress)
                  </button>
                )}
                <Link to={`/complaints/${task.id}`} className="cf-btn cf-btn-primary text-xs no-underline">
                  Update & Upload Evidence
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
