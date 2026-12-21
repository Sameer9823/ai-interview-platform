import Link from "next/link";
import { Logo } from "@/components/ui/misc";
import { Icon } from "@/components/ui/icons";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main id="main" className="center" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div className="panel-empty" style={{ maxWidth: 480, width: "100%" }}>
        <Logo />
        <div className="ico-wrap">
          <Icon name="warning-circle" size={24} />
        </div>
        <h1 style={{ fontSize: 30, lineHeight: "36px" }}>This page does not exist</h1>
        <p>The link may be old, or the address may have a typo. Your interviews are safe.</p>
        <Link className="btn" href="/">
          Back to home
        </Link>
      </div>
    </main>
  );
}
