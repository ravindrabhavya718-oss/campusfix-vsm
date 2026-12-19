# Authentication & Role Switching — KIET CampusFix

KIET CampusFix includes a sleek split-screen glassmorphic login page ([`src/pages/LandingPage.tsx`](./src/pages/LandingPage.tsx)) supporting instant client-side role-based access for **KIET College, Korangi**:

| Role | Demo Persona | Email | Access Scope |
| --- | --- | --- | --- |
| **Student** | Aarav Menon | `aarav.menon@kietgroup.com` | Student Overview, Submit Issue, My Tickets, Lost & Found, Settings |
| **Faculty / Admin** | Dr. Priya Nair | `priya.nair@kietgroup.com` | Analytics Dashboard, Ticket Triage Table/Board, Internal Notes, CSV Export, Lost & Found, Settings |
| **Guest** | Campus Visitor | Passwordless pass | Public Lost & Found Gallery, Report Item, Claim Verification, Settings |

## Features

- Segmented role tabs with Framer Motion glowing `layoutId` pill and smooth form transitions.
- Password visibility toggle, email/password validation, and *Remember session* control.
- One-click **Instant Demo Switch** pills on the login screen and a persistent role-switcher inside the sidebar and `Cmd+K` / `Ctrl+K` command palette.
- Session state persists locally in `localStorage` under `kiet-campusfix-state-v1`.

> **Production Note:** This repository is configured for client-side demo persistence. When connecting to an institutional SSO or identity provider (e.g., Google Workspace / OIDC), replace `loginAs` inside `src/context/AppContext.tsx` with your auth provider's session token exchange.
