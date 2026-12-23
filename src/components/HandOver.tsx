"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { buttonClass } from "./Button";
import { CopyField } from "./CopyField";
import { hand } from "./hand";
import { Notice } from "./Notice";

/** A button that hands over a message for the whole group, and says so when it was copied or must be copied by hand. */
export function HandOver({ label, message }: { label: string; message: string }) {
  const t = useTranslations("message");
  const [how, setHow] = useState<Awaited<ReturnType<typeof hand>> | null>(null);
  const busy = useRef(false);

  async function send() {
    // A second tap while the share menu is open would copy the message instead.
    if (busy.current) return;
    busy.current = true;
    setHow(await hand(message));
    busy.current = false;
  }

  return (
    <>
      <button type="button" className={buttonClass("ghost")} onClick={send}>{label}</button>
      {how === "copied" ? <Notice tone="ok">{t("copied")}</Notice> : how === "shown" ? <CopyField id="group-message" label={t("copyByHand")} text={message} /> : null}
    </>
  );
}
