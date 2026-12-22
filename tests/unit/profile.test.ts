// What people write about themselves (profiles-and-exclusions, task 1.2). The rules are
// numbered in the profiles spec, "Write a profile" and "Add wishes".
import { describe, expect, it } from "vitest";
import { ABOUT_MAX, readAbout, readWish, WISH_DETAIL_MAX, WISH_TITLE_MAX } from "@/domain/profile";

const FAMILY = "👨‍👩‍👧";
const ENGLAND = "🏴\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}";

describe("readAbout", () => {
  it.each([
    ["Hola", "Hola"],
    ["Hola\n\n\n\n\nchau\u200b\t   \n" + FAMILY + ENGLAND + "\n", `Hola\n\nchau\n${FAMILY}${ENGLAND}`],
    ["uno\r\ndos\rtres", "uno\ndos\ntres"],
    ["\n \n\t\n  con sangría\n \n", "  con sangría"],
    ["a\u202eb\u0000c\u0007\ufeffd\u00ade", "abcde"],
    ["a\u200db", "ab"],
    [`${FAMILY}\u200d`, FAMILY],
    ["❤️‍🔥 🇦🇷 👍🏽 1️⃣", "❤️‍🔥 🇦🇷 👍🏽 1️⃣"],
    ["dos  espacios\u00a0adentro", "dos  espacios\u00a0adentro"],
    [" \n\u200b\n\u00a0\t", ""],
    ["", ""],
  ])("%j is %j", (typed, about) => {
    expect(readAbout(typed)).toEqual({ ok: true, about });
  });

  it("takes 1,000 characters, a line break and an emoji's parts counting one each", () => {
    const most = `${"ñ".repeat(ABOUT_MAX - 7)}\n${FAMILY}\u0301`;
    expect(readAbout(most)).toEqual({ ok: true, about: most });
    expect(readAbout(`${most}🎁`)).toEqual({ ok: false, length: 1001 });
    expect(readAbout(`${most.replace("\n", "\r\n")}   \n\n`)).toEqual({ ok: true, about: most });
  });

  it("reads a million characters at once, whatever they are", () => {
    const started = performance.now();
    for (const typed of [`${" ".repeat(1_000_000)}x`, `${"\n".repeat(1_000_000)}x`, `x${" \n".repeat(500_000)}x`, "\u200b".repeat(1_000_000), FAMILY.repeat(120_000)]) readAbout(typed);
    expect(performance.now() - started).toBeLessThan(3000);
  });
});

describe("readWish", () => {
  it.each([
    ["Un libro", "", "Un libro", null],
    ["  Un\n libro \u200b", " Hasta\t$ 20.000 ", "Un libro", "Hasta $ 20.000"],
    [`Remera ${FAMILY}`, "\u200b ", `Remera ${FAMILY}`, null],
  ])("%j and %j", (title, detail, tidyTitle, tidyDetail) => {
    expect(readWish({ title, detail })).toEqual({ ok: true, wish: { title: tidyTitle, detail: tidyDetail } });
  });

  it("needs a title that can be seen", () => {
    for (const title of ["", "  \n", " \u200d\u200d "]) expect(readWish({ title, detail: "Azul" })).toEqual({ ok: false, errors: { title: "missing" } });
  });

  it("takes 80 characters and 300", () => {
    const [title, detail] = ["é".repeat(WISH_TITLE_MAX), "🎁".repeat(WISH_DETAIL_MAX)];
    expect(readWish({ title, detail })).toEqual({ ok: true, wish: { title, detail } });
    expect(readWish({ title: `${title}a`, detail: `${detail}a` })).toEqual({ ok: false, errors: { title: "long", detail: "long" } });
    expect(readWish({ title: "", detail: `${detail}a` })).toEqual({ ok: false, errors: { title: "missing", detail: "long" } });
  });
});
