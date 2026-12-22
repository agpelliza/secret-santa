"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/Button";
import { Art } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { useFormAction } from "@/components/useFormAction";
import { copyText } from "@/components/copyText";
import { confirm, type ConfirmState } from "../../actions";

type Props = { token: string; name: string; organizer: string; game: string; inApp: boolean };

/** "¿Sos Juan?": asks who is there before tying the link to this device. */
export function Confirm({ token, name, organizer, game, inApp }: Props) {
  const t = useTranslations("link");
  const { state, pending, form } = useFormAction<ConfirmState>(confirm, { notice: null }, () => ({ notice: "failed" }));
  return (
    <div className="screen">
      <main>
        <span className="brand">{useTranslations("app")("name")}</span>
        <Art small />
        {state.notice ? <Notice tone="stop">{t(state.notice)}</Notice> : null}
        <h1 className="huge wrap" tabIndex={-1}>{t("ask", { name })}</h1>
        <p className="wrap">{t("invited", { organizer, game })}</p>
        <p className="muted">{t("oneDevice")}</p>
        {inApp ? <OpenOutside /> : null}
        <div className="push" />
        <form {...form}>
          <input type="hidden" name="link" value={token} />
          <SubmitButton pending={pending} pendingLabel={t("joining")}>{t("yes")}</SubmitButton>
        </form>
        <ButtonLink href="?no" variant="ghost">{t("no")}</ButtonLink>
      </main>
    </div>
  );
}

/** Advice for a browser inside another app, with a way to take the link out of it. */
function OpenOutside() {
  const t = useTranslations("link");
  const [copied, setCopied] = useState<boolean | null>(null);
  const [link, setLink] = useState("");
  return (
    <div className="note">
      <p>{t("inApp")}</p>
      <button
        type="button"
        className="link"
        onClick={async () => {
          const here = location.origin + location.pathname;
          setLink(here);
          setCopied(await copyText(here));
        }}
      >
        {t("copyLink")}
      </button>
      <p role="status">{copied ? t("copied") : null}</p>
      {copied === false ? (
        <div className="field">
          <label htmlFor="link">{t("copyByHand")}</label>
          <textarea id="link" className="copy" readOnly value={link} onFocus={(event) => event.target.select()} />
        </div>
      ) : null}
    </div>
  );
}
