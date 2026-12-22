"use client";

import { RouteError } from "@/components/ErrorScreen";

export default function LinksError(props: { error: unknown; retry: () => void }) {
  return <RouteError titleKey="app.name" {...props} />;
}
