-- 0005_seed_defaults.sql
-- Baseline configurable settings, RBAC permissions matrix, and toggleable default categories.
-- NOTE: No fake student roll numbers, no invented VSM buildings/bus routes, no fake institutional logos.

insert into public.institution_settings (
  institution_name,
  institution_location,
  disclaimer_text
)
select
  'VSM College, Ravulapalem',
  'Ravulapalem, Andhra Pradesh, India',
  'CampusFix platform configured for VSM College, Ravulapalem. Institutional records, locations, and routes are managed exclusively by verified campus administrators.'
where not exists (select 1 from public.institution_settings);

-- Seed RBAC permission matrix
insert into public.role_permissions (role, permission_key, description) values
  ('student', 'complaint:create', 'Submit campus complaints and track personal submissions'),
  ('student', 'complaint:anonymous', 'Submit privacy-protected anonymous complaints'),
  ('student', 'lost_found:participate', 'Report lost/found items and submit claim requests'),
  ('student', 'notice:read', 'View verified announcements targeted to students'),
  ('student', 'directory:read', 'Search campus directory and transport routes'),

  ('faculty', 'complaint:create', 'Report campus and classroom issues'),
  ('faculty', 'notice:draft', 'Draft faculty/department notices pending admin approval'),
  ('faculty', 'notice:read', 'View verified campus announcements'),
  ('faculty', 'directory:read', 'Search campus directory and transport routes'),

  ('campus_staff', 'task:read_assigned', 'View assigned maintenance and support tasks'),
  ('campus_staff', 'task:update_progress', 'Update task status and upload completion evidence'),
  ('campus_staff', 'maintenance:report', 'Report maintenance requirements'),
  ('campus_staff', 'notice:read', 'View staff and campus notices'),

  ('department_admin', 'department:manage_issues', 'Review, assign, escalate, and close department issues'),
  ('department_admin', 'department:assign_staff', 'Assign campus staff within authorized department'),
  ('department_admin', 'notice:publish_department', 'Publish department-authorized announcements'),
  ('department_admin', 'lost_found:moderate', 'Verify claims and moderate Lost & Found handovers'),

  ('super_admin', 'system:admin', 'Full system administration across users, roles, departments, settings, analytics, and audit logs'),
  ('super_admin', 'users:manage', 'Approve, suspend, import, and assign roles to users'),
  ('super_admin', 'campus:configure', 'Configure departments, complaint categories, locations, and transport routes'),
  ('super_admin', 'audit:read', 'View immutable audit logs and security records')
on conflict (role, permission_key) do nothing;

-- Seed configurable complaint categories (Super Admin can enable, disable, rename, or add more)
insert into public.complaint_categories (slug, name, description, sla_hours, sort_order) values
  ('classroom-maintenance', 'Classroom Maintenance', 'Seating, boards, doors, windows, fans, and classroom upkeep', 48, 10),
  ('laboratory-issues', 'Laboratory Issues', 'Lab equipment, safety gear, benches, and lab readiness', 36, 20),
  ('electrical-problems', 'Electrical Problems', 'Lighting, power outlets, switches, and electrical safety', 24, 30),
  ('water-sanitation', 'Water & Sanitation', 'Drinking water points, washrooms, plumbing, and cleanliness', 24, 40),
  ('furniture-infrastructure', 'Furniture & Infrastructure', 'Desks, benches, civil repairs, and structural upkeep', 72, 50),
  ('computer-internet', 'Computer & Internet Issues', 'Campus Wi-Fi, network ports, projectors, and computing labs', 24, 60),
  ('hostel-facilities', 'Hostel Facilities', 'Enable if applicable — hostel maintenance and amenities', 36, 70),
  ('canteen-mess', 'Canteen & Mess', 'Hygiene, seating, and food service facility feedback', 24, 80),
  ('transport-buses', 'Transport & Buses', 'Bus route, stop, or campus transport service issues', 24, 90),
  ('sports-facilities', 'Sports Facilities', 'Grounds, courts, and sports equipment maintenance', 72, 100),
  ('safety-accessibility', 'Safety & Accessibility', 'Ramps, handrails, emergency exits, lighting, and campus safety', 12, 110),
  ('other-concerns', 'Other Campus Concerns', 'General issues not covered by specific categories', 48, 120)
on conflict (slug) do nothing;
