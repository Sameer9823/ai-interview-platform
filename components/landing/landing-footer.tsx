import Link from "next/link";
import { Logo } from "@/components/ui/misc";

export function LandingFooter() {
  const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  const name = process.env.NEXT_PUBLIC_APP_NAME ?? "InterviewPilot";
  return (
    <footer className="lp-foot">
      <div className="lp-page cols">
        <div>
          <Logo />
          <p>Practice interviews out loud with an AI interviewer, then review a scorecard of what to improve.</p>
        </div>
        <div>
          <h3>Product</h3>
          <ul>
            <li>
              <Link href="/#how">How it works</Link>
            </li>
            <li>
              <Link href="/#practice">What you can practice</Link>
            </li>
            <li>
              <Link href="/#faq">FAQ</Link>
            </li>
          </ul>
        </div>
        <div>
          <h3>Company</h3>
          <ul>
            <li>
              <Link href="/privacy">Privacy policy</Link>
            </li>
            <li>
              <Link href="/terms">Terms of service</Link>
            </li>
            <li>
              {contact ? (
                <a href={`mailto:${contact}`}>Contact</a>
              ) : (
                <span aria-disabled="true" title="Set NEXT_PUBLIC_CONTACT_EMAIL to enable this link">
                  Contact (not configured)
                </span>
              )}
            </li>
          </ul>
        </div>
      </div>
      <div className="lp-page legal">
        <p>
          © {new Date().getFullYear()} {name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
