# Environment Setup — KIET CampusFix

## Prerequisites

- **Node.js** 18+ (22 recommended for CI parity)
- **npm** 9+

## Setup Steps

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

## Optional `.env.local`

Copy [`.env.example`](./.env.example) to `.env.local` only if you want to customize display environment variables:

```env
VITE_APP_NAME=KIET CampusFix
VITE_INSTITUTION_NAME=KIET College (Kakinada Institute of Engineering & Technology), Korangi
VITE_INSTITUTION_LOCATION=Korangi, Andhra Pradesh, India
```

No external API keys or database credentials are required.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run typecheck` | Run TypeScript strict type checking (`tsc -b --noEmit`) |
| `npm run lint` | Run ESLint with `recommendedTypeChecked` rules |
| `npm run test` | Run Vitest unit & utility test suite |
| `npm run build` | Build production bundle into `dist/` |
| `npm run check:all` | Run typecheck, lint, test, and build together |
