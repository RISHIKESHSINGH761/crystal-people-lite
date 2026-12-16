import { signOut } from "@/app/actions";
import { EmployeeDashboard } from "@/components/employee";
import { ManagerDashboard } from "@/components/manager";
import { Shell } from "@/components/shell";
import { currentMonth, reviewFields, type Profile, type Review } from "@/lib/domain";
import { requireProfile } from "@/lib/supabase";

export default async function Workspace({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ database, profile }, params] = await Promise.all([requireProfile(), searchParams]);
  if (!profile) return <main className="status-page"><h1>Workspace access pending</h1><p>Your account needs a Crystal People profile.</p><form action={signOut}><button className="button primary">Sign out</button></form></main>;
  if (profile.role === "manager") {
    const view = params.view === "new" || params.view === "team" ? params.view : "overview";
    const today = currentMonth();
    const month = typeof params.month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(params.month) && params.month >= "2000-01" && params.month <= today ? params.month : today;
    const [people, ratings] = await Promise.all([
      database.from("profiles").select("*").eq("role", "employee").order("full_name"),
      view === "new" ? Promise.resolve({ data: [], error: null }) : database.from("reviews").select(reviewFields).eq("review_month", month + "-01").order("created_at", { ascending: false }),
    ]);
    if (people.error || ratings.error) throw new Error("Unable to load team reviews.");
    return <Shell profile={profile} view={view}><ManagerDashboard view={view} employees={people.data as Profile[]} reviews={ratings.data as Review[]} month={month} today={today} published={params.published === "1"} /></Shell>;
  }
  const view = params.view === "history" || params.view === "coach" ? params.view : "overview";
  const { data, error } = await database.from("reviews").select(reviewFields).eq("employee_id", profile.id).order("review_month", { ascending: false });
  if (error) throw new Error("Unable to load personal reviews.");
  return <Shell profile={profile} view={view}><EmployeeDashboard profile={profile} view={view} reviews={data as Review[]} /></Shell>;
}
