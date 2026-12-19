create extension if not exists pgcrypto with schema extensions;

create type public.app_role as enum ('student', 'faculty', 'guest');
create type public.ticket_priority as enum ('Low', 'Medium', 'High', 'Critical');
create type public.ticket_status as enum ('Open', 'In Progress', 'Resolved', 'Closed');
create type public.lost_found_kind as enum ('lost', 'found');
create type public.claim_status as enum ('Pending', 'Approved', 'Rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  email text,
  role public.app_role not null default 'student',
  department text not null default '',
  identifier text not null default '',
  initials text not null default '',
  avatar_gradient text not null default 'from-cyan-400 via-indigo-500 to-violet-600',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_role_idx on public.profiles(role);

create function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case
    when auth.uid() is null then null
    when coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then 'guest'::public.app_role
    else (select p.role from public.profiles p where p.id = auth.uid())
  end;
$$;

create function public.is_faculty()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.current_app_role() = 'faculty'::public.app_role;
$$;

create function public.is_ticket_owner(target_ticket_id text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  owns_ticket boolean;
begin
  select exists (
    select 1
    from public.ticket_owners owner_link
    where owner_link.ticket_id = target_ticket_id
      and owner_link.user_id = auth.uid()
  ) into owns_ticket;
  return owns_ticket;
end;
$$;

create function public.is_lost_found_owner(target_item_id text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  owns_item boolean;
begin
  select exists (
    select 1
    from public.lost_found_items item
    where item.id = target_item_id
      and item.posted_by_id = auth.uid()
  ) into owns_item;
  return owns_item;
end;
$$;

create table public.tickets (
  id text primary key check (char_length(id) between 4 and 80),
  title text not null check (char_length(trim(title)) between 5 and 160),
  description text not null check (char_length(trim(description)) between 15 and 4000),
  category text not null check (category in (
    'Electrical', 'Plumbing', 'HVAC', 'Wi-Fi / IT', 'Furniture', 'Safety',
    'Cleanliness', 'Lab Equipment'
  )),
  building text not null check (char_length(trim(building)) between 2 and 160),
  room text not null default '',
  priority public.ticket_priority not null default 'Medium',
  status public.ticket_status not null default 'Open',
  reporter_name text not null,
  reporter_email text,
  is_anonymous boolean not null default false,
  assigned_to_id text,
  photo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sla_due_at timestamptz not null,
  resolved_at timestamptz
);

create index tickets_status_created_idx on public.tickets(status, created_at desc);
create index tickets_category_idx on public.tickets(category);

create table public.ticket_owners (
  ticket_id text primary key references public.tickets(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade
);

create index ticket_owners_user_idx on public.ticket_owners(user_id);

create table public.ticket_comments (
  id text primary key check (char_length(id) between 4 and 80),
  ticket_id text not null references public.tickets(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete restrict,
  author_name text not null,
  author_role public.app_role not null,
  message text not null check (char_length(trim(message)) between 1 and 4000),
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);

create index ticket_comments_ticket_created_idx
  on public.ticket_comments(ticket_id, created_at);

create table public.ticket_timeline_events (
  id text primary key check (char_length(id) between 4 and 80),
  ticket_id text not null references public.tickets(id) on delete cascade,
  label text not null check (char_length(trim(label)) between 1 and 100),
  detail text not null default '',
  actor text not null,
  created_at timestamptz not null default now()
);

create index ticket_timeline_ticket_created_idx
  on public.ticket_timeline_events(ticket_id, created_at);

create table public.lost_found_items (
  id text primary key check (char_length(id) between 4 and 80),
  kind public.lost_found_kind not null,
  title text not null check (char_length(trim(title)) between 2 and 160),
  description text not null default '' check (char_length(description) <= 4000),
  category text not null check (category in (
    'Electronics', 'ID & Keys', 'Bags & Accessories', 'Books & Notes',
    'Bottles & Gear', 'Jewelry & Watches', 'Other'
  )),
  building text not null check (char_length(trim(building)) between 2 and 160),
  spot text not null default '',
  date_occurred date not null,
  contact_preference text not null check (contact_preference in (
    'Campus Email', 'Phone / WhatsApp', 'Campus Security Desk'
  )),
  contact_value text not null check (char_length(trim(contact_value)) between 2 and 240),
  posted_by_id uuid not null references auth.users(id) on delete cascade,
  posted_by_name text not null,
  posted_by_role public.app_role not null,
  verification_question text not null check (char_length(trim(verification_question)) between 5 and 500),
  image_path text,
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  tags text[] not null default '{}'
);

create index lost_found_created_idx on public.lost_found_items(created_at desc);
create index lost_found_kind_category_idx on public.lost_found_items(kind, category);

create table public.lost_found_claims (
  id text primary key check (char_length(id) between 4 and 80),
  item_id text not null references public.lost_found_items(id) on delete cascade,
  claimant_id uuid not null references auth.users(id) on delete cascade,
  claimant_name text not null,
  claimant_email text,
  claimant_role public.app_role not null,
  answer text not null check (char_length(trim(answer)) between 1 and 1000),
  note text not null default '' check (char_length(note) <= 2000),
  status public.claim_status not null default 'Pending',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index lost_found_claims_item_created_idx
  on public.lost_found_claims(item_id, created_at desc);

create table public.notifications (
  id text primary key check (char_length(id) between 4 and 80),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 160),
  message text not null default '' check (char_length(message) <= 1000),
  created_at timestamptz not null default now(),
  read boolean not null default false,
  kind text not null check (kind in ('ticket', 'sla', 'lost-found', 'system')),
  target_route text not null check (target_route in (
    'landing', 'student-dashboard', 'submit-ticket', 'my-tickets',
    'faculty-dashboard', 'ticket-triage', 'lost-found', 'settings'
  )),
  target_id text
);

create index notifications_user_created_idx on public.notifications(user_id, created_at desc);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger tickets_set_updated_at
before update on public.tickets
for each row execute function public.set_updated_at();

create function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  profile_name text;
  profile_role public.app_role;
begin
  profile_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    case when new.is_anonymous then 'Campus Visitor' else split_part(coalesce(new.email, 'Student'), '@', 1) end
  );
  profile_role := case when new.is_anonymous then 'guest'::public.app_role else 'student'::public.app_role end;

  insert into public.profiles (id, full_name, email, role, initials)
  values (
    new.id,
    profile_name,
    new.email,
    profile_role,
    upper(left(profile_name, 1) || coalesce(nullif(substring(profile_name from '\s+(\S)'), ''), ''))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create function public.sla_hours_for_priority(priority_value public.ticket_priority)
returns integer
language sql
immutable
set search_path = public, pg_temp
as $$
  select case priority_value
    when 'Critical' then 4
    when 'High' then 12
    when 'Medium' then 24
    else 48
  end;
$$;

create function public.create_ticket(
  p_id text,
  p_title text,
  p_description text,
  p_category text,
  p_building text,
  p_room text,
  p_priority public.ticket_priority,
  p_anonymous boolean,
  p_photo_path text
)
returns setof public.tickets
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor_profile public.profiles;
  created_ticket public.tickets;
  created_at_value timestamptz := now();
begin
  if auth.uid() is null or public.current_app_role() not in ('student', 'faculty') then
    raise exception 'Only signed-in students and faculty can submit tickets' using errcode = '42501';
  end if;

  select * into actor_profile from public.profiles where id = auth.uid();
  if not found then
    raise exception 'A CampusFix profile is required before submitting tickets' using errcode = '42501';
  end if;

  insert into public.tickets (
    id, title, description, category, building, room, priority, status,
    reporter_name, reporter_email, is_anonymous, photo_path, created_at,
    updated_at, sla_due_at
  )
  values (
    p_id, trim(p_title), trim(p_description), trim(p_category), trim(p_building), trim(p_room),
    p_priority, 'Open',
    case when p_anonymous then 'Anonymous Student' else actor_profile.full_name end,
    case when p_anonymous then null else actor_profile.email end,
    p_anonymous, p_photo_path, created_at_value, created_at_value,
    created_at_value + make_interval(hours => public.sla_hours_for_priority(p_priority))
  )
  returning * into created_ticket;

  insert into public.ticket_owners(ticket_id, user_id) values (p_id, auth.uid());
  insert into public.ticket_timeline_events(id, ticket_id, label, detail, actor, created_at)
  values (
    'EV-' || gen_random_uuid()::text,
    p_id,
    'Ticket Submitted',
    case when p_anonymous then 'Submitted anonymously via KIET CampusFix.'
      else 'Submitted under ' || p_category || ' (' || p_priority || ' priority).' end,
    case when p_anonymous then 'Anonymous' else actor_profile.full_name end,
    created_at_value
  );

  insert into public.notifications (id, user_id, title, message, kind, target_route, target_id)
  select
    'NTF-' || gen_random_uuid()::text,
    p.id,
    'New Ticket · ' || p_id,
    trim(p_title) || ' (' || trim(p_building) || ')',
    case when p_priority = 'Critical' then 'sla' else 'ticket' end,
    'ticket-triage',
    p_id
  from public.profiles p
  where p.role = 'faculty' and p.id <> auth.uid();

  return next created_ticket;
  return;
end;
$$;

create function public.update_ticket(
  p_id text,
  p_status public.ticket_status default null,
  p_priority public.ticket_priority default null,
  p_assigned_to_id text default null,
  p_set_assignee boolean default false,
  p_summary text default null
)
returns public.tickets
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor_profile public.profiles;
  prior_ticket public.tickets;
  updated_ticket public.tickets;
  event_detail text;
begin
  if not public.is_faculty() then
    raise exception 'Faculty access is required to triage tickets' using errcode = '42501';
  end if;

  select * into prior_ticket from public.tickets where id = p_id for update;
  if not found then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  select * into actor_profile from public.profiles where id = auth.uid();
  event_detail := coalesce(
    nullif(trim(p_summary), ''),
    concat_ws(' · ',
      case when p_status is not null then 'status: ' || p_status::text end,
      case when p_priority is not null then 'priority: ' || p_priority::text end,
      case when p_set_assignee then 'assignment updated' end
    )
  );

  update public.tickets
  set status = coalesce(p_status, status),
      priority = coalesce(p_priority, priority),
      assigned_to_id = case when p_set_assignee then p_assigned_to_id else assigned_to_id end,
      sla_due_at = case when p_priority is not null and p_priority <> priority
        then created_at + make_interval(hours => public.sla_hours_for_priority(p_priority))
        else sla_due_at end,
      resolved_at = case
        when p_status in ('Resolved', 'Closed') and status not in ('Resolved', 'Closed') then now()
        else resolved_at
      end
  where id = p_id
  returning * into updated_ticket;

  insert into public.ticket_timeline_events(id, ticket_id, label, detail, actor)
  values (
    'EV-' || gen_random_uuid()::text,
    p_id,
    case when p_status is not null then 'Status → ' || p_status::text else 'Ticket Updated' end,
    coalesce(nullif(event_detail, ''), 'Ticket metadata updated.'),
    coalesce(actor_profile.full_name, 'Faculty')
  );

  if updated_ticket.status is distinct from prior_ticket.status then
    insert into public.notifications (id, user_id, title, message, kind, target_route, target_id)
    select
      'NTF-' || gen_random_uuid()::text,
      owner_link.user_id,
      'Ticket update · ' || p_id,
      'Status changed to ' || updated_ticket.status::text || '.',
      'ticket',
      'my-tickets',
      p_id
    from public.ticket_owners owner_link
    where owner_link.ticket_id = p_id and owner_link.user_id <> auth.uid();
  end if;

  return updated_ticket;
end;
$$;

create function public.bulk_update_ticket_status(
  p_ids text[],
  p_status public.ticket_status
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  ticket_row public.tickets;
  actor_name text;
  changed_count integer := 0;
begin
  if not public.is_faculty() then
    raise exception 'Faculty access is required to triage tickets' using errcode = '42501';
  end if;
  select full_name into actor_name from public.profiles where id = auth.uid();

  for ticket_row in
    update public.tickets
    set status = p_status,
        resolved_at = case
          when p_status in ('Resolved', 'Closed') and status not in ('Resolved', 'Closed') then now()
          else resolved_at
        end
    where id = any(p_ids)
    returning *
  loop
    changed_count := changed_count + 1;
    insert into public.ticket_timeline_events(id, ticket_id, label, detail, actor)
    values (
      'EV-' || gen_random_uuid()::text,
      ticket_row.id,
      'Bulk Status → ' || p_status::text,
      'Updated via Faculty Triage bulk action.',
      coalesce(actor_name, 'Faculty')
    );
  end loop;
  return changed_count;
end;
$$;

create function public.add_ticket_comment(
  p_id text,
  p_ticket_id text,
  p_message text,
  p_is_internal boolean default false
)
returns public.ticket_comments
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  author_profile public.profiles;
  created_comment public.ticket_comments;
begin
  if auth.uid() is null then
    raise exception 'Sign-in is required to comment on a ticket' using errcode = '42501';
  end if;
  if p_is_internal and not public.is_faculty() then
    raise exception 'Only faculty can add internal notes' using errcode = '42501';
  end if;
  if not public.is_faculty() and not public.is_ticket_owner(p_ticket_id) then
    raise exception 'You can only comment on your own ticket' using errcode = '42501';
  end if;

  select * into author_profile from public.profiles where id = auth.uid();
  insert into public.ticket_comments (
    id, ticket_id, author_id, author_name, author_role, message, is_internal
  )
  values (
    p_id, p_ticket_id, auth.uid(), author_profile.full_name, author_profile.role,
    trim(p_message), p_is_internal
  )
  returning * into created_comment;

  update public.tickets set updated_at = now() where id = p_ticket_id;
  insert into public.ticket_timeline_events(id, ticket_id, label, detail, actor)
  values (
    'EV-' || gen_random_uuid()::text,
    p_ticket_id,
    case when p_is_internal then 'Internal Note Added' else 'Comment Added' end,
    case when p_is_internal then 'A private faculty note was added.' else 'A ticket conversation was updated.' end,
    author_profile.full_name
  );

  if p_is_internal then
    insert into public.notifications (id, user_id, title, message, kind, target_route, target_id)
    select 'NTF-' || gen_random_uuid()::text, p.id, 'Internal ticket note · ' || p_ticket_id,
      'A faculty member added an internal note.', 'ticket', 'ticket-triage', p_ticket_id
    from public.profiles p
    where p.role = 'faculty' and p.id <> auth.uid();
  elsif public.is_faculty() then
    insert into public.notifications (id, user_id, title, message, kind, target_route, target_id)
    select 'NTF-' || gen_random_uuid()::text, owner_link.user_id, 'Ticket reply · ' || p_ticket_id,
      'Faculty replied to your ticket.', 'ticket', 'my-tickets', p_ticket_id
    from public.ticket_owners owner_link
    where owner_link.ticket_id = p_ticket_id and owner_link.user_id <> auth.uid();
  else
    insert into public.notifications (id, user_id, title, message, kind, target_route, target_id)
    select 'NTF-' || gen_random_uuid()::text, p.id, 'Ticket comment · ' || p_ticket_id,
      'A student added a public comment.', 'ticket', 'ticket-triage', p_ticket_id
    from public.profiles p
    where p.role = 'faculty' and p.id <> auth.uid();
  end if;

  return created_comment;
end;
$$;

create function public.create_lost_found_item(
  p_id text,
  p_kind public.lost_found_kind,
  p_title text,
  p_description text,
  p_category text,
  p_building text,
  p_spot text,
  p_date_occurred date,
  p_contact_preference text,
  p_contact_value text,
  p_verification_question text,
  p_image_path text,
  p_tags text[]
)
returns setof public.lost_found_items
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor_profile public.profiles;
  created_item public.lost_found_items;
begin
  if auth.uid() is null or public.current_app_role() not in ('student', 'faculty', 'guest') then
    raise exception 'Sign-in is required to post a Lost & Found item' using errcode = '42501';
  end if;
  select * into actor_profile from public.profiles where id = auth.uid();
  if not found then
    raise exception 'A CampusFix profile is required before posting' using errcode = '42501';
  end if;

  insert into public.lost_found_items (
    id, kind, title, description, category, building, spot, date_occurred,
    contact_preference, contact_value, posted_by_id, posted_by_name, posted_by_role,
    verification_question, image_path, tags
  )
  values (
    p_id, p_kind, trim(p_title), trim(p_description), trim(p_category), trim(p_building),
    trim(p_spot), p_date_occurred, trim(p_contact_preference), trim(p_contact_value),
    auth.uid(), actor_profile.full_name, actor_profile.role,
    trim(p_verification_question), p_image_path, coalesce(p_tags, '{}')
  )
  returning * into created_item;

  insert into public.notifications (id, user_id, title, message, kind, target_route, target_id)
  select 'NTF-' || gen_random_uuid()::text, p.id,
    case when p_kind = 'lost' then 'Lost item posted · ' || p_id else 'Found item posted · ' || p_id end,
    trim(p_title) || ' at ' || trim(p_building),
    'lost-found', 'lost-found', p_id
  from public.profiles p
  where p.role = 'faculty' and p.id <> auth.uid();

  return next created_item;
  return;
end;
$$;

create function public.submit_lost_found_claim(
  p_id text,
  p_item_id text,
  p_answer text,
  p_note text
)
returns public.lost_found_claims
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  claimant_profile public.profiles;
  item_owner_id uuid;
  created_claim public.lost_found_claims;
begin
  if auth.uid() is null or public.current_app_role() not in ('student', 'faculty', 'guest') then
    raise exception 'Sign-in is required to claim an item' using errcode = '42501';
  end if;
  select posted_by_id into item_owner_id from public.lost_found_items
  where id = p_item_id and not resolved;
  if not found then
    raise exception 'The item is no longer available for claims' using errcode = 'P0002';
  end if;
  if item_owner_id = auth.uid() then
    raise exception 'You cannot submit a claim on your own item' using errcode = '42501';
  end if;
  select * into claimant_profile from public.profiles where id = auth.uid();

  insert into public.lost_found_claims (
    id, item_id, claimant_id, claimant_name, claimant_email, claimant_role, answer, note
  )
  values (
    p_id, p_item_id, auth.uid(), claimant_profile.full_name, claimant_profile.email,
    claimant_profile.role, trim(p_answer), trim(p_note)
  )
  returning * into created_claim;

  insert into public.notifications (id, user_id, title, message, kind, target_route, target_id)
  values (
    'NTF-' || gen_random_uuid()::text,
    item_owner_id,
    'Verification Claim Submitted',
    claimant_profile.full_name || ' submitted a claim for ' || p_item_id || '.',
    'lost-found',
    'lost-found',
    p_item_id
  );
  return created_claim;
end;
$$;

create function public.review_lost_found_claim(
  p_claim_id text,
  p_decision public.claim_status
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  claim_row public.lost_found_claims;
  item_row public.lost_found_items;
begin
  if p_decision = 'Pending' then
    raise exception 'A claim review must approve or reject' using errcode = '22023';
  end if;
  select * into claim_row from public.lost_found_claims where id = p_claim_id for update;
  if not found then
    raise exception 'Claim not found' using errcode = 'P0002';
  end if;
  if claim_row.status <> 'Pending' then
    raise exception 'The claim has already been reviewed' using errcode = '22023';
  end if;

  select * into item_row from public.lost_found_items
  where id = claim_row.item_id for update;
  if not found then
    raise exception 'Lost and Found item not found' using errcode = 'P0002';
  end if;
  if item_row.resolved then
    raise exception 'The item has already been resolved' using errcode = '22023';
  end if;
  if not public.is_faculty() and item_row.posted_by_id <> auth.uid() then
    raise exception 'Only the item owner or faculty can review this claim' using errcode = '42501';
  end if;

  update public.lost_found_claims
  set status = p_decision, reviewed_at = now()
  where id = p_claim_id;

  if p_decision = 'Approved' then
    update public.lost_found_items set resolved = true where id = claim_row.item_id;
    update public.lost_found_claims
    set status = 'Rejected', reviewed_at = now()
    where item_id = claim_row.item_id and id <> p_claim_id and status = 'Pending';
  end if;

  insert into public.notifications (id, user_id, title, message, kind, target_route, target_id)
  values (
    'NTF-' || gen_random_uuid()::text,
    claim_row.claimant_id,
    case when p_decision = 'Approved' then 'Claim approved' else 'Claim declined' end,
    'Your Lost & Found claim for ' || claim_row.item_id || ' was ' || lower(p_decision::text) || '.',
    'lost-found',
    'lost-found',
    claim_row.item_id
  );
end;
$$;

alter table public.profiles enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_owners enable row level security;
alter table public.ticket_comments enable row level security;
alter table public.ticket_timeline_events enable row level security;
alter table public.lost_found_items enable row level security;
alter table public.lost_found_claims enable row level security;
alter table public.notifications enable row level security;

create policy "Profiles are visible to their owner and faculty"
on public.profiles for select to authenticated
using (id = auth.uid() or public.is_faculty());

create policy "Ticket owners and faculty can read tickets"
on public.tickets for select to authenticated
using (public.is_faculty() or public.is_ticket_owner(id));

create policy "Ticket owners can read only their ownership link"
on public.ticket_owners for select to authenticated
using (user_id = auth.uid());

create policy "Ticket comments are visible by audience"
on public.ticket_comments for select to authenticated
using (
  public.is_faculty()
  or (public.is_ticket_owner(ticket_id) and not is_internal)
);

create policy "Ticket timeline is visible to owners and faculty"
on public.ticket_timeline_events for select to authenticated
using (public.is_faculty() or public.is_ticket_owner(ticket_id));

create policy "Signed-in campus users can browse Lost and Found"
on public.lost_found_items for select to authenticated
using (true);

create policy "Claimants, item owners, and faculty can read claims"
on public.lost_found_claims for select to authenticated
using (
  claimant_id = auth.uid()
  or public.is_faculty()
  or public.is_lost_found_owner(item_id)
);

create policy "Users can read their own notifications"
on public.notifications for select to authenticated
using (user_id = auth.uid());

create policy "Users can update their own notifications"
on public.notifications for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "Users can delete their own notifications"
on public.notifications for delete to authenticated
using (user_id = auth.uid());

revoke all on public.profiles, public.tickets, public.ticket_owners,
  public.ticket_comments, public.ticket_timeline_events, public.lost_found_items,
  public.lost_found_claims, public.notifications from anon, authenticated;

grant select on public.profiles, public.tickets, public.ticket_owners,
  public.ticket_comments, public.ticket_timeline_events, public.lost_found_items,
  public.lost_found_claims, public.notifications to authenticated;
grant update (read) on public.notifications to authenticated;
grant delete on public.notifications to authenticated;

revoke all on function public.current_app_role() from public, anon;
revoke all on function public.is_faculty() from public, anon;
revoke all on function public.is_ticket_owner(text) from public, anon;
revoke all on function public.is_lost_found_owner(text) from public, anon;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.sla_hours_for_priority(public.ticket_priority) from public, anon, authenticated;
revoke all on function public.create_ticket(text, text, text, text, text, text, public.ticket_priority, boolean, text) from public, anon;
revoke all on function public.update_ticket(text, public.ticket_status, public.ticket_priority, text, boolean, text) from public, anon;
revoke all on function public.bulk_update_ticket_status(text[], public.ticket_status) from public, anon;
revoke all on function public.add_ticket_comment(text, text, text, boolean) from public, anon;
revoke all on function public.create_lost_found_item(text, public.lost_found_kind, text, text, text, text, text, date, text, text, text, text, text[]) from public, anon;
revoke all on function public.submit_lost_found_claim(text, text, text, text) from public, anon;
revoke all on function public.review_lost_found_claim(text, public.claim_status) from public, anon;

grant execute on function public.current_app_role() to authenticated;
grant execute on function public.is_faculty() to authenticated;
grant execute on function public.is_ticket_owner(text) to authenticated;
grant execute on function public.is_lost_found_owner(text) to authenticated;
grant execute on function public.create_ticket(text, text, text, text, text, text, public.ticket_priority, boolean, text) to authenticated;
grant execute on function public.update_ticket(text, public.ticket_status, public.ticket_priority, text, boolean, text) to authenticated;
grant execute on function public.bulk_update_ticket_status(text[], public.ticket_status) to authenticated;
grant execute on function public.add_ticket_comment(text, text, text, boolean) to authenticated;
grant execute on function public.create_lost_found_item(text, public.lost_found_kind, text, text, text, text, text, date, text, text, text, text, text[]) to authenticated;
grant execute on function public.submit_lost_found_claim(text, text, text, text) to authenticated;
grant execute on function public.review_lost_found_claim(text, public.claim_status) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('campusfix-ticket-attachments', 'campusfix-ticket-attachments', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('campusfix-lost-found', 'campusfix-lost-found', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Ticket owners and faculty can read ticket attachments"
on storage.objects for select to authenticated
using (
  bucket_id = 'campusfix-ticket-attachments'
  and (owner_id = auth.uid()::text or public.is_faculty())
);

create policy "Users can upload their own ticket attachments"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'campusfix-ticket-attachments'
  and owner_id = auth.uid()::text
  and public.current_app_role() in ('student', 'faculty')
);

create policy "Users can delete their own ticket attachments"
on storage.objects for delete to authenticated
using (
  bucket_id = 'campusfix-ticket-attachments'
  and (owner_id = auth.uid()::text or public.is_faculty())
);

create policy "Lost and Found images are publicly readable"
on storage.objects for select to anon, authenticated
using (bucket_id = 'campusfix-lost-found');

create policy "Signed-in users can upload their own Lost and Found images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'campusfix-lost-found'
  and owner_id = auth.uid()::text
);

create policy "Users can delete their own Lost and Found images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'campusfix-lost-found'
  and owner_id = auth.uid()::text
);
