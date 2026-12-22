import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string | null; code?: boolean };

/** A labelled text field whose error is announced and tied to it. */
export function TextField({ id, label, error, code, ...input }: Props) {
  const errorId = `${id}-err`;
  return (
    <div className={code ? "field code" : "field"}>
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} {...input} />
      {error ? <p className="err" id={errorId} role="alert">{error}</p> : null}
    </div>
  );
}

/** The 6-digit code field, offering the phone's one-time-code autofill. */
export function CodeField(props: Omit<Props, "code">) {
  return <TextField {...props} code inputMode="numeric" autoComplete="one-time-code" maxLength={12} />;
}
