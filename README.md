# Crystal People (Lite)

Crystal People is a monthly performance review workspace built for the Crystal Group hiring assignment. Managers publish structured feedback. Employees follow their ratings over time and can use Gemini to turn their review history into a 30-day development plan.

## Evaluate the demo

Open the [hosted Crystal People workspace](https://crystal-people-lite-rishikesh.netlify.app). The submission includes the fictional demo password separately.

1. Sign in as **Priya Raman** using `manager@demo.crystalpeople.example`. Open **Write review**, choose **Aanya Mehta** and the current month, then rate Output Quality, Attendance and Teamwork and enter at least 10 characters of feedback. Publish, then use **Read reviews** to confirm the entry. A second review for the same employee and month is rejected. If the current month has already been used in a shared demo, choose another unreviewed employee or month.
2. Sign out and sign in as **Aanya Mehta** using `employee01@demo.crystalpeople.example`. The overview shows the latest ratings, the six-month chart and manager feedback. Open **Review timeline** to expand a historical review.
3. Open **AI coach** and select **Generate my plan**. Gemini summarises trends, strengths and development areas, then proposes three actions with a cadence and success measure. Reopening the coach and requesting the same plan reuses the stored result.

The seeded employee addresses run from `employee01@demo.crystalpeople.example` through `employee20@demo.crystalpeople.example`. The demo password is supplied separately. All people and review records are fictional. The full account directory is in [the demo credentials guide](DEMO.md).

## Local setup

Requires Node.js 20.19 or newer. Use a dedicated Supabase project for this fictional dataset.

1. Run `npm ci`. Copy [.env.example](.env.example) to `.env.local`.
2. For hosted Supabase Free, create a project, disable public sign-ups under Auth, and execute [the migration](supabase/migrations/202612160001_crystal_people.sql) once in the SQL Editor. Alternatively, start a local Supabase stack with Docker and `npx supabase@3.6.0 start`. A fresh local stack applies the migration automatically.
3. Populate the Supabase URL and publishable key in `.env.local`. Use the project's server-side secret or service role key for `SUPABASE_SERVICE_ROLE_KEY`. With local Supabase, `npx supabase@3.6.0 status -o env` provides the API URL and local keys.
4. Set `CRYSTAL_DEMO_PASSWORD` to a shared fictional demo password of at least 12 characters and run `npm run seed`. The seed creates one manager, 20 employees, six completed months of reviews per employee and eight reviews in the current cycle. Re-running it preserves existing review records and account passwords.
5. Create a Gemini Developer API key on a project without billing, set `GEMINI_API_KEY` and retain the default `gemini-3.1-flash-lite` model unless your free project requires another structured-output model. Run `npm run dev` and open http://localhost:3000.

## Verification

| Command | Coverage |
| --- | --- |
| `npm run typecheck` | TypeScript checks |
| `npm test` | Review inputs, India month rollover, coaching input, PostgreSQL constraints, row-level policies, coach cache reservations |
| `npm run build` | Next.js production compilation |
| `npm run test:browser` | Playwright sign-in, review publication and duplicate handling, timeline, chart and mobile layout |

Before running Playwright, run the build and `npx playwright install chromium`, or set `CRYSTAL_BROWSER_CHANNEL=chrome` to use installed Chrome. The authenticated browser test requires a seeded Supabase environment with the service key and seed password available to the test process. It creates one test review in an unused historical month and removes that specific review after the run. Set `CRYSTAL_E2E_LIVE_AI=1` for a live Gemini request through the browser, or `CRYSTAL_E2E_URL` to verify an existing deployment.

## Free hosting

Push the repository to GitHub and deploy it to a Netlify **Free** project with the Next.js runtime. For CLI deployments, build and package on Linux. Set both `NEXT_PUBLIC_SUPABASE_*` values for build and runtime, and set `CRYSTAL_COACH_PROVIDER=supabase` for production.

Deploy the `performance-coach` Edge Function to the dedicated Supabase Free project using the Supabase CLI. Supply `GEMINI_API_KEY` as a Supabase Edge Function secret from a private environment file. The Edge Function uses the project-provided service role key for its cache and quota checks. It verifies the employee's Supabase session before reading reviews or calling Gemini. Set Supabase Auth's site URL to the production URL, then verify the public deployment with the browser suite. Keep the Google project on the free tier.

`CRYSTAL_DEMO_PASSWORD` is only needed for seeding and browser tests.

## Architecture

- **Next.js App Router, TypeScript and Tailwind CSS** render the sign-in page and role-specific workspaces. Server Actions validate review submissions and keep form entries available after validation errors.
- **Supabase Auth and PostgreSQL** use server-side session cookies and database row-level security. The database controls role access, validates rating bounds and enforces one review per employee and month. Review timestamps are generated by PostgreSQL.
- **Gemini** receives up to 12 authorised reviews with no account identifiers or names added to the prompt. The response is checked against a JSON schema and cached per employee and review history. An atomic reservation prevents repeated requests while a plan is running and caps attempted generations at 20 per UTC day across the demo.

See the [AI approach and future improvements](AI-NOTES.md) and [technical brief](output/pdf/crystal-people-technical-brief.pdf).

Provider references [Supabase pricing](https://supabase.com/pricing), [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing), [Next.js on Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/) and [Netlify pricing](https://www.netlify.com/pricing/).
