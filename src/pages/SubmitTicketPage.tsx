import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  EyeOff,
  FilePlus2,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { PriorityBadge, StatusBadge } from '../components/ui/Badge';
import { GlassBackground } from '../components/ui/GlassBackground';
import { GlassCard } from '../components/ui/GlassCard';
import { ImageUploadPreview } from '../components/ui/ImageUploadPreview';
import { useApp } from '../context/AppContext';
import { BUILDINGS, TICKET_CATEGORIES, TICKET_PRIORITIES } from '../data/seed';
import type { TicketCategory, TicketPriority } from '../types';
import { slaHoursForPriority } from '../utils/format';

export function SubmitTicketPage() {
  const { createTicket, navigate, focusedEntityId, clearFocusedEntity, role } = useApp();

  const initialCat = useMemo<TicketCategory>(() => {
    if (focusedEntityId && TICKET_CATEGORIES.includes(focusedEntityId as TicketCategory)) {
      return focusedEntityId as TicketCategory;
    }
    return 'Wi-Fi / IT';
  }, [focusedEntityId]);

  const [category, setCategory] = useState<TicketCategory>(initialCat);
  const [title, setTitle] = useState('');
  const [building, setBuilding] = useState<string>(BUILDINGS[0]?.name ?? 'A-Block Engineering');
  const [room, setRoom] = useState<string>(BUILDINGS[0]?.rooms[0] ?? 'A-101');
  const [priority, setPriority] = useState<TicketPriority>('Medium');
  const [description, setDescription] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (focusedEntityId && TICKET_CATEGORIES.includes(focusedEntityId as TicketCategory)) {
      setCategory(focusedEntityId as TicketCategory);
      clearFocusedEntity();
    }
  }, [clearFocusedEntity, focusedEntityId]);

  const selectedBuildingInfo = BUILDINGS.find((b) => b.name === building) ?? BUILDINGS[0];

  const handleBuildingChange = (nextBuilding: string) => {
    setBuilding(nextBuilding);
    const info = BUILDINGS.find((b) => b.name === nextBuilding);
    if (info && info.rooms[0]) {
      setRoom(info.rooms[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 5) {
      setError('Please enter a short descriptive title (at least 5 characters).');
      return;
    }
    if (description.trim().length < 15) {
      setError('Please describe the issue in at least 15 characters so staff can act fast.');
      return;
    }

    setSubmitting(true);
    try {
      const ticket = await createTicket({
        title,
        description,
        category,
        building,
        room,
        priority,
        anonymous,
        photoDataUrl,
      });
      if (ticket) {
        navigate(role === 'faculty' ? 'ticket-triage' : 'my-tickets', ticket.id);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <GlassBackground variant="student" opacity={0.74} blurPx={3} />

      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-cyan)]">
          Maintenance & Campus Issue Report
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Submit a New Ticket
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Tickets are instantly routed with SLA countdown targets based on your chosen priority.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Form */}
        <GlassCard className="p-5 sm:p-7 lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Category Pills */}
            <fieldset>
              <legend className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Issue Category
              </legend>
              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {TICKET_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/20 text-[var(--text-primary)] shadow-glow-cyan'
                          : 'border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--glass-border-strong)]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Title */}
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Issue Title
              </span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Overhead AC leaking above row 2 in Lab B-201"
                className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </label>

            {/* Building & Room Selector */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Building
                </span>
                <select
                  value={building}
                  onChange={(e) => handleBuildingChange(e.target.value)}
                  className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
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
                  Room / Area
                </span>
                <select
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                >
                  {(selectedBuildingInfo?.rooms ?? []).map((rm) => (
                    <option key={rm} value={rm}>
                      {rm}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Priority Cards */}
            <fieldset>
              <legend className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Priority & SLA Target
              </legend>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {TICKET_PRIORITIES.map((lvl) => {
                  const active = priority === lvl;
                  const hrs = slaHoursForPriority(lvl);
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setPriority(lvl)}
                      className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                        active
                          ? lvl === 'Critical'
                            ? 'border-rose-400 bg-rose-500/18 text-[var(--text-primary)]'
                            : 'border-violet-400 bg-violet-500/18 text-[var(--text-primary)] shadow-glow-violet'
                          : 'border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--glass-border-strong)]'
                      }`}
                    >
                      <span className="text-xs font-bold">{lvl}</span>
                      <span className="text-[11px] text-[var(--text-muted)]">{hrs}h SLA</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Description */}
            <label className="block space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Detailed Description
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {description.length}/600
                </span>
              </div>
              <textarea
                rows={4}
                maxLength={600}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Share exact symptoms, safety risks, or when the issue started..."
                className="glass-input w-full resize-none rounded-xl px-4 py-3 text-sm"
              />
            </label>

            {/* Photo Upload Preview */}
            <ImageUploadPreview value={photoDataUrl} onChange={setPhotoDataUrl} />

            {/* Anonymous Toggle */}
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] p-4 transition hover:border-[var(--glass-border-strong)]">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border)] bg-white/5 text-fuchsia-300">
                  <EyeOff className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Submit Anonymously
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Hide your name and email from public ticket views and triage tables.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
                className="h-5 w-5 accent-cyan-400"
              />
            </label>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-xs font-medium text-rose-200 [html[data-theme=light]_&]:text-rose-800">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('student-dashboard')}
                className="rounded-xl border border-[var(--glass-border)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition hover:border-[var(--glass-border-strong)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-glow-primary inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold"
              >
                <FilePlus2 className="h-4 w-4" />
                {submitting ? 'Saving ticket…' : 'Submit Ticket'}
              </button>
            </div>
          </form>
        </GlassCard>

        {/* Live Glossy Ticket Preview */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4 lg:sticky lg:top-24 lg:h-fit"
        >
          <GlassCard variant="strong" className="p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
              <Sparkles className="h-3.5 w-3.5" />
              Live Ticket Preview
            </div>

            <div className="mt-4 space-y-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status="Open" />
                <PriorityBadge priority={priority} />
                <span className="text-[11px] font-medium text-[var(--text-muted)]">{category}</span>
              </div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {title.trim() || 'Your issue title appears here'}
              </h2>
              <p className="line-clamp-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                {description.trim() ||
                  'Add details about the problem so the right maintenance specialist arrives prepared.'}
              </p>
              {photoDataUrl && (
                <img
                  src={photoDataUrl}
                  alt="Ticket preview attachment"
                  className="h-28 w-full rounded-xl object-cover"
                />
              )}
              <div className="flex items-center justify-between border-t border-[var(--glass-border)] pt-3 text-[11px] text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" /> {room}
                </span>
                <span>{anonymous ? 'Anonymous' : 'Named Report'}</span>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-emerald-200 [html[data-theme=light]_&]:text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Target response SLA: <strong>{slaHoursForPriority(priority)} hours</strong> from
                submission.
              </span>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}
