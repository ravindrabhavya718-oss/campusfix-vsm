# Project Architecture — CampusFix

## 1. Architectural Overview

CampusFix follows a modular React + TypeScript Single-Page Application (PWA) architecture backed by Supabase (PostgreSQL with Row Level Security, Supabase Auth, Supabase Storage, and Deno Edge Functions).

```
Browser (React 19 + TypeScript Strict + Vite + Tailwind v4 + PWA)
  ├── Public / Auth Routes (/login, /register, /reset-password)
  ├── AuthGuard (Account status & role gating + backend RLS enforcement)
  └── Feature Modules
        ├── dashboards/ (HomeDashboardPage, StaffTaskBoardPage, DepartmentConsolePage, SuperAdminPage)
        ├── complaints/ (SubmitComplaintPage, ComplaintsListPage, ComplaintDetailPage)
        ├── lost-found/ (LostFoundPage)
        ├── notices/ (NoticesPage)
        ├── transport/ (TransportPage)
        ├── directory/ (CampusDirectoryPage)
        ├── notifications/ (NotificationsPage)
        └── analytics/ (AnalyticsPage)
              │
              ▼
Supabase Backend
  ├── PostgreSQL 15 + RLS + Triggers + RPCs (supabase/migrations/0001..0005)
  ├── Private Storage Buckets (signed URL access only)
  └── Edge Functions (submit-anonymous-complaint, bulk-import-users, admin-user-actions, dispatch-notification)
```

## 2. Key Design Decisions

1. **Database-First Authorization:** Every table enables Row Level Security (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`). Frontend route guards (`RequireAuth`) improve UX, while PostgreSQL policies enforce data isolation.
2. **Strict Separation of Anonymous Reports:** `complaints.reporter_id` is constrained by `chk_anonymous_no_reporter` to be `NULL` whenever `is_anonymous = true`. Any optional tracking linkage resides in `anonymous_reports`, to which staff and department administrators have zero `SELECT` privileges.
3. **No Fabricated Institutional Data:** Departments, locations, bus routes, and user records are never pre-populated with guessed KIET College data. Super Administrators configure verified institutional records via the Admin Console or validated CSV imports.
4. **Honest External Integration Boundaries:** Email, Push, SMS, OTP, and GPS providers check for configured credentials at runtime and report `skipped_unconfigured` / `Not Configured` rather than simulating delivery.
5. **Cross-Platform Bundler Compatibility (`@rollup/wasm-node`):** Native `.node` Rollup addons can be blocked by Windows Application Control policies; `package.json` maps `rollup` to `@rollup/wasm-node` via npm `overrides` so builds and Vitest tests run deterministically without requiring unsigned native binary execution.
