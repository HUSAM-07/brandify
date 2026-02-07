import { createClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase admin client (uses service role key to bypass RLS).
 * Never import this in client components.
 */
export function createSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment."
    );
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  });
}
