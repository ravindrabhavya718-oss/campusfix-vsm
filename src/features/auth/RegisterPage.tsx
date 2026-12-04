import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { env } from '../../lib/env';
import { getSupabaseClient } from '../../lib/supabase';
import { registerSchema } from '../../lib/validation';
import { normalizeError } from '../../lib/errors';
import type { Department } from '../../types/domain';
import { FormField } from '../../components/ui/FormField';
import { useToast } from '../../components/ui/ToastRegion';

export function RegisterPage() {
  const navigate = useNavigate();
  const { notify } = useToast();

  const [departments, setDepartments] = useState<Department[]>([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [requestedRole, setRequestedRole] = useState<'student' | 'faculty' | 'campus_staff'>('student');
  const [institutionalId, setInstitutionalId] = useState('');
  const [enrollmentNumber, setEnrollmentNumber] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [academicYearOrDesignation, setAcademicYearOrDesignation] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!env.isConfigured) return;
    const supabase = getSupabaseClient();
    void supabase
      .from('departments')
      .select('*')
      .eq('is_active', true)
      .order('name')
      .then(({ data }) => {
        if (data) setDepartments(data as Department[]);
      });
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (!env.isConfigured) {
      setFormError('Supabase environment is not configured.');
      return;
    }

    const parsed = registerSchema.safeParse({
      fullName,
      email,
      password,
      confirmPassword,
      requestedRole,
      institutionalId,
      enrollmentNumber: enrollmentNumber || undefined,
      departmentId: departmentId || undefined,
      academicYearOrDesignation: academicYearOrDesignation || undefined,
      phone: phone || undefined,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseClient();
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: parsed.data.email.toLowerCase(),
        password: parsed.data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
          data: {
            full_name: parsed.data.fullName,
            requested_role: parsed.data.requestedRole,
            institutional_id: parsed.data.institutionalId,
          },
        },
      });

      if (signUpError) throw signUpError;

      if (signUpData.user && signUpData.session) {
        const { error: profileError } = await supabase.from('profiles').upsert({
          id: signUpData.user.id,
          full_name: parsed.data.fullName,
          email: parsed.data.email.toLowerCase(),
          institutional_id: parsed.data.institutionalId,
          enrollment_number: parsed.data.enrollmentNumber || null,
          department_id: parsed.data.departmentId || null,
          academic_year_or_designation: parsed.data.academicYearOrDesignation || null,
          phone: parsed.data.phone || null,
          account_status: 'pending_verification',
          onboarding_notes: `Requested role: ${parsed.data.requestedRole}`,
        });
        if (profileError) throw profileError;
      }

      notify(
        'Registration submitted. Verify your email and await institutional administrator approval.',
        'success',
      );
      void navigate('/login', { replace: true });
    } catch (err) {
      setFormError(normalizeError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main id="main-content" className="min-h-dvh py-10 px-4">
      <div className="max-w-xl mx-auto space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold">Register for CampusFix</h1>
          <p className="text-sm text-[var(--cf-text-muted)]">
            {env.institutionName} ({env.institutionLocation}). New accounts require institutional verification before activation.
          </p>
        </div>

        <div className="cf-card p-6">
          {formError && (
            <div role="alert" className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-sm text-[var(--cf-danger)]">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <fieldset className="mb-4 border border-[var(--cf-border)] rounded-xl p-4">
              <legend className="px-2 text-sm font-semibold">Account Role</legend>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-1">
                {(['student', 'faculty', 'campus_staff'] as const).map((roleOption) => (
                  <label
                    key={roleOption}
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-[var(--cf-border)] cursor-pointer text-sm font-medium"
                  >
                    <input
                      type="radio"
                      name="requestedRole"
                      value={roleOption}
                      checked={requestedRole === roleOption}
                      onChange={() => setRequestedRole(roleOption)}
                    />
                    <span className="capitalize">{roleOption.replace('_', ' ')}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-[var(--cf-text-muted)] mt-2">
                Department Administrator and Super Administrator privileges are assigned exclusively by an existing Super Administrator.
              </p>
            </fieldset>

            <FormField label="Full Name" required error={fieldErrors.fullName}>
              {(p) => (
                <input
                  {...p}
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="cf-input"
                />
              )}
            </FormField>

            <FormField label="Institutional Email" required error={fieldErrors.email}>
              {(p) => (
                <input
                  {...p}
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="cf-input"
                />
              )}
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label={requestedRole === 'student' ? 'College ID / Roll Number' : 'Employee / Staff ID'}
                required
                error={fieldErrors.institutionalId}
              >
                {(p) => (
                  <input
                    {...p}
                    type="text"
                    required
                    value={institutionalId}
                    onChange={(e) => setInstitutionalId(e.target.value)}
                    className="cf-input"
                  />
                )}
              </FormField>

              <FormField label="Enrollment / Registration No. (Optional)" error={fieldErrors.enrollmentNumber}>
                {(p) => (
                  <input
                    {...p}
                    type="text"
                    value={enrollmentNumber}
                    onChange={(e) => setEnrollmentNumber(e.target.value)}
                    className="cf-input"
                  />
                )}
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Department" error={fieldErrors.departmentId}>
                {(p) => (
                  <select
                    {...p}
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="cf-select"
                  >
                    <option value="">Select department (if configured)</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                )}
              </FormField>

              <FormField
                label={requestedRole === 'student' ? 'Course & Academic Year' : 'Designation'}
                error={fieldErrors.academicYearOrDesignation}
              >
                {(p) => (
                  <input
                    {...p}
                    type="text"
                    value={academicYearOrDesignation}
                    onChange={(e) => setAcademicYearOrDesignation(e.target.value)}
                    className="cf-input"
                  />
                )}
              </FormField>
            </div>

            <FormField label="Phone Number (Optional)" error={fieldErrors.phone}>
              {(p) => (
                <input
                  {...p}
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="cf-input"
                />
              )}
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Password"
                required
                hint="Min 8 chars, 1 uppercase letter, 1 number."
                error={fieldErrors.password}
              >
                {(p) => (
                  <input
                    {...p}
                    type="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="cf-input"
                  />
                )}
              </FormField>

              <FormField label="Confirm Password" required error={fieldErrors.confirmPassword}>
                {(p) => (
                  <input
                    {...p}
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="cf-input"
                  />
                )}
              </FormField>
            </div>

            <button
              type="submit"
              disabled={submitting || !env.isConfigured}
              className="cf-btn cf-btn-primary w-full mt-2"
            >
              <UserPlus aria-hidden="true" className="w-4 h-4" />
              <span>{submitting ? 'Submitting registration...' : 'Create account'}</span>
            </button>
          </form>

          <p className="text-sm text-center mt-4 text-[var(--cf-text-muted)]">
            Already registered?{' '}
            <Link to="/login" className="text-[var(--cf-brand)] font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
