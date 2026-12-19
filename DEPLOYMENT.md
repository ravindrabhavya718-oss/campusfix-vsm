# Deployment Guide — KIET CampusFix

CampusFix builds as a Vite static site. Configure the Supabase backend before deploying if the site should use shared, server-backed accounts and data; otherwise it runs as a browser-local demo.

## Deploy to GitHub Pages

The repository includes a GitHub Actions workflow that builds the Vite app and deploys `dist/` to GitHub Pages. The workflow builds with the `/campusfix-vsm/` project-site base path. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**; publishing the repository root directly serves unbuilt TypeScript and results in a blank page. The source branch must contain the `.github/workflows/pages-deploy.yml` workflow.

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as GitHub Actions repository variables if Pages should connect to Supabase. They are public browser configuration; never add a service-role key. The Pages workflow passes these variables to Vite at build time. Re-run the workflow after changing them.

## Validate and Build

```bash
npm ci
npm run check:all
npm run build
```

The production output is written to `dist/`.

## Configure Supabase

Follow [Supabase Setup](SUPABASE_SETUP.md) to review and apply the database migration. The `supabase/` source files are versioned, but pushing this repository does **not** apply the migration to a hosted database.

Set these build-time environment variables in the hosting provider:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (public anon/publishable key only)

Do not add a service-role key to the frontend or hosting variables prefixed with `VITE_`. Configure Supabase Auth site/redirect URLs for the deployed site. The configured Supabase project must have the migration applied before backend mode is enabled.

## Deploy to Vercel

1. Import the GitHub repository.
2. Build command: `npm run build`.
3. Output directory: `dist`.
4. Add the public Supabase URL and anon/publishable key if using Supabase mode.

## Deploy to Netlify

Connect the repository; `netlify.toml` configures the Vite build, `dist` output, SPA redirects, and headers. Add the same public Supabase variables when using backend mode.

Without both Supabase variables, the app uses seeded local demo state. See [Environment Setup](ENVIRONMENT_SETUP.md).
