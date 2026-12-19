# KIET CampusFix

A sleek, minimalist glossy glassmorphic campus issue reporting, faculty SLA triage analytics, and Lost & Found web platform for **KIET College (Kakinada Institute of Engineering & Technology), Korangi, Andhra Pradesh**. Built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **Framer Motion**, **Lucide React**, and **Recharts**.

## Key Features

- **Glassmorphic Design System & Motion**: Layered frosted glass surfaces (`backdrop-blur-xl/2xl`), crisp 1px translucent borders, inner edge highlights, refined indigo/violet/cyan/magenta gradients, dark glass default with optional light glass toggle, and `prefers-reduced-motion` support.
- **Split-Screen Glass Login & Role Switcher**: Instant demo authentication for **Student**, **Faculty / Admin**, and passwordless **Guest (Lost & Found)**, with animated role tabs, password visibility toggle, and one-click workspace switching.
- **Persistent Shell & `Cmd+K` Command Palette**: Translucent sidebar and mobile drawer with active route glow indicators, user avatar, notifications drawer, toast alerts, and keyboard-accessible **`Cmd+K` / `Ctrl+K`** command palette.
- **Student Module**: Overview dashboard with live issue stats, recent updates timeline, quick category shortcuts, floating quick-report FAB, Submit Issue form with photo upload preview & anonymous toggle, and My Tickets tracker with progress steppers, detail drawer, and live comments.
- **Faculty & Admin Module**: Executive analytics dashboard with KPI cards, SLA breach & risk alerts, 3 Recharts visualizations (Avg Resolution Time, Tickets by Category, Building Hotspots), ticket triage table (responsive stacked cards on narrow screens) & Kanban board toggle, staff assignment, priority override, internal notes, bulk status actions, and formula-safe CSV export.
- **Lost & Found Module**: Public gallery accessible to Students, Faculty, and Guests, Lost/Found/All tabs, category chips, live search, smart opposite-item match suggestions, Report Item modal with photo preview & verification question, and claim verification/approval workflow.
- **Background Assets Pipeline**: All 5 glossy 16:9 PNG backgrounds live in `src/assets/backgrounds/` and are statically imported via [`src/assets/index.ts`](src/assets/index.ts) with CSS mesh-gradient fallbacks inside `<GlassBackground />`. See [`src/assets/README.md`](src/assets/README.md) to swap images without editing code.
- **Local Persistence**: All tickets, comments, internal notes, Lost & Found items, claims, notifications, and theme preferences persist in `localStorage` (`kiet-campusfix-state-v1`, `kiet-campusfix-theme`) with one-click demo data reset in **Settings**.

## Quick Start

```bash
npm install
npm run dev
```

## Verification Scripts

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run check:all
```

## Documentation

- [Project Architecture](PROJECT_ARCHITECTURE.md)
- [Student Guide](STUDENT_GUIDE.md)
- [Admin & Faculty Guide](ADMIN_GUIDE.md)
- [Authentication & Roles](AUTHENTICATION.md)
- [State Schema](DATABASE_SCHEMA.md)
- [Client Actions API](API_DOCUMENTATION.md)
- [Environment Setup](ENVIRONMENT_SETUP.md)
- [Deployment Guide](DEPLOYMENT.md)
- [Security & Privacy](SECURITY.md)
- [Implementation Status](IMPLEMENTATION_STATUS.md)
- [Testing Report](TESTING_REPORT.md)
