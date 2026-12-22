import Link from "next/link";
import { BackSubmit } from "./BackSubmit";

type Props = {
  title: string;
  /** Whether the title is the page's main heading (h1). */
  main?: boolean;
  back?: { label: string } & ({ href: string } | { action: () => Promise<void> });
  /** A link on the right, such as "Editar". */
  action?: { label: string; href: string };
  account?: { label: string; href: string; initial: string };
};

/** The screen header: an optional back button, the title, and an optional link and account button. */
export function Header({ title, main, back, action, account }: Props) {
  return (
    <header className="hdr">
      {back && "href" in back ? (
        <Link className="ib" href={back.href} aria-label={back.label}>←</Link>
      ) : back ? (
        <form action={back.action}>
          <BackSubmit label={back.label} />
        </form>
      ) : null}
      {main ? <h1 className="title" tabIndex={-1}>{title}</h1> : <p className="title">{title}</p>}
      {action ? <Link className="link" href={action.href}>{action.label}</Link> : null}
      {account ? (
        <Link className="ib" href={account.href} aria-label={account.label}>
          <span className="av" aria-hidden="true">{account.initial}</span>
        </Link>
      ) : null}
    </header>
  );
}
