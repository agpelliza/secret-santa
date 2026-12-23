"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/Button";
import { SubmitButton } from "@/components/SubmitButton";
import { useFormAction } from "@/components/useFormAction";
import { reveal, type RevealState } from "./actions";

const HIDDEN: RevealState = { person: null, failed: false };

/**
 * Who a person gives to, hidden until they tap. The name is only ever a form's answer: no
 * address holds it, and opening the page again starts hidden. seen: with how many earlier
 * links of theirs it was seen.
 */
export function Reveal({ home, seen = 0 }: { home: string; seen?: number }) {
  const t = useTranslations("reveal");
  const { state: { person, failed }, pending, form, show } = useFormAction<RevealState>(reveal, HIDDEN, () => ({ person: null, failed: true }));
  const name = useRef<HTMLHeadingElement>(null);
  const button = useRef<HTMLDivElement>(null);
  const before = useRef(person);

  // Focus goes to the name, which reads it out, and back to the button once it is hidden.
  useEffect(() => {
    if (before.current === person) return;
    before.current = person;
    (person ? name.current : button.current?.querySelector("button"))?.focus();
  }, [person]);

  // A browser may bring a page back as it was left, with the name on it.
  useEffect(() => {
    const back = (event: PageTransitionEvent) => { if (event.persisted) show(HIDDEN); };
    addEventListener("pageshow", back);
    return () => removeEventListener("pageshow", back);
  }, [show]);

  return (
    <section className="reveal" aria-label={t("label")}>
      {failed ? <p className="err" role="alert">{t("failed")}</p> : null}
      {person ? (
        <div>
          <p>{t("giveTo")}</p>
          <h2 className="who" tabIndex={-1} ref={name}>{person.name}</h2>
        </div>
      ) : <p>{t("careful")}</p>}
      {seen ? <p className="note">{t("seen", { count: seen })}</p> : null}
      {/* Quiet: asked for by itself after the reveal, the address would tell any log who gives to whom. */}
      {person ? <ButtonLink quiet href={`${home}/people/${person.id}`}>{t("profile")}</ButtonLink> : null}
      <form {...form}>
        <input type="hidden" name="home" value={home} />
        <div ref={button}>
          {person ? (
            // Hiding needs no answer, so it works without a connection too.
            <SubmitButton key="hide" variant="ghost" name="hide" value="yes" pending={false} onClick={(event) => { event.preventDefault(); show(HIDDEN); }}>{t("hide")}</SubmitButton>
          ) : <SubmitButton key="see" pending={pending} pendingLabel={t("opening")}>{t("see")}</SubmitButton>}
        </div>
      </form>
    </section>
  );
}
