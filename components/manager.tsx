import Link from "next/link";
import { ArrowRight, CalendarDays, CircleCheck, ClipboardList, Plus, UsersRound } from "lucide-react";
import { average, initials, monthLabel, type Profile, type Review } from "@/lib/domain";
import { Empty, PageHeading } from "./shell";
import { ReviewForm } from "./review-form";
import { Timeline } from "./performance";

export function ManagerDashboard({ view, employees, reviews, month, today, published }: {
  view: string; employees: Profile[]; reviews: Review[]; month: string; today: string; published: boolean;
}) {
  if (view === "new") return <>
    <PageHeading label="PERFORMANCE REVIEWS" title="Write a review" description="Share clear feedback and give your employee a concrete next step." />
    <ReviewForm employees={employees} month={today} />
  </>;

  const complete = new Set(reviews.map((review) => review.employee_id));
  const percent = employees.length ? Math.round(complete.size / employees.length * 100) : 0;
  const reviewed = new Map(reviews.map((review) => [review.employee_id, review]));
  const teamAverage = reviews.length ? (reviews.reduce((sum, review) => sum + average(review), 0) / reviews.length).toFixed(1) : "—";
  const isTeam = view === "team";
  return <>
    <PageHeading label="PERFORMANCE WORKSPACE" title={isTeam ? "Team reviews" : "Team performance"} description={isTeam ? "Browse published ratings and feedback across your team." : "Track your monthly review cycle and see who still needs feedback."}
      action={<Link href="/workspace?view=new" className="button primary"><Plus size={18} /> Write a review</Link>} />
    {published && <p className="notice success" role="status"><CircleCheck size={18} /> Review published successfully.</p>}
    <section className="cycle-bar" aria-label="Review period">
      <div><span className="icon-well"><CalendarDays size={20} /></span><div><strong>{monthLabel(month)}</strong><small>Monthly review cycle</small></div></div>
      <form method="get" action="/workspace">
        {isTeam && <input type="hidden" name="view" value="team" />}
        <label className="sr-only" htmlFor="filter-month">Filter by month</label>
        <input id="filter-month" type="month" name="month" defaultValue={month} min="2000-01" max={today} required />
        <button className="button secondary">Apply</button>
      </form>
    </section>
    {isTeam ? reviews.length
      ? <Timeline reviews={reviews} employeeNames={Object.fromEntries(employees.map((person) => [person.id, person.full_name]))} />
      : <section className="panel"><Empty title="No reviews for this month" message="Choose another month or write the first review in this cycle." /></section>
      : <>
        <div className="stats-grid">
          <div className="panel stat"><span className="icon-well"><UsersRound size={19} /></span><p>Team members</p><strong>{employees.length}</strong><small>Employees in your workspace</small></div>
          <div className="panel stat"><span className="icon-well blue"><ClipboardList size={19} /></span><p>Reviews published</p><strong>{complete.size}<span> / {employees.length}</span></strong><small>{percent}% of the team reviewed</small></div>
          <div className="panel stat"><span className="icon-well amber"><ChartIcon /></span><p>Team average</p><strong>{teamAverage}{reviews.length > 0 && <span> / 5</span>}</strong><small>Across published ratings</small></div>
        </div>
        <section className="panel roster">
          <div className="panel-heading"><div><h2>Review roster</h2><p>Publication status for {monthLabel(month)}.</p></div><Link className="text-link" href={"/workspace?view=team&month=" + month}>Read reviews <ArrowRight size={16} /></Link></div>
          {employees.length ? <div className="table-wrap"><table>
            <thead><tr><th scope="col">Employee</th><th scope="col">Department</th><th scope="col">Status</th><th scope="col">Average</th></tr></thead>
            <tbody>{employees.map((employee) => {
              const review = reviewed.get(employee.id);
              return <tr key={employee.id}><td><div className="person"><span className="avatar">{initials(employee.full_name)}</span><span><strong>{employee.full_name}</strong><small>{employee.job_title}</small></span></div></td>
                <td>{employee.department}</td><td><span className={review ? "pill done" : "pill pending"}>{review ? "Published" : "Pending"}</span></td><td>{review ? average(review).toFixed(1) + " / 5" : "—"}</td></tr>;
            })}</tbody>
          </table></div> : <Empty title="No employees provisioned" message="Employee accounts will appear here once the workspace has been seeded." />}
        </section>
      </>}
  </>;
}

function ChartIcon() {
  return <span aria-hidden="true" className="mini-bars"><i /><i /><i /></span>;
}
