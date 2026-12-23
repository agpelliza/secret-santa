import type { ReactNode } from "react";

/** A decorative illustration area, hidden from screen readers. Illustrations come later. */
export function Art({ small }: { small?: boolean }) {
  return <div className={small ? "art small" : "art"} aria-hidden="true" />;
}

/** An empty or error state: an illustration, a line in large type if it has a title, and an explanation. */
export function EmptyState({ title, heading, children }: { title?: string; heading?: boolean; children?: ReactNode }) {
  return (
    <div className="empty">
      <Art small />
      {heading ? <h1 className="big" tabIndex={-1}>{title}</h1> : title ? <p className="big">{title}</p> : null}
      {children ? <p className={title ? "muted" : "wrap"}>{children}</p> : null}
    </div>
  );
}
