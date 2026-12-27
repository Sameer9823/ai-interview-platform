import type { ReactNode } from "react";
import { Icon, type IconName } from "./icons";

/** Loading placeholder shaped like the content it replaces. */
export function ListSkeleton({ rows = 3, height = 72 }: { rows?: number; height?: number }) {
  return (
    <div role="status" aria-label="Loading" style={{ display: "grid", gap: 12 }}>
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="skel" style={{ height }} />
      ))}
    </div>
  );
}

/** A composed "nothing here yet" view with one clear next step. */
export function EmptyPanel({ icon, title, children, action }: { icon: IconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="panel-empty">
      <span className="ico-wrap">
        <Icon name={icon} size={24} />
      </span>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

/** Inline, specific error with an optional retry. Never a browser alert. */
export function InlineError({ title, children, onRetry }: { title: string; children?: ReactNode; onRetry?: () => void }) {
  return (
    <div className="callout" data-tone="bad" role="alert">
      <Icon name="warning-circle" size={20} className="ico" />
      <div>
        <strong>{title}</strong>
        {children && <p>{children}</p>}
        {onRetry && (
          <div className="callout-actions">
            <button type="button" className="btn o" onClick={onRetry}>
              Try again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
