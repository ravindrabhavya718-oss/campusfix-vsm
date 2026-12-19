# KIET CampusFix

A sleek, minimalist glossy glassmorphic campus issue reporting, faculty SLA triage analytics, and Lost & Found web platform built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **Framer Motion**, **Lucide React**, and **Recharts**.

## Key Features

- **Glassmorphic Design System & Motion**: Layered frosted glass surfaces (`backdrop-blur-xl/2xl`), 1px translucent borders, inner edge highlights, ambient indigo/violet/cyan/magenta gradients, dark glass default with optional light glass toggle, and `prefers-reduced-motion` support.
- **Role-Based Access & Command Palette**: Instant demo role-switcher (Student, Faculty/Admin, Guest Lost & Found), persistent translucent sidebar/top navbar with glowing route indicators, notifications drawer, toast alerts, and keyboard-accessible **`Cmd+K` / `Ctrl+K`** command palette.
- **Student Module**: Overview dashboard with live issue stats, recent updates timeline, quick category shortcuts, floating quick-report FAB, Submit Issue form with photo upload preview & anonymous toggle, and My Tickets tracker with progress steppers, detail drawer, and live comments.
- **Faculty & Admin Module**: Executive analytics dashboard with KPI cards, SLA breach & risk alerts, 3 Recharts visualizations (Avg Resolution Time, Tickets by Category, Building Hotspots), ticket triage table (responsive stacked cards on mobile) & Kanban board toggle, staff assignment, priority override, internal notes, bulk status actions, and safe CSV export.
- **Lost & Found Module**: Public gallery accessible to Students, Faculty, and Guests, Lost/Found/All tabs, category chips, live search, smart opposite-item match suggestions, Report Item modal with photo preview & verification question, and claim verification/approval workflow.
- **Background Assets Pipeline**: All 5 glossy 16:9 PNG backgrounds live in `src/assets/backgrounds/` and are statically imported via [`src/assets/index.ts`](src/assets/index.ts). See [`src/assets/README.md`](src/assets/README.md) to swap images without editing code.
- **Local Persistence**: All tickets, comments, internal notes, Lost & Found items, claims, notifications, and theme preferences persist in `localStorage` with one-click demo data reset in Settings.

## Quick Start

```bash
npm install
npm run dev
```

## Verification Scripts

```bash
npm run typecheck
npm run lint
npm run build
```
