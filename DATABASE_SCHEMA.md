# Database Schema — CampusFix

All migrations are located in `supabase/migrations/` and execute sequentially (`0001` through `0005`).

## Core Tables

| Table | Purpose | RLS Enforced |
| --- | --- | --- |
| `institution_settings` | Institution name, policies, provider flags | Yes |
| `departments` | KIET College departments configured by Super Admin | Yes |
| `profiles` | User profile linked 1:1 to `auth.users` + `account_status` | Yes |
| `user_roles` | Multi-role assignments (`student`, `faculty`, `campus_staff`, `department_admin`, `super_admin`) | Yes |
| `role_permissions` | Canonical role-to-permission matrix | Yes |
| `staff_profiles` | Staff designation, department, availability, workload limit | Yes |
| `campus_locations` | Buildings, blocks, classrooms, labs, facilities, verified coordinates | Yes |
| `complaint_categories` | Configurable categories with SLA hours and active toggles | Yes |
| `complaints` | Core issue records with `CF-YYYY-XXXXXX` reference code & SLA deadline | Yes |
| `anonymous_reports` | Isolated token hashes and optional audit linkage (`reporter_id = NULL` on `complaints`) | Yes |
| `complaint_assignments` | Historical and active staff assignment log | Yes |
| `complaint_comments` | Public updates and staff/admin-only internal notes (`is_internal`) | Yes |
| `complaint_attachments` | Metadata for files stored in private buckets | Yes |
| `complaint_status_history` | Trigger-populated immutable status transition trail | Yes |
| `lost_items` / `found_items` | Campus Lost & Found items | Yes |
| `claim_requests` | Ownership verification proofs & handover codes | Yes |
| `announcements` / `announcement_audiences` / `announcement_reads` | Verified notices, targeting, and read receipts | Yes |
| `transport_routes` / `transport_stops` | Admin-configured bus routes and ordered stops | Yes |
| `notifications` / `device_tokens` | In-app notifications and push subscriptions | Yes |
| `audit_logs` | Append-only security & administrative audit trail | Yes |
| `import_batches` | CSV bulk import execution summaries | Yes |

## Automated Database Triggers & RPCs

- `handle_complaint_before_insert()`: Generates sequential `CF-YYYY-XXXXXX` reference codes, assigns default department from category, and computes `sla_due_at`.
- `handle_complaint_status_change()`: Writes immutable `complaint_status_history` rows, updates `resolved_at`/`closed_at`/`reopened_count`, and notifies identified reporters.
- `audit_role_and_profile_changes()`: Logs role mutations and account status changes to `audit_logs`.
- `lookup_anonymous_complaint(p_reference_code, p_tracking_token)`: `SECURITY DEFINER` RPC comparing SHA-256 token digests to return anonymous complaint status without exposing user identity.
