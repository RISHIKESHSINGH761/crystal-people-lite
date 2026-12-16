import Link from "next/link";
import { ArrowLeft, CalendarDays, ChartNoAxesCombined, ClipboardPenLine, History, LayoutGrid, LogOut, Sparkles, UsersRound } from "lucide-react";
import { Brand } from "./brand";
import { signOut } from "@/app/actions";
import { initials, type Profile } from "@/lib/domain";

export function Shell({ profile, view, children }: { profile: Profile; view: string; children: React.ReactNode }) {
  const manager = profile.role === "manager";
  const navigation = manager
    ? [{ id: "overview", title: "Overview", icon: LayoutGrid }, { id: "new", title: "Write review", icon: ClipboardPenLine }, { id: "team", title: "Team reviews", icon: UsersRound }]
    : [{ id: "overview", title: "My performance", icon: ChartNoAxesCombined }, { id: "history", title: "Review timeline", icon: History }, { id: "coach", title: "AI coach", icon: Sparkles }];
  return <div className="workspace">
    <a className="skip-link" href="#main">Skip to content</a>
    <aside className="sidebar">
      <Link href="/workspace" aria-label="Crystal People workspace"><Brand /></Link>
      <div className="sidebar-nav">
        <p className="nav-label">WORKSPACE</p>
        <nav aria-label="Workspace">
          {navigation.map(({ id, title, icon: Icon }) => <Link key={id} href={id === "overview" ? "/workspace" : "/workspace?view=" + id} aria-current={view === id ? "page" : undefined}>
            <Icon size={18} /><span>{title}</span>
          </Link>)}
        </nav>
      </div>
      <div className="sidebar-account">
        <span className="avatar">{initials(profile.full_name)}</span>
        <span className="account-name"><strong>{profile.full_name}</strong><small>{manager ? "Manager" : profile.department}</small></span>
        <form action={signOut}><button type="submit" title="Sign out" aria-label="Sign out"><LogOut size={17} /></button></form>
      </div>
    </aside>
    <div className="workspace-body">
      <header className="topbar">
        <span>Workspace <span className="breadcrumb-divider">/</span> <strong>{navigation.find((item) => item.id === view)?.title}</strong></span>
        <span className="topbar-role"><span className="live-dot" /> {manager ? "Manager workspace" : "Employee workspace"}</span>
      </header>
      <main className="content" id="main">{children}</main>
      <footer className="workspace-footer"><span>Crystal People (Lite)</span><span>Crystal Group</span></footer>
    </div>
  </div>;
}

export function PageHeading({ label, title, description, action }: { label: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading">
    <div><span className="eyebrow">{label}</span><h1>{title}</h1><p>{description}</p></div>
    {action}
  </div>;
}

export function Empty({ title, message }: { title: string; message: string }) {
  return <div className="empty"><span className="icon-well"><CalendarDays size={21} /></span><strong>{title}</strong><p>{message}</p></div>;
}

export function BackLink() {
  return <Link href="/workspace" className="text-link"><ArrowLeft size={16} /> Back to overview</Link>;
}
