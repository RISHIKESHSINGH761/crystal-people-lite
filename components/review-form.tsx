"use client";

import { useActionState, useState } from "react";
import { LoaderCircle, Send } from "lucide-react";
import { submitReview } from "@/app/actions";
import { metrics, type Profile } from "@/lib/domain";

const ratingLabels = ["Needs improvement", "Developing", "Meets expectations", "Exceeds expectations", "Outstanding"];

export function ReviewForm({ employees, month }: { employees: Profile[]; month: string }) {
  const [state, action, pending] = useActionState(submitReview, {});
  const [employee, setEmployee] = useState("");
  const [chosenMonth, setChosenMonth] = useState(month);
  const [comments, setComments] = useState("");
  const [ratings, setRatings] = useState<Record<string, number>>({});
  return <form action={action} className="panel review-form" aria-label="Monthly review">
    <h2>Review details</h2>
    <div className="form-columns">
      <div className="form-field">
        <label htmlFor="review-employee">Employee</label>
        <select id="review-employee" name="employee_id" required value={employee} onChange={(event) => setEmployee(event.target.value)} aria-invalid={state.field === "employee_id"}>
          <option value="">Choose an employee</option>
          {employees.map((person) => <option key={person.id} value={person.id}>{person.full_name} · {person.department}</option>)}
        </select>
      </div>
      <div className="form-field">
        <label htmlFor="review-month">Review month</label>
        <input id="review-month" name="review_month" type="month" min="2000-01" max={month} required value={chosenMonth} onChange={(event) => setChosenMonth(event.target.value)} aria-invalid={state.field === "review_month"} />
      </div>
    </div>
    <div className="form-divider" />
    <h2>Performance ratings</h2>
    <p className="muted">Rate each area on a scale of 1 to 5.</p>
    <div className="rating-stack">
      {metrics.map((metric) => <fieldset key={metric.key} className="rating-group">
        <legend>{metric.label}</legend>
        <p>{metric.description}</p>
        <div className="rating-options">
          {ratingLabels.map((label, index) => <label key={label} title={label}>
            <input type="radio" name={metric.key} value={index + 1} checked={ratings[metric.key] === index + 1} onChange={() => setRatings({ ...ratings, [metric.key]: index + 1 })} required aria-label={(index + 1) + " - " + label} />
            <span>{index + 1}</span>
          </label>)}
          <small>{ratings[metric.key] ? ratingLabels[ratings[metric.key] - 1] : "Select a rating"}</small>
        </div>
      </fieldset>)}
    </div>
    <div className="form-divider" />
    <label className="feedback-label">Manager feedback
      <textarea name="comments" placeholder="Describe what went well and one concrete next step." rows={5} required minLength={10} maxLength={1500} value={comments} onChange={(event) => setComments(event.target.value)} aria-invalid={state.field === "comments"} />
    </label>
    <p className="char-count">{comments.length} / 1,500 characters</p>
    {state.error && <p className="notice error" role="alert">{state.error}</p>}
    <div className="publish-row">
      <p>The employee can see this review as soon as it is published.</p>
      <button className="button primary" disabled={pending || employees.length === 0}>
        {pending ? <LoaderCircle size={17} className="spin" /> : <Send size={16} />}
        {pending ? "Publishing" : "Publish review"}
      </button>
    </div>
  </form>;
}
