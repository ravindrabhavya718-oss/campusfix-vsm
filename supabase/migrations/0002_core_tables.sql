-- 0002_core_tables.sql
-- Normalized relational schema for CampusFix

-- 1. Institution Settings (Singleton configuration row; never stores private secrets)
create table if not exists public.institution_settings (
  id uuid primary key default gen_random_uuid(),
  institution_name text not null default 'VSM College, Ravulapalem',
  institution_location text not null default 'Ravulapalem, Andhra Pradesh, India',
  official_website text,
  support_email text,
  disclaimer_text text not null default 'CampusFix platform configured for VSM College, Ravulapalem. Official college notices are published only by authorized administrators.',
  reopen_window_days integer not null default 7 check (reopen_window_days between 1 and 90),
  max_attachment_mb integer not null default 5 check (max_attachment_mb between 1 and 20),
  allowed_mime_types text[] not null default array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  allow_anonymous_reporting boolean not null default true,
  require_admin_approval_for_notices boolean not null default true,
  require_admin_approval_for_registrations boolean not null default true,
  otp_provider_configured boolean not null default false,
  email_provider_configured boolean not null default false,
  push_provider_configured boolean not null default false,
  sms_provider_configured boolean not null default false,
  gps_provider_configured boolean not null default false,
  gps_provider_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Departments (Admin-configured; no fabricated institutional structures)
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (char_length(trim(code)) between 2 and 24),
  name text not null unique check (char_length(trim(name)) between 2 and 120),
  description text,
  contact_email text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Profiles (linked 1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  institutional_id text unique,
  enrollment_number text unique,
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  email text not null unique,
  phone text,
  department_id uuid references public.departments(id) on delete set null,
  academic_year_or_designation text,
  avatar_url text,
  account_status public.account_status not null default 'pending_verification',
  onboarding_notes text,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  suspended_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_department on public.profiles(department_id);
create index if not exists idx_profiles_status on public.profiles(account_status);

-- 4. User Roles (Multi-role support, enforced server-side)
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.app_role not null,
  department_id uuid references public.departments(id) on delete set null,
  assigned_by uuid references public.profiles(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, role, department_id)
);

create index if not exists idx_user_roles_user on public.user_roles(user_id) where is_active = true;
create index if not exists idx_user_roles_role on public.user_roles(role) where is_active = true;

-- 5. Role Permissions Matrix
create table if not exists public.role_permissions (
  id uuid primary key default gen_random_uuid(),
  role public.app_role not null,
  permission_key text not null,
  description text not null,
  created_at timestamptz not null default now(),
  unique (role, permission_key)
);

-- 6. Staff Profiles
create table if not exists public.staff_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  department_id uuid references public.departments(id) on delete set null,
  employee_code text unique,
  designation text not null default 'Campus Support Staff',
  specialization text,
  availability public.staff_availability not null default 'available',
  max_active_tasks integer not null default 10 check (max_active_tasks between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_staff_department on public.staff_profiles(department_id);

-- 7. Campus Locations (Buildings, Blocks, Classrooms, Labs, Facilities)
create table if not exists public.campus_locations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  building text,
  block text,
  floor text,
  room_number text,
  location_type text not null default 'facility' check (
    location_type in ('building', 'block', 'classroom', 'laboratory', 'facility', 'hostel', 'canteen', 'transport_bay', 'sports', 'office', 'other')
  ),
  department_id uuid references public.departments(id) on delete set null,
  description text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  is_verified boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_locations_active on public.campus_locations(is_active, location_type);

-- 8. Complaint Categories (Configurable by Super Admin)
create table if not exists public.complaint_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique check (char_length(trim(name)) between 2 and 100),
  description text,
  default_department_id uuid references public.departments(id) on delete set null,
  sla_hours integer not null default 48 check (sla_hours between 1 and 720),
  is_active boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Complaints
create sequence if not exists public.complaint_ref_seq start 1001;

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  -- NULL for anonymous complaints so ordinary staff/department queries cannot resolve reporter identity
  reporter_id uuid references public.profiles(id) on delete set null,
  is_anonymous boolean not null default false,
  category_id uuid not null references public.complaint_categories(id) on delete restrict,
  location_id uuid references public.campus_locations(id) on delete set null,
  custom_location_note text,
  department_id uuid references public.departments(id) on delete set null,
  assigned_staff_id uuid references public.profiles(id) on delete set null,
  title text not null check (char_length(trim(title)) between 5 and 160),
  description text not null check (char_length(trim(description)) between 15 and 4000),
  priority public.complaint_priority not null default 'medium',
  status public.complaint_status not null default 'submitted',
  resolution_summary text,
  rejection_reason text,
  escalation_reason text,
  sla_due_at timestamptz,
  resolved_at timestamptz,
  closed_at timestamptz,
  reopened_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_anonymous_no_reporter check (
    (is_anonymous = false and reporter_id is not null) or
    (is_anonymous = true and reporter_id is null)
  )
);

create index if not exists idx_complaints_reporter on public.complaints(reporter_id) where reporter_id is not null;
create index if not exists idx_complaints_status on public.complaints(status, priority);
create index if not exists idx_complaints_dept on public.complaints(department_id, status);
create index if not exists idx_complaints_staff on public.complaints(assigned_staff_id, status);
create index if not exists idx_complaints_created on public.complaints(created_at desc);

-- 10. Isolated Anonymous Reports Mapping (Strictly protected from staff & department admins)
create table if not exists public.anonymous_reports (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null unique references public.complaints(id) on delete cascade,
  tracking_token_hash text not null unique,
  -- Encrypted or opaque reference stored only for abuse/safety escalation audit; never exposed in standard queries
  reporter_user_id uuid references public.profiles(id) on delete set null,
  submitted_role public.app_role,
  anonymity_notice_acknowledged_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 11. Complaint Assignments
create table if not exists public.complaint_assignments (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  department_id uuid references public.departments(id) on delete set null,
  staff_user_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid not null references public.profiles(id) on delete restrict,
  notes text,
  is_active boolean not null default true,
  assigned_at timestamptz not null default now(),
  unassigned_at timestamptz
);

create index if not exists idx_assignments_complaint on public.complaint_assignments(complaint_id, is_active);
create index if not exists idx_assignments_staff on public.complaint_assignments(staff_user_id, is_active);

-- 12. Complaint Comments
create table if not exists public.complaint_comments (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  author_display_role text not null,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  is_internal boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_comments_complaint on public.complaint_comments(complaint_id, created_at);

-- 13. Complaint Attachments
create table if not exists public.complaint_attachments (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  uploaded_by uuid references public.profiles(id) on delete set null,
  storage_bucket text not null check (storage_bucket in ('complaint-attachments', 'staff-evidence')),
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  file_size_bytes integer not null check (file_size_bytes > 0 and file_size_bytes <= 10485760),
  is_resolution_evidence boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_attachments_complaint on public.complaint_attachments(complaint_id);

-- 14. Complaint Status History
create table if not exists public.complaint_status_history (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  from_status public.complaint_status,
  to_status public.complaint_status not null,
  changed_by uuid references public.profiles(id) on delete set null,
  change_reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_history_complaint on public.complaint_status_history(complaint_id, created_at);

-- 15. Lost Items
create table if not exists public.lost_items (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 3 and 140),
  description text not null check (char_length(trim(description)) between 10 and 2000),
  category text not null,
  location_id uuid references public.campus_locations(id) on delete set null,
  location_note text,
  lost_date date not null,
  image_path text,
  status public.lost_found_status not null default 'open',
  moderated_by uuid references public.profiles(id) on delete set null,
  moderation_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_lost_items_status on public.lost_items(status, created_at desc);

-- 16. Found Items
create table if not exists public.found_items (
  id uuid primary key default gen_random_uuid(),
  finder_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 3 and 140),
  description text not null check (char_length(trim(description)) between 10 and 2000),
  category text not null,
  location_id uuid references public.campus_locations(id) on delete set null,
  location_note text,
  found_date date not null,
  handover_desk text not null default 'Campus Security / Student Support Desk',
  image_path text,
  status public.lost_found_status not null default 'open',
  moderated_by uuid references public.profiles(id) on delete set null,
  moderation_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_found_items_status on public.found_items(status, created_at desc);

-- 17. Claim Requests (Privacy-safe verification without leaking personal phone/email)
create table if not exists public.claim_requests (
  id uuid primary key default gen_random_uuid(),
  found_item_id uuid references public.found_items(id) on delete cascade,
  lost_item_id uuid references public.lost_items(id) on delete cascade,
  claimant_id uuid not null references public.profiles(id) on delete cascade,
  ownership_proof text not null check (char_length(trim(ownership_proof)) between 10 and 2000),
  status public.claim_status not null default 'pending',
  reviewed_by uuid references public.profiles(id) on delete set null,
  review_notes text,
  handover_code text,
  handed_over_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_claim_target check (
    (found_item_id is not null and lost_item_id is null) or
    (found_item_id is null and lost_item_id is not null)
  )
);

create index if not exists idx_claims_claimant on public.claim_requests(claimant_id, status);

-- 18. Announcements & Notices
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 5 and 200),
  body text not null check (char_length(trim(body)) between 10 and 8000),
  category text not null default 'general' check (
    category in ('general', 'academic', 'examination', 'department', 'event', 'transport', 'maintenance', 'safety')
  ),
  priority public.notice_priority not null default 'normal',
  status public.notice_status not null default 'draft',
  department_id uuid references public.departments(id) on delete set null,
  author_id uuid not null references public.profiles(id) on delete restrict,
  approved_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  expires_at timestamptz,
  attachment_path text,
  attachment_name text,
  is_official_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_announcements_status on public.announcements(status, published_at desc);

-- 19. Announcement Audiences
create table if not exists public.announcement_audiences (
  id uuid primary key default gen_random_uuid(),
  announcement_id uuid not null references public.announcements(id) on delete cascade,
  target_role public.app_role,
  target_department_id uuid references public.departments(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists idx_ann_audiences_ann on public.announcement_audiences(announcement_id);

-- 20. Announcement Read Receipts
create table if not exists public.announcement_reads (
  announcement_id uuid not null references public.announcements(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (announcement_id, user_id)
);

-- 21. Transport Routes & Stops (Admin-configured only; zero invented data)
create table if not exists public.transport_routes (
  id uuid primary key default gen_random_uuid(),
  route_code text not null unique,
  route_name text not null,
  vehicle_registration text,
  driver_name text,
  driver_staff_user_id uuid references public.profiles(id) on delete set null,
  capacity integer check (capacity is null or capacity > 0),
  schedule_notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transport_stops (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.transport_routes(id) on delete cascade,
  stop_name text not null,
  stop_order integer not null check (stop_order >= 1),
  scheduled_pickup_time text,
  scheduled_drop_time text,
  landmark text,
  created_at timestamptz not null default now(),
  unique (route_id, stop_order)
);

-- 22. Notifications & Device Tokens
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  category text not null default 'system',
  reference_type text,
  reference_id uuid,
  channel public.notification_channel not null default 'in_app',
  external_delivery_status text not null default 'in_app_only' check (
    external_delivery_status in ('in_app_only', 'queued', 'delivered', 'skipped_unconfigured', 'failed')
  ),
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, is_read, created_at desc);

create table if not exists public.device_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  platform text not null check (platform in ('web_push', 'android', 'ios')),
  token_or_subscription text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, token_or_subscription)
);

-- 23. Immutable Audit Logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs(entity_type, entity_id);

-- 24. CSV Import Batches
create table if not exists public.import_batches (
  id uuid primary key default gen_random_uuid(),
  imported_by uuid not null references public.profiles(id) on delete restrict,
  import_type text not null check (import_type in ('students', 'faculty_staff', 'locations')),
  total_rows integer not null,
  accepted_rows integer not null,
  rejected_rows integer not null,
  error_summary jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
