import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="cf-card p-8 text-center flex flex-col items-center justify-center gap-3">
      <div className="w-12 h-12 rounded-2xl bg-[var(--cf-surface-muted)] flex items-center justify-center">
        <Icon aria-hidden="true" className="w-6 h-6 text-[var(--cf-brand)]" />
      </div>
      <h2 className="text-base font-bold">{title}</h2>
      <p className="text-sm text-[var(--cf-text-muted)] max-w-md">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
