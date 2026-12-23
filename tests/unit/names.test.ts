// Reading names and lists (create-game, task 1.3). The rules are numbered in the
// participants spec, "Add people".
import { describe, expect, it } from "vitest";
import { checkList, length, LIST_MAX, listOf, readNames, tidyName } from "@/domain/names";

describe("tidyName", () => {
  it.each([
    ["  Ana  ", "Ana"],
    ["María   José", "María José"],
    ["Juan\tPérez", "Juan Pérez"],
    ["Juan\u00a0Pérez", "Juan Pérez"],
    ["Juan\r\nPérez", "Juan Pérez"],
    ["Jose\u0301", "José"],
    ["Ana\u200b", "Ana"],
    ["A\u202ena\u0007", "Ana"],
    ["Ana \u200b Paz", "Ana Paz"],
    ["\ufeffAna", "Ana"],
    ["Ju\ufeffan", "Juan"],
    ["\u200b\u2060\u00ad", ""],
    ["   ", ""],
  ])("%j is %j", (raw, tidy) => {
    expect(tidyName(raw)).toBe(tidy);
  });

  it("counts characters, not UTF-16 units", () => {
    expect(length("ñandú🎁")).toBe(6);
  });
});

describe("readNames", () => {
  it.each<[string, string[]]>([
    ["Juan", ["Juan"]],
    ["Pedro, Pablo; Vale y Bill\nMaría José", ["Pedro", "Pablo", "Vale", "Bill", "María José"]],
    ["Pedro\r\nPablo\r\n\r\nVale", ["Pedro", "Pablo", "Vale"]],
    ["1. Pedro\n- Pablo\n• Vale\n2) Bill", ["Pedro", "Pablo", "Vale", "Bill"]],
    ["-Pedro\n– Pablo\n— Vale\n* Bill\n· Ana\n10.Juan\n- - Paz\n1. - Sol", ["Pedro", "Pablo", "Vale", "Bill", "Ana", "Juan", "Paz", "Sol"]],
    ["Juan\tPérez\nVale\tGómez", ["Juan Pérez", "Vale Gómez"]],
    ["Pedro, Vale, y Juan e Inés y\nBill", ["Pedro", "Vale", "Juan", "Inés", "Bill"]],
    ["Pedro\ny Bill\nY Vale", ["Pedro", "Bill", "Vale"]],
    ["Pedro\ne Inés", ["Pedro", "Inés"]],
    ["Ana Y Juan", ["Ana", "Juan"]],
    ["María Y", ["María Y"]],
    ["Juan e Ignacio, Pedro e Íñigo, José e Hilda", ["Juan", "Ignacio", "Pedro", "Íñigo", "José", "Hilda"]],
    ["Pedro e I\u0301n\u0303igo", ["Pedro", "Íñigo"]],
    ["Ana e Pablo", ["Ana e Pablo"]],
    ["Yolanda, Eva", ["Yolanda", "Eva"]],
    ["3 Reyes, Ana-María", ["3 Reyes", "Ana-María"]],
    ["Juan Pérez<juan@ejemplo.com>, vale@ejemplo.com, Pablo pablo@ejemplo.com", ["Juan Pérez", "Pablo"]],
    ['"Juan Pérez" <juan@ejemplo.com>', ["Juan Pérez"]],
    ["Vale (vale@ejemplo.com), Bill [bill@ejemplo.com]", ["Vale", "Bill"]],
    ["ju\u200ban@ejemplo.com, a@b@c.com", []],
    ["Vale, juan@ejemplo.com@, @pablo@ejemplo.com, Ana @ana@ejemplo.com, a@@b", ["Vale", "Ana"]],
    ["@juan, juan@, @", ["@juan", "juan@", "@"]],
    ["María E Ibarra\nE Hilda", ["María E Ibarra", "E Hilda"]],
    ["Pedro e INÉS, Ana e Hilda", ["Pedro", "INÉS", "Ana", "Hilda"]],
    ["Ana (mamá), <b>Ana</b>", ["Ana (mamá)", "<b>Ana</b>"]],
    [", ; \n ,", []],
    ["y", []],
    ["", []],
  ])("%j", (text, names) => {
    expect(readNames(text)).toEqual(names);
  });

  it("stays quick on the longest list, whatever it holds", () => {
    const start = performance.now();
    for (const piece of [" ", "a ", "@", "- ", "y ", "<", "1.", ",", "\n", "e i "]) readNames(piece.repeat(LIST_MAX / piece.length));
    expect(performance.now() - start).toBeLessThan(1000);
  });
});

describe("checkList", () => {
  const people = (n: number) => Array.from({ length: n }, (_, i) => `Persona ${i + 1}`);

  it("leaves out repeated names, whatever their letter case, and counts them", () => {
    expect(checkList("juan, Vale, VALE, José, Jose", ["Ana", "Juan"])).toEqual({ ok: true, names: ["Vale", "José", "Jose"], skipped: 2 });
    expect(checkList("A\ufeffna\u200b, Vale", ["Ana"])).toEqual({ ok: true, names: ["Vale"], skipped: 1 });
  });

  it("says why a list can't be added", () => {
    expect(checkList(", ,", [])).toEqual({ ok: false, error: "none" });
    expect(checkList(`Vale, ${"n".repeat(41)}`, [])).toEqual({ ok: false, error: "name_long" });
    expect(checkList("Juan, JUAN", ["Juan"])).toEqual({ ok: false, error: "repeated" });
  });

  it("allows names of 40 characters", () => {
    expect(checkList("🎁".repeat(40), [])).toMatchObject({ ok: true });
  });

  it("allows up to 50 people, and says how many more fit", () => {
    expect(checkList("Vale, Bill", people(48))).toMatchObject({ ok: true, names: ["Vale", "Bill"] });
    expect(checkList("Vale, Bill, Sol", people(48))).toEqual({ ok: false, error: "over", left: 2 });
    expect(checkList("Vale", people(50))).toEqual({ ok: false, error: "full" });
    expect(checkList("Persona 1", people(50))).toEqual({ ok: false, error: "repeated" });
  });

  it("allows 20.000 characters, counting a new line as one", () => {
    const fits = `Vale${"\r\n".repeat(LIST_MAX - 4)}`;
    expect(checkList(fits, [])).toMatchObject({ ok: true, names: ["Vale"] });
    expect(checkList(`${fits}\r\n`, [])).toEqual({ ok: false, error: "list_long" });
    expect(LIST_MAX).toBe(20_000);
  });
});

// profiles-and-exclusions, task 1.2. The rule is in the exclusions spec, "Suggest who to separate".
describe("listOf", () => {
  it.each([
    ["Vale", "Juan y Vale"],
    ["Inés", "Juan e Inés"],
    ["INÉS", "Juan e INÉS"],
    ["Íñigo", "Juan e Íñigo"],
    ["I\u0301n\u0303igo", "Juan e I\u0301n\u0303igo"],
    ["Hilda", "Juan e Hilda"],
    ["Hípolito", "Juan e Hípolito"],
    ["Hierro", "Juan y Hierro"],
    ["hielo", "Juan y hielo"],
    ["Ian", "Juan e Ian"],
    ["Yolanda", "Juan y Yolanda"],
    ["Hugo", "Juan y Hugo"],
  ])("Juan and %j", (second, pair) => {
    expect(listOf(["Juan", second])).toBe(pair);
  });

  it.each([
    [["Pedro"], "Pedro"],
    [["Ana (vos)", "Juan", "Vale"], "Ana (vos), Juan y Vale"],
    [["Ana (vos)", "Inés", "Juan", "Hilda"], "Ana (vos), Inés, Juan e Hilda"],
    [["Inés", "Juan"], "Inés y Juan"],
  ])("joins %j", (names, text) => {
    expect(listOf(names)).toBe(text);
  });
});
