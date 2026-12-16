import { ArrowUpRight, ChartNoAxesCombined, ClipboardCheck, ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { LoginForm } from "@/components/login-form";
import { publicSupabaseConfig } from "@/lib/config";
import { supabaseServer } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function Home() {
  const database = await supabaseServer();
  if (database) {
    const { data } = await database.auth.getUser();
    if (data.user) redirect("/workspace");
  }
  return <main className="login">
    <section className="login-story">
      <Brand />
      <div className="story-copy">
        <span className="eyebrow"><span className="live-dot" /> PEOPLE & PERFORMANCE</span>
        <h1>Make every review <em>count.</em></h1>
        <p>One workspace for monthly reviews, meaningful feedback and focused professional development.</p>
        <div className="story-features">
          <span><ClipboardCheck size={19} /> Monthly reviews</span>
          <span><ChartNoAxesCombined size={19} /> Performance insights</span>
        </div>
      </div>
      <div className="story-footer"><span>CRYSTAL GROUP</span><ArrowUpRight size={19} /></div>
    </section>
    <section className="login-access">
      <div className="login-card">
        <div className="mobile-brand"><Brand /></div>
        <span className="access-icon"><ShieldCheck size={24} /></span>
        <h2>Welcome back</h2>
        <p>Sign in to your Crystal People workspace.</p>
        {!publicSupabaseConfig() && <p className="notice error" role="status">Workspace setup is required before sign-in.</p>}
        <LoginForm />
        <div className="login-foot"><ShieldCheck size={15} /> Secure access for managers and employees</div>
      </div>
      <span className="login-caption">CRYSTAL PEOPLE (LITE)</span>
    </section>
  </main>;
}
