import "./landing.css";
import { Fragment } from "react";
import Link from "next/link";
import { LandingHeader } from "@/components/landing/landing-header";
import { LandingEffects } from "@/components/landing/landing-effects";
import { LandingFooter } from "@/components/landing/landing-footer";
import { MeetingMock } from "@/components/landing/meeting-mock";
import { ScorecardPreview } from "@/components/landing/scorecard-preview";
import { Icon, type IconName } from "@/components/ui/icons";
import { getCurrent } from "@/lib/auth/session";
import { dashboardFor } from "@/lib/permissions";

const TAGLINE = "Confidence is built out loud. Every answer you say today is one less surprise on interview day.";

const WAVE = [30, 52, 40, 70, 56, 84, 48, 92, 62, 44, 78, 36, 66, 88, 50, 72, 38, 60, 46, 80, 34, 58, 42, 68];

const FACTS: [string, string][] = [
  ["6", "interview types"],
  ["15 to 90", "minute sessions"],
  ["6", "languages"],
];

const BENEFITS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "microphone",
    title: "Practice the speaking part",
    text: "Hear each question aloud and answer with your voice, so your pacing and phrasing get tested, not just your knowledge.",
  },
  {
    icon: "target",
    title: "Questions built around your role",
    text: "Tell it your target role and, if you have one, paste the job description. Questions follow from both.",
  },
  {
    icon: "chats",
    title: "Follow ups when an answer is thin",
    text: "The live interviewer can ask for detail on vague or incomplete answers, the way a real panel does.",
  },
  {
    icon: "chart-line-up",
    title: "A scorecard you can act on",
    text: "Every interview ends with an overall score, a breakdown by skill, strengths, improvements and next steps.",
  },
];

const STEPS: [string, string][] = [
  ["Set it up in under a minute", "Pick your target role, the interview type, how long it should run and how hard it should be."],
  ["Talk it through", "The interviewer asks, you answer out loud. Mute the microphone or end the interview whenever you want."],
  ["Review your scorecard", "See your score by skill and which answers to rework before the real thing."],
];

const TYPES: { icon: IconName; title: string; text: string }[] = [
  { icon: "chats", title: "HR and behavioral", text: "Situational and teamwork questions" },
  { icon: "code", title: "Technical", text: "Concepts and hands on knowledge" },
  { icon: "list-checks", title: "Coding", text: "Algorithms, talked through" },
  { icon: "tree-structure", title: "System design", text: "Architecture and trade offs" },
  { icon: "briefcase", title: "Mixed", text: "A balanced round of everything" },
  { icon: "target", title: "Custom", text: "You choose the focus and topics" },
];

const FAQ: [string, string][] = [
  [
    "Who is this for?",
    "Students and freshers preparing for campus rounds and first roles, and working professionals preparing for a job change or promotion.",
  ],
  [
    "What do I need to start?",
    "A modern browser, a microphone and a quiet room. You are asked for microphone permission when the interview begins.",
  ],
  [
    "How long is an interview?",
    "You choose when you set it up: from 15 to 90 minutes and from 3 to 20 questions.",
  ],
  [
    "What can I practice?",
    "HR and behavioral, technical, coding, system design, mixed rounds and custom focus areas. You can also add a job description so the questions match a specific role.",
  ],
  [
    "What is in the scorecard?",
    "An overall score, a breakdown by skill, strengths and improvements for each question, and recommendations for what to practice next.",
  ],
  [
    "Which languages are supported?",
    "English (US and UK), Hindi, Spanish, French and German.",
  ],
  [
    "Is my voice recorded?",
    "We ask for your consent before the microphone is used. Your interview is saved as a text transcript so it can be scored. The privacy policy explains what is stored.",
  ],
  [
    "Can I do more than one interview?",
    "Yes. Each interview gets its own scorecard. Daily limits apply to keep the service available for everyone.",
  ],
];

export default async function Home() {
  const { record } = await getCurrent();
  const dashboardHref = record
    ? record.onboardingDone && record.careerStage
      ? dashboardFor(record.careerStage)
      : "/onboarding"
    : undefined;
  const ctaHref = dashboardHref ?? "/sign-up";
  const ctaLabel = dashboardHref ? "Open your dashboard" : "Start your first interview";

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };

  return (
    <div className="lp">
      <LandingHeader dashboardHref={dashboardHref} />
      <LandingEffects />
      <main id="main">
        <section className="lp-hero" aria-labelledby="hero-title">
          <div className="lp-page lp-hero-grid">
            <div>
              <p className="lp-pill">
                <Icon name="video" size={16} />
                AI mock interviews you speak out loud
              </p>
              <h1 id="hero-title">
                Say your answers out loud before the real interview
              </h1>
              <p className="lp-sub">
                InterviewPilot is an AI interviewer you can talk to. It asks questions for your target role, listens to your answers and
                sends back a scorecard that shows what to fix.
              </p>
              <div className="lp-cta">
                <Link className="btn lg" href={ctaHref}>
                  {ctaLabel}
                  <Icon name="arrow-right" size={20} />
                </Link>
                <a className="lp-textlink" href="#how">
                  See how it works
                </a>
              </div>
              <ul className="lp-facts" aria-label="At a glance">
                {FACTS.map(([n, l]) => (
                  <li key={l}>
                    <b>{n}</b>
                    <span>{l}</span>
                  </li>
                ))}
              </ul>
            </div>

            <MeetingMock />
          </div>
        </section>

        <section className="lp-tagline" aria-label="Our approach">
          <div className="lp-page">
            <p className="lp-tag">
              {TAGLINE.split(" ").map((w, i) => (
                <Fragment key={i}>
                  <span className="w">{w}</span>{" "}
                </Fragment>
              ))}
            </p>
          </div>
        </section>

        <section id="why" aria-labelledby="why-title">
          <div className="lp-page">
            <div className="rv">
              <p className="lp-eyebrow">Why practice out loud</p>
              <h2 id="why-title" className="lp-h2">
                Reading answers silently feels like practice. It is not.
              </h2>
              <p className="lp-lede">
                In the room you have to find the words while someone watches. InterviewPilot gives you that pressure in private, as often as
                you want, with feedback you can act on.
              </p>
            </div>
            <div className="lp-bento">
              {BENEFITS.map((b, i) => (
                <article className={`lp-card rv${i === 0 || i === 3 ? " wide" : ""}`} key={b.title}>
                  <span className="ico-wrap">
                    <Icon name={b.icon} size={24} />
                  </span>
                  <h3>{b.title}</h3>
                  <p>{b.text}</p>
                  {i === 0 && (
                    <div className="lp-wave" aria-hidden="true">
                      {WAVE.map((h, n) => (
                        <i key={n} style={{ "--h": `${h}%`, "--n": n } as React.CSSProperties} />
                      ))}
                    </div>
                  )}
                  {i === 3 && (
                    <ul className="lp-tags" aria-label="Every scorecard includes">
                      <li>Overall score</li>
                      <li>Skill breakdown</li>
                      <li>Strengths</li>
                      <li>Improvements</li>
                      <li>Next steps</li>
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how" aria-labelledby="how-title">
          <div className="lp-page">
            <div className="rv">
              <p className="lp-eyebrow">How it works</p>
              <h2 id="how-title" className="lp-h2">
                From setup to scorecard in three steps
              </h2>
            </div>
            <ol className="lp-steps">
              {STEPS.map(([t, d]) => (
                <li className="rv" key={t}>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="scorecard" aria-labelledby="score-title">
          <div className="lp-page lp-score">
            <div className="rv">
              <p className="lp-eyebrow">Your scorecard</p>
              <h2 id="score-title" className="lp-h2">
                Leave with a list of what to fix, not just a number
              </h2>
              <p className="lp-lede">
                When the interview ends you see how you did overall, how you did on each skill, and which answers to rework first.
              </p>
              <ul className="lp-checks">
                <li>
                  <Icon name="check-circle" size={20} />
                  An overall score and a score for each skill
                </li>
                <li>
                  <Icon name="check-circle" size={20} />
                  Strengths and improvements for every question
                </li>
                <li>
                  <Icon name="check-circle" size={20} />
                  Recommendations for what to practice next
                </li>
              </ul>
            </div>
            <div className="rv">
              <ScorecardPreview />
            </div>
          </div>
        </section>

        <section id="practice" aria-labelledby="practice-title">
          <div className="lp-page">
            <div className="rv">
              <p className="lp-eyebrow">What you can practice</p>
              <h2 id="practice-title" className="lp-h2">
                Pick the round you are most afraid of
              </h2>
              <p className="lp-lede">Set the difficulty, the style and the language, then add a job description to aim at one specific role.</p>
            </div>
            <ul className="lp-types">
              {TYPES.map((t) => (
                <li className="rv" key={t.title}>
                  <Icon name={t.icon} size={24} />
                  <span>
                    {t.title}
                    <small>{t.text}</small>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="privacy" aria-labelledby="privacy-title">
          <div className="lp-page lp-trust">
            <div className="rv">
              <p className="lp-eyebrow">Your voice, your control</p>
              <h2 id="privacy-title" className="lp-h2">
                Nothing is recorded until you agree
              </h2>
              <p className="lp-lede">Practice is personal. Here is what happens to your data.</p>
            </div>
            <ul>
              <li className="rv">
                <Icon name="microphone" size={24} />
                <p>
                  <b>Consent comes first</b>
                  We ask before the microphone is used, and you can end an interview at any time.
                </p>
              </li>
              <li className="rv">
                <Icon name="lock-key" size={24} />
                <p>
                  <b>Passwords are stored as hashes</b>
                  We never keep your password in a readable form.
                </p>
              </li>
              <li className="rv">
                <Icon name="shield-check" size={24} />
                <p>
                  <b>Interviews are saved as text</b>
                  The transcript is kept so it can be scored. Read the <Link href="/privacy">privacy policy</Link> for details.
                </p>
              </li>
            </ul>
          </div>
        </section>

        <section id="faq" aria-labelledby="faq-title">
          <div className="lp-page">
            <div className="rv">
              <p className="lp-eyebrow">Questions</p>
              <h2 id="faq-title" className="lp-h2">
                Things people ask before they start
              </h2>
            </div>
            <div className="lp-faq">
              {FAQ.map(([q, a]) => (
                <details key={q} className="rv">
                  <summary>
                    {q}
                    <Icon name="caret-down" size={20} />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="final-title" style={{ paddingTop: 0 }}>
          <div className="lp-page">
            <div className="lp-final rv">
              <h2 id="final-title">Say your answers out loud before the real interview</h2>
              <p>No payment details are asked for. Set up an interview, speak your answers and see your scorecard.</p>
              <Link className="btn lg" href={ctaHref}>
                {ctaLabel}
                <Icon name="arrow-right" size={20} />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <LandingFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
    </div>
  );
}
