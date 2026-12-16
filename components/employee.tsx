import Link from "next/link";
import { ArrowRight, CalendarDays, ClipboardCheck, Sparkles, Star, UsersRound } from "lucide-react";
import { type Profile, type Review, metrics, monthLabel } from "@/lib/domain";
import { CoachPanel } from "./coach-panel";
import { PerformanceChart, Timeline } from "./performance";
import { PageHeading } from "./shell";

const icons = [Star, CalendarDays, UsersRound];

export function EmployeeDashboard({ profile, reviews, view }: { profile: Profile; reviews: Review[]; view: string }) {
  const latest = reviews[0];
  if (view === "coach") return <>
    <PageHeading label="DEVELOPMENT" title="AI Performance Coach" description="Turn your review history into measurable goals for the next month." />
    <CoachPanel hasReviews={Boolean(latest)} />
  </>;
  if (view === "history") return <>
    <PageHeading label="PERFORMANCE WORKSPACE" title="Review timeline" description="Explore your monthly ratings and feedback from your manager." />
    <Timeline reviews={reviews} />
  </>;

  return <>
    <PageHeading label="PERFORMANCE WORKSPACE" title={"Welcome, " + profile.full_name.split(" ")[0]} description="See how your performance is progressing and where to focus next."
      action={<Link href="/workspace?view=coach" className="button primary"><Sparkles size={17} /> Open AI coach</Link>} />
    <div className="stats-grid">
      {metrics.map((metric, index) => {
        const Icon = icons[index];
        return <div className="panel stat" key={metric.key}>
          <span className={"icon-well " + ["", "blue", "amber"][index]}><Icon size={19} /></span>
          <p>{metric.label}</p><strong>{latest?.[metric.key] ?? "—"}{latest && <span> / 5</span>}</strong>
          <small>{latest ? monthLabel(latest.review_month) : "Awaiting first review"}</small>
        </div>;
      })}
    </div>
    <div className="employee-grid">
      <PerformanceChart reviews={reviews} />
      <section className="panel latest-feedback">
        <span className="icon-well"><ClipboardCheck size={20} /></span><h2>Latest feedback</h2>
        {latest ? <><p className="feedback-month">{monthLabel(latest.review_month)}</p><blockquote>{latest.comments}</blockquote></>
          : <p>Your manager's feedback will appear after your first review is published.</p>}
        <Link href="/workspace?view=history" className="text-link">View timeline <ArrowRight size={16} /></Link>
      </section>
    </div>
  </>;
}
