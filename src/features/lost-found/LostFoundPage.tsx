import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, PackagePlus, PackageSearch, Search, ShieldCheck } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getSupabaseClient } from '../../lib/supabase';
import { claimRequestSchema, lostFoundItemSchema } from '../../lib/validation';
import { sanitizeFilename, sanitizePlainText } from '../../lib/sanitize';
import { stripImageMetadata } from '../../lib/exif';
import { formatDateOnly } from '../../lib/format';
import { normalizeError } from '../../lib/errors';
import type { CampusLocation, ClaimRequest, FoundItem, LostItem } from '../../types/domain';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { FormField } from '../../components/ui/FormField';
import { FileUploadDropzone } from '../../components/ui/FileUploadDropzone';
import { EmptyState } from '../../components/ui/EmptyState';
import { useToast } from '../../components/ui/ToastRegion';

const ITEM_CATEGORIES = ['ID Card / Documents', 'Electronics', 'Books & Notes', 'Bags & Accessories', 'Keys', 'Other'];

export function LostFoundPage() {
  const { user, can } = useAuth();
  const { notify } = useToast();

  const [tab, setTab] = useState<'found' | 'lost' | 'claims'>('found');
  const [lostItems, setLostItems] = useState<LostItem[]>([]);
  const [foundItems, setFoundItems] = useState<FoundItem[]>([]);
  const [claims, setClaims] = useState<ClaimRequest[]>([]);
  const [locations, setLocations] = useState<CampusLocation[]>([]);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportType, setReportType] = useState<'lost' | 'found'>('lost');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(ITEM_CATEGORIES[0]!);
  const [locationId, setLocationId] = useState('');
  const [locationNote, setLocationNote] = useState('');
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [handoverDesk, setHandoverDesk] = useState('Campus Security / Student Support Desk');
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [claimTarget, setClaimTarget] = useState<{ type: 'found' | 'lost'; id: string; title: string } | null>(null);
  const [ownershipProof, setOwnershipProof] = useState('');

  const isModerator = can('lost_found:moderate');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const [lostRes, foundRes, claimRes, locRes] = await Promise.all([
        supabase.from('lost_items').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('found_items').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('claim_requests').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('campus_locations').select('*').eq('is_active', true).order('name'),
      ]);

      if (lostRes.data) setLostItems(lostRes.data as LostItem[]);
      if (foundRes.data) setFoundItems(foundRes.data as FoundItem[]);
      if (claimRes.data) setClaims(claimRes.data as ClaimRequest[]);
      if (locRes.data) setLocations(locRes.data as CampusLocation[]);

      // Resolve signed URLs for uploaded item images
      const paths = [
        ...((lostRes.data ?? []) as LostItem[]).map((i) => i.image_path),
        ...((foundRes.data ?? []) as FoundItem[]).map((i) => i.image_path),
      ].filter((p): p is string => Boolean(p));

      const urlMap: Record<string, string> = {};
      await Promise.all(
        paths.slice(0, 30).map(async (path) => {
          const { data } = await supabase.storage.from('lost-found-images').createSignedUrl(path, 300);
          if (data?.signedUrl) urlMap[path] = data.signedUrl;
        }),
      );
      setImageUrls(urlMap);
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleReportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const parsed = lostFoundItemSchema.safeParse({
      itemType: reportType,
      title: sanitizePlainText(title),
      description: sanitizePlainText(description),
      category,
      locationId: locationId || undefined,
      locationNote: sanitizePlainText(locationNote) || undefined,
      eventDate,
      handoverDesk: sanitizePlainText(handoverDesk) || undefined,
    });

    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Invalid input.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseClient();
      let imagePath: string | null = null;

      if (files[0]) {
        const cleanFile = await stripImageMetadata(files[0]);
        const path = `${user.id}/${Date.now()}-${sanitizeFilename(cleanFile.name)}`;
        const { error: upErr } = await supabase.storage
          .from('lost-found-images')
          .upload(path, cleanFile, { contentType: cleanFile.type });
        if (upErr) throw upErr;
        imagePath = path;
      }

      if (reportType === 'lost') {
        const { error } = await supabase.from('lost_items').insert({
          reporter_id: user.id,
          title: parsed.data.title,
          description: parsed.data.description,
          category: parsed.data.category,
          location_id: parsed.data.locationId || null,
          location_note: parsed.data.locationNote || null,
          lost_date: parsed.data.eventDate,
          image_path: imagePath,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.from('found_items').insert({
          finder_id: user.id,
          title: parsed.data.title,
          description: parsed.data.description,
          category: parsed.data.category,
          location_id: parsed.data.locationId || null,
          location_note: parsed.data.locationNote || null,
          found_date: parsed.data.eventDate,
          handover_desk: parsed.data.handoverDesk || 'Campus Security / Student Support Desk',
          image_path: imagePath,
        });
        if (error) throw error;
      }

      setReportOpen(false);
      setTitle('');
      setDescription('');
      setLocationNote('');
      setFiles([]);
      await loadData();
      notify(`${reportType === 'lost' ? 'Lost' : 'Found'} item posted.`, 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !claimTarget) return;

    const parsed = claimRequestSchema.safeParse({
      ownershipProof: sanitizePlainText(ownershipProof),
    });
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Provide ownership verification details.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from('claim_requests').insert({
        found_item_id: claimTarget.type === 'found' ? claimTarget.id : null,
        lost_item_id: claimTarget.type === 'lost' ? claimTarget.id : null,
        claimant_id: user.id,
        ownership_proof: parsed.data.ownershipProof,
      });
      if (error) throw error;

      setClaimTarget(null);
      setOwnershipProof('');
      await loadData();
      notify('Claim request submitted for ownership verification. Personal contact details remain protected.', 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleModerateClaim = async (claim: ClaimRequest, decision: 'verified' | 'rejected' | 'handed_over') => {
    try {
      const supabase = getSupabaseClient();
      const handoverCode =
        decision === 'verified' ? `HO-${Math.random().toString(36).slice(2, 8).toUpperCase()}` : claim.handover_code;

      const { error } = await supabase
        .from('claim_requests')
        .update({
          status: decision,
          reviewed_by: user?.id,
          handover_code: handoverCode,
          handed_over_at: decision === 'handed_over' ? new Date().toISOString() : null,
        })
        .eq('id', claim.id);
      if (error) throw error;

      if (claim.found_item_id) {
        await supabase
          .from('found_items')
          .update({ status: decision === 'handed_over' ? 'handed_over' : decision === 'verified' ? 'verified' : 'open' })
          .eq('id', claim.found_item_id);
      }
      if (claim.lost_item_id) {
        await supabase
          .from('lost_items')
          .update({ status: decision === 'handed_over' ? 'handed_over' : decision === 'verified' ? 'verified' : 'open' })
          .eq('id', claim.lost_item_id);
      }

      await supabase.from('notifications').insert({
        user_id: claim.claimant_id,
        title: `Lost & Found claim ${decision.replace('_', ' ')}`,
        body:
          decision === 'verified' && handoverCode
            ? `Ownership verified. Present handover code ${handoverCode} with your college ID at the support desk.`
            : `Your claim request status is now ${decision.replace('_', ' ')}.`,
        category: 'lost_found',
      });

      await loadData();
      notify(`Claim marked ${decision.replace('_', ' ')}.`, 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    }
  };

  const filterItem = (item: { title: string; description: string; category: string }) => {
    if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return item.title.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
    }
    return true;
  };

  const visibleFound = foundItems.filter(filterItem);
  const visibleLost = lostItems.filter(filterItem);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Campus Lost & Found</h1>
          <p className="text-sm text-[var(--cf-text-muted)]">
            Privacy-safe item recovery and verified handover workflow. Personal phone numbers and emails are never exposed publicly.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReportOpen(true)}
          className="cf-btn cf-btn-primary"
        >
          <PackagePlus aria-hidden="true" className="w-4 h-4" />
          <span>Report Lost / Found Item</span>
        </button>
      </div>

      <div role="tablist" aria-label="Lost and Found sections" className="flex flex-wrap gap-2">
        {(
          [
            { key: 'found', label: `Found Items (${foundItems.length})` },
            { key: 'lost', label: `Lost Reports (${lostItems.length})` },
            { key: 'claims', label: `Claims & Handovers (${claims.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`cf-btn ${tab === t.key ? 'cf-btn-primary' : 'cf-btn-secondary'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab !== 'claims' && (
        <search className="cf-card p-4">
          <form onSubmit={(e) => e.preventDefault()} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 relative">
              <label htmlFor="lf-search" className="visually-hidden">
                Search items
              </label>
              <Search
                aria-hidden="true"
                className="w-4 h-4 absolute inset-inline-start-3.5 top-1/2 -translate-y-1/2 text-[var(--cf-text-muted)]"
              />
              <input
                id="lf-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search item title or description..."
                className="cf-input pl-10"
              />
            </div>
            <div>
              <label htmlFor="lf-cat" className="visually-hidden">
                Category filter
              </label>
              <select
                id="lf-cat"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="cf-select"
              >
                <option value="all">All Categories</option>
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </form>
        </search>
      )}

      {loading ? (
        <div className="cf-card p-8 text-center text-sm text-[var(--cf-text-muted)]">Loading Lost & Found records...</div>
      ) : tab === 'found' ? (
        visibleFound.length === 0 ? (
          <EmptyState icon={PackageSearch} title="No found items listed" description="Found items reported by students, faculty, or staff appear here." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleFound.map((item) => (
              <article key={item.id} className="cf-card overflow-hidden flex flex-col">
                {item.image_path && imageUrls[item.image_path] && (
                  <img
                    src={imageUrls[item.image_path]}
                    alt={item.title}
                    className="w-full h-44 object-cover border-b border-[var(--cf-border)]"
                  />
                )}
                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--cf-text-muted)]">{item.category}</span>
                    <StatusBadge value={item.status} />
                  </div>
                  <h2 className="text-base font-bold">{item.title}</h2>
                  <p className="text-sm text-[var(--cf-text-muted)] line-clamp-3">{item.description}</p>
                  <p className="text-xs text-[var(--cf-text-muted)] mt-auto pt-2">
                    Found: {formatDateOnly(item.found_date)} • Desk: {item.handover_desk}
                  </p>
                  {item.status === 'open' && item.finder_id !== user?.id && (
                    <button
                      type="button"
                      onClick={() => setClaimTarget({ type: 'found', id: item.id, title: item.title })}
                      className="cf-btn cf-btn-primary w-full mt-2"
                    >
                      Submit Ownership Claim
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )
      ) : tab === 'lost' ? (
        visibleLost.length === 0 ? (
          <EmptyState icon={PackageSearch} title="No lost item reports" description="Report a misplaced campus item so finders or security can match it." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleLost.map((item) => (
              <article key={item.id} className="cf-card overflow-hidden flex flex-col">
                {item.image_path && imageUrls[item.image_path] && (
                  <img
                    src={imageUrls[item.image_path]}
                    alt={item.title}
                    className="w-full h-44 object-cover border-b border-[var(--cf-border)]"
                  />
                )}
                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--cf-text-muted)]">{item.category}</span>
                    <StatusBadge value={item.status} />
                  </div>
                  <h2 className="text-base font-bold">{item.title}</h2>
                  <p className="text-sm text-[var(--cf-text-muted)] line-clamp-3">{item.description}</p>
                  <p className="text-xs text-[var(--cf-text-muted)] mt-auto pt-2">
                    Lost: {formatDateOnly(item.lost_date)} {item.location_note ? `• ${item.location_note}` : ''}
                  </p>
                  {item.status === 'open' && item.reporter_id !== user?.id && (
                    <button
                      type="button"
                      onClick={() => setClaimTarget({ type: 'lost', id: item.id, title: item.title })}
                      className="cf-btn cf-btn-secondary w-full mt-2"
                    >
                      Report Item Found / Match
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )
      ) : claims.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No claim requests" description="Your submitted claims and moderator handover tasks appear here." />
      ) : (
        <div className="space-y-3">
          {claims.map((claim) => (
            <div key={claim.id} className="cf-card p-4 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2">
                  <StatusBadge value={claim.status} />
                  <span className="text-xs text-[var(--cf-text-muted)]">{formatDateOnly(claim.created_at)}</span>
                </div>
                <p className="text-sm font-medium">{claim.ownership_proof}</p>
                {claim.handover_code && (
                  <p className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    Handover Code: {claim.handover_code}
                  </p>
                )}
              </div>
              {isModerator && (
                <div className="flex flex-wrap gap-2">
                  {claim.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleModerateClaim(claim, 'verified')}
                        className="cf-btn cf-btn-primary text-xs"
                      >
                        <CheckCircle2 aria-hidden="true" className="w-4 h-4" />
                        <span>Verify Ownership</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleModerateClaim(claim, 'rejected')}
                        className="cf-btn cf-btn-danger text-xs"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {claim.status === 'verified' && (
                    <button
                      type="button"
                      onClick={() => handleModerateClaim(claim, 'handed_over')}
                      className="cf-btn cf-btn-primary text-xs"
                    >
                      Confirm Handover
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ModalDialog open={reportOpen} onClose={() => setReportOpen(false)} title="Report Lost or Found Item">
        <form onSubmit={handleReportSubmit}>
          <fieldset className="mb-4 flex gap-3">
            <legend className="text-sm font-semibold mb-1">Report Type</legend>
            {(['lost', 'found'] as const).map((t) => (
              <label key={t} className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input type="radio" name="lfType" checked={reportType === t} onChange={() => setReportType(t)} />
                <span className="capitalize">{t} Item</span>
              </label>
            ))}
          </fieldset>

          <FormField label="Item Title" required>
            {(p) => (
              <input
                {...p}
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="cf-input"
              />
            )}
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Category" required>
              {(p) => (
                <select {...p} value={category} onChange={(e) => setCategory(e.target.value)} className="cf-select">
                  {ITEM_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField label={reportType === 'lost' ? 'Date Lost' : 'Date Found'} required>
              {(p) => (
                <input
                  {...p}
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="cf-input"
                />
              )}
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Campus Location">
              {(p) => (
                <select {...p} value={locationId} onChange={(e) => setLocationId(e.target.value)} className="cf-select">
                  <option value="">Select location</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField label="Location Note">
              {(p) => (
                <input
                  {...p}
                  type="text"
                  value={locationNote}
                  onChange={(e) => setLocationNote(e.target.value)}
                  className="cf-input"
                />
              )}
            </FormField>
          </div>

          {reportType === 'found' && (
            <FormField label="Safe Handover Desk">
              {(p) => (
                <input
                  {...p}
                  type="text"
                  value={handoverDesk}
                  onChange={(e) => setHandoverDesk(e.target.value)}
                  className="cf-input"
                />
              )}
            </FormField>
          )}

          <FormField label="Description" required hint="Do not include personal phone numbers or private IDs publicly.">
            {(p) => (
              <textarea
                {...p}
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="cf-textarea"
              />
            )}
          </FormField>

          <FileUploadDropzone
            label="Item Image (Optional)"
            files={files}
            onChange={setFiles}
            allowedMimeTypes={['image/jpeg', 'image/png', 'image/webp']}
            maxFiles={1}
          />

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReportOpen(false)} className="cf-btn cf-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="cf-btn cf-btn-primary">
              {submitting ? 'Submitting...' : 'Post Item'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(claimTarget)}
        onClose={() => setClaimTarget(null)}
        title={claimTarget ? `Ownership Verification: ${claimTarget.title}` : 'Claim Item'}
      >
        <form onSubmit={handleClaimSubmit}>
          <p className="text-xs text-[var(--cf-text-muted)] mb-3">
            Your claim proof is reviewed only by authorized moderators and the item reporter. No personal contact info is
            published.
          </p>
          <FormField label="Proof of Ownership / Verification Details" required>
            {(p) => (
              <textarea
                {...p}
                rows={4}
                required
                minLength={10}
                value={ownershipProof}
                onChange={(e) => setOwnershipProof(e.target.value)}
                className="cf-textarea"
                placeholder="Describe unique marks, contents, serial number, or exact time/place..."
              />
            )}
          </FormField>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setClaimTarget(null)} className="cf-btn cf-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="cf-btn cf-btn-primary">
              Submit Claim
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
