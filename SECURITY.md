# Security & Privacy Architecture — CampusFix

## 1. Access Control & Row Level Security

- **Least Privilege:** Users start in `pending_verification` status and must be activated by an authorized administrator (or verified CSV import) before accessing protected workflows.
- **No Frontend-Only Authorization:** Every table enforces PostgreSQL RLS using `SECURITY DEFINER` helpers (`is_active_user()`, `has_role()`, `is_super_admin()`, `is_department_admin_for()`, `is_assigned_staff_for()`).
- **No Exposed Secrets:** Frontend code uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. `SUPABASE_SERVICE_ROLE_KEY` is restricted exclusively to server-side Supabase Edge Functions.

## 2. Anonymous Reporting Privacy

- `complaints.reporter_id` is `NULL` on all anonymous reports (enforced by database `CHECK` constraint `chk_anonymous_no_reporter`).
- Client-side image EXIF metadata (GPS tags, camera model, timestamps) is stripped via Canvas re-encoding (`src/lib/exif.ts`) prior to upload.
- `anonymous_reports` has no `SELECT` policy for `student`, `faculty`, `campus_staff`, or `department_admin`.
- Super Admin inspection of anonymous escalation metadata must pass through the `admin-user-actions` Edge Function with a mandatory written justification (`>= 15` chars) logged immutably to `audit_logs`.

## 3. Input, Upload, and Export Protections

- **Input Validation:** All forms and Edge Functions validate inputs with Zod schemas and server-side checks.
- **XSS Prevention:** User-submitted plain text is sanitized via `DOMPurify` (`sanitizePlainText`) before storage.
- **File Upload Restrictions:** Storage buckets enforce MIME allowlists (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`), max size limits (5 MB / 10 MB), and private signed URLs.
- **CSV Formula Injection Protection:** Exported analytics CSV cells prefix leading `=`, `+`, `-`, `@`, `\t`, or `\r` characters with `'`.
- **Rate Limiting:** `submit-anonymous-complaint` limits authenticated users to 5 anonymous submissions per hour.

## 4. Backup & Recovery Strategy

1. Enable Supabase automated daily PostgreSQL Point-in-Time Recovery (PITR) or daily `pg_dump` backups encrypted at rest.
2. Version-control all schema changes exclusively inside `supabase/migrations/`.
3. Regularly back up private Storage buckets (`complaint-attachments`, `staff-evidence`, `lost-found-images`, `announcement-attachments`) to institution-owned cold storage.
4. Test restoration quarterly on a staging Supabase project by replaying migrations and verifying RLS policies before promoting to production.
