// Edge Function: submit-anonymous-complaint
// Separates reporter identity from the complaints table, issues a cryptographic tracking token,
// and enforces server-side input validation & rate limiting.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateTrackingToken(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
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
      return jsonResponse({ error: 'Authentication required to submit an anonymous campus report.' }, 401);
    }

    // Verify caller identity with user JWT first
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Invalid or expired session.' }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Check active account status & institution policy
    const { data: profile } = await adminClient
      .from('profiles')
      .select('id, account_status')
      .eq('id', user.id)
      .single();

    if (!profile || profile.account_status !== 'active') {
      return jsonResponse({ error: 'Your account must be active before submitting reports.' }, 403);
    }

    const { data: settings } = await adminClient
      .from('institution_settings')
      .select('allow_anonymous_reporting')
      .limit(1)
      .single();

    if (settings && settings.allow_anonymous_reporting === false) {
      return jsonResponse({ error: 'Anonymous reporting is currently disabled by institution policy.' }, 403);
    }

    // Simple rate limit: max 5 anonymous submissions per user per hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count: recentCount } = await adminClient
      .from('anonymous_reports')
      .select('id', { count: 'exact', head: true })
      .eq('reporter_user_id', user.id)
      .gte('created_at', oneHourAgo);

    if ((recentCount ?? 0) >= 5) {
      return jsonResponse({ error: 'Rate limit exceeded. Please wait before submitting another anonymous report.' }, 429);
    }

    const payload = await req.json();
    const title = String(payload?.title ?? '').trim();
    const description = String(payload?.description ?? '').trim();
    const categoryId = String(payload?.category_id ?? '').trim();
    const locationId = payload?.location_id ? String(payload.location_id).trim() : null;
    const customLocationNote = payload?.custom_location_note ? String(payload.custom_location_note).trim().slice(0, 240) : null;
    const priority = ['low', 'medium', 'high', 'urgent'].includes(payload?.priority) ? payload.priority : 'medium';
    const linkToAccountTracking = Boolean(payload?.link_to_account_tracking ?? true);

    if (title.length < 5 || title.length > 160) {
      return jsonResponse({ error: 'Title must be between 5 and 160 characters.' }, 400);
    }
    if (description.length < 15 || description.length > 4000) {
      return jsonResponse({ error: 'Description must be between 15 and 4000 characters.' }, 400);
    }
    if (!categoryId) {
      return jsonResponse({ error: 'Category is required.' }, 400);
    }

    // Insert complaint with reporter_id = null so staff & department admins cannot identify reporter
    const { data: complaint, error: insertError } = await adminClient
      .from('complaints')
      .insert({
        reporter_id: null,
        is_anonymous: true,
        category_id: categoryId,
        location_id: locationId,
        custom_location_note: customLocationNote,
        title,
        description,
        priority,
        status: 'submitted',
      })
      .select('id, reference_code, status, created_at')
      .single();

    if (insertError || !complaint) {
      return jsonResponse({ error: insertError?.message ?? 'Failed to create anonymous complaint.' }, 400);
    }

    const trackingToken = generateTrackingToken();
    const tokenHash = await sha256Hex(trackingToken);

    const { data: roleRows } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .limit(1);

    const { error: anonInsertError } = await adminClient.from('anonymous_reports').insert({
      complaint_id: complaint.id,
      tracking_token_hash: tokenHash,
      reporter_user_id: linkToAccountTracking ? user.id : null,
      submitted_role: roleRows?.[0]?.role ?? 'student',
    });

    if (anonInsertError) {
      await adminClient.from('complaints').delete().eq('id', complaint.id);
      return jsonResponse({ error: 'Failed to secure anonymous tracking linkage.' }, 500);
    }

    // Audit event records that an anonymous complaint was filed WITHOUT recording actor_id when unlinked
    await adminClient.from('audit_logs').insert({
      actor_id: null,
      actor_role: 'anonymous_reporter',
      action: 'anonymous_complaint_submitted',
      entity_type: 'complaints',
      entity_id: complaint.id,
      metadata: {
        reference_code: complaint.reference_code,
        account_tracking_enabled: linkToAccountTracking,
      },
    });

    return jsonResponse(
      {
        complaint_id: complaint.id,
        reference_code: complaint.reference_code,
        tracking_token: trackingToken,
        status: complaint.status,
        created_at: complaint.created_at,
      },
      201,
    );
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected server error.' }, 500);
  }
});
