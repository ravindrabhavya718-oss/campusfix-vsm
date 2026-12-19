# Environment Setup Guide — CampusFix

## Frontend Variables (`.env.local`)

Copy `.env.example` to `.env.local`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
VITE_INSTITUTION_NAME=KIET College (Kakinada Institute of Engineering & Technology), Korangi
VITE_INSTITUTION_LOCATION=Korangi, Andhra Pradesh, India
VITE_ENABLE_OTP_LOGIN=false
VITE_ENABLE_PUSH_NOTIFICATIONS=false
VITE_VAPID_PUBLIC_KEY=
```

> **Security Rule:** Never expose `SUPABASE_SERVICE_ROLE_KEY` in any `VITE_*` variable or frontend source file.

## Edge Function Secrets (Supabase Server Only)

| Variable | Required | Purpose |
| --- | --- | --- |
| `SUPABASE_URL` | Yes | Supabase API base URL |
| `SUPABASE_ANON_KEY` | Yes | Used to validate caller JWTs |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Used inside privileged Edge Functions after RBAC verification |
| `RESEND_API_KEY` | Optional | Enables outbound email notifications in `dispatch-notification` |
| `NOTIFICATION_FROM_EMAIL` | Optional | Sender address when `RESEND_API_KEY` is configured |

## Local Development Commands

```bash
npm install
npm run dev
```
