import { motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  MapPin,
  PackageSearch,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ClaimBadge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { GlassBackground } from '../components/ui/GlassBackground';
import { GlassCard } from '../components/ui/GlassCard';
import { ImageUploadPreview } from '../components/ui/ImageUploadPreview';
import { ModalDialog } from '../components/ui/ModalDialog';
import { useApp } from '../context/AppContext';
import { BUILDINGS } from '../data/seed';
import type { ContactPreference, LostFoundCategory, LostFoundKind } from '../types';
import { formatDate } from '../utils/format';
import { findMatchSuggestions } from '../utils/matching';

const CATEGORIES: ('All' | LostFoundCategory)[] = [
  'All',
  'Electronics',
  'ID & Keys',
  'Bags & Accessories',
  'Books & Notes',
  'Bottles & Gear',
  'Jewelry & Watches',
  'Other',
];

export function LostFoundPage() {
  const {
    lostFoundItems,
    createLostFoundItem,
    submitClaim,
    reviewClaim,
    role,
    user,
    focusedEntityId,
    clearFocusedEntity,
  } = useApp();

  const [tab, setTab] = useState<'all' | LostFoundKind>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | LostFoundCategory>('All');
  const [search, setSearch] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  // Claim form state
  const [claimAnswer, setClaimAnswer] = useState('');
  const [claimNote, setClaimNote] = useState('');

  // Report modal state
  const [kind, setKind] = useState<LostFoundKind>('lost');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<LostFoundCategory>('Electronics');
  const [building, setBuilding] = useState<string>(BUILDINGS[0]?.name ?? 'A-Block Engineering');
  const [spot, setSpot] = useState('');
  const [dateOccurred, setDateOccurred] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [contactPreference, setContactPreference] = useState<ContactPreference>('Campus Email');
  const [contactValue, setContactValue] = useState(user.email || 'Campus Security Desk');
  const [verificationQuestion, setVerificationQuestion] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [tagsInput, setTagsInput] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [submittingClaim, setSubmittingClaim] = useState(false);

  useEffect(() => {
    if (focusedEntityId && lostFoundItems.some((item) => item.id === focusedEntityId)) {
      setSelectedItemId(focusedEntityId);
      clearFocusedEntity();
    }
  }, [clearFocusedEntity, focusedEntityId, lostFoundItems]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lostFoundItems.filter((item) => {
      if (tab !== 'all' && item.kind !== tab) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.building.toLowerCase().includes(q) ||
        item.spot.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [categoryFilter, lostFoundItems, search, tab]);

  const selectedItem = selectedItemId
    ? lostFoundItems.find((i) => i.id === selectedItemId) ?? null
    : null;

  const suggestions = useMemo(
    () => (selectedItem ? findMatchSuggestions(selectedItem, lostFoundItems) : []),
    [lostFoundItems, selectedItem],
  );

  const canApproveClaims =
    selectedItem !== null && (role === 'faculty' || selectedItem.postedById === user.id);

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !verificationQuestion.trim()) return;
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    setSubmittingReport(true);
    const created = await createLostFoundItem({
        kind,
        title,
        description,
        category,
        building,
        spot: spot.trim() || 'Main Lobby',
        dateOccurred,
        contactPreference,
        contactValue: contactValue.trim(),
        verificationQuestion,
        imageDataUrl,
        tags,
      }).finally(() => setSubmittingReport(false));
    if (!created) return;
    setReportOpen(false);
    setTitle('');
    setSpot('');
    setDescription('');
    setVerificationQuestion('');
    setImageDataUrl(null);
    setTagsInput('');
    setSelectedItemId(created.id);
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !claimAnswer.trim()) return;
    setSubmittingClaim(true);
    try {
      if (await submitClaim(selectedItem.id, claimAnswer, claimNote)) {
        setClaimAnswer('');
        setClaimNote('');
      }
    } finally {
      setSubmittingClaim(false);
    }
  };

  return (
    <div className="space-y-6">
      <GlassBackground variant="lost-found" opacity={0.8} blurPx={2} />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-fuchsia-300 [html[data-theme=light]_&]:text-fuchsia-700">
            Public Campus Gallery · Open to Guests
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Lost & Found Hub
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Browse verified items with smart match suggestions and secure question-based claims.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReportOpen(true)}
          className="btn-glow-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" />
          Report Lost / Found
        </button>
      </div>

      {/* Tabs + Search + Category Filter */}
      <GlassCard className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Lost / Found / All Tabs */}
          <div
            role="tablist"
            aria-label="Lost and Found filter tabs"
            className="glass-subtle inline-flex rounded-xl p-1"
          >
            {(['all', 'lost', 'found'] as const).map((key) => {
              const active = tab === key;
              const label = key === 'all' ? 'All Items' : key === 'lost' ? 'Lost' : 'Found';
              const count =
                key === 'all'
                  ? lostFoundItems.length
                  : lostFoundItems.filter((i) => i.kind === key).length;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(key)}
                  className={`relative rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="lf-tab-glow"
                      className={`absolute inset-0 -z-10 rounded-lg border ${
                        key === 'lost'
                          ? 'border-fuchsia-400/50 bg-fuchsia-500/22'
                          : key === 'found'
                            ? 'border-emerald-400/50 bg-emerald-500/20'
                            : 'border-cyan-400/45 bg-cyan-500/20'
                      }`}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  {label} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative flex-1 md:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items, locations, tags..."
              aria-label="Search lost and found items"
              className="glass-input w-full rounded-xl py-2 pl-10 pr-4 text-sm"
            />
          </div>
        </div>

        {/* Category Chips */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                categoryFilter === cat
                  ? 'border-fuchsia-400 bg-fuchsia-500/20 text-[var(--text-primary)] shadow-glow-magenta'
                  : 'border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--glass-border-strong)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Gallery Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<PackageSearch className="h-6 w-6" />}
          title="No items match your filters"
          description="Try broadening your search or post a new Lost or Found report."
          action={
            <button
              type="button"
              onClick={() => {
                setTab('all');
                setCategoryFilter('All');
                setSearch('');
              }}
              className="rounded-xl border border-fuchsia-400/45 bg-fuchsia-500/15 px-4 py-2 text-xs font-semibold text-fuchsia-200"
            >
              Reset Gallery
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item, idx) => {
            const matchCount = findMatchSuggestions(item, lostFoundItems).length;
            return (
              <GlassCard
                key={item.id}
                interactive
                sheen
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.04, 0.25) }}
                onClick={() => setSelectedItemId(item.id)}
                className="group flex cursor-pointer flex-col overflow-hidden"
              >
                <div className="relative h-40 w-full overflow-hidden border-b border-[var(--glass-border)] bg-slate-950/40">
                  {item.imageDataUrl ? (
                    <img
                      src={item.imageDataUrl}
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-indigo-950 via-purple-900/60 to-cyan-950">
                      <PackageSearch className="h-10 w-10 text-white/40" />
                    </div>
                  )}

                  <span
                    className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider backdrop-blur-md ${
                      item.resolved
                        ? 'border-emerald-400/60 bg-emerald-950/75 text-emerald-300'
                        : item.kind === 'lost'
                          ? 'border-fuchsia-400/60 bg-fuchsia-950/75 text-fuchsia-200'
                          : 'border-cyan-400/60 bg-cyan-950/75 text-cyan-200'
                    }`}
                  >
                    {item.resolved ? 'Returned' : item.kind}
                  </span>

                  {!item.resolved && matchCount > 0 && (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-amber-300/50 bg-slate-950/75 px-2 py-0.5 text-[10px] font-semibold text-amber-200 backdrop-blur-md">
                      <Sparkles className="h-3 w-3" />
                      {matchCount} match
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent-cyan)]">
                    {item.category}
                  </p>
                  <h2 className="mt-1 line-clamp-2 text-sm font-bold text-[var(--text-primary)]">
                    {item.title}
                  </h2>

                  <div className="mt-3 space-y-1 text-xs text-[var(--text-muted)]">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-fuchsia-400" />
                      <span className="truncate">
                        {item.building} · {item.spot}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                      {formatDate(item.dateOccurred)}
                    </p>
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-[var(--glass-border)] pt-3 text-[11px] font-medium">
                    <span className="text-[var(--text-muted)]">{item.id}</span>
                    <span className="text-[var(--accent-cyan)]">
                      {item.claims.length > 0 ? `${item.claims.length} claim(s)` : 'Inspect →'}
                    </span>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Item Detail, Smart Matches & Claim Workflow Modal */}
      <ModalDialog
        open={Boolean(selectedItem)}
        onClose={() => {
          setSelectedItemId(null);
          setClaimAnswer('');
          setClaimNote('');
        }}
        title={selectedItem ? `${selectedItem.id} · ${selectedItem.title}` : 'Item Details'}
        subtitle={selectedItem ? `${selectedItem.kind.toUpperCase()} · ${selectedItem.building} (${selectedItem.spot})` : undefined}
        size="wide"
      >
        {selectedItem && (
          <div className="grid gap-6 lg:grid-cols-5">
            {/* Left Info */}
            <div className="space-y-4 lg:col-span-3">
              {selectedItem.imageDataUrl && (
                <img
                  src={selectedItem.imageDataUrl}
                  alt={selectedItem.title}
                  className="h-52 w-full rounded-2xl border border-[var(--glass-border)] object-cover"
                />
              )}

              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {selectedItem.description}
              </p>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="glass-subtle rounded-xl p-3">
                  <p className="text-[var(--text-muted)]">Date {selectedItem.kind}</p>
                  <p className="mt-0.5 font-semibold text-[var(--text-primary)]">
                    {formatDate(selectedItem.dateOccurred)}
                  </p>
                </div>
                <div className="glass-subtle rounded-xl p-3">
                  <p className="text-[var(--text-muted)]">Contact ({selectedItem.contactPreference})</p>
                  <p className="mt-0.5 truncate font-semibold text-[var(--text-primary)]">
                    {selectedItem.contactValue}
                  </p>
                </div>
              </div>

              {/* Smart Match Suggestions */}
              {suggestions.length > 0 && (
                <div className="space-y-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-200 [html[data-theme=light]_&]:text-amber-800">
                    <Sparkles className="h-3.5 w-3.5" />
                    Smart Match Suggestions ({suggestions.length})
                  </div>
                  <div className="space-y-2">
                    {suggestions.map(({ item: match, score, reasons }) => (
                      <button
                        key={match.id}
                        type="button"
                        onClick={() => setSelectedItemId(match.id)}
                        className="flex w-full items-start justify-between gap-3 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] p-3 text-left transition hover:border-amber-300/60"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                            {match.id} · {match.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            {reasons.join(' · ')}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-emerald-400/40 bg-emerald-500/18 px-2 py-0.5 text-[11px] font-bold text-emerald-300 [html[data-theme=light]_&]:text-emerald-800">
                          {score}%
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Claim Verification & Approval */}
            <div className="space-y-4 lg:col-span-2">
              {!selectedItem.resolved && (
                <form
                  onSubmit={handleClaimSubmit}
                  className="space-y-3 rounded-2xl border border-cyan-400/35 bg-cyan-500/10 p-4"
                >
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-cyan)]">
                    <ShieldCheck className="h-4 w-4" />
                    Claim Verification
                  </div>
                  <p className="text-xs font-medium text-[var(--text-primary)]">
                    {selectedItem.verificationQuestion}
                  </p>
                  <textarea
                    rows={3}
                    required
                    value={claimAnswer}
                    onChange={(e) => setClaimAnswer(e.target.value)}
                    placeholder="Enter your verification answer..."
                    className="glass-input w-full resize-none rounded-xl px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={claimNote}
                    onChange={(e) => setClaimNote(e.target.value)}
                    placeholder="Optional pickup note or contact..."
                    className="glass-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={submittingClaim}
                    className="btn-glow-primary w-full rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60"
                  >
                    {submittingClaim ? 'Submitting…' : 'Submit Verification Claim'}
                  </button>
                </form>
              )}

              {/* Claims History & Approval Controls */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Submitted Claims ({selectedItem.claims.length})
                </h3>
                {selectedItem.claims.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[var(--glass-border)] py-5 text-center text-xs text-[var(--text-muted)]">
                    No claims submitted yet.
                  </p>
                ) : (
                  selectedItem.claims.map((claim) => (
                    <div
                      key={claim.id}
                      className="glass-subtle space-y-2 rounded-2xl p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {claim.claimantName}
                        </span>
                        <ClaimBadge status={claim.status} />
                      </div>
                      <p className="text-[var(--text-secondary)]">“{claim.answer}”</p>
                      {claim.note && (
                        <p className="text-[11px] text-[var(--text-muted)]">Note: {claim.note}</p>
                      )}
                      {canApproveClaims && claim.status === 'Pending' && (
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => reviewClaim(selectedItem.id, claim.id, 'Approved')}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/18 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/30 [html[data-theme=light]_&]:text-emerald-800"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => reviewClaim(selectedItem.id, claim.id, 'Rejected')}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/30 [html[data-theme=light]_&]:text-rose-800"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Report Lost / Found Item Modal */}
      <ModalDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report Lost or Found Item"
        subtitle="Provide clear details and a verification question to prevent false claims."
        size="wide"
      >
        <form onSubmit={handleReportSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            {(['lost', 'found'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`rounded-xl border px-4 py-2.5 text-sm font-semibold capitalize transition ${
                  kind === k
                    ? k === 'lost'
                      ? 'border-fuchsia-400 bg-fuchsia-500/20 text-[var(--text-primary)]'
                      : 'border-cyan-400 bg-cyan-500/20 text-[var(--text-primary)]'
                    : 'border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {k === 'lost' ? 'I Lost Something' : 'I Found Something'}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Item Name
              </span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Space Gray AirPods Pro Case"
                className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Category
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as LostFoundCategory)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Date {kind}
              </span>
              <input
                type="date"
                value={dateOccurred}
                onChange={(e) => setDateOccurred(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Building
              </span>
              <select
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {BUILDINGS.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Specific Spot
              </span>
              <input
                type="text"
                value={spot}
                onChange={(e) => setSpot(e.target.value)}
                placeholder="e.g., Reading Atrium table #4"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Description
            </span>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Color, brand, distinct scratches, or where it is currently stored..."
              className="glass-input w-full resize-none rounded-xl px-4 py-2.5 text-sm"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Contact Preference
              </span>
              <select
                value={contactPreference}
                onChange={(e) => setContactPreference(e.target.value as ContactPreference)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="Campus Email">Campus Email</option>
                <option value="Phone / WhatsApp">Phone / WhatsApp</option>
                <option value="Campus Security Desk">Campus Security Desk</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Contact Detail
              </span>
              <input
                type="text"
                required
                value={contactValue}
                onChange={(e) => setContactValue(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Verification Question (Required)
            </span>
            <input
              type="text"
              required
              value={verificationQuestion}
              onChange={(e) => setVerificationQuestion(e.target.value)}
              placeholder="e.g., What wallpaper or sticker is inside the case lid?"
              className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Keywords / Tags (comma-separated)
            </span>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="apple, black, charger, library"
              className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
            />
          </label>

          <ImageUploadPreview
            value={imageDataUrl}
            onChange={setImageDataUrl}
            label="Item Photo (optional)"
          />

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="rounded-xl border border-[var(--glass-border)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingReport}
              className="btn-glow-primary rounded-xl px-5 py-2 text-xs font-semibold disabled:opacity-60"
            >
              {submittingReport ? 'Publishing…' : 'Publish to Gallery'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
