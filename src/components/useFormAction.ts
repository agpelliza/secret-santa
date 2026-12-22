"use client";

import { useActionState, useRef, useState, useTransition, type FormEvent } from "react";
import { answerOr } from "./answerOr";

/**
 * A form's server action, for a form that must survive a dropped connection. Until the
 * page's scripts load, the browser sends the form itself. After that, onSubmit calls the
 * action, one request at a time, and one that gets no answer gives `failed`. What was
 * typed stays in the fields.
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
    const form = new FormData(event.currentTarget);
    start(async () => {
      const next = await answerOr(failed(form), action(state as Awaited<State>, form));
      sending.current = false;
      start(() => setLatest({ state: next }));
    });
  }
  return { state, pending, form: { action: send, onSubmit } };
}
