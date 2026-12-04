# Authentication & Onboarding — CampusFix

## Supported Flows

1. **Registration (`/register`):**
   - Users select an onboarding role (`student`, `faculty`, or `campus_staff`), enter their institutional email, institutional ID / roll number / employee ID, optional enrollment number, department, and password.
   - New profiles are created in `account_status = 'pending_verification'`.
   - `department_admin` and `super_admin` roles cannot be self-assigned during registration; they require assignment by an active Super Administrator via `admin-user-actions`.

2. **Login (`/login`):**
   - Email + Password authentication via Supabase Auth (`signInWithPassword`).
   - Optional Email OTP / Magic-Link login gated by `VITE_ENABLE_OTP_LOGIN=true` (disabled until an institutional SMTP/OTP provider is configured).

3. **Password Reset (`/reset-password`):**
   - Sends a password recovery email via Supabase Auth (`resetPasswordForEmail`) redirecting to `/settings` for password update.

4. **Account Activation, Suspension, and Bulk Import:**
   - Super Administrators approve pending registrations, suspend accounts with an audit-logged reason, or bulk-onboard validated CSV rosters via `bulk-import-users`.
   - Pending or suspended users are gated by `RequireAuth` and blocked at the PostgreSQL RLS layer (`is_active_user()`).
