import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Reads sports data, which visitors cannot query directly (see docs/DECISIONS.md).
 * It bypasses Row Level Security, so never use it for profiles or other member data.
 */
export function sportsDatabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
