# API & Edge Function Documentation — CampusFix

## 1. Supabase PostgREST & RPC Endpoints

All standard CRUD operations execute through `@supabase/supabase-js` under authenticated JWTs and PostgreSQL RLS policies.

### `POST /rest/v1/rpc/lookup_anonymous_complaint`
- **Auth:** Authenticated user
- **Parameters:** `{ "p_reference_code": "CF-2026-001001", "p_tracking_token": "<token>" }`
- **Returns:** `{ id, reference_code, title, status, priority, resolution_summary, created_at, updated_at }` without exposing reporter identity.

## 2. Supabase Edge Functions (`supabase/functions/`)

### `POST /functions/v1/submit-anonymous-complaint`
- **Auth:** Active authenticated user JWT (`Authorization: Bearer <token>`)
- **Rate Limit:** 5 requests/hour per user
- **Payload:** `{ title, description, category_id, location_id?, custom_location_note?, priority, link_to_account_tracking? }`
- **Response (201):** `{ complaint_id, reference_code, tracking_token, status, created_at }`

### `POST /functions/v1/admin-user-actions`
- **Auth:** `super_admin` JWT required
- **Actions:**
  - `set_account_status`: `{ action, target_user_id, status, reason? }`
  - `assign_role`: `{ action, target_user_id, role, department_id? }`
  - `audit_anonymous_escalation`: `{ action, complaint_id, justification }` (writes immutable `audit_logs` record)

### `POST /functions/v1/bulk-import-users`
- **Auth:** `super_admin` JWT required
- **Payload:** `{ import_type: "students" | "faculty_staff", rows: [...] }` (max 500 rows per batch)
- **Response:** `{ total, accepted, rejected, errors }`

### `POST /functions/v1/dispatch-notification`
- **Auth:** `super_admin` or `department_admin` JWT
- **Payload:** `{ user_id, title, body, channel: "in_app" | "email" | "push" | "sms", category?, reference_type?, reference_id? }`
- **Behavior:** Always persists an in-app notification; attempts external email only when `RESEND_API_KEY` is configured and otherwise records `external_delivery_status = 'skipped_unconfigured'`.
