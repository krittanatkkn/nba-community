import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

/** These tests write data, so they only ever run against a local Supabase. */
export function localSupabase() {
  if (new URL(url).hostname !== "127.0.0.1") throw new Error("Use a local Supabase for this test");
  return createClient(url, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
