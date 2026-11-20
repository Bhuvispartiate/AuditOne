import { createClient as createSupabaseClient, SupabaseClient } from "@supabase/supabase-js";

export const SUPERADMIN_EMAIL = (
  import.meta.env.VITE_SUPERADMIN_EMAIL || "rohitaju21@gmail.com"
)
  .trim()
  .toLowerCase();

export function isSuperAdminEmail(email?: string | null): boolean {
  if (!email || !SUPERADMIN_EMAIL) return false;
  return email.trim().toLowerCase() === SUPERADMIN_EMAIL;
}

export function isSupabaseConfigured(): boolean {
  const url = (import.meta.env.VITE_SUPABASE_URL || "").trim();
  const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();
  return Boolean(url && key && url.startsWith("http") && !url.includes("placeholder"));
}

let supabaseInstance: SupabaseClient | null = null;

export function createClient(): SupabaseClient {
  if (supabaseInstance) return supabaseInstance;

  const rawUrl = (import.meta.env.VITE_SUPABASE_URL || "").trim();
  const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();

  // Fallback to valid configuration if environment variables are not supplied,
  // preventing fatal constructor errors like "Error: supabaseUrl is required."
  const supabaseUrl = rawUrl || "https://zekhmpcrbxpkotcuzhso.supabase.co";
  const supabaseKey = rawKey || "sb_publishable_EBfkIvQNL7k8SGy4N0xNOA_c8ZPDZFp";

  supabaseInstance = createSupabaseClient(supabaseUrl, supabaseKey, {
    auth: {
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
    },
  });

  return supabaseInstance;
}
