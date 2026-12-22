/** The address as the app treats it: without surrounding spaces, in lower case. */
export const normalizeEmail = (raw: string) => raw.trim().toLowerCase();

/** A deliberately simple check (something@something.something, at most 254 characters). Auth decides the rest. */
export const looksLikeEmail = (email: string) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
