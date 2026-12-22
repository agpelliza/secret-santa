import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { withAddresses } from "@/domain/web-addresses";
import type { Profile } from "@/server/profiles";

/** Text someone wrote, exactly as it is, but for its web addresses, which are links. */
function WithLinks({ text }: { text: string }) {
  return withAddresses(text).map((part, i) => (part.address ? <a key={i} href={part.text} target="_blank" rel="noopener noreferrer">{part.text}</a> : part.text));
}

/** A person's text about themselves, with its own line breaks. */
export const Written = ({ text }: { text: string }) => <p className="written"><WithLinks text={text} /></p>;

/** A person's wishes. edit: where their owner changes them. */
export async function Wishes({ wishes, edit }: { wishes: Profile["wishes"]; edit?: string }) {
  const t = await getTranslations("profile");
  return (
    <ul className="wishes">
      {wishes.map(({ id, title, detail }) => (
        <li className="wish" key={id}>
          <span className="grow">
            <b>{title}</b>
            {detail ? <span className="muted"><WithLinks text={detail} /></span> : null}
          </span>
          {edit ? <Link className="link" href={`${edit}/wishes/${id}`} aria-label={t("editWish", { title })}>{t("edit")}</Link> : null}
        </li>
      ))}
    </ul>
  );
}
