import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { coachHistory, coachInstruction, planSchema } from "@/lib/coach";
import { publicSupabaseConfig } from "@/lib/config";
import { type Review, reviewFields } from "@/lib/domain";
import { supabaseServer } from "@/lib/supabase";

export const maxDuration = 30;

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  // Browsers compare the public origins before a reverse proxy rewrites the request URL.
  const crossOrigin = fetchSite ? fetchSite !== "same-origin" : origin && origin !== new URL(request.url).origin;
  if (crossOrigin) return reply({ error: "Open the coach from your workspace." }, 403);
  const database = await supabaseServer();
  const config = publicSupabaseConfig();
  if (!database || !config) return reply({ error: "The workspace is unavailable." }, 503);
  const { data: { user } } = await database.auth.getUser();
  if (!user) return reply({ error: "Sign in again to use the coach." }, 401);
  const { data: profile, error: profileError } = await database.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profileError) return reply({ error: "Unable to verify your workspace access. Try again." }, 503);
  if (profile?.role !== "employee") return reply({ error: "The coach is available in employee workspaces." }, 403);

  const { data: reviews, error: reviewError } = await database.from("reviews").select(reviewFields)
    .eq("employee_id", user.id).order("review_month", { ascending: false }).limit(12);
  if (reviewError) return reply({ error: "Unable to load review history. Try again." }, 503);
  if (!reviews.length) return reply({ error: "A published review is required to generate a plan." }, 422);

  const key = process.env.GEMINI_API_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
  if (!key || !serviceKey) return reply({ error: "The AI coach is unavailable until its service is configured." }, 503);

  const input = JSON.stringify(coachHistory(reviews as Review[]));
  const responseSchema = z.toJSONSchema(planSchema);
  const fingerprint = createHash("sha256").update(JSON.stringify([model, coachInstruction, responseSchema, input])).digest("hex");
  const service = createClient(config.url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: reservation, error: reservationError } = await service.rpc("reserve_coach_request", {
    subject: user.id, input_hash: fingerprint, daily_limit: 20,
  }).single<{ state: string; previous_result: unknown; reservation: string | null }>();
  if (reservationError || !reservation) return reply({ error: "The coach is temporarily unavailable. Try again." }, 503);
  if (reservation.state === "cached") {
    const cached = planSchema.safeParse(reservation.previous_result);
    return cached.success
      ? reply({ plan: cached.data, reviewCount: reviews.length, cached: true })
      : reply({ error: "The saved plan is unavailable. Contact the demo administrator." }, 503);
  }
  if (reservation.state === "busy") return reply({ error: "A plan is already being generated. Try again in a moment." }, 409);
  if (reservation.state === "quota") return reply({ error: "The demo has reached its daily coaching limit. Try again after midnight UTC." }, 429);

  try {
    const result = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      signal: AbortSignal.timeout(18_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: coachInstruction }] },
        contents: [{ role: "user", parts: [{ text: input }] }],
        generationConfig: { responseMimeType: "application/json", responseJsonSchema: responseSchema, maxOutputTokens: 4096 },
      }),
    });
    if (result.status === 429) return reply({ error: "Gemini is at its free-tier limit. Try again later." }, 429);
    if (!result.ok) return reply({ error: "Gemini is temporarily unavailable. Try again later." }, 502);
    const payload = await result.json();
    const parts = payload.candidates?.[0]?.content?.parts as { text?: string; thought?: boolean }[] | undefined;
    const text = parts?.filter((part) => !part.thought).map((part) => part.text ?? "").join("");
    const plan = planSchema.parse(JSON.parse(text ?? ""));
    const { error } = await service.from("coach_cache").update({ result: plan })
      .eq("employee_id", user.id).eq("started_at", reservation.reservation);
    if (error) return reply({ error: "Unable to save the coaching plan. Try again shortly." }, 503);
    return reply({ plan, reviewCount: reviews.length, cached: false });
  } catch {
    return reply({ error: "Gemini could not complete a valid coaching plan. Try again shortly." }, 502);
  }
}
