# State Schema & Local Persistence — KIET CampusFix

All application data in **KIET CampusFix** is typed in [`src/types/index.ts`](./src/types/index.ts), seeded from [`src/data/seed.ts`](./src/data/seed.ts), and persisted in browser `localStorage` via [`src/utils/storage.ts`](./src/utils/storage.ts).

## Storage Keys

| Key | Contents |
| --- | --- |
| `kiet-campusfix-state-v1` | `role`, `isAuthenticated`, `activeRoute`, `tickets[]`, `lostFoundItems[]`, `notifications[]` |
| `kiet-campusfix-theme` | `'dark'` (default) or `'light'` |

## Primary Entities

- **`Ticket`**: ID (`KT-XXXX`), title, description, category, building, room, priority, status (`Open` / `In Progress` / `Resolved` / `Closed`), anonymous flag, assigned staff ID, optional photo data URL, `slaDueAt`, `resolvedAt`, public `comments[]`, faculty-only `internalNotes[]`, and `timeline[]`.
- **`LostFoundItem`**: ID (`LF-XXX`), `kind` (`lost` / `found`), title, description, category, building, spot, `dateOccurred`, contact preference & value, `verificationQuestion`, optional image data URL, `tags[]`, `resolved`, and `claims[]`.
- **`ClaimRequest`**: ID, claimant details, verification `answer`, pickup `note`, `status` (`Pending` / `Approved` / `Rejected`), timestamps.
- **`NotificationItem`**: ID, title, message, read state, kind (`ticket` / `sla` / `lost-found` / `system`), `targetRoute`, optional `targetId`.

## Resetting Data

Users can click **Restore Seed Data** inside **Settings** or run **Reset Demo Data** from the `Cmd+K` / `Ctrl+K` command palette.
