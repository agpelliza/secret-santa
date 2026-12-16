"use client";

// When even the root layout fails: no translations provider, so the Spanish text comes
// straight from the messages file.
import { ErrorScreen } from "@/components/ErrorScreen";
import messages from "../../messages/es-AR.json";
import "./globals.css";

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="es-AR">
      <body>
        <ErrorScreen title={messages.app.name} error={error} retry={retry} text={messages.error} />
      </body>
    </html>
  );
}
