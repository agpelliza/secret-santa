"use client";

import { useEffect } from "react";
import { useFormAction } from "@/components/useFormAction";
import { draw, type DrawState } from "./actions";

/** The form that draws. When the draw can't be made, focus goes back to the top, where the page says so. */
export function useDraw() {
  const drawing = useFormAction<DrawState>(draw, { refusal: null, failed: false }, () => ({ refusal: null, failed: true }));
  const { state } = drawing;
  useEffect(() => {
    if (state.refusal) document.querySelector<HTMLElement>("h1")?.focus();
  }, [state]);
  return drawing;
}
