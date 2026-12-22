import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";

// What a message app shows about a link: the app's title and this, never a name.
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("link");
  return { description: t("description") };
}

export default function LinksLayout({ children }: { children: ReactNode }) {
  return children;
}
