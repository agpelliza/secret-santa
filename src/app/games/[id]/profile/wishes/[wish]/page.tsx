import { askerAtGame } from "@/app/_person/asker";
import { WriteWish } from "@/app/_person/WriteWish";

export default async function WishPage({ params }: { params: Promise<{ id: string; wish: string }> }) {
  return <WriteWish asker={await askerAtGame(params)} params={params} />;
}
