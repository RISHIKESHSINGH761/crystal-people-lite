import { z } from "zod";

export const metrics = [
  { key: "output_quality", label: "Output Quality", description: "Accuracy, completeness and ownership", color: "#0d8070" },
  { key: "attendance", label: "Attendance", description: "Punctuality and schedule reliability", color: "#6689df" },
  { key: "teamwork", label: "Teamwork", description: "Collaboration, communication and support", color: "#cf8d32" },
] as const;

export type Profile = { id: string; full_name: string; department: string; job_title: string; role: "manager" | "employee" };
export type Review = {
  id: string; employee_id: string; review_month: string; output_quality: number;
  attendance: number; teamwork: number; comments: string; created_at: string;
};

export const reviewFields = "id,employee_id,review_month,output_quality,attendance,teamwork,comments,created_at";

export function currentMonth(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    month: "2-digit", year: "numeric", timeZone: "Asia/Kolkata",
  }).formatToParts(date);
  return parts.find(({ type }) => type === "year")!.value + "-" + parts.find(({ type }) => type === "month")!.value;
}

export function monthLabel(month: string, short = false) {
  return new Intl.DateTimeFormat("en-GB", { month: short ? "short" : "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(month.length === 7 ? month + "-01" : month));
}

export function monthRange(end: string, count: number) {
  const [year, month] = end.slice(0, 7).split("-").map(Number);
  return Array.from({ length: count }, (_, index) =>
    new Date(Date.UTC(year, month - count + index, 1)).toISOString().slice(0, 7),
  );
}

export function average(review: Review) {
  return metrics.reduce((total, metric) => total + review[metric.key], 0) / metrics.length;
}

export function initials(name: string) {
  return name.split(" ").map((part) => part[0]).slice(0, 2).join("");
}

const rating = z.coerce.number().int("Choose a whole-number rating.").min(1, "Choose a rating from 1 to 5.").max(5, "Choose a rating from 1 to 5.");

export const reviewSchema = z.object({
  employee_id: z.uuid("Select an employee."),
  review_month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Choose a valid month.")
    .refine((month) => month >= "2000-01" && month <= currentMonth(), "Choose a month from January 2000 through the current month."),
  output_quality: rating,
  attendance: rating,
  teamwork: rating,
  comments: z.string().trim().min(10, "Write at least 10 characters of feedback.").max(1500, "Keep feedback within 1,500 characters."),
});
