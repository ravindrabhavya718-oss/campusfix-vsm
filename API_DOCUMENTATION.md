# API & Client Actions Reference — KIET CampusFix

**KIET CampusFix** runs fully client-side with typed context actions exported by `useApp()` in [`src/context/AppContext.tsx`](./src/context/AppContext.tsx).

## Navigation & Session

- `loginAs(role, targetRoute?)` — Signs in as `student`, `faculty`, or `guest` and routes to the default workspace.
- `switchRole(role)` — Instantly switches active role from the sidebar, settings, or command palette.
- `logout()` — Returns to the split-screen login page.
- `navigate(route, entityId?)` — Switches workspace page and optionally focuses a ticket or Lost & Found item.
- `toggleTheme()` / `setTheme('dark' | 'light')` — Syncs document theme, `<meta name="color-scheme">`, and `localStorage`.

## Ticket Actions

- `createTicket(input)` — Generates `KT-XXXX`, calculates SLA target from priority, appends ticket and notification.
- `updateTicket(ticketId, updates, summary?)` — Updates status, priority (recalculates SLA due time), or assigned staff ID and logs a timeline event.
- `bulkUpdateTicketStatus(ticketIds, status)` — Moves multiple selected tickets in one action.
- `addTicketComment(ticketId, message, isInternal?)` — Posts a public comment or a faculty-only internal note.

## Lost & Found Actions

- `createLostFoundItem(input)` — Publishes a new Lost or Found card (`LF-XXX`) and raises a notification.
- `submitClaim(itemId, answer, note)` — Records a pending verification claim against an item.
- `reviewClaim(itemId, claimId, 'Approved' | 'Rejected')` — Approves (marks item returned & rejects competing pending claims) or rejects a claim.

## Utilities

- `exportTicketsToCsv(tickets, getStaffName)` ([`src/utils/format.ts`](./src/utils/format.ts)) — Formula-injection-safe CSV download (`kiet-campusfix-tickets-YYYY-MM-DD.csv`).
- `findMatchSuggestions(target, allItems)` ([`src/utils/matching.ts`](./src/utils/matching.ts)) — Weighted category, building, keyword, and date-proximity match scorer.
