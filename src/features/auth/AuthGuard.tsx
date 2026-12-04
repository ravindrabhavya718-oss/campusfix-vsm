import { Navigate, useLocation } from 'react-router-dom';
import { Clock, ShieldAlert } from 'lucide-react';
import { useAuth } from './AuthContext';
import type { AppRole } from '../../types/domain';
import { env } from '../../lib/env';
import { SetupRequiredBanner } from '../../components/ui/SetupRequiredBanner';

export function RequireAuth({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: AppRole[];
}) {
  const { loading, user, profile, roles, signOut } = useAuth();
  const location = useLocation();

  if (!env.isConfigured) {
    return (
      <main id="main-content" className="max-w-3xl mx-auto p-6">
        <SetupRequiredBanner />
      </main>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[50dvh] flex items-center justify-center p-8" role="status">
        <p className="text-sm font-medium text-[var(--cf-text-muted)]">Verifying session and permissions...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!profile) {
    return (
      <main id="main-content" className="max-w-xl mx-auto p-6">
        <div className="cf-card p-6 space-y-4">
          <h1 className="text-xl font-bold">Complete Onboarding Profile</h1>
          <p className="text-sm text-[var(--cf-text-muted)]">
            Your authentication session is active, but your institutional profile has not been initialized yet.
          </p>
          <div className="flex gap-3">
            <Navigate to="/register" replace />
          </div>
        </div>
      </main>
    );
  }

  if (profile.account_status === 'pending_verification') {
    return (
      <main id="main-content" className="max-w-xl mx-auto p-6">
        <div className="cf-card p-6 space-y-4">
          <div className="flex items-center gap-3 text-amber-600 dark:text-amber-400">
            <Clock aria-hidden="true" className="w-6 h-6" />
            <h1 className="text-xl font-bold">Account Verification Pending</h1>
          </div>
          <p className="text-sm text-[var(--cf-text-muted)]">
            Your registration for <strong>{env.institutionName}</strong> is awaiting verification by an authorized
            CampusFix administrator. Access to campus workflows will unlock automatically once approved.
          </p>
          <dl className="text-sm grid grid-cols-1 sm:grid-cols-2 gap-2 bg-[var(--cf-surface-muted)] p-4 rounded-xl">
            <div>
              <dt className="text-xs text-[var(--cf-text-muted)]">Name</dt>
              <dd className="font-semibold">{profile.full_name}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--cf-text-muted)]">Institutional ID</dt>
              <dd className="font-semibold">{profile.institutional_id ?? 'Not provided'}</dd>
            </div>
          </dl>
          <button type="button" onClick={signOut} className="cf-btn cf-btn-secondary">
            Sign out
          </button>
        </div>
      </main>
    );
  }

  if (profile.account_status === 'suspended' || profile.account_status === 'rejected') {
    return (
      <main id="main-content" className="max-w-xl mx-auto p-6">
        <div className="cf-card p-6 space-y-4 border-2 border-red-500/50">
          <div className="flex items-center gap-3 text-[var(--cf-danger)]">
            <ShieldAlert aria-hidden="true" className="w-6 h-6" />
            <h1 className="text-xl font-bold">
              Account {profile.account_status === 'suspended' ? 'Suspended' : 'Not Approved'}
            </h1>
          </div>
          <p className="text-sm text-[var(--cf-text-muted)]">
            {profile.suspended_reason ||
              'Access to CampusFix has been restricted by an institution administrator. Contact campus administration for review.'}
          </p>
          <button type="button" onClick={signOut} className="cf-btn cf-btn-secondary">
            Sign out
          </button>
        </div>
      </main>
    );
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.some((r) => roles.includes(r))) {
    return (
      <main id="main-content" className="max-w-xl mx-auto p-6">
        <div className="cf-card p-6 space-y-3">
          <h1 className="text-xl font-bold text-[var(--cf-danger)]">Access Restricted</h1>
          <p className="text-sm text-[var(--cf-text-muted)]">
            Your current role permissions do not authorize viewing this section. All role enforcement is backed by
            PostgreSQL Row Level Security.
          </p>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
