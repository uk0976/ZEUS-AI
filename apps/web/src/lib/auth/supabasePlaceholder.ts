/**
 * Stage 2 Supabase Auth Integration Placeholder.
 * Prepared for Stage 3 Supabase Auth (NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY).
 * Never stores service-role keys or simulates real authentication.
 */

export interface AuthSessionPlaceholder {
  isAuthenticated: false;
  userEmail: null;
  displayName: string;
  mode: "development-preview";
}

export const DEV_AUTH_SESSION: AuthSessionPlaceholder = {
  isAuthenticated: false,
  userEmail: null,
  displayName: "Local Preview User",
  mode: "development-preview",
};

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}
