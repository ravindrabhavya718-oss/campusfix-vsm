import { AlertTriangle, Terminal } from 'lucide-react';
import { env } from '../../lib/env';

export function SetupRequiredBanner() {
  if (env.isConfigured) return null;

  return (
    <section
      aria-label="Backend environment setup required"
      className="cf-card border-2 border-amber-500/60 p-5 mb-6 space-y-3"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle aria-hidden="true" className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1.5">
          <h2 className="text-base font-bold">Supabase Environment Not Connected</h2>
          <p className="text-sm text-[var(--cf-text-muted)]">
            CampusFix never simulates fake logins or fabricated campus statistics. To connect authentication,
            PostgreSQL storage, and role-based dashboards, copy <code>.env.example</code> to <code>.env.local</code>{' '}
            and configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.
          </p>
        </div>
      </div>
      <div className="rounded-lg bg-[var(--cf-surface-muted)] p-3 text-xs font-mono flex items-start gap-2 overflow-x-auto">
        <Terminal aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5" />
        <pre className="m-0">
          {`VITE_SUPABASE_URL=https://your-project.supabase.co\nVITE_SUPABASE_ANON_KEY=your-anon-public-key`}
        </pre>
      </div>
    </section>
  );
}
