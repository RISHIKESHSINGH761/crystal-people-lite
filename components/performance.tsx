import { CalendarDays, ChevronDown } from "lucide-react";
import { average, metrics, monthLabel, monthRange, type Review } from "@/lib/domain";
import { Empty } from "./shell";

export function Timeline({ reviews, employeeNames }: { reviews: Review[]; employeeNames?: Record<string, string> }) {
  return <section className="panel timeline">
    <div className="panel-heading"><div><h2>{employeeNames ? "Published reviews" : "Review timeline"}</h2><p>Open a review to see ratings and manager feedback.</p></div></div>
    {reviews.length ? reviews.map((review, index) => <details className="timeline-item" key={review.id} open={index === 0 || undefined}>
      <summary>
        <span className="icon-well"><CalendarDays size={18} /></span>
        <span className="timeline-title"><strong>{employeeNames?.[review.employee_id] ?? monthLabel(review.review_month)}</strong>
          <small>{employeeNames ? monthLabel(review.review_month) + " · " : ""}Published {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(review.created_at))}</small>
        </span>
        <span className="pill done">{average(review).toFixed(1)} / 5</span><ChevronDown size={17} className="timeline-chevron" />
      </summary>
      <div className="timeline-feedback">
        <div className="timeline-scores">{metrics.map((metric) => <div key={metric.key}><small>{metric.label}</small><strong>{review[metric.key]} <span>/ 5</span></strong></div>)}</div>
        <strong>Manager feedback</strong><p>{review.comments}</p>
      </div>
    </details>) : <Empty title="No monthly reviews yet" message="Your published ratings and feedback will appear here." />}
  </section>;
}

const axis = [5, 4, 3, 2, 1];

export function PerformanceChart({ reviews }: { reviews: Review[] }) {
  const end = reviews[0]?.review_month;
  const months = end ? monthRange(end, 6) : [];
  const byMonth = new Map(reviews.map((review) => [review.review_month.slice(0, 7), review]));
  const x = (index: number) => 41 + index * 98;
  const y = (score: number) => 18 + (5 - score) * 41;
  return <section className="panel chart-card">
    <div className="panel-heading"><div><h2>Performance trend</h2><p>Monthly ratings through your latest review.</p></div><span className="pill neutral">6 months</span></div>
    {months.length ? <>
      <div className="chart-legend">{metrics.map((metric) => <span key={metric.key}><i style={{ background: metric.color }} />{metric.label}</span>)}</div>
      <svg className="trend-svg" viewBox="0 0 565 224" role="img" aria-label="Line chart of monthly ratings from 1 to 5. Values are also listed in the review timeline.">
        {axis.map((score) => <g key={score}><text x="14" y={y(score) + 4}>{score}</text><line x1="40" x2="539" y1={y(score)} y2={y(score)} stroke="#e3ebe8" strokeDasharray="4 4" /></g>)}
        {months.map((month, index) => <text key={month} x={x(index)} y="212" textAnchor="middle">{monthLabel(month, true).split(" ")[0]}</text>)}
        {metrics.map((metric, series) => <g key={metric.key}>
          {months.map((month, index) => {
            const review = byMonth.get(month);
            const previous = byMonth.get(months[index - 1]);
            return review && <g key={month}>
              {previous && <line x1={x(index - 1)} x2={x(index)} y1={y(previous[metric.key])} y2={y(review[metric.key])} stroke={metric.color} strokeWidth="2.7" strokeDasharray={["", "7 4", "2 4"][series]} />}
              <circle cx={x(index)} cy={y(review[metric.key])} r={5.5 - series * 1.1} fill="white" stroke={metric.color} strokeWidth="1.9"><title>{monthLabel(month)} · {metric.label} · {review[metric.key]} / 5</title></circle>
            </g>;
          })}
        </g>)}
      </svg>
    </> : <Empty title="Your chart is waiting for a review" message="A published review will add the first set of ratings to the chart." />}
  </section>;
}
