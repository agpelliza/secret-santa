import { askerAtPlay } from "@/app/_person/asker";
import { PersonProfile } from "@/app/_person/PersonProfile";

export default async function PersonPage({ params }: { params: Promise<{ member: string; person: string }> }) {
  return <PersonProfile asker={await askerAtPlay(params)} params={params} />;
}
