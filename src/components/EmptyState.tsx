import type { ReactNode } from "react";

/** A placeholder illustration, hidden from screen readers. */
export function Art({ label, small }: { label: string; small?: boolean }) {
  return <div className={small ? "art small" : "art"} aria-hidden="true">{label}</div>;
}

/** An empty or error state: an illustration, a line in large type and an explanation. */
export function EmptyState({ art, title, heading, children }: { art: string; title: string; heading?: boolean; children?: ReactNode }) {
  return (
    <div className="empty">
      <Art label={art} small />
      {heading ? <h1 className="big" tabIndex={-1}>{title}</h1> : <p className="big">{title}</p>}
      {children ? <p className="muted">{children}</p> : null}
    </div>
  );
}
