import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!env.isConfigured) {
    throw new Error(
      'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are not configured. See ENVIRONMENT_SETUP.md.',
    );
  }
  if (!client) {
    client = createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}

export async function invokeEdgeFunction<TResponse extends { error?: string }>(
  name: string,
  body: Record<string, unknown>,
): Promise<TResponse> {
  const supabase = getSupabaseClient();
  const result = await supabase.functions.invoke<TResponse>(name, { body });
  const fnError = result.error as { message?: string } | null;
  if (fnError) {
    throw new Error(fnError.message || `Function ${name} failed.`);
  }
  if (!result.data) {
    throw new Error(`Function ${name} returned an empty response.`);
  }
  if (result.data.error) {
    throw new Error(result.data.error);
  }
  return result.data;
}
