import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, EyeOff, Send } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getSupabaseClient, invokeEdgeFunction } from '../../lib/supabase';
import { complaintSchema } from '../../lib/validation';
import { sanitizeFilename, sanitizePlainText } from '../../lib/sanitize';
import { stripImageMetadata } from '../../lib/exif';
import { normalizeError } from '../../lib/errors';
import type { CampusLocation, ComplaintCategory, ComplaintPriority } from '../../types/domain';
import { FormField } from '../../components/ui/FormField';
import { FileUploadDropzone } from '../../components/ui/FileUploadDropzone';
import { useToast } from '../../components/ui/ToastRegion';

interface SubmissionReceipt {
  id: string;
  referenceCode: string;
  isAnonymous: boolean;
  trackingToken?: string;
}

export function SubmitComplaintPage() {
  const { user, settings } = useAuth();
  const navigate = useNavigate();
  const { notify } = useToast();

  const [categories, setCategories] = useState<ComplaintCategory[]>([]);
  const [locations, setLocations] = useState<CampusLocation[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  const [categoryId, setCategoryId] = useState('');
  const [locationId, setLocationId] = useState('');
  const [customLocationNote, setCustomLocationNote] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<ComplaintPriority>('medium');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [anonymityNoticeAccepted, setAnonymityNoticeAccepted] = useState(false);
  const [linkToAccountTracking, setLinkToAccountTracking] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);

  useEffect(() => {
    const supabase = getSupabaseClient();
    const loadMetadata = async () => {
      setLoadingMeta(true);
      try {
        const [catRes, locRes] = await Promise.all([
          supabase
            .from('complaint_categories')
            .select('*')
            .eq('is_active', true)
            .order('sort_order'),
          supabase.from('campus_locations').select('*').eq('is_active', true).order('name'),
        ]);
        if (catRes.data) {
          setCategories(catRes.data as ComplaintCategory[]);
          if (catRes.data[0] && !categoryId) {
            setCategoryId((catRes.data[0] as ComplaintCategory).id);
          }
        }
        if (locRes.data) {
          setLocations(locRes.data as CampusLocation[]);
        }
      } finally {
        setLoadingMeta(false);
      }
    };
    void loadMetadata();
  }, [categoryId]);

  const allowAnonymous = settings?.allow_anonymous_reporting ?? true;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    if (!user) return;

    const cleanTitle = sanitizePlainText(title);
    const cleanDescription = sanitizePlainText(description);
    const cleanLocationNote = sanitizePlainText(customLocationNote);

    const parsed = complaintSchema.safeParse({
      title: cleanTitle,
      description: cleanDescription,
      categoryId,
      locationId: locationId || undefined,
      customLocationNote: cleanLocationNote || undefined,
      priority,
      isAnonymous,
      anonymityNoticeAccepted,
      linkToAccountTracking,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    if (isAnonymous && !anonymityNoticeAccepted) {
      setFieldErrors({
        anonymityNoticeAccepted: 'Please acknowledge the anonymity scope and limits before submitting anonymously.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseClient();
      let complaintId = '';
      let referenceCode = '';
      let trackingToken: string | undefined;

      if (isAnonymous) {
        const data = await invokeEdgeFunction<{
          complaint_id: string;
          reference_code: string;
          tracking_token: string;
          error?: string;
        }>('submit-anonymous-complaint', {
          title: cleanTitle,
          description: cleanDescription,
          category_id: categoryId,
          location_id: locationId || null,
          custom_location_note: cleanLocationNote || null,
          priority,
          link_to_account_tracking: linkToAccountTracking,
        });

        complaintId = data.complaint_id;
        referenceCode = data.reference_code;
        trackingToken = data.tracking_token;
      } else {
        const { data: inserted, error } = await supabase
          .from('complaints')
          .insert({
            reporter_id: user.id,
            is_anonymous: false,
            category_id: categoryId,
            location_id: locationId || null,
            custom_location_note: cleanLocationNote || null,
            title: cleanTitle,
            description: cleanDescription,
            priority,
            status: 'submitted',
          })
          .select('id, reference_code')
          .single<{ id: string; reference_code: string }>();

        if (error || !inserted) throw error ?? new Error('Complaint creation failed.');
        complaintId = inserted.id;
        referenceCode = inserted.reference_code;
      }

      // Upload attachments (with EXIF stripped from images for privacy)
      for (const rawFile of files) {
        const cleanFile = await stripImageMetadata(rawFile);
        const safeName = sanitizeFilename(cleanFile.name);
        const folderOwner = isAnonymous ? 'anonymous' : user.id;
        const storagePath = `${user.id}/${complaintId}/${Date.now()}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from('complaint-attachments')
          .upload(storagePath, cleanFile, { contentType: cleanFile.type, upsert: false });

        if (uploadError) {
          notify(`Attachment "${rawFile.name}" upload failed: ${uploadError.message}`, 'error');
          continue;
        }

        await supabase.from('complaint_attachments').insert({
          complaint_id: complaintId,
          uploaded_by: folderOwner === 'anonymous' ? null : user.id,
          storage_bucket: 'complaint-attachments',
          storage_path: storagePath,
          file_name: safeName,
          mime_type: cleanFile.type,
          file_size_bytes: cleanFile.size,
          is_resolution_evidence: false,
        });
      }

      setReceipt({
        id: complaintId,
        referenceCode,
        isAnonymous,
        trackingToken,
      });
      notify(`Complaint ${referenceCode} submitted.`, 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="cf-card p-6 space-y-4 border-2 border-emerald-600/40">
          <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 aria-hidden="true" className="w-7 h-7" />
            <h1 className="text-xl font-extrabold">Complaint Submitted Successfully</h1>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[var(--cf-surface-muted)] text-sm">
            <div>
              <dt className="text-xs text-[var(--cf-text-muted)]">Unique Reference Code</dt>
              <dd className="font-mono font-bold text-base">{receipt.referenceCode}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--cf-text-muted)]">Mode</dt>
              <dd className="font-semibold">
                {receipt.isAnonymous ? 'Anonymous (identity hidden from staff)' : 'Standard (identified)'}
              </dd>
            </div>
          </dl>

          {receipt.trackingToken && (
            <div className="p-4 rounded-xl border border-amber-500/50 bg-amber-500/10 space-y-2 text-sm">
              <p className="font-bold">Save Your One-Time Anonymous Tracking Token</p>
              <p className="text-xs text-[var(--cf-text-muted)]">
                Store both the Reference Code and Tracking Token below safely. You can use them on the Issues page to
                check progress even without revealing your identity.
              </p>
              <code className="block p-2.5 rounded bg-[var(--cf-surface)] font-mono font-bold select-all border border-[var(--cf-border)]">
                {receipt.trackingToken}
              </code>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate(`/complaints/${receipt.id}`)}
              className="cf-btn cf-btn-primary"
            >
              View complaint details
            </button>
            <button
              type="button"
              onClick={() => {
                setReceipt(null);
                setTitle('');
                setDescription('');
                setFiles([]);
              }}
              className="cf-btn cf-btn-secondary"
            >
              Submit another issue
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Report a Campus Issue</h1>
        <p className="text-sm text-[var(--cf-text-muted)]">
          Submit maintenance, infrastructure, IT, safety, or campus support complaints with full status tracking.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="cf-card p-6" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Complaint Category" required error={fieldErrors.categoryId}>
            {(p) => (
              <select
                {...p}
                required
                disabled={loadingMeta}
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="cf-select"
              >
                {categories.length === 0 && <option value="">No active categories configured</option>}
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} (SLA: {cat.sla_hours}h)
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField label="Urgency / Priority" required error={fieldErrors.priority}>
            {(p) => (
              <select
                {...p}
                value={priority}
                onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
                className="cf-select"
              >
                <option value="low">Low — Routine upkeep</option>
                <option value="medium">Medium — Standard issue</option>
                <option value="high">High — Disrupts classes or labs</option>
                <option value="urgent">Urgent — Safety or critical outage</option>
              </select>
            )}
          </FormField>
        </div>

        <FormField label="Issue Title" required hint="Summarize the problem clearly (5–160 characters)." error={fieldErrors.title}>
          {(p) => (
            <input
              {...p}
              type="text"
              required
              minLength={5}
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="cf-input"
              placeholder="e.g., Projector power outlet sparking in Seminar Room"
            />
          )}
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            label="Campus Location"
            hint={locations.length === 0 ? 'Admins have not added campus locations yet; specify location below.' : undefined}
          >
            {(p) => (
              <select
                {...p}
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className="cf-select"
              >
                <option value="">Select location (or enter details)</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                    {loc.building ? ` — ${loc.building}` : ''}
                    {loc.room_number ? ` (${loc.room_number})` : ''}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField label="Specific Location / Room Note">
            {(p) => (
              <input
                {...p}
                type="text"
                maxLength={240}
                value={customLocationNote}
                onChange={(e) => setCustomLocationNote(e.target.value)}
                className="cf-input"
                placeholder="Floor, wing, room, or nearest landmark"
              />
            )}
          </FormField>
        </div>

        <FormField
          label="Detailed Description"
          required
          hint="Describe what happened, when it started, and any safety hazards."
          error={fieldErrors.description}
        >
          {(p) => (
            <textarea
              {...p}
              rows={5}
              required
              minLength={15}
              maxLength={4000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="cf-textarea"
            />
          )}
        </FormField>

        <FileUploadDropzone
          label="Supporting Images or Documents (Optional)"
          files={files}
          onChange={setFiles}
          allowedMimeTypes={settings?.allowed_mime_types}
          maxSizeMb={settings?.max_attachment_mb ?? 5}
          hint="Avoid uploading photos containing personal ID cards or faces if submitting anonymously."
        />

        {allowAnonymous && (
          <div className="mb-5 p-4 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-muted)]/60 space-y-3">
            <label className="flex items-center gap-3 cursor-pointer font-semibold text-sm">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="w-4 h-4"
              />
              <EyeOff aria-hidden="true" className="w-4 h-4 text-[var(--cf-brand)]" />
              <span>Submit as an Anonymous Report</span>
            </label>

            {isAnonymous && (
              <div className="space-y-3 text-xs border-t border-[var(--cf-border)] pt-3">
                <div className="flex items-start gap-2 text-amber-800 dark:text-amber-300">
                  <AlertTriangle aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold">Privacy Protection & Limits of Anonymity</p>
                    <ul className="list-disc pl-4 space-y-1">
                      <li>
                        Your name, email, and user ID are <strong>not stored</strong> on the complaint record and are
                        never shown to campus staff, faculty, or department administrators.
                      </li>
                      <li>
                        Image EXIF metadata (GPS/device info) is stripped before upload, though visual details in a photo
                        or text you write could still give context.
                      </li>
                      <li>
                        If you enable account tracking below, your user ID is stored in a restricted, RLS-isolated
                        audit table accessible only to your own tracking check or a Super Administrator during a
                        logged safety/abuse escalation. Disable account tracking for maximum separation and rely solely
                        on your one-time tracking token.
                      </li>
                    </ul>
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={linkToAccountTracking}
                    onChange={(e) => setLinkToAccountTracking(e.target.checked)}
                  />
                  <span>Keep private status tracking linked in my account (hidden from all staff & dept admins)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={anonymityNoticeAccepted}
                    onChange={(e) => setAnonymityNoticeAccepted(e.target.checked)}
                  />
                  <span>I understand the scope and limits of anonymous reporting.</span>
                </label>
                {fieldErrors.anonymityNoticeAccepted && (
                  <p className="text-[var(--cf-danger)] font-medium">{fieldErrors.anonymityNoticeAccepted}</p>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/complaints" className="text-sm text-[var(--cf-text-muted)] hover:underline">
            Cancel and return to issues
          </Link>
          <button type="submit" disabled={submitting} className="cf-btn cf-btn-primary">
            <Send aria-hidden="true" className="w-4 h-4" />
            <span>{submitting ? 'Submitting...' : 'Submit Complaint'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
