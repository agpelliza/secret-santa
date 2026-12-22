"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Moves focus to the main heading when another page opens without a full load, as a
 * browser would start from the top: the link or button that was tapped is gone.
 */
export function FocusHeading() {
  const path = usePathname();
  const shown = useRef(path);
  useEffect(() => {
    if (shown.current === path) return;
    shown.current = path;
    document.querySelector<HTMLElement>("h1")?.focus();
  }, [path]);
  return null;
}

/** The screen this document last showed at an address that has several. */
let lastScreen: string | null = null;

/** The same for an address whose screen changes. It outlives the page, which React replaces. */
export function FocusOnScreen({ screen }: { screen: string }) {
  useEffect(() => {
    if (lastScreen !== null && lastScreen !== screen) document.querySelector<HTMLElement>("h1")?.focus();
    lastScreen = screen;
  }, [screen]);
  return null;
}
