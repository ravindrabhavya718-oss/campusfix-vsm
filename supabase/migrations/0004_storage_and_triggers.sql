-- 0004_storage_and_triggers.sql
-- Storage buckets, upload policies, automated triggers, and RPCs

-- 1. Generic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'institution_settings', 'departments', 'profiles', 'user_roles',
    'staff_profiles', 'campus_locations', 'complaint_categories',
    'complaints', 'complaint_comments', 'lost_items', 'found_items',
    'claim_requests', 'announcements', 'transport_routes', 'device_tokens'
  ]
  loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I', tbl, tbl);
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()', tbl, tbl);
  end loop;
end $$;

-- 2. Auto-generate complaint reference_code & SLA due timestamp
create or replace function public.handle_complaint_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  seq_val bigint;
  cat_sla integer;
  cat_dept uuid;
begin
  seq_val := nextval('public.complaint_ref_seq');
  new.reference_code := 'CF-' || extract(year from now())::text || '-' || lpad(seq_val::text, 6, '0');

  select sla_hours, default_department_id
    into cat_sla, cat_dept
  from public.complaint_categories
  where id = new.category_id;

  if new.department_id is null and cat_dept is not null then
    new.department_id := cat_dept;
  end if;

  if new.sla_due_at is null then
    new.sla_due_at := now() + make_interval(hours => coalesce(cat_sla, 48));
  end if;

  return new;
end;
$$;

drop trigger if exists trg_complaint_before_insert on public.complaints;
create trigger trg_complaint_before_insert
  before insert on public.complaints
  for each row execute function public.handle_complaint_before_insert();

-- 3. Automatic status history & timestamp tracking
create or replace function public.handle_complaint_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.complaint_status_history (complaint_id, from_status, to_status, changed_by, change_reason)
    values (new.id, null, new.status, case when new.is_anonymous then null else auth.uid() end, 'Complaint submitted');
    return new;
  end if;

  if new.status is distinct from old.status then
    if new.status = 'resolved' and new.resolved_at is null then
      new.resolved_at := now();
    end if;
    if new.status = 'closed' and new.closed_at is null then
      new.closed_at := now();
    end if;
    if new.status = 'reopened' then
      new.reopened_count := coalesce(old.reopened_count, 0) + 1;
      new.resolved_at := null;
      new.closed_at := null;
    end if;

    insert into public.complaint_status_history (complaint_id, from_status, to_status, changed_by, change_reason)
    values (
      new.id,
      old.status,
      new.status,
      case when new.is_anonymous and auth.uid() is not distinct from (select reporter_user_id from public.anonymous_reports where complaint_id = new.id) then null else auth.uid() end,
      coalesce(new.escalation_reason, new.rejection_reason, new.resolution_summary, 'Status updated')
    );

    -- Notify non-anonymous reporter
    if new.reporter_id is not null and new.reporter_id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid) then
      insert into public.notifications (user_id, title, body, category, reference_type, reference_id)
      values (
        new.reporter_id,
        'Complaint ' || new.reference_code || ' updated',
        'Status changed from ' || replace(old.status::text, '_', ' ') || ' to ' || replace(new.status::text, '_', ' ') || '.',
        'complaint',
        'complaint',
        new.id
      );
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_complaint_status_after_insert on public.complaints;
create trigger trg_complaint_status_after_insert
  after insert on public.complaints
  for each row execute function public.handle_complaint_status_change();

drop trigger if exists trg_complaint_status_before_update on public.complaints;
create trigger trg_complaint_status_before_update
  before update on public.complaints
  for each row execute function public.handle_complaint_status_change();

-- 4. Audit trigger on role assignments & account status changes
create or replace function public.audit_role_and_profile_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_table_name = 'user_roles' then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (
      auth.uid(),
      'user_role_' || lower(tg_op),
      'user_roles',
      coalesce(new.id, old.id),
      jsonb_build_object(
        'target_user_id', coalesce(new.user_id, old.user_id),
        'role', coalesce(new.role, old.role),
        'is_active', coalesce(new.is_active, false)
      )
    );
    return coalesce(new, old);
  end if;

  if tg_table_name = 'profiles' and new.account_status is distinct from old.account_status then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (
      auth.uid(),
      'account_status_changed',
      'profiles',
      new.id,
      jsonb_build_object('from', old.account_status, 'to', new.account_status)
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_audit_user_roles on public.user_roles;
create trigger trg_audit_user_roles
  after insert or update or delete on public.user_roles
  for each row execute function public.audit_role_and_profile_changes();

drop trigger if exists trg_audit_profile_status on public.profiles;
create trigger trg_audit_profile_status
  after update on public.profiles
  for each row execute function public.audit_role_and_profile_changes();

-- 5. Safe RPC for checking anonymous complaint status by tracking token
create or replace function public.lookup_anonymous_complaint(p_reference_code text, p_tracking_token text)
returns table (
  id uuid,
  reference_code text,
  title text,
  status public.complaint_status,
  priority public.complaint_priority,
  resolution_summary text,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  token_hash text;
begin
  token_hash := encode(digest(p_tracking_token, 'sha256'), 'hex');
  return query
  select
    c.id,
    c.reference_code,
    c.title,
    c.status,
    c.priority,
    c.resolution_summary,
    c.created_at,
    c.updated_at
  from public.complaints c
  join public.anonymous_reports ar on ar.complaint_id = c.id
  where c.reference_code = upper(trim(p_reference_code))
    and ar.tracking_token_hash = token_hash;
end;
$$;

-- 6. Storage Buckets & Policies
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('complaint-attachments', 'complaint-attachments', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('staff-evidence', 'staff-evidence', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('lost-found-images', 'lost-found-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('announcement-attachments', 'announcement-attachments', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

create policy "Authenticated active users can upload to permitted buckets"
  on storage.objects for insert
  to authenticated
  with check (
    public.is_active_user()
    and (
      bucket_id in ('complaint-attachments', 'lost-found-images')
      or (bucket_id = 'staff-evidence' and (public.has_role('campus_staff') or public.has_role('department_admin') or public.is_super_admin()))
      or (bucket_id = 'announcement-attachments' and (public.has_role('faculty') or public.has_role('department_admin') or public.is_super_admin()))
    )
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Authenticated users can read storage objects within policy"
  on storage.objects for select
  to authenticated
  using (
    public.is_active_user()
    and (
      bucket_id in ('lost-found-images', 'announcement-attachments')
      or public.is_super_admin()
      or public.has_role('department_admin')
      or public.has_role('campus_staff')
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );
