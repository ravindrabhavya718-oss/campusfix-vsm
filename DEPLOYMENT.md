# Deployment Guide — CampusFix

## 1. Prerequisites

- Node.js 20+ and npm 10+
- Supabase Project (Hosted Supabase or self-hosted Supabase CLI)
- Static/SPA Host (Vercel, Netlify, Cloudflare Pages, or Nginx)

## 2. Database & Edge Function Setup

1. Link your Supabase project and push migrations:
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push
   ```
2. Configure Edge Function secrets in Supabase:
   ```bash
   supabase secrets set SUPABASE_URL=https://<project>.supabase.co
   supabase secrets set SUPABASE_ANON_KEY=<anon-key>
   supabase secrets set SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
   # Optional external email notifications:
   # supabase secrets set RESEND_API_KEY=<resend-key> NOTIFICATION_FROM_EMAIL="CampusFix <noreply@domain>"
   ```
3. Deploy Edge Functions:
   ```bash
   supabase functions deploy submit-anonymous-complaint
   supabase functions deploy bulk-import-users
   supabase functions deploy admin-user-actions
   supabase functions deploy dispatch-notification
   ```

## 3. Bootstrap the First Super Administrator

1. Register an administrator account via `/register` (or Supabase Auth Dashboard).
2. In the Supabase SQL Editor, activate that user's profile and grant `super_admin`:
   ```sql
   update public.profiles set account_status = 'active', approved_at = now() where email = 'admin@kiet.edu.in';
   insert into public.user_roles (user_id, role, is_active)
   select id, 'super_admin', true from public.profiles where email = 'admin@kiet.edu.in'
   on conflict do nothing;
   ```

## 4. Frontend Build & Hosting

1. Set environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, etc.) on your hosting provider (Vercel configuration is provided in `vercel.json`).
2. Build and deploy:
   ```bash
   npm ci
   npm run build
   ```
3. Serve `dist/` with SPA fallback rewrites to `/index.html` and TLS (HTTPS) enforced.
