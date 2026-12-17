import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const manager = "manager@demo.crystalpeople.example";
const employee = "employee01@demo.crystalpeople.example";
const password = process.env.CRYSTAL_DEMO_PASSWORD;

async function signIn(page: Page, email: string) {
  await page.goto("/");
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/workspace/);
}

test("sign-in page and workspace access protection", async ({ page }) => {
  await page.goto("/workspace?view=team");
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill("visibility-check");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "password");
});

test("manager publishes a review, database rejects duplicate, employee sees ratings and feedback", async ({ page }) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  test.skip(!password || !url || !key, "Requires a seeded Supabase project and demo password");
  const service = createClient(url!, key!, { auth: { persistSession: false } });
  const { data: person, error } = await service.from("profiles").select("id").eq("full_name", "Aanya Mehta").single();
  if (error) throw error;
  const { data: existing, error: lookupError } = await service.from("reviews").select("review_month").eq("employee_id", person.id).gte("review_month", "2020-01-01").lt("review_month", "2022-01-01");
  if (lookupError) throw lookupError;
  const used = new Set(existing.map((record) => record.review_month.slice(0, 7)));
  const month = Array.from({ length: 24 }, (_, index) => new Date(Date.UTC(2020, index, 1)).toISOString().slice(0, 7)).find((candidate) => !used.has(candidate));
  if (!month) throw new Error("No unused review month in the browser test range.");
  const feedback = "Verified documentation quality and timely handover. Test reference " + randomUUID();
  try {
    await signIn(page, manager);
    await expect(page.getByRole("heading", { name: "Team performance" })).toBeVisible();
    await expect(page.getByRole("table").getByRole("row")).toHaveCount(21);
    await page.getByRole("navigation").getByRole("link", { name: "Write review" }).click();
    const fillReview = async () => {
      await page.getByLabel("Employee", { exact: true }).selectOption(person.id);
      await page.getByLabel("Review month").fill(month);
      for (const label of ["Output Quality", "Attendance", "Teamwork"]) {
        await page.getByRole("group", { name: label }).getByRole("radio", { name: "4 - Exceeds expectations" }).check();
      }
      await page.getByLabel("Manager feedback").fill(feedback);
      await page.getByRole("button", { name: "Publish review" }).click();
    };
    await fillReview();
    await expect(page.getByText("Review published successfully.")).toBeVisible();
    await page.getByRole("link", { name: "Read reviews" }).click();
    await expect(page.getByText(feedback)).toBeVisible();
    await page.getByRole("navigation").getByRole("link", { name: "Write review" }).click();
    await fillReview();
    await expect(page.getByRole("form", { name: "Monthly review" }).getByRole("alert")).toHaveText("A review for this employee and month has already been published.");
    await page.getByRole("button", { name: "Sign out" }).click();

    await signIn(page, employee);
    await expect(page.getByRole("heading", { name: "Welcome, Aanya" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Performance trend" })).toBeVisible();
    await page.getByRole("link", { name: "Review timeline" }).click();
    const record = page.locator("details").filter({ hasText: feedback });
    await record.locator("summary").click();
    await expect(record.getByText(feedback)).toBeVisible();
    await expect(page.getByRole("link", { name: "Write review" })).toHaveCount(0);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole("link", { name: "My performance" }).click();
    await expect(page.getByRole("heading", { name: "Welcome, Aanya" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  } finally {
    if (!process.env.CRYSTAL_E2E_KEEP_REVIEW) {
      const { error: cleanupError } = await service.from("reviews").delete().eq("employee_id", person.id).eq("review_month", month + "-01").eq("comments", feedback);
      if (cleanupError) throw cleanupError;
    }
  }
});

test("Gemini generates and reuses a structured coaching plan", async ({ page }) => {
  test.skip(!password || process.env.CRYSTAL_E2E_LIVE_AI !== "1", "Explicit live Gemini verification consumes free-tier quota");
  await signIn(page, process.env.CRYSTAL_E2E_COACH_EMAIL || employee);
  const crossOrigin = await page.request.post("/api/coach", {
    headers: { origin: "https://cross-origin.example", "sec-fetch-site": "cross-site" },
  });
  expect(crossOrigin.status()).toBe(403);
  await page.getByRole("link", { name: "AI coach", exact: true }).click();
  const generation = page.waitForResponse((response) =>
    new URL(response.url()).pathname === "/api/coach" && response.request().method() === "POST");
  await page.getByRole("button", { name: "Generate my plan" }).click();
  const response = await generation;
  expect(response.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "30-day action plan" })).toBeVisible({ timeout: 28_000 });
  await expect(page.locator(".action-plan li")).toHaveCount(3);
  if (process.env.CRYSTAL_E2E_EXPECT_FRESH_AI === "1") {
    expect((await response.json()).cached).toBe(false);
  }
  await page.getByRole("button", { name: "Check for a new plan" }).click();
  await expect(page.getByText(/SAVED GEMINI PLAN/)).toBeVisible();
});

test("coach reports unconfigured Gemini and rejects unauthenticated access", async ({ page }) => {
  test.skip(!password || Boolean(process.env.GEMINI_API_KEY) || Boolean(process.env.CRYSTAL_E2E_URL), "Requires the local app without a Gemini key");
  const anonymous = await page.request.post("/api/coach");
  expect(anonymous.status()).toBe(401);
  await signIn(page, employee);
  await page.getByRole("link", { name: "AI coach", exact: true }).click();
  await page.getByRole("button", { name: "Generate my plan" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("The AI coach is unavailable until its service is configured.");
});
