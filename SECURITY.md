# Security & Privacy Notes — KIET CampusFix

- **Client-Side Persistence Only:** Demo tickets, comments, Lost & Found listings, and theme settings stay inside the user's browser `localStorage` and are never transmitted to third-party APIs.
- **No Committed Secrets:** `.env.example` contains only non-secret display metadata.
- **CSV Formula Injection Protection:** [`exportTicketsToCsv()`](./src/utils/format.ts) prefixes cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with an apostrophe to prevent spreadsheet formula execution.
- **Anonymous Reporting:** Enabling *Submit Anonymously* hides the reporter's name and email from ticket cards, triage views, and CSV exports.
- **Image Upload Validation:** [`ImageUploadPreview.tsx`](./src/components/ui/ImageUploadPreview.tsx) validates MIME type (`image/png`, `image/jpeg`, `image/webp`) and enforces a 2 MB size cap before reading files locally.
- **Security Headers:** [`vercel.json`](./vercel.json) and [`netlify.toml`](./netlify.toml) enforce `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
