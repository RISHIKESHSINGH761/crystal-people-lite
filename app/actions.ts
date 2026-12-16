"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase";
import { reviewSchema } from "@/lib/domain";

export type ActionState = { error?: string; field?: string };
const loginSchema = z.object({ email: z.email(), password: z.string().min(1).max(128) });

export async function signIn(_: ActionState, form: FormData): Promise<ActionState> {
  const credentials = loginSchema.safeParse({
    email: String(form.get("email") ?? "").trim().toLowerCase(), password: form.get("password"),
  });
  if (!credentials.success) return { error: "Enter a valid work email and password." };
  const database = await supabaseServer();
  if (!database) return { error: "Sign-in is unavailable until Supabase is configured." };
  const { error } = await database.auth.signInWithPassword(credentials.data);
  if (error) {
    if (error.status === 429) return { error: "Too many sign-in attempts. Wait a moment and try again." };
    if (error.code === "invalid_credentials") return { error: "That email and password combination did not match." };
    return { error: "Sign-in is temporarily unavailable. Try again shortly." };
  }
  redirect("/workspace");
}

export async function signOut() {
  const database = await supabaseServer();
  if (database) {
    const { error } = await database.auth.signOut({ scope: "local" });
    if (error) throw new Error("Unable to sign out. Please retry.");
  }
  redirect("/");
}

export async function submitReview(_: ActionState, form: FormData): Promise<ActionState> {
  const database = await supabaseServer();
  if (!database) return { error: "Review submission is temporarily unavailable." };
  const { data: { user } } = await database.auth.getUser();
  if (!user) return { error: "Your session has expired. Sign in again to publish a review." };
  const { data: manager, error: profileError } = await database.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profileError) return { error: "Unable to verify your workspace permissions. Try again." };
  if (manager?.role !== "manager") return { error: "Only a manager can publish reviews." };

  const review = reviewSchema.safeParse(Object.fromEntries(form));
  if (!review.success) {
    const issue = review.error.issues[0];
    return { error: issue.message, field: String(issue.path[0]) };
  }
  const { error } = await database.from("reviews").insert({
    ...review.data, review_month: review.data.review_month + "-01", manager_id: user.id,
  });
  if (error?.code === "23505") return { error: "A review for this employee and month has already been published.", field: "review_month" };
  if (error?.code === "42501" || error?.code === "23503") return { error: "Select a valid employee and eligible review month." };
  if (error) return { error: "The review could not be published. Your entries are still here. Try again." };
  redirect("/workspace?month=" + review.data.review_month + "&published=1");
}
