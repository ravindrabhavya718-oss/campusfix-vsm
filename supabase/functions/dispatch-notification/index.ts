// Edge Function: dispatch-notification
// Creates in-app notification records and reports honestly whether external providers (Email/Push/SMS) are configured.
// Never fabricates delivery when external credentials are missing.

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

    const { data: callerRoles } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('is_active', true);

    const isAuthorized = (callerRoles ?? []).some((r: { role: string }) =>
      ['super_admin', 'department_admin'].includes(r.role),
    );
    if (!isAuthorized) {
      return jsonResponse({ error: 'Forbidden.' }, 403);
    }

    const payload = await req.json();
    const targetUserId = String(payload?.user_id ?? '');
    const title = String(payload?.title ?? '').trim();
    const body = String(payload?.body ?? '').trim();
    const channel = ['in_app', 'email', 'push', 'sms'].includes(payload?.channel) ? payload.channel : 'in_app';

    if (!targetUserId || !title || !body) {
      return jsonResponse({ error: 'user_id, title, and body are required.' }, 400);
    }

    let externalStatus: 'in_app_only' | 'delivered' | 'skipped_unconfigured' = 'in_app_only';
    let providerMessage = 'Stored as in-app notification.';

    if (channel === 'email') {
      const resendKey = Deno.env.get('RESEND_API_KEY');
      if (!resendKey) {
        externalStatus = 'skipped_unconfigured';
        providerMessage = 'Email provider (RESEND_API_KEY) is not configured; stored in-app only.';
      } else {
        const { data: targetProfile } = await adminClient
          .from('profiles')
          .select('email')
          .eq('id', targetUserId)
          .single();

        if (targetProfile?.email) {
          const emailRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: Deno.env.get('NOTIFICATION_FROM_EMAIL') ?? 'CampusFix <noreply@campusfix.local>',
              to: [targetProfile.email],
              subject: title,
              text: body,
            }),
          });
          externalStatus = emailRes.ok ? 'delivered' : 'skipped_unconfigured';
          providerMessage = emailRes.ok ? 'Email dispatched.' : 'Email provider rejected request.';
        }
      }
    } else if (channel === 'push' || channel === 'sms') {
      externalStatus = 'skipped_unconfigured';
      providerMessage = `External ${channel.toUpperCase()} provider credentials are not configured; stored in-app only.`;
    }

    const { data: notification, error: insertError } = await adminClient
      .from('notifications')
      .insert({
        user_id: targetUserId,
        title,
        body,
        category: String(payload?.category ?? 'system'),
        reference_type: payload?.reference_type ?? null,
        reference_id: payload?.reference_id ?? null,
        channel,
        external_delivery_status: externalStatus,
      })
      .select()
      .single();

    if (insertError) {
      return jsonResponse({ error: insertError.message }, 400);
    }

    return jsonResponse({
      notification,
      external_delivery_status: externalStatus,
      message: providerMessage,
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected server error.' }, 500);
  }
});
