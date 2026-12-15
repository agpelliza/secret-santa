"use client";

import { useEffect, useRef, type ButtonHTMLAttributes, type FormEvent } from "react";
import { useFormStatus } from "react-dom";
import { buttonClass, type Variant } from "./Button";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  /** Whether its form's request is running. */
  pending: boolean;
  /** The label while it runs ("Mandando…"); the usual label if not given. */
  pendingLabel?: string;
};

/**
 * A submit button that shows it is working: while its form's request runs it is
 * aria-disabled (it stays focusable), sets aria-busy, changes its label, and ignores taps.
 */
export function SubmitButton({ variant, pending, pendingLabel, children, onClick, ...props }: Props) {
  return (
    <button
      type="submit"
      {...props}
      className={buttonClass(variant)}
      aria-disabled={pending || undefined}
      aria-busy={pending || undefined}
      onClick={(event) => {
        if (pending) event.preventDefault();
        else onClick?.(event);
      }}
    >
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}

/** A SubmitButton inside its form, which knows from the form whether it is running. */
export function FormSubmit(props: Omit<Props, "pending">) {
  const { pending } = useFormStatus();
  return <SubmitButton {...props} pending={pending} />;
}

/**
 * An onSubmit for a form whose request is running: a second submit before the first
 * one's answer is dropped, even one fast enough to beat the button's re-render.
 */
export function useSubmitOnce(pending: boolean) {
  const sending = useRef(false);
  useEffect(() => {
    if (!pending) sending.current = false;
  }, [pending]);
  return (event: FormEvent) => {
    if (sending.current) event.preventDefault();
    else sending.current = true;
  };
}
