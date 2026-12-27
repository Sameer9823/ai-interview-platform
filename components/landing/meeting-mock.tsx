import { Icon } from "@/components/ui/icons";

/** Decorative picture of the live interview screen, laid out like a video call. Not a real transcript. */
export function MeetingMock() {
  return (
    <figure className="lp-win" aria-label="Illustration of the live interview screen">
      <div className="lp-win-bar" aria-hidden="true">
        <span className="lp-win-title">
          <Icon name="video" size={16} />
          Mock interview · Product manager
        </span>
        <span className="lp-win-live" data-pulse="true">
          Live
          <span className="lp-win-time">12:04</span>
        </span>
      </div>

      <div className="lp-win-stage" aria-hidden="true">
        <div className="lp-tile ai">
          <div className="lp-orb">
            <span className="ring" />
            <span className="ring" />
            <span className="core">
              <Icon name="waveform" size={28} />
            </span>
          </div>
          <span className="lp-plate">
            <Icon name="waveform" size={14} />
            AI interviewer
          </span>
        </div>
        <div className="lp-tile you">
          <span className="lp-avatar">Y</span>
          <span className="lp-bars">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="lp-plate">
            <Icon name="microphone" size={14} />
            You
          </span>
        </div>
      </div>

      <p className="lp-caption" aria-hidden="true">
        <b>Interviewer</b>
        Tell me about a time you had to change your approach halfway through a project.
      </p>

      <div className="lp-controls" aria-hidden="true">
        <span className="lp-round">
          <Icon name="microphone" size={20} />
        </span>
        <span className="lp-round">
          <Icon name="chats" size={20} />
        </span>
        <span className="lp-end">End</span>
      </div>

      <figcaption className="lp-mock-note">Illustration of the interview screen, not a real transcript.</figcaption>
    </figure>
  );
}
