"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ThemeToggle } from "./theme-toggle";
import { signOutAction } from "@/features/auth/actions";
import { Icon, type IconName } from "@/components/ui/icons";
import { Logo } from "@/components/ui/misc";
import { CAREER_STAGE_LABELS } from "@/lib/utils/labels";

interface Props {
  stage: "STUDENT" | "FRESHER" | "PROFESSIONAL";
  isAdmin?: boolean;
  children: ReactNode;
}

const ITEMS: { href: string; label: string; icon: IconName; isCurrent: (p: string) => boolean }[] = [
  {
    href: "/mock-interviews",
    label: "Dashboard",
    icon: "house",
    isCurrent: (p) => p === "/mock-interviews" || (p.startsWith("/mock-interviews/") && !p.startsWith("/mock-interviews/history") && p !== "/mock-interviews/new"),
  },
  { href: "/mock-interviews/history", label: "History", icon: "clock", isCurrent: (p) => p.startsWith("/mock-interviews/history") },
  { href: "/english-assessment", label: "English Assessment", icon: "translate", isCurrent: (p) => p === "/english-assessment" },
  { href: "/english-assessment/practice", label: "Practice Tests", icon: "headset", isCurrent: (p) => p.startsWith("/english-assessment/practice") },
  { href: "/english-assessment/history", label: "Assessment History", icon: "list-checks", isCurrent: (p) => p.startsWith("/english-assessment/history") },
  { href: "/english-assessment/reports", label: "Performance Reports", icon: "trend-up", isCurrent: (p) => p.startsWith("/english-assessment/reports") },
  { href: "/profile", label: "My profile", icon: "user", isCurrent: (p) => p === "/profile" || p.startsWith("/profile/") },
];

const ADMIN_ITEM: (typeof ITEMS)[number] = {
  href: "/admin",
  label: "Admin",
  icon: "chart-line-up",
  isCurrent: (p) => p === "/admin" || p.startsWith("/admin/"),
};

export function AppShell({ stage, isAdmin = false, children }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const path = usePathname();

  return (
    <div className={`shell${collapsed ? " c" : ""}${navOpen ? " nav-open" : ""}`}>
      {navOpen && <div className="scrim" onClick={() => setNavOpen(false)} />}
      <aside className="side" aria-label="Sidebar">
        <Logo />
        <Link
          href="/mock-interviews/new"
          className="btn"
          style={{ width: "100%" }}
          aria-current={path === "/mock-interviews/new" ? "page" : undefined}
          title={collapsed ? "New interview" : undefined}
          onClick={() => setNavOpen(false)}
        >
          <Icon name="plus" size={20} />
          <span className="lbl">New interview</span>
        </Link>
        <nav className="nav" aria-label="Main">
          {(isAdmin ? [...ITEMS, ADMIN_ITEM] : ITEMS).map((i) => (
            <Link
              key={i.href}
              href={i.href}
              aria-current={i.isCurrent(path) ? "page" : undefined}
              title={collapsed ? i.label : undefined}
              onClick={() => setNavOpen(false)}
            >
              <Icon name={i.icon} size={20} />
              <span className="lbl">{i.label}</span>
            </Link>
          ))}
        </nav>
        <form action={signOutAction} style={{ marginTop: "auto" }}>
          <button className="btn o" style={{ width: "100%" }} type="submit" title={collapsed ? "Sign out" : undefined}>
            <Icon name="sign-out" size={20} />
            <span className="lbl">Sign out</span>
          </button>
        </form>
      </aside>
      <div>
        <header className="top">
          <button
            className="ib"
            aria-label="Toggle sidebar"
            aria-expanded={navOpen || !collapsed}
            onClick={() => (window.innerWidth < 768 ? setNavOpen((o) => !o) : setCollapsed((c) => !c))}
          >
            <Icon name="list" size={20} />
          </button>
          <div className="tools">
            <span className="sm mut stage">{CAREER_STAGE_LABELS[stage]}</span>
            <ThemeToggle />
          </div>
        </header>
        <main className="main fade" id="main">
          {children}
        </main>
      </div>
    </div>
  );
}
