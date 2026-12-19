import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Command,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  Moon,
  PackageSearch,
  ShieldCheck,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { authMeshBg } from '../assets';
import { GlassBackground } from '../components/ui/GlassBackground';
import { useApp } from '../context/AppContext';
import { DEMO_USERS } from '../data/seed';
import type { UserRole } from '../types';

const ROLE_META: Record<
  UserRole,
  {
    label: string;
    shortLabel: string;
    headline: string;
    subtext: string;
    defaultPass: string;
    cta: string;
    accentBadge: string;
    icon: React.ReactNode;
  }
> = {
  student: {
    label: 'Student',
    shortLabel: 'Student',
    headline: 'Student Sign In',
    subtext: 'Report campus issues, track ticket progress, and message maintenance teams.',
    defaultPass: 'kiet-student-2026',
    cta: 'Sign in to Student Portal',
    accentBadge: 'from-cyan-400/25 via-indigo-500/20 to-violet-500/25 border-cyan-400/45',
    icon: <GraduationCap className="h-4 w-4" />,
  },
  faculty: {
    label: 'Faculty / Admin',
    shortLabel: 'Faculty',
    headline: 'Faculty & Admin Sign In',
    subtext: 'Monitor SLA alerts, executive analytics, staff routing, and bulk CSV exports.',
    defaultPass: 'kiet-admin-2026',
    cta: 'Sign in to Admin Console',
    accentBadge: 'from-violet-500/25 via-purple-500/20 to-fuchsia-500/25 border-violet-400/45',
    icon: <ShieldCheck className="h-4 w-4" />,
  },
  guest: {
    label: 'Guest',
    shortLabel: 'Guest',
    headline: 'Guest Lost & Found Pass',
    subtext: 'Explore the public gallery, report misplaced items, and verify ownership claims.',
    defaultPass: '',
    cta: 'Enter Lost & Found Gallery',
    accentBadge: 'from-fuchsia-500/25 via-violet-500/20 to-cyan-400/25 border-fuchsia-400/45',
    icon: <PackageSearch className="h-4 w-4" />,
  },
};

const ROLE_ORDER: UserRole[] = ['student', 'faculty', 'guest'];

export function LandingPage() {
  const {
    loginAs,
    signIn,
    signUp,
    signInAsGuest,
    requestPasswordReset,
    backendMode,
    tickets,
    lostFoundItems,
    theme,
    toggleTheme,
    setIsCommandOpen,
  } = useApp();

  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [email, setEmail] = useState(backendMode ? '' : DEMO_USERS.student.email);
  const [password, setPassword] = useState(backendMode ? '' : ROLE_META.student.defaultPass);
  const [fullName, setFullName] = useState('');
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolvedCount = tickets.filter(
    (t) => t.status === 'Resolved' || t.status === 'Closed',
  ).length;
  const activeCount = tickets.length - resolvedCount;
  const lfActive = lostFoundItems.filter((i) => !i.resolved).length;

  const activeMeta = ROLE_META[selectedRole];
  const activeUser = backendMode
    ? selectedRole === 'guest'
      ? DEMO_USERS.guest
      : {
          ...DEMO_USERS.student,
          name: 'Secure KIET account',
          email: 'Authentication enabled',
          department: 'Your assigned role is loaded from Supabase.',
        }
    : DEMO_USERS[selectedRole];

  const handleSelectRole = (nextRole: UserRole) => {
    setSelectedRole(nextRole);
    setEmail(backendMode ? '' : DEMO_USERS[nextRole].email);
    setPassword(backendMode ? '' : ROLE_META[nextRole].defaultPass);
    setIsCreatingAccount(false);
    setError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (backendMode && selectedRole === 'guest') {
      setSubmitting(true);
      try {
        await signInAsGuest(guestName);
      } catch (submitError) {
        setError(submitError instanceof Error ? submitError.message : 'Guest sign-in failed.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (selectedRole !== 'guest') {
      if (!email.trim() || !email.includes('@')) {
        setError('Please enter a valid KIET institutional email address.');
        return;
      }
      if (password.trim().length < (backendMode ? 8 : 4)) {
        setError(`Please enter your portal password (at least ${backendMode ? 8 : 4} characters).`);
        return;
      }
    }

    setSubmitting(true);
    try {
      if (backendMode) {
        if (isCreatingAccount) {
          if (selectedRole !== 'student') {
            throw new Error('Only student self-registration is available. Faculty accounts are provisioned by an administrator.');
          }
          if (fullName.trim().length < 2) {
            throw new Error('Enter your full name to create a student account.');
          }
          const signedIn = await signUp(fullName, email, password);
          if (!signedIn) {
            setError('Verify your email, then sign in with your new account.');
          }
        } else {
          await signIn(email, password, selectedRole as Exclude<UserRole, 'guest'>);
        }
      } else {
        await new Promise((resolve) => window.setTimeout(resolve, 360));
        loginAs(selectedRole);
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip">
      <GlassBackground variant="hero" opacity={0.86} blurPx={1} />

      {/* Minimal Floating Top Navigation */}
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 via-indigo-500 to-fuchsia-500 text-white shadow-glow-cyan">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <p className="text-base font-extrabold tracking-tight text-[var(--text-primary)]">
              KIET <span className="text-gradient">CampusFix</span>
            </p>
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              Korangi, Andhra Pradesh
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsCommandOpen(true)}
            className="glass-subtle hidden items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-cyan-400/45 hover:text-[var(--text-primary)] sm:flex"
          >
            <Command className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
            Quick Jump
            <kbd className="rounded border border-[var(--glass-border)] px-1.5 py-0.5 font-mono text-[10px]">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} glass mode`}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Glass`}
            className="glass-subtle flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:border-[var(--glass-border-strong)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-300" />
            ) : (
              <Moon className="h-4 w-4 text-violet-600" />
            )}
          </button>
        </div>
      </header>

      {/* Main Split-Screen Glass Login Layout */}
      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-4 pb-12 pt-4 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:py-8">
        {/* Left Editorial Hero & Live Campus Metrics */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-7 lg:col-span-7"
        >
          <span className="glass-subtle inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-cyan)]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-400" />
            </span>
            Kakinada Institute of Engineering & Technology
          </span>

          <div className="space-y-4">
            <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight text-[var(--text-primary)] sm:text-5xl xl:text-6xl">
              Campus support, <span className="text-gradient">refined to glass.</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              Sign in to report facility issues, track live SLA timelines, review faculty triage
              analytics, or reunite misplaced belongings through the smart Lost & Found hub.
            </p>
          </div>

          {/* Live Metrics Glass Strip */}
          <div className="grid max-w-xl grid-cols-3 gap-3">
            <div className="glass-panel rounded-2xl p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <Clock className="h-3.5 w-3.5 text-cyan-400" />
                Active
              </div>
              <p className="mt-1.5 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
                {activeCount}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">Open tickets</p>
            </div>

            <div className="glass-panel rounded-2xl p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Resolved
              </div>
              <p className="mt-1.5 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
                {resolvedCount}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">Verified fixes</p>
            </div>

            <div className="glass-panel rounded-2xl p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <PackageSearch className="h-3.5 w-3.5 text-fuchsia-400" />
                Gallery
              </div>
              <p className="mt-1.5 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
                {lfActive}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">Lost & found</p>
            </div>
          </div>

          {/* Subtle Capability Highlights */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-2">
              <Zap className="h-4 w-4 text-cyan-400" />
              Real-time SLA escalations
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-violet-400" />
              Anonymous issue reporting
            </span>
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-fuchsia-400" />
              Smart Lost & Found matching
            </span>
          </div>
        </motion.section>

        {/* Right Glossy Glassmorphic Login Card */}
        <motion.section
          aria-label="Portal sign in"
          initial={{ opacity: 0, y: 22, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5"
        >
          <div className="glass-panel-strong glass-edge relative overflow-hidden rounded-3xl p-6 sm:p-8">
            {/* Soft iridescent mesh aura inside the top of the card */}
            <img
              src={authMeshBg}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-72 rounded-full object-cover opacity-35 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent"
            />

            <div className="relative space-y-6">
              {/* Segmented Role Switcher */}
              <div
                role="tablist"
                aria-label="Select portal account type"
                className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] p-1.5"
              >
                {ROLE_ORDER.map((roleKey) => {
                  const meta = ROLE_META[roleKey];
                  const active = selectedRole === roleKey;
                  return (
                    <button
                      key={roleKey}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectRole(roleKey)}
                      className={`relative flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                        active
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="login-role-active-pill"
                          className={`absolute inset-0 -z-10 rounded-xl border bg-gradient-to-r shadow-glow-cyan ${meta.accentBadge}`}
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        />
                      )}
                      {meta.icon}
                      <span>{meta.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* Animated Role Form Content */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedRole}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-5"
                >
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                      {backendMode && isCreatingAccount ? 'Create Student Account' : activeMeta.headline}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">
                      {activeMeta.subtext}
                    </p>
                  </div>

                  {/* Active Persona Chip */}
                  <div className="flex items-center gap-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] p-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-white shadow-md ${activeUser.avatarGradient}`}
                    >
                      {activeUser.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {activeUser.name}
                      </p>
                      <p className="truncate text-xs text-[var(--text-muted)]">
                        {activeUser.department}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300 [html[data-theme=light]_&]:text-emerald-800">
                      {backendMode ? 'Secure' : 'Demo'}
                    </span>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {selectedRole === 'guest' ? (
                      <div className="space-y-4">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                            Display Name (Optional)
                          </span>
                          <input
                            type="text"
                            value={guestName}
                            onChange={(e) => setGuestName(e.target.value)}
                            placeholder="Campus Visitor"
                            autoComplete="name"
                            className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                          />
                        </label>

                        <div className="rounded-2xl border border-fuchsia-400/30 bg-fuchsia-500/10 p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {backendMode
                            ? 'Continue with a temporary Supabase guest session to browse, post, and submit item claims.'
                            : 'No password required. Guests can browse lost & found reports, post new items, inspect smart matches, and submit ownership claims.'}
                        </div>
                      </div>
                    ) : (
                      <>
                        {backendMode && isCreatingAccount && (
                          <label className="block space-y-1.5">
                            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                              Full Name
                            </span>
                            <input
                              type="text"
                              required
                              minLength={2}
                              maxLength={120}
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              autoComplete="name"
                              placeholder="Your full name"
                              className="glass-input w-full rounded-xl px-4 py-3 text-sm"
                            />
                          </label>
                        )}
                        <label className="block space-y-1.5">
                          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                            KIET Email
                          </span>
                          <div className="relative">
                            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                            <input
                              type="email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              autoComplete="username"
                              placeholder={backendMode ? 'your.email@kietgroup.com' : 'name@kietgroup.com'}
                              className="glass-input w-full rounded-xl py-3 pl-10 pr-4 text-sm"
                            />
                          </div>
                        </label>

                        <label className="block space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                              Password
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                void requestPasswordReset(email).catch((resetError: unknown) =>
                                  setError(
                                    resetError instanceof Error
                                      ? resetError.message
                                      : 'Password reset request failed.',
                                  ),
                                );
                              }}
                              className="text-xs font-medium text-[var(--accent-cyan)] hover:underline"
                            >
                              {backendMode ? 'Forgot password?' : 'Demo access'}
                            </button>
                          </div>
                          <div className="relative">
                            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                            <input
                              type={showPassword ? 'text' : 'password'}
                              required
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              autoComplete={isCreatingAccount ? 'new-password' : 'current-password'}
                              minLength={backendMode ? 8 : 4}
                              placeholder="Enter your password"
                              className="glass-input w-full rounded-xl py-3 pl-10 pr-11 text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-white/10 hover:text-[var(--text-primary)]"
                            >
                              {showPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </label>

                        <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                          {!backendMode && <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            className="h-4 w-4 rounded accent-cyan-400"
                          />}
                          {!backendMode && 'Keep me signed in on this browser'}
                        </label>
                      </>
                    )}

                    {error && (
                      <p
                        role="alert"
                        className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200 [html[data-theme=light]_&]:text-rose-800"
                      >
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-glow-primary gloss-sheen flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-75"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Entering Workspace...
                        </>
                      ) : (
                        <>
                          {backendMode && isCreatingAccount
                            ? 'Create Student Account'
                            : activeMeta.cta}
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </form>
                </motion.div>
              </AnimatePresence>

              {backendMode && selectedRole === 'student' && (
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingAccount((current) => !current);
                    setError(null);
                  }}
                  className="w-full text-center text-xs font-medium text-[var(--accent-cyan)] hover:underline"
                >
                  {isCreatingAccount ? 'Already have a student account? Sign in' : 'New student? Create an account'}
                </button>
              )}

              {/* Divider + One-Click Demo Entry */}
              {!backendMode && <div className="space-y-3 pt-1">
                <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  <span className="h-px flex-1 bg-[var(--glass-border)]" />
                  <span>Instant Demo Switch</span>
                  <span className="h-px flex-1 bg-[var(--glass-border)]" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {ROLE_ORDER.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => loginAs(r)}
                      className="glass-subtle rounded-xl px-2.5 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-cyan-400/45 hover:bg-cyan-500/10 hover:text-[var(--text-primary)]"
                    >
                      {ROLE_META[r].shortLabel} →
                    </button>
                  ))}
                </div>
              </div>}
            </div>
          </div>
        </motion.section>
      </main>

      {/* Subtle Footer */}
      <footer className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 pb-6 text-xs text-[var(--text-muted)] sm:px-8">
        <p>© 2026 KIET CampusFix · Korangi Campus Operations</p>
        <p>{backendMode ? 'Supabase authentication & persistence' : 'Local demo persistence enabled'} · Press Ctrl+K / ⌘K anytime</p>
      </footer>
    </div>
  );
}
