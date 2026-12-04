import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, Megaphone, Plus, Search, ShieldCheck } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getSupabaseClient } from '../../lib/supabase';
import { announcementSchema } from '../../lib/validation';
import { sanitizePlainText } from '../../lib/sanitize';
import { formatDateTime } from '../../lib/format';
import { normalizeError } from '../../lib/errors';
import type { Announcement, AppRole, Department, NoticeCategory, NoticePriority } from '../../types/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { FormField } from '../../components/ui/FormField';
import { EmptyState } from '../../components/ui/EmptyState';
import { useToast } from '../../components/ui/ToastRegion';

export function NoticesPage() {
  const { user, roles, can } = useAuth();
  const { notify } = useToast();

  const [notices, setNotices] = useState<Announcement[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [composeOpen, setComposeOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<NoticeCategory>('general');
  const [priority, setPriority] = useState<NoticePriority>('normal');
  const [departmentId, setDepartmentId] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [targetRoles, setTargetRoles] = useState<AppRole[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const canPublishDirectly = can('notice:publish_official') || can('notice:publish_department');
  const canDraft = can('notice:draft') || canPublishDirectly;

  const loadNotices = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const [annRes, readRes, deptRes] = await Promise.all([
        supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('announcement_reads').select('announcement_id').eq('user_id', user.id),
        supabase.from('departments').select('*').eq('is_active', true).order('name'),
      ]);
      if (annRes.error) throw annRes.error;
      setNotices((annRes.data ?? []) as Announcement[]);
      setReadIds(new Set(((readRes.data ?? []) as Array<{ announcement_id: string }>).map((r) => r.announcement_id)));
      if (deptRes.data) setDepartments(deptRes.data as Department[]);
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [user, notify]);

  useEffect(() => {
    void loadNotices();
  }, [loadNotices]);

  const handleMarkRead = async (noticeId: string) => {
    if (!user || readIds.has(noticeId)) return;
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('announcement_reads')
      .upsert({ announcement_id: noticeId, user_id: user.id });
    if (!error) {
      setReadIds((prev) => new Set(prev).add(noticeId));
    }
  };

  const handleCreateNotice = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const parsed = announcementSchema.safeParse({
      title: sanitizePlainText(title),
      body: sanitizePlainText(body),
      category,
      priority,
      departmentId: departmentId || undefined,
      expiresAt: expiresAt || undefined,
      targetRoles,
    });
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Invalid notice details.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseClient();
      const publishNow = canPublishDirectly;
      const { data: created, error } = await supabase
        .from('announcements')
        .insert({
          title: parsed.data.title,
          body: parsed.data.body,
          category: parsed.data.category,
          priority: parsed.data.priority,
          department_id: parsed.data.departmentId || null,
          author_id: user.id,
          status: publishNow ? 'published' : 'pending_approval',
          is_official_verified: publishNow,
          approved_by: publishNow ? user.id : null,
          published_at: publishNow ? new Date().toISOString() : null,
          expires_at: parsed.data.expiresAt ? new Date(parsed.data.expiresAt).toISOString() : null,
        })
        .select()
        .single<Announcement>();

      if (error || !created) throw error ?? new Error('Failed to create notice.');

      if (targetRoles.length > 0) {
        await supabase.from('announcement_audiences').insert(
          targetRoles.map((r) => ({
            announcement_id: created.id,
            target_role: r,
            target_department_id: parsed.data.departmentId || null,
          })),
        );
      }

      setComposeOpen(false);
      setTitle('');
      setBody('');
      setTargetRoles([]);
      await loadNotices();
      notify(
        publishNow
          ? 'Official announcement published.'
          : 'Notice submitted for administrator approval before public release.',
        'success',
      );
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveNotice = async (noticeId: string) => {
    if (!user) return;
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from('announcements')
        .update({
          status: 'published',
          is_official_verified: true,
          approved_by: user.id,
          published_at: new Date().toISOString(),
        })
        .eq('id', noticeId);
      if (error) throw error;
      await loadNotices();
      notify('Announcement verified and published.', 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    }
  };

  const filtered = notices.filter((n) => {
    if (categoryFilter !== 'all' && n.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q);
    }
    return true;
  });

  const isAdmin = roles.includes('super_admin') || roles.includes('department_admin');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Campus Notices & Announcements</h1>
          <p className="text-sm text-[var(--cf-text-muted)]">
            Only announcements approved by authorized administrators carry the Official Verified Notice badge.
          </p>
        </div>
        {canDraft && (
          <button type="button" onClick={() => setComposeOpen(true)} className="cf-btn cf-btn-primary">
            <Plus aria-hidden="true" className="w-4 h-4" />
            <span>{canPublishDirectly ? 'Publish Notice' : 'Submit Notice Draft'}</span>
          </button>
        )}
      </div>

      <search className="cf-card p-4">
        <form onSubmit={(e) => e.preventDefault()} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 relative">
            <label htmlFor="notice-search" className="visually-hidden">
              Search notices
            </label>
            <Search
              aria-hidden="true"
              className="w-4 h-4 absolute inset-inline-start-3.5 top-1/2 -translate-y-1/2 text-[var(--cf-text-muted)]"
            />
            <input
              id="notice-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search announcements..."
              className="cf-input pl-10"
            />
          </div>
          <div>
            <label htmlFor="notice-cat" className="visually-hidden">
              Filter notice category
            </label>
            <select
              id="notice-cat"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="cf-select"
            >
              <option value="all">All Categories</option>
              <option value="general">General</option>
              <option value="academic">Academic</option>
              <option value="examination">Examination</option>
              <option value="department">Department</option>
              <option value="event">Event</option>
              <option value="transport">Transport</option>
              <option value="maintenance">Maintenance</option>
              <option value="safety">Safety</option>
            </select>
          </div>
        </form>
      </search>

      {loading ? (
        <div className="cf-card p-8 text-center text-sm text-[var(--cf-text-muted)]">Loading notices...</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No verified announcements available"
          description="Official campus and department notices published by authorized administrators will appear here."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((n) => {
            const isRead = readIds.has(n.id);
            return (
              <article key={n.id} className="cf-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge value={n.priority} />
                    <StatusBadge value={n.status} />
                    {n.is_official_verified && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                        <ShieldCheck aria-hidden="true" className="w-3.5 h-3.5" />
                        Official Verified Notice
                      </span>
                    )}
                    <span className="text-xs uppercase font-bold text-[var(--cf-text-muted)]">{n.category}</span>
                  </div>
                  <span className="text-xs text-[var(--cf-text-muted)]">
                    {formatDateTime(n.published_at || n.created_at)}
                  </span>
                </div>

                <h2 className="text-lg font-bold">{n.title}</h2>
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{n.body}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--cf-border)] text-xs">
                  <span className="text-[var(--cf-text-muted)]">
                    {n.expires_at ? `Valid until ${formatDateTime(n.expires_at)}` : 'No expiry date'}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {n.status === 'pending_approval' && isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleApproveNotice(n.id)}
                        className="cf-btn cf-btn-primary text-xs"
                      >
                        Approve & Publish
                      </button>
                    )}
                    {n.status === 'published' && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n.id)}
                        disabled={isRead}
                        className="cf-btn cf-btn-secondary text-xs"
                      >
                        <Check aria-hidden="true" className="w-3.5 h-3.5" />
                        <span>{isRead ? 'Read' : 'Mark as read'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ModalDialog
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title={canPublishDirectly ? 'Publish Official Notice' : 'Submit Notice for Approval'}
      >
        <form onSubmit={handleCreateNotice}>
          <FormField label="Title" required>
            {(p) => (
              <input {...p} type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="cf-input" />
            )}
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Category" required>
              {(p) => (
                <select {...p} value={category} onChange={(e) => setCategory(e.target.value as NoticeCategory)} className="cf-select">
                  <option value="general">General</option>
                  <option value="academic">Academic</option>
                  <option value="examination">Examination</option>
                  <option value="department">Department</option>
                  <option value="event">Event</option>
                  <option value="transport">Transport</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="safety">Safety</option>
                </select>
              )}
            </FormField>
            <FormField label="Priority" required>
              {(p) => (
                <select {...p} value={priority} onChange={(e) => setPriority(e.target.value as NoticePriority)} className="cf-select">
                  <option value="normal">Normal</option>
                  <option value="important">Important</option>
                  <option value="urgent">Urgent</option>
                </select>
              )}
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Department (Optional)">
              {(p) => (
                <select {...p} value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="cf-select">
                  <option value="">All Departments</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField label="Expiry Date (Optional)">
              {(p) => (
                <input
                  {...p}
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="cf-input"
                />
              )}
            </FormField>
          </div>

          <fieldset className="mb-4 border border-[var(--cf-border)] rounded-xl p-3">
            <legend className="px-1 text-xs font-semibold">Target Audience (Leave unchecked for entire campus)</legend>
            <div className="flex flex-wrap gap-3 text-xs mt-1">
              {(['student', 'faculty', 'campus_staff', 'department_admin'] as AppRole[]).map((role) => (
                <label key={role} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={targetRoles.includes(role)}
                    onChange={(e) =>
                      setTargetRoles((prev) =>
                        e.target.checked ? [...prev, role] : prev.filter((r) => r !== role),
                      )
                    }
                  />
                  <span className="capitalize">{role.replace('_', ' ')}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <FormField label="Announcement Body" required>
            {(p) => (
              <textarea
                {...p}
                rows={5}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="cf-textarea"
              />
            )}
          </FormField>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setComposeOpen(false)} className="cf-btn cf-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="cf-btn cf-btn-primary">
              {submitting ? 'Saving...' : canPublishDirectly ? 'Publish Verified Notice' : 'Submit for Approval'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
