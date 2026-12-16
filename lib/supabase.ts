import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { publicSupabaseConfig } from "./config";
import type { Profile } from "./domain";

export async function supabaseServer() {
  const config = publicSupabaseConfig();
  if (!config) return null;
  const jar = await cookies();
  return createServerClient(config.url, config.key, {
    cookieOptions: { httpOnly: true, sameSite: "lax" },
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        try {
          values.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // The proxy refreshes the session for server components.
        }
      },
    },
  });
}

export async function requireProfile() {
  const database = await supabaseServer();
  if (!database) redirect("/");
  const { data: { user } } = await database.auth.getUser();
  if (!user) redirect("/");
  const { data, error } = await database.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) throw new Error("Unable to load workspace profile.");
  return { database, profile: data as Profile | null };
}
