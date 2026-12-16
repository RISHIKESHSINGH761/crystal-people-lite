import { createClient } from "@supabase/supabase-js";

const departments = {
  Operations: ["Operations Analyst", "Process Coordinator", "Shift Lead", "Planning Associate"],
  Finance: ["Finance Analyst", "Accounts Associate", "Reporting Specialist", "Payroll Coordinator"],
  "Client Services": ["Client Success Associate", "Account Coordinator", "Service Analyst", "Client Support Lead"],
  "People & Culture": ["People Operations Associate", "Talent Coordinator", "HR Analyst", "Learning Specialist"],
  Technology: ["Application Analyst", "QA Analyst", "Systems Coordinator", "Data Associate"],
};
const names = [
  "Aanya Mehta", "Arjun Rao", "Sara D'Souza", "Vikram Nair",
  "Diya Shah", "Kabir Sethi", "Riya Kapoor", "Aditya Menon",
  "Tara Desai", "Neel Iyer", "Sana Khan", "Rohan Bhat",
  "Maya Pillai", "Ishaan Verma", "Nisha Patil", "Dev Malhotra",
  "Anika Joshi", "Ravi Thomas", "Kavya Reddy", "Aman Gill",
];
const context = [
  ["the daily shipment exception log", "flag recurring delays in the Monday handover"],
  ["the dispatch checklist", "record causes alongside each unresolved exception"],
  ["shift reconciliation", "give the incoming lead more context on open issues"],
  ["the capacity forecast", "validate assumptions with shift leads before publishing"],
  ["monthly cost reconciliation", "include source references for each material variance"],
  ["the supplier payment tracker", "raise ageing items during the weekly check-in"],
  ["the reporting pack", "add a peer check before the final submission"],
  ["the payroll inputs register", "confirm late changes a day before the cut-off"],
  ["client onboarding notes", "set a clear owner for each open follow-up"],
  ["the account change tracker", "summarise decisions in writing after client calls"],
  ["the service-response report", "highlight repeated issues in the weekly briefing"],
  ["the client escalations queue", "use a handover template for multi-team cases"],
  ["the new-starter checklist", "review completion with hiring managers every Friday"],
  ["interview scheduling", "reserve buffer time for last-minute changes"],
  ["the headcount report", "reconcile cost centre changes before sharing results"],
  ["the induction calendar", "collect attendee feedback after each session"],
  ["the application release checklist", "confirm rollback ownership at the planning meeting"],
  ["the regression test suite", "include boundary cases for each new release"],
  ["the access request queue", "document the reason for recurring approval delays"],
  ["the operations dashboard", "add a validation check for data arriving after the cut-off"],
];
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.CRYSTAL_DEMO_PASSWORD;
if (!url || !key || !password || password.length < 12) {
  throw new Error("Set the Supabase URL, server-only service key and a demo password of at least 12 characters in .env.local.");
}
const database = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const existingUsers = new Map();
for (let page = 1; ; page++) {
  const { data, error } = await database.auth.admin.listUsers({ page, perPage: 100 });
  if (error) throw error;
  for (const user of data.users) existingUsers.set(user.email, user);
  if (data.users.length < 100) break;
}

async function profile(email, full_name, department, job_title, role) {
  let user = existingUsers.get(email);
  if (!user) {
    const { data, error } = await database.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    user = data.user;
  }
  const { error } = await database.from("profiles").upsert({ id: user.id, full_name, department, job_title, role });
  if (error) throw error;
  return user.id;
}

const manager = await profile("manager@demo.crystalpeople.example", "Priya Raman", "People & Culture", "Performance Manager", "manager");
const departmentsList = Object.entries(departments);
const dates = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: "Asia/Kolkata" }).formatToParts(new Date());
const year = Number(dates.find(({ type }) => type === "year").value);
const monthIndex = Number(dates.find(({ type }) => type === "month").value) - 1;
const reviews = [];
for (const [index, employee] of names.entries()) {
  const [department, titles] = departmentsList[Math.floor(index / 4)];
  const id = await profile("employee" + String(index + 1).padStart(2, "0") + "@demo.crystalpeople.example", employee, department, titles[index % 4], "employee");
  const [deliverable, nextStep] = context[index];
  const reviewedThisMonth = index % 5 === 1 || index % 5 === 2;
  const cycleCount = reviewedThisMonth ? 7 : 6;
  for (let cycle = 0; cycle < cycleCount; cycle++) {
    const month = new Date(Date.UTC(year, monthIndex + cycle - 6, 1));
    const output_quality = index === 0 ? [3, 3, 4, 4, 5, 5][cycle] : 3 + ((index * 3 + cycle + Math.floor(cycle / 2)) % 3);
    const attendance = index === 0 ? [4, 5, 4, 4, 5, 5][cycle] : 3 + ((index + cycle * 2) % 3);
    const teamwork = index === 0 ? [3, 4, 3, 4, 4, 4][cycle] : 2 + ((index * 3 + cycle + 1) % 4);
    const opening = output_quality >= 4
      ? ["Delivered a reliable update to", "Took ownership of", "Improved the accuracy of"][cycle % 3]
      : ["Needed a second pass on", "Missed a verification step in", "Needed additional support with"][cycle % 3];
    const collaboration = teamwork >= 4 ? "Kept colleagues informed with clear updates." : "Earlier communication on dependencies would help the team plan.";
    const reliability = attendance === 3 ? "Two delayed handovers affected the schedule." : "Kept agreed handover times.";
    reviews.push({
      employee_id: id, manager_id: manager, review_month: month.toISOString().slice(0, 10),
      output_quality, attendance, teamwork,
      comments: opening + " " + deliverable + ". " + collaboration + " " + reliability + " Next month, " + nextStep + ".",
      created_at: cycle === 6 ? new Date().toISOString() : new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 27, 10)).toISOString(),
    });
  }
}
const { error } = await database.from("reviews").upsert(reviews, { onConflict: "employee_id,review_month", ignoreDuplicates: true });
if (error) throw error;
console.log("Provisioned 1 manager, 20 employees and up to 128 demo reviews. Existing reviews and passwords were preserved.");
