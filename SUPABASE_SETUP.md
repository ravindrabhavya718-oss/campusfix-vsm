# Supabase Setup — KIET CampusFix

The Supabase schema and configuration are versioned in this repository. A Git commit or push **does not** create a Supabase project or apply the migration. The current migration has not been applied to any hosted database.

## Important: Use a Fresh KIET Project

[`supabase/migrations/20261220000000_kiet_campusfix_backend.sql`](supabase/migrations/20261220000000_kiet_campusfix_backend.sql) creates the KIET CampusFix schema from scratch. Historical VSM College migrations describe a different application and are not part of this schema.

Use a new/empty Supabase project. If the intended project already has tables, data, or migration history, stop first: back it up and reconcile its schema and migration history before applying anything. Do not mark the KIET migration as applied just to bypass existing changes.

## Apply the Migration (Only When Ready)

Install the Supabase CLI and authenticate, then link the repository to the intended project:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase migration list --linked
supabase db push --dry-run
```

Review the linked project and dry-run output carefully. Applying the migration is a separate, explicit database change:

```bash
supabase db push
```

This project setup work is source-only; no hosted database has been linked or changed by this change. Do not run `supabase db push` against a live project until its target, backup, and migration history have been confirmed.

## Validate Locally

The SQL tests use pgTAP and install it inside the test transaction, so the file can also be run directly in the Supabase SQL Editor after the migration is applied. From the repository root, local validation requires Docker plus the Supabase CLI:

```bash
supabase start
supabase db reset
supabase test db
supabase stop
```

`supabase db reset` resets the **local** Supabase database and reapplies local migrations; do not use it as a hosted-database command. The SQL tests are in [`supabase/tests/database.test.sql`](supabase/tests/database.test.sql). The test transaction sets the `extensions` schema on its search path so pgTAP assertions resolve when run in the hosted SQL Editor.

## Configure Supabase Auth

After applying the migration to the intended project:

1. In Supabase Auth settings, enable email/password sign-up and anonymous sign-ins.
2. Keep email confirmations enabled for student registration.
3. Set the Site URL to the deployed app URL and allow the local development and deployed URLs as redirect URLs. Sign-up sends the current app origin and path as `emailRedirectTo`, so allow the exact production URL. For the current GitHub Pages project site, use `https://ravindrabhavya718-oss.github.io/campusfix-vsm/`; update it if the deployment URL differs.
4. In **Authentication → Email Templates → Confirm signup**, set the subject to `Confirm your KIET CampusFix account` and copy the HTML from [`supabase/templates/confirmation.html`](supabase/templates/confirmation.html). The template provides a prominent confirmation button and a fallback link.
5. To have messages actually come **from KIET College**, configure a custom SMTP provider under **Project Settings → Authentication → SMTP Settings**. Set the sender name to `KIET College` and use a sender address on a domain you own and have verified with that provider. The `sender_name` in `supabase/config.toml` applies to local development only; hosted projects must be configured in the dashboard. Do not put SMTP credentials in `.env.example`, frontend variables, or source control. Supabase's built-in sender may restrict recipients and does not provide production delivery guarantees.
6. Create a Student account through the app and confirm its email if required.
7. Promote only trusted Faculty accounts using the Supabase SQL Editor:

```sql
update public.profiles
set role = 'faculty'
where email = 'trusted.faculty@kietgroup.com'
  and exists (
    select 1
    from auth.users
    where auth.users.id = profiles.id
      and auth.users.email_confirmed_at is not null
  );
```

Replace the example address with the verified account's email. The browser client cannot assign roles; do not promote users through Auth metadata or frontend settings.

## Configure the Frontend

Copy `.env.example` to `.env.local` and use the project's URL and public anon/publishable key from the Supabase dashboard:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
```

Both variables must be present. Keep `.env.local` out of source control. The frontend key is public; **never** place a `service_role` or secret key in a `VITE_*` variable.

Without both variables, CampusFix remains in local demo mode with seeded browser storage. When configured, the app reads shared backend data; demo records are not automatically copied into Supabase.

## Security Boundaries

- Database access is protected by Row Level Security and guarded database functions.
- Student registration assigns the `student` role; faculty promotion is an administrator action.
- Guest users use Supabase anonymous Auth and can access Lost & Found, not ticket data.
- Ticket attachments are private; Lost & Found images are public-read by design.
- Do not expose Supabase service credentials in the client or commit them to this repository.
