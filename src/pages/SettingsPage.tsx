import { Moon, RotateCcw, ShieldCheck, Sun, UserCircle2 } from 'lucide-react';
import { GlassBackground } from '../components/ui/GlassBackground';
import { GlassCard } from '../components/ui/GlassCard';
import { useApp } from '../context/AppContext';
import type { UserRole } from '../types';

export function SettingsPage() {
  const { theme, setTheme, role, switchRole, user, resetDemoData, backendMode } = useApp();

  const roles: { id: UserRole; label: string; desc: string }[] = [
    { id: 'student', label: 'Student', desc: 'Report campus issues, track tickets, Lost & Found' },
    { id: 'faculty', label: 'Faculty / Admin', desc: 'Executive analytics, SLA triage, bulk CSV export' },
    { id: 'guest', label: 'Guest Visitor', desc: 'Public Lost & Found browsing and claim submission' },
  ];

  return (
    <div className="space-y-6">
      <GlassBackground variant="auth" opacity={0.55} blurPx={4} />

      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Preferences & Workspace
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {backendMode
            ? 'Customize your glass theme and review your authenticated workspace role.'
            : 'Customize your glass surface theme, demo persona, and local browser state.'}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Theme Selector */}
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            {theme === 'dark' ? (
              <Moon className="h-4 w-4 text-cyan-400" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" />
            )}
            Glass Surface Theme
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Dark glass is the default signature experience. Light glass adapts scrims and borders for bright environments.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition ${
                theme === 'dark'
                  ? 'border-cyan-400 bg-cyan-500/15 shadow-glow-cyan'
                  : 'border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] hover:border-[var(--glass-border-strong)]'
              }`}
            >
              <Moon className="h-5 w-5 text-cyan-400" />
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">Dark Glass</p>
                <p className="text-[11px] text-[var(--text-muted)]">Indigo & cyan glow</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition ${
                theme === 'light'
                  ? 'border-violet-500 bg-violet-500/15 shadow-glow-violet'
                  : 'border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] hover:border-[var(--glass-border-strong)]'
              }`}
            >
              <Sun className="h-5 w-5 text-amber-500" />
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">Light Glass</p>
                <p className="text-[11px] text-[var(--text-muted)]">Frosted daylight prism</p>
              </div>
            </button>
          </div>
        </GlassCard>

        {/* Active Profile & Role Switcher */}
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <UserCircle2 className="h-4 w-4 text-violet-400" />
            {backendMode ? 'Authenticated Profile' : 'Active Role Switcher'}
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Signed in as <strong>{user.name}</strong> ({user.email}).
          </p>
          <div className="mt-4 space-y-2.5">
            {backendMode ? (
              <div className="rounded-xl border border-cyan-400/35 bg-cyan-500/10 p-3">
                <p className="text-xs font-bold capitalize text-[var(--text-primary)]">{role} role</p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Roles are assigned by a CampusFix administrator and cannot be changed here.
                </p>
              </div>
            ) : roles.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => switchRole(r.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                  role === r.id
                    ? 'border-cyan-400/50 bg-cyan-500/12'
                    : 'border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] hover:border-[var(--glass-border-strong)]'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-[var(--text-primary)]">{r.label}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">{r.desc}</p>
                </div>
                {role === r.id && <ShieldCheck className="h-4 w-4 shrink-0 text-cyan-400" />}
              </button>
            ))}
          </div>
        </GlassCard>

        {/* Storage & Demo Reset */}
        {!backendMode && <GlassCard className="p-6 md:col-span-2">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Reset Client-Side Demo Data
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Restore the original 12 seeded maintenance tickets, 8 Lost & Found items, smart match pairs, and SLA alerts in localStorage.
              </p>
            </div>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 [html[data-theme=light]_&]:text-amber-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Seed Data
            </button>
          </div>
        </GlassCard>}
      </div>
    </div>
  );
}
