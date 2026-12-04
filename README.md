# CampusFix — VSM College, Ravulapalem

CampusFix is a production-oriented campus management, issue resolution, lost & found, and student support platform configured for **VSM College, Ravulapalem, Andhra Pradesh, India**.

> **Institutional Notice:** This platform is engineered for deployment following official authorization and configuration by VSM College administrators. It ships with zero fabricated student records, zero invented bus routes or buildings, and no unverified institutional endorsement claims.

## Core Capabilities

- **5-Role RBAC Enforced by PostgreSQL RLS:** Student, Faculty, Campus Staff, Department Administrator, and Super Administrator.
- **Campus Issue Management:** Configurable categories & SLA targets, campus locations, photo/PDF attachments with client-side EXIF stripping, assignment workflows, comments/internal notes, reopening, escalation, and immutable status audit history.
- **Privacy-Protected Anonymous Reporting:** Edge Function submission (`submit-anonymous-complaint`) separates reporter identity (`complaints.reporter_id = NULL`) into an isolated `anonymous_reports` table and issues a one-time tracking token.
- **Lost & Found:** Report lost/found items, submit ownership claims without exposing private contact details, and verify handovers with handover codes.
- **Verified Notices & Announcements:** Audience-targeted announcements with approval gates and an Official Verified Notice indicator.
- **Transport & Campus Directory:** Admin-configured bus routes, stops, departments, buildings, labs, and verified map coordinates (with transparent non-configured status when GPS telemetry is not integrated).
- **Analytics & Administration:** Real-query metrics, formula-safe CSV export, validated CSV bulk user onboarding, and immutable audit logs.
- **Installable PWA:** Responsive mobile-first UI with light/dark system theming and honest offline fallback notice.

## Quick Start

1. Copy `.env.example` to `.env.local` and set your Supabase URL and Anon Key. See [ENVIRONMENT_SETUP.md](./ENVIRONMENT_SETUP.md).
2. Apply SQL migrations in `supabase/migrations/` to your Supabase PostgreSQL instance.
3. Deploy Edge Functions in `supabase/functions/`.
4. Install dependencies and start the development server:

```bash
npm install
npm run dev
```

5. Run verification checks:

```bash
npm run check:all
```

## Documentation Index

- [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)
- [SECURITY.md](./SECURITY.md)
- [AUTHENTICATION.md](./AUTHENTICATION.md)
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- [DEPLOYMENT.md](./DEPLOYMENT.md)
- [ENVIRONMENT_SETUP.md](./ENVIRONMENT_SETUP.md)
- [ADMIN_GUIDE.md](./ADMIN_GUIDE.md)
- [STUDENT_GUIDE.md](./STUDENT_GUIDE.md)
- [TESTING_REPORT.md](./TESTING_REPORT.md)
- [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md)
