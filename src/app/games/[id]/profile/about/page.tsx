import { askerAtGame } from "@/app/_person/asker";
import { WriteAbout } from "@/app/_person/WriteAbout";

export default async function AboutPage({ params }: { params: Promise<{ id: string }> }) {
  return <WriteAbout asker={await askerAtGame(params)} />;
}
