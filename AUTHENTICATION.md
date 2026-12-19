# Authentication & Roles — KIET CampusFix

The app supports two modes:

- **Local demo mode:** Used when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are both absent. Seeded personas and local role switching remain available; state is stored in this browser.
- **Supabase mode:** Used when both values are configured. Supabase Auth sessions determine the role; the client cannot switch or self-assign roles.

See [Supabase Setup](SUPABASE_SETUP.md) before enabling the backend.

## Supabase Roles

| Role | Sign-in | Access |
| --- | --- | --- |
| **Student** | Email/password; self-registration creates a Student profile | Own tickets, public comments, Lost & Found, settings |
| **Faculty** | Email/password; an administrator must promote the account | Campus ticket triage, analytics, internal notes, claim reviews |
| **Guest** | Anonymous Supabase Auth session | Lost & Found gallery, item posts, and claims; no ticket access |

Newly registered email accounts receive the `student` role from a database trigger. Faculty roles must be assigned by a trusted administrator in the Supabase SQL Editor; `profiles.role` is not writable by client accounts. Do not promote accounts using client-side metadata.

Email confirmation and anonymous sign-in must be enabled in the Supabase project. Guest sessions are anonymous Auth users, not a bypass of Row Level Security.

Student sign-up requests an email confirmation redirect to the current app URL. The deployed URL must be in Supabase Auth's redirect allow list. The confirmation message uses the branded template in [`supabase/templates/confirmation.html`](supabase/templates/confirmation.html); hosted projects need the template and verified custom SMTP sender configured in Supabase Dashboard. See [Supabase Setup](SUPABASE_SETUP.md).

## Local Demo Personas

Without Supabase environment variables, the landing page offers the seeded Student, Faculty, and Guest personas and role switching through the sidebar and command palette. Those identities are for local demonstration only and are not Supabase accounts.

## Password Recovery

Supabase mode sends password-reset emails through Supabase Auth. Configure the production site URL and allowed redirect URLs in Supabase Auth settings. Local demo mode has no real password or recovery flow.
