import Link from "next/link";
import type { ReactNode } from "react";

export type Variant = "primary" | "ghost" | "danger" | "link";

export function buttonClass(variant: Variant = "primary"): string {
  return variant === "link" ? "link" : variant === "primary" ? "btn" : `btn ${variant}`;
}

type LinkProps = {
  href: string;
  variant?: Variant;
  /** Whether nothing may be asked for until it is tapped, because asking for that address would tell something. */
  quiet?: boolean;
  children: ReactNode;
};

/** A link that looks like a button. */
export function ButtonLink({ href, variant, quiet = false, children }: LinkProps) {
  return <Link href={href} className={buttonClass(variant)} prefetch={quiet ? false : undefined}>{children}</Link>;
}
