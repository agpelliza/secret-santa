import { askerAtGame } from "@/app/_person/asker";
import { Choice } from "@/app/_person/Choice";

export default async function ChoicePage({ params }: { params: Promise<{ id: string }> }) {
  return <Choice asker={await askerAtGame(params)} />;
}
