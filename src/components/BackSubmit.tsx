"use client";

import { useFormStatus } from "react-dom";

/** The header's back button when it sends a form: it ignores taps while that runs. */
export function BackSubmit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      className="ib"
      type="submit"
      aria-label={label}
      aria-disabled={pending || undefined}
      aria-busy={pending || undefined}
      onClick={(event) => {
        if (pending) event.preventDefault();
      }}
    >
      ←
    </button>
  );
}
