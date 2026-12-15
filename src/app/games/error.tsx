"use client";

import { RouteError } from "@/components/ErrorScreen";

export default function GamesError(props: { error: unknown; retry: () => void }) {
  return <RouteError titleKey="games.title" {...props} />;
}
