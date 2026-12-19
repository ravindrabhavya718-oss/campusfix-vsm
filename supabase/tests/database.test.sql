begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(18);

select has_table('public', 'profiles', 'Auth profiles table exists');
select has_table('public', 'tickets', 'Tickets table exists');
select has_table('public', 'ticket_owners', 'Private ticket ownership links exist');
select has_table('public', 'ticket_comments', 'Ticket comments table exists');
select has_table('public', 'ticket_timeline_events', 'Ticket timeline table exists');
select has_table('public', 'lost_found_items', 'Lost and Found items table exists');
select has_table('public', 'lost_found_claims', 'Lost and Found claims table exists');
select has_table('public', 'notifications', 'Notifications table exists');

select has_type('public', 'app_role', 'Application roles are typed');
select has_type('public', 'ticket_priority', 'Ticket priorities are typed');
select has_type('public', 'ticket_status', 'Ticket statuses are typed');
select has_type('public', 'lost_found_kind', 'Lost and Found kinds are typed');
select has_type('public', 'claim_status', 'Claim statuses are typed');

select ok((
  select count(*) = 8
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname = any(array[
      'profiles', 'tickets', 'ticket_owners', 'ticket_comments',
      'ticket_timeline_events', 'lost_found_items', 'lost_found_claims', 'notifications'
    ])
    and c.relrowsecurity
), 'RLS is enabled on every application table');

select ok(
  not has_table_privilege('authenticated', 'public.profiles', 'UPDATE'),
  'Authenticated clients cannot update profile roles'
);

select ok(
  not has_table_privilege('authenticated', 'public.tickets', 'INSERT'),
  'Ticket creation must use the guarded database function'
);

select ok(
  exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'ticket_comments'
      and policyname = 'Ticket comments are visible by audience'
  ),
  'Ticket comment visibility policy exists'
);

select ok((
  select count(*) = 2
  from storage.buckets
  where id in ('campusfix-ticket-attachments', 'campusfix-lost-found')
), 'Both private and public image buckets are configured');

select * from finish();
rollback;
