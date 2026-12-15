"use client";

import { useEffect, useRef, type FormEvent } from "react";
import { SubmitButton } from "./SubmitButton";
import { buttonClass, type Variant } from "./Button";

type Props = {
  trigger: string;
  triggerVariant?: Variant;
  title: string;
  description: string;
  confirm: string;
  cancel: string;
  /** A server action, or the form action useActionState gives. */
  action: (form: FormData) => void | Promise<void>;
  /** Hidden fields sent with the confirmation. */
  fields?: Record<string, string>;
  onSubmit?: (event: FormEvent) => void;
  /** Whether the confirmed request is running, and the confirm button's label meanwhile. */
  pending?: boolean;
  pendingLabel?: string;
  /** Closes the dialog whenever this changes to something new (an error to show). */
  closeOn?: unknown;
};

/**
 * A button that asks for confirmation before running a server action. Uses the native
 * modal dialog, which traps focus and closes on Escape; focus starts on Cancel.
 */
export function ConfirmDialog({ trigger, triggerVariant = "danger", title, description, confirm, cancel, action, onSubmit, pending = false, pendingLabel, fields = {}, closeOn }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (closeOn) dialog.current?.close();
  }, [closeOn]);
  return (
    <>
      <button
        type="button"
        className={buttonClass(triggerVariant)}
        onClick={() => {
          dialog.current?.showModal();
          cancelButton.current?.focus();
        }}
      >
        {trigger}
      </button>
      <dialog ref={dialog} className="dialog" role="alertdialog" aria-labelledby="dialog-title" aria-describedby="dialog-description">
        <p className="big" id="dialog-title">{title}</p>
        <p className="muted" id="dialog-description">{description}</p>
        <form action={action} onSubmit={onSubmit}>
          {Object.entries(fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
          <SubmitButton pending={pending} pendingLabel={pendingLabel}>{confirm}</SubmitButton>
        </form>
        <button type="button" className="btn ghost" ref={cancelButton} autoFocus onClick={() => dialog.current?.close()}>
          {cancel}
        </button>
      </dialog>
    </>
  );
}
