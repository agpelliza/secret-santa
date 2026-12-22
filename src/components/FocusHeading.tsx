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
