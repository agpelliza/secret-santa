"use client";

import { RouteError } from "@/components/ErrorScreen";

export default function AppError(props: { error: unknown; retry: () => void }) {
  return <RouteError titleKey="app.name" {...props} />;
}
