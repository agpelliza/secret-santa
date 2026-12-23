import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/EmptyState";
import { Header } from "@/components/Header";
import { readChoice } from "@/server/exclusions";
import { participantGame } from "@/server/links";
import type { AskerAt } from "./asker";
import { ChoiceForm } from "./ChoiceForm";

/** "Con quién no querés que te toque": everyone else who plays, and whom the person marked. */
export async function Choice({ asker }: { asker: AskerAt }) {
  // The people first: a suggestion about someone added in between isn't listed, and so not
  // decided. The other way round, saving would drop it without the person having seen it.
  const game = asker.device ? await participantGame(asker.member, asker.device) : asker.game;
  if (game?.drawn) redirect(`${asker.home}?closed`);
  const choice = await readChoice(asker);
  if (!game || !choice) redirect(asker.home);
  const { people } = game;
  const t = await getTranslations("choice");
  const organizer = people.find((person) => person.organizer)!;
  const mine = organizer.id === asker.member;
  const others = people.filter((person) => person.plays && person.id !== asker.member);
  return (
    <div className="screen">
      <Header title={t("title")} main back={{ label: t("back"), href: asker.home }} />
      <main>
        {others.length ? (
          <>
            <p className="wrap">{mine ? t("privateOrganizer") : t("private", { organizer: organizer.name })}</p>
            <p className="muted">{t("bothChoose")}</p>
            {mine ? null : <p className="muted wrap">{t("whatIfNot", { organizer: organizer.name })}</p>}
            {choice.renewed ? <p className="note">{t("renewed")}</p> : null}
            <ChoiceForm home={asker.home} suggestedBy={mine ? t("suggestedByYou") : t("suggestedBy", { organizer: organizer.name })}
              people={others.map(({ id, name }) => ({ id, name, marked: choice.marked.includes(id), suggested: choice.suggested.includes(id) }))} />
          </>
        ) : <EmptyState>{t("nobody")}</EmptyState>}
      </main>
    </div>
  );
}
