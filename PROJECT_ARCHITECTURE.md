# KIET CampusFix — Project Architecture

**KIET CampusFix** is a React + TypeScript + Vite web application built for **KIET College (Kakinada Institute of Engineering & Technology), Korangi, Andhra Pradesh**, styled with a sleek glossy glassmorphic aesthetic. It supports a local demo mode and an optional Supabase-backed account/data mode.

## Tech Stack

- **UI Framework:** React 19 + TypeScript (strict mode)
- **Bundler:** Vite 6
- **Styling:** Tailwind CSS v4 + `tailwind.config.ts` design tokens + CSS custom properties (`dark` default, `light` glass toggle)
- **Motion:** Framer Motion (`<MotionConfig reducedMotion="user">`)
- **Icons:** Lucide React
- **Analytics Charts:** Recharts
- **Backend:** Supabase Auth, Postgres, Row Level Security, and Storage when `VITE_SUPABASE_URL` plus `VITE_SUPABASE_ANON_KEY` are configured
- **Demo persistence:** `localStorage` (`kiet-campusfix-state-v1`, `kiet-campusfix-theme`) with seeded data when Supabase is not configured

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
│   └── AppContext.tsx     # Unified auth/session state, CRUD actions, theme sync, demo persistence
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
├── lib/
│   ├── database.types.ts  # Supabase schema/function types
│   ├── supabase.ts        # Optional public-key Supabase client
│   └── supabase-data.ts   # Typed row adapters, queries, storage, and mutations
└── utils/
    ├── format.ts          # Dates, SLA status calculation, formula-safe CSV export
    ├── matching.ts        # Smart opposite-item Lost & Found match scorer
    └── storage.ts         # Safe localStorage helpers
supabase/
├── config.toml
└── migrations/            # KIET Postgres schema, RLS, RPCs, and Storage policies
```

## Key Design Decisions

1. **Two Persistence Modes:** Missing Supabase environment variables enables the seeded browser demo. Configuring both variables switches to Auth-backed Postgres and Storage; seeded demo records are not copied to the database.
2. **Server-Enforced Access:** Postgres RLS protects tickets, private comments, claim reviews, and notifications. Faculty roles require administrator provisioning and cannot be selected in the browser.
3. **Swappable Background Pipeline:** All portal backdrops live in `src/assets/backgrounds/` and are imported statically via `src/assets/index.ts`, with layered CSS mesh-gradient fallbacks inside `<GlassBackground />`.
4. **Accessible Native Overlays:** All modals, drawers, and the `Cmd+K` / `Ctrl+K` command palette use native `<dialog>` elements with scroll containment and light-dismiss fallback.

See [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md) for migration and account setup. The initial KIET migration is for a fresh project; do not apply it over an existing VSM database without a deliberate migration plan.
