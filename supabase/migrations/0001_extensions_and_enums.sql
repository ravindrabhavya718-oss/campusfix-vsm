-- 0001_extensions_and_enums.sql
-- Core extensions and strongly-typed enumerations for CampusFix (VSM College, Ravulapalem)

create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

do $$ begin
  create type public.app_role as enum (
    'student',
    'faculty',
    'campus_staff',
    'department_admin',
    'super_admin'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.account_status as enum (
    'pending_verification',
    'active',
    'suspended',
    'rejected'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.complaint_status as enum (
    'submitted',
    'reviewed',
    'assigned',
    'in_progress',
    'resolved',
    'closed',
    'rejected',
    'reopened',
    'escalated'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.complaint_priority as enum (
    'low',
    'medium',
    'high',
    'urgent'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.lost_found_status as enum (
    'open',
    'claim_pending',
    'verified',
    'handed_over',
    'archived',
    'rejected'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.claim_status as enum (
    'pending',
    'verified',
    'rejected',
    'handed_over',
    'cancelled'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.notice_priority as enum (
    'normal',
    'important',
    'urgent'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.notice_status as enum (
    'draft',
    'pending_approval',
    'published',
    'archived'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.notification_channel as enum (
    'in_app',
    'email',
    'push',
    'sms'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.staff_availability as enum (
    'available',
    'busy',
    'on_leave',
    'offline'
  );
exception
  when duplicate_object then null;
end $$;
