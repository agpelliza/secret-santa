"use client";

import { useTranslations } from "next-intl";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { TextField } from "@/components/TextField";
import { useFocusOnError } from "@/components/useFocusOnError";
import { useFormAction } from "@/components/useFormAction";
import { KEEP_MONTHS, TYPED_MAX, typedIn, type FieldErrors, type Typed } from "@/domain/game-form";
import type { GameFormState } from "./actions";

/** The gameForm message for each problem a field can have. */
const errorKey = {
  name: { missing: "nameMissing", long: "nameLong" },
  you: { missing: "youMissing", long: "youLong", repeated: "repeated" },
  date: { range: "dateRange" },
  budget: { amount: "budgetAmount", order: "budgetOrder" },
  keep: { unknown: "keepUnknown", soon: "keepSoon" },
  plays: { drawn: "drawn" },
} as const satisfies { [Field in keyof FieldErrors]-?: Record<NonNullable<FieldErrors[Field]>, string> };

type Props = {
  /** The game being edited; none when creating one. */
  game?: string;
  action: (previous: GameFormState, form: FormData) => Promise<GameFormState>;
  typed: Typed;
  dates: { min: string; max: string };
  submit: { label: string; pending: string };
};

/**
 * The form that creates a game or edits its details. Nothing in it changes while it is
 * being sent: the answer brings back what was sent, and anything typed since would be lost.
 */
export function GameForm({ game, action, typed, dates, submit }: Props) {
  const t = useTranslations("gameForm");
  // A game may have been created although its answer was lost, and trying again would create another.
  const { state, pending, form: sending } = useFormAction<GameFormState>(action, { typed, errors: {}, notice: null },
    (sent) => ({ typed: typedIn(sent), errors: {}, notice: game ? "failed" : "unsure" }));
  const form = useFocusOnError(state);
  const { errors } = state;
  const budgetError = errors.budget && t(errorKey.budget[errors.budget]);
  const budget = {
    inputMode: "numeric",
    autoComplete: "off",
    maxLength: TYPED_MAX,
    readOnly: pending,
    "aria-invalid": budgetError ? true : undefined,
    "aria-describedby": budgetError ? "budget-err" : undefined,
  } as const;
  return (
    <>
      <Notices state={state} />
      <form id="game-form" className="form" ref={form} {...sending} noValidate>
        {game ? <input type="hidden" name="game" value={game} /> : null}
        <TextField id="name" name="name" label={t("name")} autoComplete="off" maxLength={TYPED_MAX} readOnly={pending} defaultValue={state.typed.name}
          error={errors.name && t(errorKey.name[errors.name])} />
        <TextField id="you" name="you" label={t("you")} autoComplete="name" maxLength={TYPED_MAX} readOnly={pending} defaultValue={state.typed.you}
          error={errors.you && t(errorKey.you[errors.you])} />
        <TextField id="date" name="date" label={t("date")} type="date" min={dates.min} max={dates.max} readOnly={pending} defaultValue={state.typed.date}
          error={errors.date && t(errorKey.date[errors.date])} />
        <fieldset>
          <legend>{t("budget")}</legend>
          <div className="two">
            <TextField id="from" name="from" label={t("from")} defaultValue={state.typed.from} {...budget} />
            <TextField id="to" name="to" label={t("to")} defaultValue={state.typed.to} {...budget} />
          </div>
          {budgetError ? <p className="err" id="budget-err" role="alert">{budgetError}</p> : null}
        </fieldset>
        <Keep state={state} pending={pending} />
        <WhoPlays state={state} pending={pending} />
      </form>
      <div className="push" />
      <SubmitButton form="game-form" pending={pending} pendingLabel={submit.pending}>{submit.label}</SubmitButton>
    </>
  );
}

/** How long to keep the game. What isn't in the list shows as nothing chosen, not as the first of it. */
function Keep({ state: { typed, errors }, pending }: { state: GameFormState; pending: boolean }) {
  const t = useTranslations("gameForm");
  const chosen = KEEP_MONTHS.some((months) => String(months) === typed.keep);
  return (
    <div className="field">
      <label htmlFor="keep">{t("keep")}</label>
      <select key={String(chosen)} id="keep" name="keep" defaultValue={chosen ? typed.keep : ""} disabled={pending}
        aria-invalid={errors.keep ? true : undefined} aria-describedby={errors.keep ? "keep-err keep-help" : "keep-help"}>
        {chosen ? null : <option value="" />}
        {KEEP_MONTHS.map((months) => <option key={months} value={months}>{t("keepTime", { months: String(months) })}</option>)}
      </select>
      {errors.keep ? <p className="err" id="keep-err" role="alert">{t(errorKey.keep[errors.keep])}</p> : null}
      <p className="muted" id="keep-help">{t("keepHelp")}</p>
    </div>
  );
}

/** What went wrong that belongs to no field: with the app, or because the game was drawn. */
function Notices({ state: { notice, errors } }: { state: GameFormState }) {
  const t = useTranslations("gameForm");
  return (
    <>
      {notice ? <Notice tone="stop">{t(notice)}</Notice> : null}
      {errors.plays ? <Notice tone="stop">{t(errorKey.plays[errors.plays])}</Notice> : null}
    </>
  );
}

/** Whether the organizer plays or, once the game is drawn, that it can't change, unless a notice says it already. */
function WhoPlays({ state: { typed, errors }, pending }: { state: GameFormState; pending: boolean }) {
  const t = useTranslations("gameForm");
  if (typed.plays === null) return errors.plays ? null : <p className="muted">{t("drawn")}</p>;
  return (
    <label className="check">
      <input type="hidden" name="asks-plays" value="yes" />
      <input type="checkbox" name="plays" defaultChecked={typed.plays} onClick={(event) => pending && event.preventDefault()} /> {t("plays")}
    </label>
  );
}
