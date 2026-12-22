"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState, useRef, useState, useTransition, type FormEvent } from "react";

/**
 * A form's server action, for a form that must survive a dropped connection. Until the
 * page's scripts load the browser sends the form itself. After that, onSubmit calls the
 * action, once at a time, and a request that gets no answer gives `failed` instead of
 * replacing the page with the error screen. What was typed stays in the fields.
 */
export function useFormAction<State>(action: (previous: Awaited<State>, form: FormData) => Promise<State>, initial: Awaited<State>, failed: (form: FormData) => State) {
  const [first, send] = useActionState(action, initial);
  const [latest, setLatest] = useState<{ state: State } | null>(null);
  const [pending, start] = useTransition();
  const sending = useRef(false);
  const state = latest ? latest.state : first;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    const form = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    start(async () => {
      let next: State;
      try {
        next = await action(state as Awaited<State>, form);
      } catch (error) {
        // A redirect or a missing page: the browser is leaving this one.
        unstable_rethrow(error);
        next = failed(form);
      }
      sending.current = false;
      start(() => setLatest({ state: next }));
    });
  }
  return { state, pending, form: { action: send, onSubmit } };
}
