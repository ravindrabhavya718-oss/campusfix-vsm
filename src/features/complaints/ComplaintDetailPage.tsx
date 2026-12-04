import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, MessageSquarePlus, Paperclip, ShieldAlert } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getSupabaseClient } from '../../lib/supabase';
import { canTransitionComplaintStatus } from '../../lib/rbac';
import { formatDateTime, formatFileSize, isOverdue } from '../../lib/format';
import { sanitizeFilename, sanitizePlainText } from '../../lib/sanitize';
import { stripImageMetadata } from '../../lib/exif';
import { normalizeError } from '../../lib/errors';
import type {
  Complaint,
  ComplaintAttachment,
  ComplaintComment,
  ComplaintStatus,
  ComplaintStatusHistory,
  Department,
  StaffProfile,
} from '../../types/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { FileUploadDropzone } from '../../components/ui/FileUploadDropzone';
import { useToast } from '../../components/ui/ToastRegion';

export function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, roles, primaryRole, settings } = useAuth();
  const { notify } = useToast();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [comments, setComments] = useState<ComplaintComment[]>([]);
  const [attachments, setAttachments] = useState<ComplaintAttachment[]>([]);
  const [history, setHistory] = useState<ComplaintStatusHistory[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [staffList, setStaffList] = useState<StaffProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const [commentBody, setCommentBody] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [postingComment, setPostingComment] = useState(false);

  const [targetDeptId, setTargetDeptId] = useState('');
  const [targetStaffId, setTargetStaffId] = useState('');
  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('reviewed');
  const [actionNote, setActionNote] = useState('');
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const isAdmin = roles.includes('super_admin') || roles.includes('department_admin');
  const isStaff = roles.includes('campus_staff');

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const [compRes, commRes, attRes, histRes] = await Promise.all([
        supabase
          .from('complaints')
          .select(
            `
            *,
            category:complaint_categories(id, name, sla_hours),
            location:campus_locations(id, name, building, block),
            department:departments(id, name, code)
          `,
          )
          .eq('id', id)
          .single(),
        supabase.from('complaint_comments').select('*').eq('complaint_id', id).order('created_at'),
        supabase.from('complaint_attachments').select('*').eq('complaint_id', id).order('created_at'),
        supabase.from('complaint_status_history').select('*').eq('complaint_id', id).order('created_at'),
      ]);

      if (compRes.error) throw compRes.error;
      const loaded = compRes.data as Complaint;
      setComplaint(loaded);
      setTargetDeptId(loaded.department_id ?? '');
      setTargetStaffId(loaded.assigned_staff_id ?? '');
      setComments((commRes.data ?? []) as ComplaintComment[]);
      setAttachments((attRes.data ?? []) as ComplaintAttachment[]);
      setHistory((histRes.data ?? []) as ComplaintStatusHistory[]);

      if (isAdmin) {
        const [deptRes, staffRes] = await Promise.all([
          supabase.from('departments').select('*').eq('is_active', true).order('name'),
          supabase
            .from('staff_profiles')
            .select('*, profile:profiles(full_name, email, account_status)')
            .order('designation'),
        ]);
        if (deptRes.data) setDepartments(deptRes.data as Department[]);
        if (staffRes.data) setStaffList(staffRes.data as StaffProfile[]);
      }
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin, notify]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!complaint || !user || !commentBody.trim()) return;
    setPostingComment(true);
    try {
      const supabase = getSupabaseClient();
      const cleanBody = sanitizePlainText(commentBody);
      const { error } = await supabase.from('complaint_comments').insert({
        complaint_id: complaint.id,
        author_id: complaint.is_anonymous && complaint.reporter_id === null && !isAdmin && !isStaff ? null : user.id,
        author_display_role:
          complaint.is_anonymous && !isAdmin && !isStaff ? 'Anonymous Reporter' : primaryRole.replace('_', ' '),
        body: cleanBody,
        is_internal: isAdmin || isStaff ? isInternalNote : false,
      });
      if (error) throw error;
      setCommentBody('');
      setIsInternalNote(false);
      await loadDetail();
      notify('Update posted.', 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setPostingComment(false);
    }
  };

  const handleAssign = async (e: FormEvent) => {
    e.preventDefault();
    if (!complaint || !user || !targetStaffId) return;
    setUpdatingStatus(true);
    try {
      const supabase = getSupabaseClient();
      const { error: updateErr } = await supabase
        .from('complaints')
        .update({
          department_id: targetDeptId || complaint.department_id,
          assigned_staff_id: targetStaffId,
          status: 'assigned',
        })
        .eq('id', complaint.id);
      if (updateErr) throw updateErr;

      await supabase.from('complaint_assignments').insert({
        complaint_id: complaint.id,
        department_id: targetDeptId || complaint.department_id,
        staff_user_id: targetStaffId,
        assigned_by: user.id,
        notes: sanitizePlainText(actionNote) || null,
        is_active: true,
      });

      await supabase.from('notifications').insert({
        user_id: targetStaffId,
        title: `New task assigned: ${complaint.reference_code}`,
        body: complaint.title,
        category: 'assignment',
        reference_type: 'complaint',
        reference_id: complaint.id,
      });

      setActionNote('');
      await loadDetail();
      notify('Staff member assigned.', 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleStatusChange = async (e: FormEvent) => {
    e.preventDefault();
    if (!complaint || !user) return;

    const isReporter = complaint.reporter_id === user.id || complaint.is_anonymous;
    if (!canTransitionComplaintStatus(complaint.status, nextStatus, roles, isReporter)) {
      notify(`Transition from ${complaint.status} to ${nextStatus} is not permitted for your role.`, 'error');
      return;
    }

    setUpdatingStatus(true);
    try {
      const supabase = getSupabaseClient();
      const cleanNote = sanitizePlainText(actionNote);

      const patch: Record<string, unknown> = { status: nextStatus };
      if (nextStatus === 'resolved') patch.resolution_summary = cleanNote || 'Resolved by campus support.';
      if (nextStatus === 'rejected') patch.rejection_reason = cleanNote || 'Rejected after review.';
      if (nextStatus === 'escalated') patch.escalation_reason = cleanNote || 'Escalated for administrative review.';

      const { error } = await supabase.from('complaints').update(patch).eq('id', complaint.id);
      if (error) throw error;

      // Upload completion evidence if provided
      for (const rawFile of evidenceFiles) {
        const cleanFile = await stripImageMetadata(rawFile);
        const safeName = sanitizeFilename(cleanFile.name);
        const path = `${user.id}/${complaint.id}/${Date.now()}-${safeName}`;
        const { error: upErr } = await supabase.storage
          .from('staff-evidence')
          .upload(path, cleanFile, { contentType: cleanFile.type });
        if (!upErr) {
          await supabase.from('complaint_attachments').insert({
            complaint_id: complaint.id,
            uploaded_by: user.id,
            storage_bucket: 'staff-evidence',
            storage_path: path,
            file_name: safeName,
            mime_type: cleanFile.type,
            file_size_bytes: cleanFile.size,
            is_resolution_evidence: true,
          });
        }
      }

      setActionNote('');
      setEvidenceFiles([]);
      await loadDetail();
      notify(`Complaint moved to ${nextStatus.replace('_', ' ')}.`, 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDownloadAttachment = async (att: ComplaintAttachment) => {
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.storage
        .from(att.storage_bucket)
        .createSignedUrl(att.storage_path, 120);
      if (error || !data?.signedUrl) throw error ?? new Error('Unable to generate signed download link.');
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      notify(normalizeError(err), 'error');
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-[var(--cf-text-muted)]">Loading complaint details...</div>;
  }

  if (!complaint) {
    return (
      <div className="cf-card p-6 space-y-3">
        <h1 className="text-xl font-bold">Complaint Not Found</h1>
        <p className="text-sm text-[var(--cf-text-muted)]">
          This record does not exist or your role does not have permission to access it.
        </p>
        <Link to="/complaints" className="cf-btn cf-btn-secondary no-underline">
          Back to complaints
        </Link>
      </div>
    );
  }

  const isReporter = complaint.reporter_id === user?.id || (complaint.is_anonymous && !isAdmin && !isStaff);
  const availableTransitions = (
    [
      'reviewed',
      'assigned',
      'in_progress',
      'resolved',
      'closed',
      'reopened',
      'escalated',
      'rejected',
    ] as ComplaintStatus[]
  ).filter((target) => canTransitionComplaintStatus(complaint.status, target, roles, isReporter));

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/complaints" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--cf-brand)] no-underline hover:underline">
          <ArrowLeft aria-hidden="true" className="w-4 h-4" />
          <span>Back to complaints</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={complaint.priority} />
          <StatusBadge value={complaint.status} />
          {isOverdue(complaint.sla_due_at, complaint.status) && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-600 text-white">SLA Overdue</span>
          )}
        </div>
      </div>

      <section className="cf-card p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-bold text-[var(--cf-text-muted)]">
              {complaint.reference_code} • {complaint.is_anonymous ? 'Anonymous Report (Reporter Protected)' : 'Standard Report'}
            </p>
            <h1 className="text-2xl font-extrabold mt-1">{complaint.title}</h1>
          </div>
        </div>

        <p className="text-sm whitespace-pre-wrap leading-relaxed">{complaint.description}</p>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm pt-2 border-t border-[var(--cf-border)]">
          <div>
            <dt className="text-xs text-[var(--cf-text-muted)]">Category</dt>
            <dd className="font-semibold">{complaint.category?.name ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--cf-text-muted)]">Location</dt>
            <dd className="font-semibold">
              {complaint.location?.name || complaint.custom_location_note || 'Unspecified'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--cf-text-muted)]">Department</dt>
            <dd className="font-semibold">{complaint.department?.name ?? 'Unassigned'}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--cf-text-muted)]">Submitted</dt>
            <dd className="font-semibold">{formatDateTime(complaint.created_at)}</dd>
          </div>
        </dl>

        {complaint.resolution_summary && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm">
            <p className="font-bold text-emerald-800 dark:text-emerald-300">Resolution Summary</p>
            <p className="mt-1">{complaint.resolution_summary}</p>
          </div>
        )}

        {complaint.rejection_reason && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm">
            <p className="font-bold text-[var(--cf-danger)]">Rejection Reason</p>
            <p className="mt-1">{complaint.rejection_reason}</p>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section className="cf-card p-5 space-y-4">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Paperclip aria-hidden="true" className="w-4 h-4 text-[var(--cf-brand)]" />
              <span>Attachments & Resolution Evidence ({attachments.length})</span>
            </h2>
            {attachments.length === 0 ? (
              <p className="text-sm text-[var(--cf-text-muted)]">No attachments uploaded.</p>
            ) : (
              <ul className="space-y-2 list-none p-0 m-0">
                {attachments.map((att) => (
                  <li
                    key={att.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[var(--cf-surface-muted)] text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{att.file_name}</p>
                      <p className="text-xs text-[var(--cf-text-muted)]">
                        {formatFileSize(att.file_size_bytes)}
                        {att.is_resolution_evidence ? ' • Resolution Evidence' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadAttachment(att)}
                      className="cf-btn cf-btn-secondary px-3 text-xs shrink-0"
                    >
                      <Download aria-hidden="true" className="w-3.5 h-3.5" />
                      <span>Open</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="cf-card p-5 space-y-4">
            <h2 className="text-base font-bold">Discussion & Updates</h2>
            {comments.length === 0 ? (
              <p className="text-sm text-[var(--cf-text-muted)]">No comments yet.</p>
            ) : (
              <ul className="space-y-3 list-none p-0 m-0">
                {comments.map((c) => (
                  <li
                    key={c.id}
                    className={`p-3.5 rounded-xl border ${
                      c.is_internal
                        ? 'border-amber-500/40 bg-amber-500/10'
                        : 'border-[var(--cf-border)] bg-[var(--cf-surface-muted)]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--cf-text-muted)] mb-1">
                      <span className="font-bold capitalize">
                        {c.author_display_role}
                        {c.is_internal ? ' (Internal Staff/Admin Note)' : ''}
                      </span>
                      <span>{formatDateTime(c.created_at)}</span>
                    </div>
                    <p className="text-sm whitespace-pre-wrap">{c.body}</p>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddComment} className="space-y-3 pt-2 border-t border-[var(--cf-border)]">
              <label htmlFor="comment-box" className="block text-sm font-semibold">
                Add Comment or Additional Information
              </label>
              <textarea
                id="comment-box"
                rows={3}
                required
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                className="cf-textarea"
                placeholder="Write a follow-up update or response..."
              />
              {(isAdmin || isStaff) && (
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isInternalNote}
                    onChange={(e) => setIsInternalNote(e.target.checked)}
                  />
                  <span>Internal note (hidden from student/reporter)</span>
                </label>
              )}
              <button type="submit" disabled={postingComment} className="cf-btn cf-btn-primary">
                <MessageSquarePlus aria-hidden="true" className="w-4 h-4" />
                <span>{postingComment ? 'Posting...' : 'Post Update'}</span>
              </button>
            </form>
          </section>
        </div>

        <aside className="space-y-6">
          {availableTransitions.length > 0 && (
            <section className="cf-card p-5 space-y-3">
              <h2 className="text-base font-bold">Workflow Action</h2>
              <form onSubmit={handleStatusChange} className="space-y-3">
                <div>
                  <label htmlFor="next-status" className="block text-xs font-semibold mb-1">
                    Transition Status To
                  </label>
                  <select
                    id="next-status"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                    className="cf-select"
                  >
                    {availableTransitions.map((s) => (
                      <option key={s} value={s}>
                        {s.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="action-note" className="block text-xs font-semibold mb-1">
                    Reason / Resolution Notes
                  </label>
                  <textarea
                    id="action-note"
                    rows={3}
                    value={actionNote}
                    onChange={(e) => setActionNote(e.target.value)}
                    className="cf-textarea"
                    placeholder="Provide context for this status update..."
                  />
                </div>

                {(isStaff || isAdmin) && nextStatus === 'resolved' && (
                  <FileUploadDropzone
                    label="Completion Evidence"
                    files={evidenceFiles}
                    onChange={setEvidenceFiles}
                    allowedMimeTypes={settings?.allowed_mime_types}
                    maxSizeMb={settings?.max_attachment_mb ?? 5}
                    maxFiles={3}
                  />
                )}

                <button type="submit" disabled={updatingStatus} className="cf-btn cf-btn-primary w-full">
                  {updatingStatus ? 'Updating...' : 'Apply Status Update'}
                </button>
              </form>
            </section>
          )}

          {isAdmin && (
            <section className="cf-card p-5 space-y-3">
              <h2 className="text-base font-bold">Assign Department & Staff</h2>
              <form onSubmit={handleAssign} className="space-y-3">
                <div>
                  <label htmlFor="assign-dept" className="block text-xs font-semibold mb-1">
                    Department
                  </label>
                  <select
                    id="assign-dept"
                    value={targetDeptId}
                    onChange={(e) => setTargetDeptId(e.target.value)}
                    className="cf-select"
                  >
                    <option value="">Select department</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="assign-staff" className="block text-xs font-semibold mb-1">
                    Campus Staff Member
                  </label>
                  <select
                    id="assign-staff"
                    required
                    value={targetStaffId}
                    onChange={(e) => setTargetStaffId(e.target.value)}
                    className="cf-select"
                  >
                    <option value="">Select staff member</option>
                    {staffList.map((st) => (
                      <option key={st.user_id} value={st.user_id}>
                        {st.profile?.full_name ?? st.designation} ({st.availability})
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" disabled={updatingStatus} className="cf-btn cf-btn-secondary w-full">
                  Assign Task
                </button>
              </form>
            </section>
          )}

          <section className="cf-card p-5 space-y-3">
            <h2 className="text-base font-bold flex items-center gap-2">
              <ShieldAlert aria-hidden="true" className="w-4 h-4 text-[var(--cf-brand)]" />
              <span>Audit Timeline</span>
            </h2>
            <ol className="space-y-2.5 list-none p-0 m-0 text-xs">
              {history.map((h) => (
                <li key={h.id} className="border-l-2 border-[var(--cf-brand)] pl-3 py-0.5">
                  <div className="font-semibold capitalize">
                    {h.from_status ? `${h.from_status.replace('_', ' ')} → ` : ''}
                    {h.to_status.replace('_', ' ')}
                  </div>
                  {h.change_reason && <p className="text-[var(--cf-text-muted)]">{h.change_reason}</p>}
                  <time className="text-[11px] text-[var(--cf-text-muted)]">{formatDateTime(h.created_at)}</time>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
