import { askerAtGame } from "@/app/_person/asker";
import { PersonProfile } from "@/app/_person/PersonProfile";

export default async function PersonPage({ params }: { params: Promise<{ id: string; person: string }> }) {
  return <PersonProfile asker={await askerAtGame(params)} params={params} />;
}
