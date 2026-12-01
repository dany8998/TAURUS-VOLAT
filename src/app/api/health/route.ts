import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/supabase/env";

// Daily ping (Vercel Cron) that keeps the Supabase Free project from pausing.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false }, { status: 401 });
  }

  const { url, anonKey } = getSupabaseEnv();
  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // Lightweight query: RLS returns no rows to anon, but the database is hit.
  const { error } = await supabase.from("works").select("id").limit(1);

  if (error) {
    return Response.json({ ok: false, error: error.code }, { status: 500 });
  }
  return Response.json({ ok: true, at: new Date().toISOString() });
}
