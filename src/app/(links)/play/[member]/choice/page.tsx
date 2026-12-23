import { askerAtPlay } from "@/app/_person/asker";
import { Choice } from "@/app/_person/Choice";

export default async function ChoicePage({ params }: { params: Promise<{ member: string }> }) {
  return <Choice asker={await askerAtPlay(params)} />;
}
