import type { ReactNode } from "react";

/** A notice: an error or limit ("stop"), or a success ("ok"). Errors are announced at once. */
export function Notice({ tone, children }: { tone: "ok" | "stop"; children: ReactNode }) {
  return <p className={`note ${tone}`} role={tone === "stop" ? "alert" : "status"}>{children}</p>;
}
