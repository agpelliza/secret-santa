"use client";

import { useEffect } from "react";
import { EmptyState } from "./EmptyState";
import { Header } from "./Header";

type Props = {
  /** The header's title: the page that failed to open. */
  title: string;
  error: unknown;
  retry: () => void;
  text: { heading: string; body: string; retry: string };
};

/** A page that failed to open: "Algo salió mal", and a button that tries it again. */
export function ErrorScreen({ title, error, retry, text }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="screen">
      <Header title={title} />
      <main>
        <EmptyState title={text.heading} heading>{text.body}</EmptyState>
        <div className="push" />
        <button type="button" className="btn" onClick={() => retry()}>{text.retry}</button>
      </main>
    </div>
  );
}
