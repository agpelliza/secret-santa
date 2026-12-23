"use client";

import { useActionState, useCallback, useRef, useState, useTransition, type FormEvent } from "react";
import { answerOr } from "./answerOr";

/**
 * A form's server action, for a form that must survive a dropped connection. Until the
 * page's scripts load, the browser sends the form itself. After that, onSubmit calls the
 * action, one request at a time, and one that gets no answer gives `failed`. What was
 * typed stays in the fields. `sent` is what is being sent, with the button that sent it.
 * The action always gets `initial` as its previous state: sending the last answer back would
 * send what was typed twice, and a long text would no longer fit in a request. `show` puts
 * another state in place of the last answer, without asking the server.
 */
export function useFormAction<State>(action: (previous: Awaited<State>, form: FormData) => Promise<State>, initial: Awaited<State>, failed: (form: FormData) => State) {
  const [first, send] = useActionState(action, initial);
  const [latest, setLatest] = useState<{ state: Awaited<State> } | null>(null);
  const [sent, setSent] = useState<FormData | null>(null);
  const [pending, start] = useTransition();
  const sending = useRef(false);
  const state = latest ? latest.state : first;
  const show = useCallback((next: Awaited<State>) => setLatest({ state: next }), []);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    const form = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    setSent(form);
    start(async () => {
      const next = await answerOr(failed(form), action(initial, form));
      sending.current = false;
      start(() => show(next));
    });
  }
  return { state, pending, sent: pending ? sent : null, form: { action: send, onSubmit }, show };
}
