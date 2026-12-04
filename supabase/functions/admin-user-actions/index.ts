// Edge Function: admin-user-actions
// Server-side privileged administration for approving/suspending users, assigning roles,
// and strictly audited Super Admin inspection of anonymous report escalation metadata.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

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
      return jsonResponse({ error: 'Unauthorized.' }, 401);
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
      return jsonResponse({ error: 'Forbidden: Super Administrator privileges required.' }, 403);
    }

    const body = await req.json();
    const action = String(body?.action ?? '');

    if (action === 'set_account_status') {
      const targetUserId = String(body?.target_user_id ?? '');
      const status = String(body?.status ?? '');
      const reason = body?.reason ? String(body.reason).trim() : null;

      if (!targetUserId || !['active', 'suspended', 'rejected', 'pending_verification'].includes(status)) {
        return jsonResponse({ error: 'Invalid target_user_id or status.' }, 400);
      }

      const updates: Record<string, unknown> = {
        account_status: status,
        suspended_reason: status === 'suspended' ? reason : null,
      };
      if (status === 'active') {
        updates.approved_by = user.id;
        updates.approved_at = new Date().toISOString();
      }

      const { error } = await adminClient.from('profiles').update(updates).eq('id', targetUserId);
      if (error) return jsonResponse({ error: error.message }, 400);

      await adminClient.from('notifications').insert({
        user_id: targetUserId,
        title: `Account status updated: ${status.replace('_', ' ')}`,
        body: reason ? `Administrator note: ${reason}` : 'Your CampusFix account status has been updated.',
        category: 'account',
      });

      return jsonResponse({ ok: true, status });
    }

    if (action === 'assign_role') {
      const targetUserId = String(body?.target_user_id ?? '');
      const role = String(body?.role ?? '');
      const departmentId = body?.department_id ? String(body.department_id) : null;

      if (!targetUserId || !['student', 'faculty', 'campus_staff', 'department_admin', 'super_admin'].includes(role)) {
        return jsonResponse({ error: 'Invalid role assignment payload.' }, 400);
      }

      const { error } = await adminClient.from('user_roles').upsert(
        {
          user_id: targetUserId,
          role,
          department_id: departmentId,
          assigned_by: user.id,
          is_active: true,
        },
        { onConflict: 'user_id,role,department_id' },
      );

      if (error) return jsonResponse({ error: error.message }, 400);

      if (role === 'campus_staff') {
        await adminClient.from('staff_profiles').upsert(
          {
            user_id: targetUserId,
            department_id: departmentId,
            designation: 'Campus Staff',
          },
          { onConflict: 'user_id' },
        );
      }

      return jsonResponse({ ok: true, role });
    }

    if (action === 'audit_anonymous_escalation') {
      const complaintId = String(body?.complaint_id ?? '');
      const justification = String(body?.justification ?? '').trim();
      if (!complaintId || justification.length < 15) {
        return jsonResponse(
          { error: 'Written safety/abuse justification (min 15 chars) is mandatory to audit anonymous metadata.' },
          400,
        );
      }

      const { data: anonRecord, error } = await adminClient
        .from('anonymous_reports')
        .select('id, complaint_id, submitted_role, created_at, anonymity_notice_acknowledged_at')
        .eq('complaint_id', complaintId)
        .single();

      if (error || !anonRecord) {
        return jsonResponse({ error: 'Anonymous report record not found.' }, 404);
      }

      await adminClient.from('audit_logs').insert({
        actor_id: user.id,
        actor_role: 'super_admin',
        action: 'anonymous_metadata_audited',
        entity_type: 'anonymous_reports',
        entity_id: anonRecord.id,
        metadata: { complaint_id: complaintId, justification },
      });

      return jsonResponse({ ok: true, record: anonRecord });
    }

    return jsonResponse({ error: 'Unknown administrative action.' }, 400);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected server error.' }, 500);
  }
});
