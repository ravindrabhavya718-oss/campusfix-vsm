import { Building2, Clock, Lock, MessageSquare, Send, Shield, User } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { STAFF_MEMBERS, TICKET_PRIORITIES } from '../../data/seed';
import type { Ticket, TicketPriority, TicketStatus } from '../../types';
import { formatDateTime, formatRelativeTime, getSlaStatus } from '../../utils/format';
import { PriorityBadge, SlaBadge, StatusBadge } from '../ui/Badge';
import { ModalDialog } from '../ui/ModalDialog';
import { ProgressStepper } from '../ui/ProgressStepper';

interface TicketDetailDrawerProps {
  ticket: Ticket | null;
  onClose: () => void;
  triageMode?: boolean;
}

const STATUS_OPTIONS: TicketStatus[] = ['Open', 'In Progress', 'Resolved', 'Closed'];

export function TicketDetailDrawer({
  ticket,
  onClose,
  triageMode = false,
}: TicketDetailDrawerProps) {
  const { updateTicket, addTicketComment, role } = useApp();
  const [tab, setTab] = useState<'public' | 'internal' | 'timeline'>('public');
  const [draft, setDraft] = useState('');

  if (!ticket) {
    return (
      <ModalDialog open={false} onClose={onClose} title="Ticket Details" size="drawer">
        <div />
      </ModalDialog>
    );
  }

  const sla = getSlaStatus(ticket);
  const canTriage = triageMode || role === 'faculty';
  const assignedStaff = STAFF_MEMBERS.find((s) => s.id === ticket.assignedToId);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    if (await addTicketComment(ticket.id, draft, tab === 'internal')) {
      setDraft('');
    }
  };

  return (
    <ModalDialog
      open={Boolean(ticket)}
      onClose={onClose}
      title={`${ticket.id} · ${ticket.category}`}
      subtitle={`${ticket.building} — ${ticket.room}`}
      size="drawer"
    >
      <div className="space-y-5">
        {/* Badges & Headline */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            <SlaBadge health={sla.health} label={sla.label} />
          </div>
          <h2 className="mt-3 text-lg font-bold leading-snug text-[var(--text-primary)]">
            {ticket.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {ticket.description}
          </p>
        </div>

        {/* Stepper */}
        <div className="glass-subtle rounded-2xl p-4">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Resolution Progress
          </p>
          <ProgressStepper status={ticket.status} />
        </div>

        {/* Photo Attachment */}
        {ticket.photoDataUrl && (
          <div className="overflow-hidden rounded-2xl border border-[var(--glass-border)]">
            <img
              src={ticket.photoDataUrl}
              alt={`Attachment for ${ticket.id}`}
              className="h-44 w-full object-cover"
            />
          </div>
        )}

        {/* Faculty Triage Controls */}
        {canTriage && (
          <div className="space-y-3 rounded-2xl border border-violet-400/30 bg-violet-500/10 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-300 [html[data-theme=light]_&]:text-violet-700">
              <Shield className="h-3.5 w-3.5" />
              Faculty Triage Controls
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">Status</span>
                <select
                  value={ticket.status}
                  onChange={(e) =>
                    updateTicket(
                      ticket.id,
                      { status: e.target.value as TicketStatus },
                      `Status changed to ${e.target.value}`,
                    )
                  }
                  className="glass-input w-full rounded-xl px-3 py-2 text-xs font-medium"
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Priority Override
                </span>
                <select
                  value={ticket.priority}
                  onChange={(e) =>
                    updateTicket(
                      ticket.id,
                      { priority: e.target.value as TicketPriority },
                      `Priority overridden to ${e.target.value}`,
                    )
                  }
                  className="glass-input w-full rounded-xl px-3 py-2 text-xs font-medium"
                >
                  {TICKET_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                Assigned Staff Member
              </span>
              <select
                value={ticket.assignedToId ?? ''}
                onChange={(e) => {
                  const id = e.target.value || null;
                  const staffName = STAFF_MEMBERS.find((s) => s.id === id)?.name ?? 'Unassigned';
                  void updateTicket(ticket.id, { assignedToId: id }, `Assigned to ${staffName}`);
                }}
                className="glass-input w-full rounded-xl px-3 py-2 text-xs font-medium"
              >
                <option value="">Unassigned</option>
                {STAFF_MEMBERS.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} — {member.specialty}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {/* Metadata Grid */}
        <dl className="grid grid-cols-2 gap-3 text-xs">
          <div className="glass-subtle rounded-xl p-3">
            <dt className="flex items-center gap-1.5 text-[var(--text-muted)]">
              <User className="h-3.5 w-3.5" /> Reporter
            </dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {ticket.anonymous ? 'Anonymous' : ticket.reporterName}
            </dd>
          </div>
          <div className="glass-subtle rounded-xl p-3">
            <dt className="flex items-center gap-1.5 text-[var(--text-muted)]">
              <Building2 className="h-3.5 w-3.5" /> Location
            </dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">{ticket.room}</dd>
          </div>
          <div className="glass-subtle rounded-xl p-3">
            <dt className="flex items-center gap-1.5 text-[var(--text-muted)]">
              <Clock className="h-3.5 w-3.5" /> Reported
            </dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {formatDateTime(ticket.createdAt)}
            </dd>
          </div>
          <div className="glass-subtle rounded-xl p-3">
            <dt className="flex items-center gap-1.5 text-[var(--text-muted)]">
              <Shield className="h-3.5 w-3.5" /> Technician
            </dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {assignedStaff?.name ?? 'Pending assignment'}
            </dd>
          </div>
        </dl>

        {/* Tabs */}
        <div className="space-y-3">
          <div className="flex gap-1 rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] p-1">
            <button
              type="button"
              onClick={() => setTab('public')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                tab === 'public'
                  ? 'bg-cyan-500/20 text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Comments ({ticket.comments.length})
            </button>
            {canTriage && (
              <button
                type="button"
                onClick={() => setTab('internal')}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                  tab === 'internal'
                    ? 'bg-violet-500/25 text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                Internal ({ticket.internalNotes.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab('timeline')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                tab === 'timeline'
                  ? 'bg-fuchsia-500/20 text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Timeline
            </button>
          </div>

          {tab === 'timeline' ? (
            <ol className="space-y-3 border-l border-[var(--glass-border-strong)] pl-4">
              {ticket.timeline.map((ev) => (
                <li key={ev.id} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border border-cyan-300 bg-cyan-500" />
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{ev.label}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{ev.detail}</p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {ev.actor} · {formatRelativeTime(ev.timestamp)}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <>
              <div className="space-y-2.5">
                {(tab === 'internal' ? ticket.internalNotes : ticket.comments).length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[var(--glass-border)] py-5 text-center text-xs text-[var(--text-muted)]">
                    {tab === 'internal'
                      ? 'No private faculty notes yet.'
                      : 'No comments yet. Add an update below.'}
                  </p>
                ) : (
                  (tab === 'internal' ? ticket.internalNotes : ticket.comments).map((cmt) => (
                    <div
                      key={cmt.id}
                      className={`rounded-2xl border p-3 text-xs ${
                        cmt.isInternal
                          ? 'border-violet-400/35 bg-violet-500/12'
                          : 'border-[var(--glass-border)] bg-[var(--glass-bg-subtle)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {cmt.authorName}
                          <span className="ml-1.5 rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase text-[var(--text-muted)]">
                            {cmt.authorRole}
                          </span>
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {formatRelativeTime(cmt.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 leading-relaxed text-[var(--text-secondary)]">
                        {cmt.message}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handlePost} className="flex gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    tab === 'internal'
                      ? 'Write a private staff note...'
                      : 'Write a reply on this ticket...'
                  }
                  className="glass-input flex-1 rounded-xl px-3.5 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  aria-label="Send message"
                  className="btn-glow-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-45"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
