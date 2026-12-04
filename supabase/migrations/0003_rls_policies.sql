-- 0003_rls_policies.sql
-- Comprehensive Row Level Security (RLS) and server-side RBAC helper functions

-- Helper functions executed with SECURITY DEFINER and locked search_path
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.account_status = 'active'
  );
$$;

create or replace function public.has_role(target_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = auth.uid()
      and ur.role = target_role
      and ur.is_active = true
      and p.account_status = 'active'
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_role('super_admin'::public.app_role);
$$;

create or replace function public.is_department_admin_for(dept_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = auth.uid()
      and ur.role = 'department_admin'
      and ur.is_active = true
      and p.account_status = 'active'
      and (ur.department_id is null or ur.department_id = dept_id)
  );
$$;

create or replace function public.is_assigned_staff_for(target_complaint_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.complaints c
    where c.id = target_complaint_id
      and c.assigned_staff_id = auth.uid()
  )
  or exists (
    select 1
    from public.complaint_assignments ca
    where ca.complaint_id = target_complaint_id
      and ca.staff_user_id = auth.uid()
      and ca.is_active = true
  );
$$;

create or replace function public.is_anonymous_owner(target_complaint_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.anonymous_reports ar
    where ar.complaint_id = target_complaint_id
      and ar.reporter_user_id = auth.uid()
  );
$$;

-- Enable RLS on every table
alter table public.institution_settings enable row level security;
alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.staff_profiles enable row level security;
alter table public.campus_locations enable row level security;
alter table public.complaint_categories enable row level security;
alter table public.complaints enable row level security;
alter table public.anonymous_reports enable row level security;
alter table public.complaint_assignments enable row level security;
alter table public.complaint_comments enable row level security;
alter table public.complaint_attachments enable row level security;
alter table public.complaint_status_history enable row level security;
alter table public.lost_items enable row level security;
alter table public.found_items enable row level security;
alter table public.claim_requests enable row level security;
alter table public.announcements enable row level security;
alter table public.announcement_audiences enable row level security;
alter table public.announcement_reads enable row level security;
alter table public.transport_routes enable row level security;
alter table public.transport_stops enable row level security;
alter table public.notifications enable row level security;
alter table public.device_tokens enable row level security;
alter table public.audit_logs enable row level security;
alter table public.import_batches enable row level security;

-- 1. institution_settings
create policy "Institution settings readable by authenticated users"
  on public.institution_settings for select
  to authenticated
  using (true);

create policy "Institution settings readable by anon for public branding"
  on public.institution_settings for select
  to anon
  using (true);

create policy "Institution settings managed by super_admin"
  on public.institution_settings for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 2. departments
create policy "Departments readable by authenticated users"
  on public.departments for select
  to authenticated
  using (is_active = true or public.is_super_admin());

create policy "Departments managed by super_admin"
  on public.departments for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 3. profiles
create policy "Users can view their own profile"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

create policy "Admins and dept admins can view profiles within scope"
  on public.profiles for select
  to authenticated
  using (
    public.is_super_admin()
    or (
      public.has_role('department_admin')
      and (
        department_id is null
        or public.is_department_admin_for(department_id)
      )
    )
  );

create policy "Users can insert own profile during onboarding"
  on public.profiles for insert
  to authenticated
  with check (
    id = auth.uid()
    and account_status = 'pending_verification'
  );

create policy "Users can update safe fields on own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and account_status = (select p.account_status from public.profiles p where p.id = auth.uid())
  );

create policy "Super admin can manage all profiles"
  on public.profiles for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 4. user_roles
create policy "Users can view their own roles"
  on public.user_roles for select
  to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

create policy "Department admins can view staff roles in their department"
  on public.user_roles for select
  to authenticated
  using (
    public.has_role('department_admin')
    and role in ('campus_staff', 'faculty')
    and (department_id is null or public.is_department_admin_for(department_id))
  );

create policy "Only super_admin can mutate user_roles"
  on public.user_roles for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 5. role_permissions
create policy "Role permissions readable by authenticated users"
  on public.role_permissions for select
  to authenticated
  using (true);

create policy "Role permissions managed by super_admin"
  on public.role_permissions for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 6. staff_profiles
create policy "Staff profiles readable by active staff and admins"
  on public.staff_profiles for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_super_admin()
    or public.is_department_admin_for(department_id)
  );

create policy "Staff can update own availability"
  on public.staff_profiles for update
  to authenticated
  using (user_id = auth.uid() and public.has_role('campus_staff'))
  with check (user_id = auth.uid());

create policy "Admins can manage staff_profiles"
  on public.staff_profiles for all
  to authenticated
  using (public.is_super_admin() or public.is_department_admin_for(department_id))
  with check (public.is_super_admin() or public.is_department_admin_for(department_id));

-- 7. campus_locations
create policy "Locations readable by active authenticated users"
  on public.campus_locations for select
  to authenticated
  using (is_active = true or public.is_super_admin());

create policy "Locations managed by super_admin"
  on public.campus_locations for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 8. complaint_categories
create policy "Categories readable by active authenticated users"
  on public.complaint_categories for select
  to authenticated
  using (is_active = true or public.is_super_admin());

create policy "Categories managed by super_admin"
  on public.complaint_categories for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 9. complaints
create policy "Reporters can view their own non-anonymous complaints"
  on public.complaints for select
  to authenticated
  using (
    public.is_active_user()
    and (
      reporter_id = auth.uid()
      or (is_anonymous = true and public.is_anonymous_owner(id))
    )
  );

create policy "Staff can view assigned complaints"
  on public.complaints for select
  to authenticated
  using (
    public.has_role('campus_staff')
    and public.is_assigned_staff_for(id)
  );

create policy "Department admins can view department complaints"
  on public.complaints for select
  to authenticated
  using (
    public.has_role('department_admin')
    and department_id is not null
    and public.is_department_admin_for(department_id)
  );

create policy "Super admins can view all complaints"
  on public.complaints for select
  to authenticated
  using (public.is_super_admin());

create policy "Active users can submit identified complaints"
  on public.complaints for insert
  to authenticated
  with check (
    public.is_active_user()
    and is_anonymous = false
    and reporter_id = auth.uid()
    and status = 'submitted'
  );

create policy "Reporters can update own complaint only for reopening or adding details"
  on public.complaints for update
  to authenticated
  using (
    public.is_active_user()
    and (reporter_id = auth.uid() or (is_anonymous = true and public.is_anonymous_owner(id)))
  )
  with check (
    (reporter_id = auth.uid() or (is_anonymous = true and public.is_anonymous_owner(id)))
    and status in ('submitted', 'reopened', 'closed')
  );

create policy "Assigned staff can update task progress"
  on public.complaints for update
  to authenticated
  using (
    public.has_role('campus_staff')
    and public.is_assigned_staff_for(id)
  )
  with check (
    status in ('in_progress', 'resolved', 'escalated')
  );

create policy "Department admins and super admins can manage complaints"
  on public.complaints for update
  to authenticated
  using (
    public.is_super_admin()
    or (department_id is not null and public.is_department_admin_for(department_id))
  )
  with check (
    public.is_super_admin()
    or (department_id is not null and public.is_department_admin_for(department_id))
  );

-- 10. anonymous_reports (STRICT isolation: NO staff, NO dept_admin, NO faculty access!)
create policy "Only super_admin can inspect anonymous report audit linkage"
  on public.anonymous_reports for select
  to authenticated
  using (public.is_super_admin());

-- Note: Inserts into anonymous_reports happen only through the SECURITY DEFINER RPC or Edge Function
create policy "Deny direct client insert/update/delete on anonymous_reports"
  on public.anonymous_reports for all
  to authenticated
  using (public.is_super_admin())
  with check (false);

-- 11. complaint_assignments
create policy "Assignments readable by authorized participants"
  on public.complaint_assignments for select
  to authenticated
  using (
    public.is_super_admin()
    or staff_user_id = auth.uid()
    or public.is_department_admin_for(department_id)
  );

create policy "Admins can manage assignments"
  on public.complaint_assignments for all
  to authenticated
  using (public.is_super_admin() or public.is_department_admin_for(department_id))
  with check (public.is_super_admin() or public.is_department_admin_for(department_id));

-- 12. complaint_comments
create policy "Comments readable by authorized participants (internal notes hidden from reporters)"
  on public.complaint_comments for select
  to authenticated
  using (
    public.is_super_admin()
    or exists (
      select 1 from public.complaints c
      where c.id = complaint_id
        and (
          (public.is_department_admin_for(c.department_id) or public.is_assigned_staff_for(c.id))
          or (
            is_internal = false
            and (c.reporter_id = auth.uid() or (c.is_anonymous = true and public.is_anonymous_owner(c.id)))
          )
        )
    )
  );

create policy "Authorized users can post comments"
  on public.complaint_comments for insert
  to authenticated
  with check (
    public.is_active_user()
    and (
      public.is_super_admin()
      or exists (
        select 1 from public.complaints c
        where c.id = complaint_id
          and (
            public.is_department_admin_for(c.department_id)
            or public.is_assigned_staff_for(c.id)
            or (
              is_internal = false
              and (c.reporter_id = auth.uid() or (c.is_anonymous = true and public.is_anonymous_owner(c.id)))
            )
          )
      )
    )
  );

-- 13. complaint_attachments
create policy "Attachments readable by complaint participants"
  on public.complaint_attachments for select
  to authenticated
  using (
    public.is_super_admin()
    or exists (
      select 1 from public.complaints c
      where c.id = complaint_id
        and (
          c.reporter_id = auth.uid()
          or (c.is_anonymous = true and public.is_anonymous_owner(c.id))
          or public.is_department_admin_for(c.department_id)
          or public.is_assigned_staff_for(c.id)
        )
    )
  );

create policy "Attachments uploadable by complaint participants"
  on public.complaint_attachments for insert
  to authenticated
  with check (
    public.is_active_user()
    and exists (
      select 1 from public.complaints c
      where c.id = complaint_id
        and (
          c.reporter_id = auth.uid()
          or (c.is_anonymous = true and public.is_anonymous_owner(c.id))
          or public.is_department_admin_for(c.department_id)
          or public.is_assigned_staff_for(c.id)
          or public.is_super_admin()
        )
    )
  );

-- 14. complaint_status_history
create policy "Status history readable by complaint participants"
  on public.complaint_status_history for select
  to authenticated
  using (
    public.is_super_admin()
    or exists (
      select 1 from public.complaints c
      where c.id = complaint_id
        and (
          c.reporter_id = auth.uid()
          or (c.is_anonymous = true and public.is_anonymous_owner(c.id))
          or public.is_department_admin_for(c.department_id)
          or public.is_assigned_staff_for(c.id)
        )
    )
  );

-- 15. lost_items & 16. found_items
create policy "Lost items readable by active authenticated users"
  on public.lost_items for select
  to authenticated
  using (
    (public.is_active_user() and status <> 'rejected')
    or reporter_id = auth.uid()
    or public.is_super_admin()
    or public.has_role('department_admin')
  );

create policy "Active users can report lost items"
  on public.lost_items for insert
  to authenticated
  with check (public.is_active_user() and reporter_id = auth.uid());

create policy "Reporters and admins can update lost items"
  on public.lost_items for update
  to authenticated
  using (reporter_id = auth.uid() or public.is_super_admin() or public.has_role('department_admin'))
  with check (reporter_id = auth.uid() or public.is_super_admin() or public.has_role('department_admin'));

create policy "Found items readable by active authenticated users"
  on public.found_items for select
  to authenticated
  using (
    (public.is_active_user() and status <> 'rejected')
    or finder_id = auth.uid()
    or public.is_super_admin()
    or public.has_role('department_admin')
  );

create policy "Active users can report found items"
  on public.found_items for insert
  to authenticated
  with check (public.is_active_user() and finder_id = auth.uid());

create policy "Finders and admins can update found items"
  on public.found_items for update
  to authenticated
  using (finder_id = auth.uid() or public.is_super_admin() or public.has_role('department_admin'))
  with check (finder_id = auth.uid() or public.is_super_admin() or public.has_role('department_admin'));

-- 17. claim_requests
create policy "Claims visible to claimant, item reporter, or moderators"
  on public.claim_requests for select
  to authenticated
  using (
    claimant_id = auth.uid()
    or public.is_super_admin()
    or public.has_role('department_admin')
    or exists (select 1 from public.found_items fi where fi.id = found_item_id and fi.finder_id = auth.uid())
    or exists (select 1 from public.lost_items li where li.id = lost_item_id and li.reporter_id = auth.uid())
  );

create policy "Active users can submit claim requests"
  on public.claim_requests for insert
  to authenticated
  with check (public.is_active_user() and claimant_id = auth.uid() and status = 'pending');

create policy "Moderators can verify and hand over claims"
  on public.claim_requests for update
  to authenticated
  using (
    claimant_id = auth.uid()
    or public.is_super_admin()
    or public.has_role('department_admin')
  )
  with check (
    public.is_super_admin()
    or public.has_role('department_admin')
    or (claimant_id = auth.uid() and status = 'cancelled')
  );

-- 18. announcements, 19. announcement_audiences, 20. announcement_reads
create policy "Published non-expired announcements readable by targeted active users"
  on public.announcements for select
  to authenticated
  using (
    public.is_super_admin()
    or author_id = auth.uid()
    or (
      public.is_active_user()
      and status = 'published'
      and is_official_verified = true
      and (expires_at is null or expires_at > now())
      and (
        not exists (select 1 from public.announcement_audiences aa where aa.announcement_id = id)
        or exists (
          select 1 from public.announcement_audiences aa
          join public.user_roles ur on ur.user_id = auth.uid() and ur.is_active = true
          where aa.announcement_id = id
            and (aa.target_role is null or aa.target_role = ur.role)
            and (aa.target_department_id is null or aa.target_department_id = ur.department_id)
        )
      )
    )
  );

create policy "Authorized creators can draft announcements"
  on public.announcements for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and (
      public.is_super_admin()
      or (public.has_role('department_admin') and status in ('draft', 'pending_approval', 'published'))
      or (public.has_role('faculty') and status in ('draft', 'pending_approval'))
    )
  );

create policy "Authors and admins can update announcements"
  on public.announcements for update
  to authenticated
  using (
    public.is_super_admin()
    or (author_id = auth.uid() and status in ('draft', 'pending_approval'))
    or (department_id is not null and public.is_department_admin_for(department_id))
  )
  with check (
    public.is_super_admin()
    or (author_id = auth.uid() and status in ('draft', 'pending_approval'))
    or (department_id is not null and public.is_department_admin_for(department_id))
  );

create policy "Announcement audiences readable by authenticated users"
  on public.announcement_audiences for select
  to authenticated
  using (true);

create policy "Announcement audiences managed by authorized creators"
  on public.announcement_audiences for all
  to authenticated
  using (
    public.is_super_admin()
    or exists (
      select 1 from public.announcements a
      where a.id = announcement_id and (a.author_id = auth.uid() or public.is_department_admin_for(a.department_id))
    )
  )
  with check (
    public.is_super_admin()
    or exists (
      select 1 from public.announcements a
      where a.id = announcement_id and (a.author_id = auth.uid() or public.is_department_admin_for(a.department_id))
    )
  );

create policy "Users manage their own announcement read status"
  on public.announcement_reads for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 21. transport_routes & transport_stops
create policy "Transport routes readable by active users"
  on public.transport_routes for select
  to authenticated
  using (is_active = true or public.is_super_admin() or driver_staff_user_id = auth.uid());

create policy "Transport routes managed by super_admin or transport staff"
  on public.transport_routes for all
  to authenticated
  using (public.is_super_admin() or driver_staff_user_id = auth.uid())
  with check (public.is_super_admin());

create policy "Transport stops readable by active users"
  on public.transport_stops for select
  to authenticated
  using (true);

create policy "Transport stops managed by super_admin"
  on public.transport_stops for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 22. notifications & device_tokens
create policy "Users can view and mark their own notifications"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

create policy "Users can mark own notifications read"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Admins can create notifications"
  on public.notifications for insert
  to authenticated
  with check (
    public.is_super_admin()
    or public.has_role('department_admin')
    or user_id = auth.uid()
  );

create policy "Users manage their own device tokens"
  on public.device_tokens for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 23. audit_logs (Append-only; only super_admin can read; no update/delete allowed)
create policy "Only super_admin can read audit_logs"
  on public.audit_logs for select
  to authenticated
  using (public.is_super_admin());

create policy "Authenticated actors can append audit_logs via triggers/functions"
  on public.audit_logs for insert
  to authenticated
  with check (actor_id = auth.uid() or actor_id is null);

-- 24. import_batches
create policy "Only super_admin can view and create import_batches"
  on public.import_batches for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());
