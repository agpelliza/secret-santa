import Link from "next/link";
import type { ReactNode } from "react";

/** Someone in a list of people, whose name leads to their page if they have one. */
export function PersonName({ initial, name, href, children }: { initial: string; name: string; href: string | null; children?: ReactNode }) {
  const content = (
    <>
      <span className="av" aria-hidden="true">{initial}</span>
      <span className="grow">
        <b>{name}</b>
        {children ? <span className="muted">{children}</span> : null}
      </span>
    </>
  );
  return href ? <Link className="name" href={href}>{content}</Link> : <span className="name">{content}</span>;
}
