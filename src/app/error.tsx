"use client";

import { useTranslations } from "next-intl";
import { ErrorScreen } from "@/components/ErrorScreen";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations();
  return (
    <ErrorScreen
      title={t("app.name")}
      error={error}
      retry={retry}
      text={{ heading: t("error.heading"), body: t("error.body"), retry: t("error.retry") }}
    />
  );
}
