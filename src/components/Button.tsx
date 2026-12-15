import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type Variant = "primary" | "ghost" | "danger" | "link";

export function buttonClass(variant: Variant = "primary"): string {
  return variant === "link" ? "link" : variant === "primary" ? "btn" : `btn ${variant}`;
}

/** A button: primary (accent), ghost (secondary), danger, or a text link. */
export function Button({ variant, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="submit" {...props} className={buttonClass(variant)} />;
}

/** A link that looks like a button. */
export function ButtonLink({ href, variant, children }: { href: string; variant?: Variant; children: ReactNode }) {
  return <Link href={href} className={buttonClass(variant)}>{children}</Link>;
}
