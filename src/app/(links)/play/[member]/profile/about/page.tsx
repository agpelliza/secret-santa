import { askerAtPlay } from "@/app/_person/asker";
import { WriteAbout } from "@/app/_person/WriteAbout";

export default async function AboutPage({ params }: { params: Promise<{ member: string }> }) {
  return <WriteAbout asker={await askerAtPlay(params)} />;
}
