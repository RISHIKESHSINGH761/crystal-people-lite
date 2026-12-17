# AI Performance Coach

The coach looks up the signed-in employee's most recent 12 reviews using Supabase row-level security. It sends Gemini the review months, the three scores, manager comments and first-to-last score changes computed by the app. Names, emails and database identifiers are left out of the request. The prompt treats comments as source material and asks Gemini to ground observations in months, scores and behaviours. When there is only one review, the coach is instructed to describe the limited evidence.

In the hosted demo, the Next.js server passes the employee's session to a Supabase Edge Function. The function independently verifies the session and role. It holds the Gemini key and uses the project-managed service key for cache and quota operations.

Gemini returns structured JSON for a summary, trends, strengths, growth areas and exactly three actions. Each action includes a cadence and success measure. The server validates the result and caches it against a hash of the model, instructions and history. A later review changes the hash. The UI reports quota and service failures explicitly.

Use fictional reviews for this free-tier evaluation. Manager comments are transmitted to Gemini and should contain only fictional workplace feedback. Google describes how free-tier content may be used in its [Gemini pricing documentation](https://ai.google.dev/gemini-api/docs/pricing).

Before a rollout with real employees, add explicit consent and retention controls, confirm data-handling terms, and build an evaluation set that checks factual grounding, usefulness and fairness across teams. Add action tracking and a follow-up tool so employees can review progress with their managers at the next check-in.
