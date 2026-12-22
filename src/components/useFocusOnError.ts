"use client";

import { useEffect, useRef } from "react";

/** A form's ref: when an answer comes back with problems, focus moves to the first field with one. */
export function useFocusOnError(answer: unknown) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [answer]);
  return form;
}
