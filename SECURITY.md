# Security & Privacy — KIET CampusFix

## Supabase Access Controls

- The migration enables Row Level Security on every application table and grants browser users only the access needed by the app.
- Roles are stored on Auth-linked profiles. New email accounts are Students; Faculty access must be assigned by a trusted administrator. Client accounts cannot update their own role.
- Ticket data is limited to its owner and Faculty. Ticket ownership links are separate from ticket rows so anonymous reporters' identities are not exposed to Faculty. Internal comments are Faculty-only.
- Guests use Supabase anonymous Auth sessions and are limited to Lost & Found operations; they cannot create or view tickets.
- Database actions that change related records use restricted Postgres functions with a fixed `search_path`.

## Storage & Personal Data

- Ticket attachments use a private bucket. Access is restricted to their uploader and Faculty.
- Lost & Found images use a public-read bucket because they appear in the public gallery. Do not upload sensitive images.
- Lost & Found contact information is visible to signed-in gallery users so they can contact an item's poster. Users should choose a campus security desk contact when they do not want to share personal contact details.
- Uploads are limited to JPG, PNG, or WebP, with a 2 MB UI cap (and a 5 MB bucket cap).
- Anonymous ticket reports hide the reporter name and email from ticket views; only the ticket owner mapping can associate the report with its Auth account.

## Keys & Deployment

- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are public browser configuration. Their safety depends on RLS.
- Never expose a Supabase `service_role` or secret key in frontend code, `VITE_*` variables, commits, or chat.
- Keep `.env.local` out of source control. `.env.example` contains placeholders only.
- Local demo mode stores data in that browser's `localStorage`; Supabase mode stores application records in the configured project.

## Other Protections

- [`exportTicketsToCsv()`](src/utils/format.ts) escapes spreadsheet formula prefixes.
- [`ImageUploadPreview`](src/components/ui/ImageUploadPreview.tsx) validates image type and size before upload.
- `vercel.json` and `netlify.toml` define security headers for those hosting targets.

Before applying the initial migration to a non-empty or previously used Supabase project, inspect its migration history and take a backup. The migration is intended for a fresh KIET project and must not be blindly applied over the old VSM schema.
