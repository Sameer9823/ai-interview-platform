import type { Metadata } from "next";
import { LegalPage } from "@/components/landing/legal-page";

export const metadata: Metadata = { title: "Privacy Policy" };
export default function Page() {
  return (
    <LegalPage title="Privacy Policy">
      <h2>What we collect</h2>
      <p>
        Your name, email address and a password stored as a hash (we never store your password in a readable
        form). The career profile you enter: career stage, domain, target role, experience level, education or
        work details, skills to improve and preparation goals. Your preferences and a short history of account
        activity.
      </p>
      <h2>How we use it</h2>
      <p>
        To sign you in, personalize your dashboard and suggest next steps. When an AI provider is configured,
        your interview answers are sent to that provider to be evaluated and turned into a scorecard. We do not
        sell your data and we do not share your profile or results with companies.
      </p>
      <h2>AI features</h2>
      <p>
        AI evaluation and scorecard generation are available when an AI provider is configured on the server.
        Keep personal details out of answers where possible; the provider may retain data according to its own
        terms, which we do not control.
      </p>
      <h2>Voice and recordings</h2>
      <p>
        We ask for your consent before the microphone is used. Your interview is saved as a text transcript so it
        can be scored, and any audio recording is kept only until its deletion date, after which the recording is
        removed. You can end an interview at any time.
      </p>
      <h2>Your IP address</h2>
      <p>
        Where an IP address is logged (for example with voice consent), it is stored as a keyed hash, not the raw
        address, and is only used for abuse prevention.
      </p>
      <h2>Your choices</h2>
      <ul>
        <li>Edit your profile and goals at any time.</li>
        <li>
          Delete your account from Profile and settings. This marks your account for deletion and removes your
          stored recordings. Interview scorecards associated with your account are retained as anonymised
          records.
        </li>
      </ul>
      <h2>Retention</h2>
      <p>
        We keep your data while your account exists. Audio recordings are deleted once their retention date has
        passed. Exact retention periods are set by the server configuration and will be listed here before
        launch.
      </p>
      <h2>Contact</h2>
      <p>Add a contact address here before launch.</p>
      <p>
        <em>This policy reflects what the code does today. The legal wording and contact details need the
        owner&apos;s approval before launch.</em>
      </p>
    </LegalPage>
  );
}
