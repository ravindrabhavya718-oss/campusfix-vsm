import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { env } from '../../lib/env';
import { getSupabaseClient } from '../../lib/supabase';
import { loginSchema } from '../../lib/validation';
import { normalizeError } from '../../lib/errors';
import { FormField } from '../../components/ui/FormField';
import { SetupRequiredBanner } from '../../components/ui/SetupRequiredBanner';
import { useToast } from '../../components/ui/ToastRegion';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [useOtpMode, setUseOtpMode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (!env.isConfigured) {
      setFormError('Supabase environment variables are not configured yet.');
      return;
    }

    const supabase = getSupabaseClient();

    if (useOtpMode) {
      if (!email.trim() || !email.includes('@')) {
        setFieldErrors({ email: 'Enter a valid email address for OTP login.' });
        return;
      }
      setSubmitting(true);
      try {
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim().toLowerCase(),
          options: { emailRedirectTo: `${window.location.origin}/dashboard` },
        });
        if (error) throw error;
        setOtpSent(true);
        notify('One-time login link sent to your email.', 'success');
      } catch (err) {
        setFormError(normalizeError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'email') nextErrors.email = issue.message;
        if (issue.path[0] === 'password') nextErrors.password = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email.toLowerCase(),
        password: parsed.data.password,
      });
      if (error) throw error;
      notify('Signed in successfully.', 'success');
      void navigate(redirectTo, { replace: true });
    } catch (err) {
      setFormError(normalizeError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main id="main-content" className="min-h-dvh flex flex-col justify-center py-10 px-4">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--cf-surface-muted)] text-xs font-semibold text-[var(--cf-brand)]">
            <ShieldCheck aria-hidden="true" className="w-4 h-4" />
            <span>{env.institutionName}</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Sign in to CampusFix</h1>
          <p className="text-sm text-[var(--cf-text-muted)]">
            Unified campus issue reporting, lost & found, and support portal for {env.institutionLocation}.
          </p>
        </div>

        <SetupRequiredBanner />

        <div className="cf-card p-6">
          {formError && (
            <div role="alert" className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-sm text-[var(--cf-danger)]">
              {formError}
            </div>
          )}

          {otpSent && (
            <div role="status" className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40 text-sm">
              Check your inbox for your one-time sign-in link.
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <FormField label="Institutional Email" required error={fieldErrors.email}>
              {(a11yProps) => (
                <input
                  {...a11yProps}
                  type="email"
                  name="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint={useOtpMode ? 'send' : 'next'}
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                  className="cf-input"
                  placeholder="name@vsm.edu.in"
                />
              )}
            </FormField>

            {!useOtpMode && (
              <FormField label="Password" required error={fieldErrors.password}>
                {(a11yProps) => (
                  <div className="relative">
                    <input
                      {...a11yProps}
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      autoComplete="current-password"
                      enterKeyHint="done"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                      }}
                      className="cf-input pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-pressed={showPassword}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 inset-inline-end-0 px-3 inline-flex items-center justify-center text-[var(--cf-text-muted)]"
                    >
                      {showPassword ? <EyeOff aria-hidden="true" className="w-5 h-5" /> : <Eye aria-hidden="true" className="w-5 h-5" />}
                    </button>
                  </div>
                )}
              </FormField>
            )}

            <button
              type="submit"
              disabled={submitting || !env.isConfigured}
              className="cf-btn cf-btn-primary w-full mt-2"
            >
              <KeyRound aria-hidden="true" className="w-4 h-4" />
              <span>
                {submitting ? 'Authenticating...' : useOtpMode ? 'Send One-Time Login Link' : 'Sign in'}
              </span>
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-[var(--cf-border)] space-y-2 text-sm">
            {env.enableOtpLogin ? (
              <button
                type="button"
                onClick={() => {
                  setUseOtpMode((v) => !v);
                  setOtpSent(false);
                }}
                className="text-[var(--cf-brand)] font-semibold hover:underline block"
              >
                {useOtpMode ? 'Use password instead' : 'Sign in with email OTP link'}
              </button>
            ) : (
              <p className="text-xs text-[var(--cf-text-muted)]">
                OTP login is disabled until an institutional email/SMS OTP provider is configured.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Link to="/reset-password" className="text-[var(--cf-brand)] hover:underline font-medium">
                Forgot password?
              </Link>
              <Link to="/register" className="text-[var(--cf-brand)] hover:underline font-semibold">
                Register account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
