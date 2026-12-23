import { useTranslations } from "next-intl";
import { listOf } from "@/domain/names";
import type { Left } from "./actions";

/** Who can be left with nobody to give to; before: said about the first time, from then on. */
export function LeftOut({ left: { names, named }, before = false }: { left: Left; before?: boolean }) {
  const t = useTranslations("draw");
  const count = names.length;
  if (!count) return null;
  // One of several who were named: any of them could have been the one, so it doesn't say that it was this one.
  const key = !before ? "left" : count === 1 && named > 1 ? "leftBeforeOneOf" : "leftBefore";
  return <p className="wrap">{t.rich(key, { count, names: listOf(names), b: (text) => <b>{text}</b> })}</p>;
}
