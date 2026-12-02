import "./landing.css";
import Link from "next/link";
import { Badge, Card } from "@/components/ui/misc";
import { LandingHeader } from "@/components/landing/landing-header";
import { LandingEffects } from "@/components/landing/landing-effects";
import { LandingFooter } from "@/components/landing/landing-footer";
import { getCurrent } from "@/lib/auth/session";
import { dashboardFor } from "@/lib/permissions";

const TAGLINE = "Every question you rehearse out loud is one less surprise in the room. A voice interview, built around the role you want.";

const FEATURES: { name: string; text: string; soon?: boolean }[] = [
  { name: "AI voice interviews", text: "Speak your answers and hear each question read aloud, with follow-ups and rubric-based feedback." },
  { name: "Personalized interview profile", text: "Tell us your career stage, target role and experience. Every interview is tailored to them." },
  { name: "Technical and coding rounds", text: "Practice coding, system design and technical questions in a realistic voice format." },
  { name: "Behavioral rounds", text: "Rehearse HR and behavioral questions with a clear structure for your answers." },
  { name: "Voice delivery analysis", text: "Optional pacing and filler-word metrics to help you speak more clearly." },
  { name: "Honest scorecards", text: "Get a rubric-based report with strengths, improvements and next steps after each interview." },
];

const STEPS = [
  ["Create your account", "Sign up with your email."],
  ["Choose your career stage and target role", "Student, fresher or working professional."],
  ["Build your interview profile", "Add your experience and the skills you want to improve."],
  ["Start a voice interview", "Give consent, then speak and hear your questions."],
];

const FAQ: [string, string][] = [
  ["Who can use this platform?", "Students and freshers preparing for placements and first roles, and working professionals preparing for a job change, promotion or career transition."],
  ["How does personalization work?", "You choose your career stage, target role and experience level. Every voice interview is generated from your profile and the role you are targeting."],
  ["Are the AI voice interviews available now?", "Yes. AI voice interviews are available today and work out of the box with your browser's built-in speech, so no API keys are required."],
  ["How is my account data handled?", "Your details are used to personalize your interviews. Passwords are stored as hashes. See the privacy policy for more."],
];

const TRUST_ITEMS = [
  ["Privacy first", "Your voice recordings are processed for transcription and evaluation only. We do not sell your data or use it to train models."],
  ["What is recorded", "Only your spoken answers during an active interview. You can type answers instead at any time."],
  ["Data retention", "Interview data is retained for your review. You can delete your account and all data at any time."],
  ["No surprises", "No hidden fees, no upsells. Core features work with browser-native speech at no extra cost."],
];

export default async function Home() {
  const { record } = await getCurrent();
  const dashboardHref = record
    ? record.onboardingDone && record.careerStage
      ? dashboardFor(record.careerStage)
      : "/onboarding"
    : undefined;

  return (
    <div className="lp">
      <div id="lp-sentinel" aria-hidden="true" />
      <LandingHeader dashboardHref={dashboardHref} />
      <main id="main">
        {/* Hero */}
        <section className="lp-hero" aria-labelledby="hero-title">
          <svg className="lp-hex" aria-hidden="true" style={{ "--hexc": "var(--accent-muted)" } as React.CSSProperties}>
            <defs>
              <pattern id="hx" width="56" height="100" patternUnits="userSpaceOnUse">
                <path d="M28 66L0 50L0 16L28 0L56 16L56 50L28 66L28 100" fill="none" stroke="currentColor" strokeWidth="0.5" />
                <path d="M28 0L28 34L0 50L0 84L28 100L56 84L56 50L28 34" fill="none" stroke="currentColor" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#hx)" />
          </svg>
          <div className="lp-page">
            <h1 id="hero-title">Prepare Smarter. Interview With Confidence.</h1>
            <p className="lead">
              Personalized interview preparation for students, freshers and experienced professionals. Build your profile, set your goals
              and see <span className="hl">what to work on next</span>.
            </p>
            <div className="lp-cta">
              <Link className="btn primary" href={dashboardHref ?? "/sign-up"}>
                {dashboardHref ? "Open dashboard" : "Start Preparing"}
              </Link>
              <Link className="btn o" href="#features">
                Explore Features
              </Link>
            </div>
            <p className="lp-note">
              Start a voice interview today. It works out of the box with your browser, so no API keys are required.
            </p>
            <Card className="lp-preview" style={{ maxWidth: 560 }}>
              <Badge>Sample layout, not real data</Badge>
              <h3 style={{ marginTop: "12px" }}>Your dashboard</h3>
              <p className="sm mut" style={{ marginTop: "4px" }}>Profile completion, goals, next steps and recent activity appear here, based only on what you do.</p>
              <div className="bar" aria-hidden="true" style={{ width: "100%" }} />
              <div className="bar" aria-hidden="true" style={{ width: "70%" }} />
              <div className="bar" aria-hidden="true" style={{ width: "45%" }} />
            </Card>
          </div>
        </section>

        {/* Tagline */}
        <section className="lp-tagline" aria-label="Our approach">
          <div className="lp-page">
            <p className="lp-tag">
              {TAGLINE.split(" ").map((w, i) => (
                <span className="w" key={i} style={{ "--d": `${i * 30}ms` } as React.CSSProperties}>
                  {w}{" "}
                </span>
              ))}
            </p>
          </div>
        </section>

        {/* Features */}
        <section id="features" aria-labelledby="features-title">
          <div className="lp-page">
            <h2 id="features-title" className="rv">Everything you need to get ready</h2>
            <p className="lead rv">Features are labeled honestly. Only what you can use today is marked as available.</p>
            <div className="lp-grid g3 stagger">
              {FEATURES.map((f) => (
                <Card key={f.name} className="rv">
                  <Badge>{f.soon ? "Coming soon" : "Available now"}</Badge>
                  <h3 style={{ marginTop: "12px" }}>{f.name}</h3>
                  <p className="sm mut" style={{ marginTop: "4px" }}>{f.text}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" aria-labelledby="how-title" style={{ paddingTop: 0 }}>
          <div className="lp-page">
            <h2 id="how-title" className="rv">How it works</h2>
            <ol className="lp-steps stagger">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="card lp-step rv">
                  <h3>
                    <span className="n">{i + 1}</span>
                    {t}
                  </h3>
                  <p className="sm mut" style={{ marginTop: "8px" }}>{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* For students */}
        <section id="students" aria-labelledby="students-title" style={{ paddingTop: 0 }}>
          <div className="lp-page">
            <h2 id="students-title" className="rv">For students and freshers</h2>
            <p className="lead rv">
              Practice for campus rounds and first roles with voice interviews built around your degree and
              target role.
            </p>
            <div className="lp-grid g2 stagger">
              <Card className="rv">
                <h3>What you can prepare for</h3>
                <ul className="l" style={{ marginTop: "12px" }}>
                  {[
                    "Technical and coding rounds",
                    "System design discussions",
                    "Behavioral and HR interviews",
                    "Communication skills",
                    "A voice interview for a first role",
                  ].map((x) => <li key={x}>{x}</li>)}
                </ul>
              </Card>
              <Card className="rv">
                <h3>Built around you</h3>
                <p className="sm mut" style={{ marginTop: "8px" }}>
                  Share your education level, degree and graduation year if you like. Add a primary programming language and your goals.
                  Skip anything optional and fill it in later.
                </p>
              </Card>
            </div>
          </div>
        </section>

        {/* For professionals */}
        <section id="professionals" aria-labelledby="professionals-title" style={{ paddingTop: 0 }}>
          <div className="lp-page">
            <h2 id="professionals-title" className="rv">For working professionals</h2>
            <p className="lead rv">Changing jobs or aiming for the next level? Prepare for the interviews that test depth and judgment.</p>
            <div className="lp-grid g2 stagger">
              <Card className="rv">
                <h3>What you can prepare for</h3>
                <ul className="l" style={{ marginTop: "12px" }}>
                  {[
                    "Advanced technical interviews",
                    "System design discussions",
                    "Behavioral and managerial questions",
                    "Career transitions to a new role or domain",
                    "Voice interview debriefs and scorecards",
                  ].map((x) => <li key={x}>{x}</li>)}
                </ul>
              </Card>
              <Card className="rv">
                <h3>Built around your experience</h3>
                <p className="sm mut" style={{ marginTop: "8px" }}>
                  Tell us your years of experience, current role and target role. List the skills you want to improve, and your dashboard
                  keeps them in view.
                </p>
              </Card>
            </div>
          </div>
        </section>

        {/* Trust */}
        <section id="trust" aria-labelledby="trust-title" style={{ paddingTop: 0 }}>
          <div className="lp-page">
            <h2 id="trust-title" className="rv">Privacy &amp; trust</h2>
            <p className="lead rv">Honest answers to the questions we would ask ourselves.</p>
            <div className="trust-grid stagger">
              {TRUST_ITEMS.map(([title, desc]) => (
                <Card key={title} className="trust-card">
                  <h3>{title}</h3>
                  <p>{desc}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" aria-labelledby="faq-title" style={{ paddingTop: 0 }}>
          <div className="lp-page">
            <h2 id="faq-title" className="rv">Frequently asked questions</h2>
            <div className="lp-faq rv stagger">
              {FAQ.map(([q, a]) => (
                <details key={q} className="ans">
                  <summary>{q}</summary>
                  <p style={{ marginTop: "8px", color: "var(--mut)" }}>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section aria-labelledby="final-cta-title" style={{ paddingTop: 0 }}>
          <div className="lp-page">
            <Card className="final-cta rv" style={{ padding: "48px 24px" }}>
              <h2 id="final-cta-title">Prepare Smarter. Interview With Confidence.</h2>
              <div className="lp-cta">
                <Link className="btn primary" href={dashboardHref ?? "/sign-up"}>
                  {dashboardHref ? "Open dashboard" : "Start Preparing"}
                </Link>
                <Link className="btn o" href="#features">
                  Explore Features
                </Link>
              </div>
            </Card>
          </div>
        </section>
      </main>
      <LandingFooter />
      <LandingEffects />
    </div>
  );
}