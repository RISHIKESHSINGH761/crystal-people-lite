import { createClient } from "@supabase/supabase-js";
import { publicSupabaseConfig } from "@/lib/config";
import { supabaseServer } from "@/lib/supabase";
import { coachReply, generateCoach } from "@/supabase/functions/_shared/coach";

export const maxDuration = 30;

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  // Browsers compare the public origins before a reverse proxy rewrites the request URL.
  const crossOrigin = fetchSite ? fetchSite !== "same-origin" : origin && origin !== new URL(request.url).origin;
  if (crossOrigin) return coachReply({ error: "Open the coach from your workspace." }, 403);
  const database = await supabaseServer();
  const config = publicSupabaseConfig();
  if (!database || !config) return coachReply({ error: "The workspace is unavailable." }, 503);
  const { data: { user } } = await database.auth.getUser();
  if (!user) return coachReply({ error: "Sign in again to use the coach." }, 401);

  if (process.env.CRYSTAL_COACH_PROVIDER === "supabase") {
    const { data: { session } } = await database.auth.getSession();
    if (!session) return coachReply({ error: "Sign in again to use the coach." }, 401);
    try {
      const response = await fetch(config.url + "/functions/v1/performance-coach", {
        method: "POST",
        headers: { apikey: config.key, Authorization: "Bearer " + session.access_token },
        signal: AbortSignal.timeout(24_000),
      });
      if (!response.headers.get("content-type")?.includes("application/json")) {
        return coachReply({ error: "The coaching service is temporarily unavailable. Try again." }, 502);
      }
      return coachReply(await response.json(), response.status);
    } catch {
      return coachReply({ error: "The coaching service could not be reached. Try again." }, 502);
    }
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const service = serviceKey ? createClient(config.url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  }) : null;
  return generateCoach(database, user.id, service, process.env.GEMINI_API_KEY, process.env.GEMINI_MODEL);
}
