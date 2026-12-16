"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="status-page"><h1>Workspace could not load</h1><p>Try loading the workspace again.</p>
    <div className="status-actions"><button className="button primary" onClick={reset}>Try again</button><Link className="button secondary" href="/">Return to sign-in</Link></div>
  </main>;
}
