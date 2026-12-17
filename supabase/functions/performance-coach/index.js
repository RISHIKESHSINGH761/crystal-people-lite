import { createClient } from "@supabase/supabase-js";
import { coachReply, generateCoach } from "../_shared/coach.ts";

Deno.serve(async (request) => {
  if (request.method !== "POST") return coachReply({ error: "Method not allowed." }, 405);
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return coachReply({ error: "Sign in again to use the coach." }, 401);
  const token = authorization.slice(7);
  const url = Deno.env.get("SUPABASE_URL");
  const publicKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !publicKey) return coachReply({ error: "The workspace is unavailable." }, 503);

  const auth = { persistSession: false, autoRefreshToken: false };
  const database = createClient(url, publicKey, { auth, global: { headers: { Authorization: authorization } } });
  const { data: { user }, error } = await database.auth.getUser(token);
  if (error || !user) return coachReply({ error: "Sign in again to use the coach." }, 401);
  const service = serviceKey ? createClient(url, serviceKey, { auth }) : null;
  return generateCoach(database, user.id, service, Deno.env.get("GEMINI_API_KEY"), Deno.env.get("GEMINI_MODEL"));
});
