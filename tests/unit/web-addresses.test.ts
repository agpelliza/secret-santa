// Web addresses in what people write (profiles-and-exclusions, task 1.2). The rule is in
// the profiles spec, "Text people write is shown as text".
import { describe, expect, it } from "vitest";
import { withAddresses } from "@/domain/web-addresses";

const links = (text: string) => withAddresses(text).filter((part) => part.address).map((part) => part.text);

describe("withAddresses", () => {
  it.each<[string, string[]]>([
    ["Este: https://ejemplo.com/libro?id=1. Gracias", ["https://ejemplo.com/libro?id=1"]],
    ["(mirá https://es.wikipedia.org/wiki/Rosa_(color)), “https://ejemplo.com/a” y <Https://ejemplo.com/b>…", ["https://es.wikipedia.org/wiki/Rosa_(color)", "https://ejemplo.com/a", "Https://ejemplo.com/b"]],
    ["HTTP://EJEMPLO.COM\nhttps://ejemplo.com/2", ["HTTP://EJEMPLO.COM", "https://ejemplo.com/2"]],
    ["https://a.com/x\u00a0https://b.com/y", ["https://a.com/x", "https://b.com/y"]],
    ["[https://a.com/[1]] {https://a.com/{2}} *https://a.com/3*", ["https://a.com/[1]", "https://a.com/{2}", "https://a.com/3"]],
    ["«https://a.com/4», 'https://a.com/5' \"https://a.com/6\"; ‘https://a.com/7’: https://a.com/8?!", ["https://a.com/4", "https://a.com/5", "https://a.com/6", "https://a.com/7", "https://a.com/8"]],
    ["https://a.com/).)", ["https://a.com/"]],
    ["https://a.com/#parte https://a.com:8080/ http://1.1.1.1", ["https://a.com/#parte", "https://a.com:8080/", "http://1.1.1.1"]],
    ["javascript:alert(1) www.ejemplo.com http:// data:text/html,hola", []],
    ["ftp://a.com https:/a.com https://. https://) http://a b://c", ["http://a"]],
    ["https://a.com:99999/ https://exa%mple.com", []],
    ["", []],
  ])("%j", (text, addresses) => {
    expect(links(text)).toEqual(addresses);
    // Nothing is lost or changed on the way.
    expect(withAddresses(text).map((part) => part.text).join("")).toBe(text);
  });

  it("only ever leads to http and https", () => {
    for (const { text } of withAddresses("https://a.com JAVASCRIPT:https://b.com x https://javascript:1@c.com").filter((part) => part.address)) {
      expect(new URL(text).protocol).toBe("https:");
    }
  });
});
