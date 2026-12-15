"use client";

import { useRef } from "react";
import { buttonClass, type Variant } from "./Button";

type Props = {
  trigger: string;
  triggerVariant?: Variant;
  title: string;
  description: string;
  confirm: string;
  cancel: string;
  action: () => Promise<void>;
};

/**
 * A button that asks for confirmation before running a server action. Uses the native
 * modal dialog, which traps focus and closes on Escape; focus starts on Cancel.
 */
export function ConfirmDialog({ trigger, triggerVariant = "danger", title, description, confirm, cancel, action }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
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
        <form action={action}>
          <button type="submit" className="btn">{confirm}</button>
        </form>
        <button type="button" className="btn ghost" ref={cancelButton} autoFocus onClick={() => dialog.current?.close()}>
          {cancel}
        </button>
      </dialog>
    </>
  );
}
