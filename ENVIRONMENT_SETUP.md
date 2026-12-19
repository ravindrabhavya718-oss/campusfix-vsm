# Environment Setup — KIET CampusFix

## Prerequisites

- Node.js 18+ (22 recommended)
- npm 9+

## Local Demo

```bash
npm install
npm run dev
```

With both Supabase variables unset, the seeded local demo runs and stores state in browser `localStorage`.

## Supabase Mode

Copy `.env.example` to `.env.local`, then set the Supabase project URL and public anon/publishable key:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-or-publishable-key
```

Both variables are required together. These browser values are public; Row Level Security is the access boundary. **Never** put a Supabase `service_role` or secret key in a `VITE_*` variable.

Configure Auth, promote the first Faculty account, and apply the reviewed migration using [Supabase Setup](SUPABASE_SETUP.md). Do not apply it to a project with an existing schema or migration history until that state has been reconciled.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite |
| `npm run typecheck` | TypeScript strict checks |
| `npm run lint` | ESLint |
| `npm run test` | Vitest |
| `npm run build` | Production build into `dist/` |
| `npm run check:all` | Typecheck, lint, test, and build |
