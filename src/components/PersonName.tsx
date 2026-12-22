import Link from "next/link";
import type { ReactNode } from "react";

/** Someone in a list of people, with the first letter of their name, which leads to their page if they have one. */
export function PersonName({ name, href, children }: { name: string; href: string | null; children?: ReactNode }) {
  const content = (
    <>
      <span className="av" aria-hidden="true">{[...name][0]}</span>
      <span className="grow">
        <b>{name}</b>
        {children ? <span className="muted">{children}</span> : null}
      </span>
    </>
  );
  return href ? <Link className="name" href={href}>{content}</Link> : <span className="name">{content}</span>;
}
