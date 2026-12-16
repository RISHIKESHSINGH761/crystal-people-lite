"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, LoaderCircle, Sparkles } from "lucide-react";
import type { Plan } from "@/lib/coach";

export function CoachPanel({ hasReviews }: { hasReviews: boolean }) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ plan: Plan; reviewCount: number; cached: boolean }>();
  const [error, setError] = useState("");
  async function generate() {
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/coach", { method: "POST" });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Unable to generate a plan. Try again.");
        return;
      }
      setResult(payload);
    } catch {
      setError("Unable to reach the coaching service. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }
  return <>
    <section className="coach-hero">
      <span className="coach-symbol"><Sparkles size={27} /></span>
      <div><h2>Your next 30 days</h2><p>Get a personal action plan informed by your latest monthly ratings and feedback.</p></div>
      <button type="button" onClick={generate} disabled={pending || !hasReviews} className="button coach-button">
        {pending ? <><LoaderCircle size={17} className="spin" /> Generating plan</> : <>{result ? "Check for a new plan" : "Generate my plan"} <ArrowRight size={17} /></>}
      </button>
    </section>
    <p className="coach-disclosure">{hasReviews ? "Uses up to 12 reviews. Demo feedback is sent to Google Gemini. Review suggestions with your manager." : "Your manager needs to publish a review before you can generate a plan."}</p>
    {pending && <p className="notice" role="status">Gemini is analysing your reviews. This may take a few seconds.</p>}
    {error && <p className="notice error" role="alert">{error}</p>}
    {result && <section className="coach-result" aria-label="Coaching plan">
      <div className="panel insight-summary"><p className="eyebrow"><CheckCircle2 size={16} /> {result.cached ? "SAVED GEMINI PLAN" : "GEMINI PLAN"} · {result.reviewCount} {result.reviewCount === 1 ? "REVIEW" : "REVIEWS"}</p><h2>Performance summary</h2><p>{result.plan.summary}</p></div>
      <div className="coach-insights">
        {([{ title: "Trends", items: result.plan.trends }, { title: "Strengths", items: result.plan.strengths }, { title: "Growth areas", items: result.plan.growthAreas }]).map(({ title, items }) =>
          <div key={title} className="panel insight"><h2>{title}</h2><ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul></div>)}
      </div>
      <div className="panel action-plan"><h2>30-day action plan</h2><ol>{result.plan.steps.map((step, index) =>
        <li key={index}><span className="icon-well">{index + 1}</span><div><h3>{step.action}</h3><p><strong>Cadence</strong> {step.cadence}</p><p><strong>Success measure</strong> {step.successMeasure}</p></div></li>)}</ol></div>
    </section>}
  </>;
}
