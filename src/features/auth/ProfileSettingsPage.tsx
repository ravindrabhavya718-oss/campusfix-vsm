import { useState, type FormEvent } from 'react';
import { Save, Shield } from 'lucide-react';
import { useAuth } from './AuthContext';
import { getSupabaseClient } from '../../lib/supabase';
import { normalizeError } from '../../lib/errors';
import { ROLE_LABELS } from '../../lib/rbac';
import { FormField } from '../../components/ui/FormField';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastRegion';

export function ProfileSettingsPage() {
  const { profile, roles, refreshProfile } = useAuth();
  const { notify } = useToast();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [academicYear, setAcademicYear] = useState(profile?.academic_year_or_designation ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [updatingPw, setUpdatingPw] = useState(false);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim(),
          phone: phone.trim() || null,
          academic_year_or_designation: academicYear.trim() || null,
        })
        .eq('id', profile.id);
      if (error) throw error;
      await refreshProfile();
      notify('Profile updated.', 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      notify('New password must be at least 8 characters.', 'error');
      return;
    }
    setUpdatingPw(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      notify('Password updated successfully.', 'success');
    } catch (err) {
      notify(normalizeError(err), 'error');
    } finally {
      setUpdatingPw(false);
    }
  };

  if (!profile) return null;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold">Profile & Account Settings</h1>
        <p className="text-sm text-[var(--cf-text-muted)]">
          Manage your verified institutional profile and security credentials.
        </p>
      </div>

      <section className="cf-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Shield aria-hidden="true" className="w-4 h-4 text-[var(--cf-brand)]" />
            <span>Institutional Verification & Roles</span>
          </h2>
          <StatusBadge value={profile.account_status} />
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div className="p-3 rounded-lg bg-[var(--cf-surface-muted)]">
            <dt className="text-xs text-[var(--cf-text-muted)]">Email</dt>
            <dd className="font-semibold break-all">{profile.email}</dd>
          </div>
          <div className="p-3 rounded-lg bg-[var(--cf-surface-muted)]">
            <dt className="text-xs text-[var(--cf-text-muted)]">Institutional ID</dt>
            <dd className="font-semibold">{profile.institutional_id ?? 'Not assigned'}</dd>
          </div>
          <div className="p-3 rounded-lg bg-[var(--cf-surface-muted)]">
            <dt className="text-xs text-[var(--cf-text-muted)]">Assigned Roles</dt>
            <dd className="font-semibold">
              {roles.length > 0 ? roles.map((r) => ROLE_LABELS[r]).join(', ') : 'None'}
            </dd>
          </div>
        </dl>
      </section>

      <section className="cf-card p-5">
        <h2 className="text-base font-bold mb-4">Personal Details</h2>
        <form onSubmit={handleSaveProfile}>
          <FormField label="Full Name" required>
            {(p) => (
              <input
                {...p}
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="cf-input"
              />
            )}
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Phone">
              {(p) => (
                <input
                  {...p}
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="cf-input"
                />
              )}
            </FormField>

            <FormField label="Academic Year / Designation">
              {(p) => (
                <input
                  {...p}
                  type="text"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="cf-input"
                />
              )}
            </FormField>
          </div>

          <button type="submit" disabled={saving} className="cf-btn cf-btn-primary">
            <Save aria-hidden="true" className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save profile'}</span>
          </button>
        </form>
      </section>

      <section className="cf-card p-5">
        <h2 className="text-base font-bold mb-4">Change Password</h2>
        <form onSubmit={handlePasswordChange}>
          <FormField label="New Password" hint="Minimum 8 characters.">
            {(p) => (
              <input
                {...p}
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="cf-input"
              />
            )}
          </FormField>
          <button type="submit" disabled={updatingPw} className="cf-btn cf-btn-secondary">
            {updatingPw ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </section>
    </div>
  );
}
