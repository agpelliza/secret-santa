import { copyText } from "./copyText";

/** Hands a message over: to the share menu, else to the clipboard; or answers that the page must show it. */
export async function hand(message: string): Promise<"shared" | "closed" | "copied" | "shown"> {
  if (navigator.share) {
    try {
      await navigator.share({ text: message });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "closed";
    }
  }
  return (await copyText(message)) ? "copied" : "shown";
}
