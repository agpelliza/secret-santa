import Link from "next/link";
import type { ReactNode } from "react";

export type Variant = "primary" | "ghost" | "danger" | "link";

export function buttonClass(variant: Variant = "primary"): string {
  return variant === "link" ? "link" : variant === "primary" ? "btn" : `btn ${variant}`;
}

/** A link that looks like a button. */
export function ButtonLink({ href, variant, children }: { href: string; variant?: Variant; children: ReactNode }) {
  return <Link href={href} className={buttonClass(variant)}>{children}</Link>;
}
