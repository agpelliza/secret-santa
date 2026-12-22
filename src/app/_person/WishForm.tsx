"use client";

import { useTranslations } from "next-intl";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { TextField } from "@/components/TextField";
import { useFocusOnError } from "@/components/useFocusOnError";
import { useFormAction } from "@/components/useFormAction";
import { textIn } from "@/domain/game-form";
import { WISH_DETAIL_MAX, WISH_TITLE_MAX, WISHES_MAX, type Wish } from "@/domain/profile";
import { writeWish, type WishState } from "./actions";

/** The longest text a field takes: far more than any valid one, whose emoji take several units each. */
const TYPED_MAX = 5000;

/** The form for a wish. saved: the wish as it is, if it is there already. */
export function WishForm({ home, id, saved }: { home: string; id: string; saved?: Wish }) {
  const t = useTranslations("profile");
  const { state, pending, sent, form: sending } = useFormAction<WishState>(
    writeWish,
    { id, typed: { title: saved?.title ?? "", detail: saved?.detail ?? "" }, errors: {}, notice: null },
    (form) => ({ id: textIn(form, "wish"), typed: { title: textIn(form, "title"), detail: textIn(form, "detail") }, errors: {}, notice: "failed" }),
  );
  const form = useFocusOnError(state);
  const { errors, typed, notice } = state;
  const deleting = sent?.has("delete");
  const field = { autoComplete: "off", maxLength: TYPED_MAX, readOnly: pending } as const;
  return (
    <>
      {notice ? <Notice tone="stop">{t(notice, { max: WISHES_MAX })}</Notice> : null}
      <p className="muted">{t("readers")}</p>
      <form id="wish-form" className="form" ref={form} {...sending} noValidate>
        <input type="hidden" name="home" value={home} />
        <input type="hidden" name="wish" value={state.id} />
        <TextField id="title" name="title" label={t("wishTitle")} defaultValue={typed.title} {...field}
          error={errors.title && (errors.title === "missing" ? t("wishTitleMissing") : t("tooLong", { max: WISH_TITLE_MAX }))} />
        <TextField id="detail" name="detail" label={t("wishDetail")} defaultValue={typed.detail} {...field}
          error={errors.detail && t("tooLong", { max: WISH_DETAIL_MAX })} />
      </form>
      <div className="push" />
      <SubmitButton form="wish-form" pending={pending} pendingLabel={deleting ? undefined : t("saving")}>{t("save")}</SubmitButton>
      {saved ? <SubmitButton form="wish-form" name="delete" value="yes" variant="danger" pending={pending} pendingLabel={deleting ? t("deleting") : undefined}>{t("deleteWish")}</SubmitButton> : null}
    </>
  );
}
