# KIET CampusFix — Project Architecture

**KIET CampusFix** is a client-side React + TypeScript + Vite web application built for **KIET College (Kakinada Institute of Engineering & Technology), Korangi, Andhra Pradesh**, styled with a sleek glossy glassmorphic aesthetic.

## Tech Stack

- **UI Framework:** React 19 + TypeScript (strict mode)
- **Bundler:** Vite 6
- **Styling:** Tailwind CSS v4 + `tailwind.config.ts` design tokens + CSS custom properties (`dark` default, `light` glass toggle)
- **Motion:** Framer Motion (`<MotionConfig reducedMotion="user">`)
- **Icons:** Lucide React
- **Analytics Charts:** Recharts
- **Persistence:** Client-side `localStorage` (`kiet-campusfix-state-v1`, `kiet-campusfix-theme`) with seeded demo data

## Folder Structure

```text
src/
├── assets/
│   ├── backgrounds/       # 5 generated 16:9 PNG backgrounds (swappable by filename)
│   ├── index.ts           # Static ES imports & BACKGROUND_ASSETS map
│   └── README.md          # Image specs and swap instructions
├── components/
│   ├── layout/            # AppShell (sidebar, mobile drawer, navbar, role switcher)
│   ├── student/           # TicketDetailDrawer (shared by student & faculty triage)
│   └── ui/                # GlassBackground, GlassCard, ModalDialog, Badge, ProgressStepper,
│                          # ImageUploadPreview, ToastContainer, EmptyState, CommandPalette, NotificationDrawer
├── context/
│   └── AppContext.tsx     # Unified state, CRUD actions, theme sync, localStorage persistence
├── data/
│   └── seed.ts            # Demo personas, buildings, staff, 12 tickets, 8 Lost & Found items, SLA trends
├── pages/
│   ├── LandingPage.tsx          # Split-screen glassmorphic login & role selector
│   ├── StudentDashboardPage.tsx # KPI cards, quick categories, active tickets, timeline, FAB
│   ├── SubmitTicketPage.tsx     # Issue reporting form with photo preview & live card preview
│   ├── MyTicketsPage.tsx        # Search, status/category filters, progress steppers, drawer
│   ├── FacultyDashboardPage.tsx # Executive KPIs, SLA alerts, 3 Recharts charts, CSV export
│   ├── TicketTriagePage.tsx     # Responsive table + Kanban board, staff routing, bulk actions
│   ├── LostFoundPage.tsx        # Public gallery, smart match suggestions, claim verification
│   └── SettingsPage.tsx         # Theme toggle, role switcher, demo data reset
├── types/
│   └── index.ts           # All domain TypeScript interfaces & unions
└── utils/
    ├── format.ts          # Dates, SLA status calculation, formula-safe CSV export
    ├── matching.ts        # Smart opposite-item Lost & Found match scorer
    └── storage.ts         # Safe localStorage helpers
```

## Key Design Decisions

1. **Zero External Backend Required:** Runs standalone in the browser with `localStorage` persistence and instant demo data reset.
2. **Swappable Background Pipeline:** All portal backdrops live in `src/assets/backgrounds/` and are imported statically via `src/assets/index.ts`, with layered CSS mesh-gradient fallbacks inside `<GlassBackground />`.
3. **Accessible Native Overlays:** All modals, drawers, and the `Cmd+K` / `Ctrl+K` command palette use native `<dialog>` elements with scroll containment and light-dismiss fallback.
