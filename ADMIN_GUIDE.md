# Administrator & Faculty Guide — KIET CampusFix

This guide covers the **Faculty / Admin** workspace for **KIET College (Kakinada Institute of Engineering & Technology), Korangi**.

## Signing In

- **Local demo:** Select the Faculty persona or use the role switcher. These seeded identities are for demonstration only.
- **Supabase:** Sign in with an existing email/password account that a trusted administrator has promoted to `faculty`. Self-registration always creates a Student account. Follow [Supabase Setup](SUPABASE_SETUP.md) to configure the backend and assign the initial faculty role.

The app does not grant faculty access based on a client-side role switch or user metadata.

## Executive Analytics Dashboard

- Review KPI cards for **Active Queue**, **Avg Resolution**, **SLA Compliance %**, and **Overdue SLA**.
- Use the **Active SLA Breach & Risk Alerts** strip to open overdue or at-risk tickets.
- Inspect the Recharts visualizations for resolution time, ticket category, and building hotspots.
- Use **Export CSV** to download a spreadsheet-safe report.

## Ticket Triage & Management Console

- Toggle between **Table View** and **Kanban Board View** (`Open`, `In Progress`, `Resolved`, `Closed`).
- Filter by search query, status, or priority.
- Update status, priority, or staff assignment. Changes are recorded in the ticket timeline.
- Select multiple rows for **Bulk Status Updates** or export only selected tickets.
- Use the Triage Drawer to add faculty-only **Internal Notes**.

## Lost & Found Claim Approval

The item owner or faculty can review pending verification claims. Approving a claim marks the item returned and rejects other pending claims; rejecting a claim leaves the item available.
