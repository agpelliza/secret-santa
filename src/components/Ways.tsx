import Link from "next/link";

/** Rows that lead to other pages. */
export function Ways({ ways }: { ways: { href: string; label: string }[] }) {
  if (!ways.length) return null;
  return (
    <div className="ways">
      {ways.map(({ href, label }) => <Link key={href} className="way" href={href}>{label}<span aria-hidden="true">›</span></Link>)}
    </div>
  );
}
