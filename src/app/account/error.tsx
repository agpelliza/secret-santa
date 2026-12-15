"use client";

import { RouteError } from "@/components/ErrorScreen";

export default function AccountError(props: { error: unknown; retry: () => void }) {
  return <RouteError titleKey="account.title" {...props} />;
}
