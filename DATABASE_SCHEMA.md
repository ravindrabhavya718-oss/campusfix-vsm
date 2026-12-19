# Database Schema & Migrations — KIET CampusFix

The Supabase schema is versioned under [`supabase/migrations/`](supabase/migrations/). The initial migration, [`20261220000000_kiet_campusfix_backend.sql`](supabase/migrations/20261220000000_kiet_campusfix_backend.sql), creates the KIET-specific database objects, Auth profile trigger, Row Level Security policies, RPC actions, and Storage buckets.

## Tables

| Table | Purpose |
| --- | --- |
| `profiles` | Auth-linked profiles and administrator-assigned roles |
| `tickets` | Campus maintenance tickets and SLA metadata |
| `ticket_owners` | Private ticket ownership links, including anonymous reports |
| `ticket_comments` | Public replies and faculty-only internal notes |
| `ticket_timeline_events` | Ticket audit timeline |
| `lost_found_items` | Lost and found listings and contact preferences |
| `lost_found_claims` | Claim submissions and owner/faculty review state |
| `notifications` | Per-user notification inbox |

RLS is enabled on all application tables. Ticket create/update, comments, Lost & Found posts/claims, and claim reviews use narrowly scoped Postgres functions so related changes are committed atomically. Client writes cannot change a user's role.

## Storage

- `campusfix-ticket-attachments` is private; the uploader and faculty can read attachments.
- `campusfix-lost-found` is public-read for gallery images; uploads and deletes are restricted to the owning Auth user.
- Both buckets accept JPG, PNG, and WebP files up to 5 MB. The UI currently limits uploads to 2 MB.

## Local Demo Persistence

Without Supabase configuration, the app continues to use `localStorage` (`kiet-campusfix-state-v1` and `kiet-campusfix-theme`) and seeded demo data. Supabase mode does not copy the seeded data to the database; it loads records from the configured project.

## Important Migration History Note

The older VSM College migrations in the repository's Git history model a different application and are **not** included or applied by the KIET migration. This initial migration is intended for a fresh KIET Supabase project. If the target project already has tables or applied migrations, stop and reconcile its schema/history and take a backup before applying anything. See [Supabase Setup](SUPABASE_SETUP.md).
