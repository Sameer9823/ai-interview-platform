"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Logo } from "@/components/ui/misc";

const LINKS = [
  ["how", "How it works"],
  ["practice", "Practice types"],
  ["privacy", "Privacy"],
  ["faq", "FAQ"],
] as const;

/** Floating glass pill. On small screens it opens a full screen glass menu with staggered links. */
export function LandingHeader({ dashboardHref }: { dashboardHref?: string }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>("");

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    // Track which sections sit in the reading band so the link clears when none do (top of page).
    const visible = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        setActive(LINKS.map(([id]) => id).find((id) => visible.has(id)) ?? "");
      },
      { rootMargin: "-40% 0px -50% 0px" },
    );
    LINKS.forEach(([id]) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header className="lp-island">
        <Link href="/" aria-label="InterviewPilot home" onClick={() => setOpen(false)}>
          <Logo />
        </Link>
        <nav className="lp-links" aria-label="Main">
          {LINKS.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <div className="lp-actions">
          <ThemeToggle />
          {dashboardHref ? (
            <Link className="btn" href={dashboardHref}>
              Open dashboard
            </Link>
          ) : (
            <>
              <Link className="btn o lp-signin" href="/sign-in">
                Sign in
              </Link>
              <Link className="btn" href="/sign-up">
                Get started
              </Link>
            </>
          )}
          <button
            type="button"
            className="lp-burger"
            aria-expanded={open}
            aria-controls="lp-overlay"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <i />
            <i />
          </button>
        </div>
      </header>
      <nav id="lp-overlay" className={`lp-overlay${open ? " open" : ""}`} aria-label="Menu" aria-hidden={!open}>
        {LINKS.map(([id, label], i) => (
          <a key={id} href={`#${id}`} style={{ "--i": i } as React.CSSProperties} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>
            {label}
          </a>
        ))}
        {!dashboardHref && (
          <Link href="/sign-in" style={{ "--i": LINKS.length } as React.CSSProperties} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>
            Sign in
          </Link>
        )}
      </nav>
    </>
  );
}
