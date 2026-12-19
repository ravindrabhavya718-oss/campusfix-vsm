# Deployment Guide — KIET CampusFix

**KIET CampusFix** is a static Single Page Application built with Vite. No backend server or database provisioning is required.

## Local Production Build

```bash
npm install
npm run check:all   # typecheck + lint + test + production build
```

The production output is written to `dist/`, including all hashed background PNGs from `src/assets/backgrounds/`.

## Deploy to Vercel

1. Import the GitHub repository into Vercel.
2. Vercel auto-detects Vite and reads [`vercel.json`](./vercel.json) (SPA rewrite + security headers).
3. Build command: `npm run build` · Output directory: `dist`.

## Deploy to Netlify

1. Connect the GitHub repository in Netlify.
2. Netlify reads [`netlify.toml`](./netlify.toml) automatically (`npm run build` → `dist`, SPA redirects + security headers).

## Optional Environment Variables

See [`.env.example`](./.env.example). No secret keys are required; all client-side state persists in `localStorage`.

## Optimizing Background Images Before Deploy

All 5 backgrounds in `src/assets/backgrounds/` are 16:9 PNGs. See [`src/assets/README.md`](./src/assets/README.md) for instructions on compressing them below ~500 KB or swapping them by filename without editing code.
