// Edge Function: bulk-import-users
// Super Admin-only validated CSV bulk onboarding for KIET College students, faculty, and staff.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

interface ImportRow {
  full_name: string;
  email: string;
  institutional_id?: string;
  enrollment_number?: string;
  department_code?: string;
  role: 'student' | 'faculty' | 'campus_staff';
  designation_or_year?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return jsonResponse({ error: 'Server environment is not configured.' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing Authorization header.' }, 401);
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Invalid session.' }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: superRole } = await adminClient
      .from('user_roles')
      .select('id')
      .eq('user_id', user.id)
      .eq('role', 'super_admin')
      .eq('is_active', true)
      .maybeSingle();

    if (!superRole) {
      return jsonResponse({ error: 'Forbidden: Super Administrator role required.' }, 403);
    }

    const body = await req.json();
    const importType = body?.import_type as 'students' | 'faculty_staff';
    const rows = (Array.isArray(body?.rows) ? body.rows : []) as ImportRow[];

    if (!['students', 'faculty_staff'].includes(importType) || rows.length === 0 || rows.length > 500) {
      return jsonResponse({ error: 'Provide between 1 and 500 validated CSV rows.' }, 400);
    }

    const { data: departments } = await adminClient.from('departments').select('id, code');
    const deptMap = new Map<string, string>(
      (departments ?? []).map((d: { id: string; code: string }) => [d.code.toUpperCase(), d.id]),
    );

    let accepted = 0;
    const errors: Array<{ row: number; email: string; reason: string }> = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!row || !row.email || !row.full_name) {
        errors.push({ row: i + 1, email: row?.email ?? '', reason: 'Missing full_name or email.' });
        continue;
      }

      const email = row.email.trim().toLowerCase();
      const deptId = row.department_code ? deptMap.get(row.department_code.trim().toUpperCase()) ?? null : null;

      // Invite user cleanly via Supabase Auth admin API (sends email verification/invite when SMTP is configured)
      const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
        data: {
          full_name: row.full_name.trim(),
          institutional_id: row.institutional_id?.trim() ?? null,
        },
      });

      if (inviteError || !invited.user) {
        errors.push({ row: i + 1, email, reason: inviteError?.message ?? 'Auth invite failed.' });
        continue;
      }

      const targetRole = importType === 'students' ? 'student' : row.role === 'faculty' ? 'faculty' : 'campus_staff';

      await adminClient.from('profiles').upsert({
        id: invited.user.id,
        email,
        full_name: row.full_name.trim(),
        institutional_id: row.institutional_id?.trim() || null,
        enrollment_number: row.enrollment_number?.trim() || null,
        department_id: deptId,
        academic_year_or_designation: row.designation_or_year?.trim() || null,
        account_status: 'active',
        approved_by: user.id,
        approved_at: new Date().toISOString(),
      });

      await adminClient.from('user_roles').upsert(
        {
          user_id: invited.user.id,
          role: targetRole,
          department_id: deptId,
          assigned_by: user.id,
          is_active: true,
        },
        { onConflict: 'user_id,role,department_id' },
      );

      if (targetRole === 'campus_staff') {
        await adminClient.from('staff_profiles').upsert(
          {
            user_id: invited.user.id,
            department_id: deptId,
            employee_code: row.institutional_id?.trim() || null,
            designation: row.designation_or_year?.trim() || 'Campus Support Staff',
          },
          { onConflict: 'user_id' },
        );
      }

      accepted++;
    }

    await adminClient.from('import_batches').insert({
      imported_by: user.id,
      import_type: importType,
      total_rows: rows.length,
      accepted_rows: accepted,
      rejected_rows: errors.length,
      error_summary: errors,
    });

    await adminClient.from('audit_logs').insert({
      actor_id: user.id,
      actor_role: 'super_admin',
      action: 'csv_bulk_import',
      entity_type: 'import_batches',
      metadata: { import_type: importType, total: rows.length, accepted, rejected: errors.length },
    });

    return jsonResponse({
      total: rows.length,
      accepted,
      rejected: errors.length,
      errors,
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected server error.' }, 500);
  }
});
