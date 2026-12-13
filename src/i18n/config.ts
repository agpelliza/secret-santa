// Spanish (Argentina) is the default and, until the English change (C12), the only language.
export const locales = ["es-AR"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "es-AR";
