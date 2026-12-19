# API & Client Actions Reference — KIET CampusFix

The UI consumes typed state and actions from `useApp()` in [`src/context/AppContext.tsx`](./src/context/AppContext.tsx). The provider uses seeded `localStorage` state when Supabase is unconfigured and Supabase Auth/Postgres/Storage when both public Supabase environment variables are set.

## Navigation & Session

- `navigate(route, entityId?)` — Opens a workspace route and optionally focuses a ticket or Lost & Found item; inaccessible routes are rejected with a warning toast.
- `loginAs(role, targetRoute?)` / `switchRole(role)` — Select demo personas only. With Supabase configured, role switching is blocked; `loginAs('guest')` starts an anonymous Auth session.
- `signIn(email, password, expectedRole)` — Signs in with email/password and verifies the account's database role.
- `signUp(name, email, password)` — Creates a Student account and directs the confirmation link back to the current app URL. Returns `false` when email confirmation is required before sign-in; allow that URL in Supabase Auth settings.
- `signInAsGuest(name)` — Starts a passwordless anonymous Supabase Auth session for Lost & Found.
- `requestPasswordReset(email)` — Requests a Supabase password reset email; demo mode reports that password reset is unavailable.
- `logout()` — Signs out of Supabase or clears the local demo session.
- `toggleTheme()` / `setTheme('dark' | 'light')` — Updates the document theme and persists the preference in `localStorage`.

## Ticket Actions

- `createTicket(input)` — Creates a ticket and associated ownership link/timeline in Supabase mode, or updates local demo state. Returns the created ticket or `null` on failure.
- `updateTicket(ticketId, updates, summary?)` — Updates status, priority, or staff assignment and logs a timeline event. Returns whether the operation succeeded.
- `bulkUpdateTicketStatus(ticketIds, status)` — Updates selected ticket statuses; returns whether the operation succeeded.
- `addTicketComment(ticketId, message, isInternal?)` — Adds a public comment or faculty-only internal note.

## Lost & Found Actions

- `createLostFoundItem(input)` — Creates a Lost or Found listing and returns it, or `null` on failure.
- `submitClaim(itemId, answer, note)` — Submits a claim for a listed item.
- `reviewClaim(itemId, claimId, 'Approved' | 'Rejected')` — Lets the item owner or faculty review a claim. Approval marks the item returned and rejects competing pending claims.

## Notifications & Utilities

- `markNotificationRead(id)`, `markAllNotificationsRead()`, and `clearNotifications()` — Update the current user's notification inbox.
- `exportTicketsToCsv(tickets, getStaffName)` ([`src/utils/format.ts`](./src/utils/format.ts)) — Downloads a formula-injection-safe CSV report.
- `findMatchSuggestions(target, allItems)` ([`src/utils/matching.ts`](./src/utils/matching.ts)) — Scores Lost & Found matches using category, building, keywords, and date proximity.

Backend errors are shown through the app's toast notifications. The browser Supabase key is public; database authorization depends on the migration's RLS policies and guarded RPC functions.
