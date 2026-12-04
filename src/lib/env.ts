export interface AppEnvConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  institutionName: string;
  institutionLocation: string;
  enableOtpLogin: boolean;
  enablePushNotifications: boolean;
  vapidPublicKey: string;
  isConfigured: boolean;
}

function readBool(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return value.toLowerCase() === 'true';
  return fallback;
}

export const env: AppEnvConfig = (() => {
  const supabaseUrl = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const supabaseAnonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  const institutionName =
    String(import.meta.env.VITE_INSTITUTION_NAME ?? '').trim() || 'VSM College, Ravulapalem';
  const institutionLocation =
    String(import.meta.env.VITE_INSTITUTION_LOCATION ?? '').trim() ||
    'Ravulapalem, Andhra Pradesh, India';

  const isConfigured =
    supabaseUrl.startsWith('https://') || supabaseUrl.startsWith('http://')
      ? supabaseAnonKey.length > 20
      : false;

  return {
    supabaseUrl,
    supabaseAnonKey,
    institutionName,
    institutionLocation,
    enableOtpLogin: readBool(import.meta.env.VITE_ENABLE_OTP_LOGIN, false),
    enablePushNotifications: readBool(import.meta.env.VITE_ENABLE_PUSH_NOTIFICATIONS, false),
    vapidPublicKey: String(import.meta.env.VITE_VAPID_PUBLIC_KEY ?? '').trim(),
    isConfigured,
  };
})();
