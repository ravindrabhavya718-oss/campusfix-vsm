import { Check } from 'lucide-react';
import type { TicketStatus } from '../../types';

const STEPS: TicketStatus[] = ['Open', 'In Progress', 'Resolved', 'Closed'];

export function ProgressStepper({ status, compact = false }: { status: TicketStatus; compact?: boolean }) {
  const activeIdx = STEPS.indexOf(status);

  return (
    <ol
      aria-label={`Ticket progress: ${status}`}
      className={`flex w-full items-center ${compact ? 'gap-1.5' : 'gap-2'}`}
    >
      {STEPS.map((step, idx) => {
        const done = idx < activeIdx;
        const current = idx === activeIdx;
        return (
          <li key={step} className="flex flex-1 items-center gap-1.5 last:flex-none">
            <div className="flex items-center gap-1.5">
              <span
                className={`flex shrink-0 items-center justify-center rounded-full border transition-all ${
                  compact ? 'h-5 w-5 text-[10px]' : 'h-7 w-7 text-xs'
                } ${
                  done
                    ? 'border-emerald-400 bg-emerald-500/25 text-emerald-300'
                    : current
                      ? 'border-cyan-400 bg-cyan-500/25 text-cyan-200 shadow-glow-cyan'
                      : 'border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-[var(--text-muted)]'
                }`}
              >
                {done ? <Check className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} /> : idx + 1}
              </span>
              {!compact && (
                <span
                  className={`hidden text-xs font-medium sm:inline ${
                    current
                      ? 'text-[var(--text-primary)]'
                      : done
                        ? 'text-emerald-300 [html[data-theme=light]_&]:text-emerald-700'
                        : 'text-[var(--text-muted)]'
                  }`}
                >
                  {step}
                </span>
              )}
            </div>
            {idx < STEPS.length - 1 && (
              <span
                className={`h-[2px] flex-1 rounded-full transition-colors ${
                  idx < activeIdx
                    ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                    : 'bg-[var(--glass-border)]'
                }`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
