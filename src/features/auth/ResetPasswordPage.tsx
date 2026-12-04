import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { env } from '../../lib/env';
import { getSupabaseClient } from '../../lib/supabase';
import { normalizeError } from '../../lib/errors';
import { FormField } from '../../components/ui/FormField';
import { useToast } from '../../components/ui/ToastRegion';

export function ResetPasswordPage() {
  const { notify } = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!env.isConfigured) {
      setError('Supabase environment is not configured.');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${window.location.origin}/settings`,
      });
      if (resetError) throw resetError;
      setSent(true);
      notify('Password reset email dispatched if the account exists.', 'success');
    } catch (err) {
      setError(normalizeError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main id="main-content" className="min-h-dvh flex items-center justify-center p-4">
      <div className="cf-card max-w-md w-full p-6 space-y-4">
        <h1 className="text-xl font-bold">Reset Password</h1>
        <p className="text-sm text-[var(--cf-text-muted)]">
          Enter your registered CampusFix email address to receive a password recovery link.
        </p>

        {error && (
          <div role="alert" className="p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-sm text-[var(--cf-danger)]">
            {error}
          </div>
        )}

        {sent ? (
          <div role="status" className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/40 flex items-start gap-3">
            <MailCheck aria-hidden="true" className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-sm">
              If an account exists for <strong>{email}</strong>, a recovery email has been sent.
            </p>
          </div>
        ) : (
          <form onSubmit={handleReset}>
            <FormField label="Registered Email" required>
              {(p) => (
                <input
                  {...p}
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="cf-input"
                />
              )}
            </FormField>
            <button type="submit" disabled={submitting} className="cf-btn cf-btn-primary w-full">
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <p className="text-sm text-center">
          <Link to="/login" className="text-[var(--cf-brand)] font-semibold hover:underline">
            Back to Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
