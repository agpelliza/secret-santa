// Web addresses in what people write. The rule is in the profiles spec, "Text people
// write is shown as text". Nothing here makes HTML: it only says which parts are addresses.

const OPENING: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
const count = (text: string, character: string) => text.split(character).length - 1;

/** An address without what ends the sentence around it: marks, and brackets opened before it. */
function withoutEnding(address: string): string {
  const last = address.at(-1)!;
  const opening = OPENING[last];
  const extra = opening ? count(address, last) > count(address, opening) : /[.,;:!?…"'”’»>*]/.test(last);
  return extra ? withoutEnding(address.slice(0, -1)) : address;
}

export type Part = { text: string; address: boolean };

/** A text in parts, as it was written: plain text, and http and https addresses. */
export function withAddresses(text: string): Part[] {
  const parts: Part[] = [];
  let done = 0;
  for (const found of text.matchAll(/https?:\/\/\S*/gi)) {
    const address = withoutEnding(found[0]);
    if (!URL.canParse(address)) continue;
    if (found.index > done) parts.push({ text: text.slice(done, found.index), address: false });
    parts.push({ text: address, address: true });
    done = found.index + address.length;
  }
  if (done < text.length) parts.push({ text: text.slice(done), address: false });
  return parts;
}
