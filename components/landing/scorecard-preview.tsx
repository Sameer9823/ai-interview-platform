import { Icon } from "@/components/ui/icons";

const SKILLS: [string, number][] = [
  ["Communication", 88],
  ["Answer structure", 76],
  ["Role knowledge", 84],
  ["Depth and detail", 71],
];
const OVERALL = 82;
const R = 42;
const C = 2 * Math.PI * R;

/** Example scorecard. The numbers are made up to show the layout, and the caption says so. */
export function ScorecardPreview() {
  return (
    <figure className="lp-report" aria-label="Example scorecard">
      <div className="lp-report-head">
        <span className="chip">Example scorecard</span>
        <span className="lp-report-role">Product manager · Mixed round</span>
      </div>

      <div className="lp-report-main">
        <div className="lp-ring" role="img" aria-label={`Overall score ${OVERALL} out of 100`}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r={R} fill="none" stroke="var(--raise2)" strokeWidth="9" />
            <circle
              cx="50"
              cy="50"
              r={R}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - OVERALL / 100)}
              transform="rotate(-90 50 50)"
            />
          </svg>
          <span className="lp-ring-num">
            <b>{OVERALL}</b>
            <small>out of 100</small>
          </span>
        </div>

        <ul className="lp-skills">
          {SKILLS.map(([name, score]) => (
            <li key={name}>
              <span>{name}</span>
              <b>{score}</b>
              <i aria-hidden="true">
                <u style={{ width: `${score}%` }} />
              </i>
            </li>
          ))}
        </ul>
      </div>

      <div className="lp-notes">
        <p>
          <Icon name="check-circle" size={20} />
          <span>
            <b>Strength</b>
            Clear structure when telling a story.
          </span>
        </p>
        <p>
          <Icon name="target" size={20} />
          <span>
            <b>Improve</b>
            Add numbers to show the impact of your work.
          </span>
        </p>
      </div>

      <figcaption className="lp-mock-note">Example only. Your scorecard is built from your own answers.</figcaption>
    </figure>
  );
}
