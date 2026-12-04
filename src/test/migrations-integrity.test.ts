import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationsDir = path.resolve(process.cwd(), 'supabase/migrations');

describe('Database migrations and security invariants', () => {
  const migrationFiles = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const combinedSql = migrationFiles
    .map((f) => fs.readFileSync(path.join(migrationsDir, f), 'utf8'))
    .join('\n');

  it('enables Row Level Security on every sensitive table', () => {
    const requiredTables = [
      'institution_settings',
      'departments',
      'profiles',
      'user_roles',
      'role_permissions',
      'staff_profiles',
      'campus_locations',
      'complaint_categories',
      'complaints',
      'anonymous_reports',
      'complaint_assignments',
      'complaint_comments',
      'complaint_attachments',
      'complaint_status_history',
      'lost_items',
      'found_items',
      'claim_requests',
      'announcements',
      'announcement_audiences',
      'announcement_reads',
      'transport_routes',
      'transport_stops',
      'notifications',
      'device_tokens',
      'audit_logs',
      'import_batches',
    ];

    for (const tbl of requiredTables) {
      expect(combinedSql).toContain(`alter table public.${tbl} enable row level security;`);
    }
  });

  it('enforces anonymous complaint reporter separation at schema level', () => {
    expect(combinedSql).toContain('chk_anonymous_no_reporter');
    expect(combinedSql).toContain('(is_anonymous = true and reporter_id is null)');
    expect(combinedSql).toContain('Only super_admin can inspect anonymous report audit linkage');
  });

  it('does not contain hardcoded KIET branding or fabricated student/bus records', () => {
    expect(combinedSql.toLowerCase()).not.toContain('kiet');
    expect(combinedSql).toContain('VSM College, Ravulapalem');
  });
});
